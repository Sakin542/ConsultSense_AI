# AI service

FastAPI service that Laravel calls. It analyses comments in English, Bengali and mixed text, and keeps no comments except in report drafts that are waiting for review.

```bash
python3 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
uvicorn app.main:app --port 8001     # API docs at http://localhost:8001/docs
pytest && ruff check .
```

The first start trains the sentiment model and takes about ten seconds.

## How it works

| Part | What it does |
|---|---|
| `app/nlp` | Rules: cleaning, language detection, sentiment, aspects, emotions, opinion, topics, keywords, entities, suggestions, questions, concerns, spam and toxicity flags, priority, similarity |
| `app/ml` | Trains and compares logistic regression, naive Bayes, random forest and XGBoost; reviewer corrections are added when retraining |
| `app/llm` | LangChain: builds the model for the configured provider and runs structured calls |
| `app/graph/comment_graph.py` | LangGraph: runs the analysis steps in parallel, asks the LLM only when the rules are unsure |
| `app/graph/consultation.py` | LangGraph: insights, report draft, citation check, then a pause until a person approves |
| `app/graph/assistant.py` | LangChain agent that answers questions and cites the comments it used |

## Language model

`LLM_PROVIDER=none` is the default: everything runs on rules and trained models, and no comment leaves the server. Set it to `anthropic`, `openai` or `ollama` to turn on second opinions, written summaries, translation and the conversational assistant. Emails, phone numbers and ID numbers are removed before any text is sent. If a call fails, the rules answer instead, and every result says which one produced it (`generated_by`). Translation has no rule-based version and returns 503.

The default Anthropic model, `claude-opus-5-6`, requires an organization that allows 30-day data retention.

## Limits

- The bundled dataset is 132 sentences written for this project. In cross-validation the rules score about 0.80 F1 and the best trained model about 0.54, but the rules and the sentences share an author, so real comments will score lower. Collect reviewer corrections before you rely on the numbers.
- There is no transformer model. Bengali is handled by word lists and character features.
- Sarcasm, dialect and spelling variation are often missed without an LLM. Low-confidence results are marked `needs_review`.
