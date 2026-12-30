import pytest


def body(comments, **extra):
    return {"title": "Bus fares", "comments": comments, **extra}


def test_token_is_required(client):
    assert client.post("/v1/comments/analyze", json={"text": "good"}, headers={"Authorization": "Bearer wrong"}).status_code == 401
    assert client.get("/health", headers={"Authorization": ""}).json()["status"] == "ok"


def test_production_refuses_to_start_without_a_strong_token(monkeypatch):
    from fastapi.testclient import TestClient

    from app.config import get_settings
    from app.main import app

    monkeypatch.setenv("APP_ENV", "production")
    get_settings.cache_clear()
    with pytest.raises(RuntimeError), TestClient(app):
        pass


def test_analyze_and_batch(client, comments):
    one = client.post("/v1/comments/analyze", json={"text": "The bus is excellent"}).json()
    assert one["sentiment"]["label"] == "positive" and one["model_version"]
    many = client.post("/v1/comments/batch", json={"comments": comments}).json()["results"]
    assert [r["id"] for r in many] == [c["id"] for c in comments]


@pytest.mark.parametrize("payload", [{"text": "  "}, {"text": "x" * 10001}, {"text": "ok", "unknown": 1}])
def test_bad_input(client, payload):
    assert client.post("/v1/comments/analyze", json=payload).status_code == 422


def test_insights_show_disagreement(client, comments):
    r = client.post("/v1/consultations/insights", json=body(comments)).json()
    assert r["sentiment"]["negative"]["count"] == 3
    assert "Transport" in r["disagreement"]
    assert r["contradictions"][0]["needs_review"]
    assert r["questions"] and r["suggestions"]


def test_report_waits_for_a_person_then_finishes_once(client, comments):
    draft = client.post("/v1/reports", json=body(comments)).json()
    assert draft["status"] == "awaiting_review" and draft["draft"]["generated_by"] == "rules"
    url = f"/v1/reports/{draft['run_id']}/review"
    done = client.post(url, json={"approved": True, "executive_summary": "Edited by a person."}).json()
    assert done["report"]["executive_summary"] == "Edited by a person." and done["report"]["human_edited"]
    assert client.post(url, json={"approved": True}).status_code == 404


def test_rejected_report_has_no_content(client, comments):
    run = client.post("/v1/reports", json=body(comments)).json()["run_id"]
    assert client.post(f"/v1/reports/{run}/review", json={"approved": False}).json()["report"] is None


def test_assistant_without_llm_quotes_comments(client, comments):
    r = client.post("/v1/assistant", json=body(comments, question="What do people say about the fare?")).json()
    assert r["generated_by"] == "rules" and {1, 2} <= {c["id"] for c in r["citations"]}


def test_translation_needs_an_llm(client):
    r = client.post("/v1/translate", json={"text": "hello", "target": "bn"})
    assert r.status_code == 503 and r.json()["code"] == "llm_unavailable"


def test_retraining_uses_corrections(client):
    r = client.post("/v1/models/retrain", json={"corrections": [{"text": "Fare hike again, wow, thanks", "label": "negative"}]}).json()
    assert r["metrics"]["by_source"]["reviewer"] == 1
    assert "Not an estimate" in r["metrics"]["note"]
