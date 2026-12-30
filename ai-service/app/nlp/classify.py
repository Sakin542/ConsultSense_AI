"""Sentiment, aspects, emotions and opinion type, each with the words that decided it."""

import re

from . import lexicons as lx
from .text import content_tokens, is_bengali, lemma, matches, sentences, tokenize

_CLAUSE = re.compile(r"[,;:।.!?]|\b(?:but|however|although|though|yet|kintu)\b|কিন্তু|তবে|যদিও", re.IGNORECASE)


# "Buses need to be clean" praises nothing: it says what is missing.
_WISH = re.compile(
    r"\b(?:needs?|needed|must|should|require[sd]?|please|dorkar|chai)\b|দরকার|প্রয়োজন|উচিত|চাই", re.IGNORECASE
)
_STANCE = {"support", "agree", "welcome", "appreciate", "thank", "love", "like"}


def polar_terms(text: str) -> list[dict]:
    """Every opinion word with its polarity after negation ("not good", "ভালো না").

    Praise inside a request is left out, because the speaker does not have it yet.
    """
    found = []
    for clause in _CLAUSE.split(text):
        tokens = tokenize(clause)
        wish = _WISH.search(clause)
        for i, token in enumerate(tokens):
            word = lemma(token)
            if matches(word, lx.POSITIVE, lx.POSITIVE_BN):
                if wish and word not in _STANCE and not matches(word, set(), ["সমর্থন", "ধন্যবাদ"]):
                    continue
                polarity = 1
            elif matches(word, lx.NEGATIVE, lx.NEGATIVE_BN):
                polarity = -1
            else:
                continue
            before, after = tokens[max(0, i - 3):i], tokens[i + 1:i + 3]
            negated = any(t in lx.NEGATORS or t.endswith("n't") for t in before)
            if is_bengali(token):
                negated = any(t in lx.NEGATORS_BN for t in after)
            elif token in lx.BANGLISH:
                negated = any(t in {"na", "nai"} for t in after)
            found.append({"term": token, "polarity": -polarity if negated else polarity, "negated": negated})
    return found


def lexicon_sentiment(text: str) -> dict:
    terms = polar_terms(text)
    pos = sum(t["polarity"] > 0 for t in terms)
    neg = sum(t["polarity"] < 0 for t in terms)
    if pos and neg and min(pos, neg) / max(pos, neg) >= 0.5:
        label = "mixed"
    elif pos > neg:
        label = "positive"
    elif neg > pos:
        label = "negative"
    else:
        label = "neutral"
    total = pos + neg
    score = (pos - neg) / total if total else 0.0
    confidence = 0.5 if not total else min(0.9, 0.55 + 0.1 * total)
    return {"label": label, "score": round(score, 3), "confidence": round(confidence, 3), "terms": terms}


def sentiment(text: str, model=None) -> dict:
    """Rules decide; the trained model raises or lowers confidence.

    The model decides only when no opinion word was found and it is fairly sure,
    and then with a confidence low enough that a person reviews it.
    """
    rules = lexicon_sentiment(text)
    result = {**rules, "source": "rules"}
    if model is not None:
        label, probability, features = model.predict_one(text)
        if label == rules["label"]:
            result.update(confidence=round(min(0.97, max(rules["confidence"], probability) + 0.08), 3), source="rules+model")
        elif rules["terms"]:
            # Confident disagreement: keep the explainable answer, but say it is uncertain.
            if probability >= 0.6:
                result.update(confidence=round(min(rules["confidence"], 0.6), 3))
        elif probability >= 0.6:
            result.update(label=label, confidence=round(min(probability, 0.65), 3), source="model")
            result["score"] = {"positive": 0.5, "negative": -0.5}.get(label, 0.0)
        result["model"] = {"label": label, "confidence": round(probability, 3), "top_features": features}
    result["sentences"] = [
        {"text": s, "label": r["label"], "score": r["score"]}
        for s in sentences(text) for r in [lexicon_sentiment(s)]
    ]
    return result


_TOPIC_SETS = {name: (set(en.split()), bn.split()) for name, (en, bn) in lx.TOPICS.items()}


def topic_hits(text: str) -> dict[str, list[str]]:
    hits: dict[str, list[str]] = {}
    for token in tokenize(text):
        word = lemma(token)
        for name, (en, bn) in _TOPIC_SETS.items():
            if matches(word, en, bn):
                hits.setdefault(name, []).append(token)
    return hits


def aspects(text: str) -> list[dict]:
    """Sentiment per aspect, taken only from the clauses that mention the aspect."""
    clauses = [c for c in _CLAUSE.split(text) if c and c.strip()]
    result: dict[str, dict] = {}
    for clause in clauses:
        terms = polar_terms(clause)
        for name, words in topic_hits(clause).items():
            item = result.setdefault(name, {"aspect": name, "terms": [], "score": 0, "evidence": [], "count": 0})
            item["terms"] += words
            item["score"] += sum(t["polarity"] for t in terms)
            item["count"] += len(terms)
            item["evidence"].append(clause.strip())
    out = []
    for item in result.values():
        label = "positive" if item["score"] > 0 else "negative" if item["score"] < 0 else "neutral"
        out.append({
            "aspect": item["aspect"], "sentiment": label, "terms": sorted(set(item["terms"])),
            "confidence": round(min(0.9, 0.5 + 0.1 * len(item["terms"]) + 0.1 * item["count"]), 2),
            "evidence": item["evidence"][:2],
        })
    return sorted(out, key=lambda a: -a["confidence"])


