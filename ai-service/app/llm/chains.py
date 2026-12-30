"""Single-step LLM tasks. Every one that can has a rule-based fallback, and says which was used."""

from typing import Literal

from pydantic import BaseModel, Field

from ..nlp import extract
from ..nlp.text import clean, detect_language, sentences
from .provider import LLMUnavailable, ask

Sentiment = Literal["positive", "negative", "neutral", "mixed"]
Emotion = Literal["joy", "anger", "sadness", "fear", "surprise", "frustration", "satisfaction", "disappointment", "none"]
Opinion = Literal["support", "opposition", "neutral", "conditional", "suggestion", "complaint", "question", "request", "concern"]


class CommentReading(BaseModel):
    """Second opinion on one comment."""

    sentiment: Sentiment
    emotion: Emotion
    opinion: Opinion
    confidence: float = Field(description="0 to 1. Use below 0.7 when the comment is sarcastic, ambiguous or unclear.")
    sarcastic: bool
    reason: str = Field(description="One short sentence in English, quoting the deciding words.")


def read_comment(text: str, context: str = "") -> CommentReading:
    task = "Read one comment (English, Bengali or romanised Bengali) and classify it. Judge the author's meaning, including sarcasm."
    reading = ask(CommentReading, task, {"consultation": context[:2000], "comment": text})
    reading.confidence = min(max(reading.confidence, 0.0), 1.0)
    return reading


class Translation(BaseModel):
    text: str


def translate(text: str, target: Literal["en", "bn"]) -> dict:
    """LLM only: there is no honest rule-based fallback for translation."""
    language = {"en": "English", "bn": "Bengali"}[target]
    out = ask(Translation, f"Translate the text to {language}. Keep the tone, and keep names and numbers unchanged.", {"text": text})
    return {"text": out.text, "target": target, "generated_by": "llm"}


class PlainSummary(BaseModel):
    english: str = Field(description="At most five short sentences in plain English.")
    bengali: str = Field(description="The same summary in plain Bengali.")
    who_is_affected: list[str]
    what_changes: list[str]


def plain_language(title: str, text: str) -> dict:
    """A policy in everyday words, in both languages."""
    try:
        out = ask(PlainSummary, "Explain this policy proposal to a reader with no legal or technical background.", {"title": title, "policy": text})
        return {**out.model_dump(), "generated_by": "llm"}
    except LLMUnavailable as e:
        summary = extract.summarize(clean(text), limit=4)["summary"]
        bengali = detect_language(summary)["code"] == "bn"
        return {"english": "" if bengali else summary, "bengali": summary if bengali else "", "who_is_affected": [],
                "what_changes": [], "generated_by": "rules", "notice": f"Key sentences from the document, not rewritten or translated. {e}"}


class ReplyDraft(BaseModel):
    reply: str = Field(description="At most 90 words, in the language of the comment.")
    needs_official_answer: bool = Field(description="True when the source material does not contain the answer.")


def draft_reply(comment: str, consultation: str) -> dict:
    """A reply for an administrator to edit and approve. It is never sent automatically."""
    task = (
        "Draft a courteous reply from the consultation team to this comment. Answer only from the consultation text. "
        "If it does not contain the answer, say the team will look into it. Never promise a decision, date or budget."
    )
    try:
        out = ask(ReplyDraft, task, {"consultation": consultation[:20000], "comment": comment})
        return {**out.model_dump(), "generated_by": "llm"}
    except LLMUnavailable as e:
        question = bool(extract.questions(comment))
        if detect_language(comment)["code"] == "bn":
            reply = "আপনার মতামতের জন্য ধন্যবাদ। " + ("আপনার প্রশ্নটি সংশ্লিষ্ট দলের কাছে পাঠানো হয়েছে।" if question else "আপনার বক্তব্য পর্যালোচনার জন্য নথিভুক্ত করা হয়েছে।")
        else:
            reply = "Thank you for your feedback. " + ("Your question has been passed to the responsible team." if question else "Your comment has been recorded for the review of this proposal.")
        return {"reply": reply, "needs_official_answer": question, "generated_by": "rules", "notice": str(e)}


class CommentSummary(BaseModel):
    summary: str = Field(description="At most two sentences, in the language of the comment.")
    key_points: list[str]


def summarize_comment(text: str) -> dict:
    base = extract.summarize(text)
    if len(sentences(text)) <= 3:
        return {**base, "generated_by": "rules"}
    try:
        out = ask(CommentSummary, "Summarise this comment without changing its position.", {"comment": text})
        return {**base, **out.model_dump(), "compressed": True, "generated_by": "llm"}
    except LLMUnavailable:
        return {**base, "generated_by": "rules"}
