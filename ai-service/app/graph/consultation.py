"""Consultation-level intelligence and the LangGraph report workflow with a human approval step."""

import sqlite3
import threading
import uuid
from collections import Counter, defaultdict
from functools import lru_cache
from pathlib import Path
from typing import TypedDict

from langgraph.checkpoint.serde.jsonplus import JsonPlusSerializer
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.graph import END, START, StateGraph
from langgraph.types import Command, interrupt
from pydantic import BaseModel, Field

from ..config import get_settings
from ..llm.provider import LLMUnavailable, ask
from ..nlp import extract, similarity
from ..nlp.classify import aspects, opinion, sentiment, topics

FOR = {"support"}
AGAINST = {"opposition", "complaint"}


def enrich(comments: list[dict]) -> list[dict]:
    """Uses the stored (possibly human-corrected) labels; analyses only what is missing."""
    out = []
    for c in comments:
        label = c.get("sentiment") or sentiment(c["text"])["label"]
        out.append({**c, "sentiment": label, "topics": c.get("topics") or [t["name"] for t in topics(c["text"])],
                    "opinion": c.get("opinion") or opinion(c["text"], label)["label"]})
    return out


def _groups(kind: str, comments: list[dict], find) -> list[dict]:
    items = [{"id": c["id"], "text": s} for c in comments for s in find(c["text"])[:3]]
    return [{"kind": kind, "text": g["representative"]["text"], "count": len(set(g["ids"])), "comment_ids": sorted(set(g["ids"]))[:50]}
            for g in similarity.clusters(items)][:15]


def _concern_sentences(text: str) -> list[str]:
    label = opinion(text, sentiment(text)["label"])["all"]
    return [c["evidence"] for c in extract.concerns(text, aspects(text), label)][:2]


def insights(comments: list[dict]) -> dict:
    rows = enrich(comments)
    n = len(rows)
    share = Counter(r["sentiment"] for r in rows)
    by_topic: dict[str, list[dict]] = defaultdict(list)
    for r in rows:
        for t in r["topics"]:
            by_topic[t].append(r)
    topic_rows = []
    for name, members in by_topic.items():
        pos = sum(m["sentiment"] == "positive" or m["opinion"] in FOR for m in members)
        neg = sum(m["sentiment"] == "negative" or m["opinion"] in AGAINST for m in members)
        decided = pos + neg
        agreement = round(max(pos, neg) / decided, 2) if decided else None
        # Fewer than three people taking a side is not a consensus.
        stance = "unclear" if decided < 3 else "consensus" if agreement >= 0.75 else "disagreement" if agreement <= 0.65 else "leaning"
        topic_rows.append({
            "topic": name, "comments": len(members), "for": pos, "against": neg, "agreement": agreement, "stance": stance,
            "direction": "for" if pos > neg else "against" if neg > pos else "split",
            "supporting_ids": [m["id"] for m in members if m["sentiment"] == "positive"][:20],
            "opposing_ids": [m["id"] for m in members if m["sentiment"] == "negative"][:20],
        })
    topic_rows.sort(key=lambda t: (-t["comments"], t["topic"]))
    contradictions = [
        {"topic": t["topic"], "confidence": round(min(t["for"], t["against"]) / max(t["for"], t["against"]), 2),
         "for_id": t["supporting_ids"][0], "against_id": t["opposing_ids"][0], "needs_review": True}
        for t in topic_rows if t["stance"] == "disagreement" and t["supporting_ids"] and t["opposing_ids"]
    ]
    return {
        "comments": n,
        "sentiment": {k: {"count": share[k], "percent": round(100 * share[k] / n) if n else 0} for k in ("positive", "negative", "neutral", "mixed")},
        "opinions": dict(Counter(r["opinion"] for r in rows).most_common()),
        "topics": topic_rows,
        "consensus": [t["topic"] for t in topic_rows if t["stance"] == "consensus"],
        "disagreement": [t["topic"] for t in topic_rows if t["stance"] == "disagreement"],
        "contradictions": contradictions,
        "concerns": _groups("concern", rows, _concern_sentences),
        "suggestions": _groups("suggestion", rows, extract.suggestions),
        "questions": _groups("question", rows, extract.questions),
        "clusters": similarity.clusters([{"id": r["id"], "text": r["text"]} for r in rows], min_size=2)[:20],
    }


class Finding(BaseModel):
    statement: str
    comment_ids: list[int] = Field(description="Ids of the comments that support this statement. At least one.")


class ReportDraft(BaseModel):
    executive_summary: str = Field(description="Three to five sentences for a senior official.")
    public_opinion: str
    concerns: list[Finding]
    suggestions: list[Finding]
    important_issues: list[Finding]


class ReportState(TypedDict, total=False):
    title: str
    comments: list[dict]
    insights: dict
    draft: dict
    problems: list[str]
    attempts: int
    review: dict
    final: dict | None


def _analyse(state: ReportState) -> dict:
    return {"insights": insights(state["comments"]), "attempts": 0, "problems": []}


