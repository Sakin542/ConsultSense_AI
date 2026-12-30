import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.graph.consultation import report_graph


@pytest.fixture(scope="session")
def data_dir(tmp_path_factory):
    return tmp_path_factory.mktemp("storage")


@pytest.fixture(autouse=True)
def settings(monkeypatch, data_dir):
    """Every test starts with no LLM, whatever the developer's own environment says."""
    monkeypatch.setenv("APP_ENV", "testing")
    monkeypatch.setenv("DATA_DIR", str(data_dir))
    monkeypatch.setenv("AI_SERVICE_TOKEN", "test-token")
    for key in ("LLM_PROVIDER", "LLM_MODEL", "LLM_API_KEY", "LLM_BASE_URL"):
        monkeypatch.setenv(key, "none" if key == "LLM_PROVIDER" else "")
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()
    report_graph.cache_clear()


@pytest.fixture
def client():
    from app.main import app

    with TestClient(app, headers={"Authorization": "Bearer test-token"}) as c:
        yield c


@pytest.fixture
def comments():
    rows = [
        ("The new bus fare is too expensive for poor families", "negative"),
        ("Bus fare is too expensive for students", "negative"),
        ("I oppose the fare increase, it is unfair", "negative"),
        ("I support the bus plan, the service is excellent", "positive"),
        ("Great bus service, I support this", "positive"),
        ("The bus network is good and convenient", "positive"),
        ("You should add more buses at night", "neutral"),
        ("When will the new route start?", "neutral"),
    ]
    return [{"id": i, "text": t, "sentiment": s} for i, (t, s) in enumerate(rows, start=1)]