_EMOTION_SETS = {name: (set(en.split()), bn.split()) for name, (en, bn) in lx.EMOTIONS.items()}


def emotions(text: str) -> list[dict]:
    """Emotions by share of matching words. Negated words do not count."""
    negated = {t["term"] for t in polar_terms(text) if t["negated"]}
    hits: dict[str, list[str]] = {}
    for token in tokenize(text):
        if token in negated:
            continue
        for name, (en, bn) in _EMOTION_SETS.items():
            if matches(lemma(token), en, bn):
                hits.setdefault(name, []).append(token)
    total = sum(map(len, hits.values()))
    return sorted(
        (
            {"label": name, "score": round(len(words) / total, 3), "terms": sorted(set(words)),
             "confidence": round(min(0.9, 0.45 + 0.15 * len(words)), 2)}
            for name, words in hits.items()
        ),
        key=lambda e: (-e["score"], e["label"]),
    )


_OPINIONS = [
    ("question", r"\?\s*$|\?\s|^(?:what|how|why|when|where|will|can|is|are|does|who|which)\b[^.!]*$|(?:কেন|কবে|কীভাবে|কিভাবে|কোথায়)[^।]*\?"),
    ("conditional", r"\b(?:only if|provided that|as long as|on condition|if and only|unless)\b|\bsupport\b.*\bif\b|শর্তে|যদি[^।]*সমর্থন|সমর্থন[^।]*যদি"),
    ("suggestion", r"\b(?:should|suggest|recommend|propose|how about|would be better|instead of|why not|it would help)\b|উচিত|প্রস্তাব|পরামর্শ|করলে ভালো"),
    ("request", r"\b(?:please|kindly|request|we need|i need|dorkar)\b|অনুরোধ|দয়া করে|প্রয়োজন|দরকার|\bচাই\b"),
    ("opposition", r"\b(?:oppose|against|reject|disagree|do not support|don't support|cancel this)\b|বিরোধিতা|বিপক্ষে|সমর্থন করি না|মানি না"),
    ("concern", r"\b(?:worried|worry|concerned|concern|afraid|risk|fear)\b|উদ্বিগ্ন|চিন্তিত|ভয়|আশঙ্কা"),
    ("complaint", r"\b(?:complain|complaint|unacceptable|terrible|always late|never works|fed up)\b|অভিযোগ|হয়রানি|ভোগান্তি|দুর্ভোগ"),
    ("support", r"\b(?:support|agree|in favour|in favor|great idea|good idea|welcome this)\b|সমর্থন|একমত|পক্ষে"),
]
_OPINIONS = [(name, re.compile(pattern, re.IGNORECASE | re.MULTILINE)) for name, pattern in _OPINIONS]


def opinion(text: str, sentiment_label: str) -> dict:
    """The strongest speech act, plus every other type that also matched."""
    matched = [name for name, pattern in _OPINIONS if pattern.search(text)]
    if "opposition" in matched and "support" in matched:
        matched.remove("support")
    if matched:
        return {"label": matched[0], "all": matched, "confidence": 0.8 if len(matched) == 1 else 0.68}
    fallback = {"positive": "support", "negative": "complaint"}.get(sentiment_label, "neutral")
    return {"label": fallback, "all": [fallback], "confidence": 0.6 if fallback != "neutral" else 0.55}


def topics(text: str) -> list[dict]:
    hits = topic_hits(text)
    total = sum(map(len, hits.values())) or 1
    out = []
    for name, words in hits.items():
        # The most used matching word is the subtopic, e.g. Transport > metro.
        subtopic = max(sorted(set(words)), key=words.count)
        out.append({"name": name, "subtopic": subtopic, "terms": sorted(set(words)),
                    "confidence": round(min(0.95, 0.5 + 0.12 * len(words) + 0.2 * len(words) / total), 2)})
    return sorted(out, key=lambda t: (-t["confidence"], t["name"]))


def explain(text: str, sent: dict, topic_list: list[dict], emotion_list: list[dict]) -> dict:
    """Plain reasons a reviewer can check against the comment itself."""
    terms = sent["terms"]
    positive = sorted({t["term"] for t in terms if t["polarity"] > 0})
    negative = sorted({t["term"] for t in terms if t["polarity"] < 0})
    reasons = []
    if terms:
        reasons.append(f"{len(positive)} positive and {len(negative)} negative terms were found.")
        negated = sorted({t["term"] for t in terms if t["negated"]})
        if negated:
            reasons.append("Reversed by a negation: " + ", ".join(negated) + ".")
    else:
        reasons.append("No opinion words were found, so the result is a weak guess.")
    model = sent.get("model")
    if model:
        verb = "agrees" if model["label"] == sent["label"] else "disagrees"
        reasons.append(f"The trained model {verb} (it says {model['label']}, {model['confidence']:.0%}).")
    keep = set(positive) | set(negative)
    return {
        "reasons": reasons, "positive_terms": positive, "negative_terms": negative,
        "important_terms": positive + [t for t in negative if t not in positive],
        "important_phrases": [s for s in sentences(text) if keep & set(tokenize(s))][:3],
        "topic_terms": {t["name"]: t["terms"] for t in topic_list},
        "emotion_terms": {e["label"]: e["terms"] for e in emotion_list},
    }


__all__ = ["aspects", "content_tokens", "emotions", "explain", "opinion", "sentiment", "topics"]
