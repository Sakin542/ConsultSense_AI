"""Keywords, named entities, suggestions, questions, concerns, moderation flags, priority."""

import itertools
import re
from collections import Counter

from . import lexicons as lx
from .text import content_tokens, is_bengali, lemma, sentences, tokenize


def keywords(text: str, limit: int = 8) -> list[dict]:
    """Single words and two-word phrases, ranked by frequency and length."""
    scores: Counter = Counter(content_tokens(text))
    for sentence in sentences(text):
        for part in re.split(r"[,;:()।.!?]", sentence):
            words = [lemma(t) for t in tokenize(part)]
            for a, b in itertools.pairwise(words):
                stop = lx.STOPWORDS | lx.STOPWORDS_BN
                if min(len(a), len(b)) > 2 and a not in stop and b not in stop and not (a[0].isdigit() or b[0].isdigit()):
                    scores[f"{a} {b}"] += 1.5
    if not scores:
        return []
    top = max(scores.values())
    ranked = sorted(scores.items(), key=lambda kv: (-kv[1], -len(kv[0]), kv[0]))[:limit]
    return [{"keyword": k, "relevance": round(v / top, 3), "phrase": " " in k} for k, v in ranked]


_ENTITY_PATTERNS = [
    ("institution", r"\b((?:[A-Z][a-z]+ ){1,4}(?:Hospital|University|College|School|Library|Clinic))\b"),
    ("organization", r"\b((?:Ministry|Department|Directorate) of (?:[A-Z][a-z]+)(?: (?:and |& )?[A-Z][a-z]+)*|(?:[A-Z][a-z]+ ){1,4}(?:Authority|Corporation|Division|Board|Commission|Council))\b"),
    ("organization", r"\b(BRTA|BRTC|DMTCL|WASA|RAJUK|DNCC|DSCC|DESCO|BTRC|BWDB)\b"),
    ("policy", r"\b((?:[A-Z][a-z]+ ){1,5}(?:Policy|Act|Plan|Programme|Program|Framework|Strategy|Charter|Bill|Ordinance)(?: 20\d\d)?)\b"),
    ("person", r"\b((?:Mr|Mrs|Ms|Dr|Md|Prof)\.? [A-Z][a-z]+(?: [A-Z][a-z]+)?)\b"),
    ("organization", r"([\u0980-\u09FF]+ (?:মন্ত্রণালয়|অধিদপ্তর|কর্পোরেশন|কর্তৃপক্ষ))"),
    ("policy", r"([\u0980-\u09FF]+ (?:আইন|নীতিমালা|প্রকল্প|কর্মসূচি))"),
]
_ENTITY_PATTERNS = [(kind, re.compile(p)) for kind, p in _ENTITY_PATTERNS]


def entities(text: str) -> list[dict]:
    """Pattern and gazetteer NER. Finds well-formed names; it does not guess at unusual ones."""
    found: dict[tuple[str, str], int] = Counter()
    for kind, pattern in _ENTITY_PATTERNS:
        for match in pattern.finditer(text):
            found[(kind, re.sub(r"^The ", "", match.group(1)))] += 1
    lowered = text.lower()
    for name, canonical in lx.LOCATIONS.items():
        hits = len(re.findall(rf"(?<!\w){re.escape(name)}", lowered) if name.isascii() else re.findall(re.escape(name), text))
        if hits:
            found[("location", canonical)] += hits
    return [{"type": kind, "text": name, "count": n} for (kind, name), n in sorted(found.items(), key=lambda x: (-x[1], x[0]))]


_SUGGESTION = re.compile(r"\b(?:should|suggest|recommend|propose|could|how about|why not|would be better|it would help|please add|needs? to)\b|উচিত|প্রস্তাব|পরামর্শ|করা হোক|দরকার|প্রয়োজন", re.IGNORECASE)
_QUESTION = re.compile(r"\?\s*$|^(?:what|how|why|when|where|who|which|will|can|does|is|are)\b.*\?", re.IGNORECASE)


def suggestions(text: str) -> list[str]:
    return [s for s in sentences(text) if _SUGGESTION.search(s) and not _QUESTION.search(s)]


def questions(text: str) -> list[str]:
    return [s for s in sentences(text) if _QUESTION.search(s)]


def is_urgent(text: str) -> list[str]:
    return sorted({t for t in tokenize(text) if t in lx.URGENT_TERMS or (is_bengali(t) and any(t.startswith(b) for b in lx.URGENT_BN))})


