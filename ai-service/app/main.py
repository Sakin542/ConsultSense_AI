"""ConsultSense AI service: the internal API that Laravel calls. It keeps no comments of its own."""

import logging
import secrets
from contextlib import asynccontextmanager
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, StringConstraints

from .config import get_settings
from .graph import assistant, consultation
from .graph.comment_graph import PIPELINE_VERSION, analyze
from .llm import chains, provider
from .llm.provider import LLMUnavailable
from .ml import models

logging.basicConfig(level=logging.INFO)

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=10000)]
LongText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100000)]
Label = Literal["positive", "negative", "neutral", "mixed"]


class Body(BaseModel):
    model_config = ConfigDict(extra="forbid")


class CommentIn(Body):
    id: int
    text: Text
    sentiment: Label | None = None
    opinion: str | None = Field(default=None, max_length=30)
    topics: list[str] | None = Field(default=None, max_length=50)


class AnalyzeIn(Body):
    text: Text
    context: str = Field(default="", max_length=20000)
    recent: list[CommentIn] = Field(default=[], max_length=500)
    use_llm: bool = True


class BatchIn(Body):
    comments: list[CommentIn] = Field(min_length=1)
    context: str = Field(default="", max_length=20000)


class ConsultationIn(Body):
    title: str = Field(min_length=1, max_length=500)
    comments: list[CommentIn] = Field(min_length=1)


class AssistantIn(ConsultationIn):
    question: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=500)]


class ReviewIn(Body):
    approved: bool
    executive_summary: str | None = Field(default=None, max_length=10000)
    public_opinion: str | None = Field(default=None, max_length=10000)


class ReplyIn(Body):
    comment: Text
    consultation: LongText


class PolicyIn(Body):
    title: str = Field(min_length=1, max_length=500)
    text: LongText


class TranslateIn(Body):
    text: Text
    target: Literal["en", "bn"]


class Correction(Body):
    text: Text
    label: Label


class RetrainIn(Body):
    corrections: list[Correction] = Field(default=[], max_length=20000)


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    if settings.app_env == "production" and len(settings.ai_service_token) < 32:
        raise RuntimeError("Set AI_SERVICE_TOKEN to at least 32 characters in production.")
    app.state.model = await run_in_threadpool(models.load_or_train, settings.data_dir)
    yield


def authorize(authorization: Annotated[str, Header()] = "") -> None:
    token = get_settings().ai_service_token
    if token and not secrets.compare_digest(authorization.encode(), f"Bearer {token}".encode()):
        raise HTTPException(401, "Invalid service token.")


app = FastAPI(title="ConsultSense AI service", version="1.0.0", lifespan=lifespan)
v1 = Depends(authorize)


@app.exception_handler(LLMUnavailable)
async def llm_unavailable(_: Request, error: LLMUnavailable) -> JSONResponse:
    return JSONResponse({"detail": str(error), "code": "llm_unavailable"}, status_code=503)


def _rows(comments: list[CommentIn], limit: int) -> list[dict]:
    if len(comments) > limit:
        raise HTTPException(413, f"At most {limit} comments per request.")
    return [c.model_dump() for c in comments]


@app.get("/health")
def health(request: Request) -> dict:
    s = get_settings()
    return {"status": "ok", "pipeline_version": PIPELINE_VERSION, "model_version": request.app.state.model.version,
            "llm": {"provider": s.llm_provider, "configured": provider.configured(s)}}


@app.post("/v1/comments/analyze", dependencies=[v1])
def analyze_comment(body: AnalyzeIn, request: Request) -> dict:
    return analyze(body.text, context=body.context, recent=[r.model_dump() for r in body.recent], model=request.app.state.model, use_llm=body.use_llm)


@app.post("/v1/comments/batch", dependencies=[v1])
def analyze_batch(body: BatchIn, request: Request) -> dict:
    """Rules and trained model only. Each comment is also compared with the ones before it."""
    rows = _rows(body.comments, get_settings().max_batch)
    return {"results": [
        {"id": row["id"], **analyze(row["text"], context=body.context, recent=rows[:i], model=request.app.state.model, use_llm=False)}
        for i, row in enumerate(rows)
    ]}


@app.post("/v1/consultations/insights", dependencies=[v1])
def consultation_insights(body: ConsultationIn) -> dict:
    return consultation.insights(_rows(body.comments, get_settings().max_consultation_comments))


@app.post("/v1/reports", dependencies=[v1])
def start_report(body: ConsultationIn) -> dict:
    return consultation.start_report(body.title, _rows(body.comments, get_settings().max_consultation_comments))


@app.post("/v1/reports/{run_id}/review", dependencies=[v1])
def review_report(run_id: str, body: ReviewIn) -> dict:
    result = consultation.review_report(run_id, body.approved, body.model_dump(exclude={"approved"}))
    if result is None:
        raise HTTPException(404, "No report with this id is waiting for review.")
    return result


@app.post("/v1/assistant", dependencies=[v1])
def ask_assistant(body: AssistantIn) -> dict:
    return assistant.answer(body.question, _rows(body.comments, get_settings().max_consultation_comments), body.title)


@app.post("/v1/replies/draft", dependencies=[v1])
def draft_reply(body: ReplyIn) -> dict:
    return chains.draft_reply(body.comment, body.consultation)


@app.post("/v1/policy/plain-language", dependencies=[v1])
def plain_language(body: PolicyIn) -> dict:
    return chains.plain_language(body.title, body.text)


@app.post("/v1/translate", dependencies=[v1])
def translate(body: TranslateIn) -> dict:
    return chains.translate(body.text, body.target)


@app.get("/v1/models", dependencies=[v1])
def model_metrics(request: Request) -> dict:
    model = request.app.state.model
    return {"version": model.version, "metrics": model.metrics, "history": models.history(get_settings().data_dir)}


@app.post("/v1/models/retrain", dependencies=[v1])
def retrain(body: RetrainIn, request: Request) -> dict:
    extra = [{**c.model_dump(), "source": "reviewer"} for c in body.corrections]
    request.app.state.model = models.train(get_settings().data_dir, extra)
    return model_metrics(request)