def rule_report(title: str, ins: dict, notice: str = "") -> dict:
    s, n = ins["sentiment"], ins["comments"]
    findings = {k: [{"statement": g["text"], "comment_ids": g["comment_ids"], "count": g["count"]} for g in ins[k][:5]] for k in ("concerns", "suggestions")}
    top = [t["topic"] for t in ins["topics"][:3]]
    opinion_text = (f"{s['positive']['percent']}% of comments are positive, {s['negative']['percent']}% negative, "
                    f"{s['mixed']['percent']}% mixed and {s['neutral']['percent']}% neutral.")
    summary = f"{n} comment{'s' if n != 1 else ''} on “{title}” {'were' if n != 1 else 'was'} analysed. {opinion_text}"
    if top:
        summary += f" The most discussed topics are {', '.join(top)}."
    if ins["disagreement"]:
        summary += f" Opinion is divided on {', '.join(ins['disagreement'][:3])}."
    issues = [{"statement": f"{t['topic']}: {t['against']} against, {t['for']} for", "comment_ids": (t["opposing_ids"] + t["supporting_ids"])[:20]}
              for t in ins["topics"][:3] if t["against"]]
    return {"executive_summary": summary, "public_opinion": opinion_text, **findings, "important_issues": issues,
            "generated_by": "rules", **({"notice": notice} if notice else {})}


def _draft(state: ReportState) -> dict:
    ins = state["insights"]
    data = {
        "consultation": state["title"],
        "statistics": {k: ins[k] for k in ("comments", "sentiment", "opinions", "consensus", "disagreement")},
        "concern_groups": ins["concerns"], "suggestion_groups": ins["suggestions"], "question_groups": ins["questions"],
        "comments": [{"id": c["id"], "text": c["text"]} for c in state["comments"][:300]],
    }
    task = "Write the report for this consultation. Support every finding with comment ids. Report minority views, not only the majority."
    if state.get("problems"):
        task += " Your previous draft was rejected: " + " ".join(state["problems"])
    try:
        draft = {**ask(ReportDraft, task, data).model_dump(), "generated_by": "llm"}
    except LLMUnavailable as e:
        draft = rule_report(state["title"], ins, str(e))
    return {"draft": draft, "attempts": state["attempts"] + 1}


def _check(state: ReportState) -> dict:
    """Grounding check: every finding must cite comments that exist."""
    known = {c["id"] for c in state["comments"]}
    problems = []
    for section in ("concerns", "suggestions", "important_issues"):
        for finding in state["draft"][section]:
            ids = finding["comment_ids"]
            if not ids or not set(ids) <= known:
                problems.append(f"“{finding['statement'][:80]}” does not cite existing comments.")
    return {"problems": problems}


def _after_check(state: ReportState) -> str:
    if not state["problems"]:
        return "human_review"
    return "draft" if state["attempts"] < 2 else "drop_ungrounded"


def _drop_ungrounded(state: ReportState) -> dict:
    known, draft = {c["id"] for c in state["comments"]}, dict(state["draft"])
    for section in ("concerns", "suggestions", "important_issues"):
        kept = [{**f, "comment_ids": [i for i in f["comment_ids"] if i in known]} for f in draft[section]]
        draft[section] = [f for f in kept if f["comment_ids"]]
    draft["notice"] = "Statements without a matching comment were removed."
    return {"draft": draft}


def _human_review(state: ReportState) -> dict:
    # Execution stops here, on disk, until an administrator approves or rejects the draft.
    return {"review": interrupt({"draft": state["draft"], "insights": state["insights"]})}


def _publish(state: ReportState) -> dict:
    review = state["review"]
    if not review["approved"]:
        return {"final": None}
    edits = {k: v for k, v in (review.get("edits") or {}).items() if k in ("executive_summary", "public_opinion") and v}
    return {"final": {**state["draft"], **edits, "human_edited": bool(edits)}}


_lock = threading.Lock()


@lru_cache
def report_graph(directory: Path):
    g = StateGraph(ReportState)
    for name, node in [("analyse", _analyse), ("draft", _draft), ("check", _check), ("drop_ungrounded", _drop_ungrounded),
                       ("human_review", _human_review), ("publish", _publish)]:
        g.add_node(name, node)
    g.add_edge(START, "analyse")
    g.add_edge("analyse", "draft")
    g.add_edge("draft", "check")
    g.add_conditional_edges("check", _after_check, ["draft", "drop_ungrounded", "human_review"])
    g.add_edge("drop_ungrounded", "human_review")
    g.add_edge("human_review", "publish")
    g.add_edge("publish", END)
    directory.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(directory / "reports.sqlite", check_same_thread=False)
    return g.compile(checkpointer=SqliteSaver(connection, serde=JsonPlusSerializer()))


def _config(run_id: str) -> dict:
    return {"configurable": {"thread_id": run_id}}


def start_report(title: str, comments: list[dict]) -> dict:
    run_id = str(uuid.uuid4())
    graph = report_graph(get_settings().data_dir)
    graph.invoke({"title": title, "comments": comments}, _config(run_id))
    values = graph.get_state(_config(run_id)).values
    return {"run_id": run_id, "status": "awaiting_review", "draft": values["draft"], "insights": values["insights"]}


def review_report(run_id: str, approved: bool, edits: dict | None = None) -> dict | None:
    """Resumes the paused run. Returns None when there is no such run waiting for review."""
    graph = report_graph(get_settings().data_dir)
    with _lock:
        if graph.get_state(_config(run_id)).next != ("human_review",):
            return None
        state = graph.invoke(Command(resume={"approved": approved, "edits": edits}), _config(run_id))
    # The run holds comment texts, so it is deleted as soon as it is decided.
    graph.checkpointer.delete_thread(run_id)
    return {"run_id": run_id, "status": "approved" if approved else "rejected", "report": state["final"]}
