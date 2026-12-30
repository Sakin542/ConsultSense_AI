"""LangGraph workflow for one comment.

    preprocess -> classify -+
               -> extract  -+-> assess -> (uncertain and LLM configured?) -> second_opinion -> finalize
               -> moderate -+          -> finalize

The three middle steps run in parallel. finalize decides whether a person must check the result.
"""

from functools import lru_cache
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from ..config import get_settings
from ..llm import provider
from ..llm.chains import read_comment, summarize_comment
from ..llm.provider import LLMUnavailable
from ..nlp import classify as nlp
from ..nlp import extract, similarity
from ..nlp.text import preprocess

PIPELINE_VERSION = "nlp-1.0"


class CommentState(TypedDict, total=False):
    text: str
    context: str
    recent: list[dict]
    use_llm: bool
    model: object
    prep: dict
    classified: dict
    extracted: dict
    moderation: dict
    duplicates: list[dict]
    second: dict | None
    notes: list[str]
    result: dict


def _preprocess(state: CommentState) -> dict:
    return {"prep": preprocess(state["text"]), "second": None, "notes": []}


def _classify(state: CommentState) -> dict:
    text = state["prep"]["cleaned"]
    sent = nlp.sentiment(text, state.get("model"))
    return {"classified": {
        "sentiment": sent, "aspects": nlp.aspects(text), "emotions": nlp.emotions(text),
        "opinion": nlp.opinion(text, sent["label"]), "topics": nlp.topics(text),
    }}


def _extract(state: CommentState) -> dict:
    text = state["prep"]["cleaned"]
    return {"extracted": {
        "keywords": extract.keywords(text), "entities": extract.entities(text),
        "suggestions": extract.suggestions(text), "questions": extract.questions(text),
    }}


def _moderate(state: CommentState) -> dict:
    text = state["prep"]["cleaned"]
    return {"moderation": extract.moderation(text, state.get("context", "")), "duplicates": similarity.duplicates(text, state.get("recent", []))}


def _assess(state: CommentState) -> dict:
    """Joins the parallel branches and lists what is uncertain."""
    classified, notes = state["classified"], []
    if classified["sentiment"]["confidence"] < get_settings().review_threshold:
        notes.append("Low sentiment confidence")
    if classified["sentiment"]["label"] == "mixed":
        notes.append("Conflicting statements in one comment")
    if "conditional" in classified["opinion"]["all"]:
        notes.append("Conditional opinion")
    return {"notes": notes}


def _route(state: CommentState) -> str:
    uncertain = "Low sentiment confidence" in state["notes"]
    return "second_opinion" if uncertain and state.get("use_llm", True) and provider.configured() else "finalize"


def _second_opinion(state: CommentState) -> dict:
    try:
        return {"second": read_comment(state["prep"]["cleaned"], state.get("context", "")).model_dump()}
    except LLMUnavailable as e:
        return {"notes": [*state["notes"], str(e)]}


def _finalize(state: CommentState) -> dict:
    text, c, x = state["prep"]["cleaned"], state["classified"], state["extracted"]
    sent, opinion, emotions, notes = dict(c["sentiment"]), dict(c["opinion"]), list(c["emotions"]), list(state["notes"])
    second = state.get("second")
    if second:
        agreed = second["sentiment"] == sent["label"]
        if not agreed:
            notes.append(f"The language model read this as {second['sentiment']}, the rules as {sent['label']}")
            sent.update(score={"positive": 0.5, "negative": -0.5}.get(second["sentiment"], 0.0))
        sent.update(label=second["sentiment"], confidence=round(second["confidence"], 3), source="llm")
        opinion.update(label=second["opinion"], all=sorted({second["opinion"], *opinion["all"]}))
        if second["emotion"] != "none" and (not emotions or emotions[0]["label"] != second["emotion"]):
            emotions = [{"label": second["emotion"], "score": 1.0, "terms": [], "confidence": round(second["confidence"], 2)}]
        if second["confidence"] >= get_settings().review_threshold and agreed:
            notes = [n for n in notes if n != "Low sentiment confidence"]
        if second["sarcastic"]:
            notes.append("Possible sarcasm")
    concerns = extract.concerns(text, c["aspects"], opinion["all"])
    mod = {**state["moderation"], "duplicates": state["duplicates"]}
    if state["duplicates"]:
        mod["flags"] = [*mod["flags"], {"type": "duplicate", "score": state["duplicates"][0]["score"],
                                        "evidence": f"Matches comment {state['duplicates'][0]['id']}"}]
        mod["is_flagged"] = True
    explanation = nlp.explain(text, c["sentiment"], c["topics"], emotions)
    if second:
        explanation["reasons"].append("Language model: " + second["reason"])
    mixed = {"Conflicting statements in one comment"} & set(notes)
    return {"result": {
        "language": state["prep"]["language"], "contains_personal_data": state["prep"]["contains_personal_data"],
        "sentiment": {k: sent[k] for k in ("label", "score", "confidence", "source", "sentences")},
        "aspects": c["aspects"], "emotions": emotions, "opinion": opinion, "topics": c["topics"], **x,
        "concerns": concerns, "moderation": mod,
        "priority": extract.priority(text, sent["label"], mod, concerns),
        "contradiction": {"detected": bool(mixed), "confidence": 0.7 if mixed else 0.0},
        "summary": summarize_comment(text) if state.get("use_llm", True) else {**extract.summarize(text), "generated_by": "rules"},
        "explanation": explanation, "needs_review": bool(notes), "review_reasons": notes,
        "pipeline_version": PIPELINE_VERSION, "model_version": getattr(state.get("model"), "version", None),
    }}


@lru_cache
def comment_graph():
    g = StateGraph(CommentState)
    for name, node in [("preprocess", _preprocess), ("classify", _classify), ("extract", _extract), ("moderate", _moderate),
                       ("assess", _assess), ("second_opinion", _second_opinion), ("finalize", _finalize)]:
        g.add_node(name, node)
    g.add_edge(START, "preprocess")
    for branch in ("classify", "extract", "moderate"):
        g.add_edge("preprocess", branch)
    g.add_edge(["classify", "extract", "moderate"], "assess")
    g.add_conditional_edges("assess", _route, ["second_opinion", "finalize"])
    g.add_edge("second_opinion", "finalize")
    g.add_edge("finalize", END)
    return g.compile()


def analyze(text: str, *, context: str = "", recent: list[dict] | None = None, model=None, use_llm: bool = True) -> dict:
    return comment_graph().invoke({"text": text, "context": context, "recent": recent or [], "model": model, "use_llm": use_llm})["result"]
