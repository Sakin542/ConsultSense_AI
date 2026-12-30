"""TF-IDF similarity over character n-grams, which also works for Bengali suffixes and typos."""

from collections import Counter

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .text import clean, content_tokens, tokenize

EXACT, NEAR, SIMILAR = 0.98, 0.8, 0.3


def _matrix(texts: list[str], words: bool = False):
    if words:
        vectorizer = TfidfVectorizer(analyzer=content_tokens, sublinear_tf=True)
    else:
        vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)
    docs = [" ".join(tokenize(clean(t))) for t in texts]
    try:
        return vectorizer.fit_transform(docs)
    except ValueError:  # only stop words or empty strings
        return None


def duplicates(text: str, others: list[dict]) -> list[dict]:
    """Earlier comments that say the same thing in (almost) the same words."""
    if not others:
        return []
    matrix = _matrix([text, *(o["text"] for o in others)])
    if matrix is None:
        return []
    scores = cosine_similarity(matrix[0], matrix[1:])[0]
    found = [
        {"id": others[i]["id"], "score": round(float(s), 3), "kind": "duplicate" if s >= EXACT else "near_duplicate"}
        for i, s in enumerate(scores) if s >= NEAR
    ]
    return sorted(found, key=lambda d: -d["score"])


def clusters(items: list[dict], threshold: float = SIMILAR, min_size: int = 1) -> list[dict]:
    """Greedy average-link grouping. Each group is represented by its most central member."""
    if not items:
        return []
    matrix = _matrix([i["text"] for i in items], words=True)
    if matrix is None or matrix.shape[1] == 0:
        return []
    sim = cosine_similarity(matrix)
    groups: list[list[int]] = []
    for i in range(len(items)):
        means = [float(np.mean(sim[i, g])) for g in groups]
        best = int(np.argmax(means)) if means else -1
        if means and means[best] >= threshold:
            groups[best].append(i)
        else:
            groups.append([i])
    out = []
    for group in sorted(groups, key=len, reverse=True):
        if len(group) < min_size:
            continue
        inner = sim[np.ix_(group, group)]
        centre = group[int(np.argmax(inner.sum(axis=1)))]
        words = Counter(w for i in group for w in set(content_tokens(items[i]["text"])))
        out.append({
            "size": len(group), "ids": [items[i]["id"] for i in group],
            "representative": {"id": items[centre]["id"], "text": items[centre]["text"]},
            "label": ", ".join(w for w, _ in words.most_common(3)),
            "cohesion": round(float(inner.mean()), 3),
        })
    return out


def search(query: str, items: list[dict], limit: int = 8) -> list[dict]:
    """Best matches for a question: topic words weigh most, spelling-tolerant n-grams break ties."""
    from .classify import topic_hits

    if not items:
        return []
    texts = [query, *(i["text"] for i in items)]
    chars, words = _matrix(texts), _matrix(texts, words=True)
    score = np.zeros(len(items))
    if chars is not None:
        score += 0.4 * cosine_similarity(chars[0], chars[1:])[0]
    if words is not None:
        score += 0.6 * cosine_similarity(words[0], words[1:])[0]
    wanted = set(topic_hits(query))
    if wanted:
        # Links a Bengali comment to an English question about the same topic.
        score += np.array([0.25 * len(wanted & set(topic_hits(i["text"]))) / len(wanted) for i in items])
    order = np.argsort(-score, kind="stable")[:limit]
    return [{**items[i], "score": round(float(score[i]), 3)} for i in order if score[i] > 0.05]


