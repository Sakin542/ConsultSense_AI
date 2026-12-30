"""The LLM paths, with a local stand-in for the provider. No test reaches a real model."""

import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage

from app.config import get_settings
from app.graph import assistant, consultation
from app.graph.comment_graph import analyze
from app.llm import chains, provider

UNCLEAR = "Oh wonderful, another fare rise"


@pytest.fixture
def claude(monkeypatch):
    """A tiny Anthropic Messages API. Queue replies in .replies, read requests from .requests."""

    class Server(HTTPServer):
        replies: list = []
        requests: list = []

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            self.server.requests.append(json.loads(self.rfile.read(int(self.headers["Content-Length"]))))
            text, stop = self.server.replies.pop(0)
            payload = json.dumps({
                "id": "msg_1", "type": "message", "role": "assistant", "model": "claude-opus-5-6", "stop_reason": stop, "stop_sequence": None,
                "content": [{"type": "text", "text": text}], "usage": {"input_tokens": 1, "output_tokens": 1},
            }).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, *args):
            pass

    server = Server(("127.0.0.1", 0), Handler)
    server.replies, server.requests = [], []
    threading.Thread(target=server.serve_forever, daemon=True).start()
    monkeypatch.setenv("LLM_PROVIDER", "anthropic")
    monkeypatch.setenv("LLM_API_KEY", "test")
    monkeypatch.setenv("LLM_BASE_URL", f"http://127.0.0.1:{server.server_port}")
    monkeypatch.setenv("NO_PROXY", "127.0.0.1")
    get_settings.cache_clear()
    yield server
    server.shutdown()


READING = {"sentiment": "negative", "emotion": "frustration", "opinion": "complaint", "confidence": 0.9, "sarcastic": True, "reason": "Sarcastic 'wonderful'."}


def test_request_has_no_fields_the_model_rejects(claude):
    claude.replies = [(json.dumps(READING), "end_turn")]
    chains.read_comment(UNCLEAR)
    sent = claude.requests[0]
    assert sent["model"] == "claude-opus-5-6" and sent["thinking"] == {"type": "adaptive"}
    assert sent["output_config"]["effort"] == "medium" and sent["output_config"]["format"]["type"] == "json_schema"
    assert not {"temperature", "top_p", "top_k", "tool_choice", "ls_structured_output_format"} & set(sent)


def test_personal_data_is_not_sent(claude):
    claude.replies = [(json.dumps({"text": "x"}), "end_turn")]
    chains.translate("My number is 01712345678", "bn")
    assert "01712345678" not in json.dumps(claude.requests)


@pytest.mark.parametrize("reply", [("{}", "refusal"), ('{"reply": "cut', "max_tokens"), ("not json", "end_turn")])
def test_unusable_answers_fall_back_to_rules(claude, reply):
    claude.replies = [reply]
    assert chains.draft_reply("When will it start?", "A bus plan.")["generated_by"] == "rules"


def test_second_opinion_only_for_uncertain_comments(claude, monkeypatch):
    analyze("This is an excellent and helpful proposal")
    assert claude.requests == []
    monkeypatch.setenv("REVIEW_THRESHOLD", "0.95")
    get_settings.cache_clear()
    claude.replies = [(json.dumps(READING), "end_turn")]
    result = analyze(UNCLEAR)
    assert result["sentiment"]["label"] == "negative" and result["sentiment"]["source"] == "llm"
    assert "Possible sarcasm" in result["review_reasons"]


def draft(ids):
    finding = [{"statement": "Fares are too high", "comment_ids": ids}]
    return {"executive_summary": "Summary", "public_opinion": "Divided", "concerns": finding, "suggestions": [], "important_issues": []}


def test_report_with_invented_citations_is_redrafted_then_cleaned(claude, comments):
    claude.replies = [(json.dumps(draft([999])), "end_turn"), (json.dumps(draft([1, 999])), "end_turn")]
    report = consultation.start_report("Bus fares", comments)["draft"]
    assert len(claude.requests) == 2 and "rejected" in json.dumps(claude.requests[1])
    assert report["concerns"][0]["comment_ids"] == [1] and report["generated_by"] == "llm"


class ToolModel(GenericFakeChatModel):
    def bind_tools(self, tools, **kwargs):
        return self


def test_assistant_agent_keeps_only_citations_it_retrieved(comments):
    call = {"name": "search_comments", "args": {"query": "fare expensive"}, "id": "1"}
    model = ToolModel(messages=iter([AIMessage("", tool_calls=[call]), AIMessage("Fares are too high [#1], and lions roam [#777].")]))
    result = assistant.answer("What about fares?", comments, model=model)
    assert result["generated_by"] == "llm" and [c["id"] for c in result["citations"]] == [1]
    assert "777" not in result["answer"]


def test_openai_and_ollama_need_a_model_name(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    get_settings.cache_clear()
    with pytest.raises(provider.LLMUnavailable):
        provider.get_model()
