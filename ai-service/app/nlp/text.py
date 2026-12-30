"""Preprocessing: cleaning, language detection, tokenising, lemmas, sentences, redaction."""

import re
import unicodedata
from functools import lru_cache

from . import lexicons as lx

_TOKEN = re.compile(r"[a-z]+(?:['’-][a-z]+)*|[\u0980-\u09FF]+|\d+(?:\.\d+)?")
_SENTENCE = re.compile(r"(?<=[.!?।])\s+|\n+")
_IRREGULAR = {
    "children": "child", "women": "woman", "men": "man", "worst": "worst", "worse": "worse", "buses": "bus",
    "went": "go", "paid": "pay", "bus": "bus", "less": "less", "this": "this", "always": "always", "was": "was",
    "does": "does", "has": "has", "is": "is", "access": "access", "services": "service", "taxes": "tax",
    "prices": "price", "fares": "fare", "trees": "tree", "fees": "fee", "during": "during", "nothing": "nothing",
    "housing": "housing", "training": "training", "warning": "warning", "confusing": "confusing",
    "disappointing": "disappointing", "delayed": "delay", "crowded": "crowded", "overcrowded": "overcrowded",
    "worried": "worried", "satisfied": "satisfied", "frustrated": "frustrated", "disappointed": "disappointed",
    "disabled": "disabled", "polluted": "polluted", "surprised": "surprised", "shocked": "shocked", "need": "need",
    "excited": "excited", "tired": "tired", "expected": "expected", "scared": "scared", "recycling": "recycling",
}


def clean(text: str) -> str:
    """Unicode NFC, no control characters or markup, single spaces. Keeps the author's wording."""
    text = unicodedata.normalize("NFC", text)
    text = re.sub(r"<[^>]{1,200}>", " ", text)
    text = "".join(c for c in text if c in "\n\u200c\u200d" or unicodedata.category(c)[0] != "C")
    text = re.sub(r"([!?.])\1{2,}", r"\1", text)
    return re.sub(r"[ \t]+", " ", re.sub(r"\s*\n\s*", "\n", text)).strip()


def tokenize(text: str) -> list[str]:
    return _TOKEN.findall(unicodedata.normalize("NFC", text).lower().replace("’", "'"))


@lru_cache(maxsize=20000)
def lemma(token: str) -> str:
    """Small rule-based English lemmatiser. Bengali tokens are matched by stem instead."""
    if token in _IRREGULAR:
        return _IRREGULAR[token]
    if not token.isascii() or len(token) < 4 or token in lx.POSITIVE or token in lx.NEGATIVE:
        return token
    if token.endswith("ies"):
        return token[:-3] + "y"
    if token.endswith(("ches", "shes", "sses", "xes")):
        return token[:-2]
    if token.endswith("s") and not token.endswith(("ss", "us", "is", "ous")):
        return token[:-1]
    for suffix in ("ing", "ed"):
        if token.endswith(suffix) and len(token) - len(suffix) >= 3:
            base = token[: -len(suffix)]
            if base[-1] == base[-2] and base[-1] not in "ls":
                return base[:-1]
            known = lx.POSITIVE | lx.NEGATIVE
            return base + "e" if base + "e" in known or base.endswith(("v", "c", "at", "iz")) else base
    return token


def lemmas(text: str) -> list[str]:
    return [lemma(t) for t in tokenize(text)]


def is_bengali(token: str) -> bool:
    return "\u0980" <= token[0] <= "\u09ff"


# Case endings allowed after a short stem, so "বাস" (bus) does not match "বাসা" (house).
_ENDINGS = {"", "ে", "ের", "টি", "টা", "টির", "তে", "কে", "র", "গুলো", "গুলোর", "য়", "ও", "ই"}


def stem_match(token: str, stem: str) -> bool:
    return token.startswith(stem) and (len(stem) > 3 or token[len(stem):] in _ENDINGS)


def matches(token: str, english: set[str], bengali: list[str]) -> bool:
    if is_bengali(token):
        return any(stem_match(token, stem) for stem in bengali)
    return token in english


def content_tokens(text: str) -> list[str]:
    """Lemmas without stop words, numbers and one-letter tokens."""
    return [
        t for t in lemmas(text)
        if len(t) > 2 and not t[0].isdigit() and t not in lx.STOPWORDS and t not in lx.STOPWORDS_BN
    ]


def sentences(text: str) -> list[str]:
    return [s.strip() for s in _SENTENCE.split(text) if s.strip()]


def detect_language(text: str) -> dict:
    """en, bn or mixed. Romanised Bengali counts as mixed. Shares are by token."""
    tokens = [t for t in tokenize(text) if not t[0].isdigit()]
    if not tokens:
        return {"code": "und", "confidence": 0.0, "bengali_share": 0.0, "romanised": False}
    bengali = sum(is_bengali(t) for t in tokens) / len(tokens)
    latin = [t for t in tokens if not is_bengali(t)]
    romanised = len(latin) > 0 and sum(t in lx.BANGLISH for t in latin) / len(latin) >= 0.25
    if bengali >= 0.9:
        code, confidence = "bn", bengali
    elif bengali <= 0.1 and not romanised:
        code, confidence = "en", 1 - bengali
    else:
        code, confidence = "mixed", 0.8
    return {"code": code, "confidence": round(confidence, 2), "bengali_share": round(bengali, 2), "romanised": romanised}


_PII = [
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"), "[email]"),
    (re.compile(r"(?:\+?88)?0?1[3-9]\d{2}[-\s]?\d{6}\b"), "[phone]"),
    (re.compile(r"(?:\+?৮৮)?০?১[৩-৯][০-৯]{8}"), "[phone]"),
    (re.compile(r"\b(?:\d{17}|\d{13}|\d{10})\b"), "[id-number]"),
]


def redact(text: str) -> str:
    """Removes emails, phone numbers and national ID numbers before text goes to an LLM."""
    for pattern, label in _PII:
        text = pattern.sub(label, text)
    return text


def preprocess(text: str) -> dict:
    cleaned = clean(text)
    return {
        "cleaned": cleaned,
        "normalized": " ".join(tokenize(cleaned)),
        "tokens": tokenize(cleaned),
        "lemmas": content_tokens(cleaned),
        "sentences": sentences(cleaned),
        "language": detect_language(cleaned),
        "contains_personal_data": redact(cleaned) != cleaned,
    }
