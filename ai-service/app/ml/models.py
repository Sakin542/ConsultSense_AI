"""Trainable sentiment classifiers, cross-validated comparison and fairness breakdown.

The bundled dataset is small and was written for this project, so it proves the
pipeline works; it is not evidence of accuracy on real comments. Labels that
reviewers correct in the admin panel are added through `extra` when retraining.
"""

import csv
import json
import time
from collections import Counter
from datetime import UTC, datetime
from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.preprocessing import LabelEncoder

from ..nlp.classify import lexicon_sentiment
from ..nlp.text import detect_language, tokenize

DATASET = Path(__file__).with_name("dataset.tsv")
LABELS = ["positive", "negative", "neutral", "mixed"]


def normalise(text: str) -> str:
    return " ".join(tokenize(text))


def load_dataset(extra: list[dict] | None = None) -> list[dict]:
    with DATASET.open(encoding="utf-8") as f:
        rows = [{"language": r[0], "label": r[1], "text": r[2], "source": "seed"} for r in csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE)]
    for row in extra or []:
        if row["label"] in LABELS and row["text"].strip():
            rows.append({"language": detect_language(row["text"])["code"], "label": row["label"], "text": row["text"], "source": "reviewer"})
    # Cleaning: one row per normalised text; the newest (reviewed) label wins.
    return list({normalise(r["text"]): r for r in rows}.values())


def _features() -> FeatureUnion:
    return FeatureUnion([
        ("words", TfidfVectorizer(preprocessor=normalise, tokenizer=str.split, token_pattern=None, ngram_range=(1, 2), sublinear_tf=True)),
        ("chars", TfidfVectorizer(preprocessor=normalise, analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True)),
    ])


def candidates() -> dict[str, Pipeline]:
    models = {
        "logistic_regression": LogisticRegression(alpha=0.2, max_iter=1000, class_weight="balanced"),
        "naive_bayes": MultinomialNB(alpha=0.1),
        "random_forest": RandomForestClassifier(n_estimators=200, class_weight="balanced", random_state=7),
    }
    try:
        from xgboost import XGBClassifier

        models["xgboost"] = XGBClassifier(n_estimators=80, max_depth=3, learning_rate=0.2, n_jobs=2, random_state=7)
    except ImportError:
        pass
    return {name: Pipeline([("features", _features()), ("model", m)]) for name, m in models.items()}


def _scores(truth: list[str], predicted: list[str]) -> dict:
    precision, recall, f1, _ = precision_recall_fscore_support(truth, predicted, labels=LABELS, average="macro", zero_division=0)
    return {k: round(float(v), 3) for k, v in
            {"accuracy": accuracy_score(truth, predicted), "precision": precision, "recall": recall, "f1": f1}.items()}


def evaluate(rows: list[dict], folds: int = 5) -> dict:
    """Out-of-fold predictions for every model, so no row is scored by a model that saw it."""
    texts, truth = [r["text"] for r in rows], [r["label"] for r in rows]
    encoder = LabelEncoder().fit(truth)
    y = encoder.transform(truth)
    folds = min(folds, min(Counter(truth).values()))
    splitter = StratifiedKFold(folds, shuffle=True, random_state=7)
    predictions = {"lexicon_rules": [lexicon_sentiment(t)["label"] for t in texts]}
    for name, pipeline in candidates().items():
        predictions[name] = list(encoder.inverse_transform(cross_val_predict(pipeline, texts, y, cv=splitter)))
    results = []
    for name, predicted in predictions.items():
        entry = {"model": name, **_scores(truth, predicted)}
        entry["confusion_matrix"] = confusion_matrix(truth, predicted, labels=LABELS).tolist()
        entry["by_language"] = {
            lang: {"count": len(idx), "accuracy": round(float(np.mean([truth[i] == predicted[i] for i in idx])), 3)}
            for lang in ("en", "bn", "mixed") if (idx := [i for i, r in enumerate(rows) if r["language"] == lang])
        }
        accuracies = [v["accuracy"] for v in entry["by_language"].values()]
        entry["language_gap"] = round(max(accuracies) - min(accuracies), 3)
        entry["false_negative"] = sum(t == "negative" and p != "negative" for t, p in zip(truth, predicted, strict=True))
        entry["false_positive"] = sum(t != "negative" and p == "negative" for t, p in zip(truth, predicted, strict=True))
        entry["errors"] = [{"text": rows[i]["text"], "expected": truth[i], "predicted": str(predicted[i])}
                           for i in range(len(rows)) if truth[i] != predicted[i]][:10]
        results.append(entry)
    return {
        "labels": LABELS, "folds": folds, "size": len(rows),
        "by_language": dict(Counter(r["language"] for r in rows)), "by_source": dict(Counter(r["source"] for r in rows)),
        "results": sorted(results, key=lambda r: -r["f1"]),
        "note": "Cross-validated on a small dataset written for this project plus reviewer corrections. Not an estimate of accuracy on real comments.",
    }


class SentimentModel:
    """Logistic regression: its weights explain each prediction. A second opinion only, see classify.sentiment()."""

    def __init__(self, pipeline: Pipeline, version: str, metrics: dict):
        self.pipeline, self.version, self.metrics = pipeline, version, metrics

    def predict_one(self, text: str) -> tuple[str, float, list[str]]:
        vector = self.pipeline["features"].transform([text])
        model = self.pipeline["model"]
        probabilities = model.predict_proba(vector)[0]
        best = int(np.argmax(probabilities))
        contribution = vector.multiply(model.coef_[best]).tocsr()
        names = self.pipeline["features"].get_feature_names_out()
        top = sorted(zip(contribution.indices, contribution.data, strict=True), key=lambda p: -p[1])
        words = [names[i].removeprefix("words__") for i, w in top if w > 0 and names[i].startswith("words__")][:5]
        return str(model.classes_[best]), float(probabilities[best]), words


def train(directory: Path, extra: list[dict] | None = None) -> SentimentModel:
    started = time.perf_counter()
    rows = load_dataset(extra)
    metrics = evaluate(rows)
    pipeline = candidates()["logistic_regression"]
    pipeline.fit([r["text"] for r in rows], [r["label"] for r in rows])
    metrics["trained_at"] = datetime.now(UTC).isoformat()
    metrics["training_seconds"] = round(time.perf_counter() - started, 2)
    model = SentimentModel(pipeline, "sentiment-lr-" + datetime.now(UTC).strftime("%Y%m%d%H%M%S"), metrics)
    directory.mkdir(parents=True, exist_ok=True)
    temporary = directory / "sentiment.joblib.tmp"
    joblib.dump({"pipeline": pipeline, "version": model.version, "metrics": metrics}, temporary)
    temporary.replace(directory / "sentiment.joblib")
    with (directory / "history.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps({"version": model.version, "trained_at": metrics["trained_at"], "size": len(rows),
                            "scores": {r["model"]: r["f1"] for r in metrics["results"]}}) + "\n")
    return model


def load_or_train(directory: Path) -> SentimentModel:
    path = directory / "sentiment.joblib"
    if path.exists():
        try:
            saved = joblib.load(path)  # written only by train(), on this service's own volume
            return SentimentModel(saved["pipeline"], saved["version"], saved["metrics"])
        except Exception:  # an older scikit-learn wrote it
            pass
    return train(directory)


def history(directory: Path) -> list[dict]:
    path = directory / "history.jsonl"
    return [json.loads(line) for line in path.read_text().splitlines()][-20:] if path.exists() else []