def concerns(text: str, aspect_list: list[dict], opinion_labels: list[str]) -> list[dict]:
    """Negative aspects, typed the way the review team files them."""
    out = []
    worried = bool({"concern", "complaint", "opposition"} & set(opinion_labels))
    tokens = {lemma(t) for t in tokenize(text)}
    for aspect in aspect_list:
        if aspect["sentiment"] == "negative" or (worried and aspect["sentiment"] == "neutral"):
            out.append({"type": lx.CONCERN_TYPES.get(aspect["aspect"], "other"), "aspect": aspect["aspect"],
                        "evidence": aspect["evidence"][0], "confidence": aspect["confidence"]})
    if worried and tokens & lx.IMPLEMENTATION_TERMS:
        out.append({"type": "implementation", "aspect": "Implementation", "evidence": sentences(text)[0], "confidence": 0.6})
    return out


def moderation(text: str, context: str = "") -> dict:
    """Flags for a human moderator. Nothing here approves, rejects or hides a comment."""
    lowered = text.lower()
    tokens = tokenize(text)
    flags = []

    def flag(kind: str, score: float, evidence: str) -> None:
        flags.append({"type": kind, "score": round(score, 2), "evidence": evidence[:120]})

    links = re.findall(lx.SPAM_PATTERNS[0], lowered)
    spam = [m.group(0) for p in lx.SPAM_PATTERNS for m in re.finditer(p, lowered)]
    if len(links) >= 2 or (spam and not all(s in links for s in spam)):
        flag("spam", min(0.95, 0.6 + 0.1 * len(spam)), ", ".join(spam))
    if len(tokens) >= 8 and len(set(tokens)) / len(tokens) < 0.35:
        flag("spam", 0.7, "The same words are repeated many times.")
    letters = [c for c in text if c.isalpha()]
    if len(letters) > 30 and sum(c.isupper() for c in letters) / len(letters) > 0.8:
        flag("shouting", 0.5, "Mostly capital letters.")
    rude = sorted({t for t in tokens if t in lx.TOXIC or any(is_bengali(t) and t.startswith(b) for b in lx.TOXIC_BN)})
    if rude:
        flag("offensive", min(0.95, 0.65 + 0.1 * len(rude)), ", ".join(rude))
    for pattern in lx.THREAT_PATTERNS:
        if match := re.search(pattern, lowered):
            flag("threat", 0.9, match.group(0))
    if context and len(content_tokens(text)) >= 5:
        from .classify import topic_hits

        shared = set(content_tokens(text)) & set(content_tokens(context))
        if not shared and not set(topic_hits(text)) & set(topic_hits(context)):
            flag("irrelevant", 0.55, "No topic in common with the consultation.")
    toxicity = max((f["score"] for f in flags if f["type"] in ("offensive", "threat")), default=0.0)
    return {"flags": flags, "toxicity": toxicity, "is_flagged": any(f["type"] != "shouting" for f in flags)}


def priority(text: str, sentiment_label: str, mod: dict, concern_list: list[dict]) -> dict:
    score, reasons = 20, []
    if any(f["type"] == "threat" for f in mod["flags"]):
        score += 60
        reasons.append("Possible threat")
    if urgent := is_urgent(text):
        score += 35
        reasons.append("Urgent wording: " + ", ".join(urgent))
    types = {c["type"] for c in concern_list}
    if "safety" in types:
        score += 25
        reasons.append("Safety concern")
    elif concern_list:
        score += 12
        reasons.append("Raises a concern: " + ", ".join(sorted(types)))
    if sentiment_label == "negative":
        score += 10
        reasons.append("Negative sentiment")
    if any(f["type"] == "spam" for f in mod["flags"]):
        score = min(score, 25)
        reasons.append("Looks like spam")
    score = min(score, 100)
    level = "critical" if score >= 80 else "high" if score >= 55 else "normal" if score >= 25 else "low"
    return {"level": level, "score": score, "reasons": reasons or ["No urgent signal"]}


def summarize(text: str, limit: int = 2) -> dict:
    """Extractive summary: the author's own sentences, chosen by keyword weight."""
    parts = sentences(text)
    weights = Counter(content_tokens(text))
    if len(parts) > limit:
        ranked = sorted(range(len(parts)), key=lambda i: (-sum(weights[t] for t in set(content_tokens(parts[i]))), i))
        parts = [parts[i] for i in sorted(ranked[:limit])]
    suggestion, question = suggestions(text), questions(text)
    return {"summary": " ".join(parts), "key_points": parts, "main_suggestion": suggestion[0] if suggestion else None,
            "main_question": question[0] if question else None, "compressed": len(" ".join(parts)) < len(text)}
