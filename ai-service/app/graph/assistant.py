"""Question answering over one consultation's comments, with citations.

With an LLM: a LangChain agent chooses among read-only tools. Without one: the
best matching comments are quoted. Either way every citation is checked against
the comments that were actually retrieved.
"""

import json
import re
from collections import Counter

from langchain.agents import create_agent
from langchain_core.callbacks import CallbackManagerForRetrieverRun
from langchain_core.documents import Document
from langchain_core.messages import AIMessage
from langchain_core.retrievers import BaseRetriever
from langchain_core.tools import tool

from ..llm import provider
from ..nlp import similarity
from ..nlp.text import redact

_CITATION = re.compile(r"\[#(\d+)\]")

PROMPT = provider.RULES + (
    "\n\nAnswer questions about one consultation using the tools. Search before you answer. Cite each claim with the id of the comment "
    "it comes from, like [#12]. Give counts only from the statistics tool. If the comments do not answer the question, say so. "
    "Reply in the language of the question, in at most 150 words."
)


class CommentRetriever(BaseRetriever):
    """LangChain retriever over the comments Laravel sent with the request (nothing is indexed or kept)."""

    comments: list[dict]
    k: int = 8

    def _get_relevant_documents(self, query: str, *, run_manager: CallbackManagerForRetrieverRun) -> list[Document]:
        return [Document(page_content=c["text"], metadata={"id": c["id"], "sentiment": c.get("sentiment"), "score": c["score"]})
                for c in similarity.search(query, self.comments, self.k)]


def _tools(comments: list[dict], seen: dict[int, dict]):
    retriever = CommentRetriever(comments=comments)

    @tool
    def search_comments(query: str) -> str:
        """Find comments about a subject. Use a few key words in English or Bengali."""
        docs = retriever.invoke(query)
        for d in docs:
            seen[d.metadata["id"]] = {"id": d.metadata["id"], "text": d.page_content, "sentiment": d.metadata["sentiment"]}
        return json.dumps([{"id": d.metadata["id"], "sentiment": d.metadata["sentiment"], "text": redact(d.page_content)} for d in docs], ensure_ascii=False)

    @tool
    def comment_statistics(topic: str = "") -> str:
        """Count comments by sentiment, opinion and topic. Leave topic empty for the whole consultation."""
        rows = [c for c in comments if not topic or topic.lower() in " ".join(c.get("topics") or []).lower()]
        return json.dumps({
            "comments": len(rows), "sentiment": Counter(c.get("sentiment") or "unknown" for c in rows),
            "opinion": Counter(c.get("opinion") or "unknown" for c in rows),
            "topics": Counter(t for c in rows for t in c.get("topics") or []),
        }, ensure_ascii=False)

    return [search_comments, comment_statistics]


def _extractive(question: str, comments: list[dict], notice: str) -> dict:
    docs = CommentRetriever(comments=comments, k=5).invoke(question)
    citations = [{"id": d.metadata["id"], "text": d.page_content, "sentiment": d.metadata["sentiment"]} for d in docs]
    if citations:
        counts = Counter(c["sentiment"] for c in citations if c["sentiment"])
        mix = ", ".join(f"{n} {label}" for label, n in counts.most_common())
        answer = f"These {len(citations)} comments match your question best" + (f" ({mix})" if mix else "") + ":\n" + "\n".join(
            f"• {c['text'][:200]} [#{c['id']}]" for c in citations)
    else:
        answer = "No comment on this consultation matches that question."
    return {"answer": answer, "citations": citations, "generated_by": "rules", "notice": notice}


def answer(question: str, comments: list[dict], title: str = "", model=None) -> dict:
    seen: dict[int, dict] = {}
    try:
        chat = model or provider.get_model()
        agent = create_agent(chat, _tools(comments, seen), system_prompt=PROMPT)
        state = agent.invoke({"messages": [("user", f"Consultation: {title}\nQuestion: {question}")]}, {"recursion_limit": 14})
    except provider.LLMUnavailable as e:
        return _extractive(question, comments, str(e))
    except Exception as e:
        provider.log.warning("Assistant failed: %s", type(e).__name__)
        return _extractive(question, comments, "The language model could not be reached.")
    last = state["messages"][-1]
    text = last.text if isinstance(last, AIMessage) else ""
    if not text or provider.stop_reason(last) in provider._STOPPED:
        return _extractive(question, comments, "The language model did not finish its answer.")
    # Only comments that a tool returned may be cited.
    text = _CITATION.sub(lambda m: m.group(0) if int(m.group(1)) in seen else "", text)
    cited = list(dict.fromkeys(int(i) for i in _CITATION.findall(text)))
    result = {"answer": text.strip(), "citations": [seen[i] for i in cited], "generated_by": "llm"}
    if not cited:
        result["notice"] = "This answer cites no comment. Check it before you use it."
    return result
