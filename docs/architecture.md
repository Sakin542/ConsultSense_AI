# Architecture

```mermaid
flowchart LR
    B["Browser<br/>React"] -->|"/api/v1, session cookie"| L["Laravel API"]
    L --> M[("MySQL")]
    L --> R[("Redis<br/>queues, cache")]
    R --> H["Horizon workers"]
    S["Scheduler"] --> H
    H -->|"shared token"| A["AI service<br/>FastAPI"]
    L -->|"shared token"| A
    A -.->|"only if configured"| P["LLM provider"]
    H --> M
```

The browser talks only to Laravel. The AI service has no database access and is not public.

## What happens to a comment

```mermaid
flowchart TD
    C["Comment sent"] --> Q["AnalyzeComment job on the ai queue"]
    Q --> N["Clean, detect language, remove personal data"]
    N --> F["In parallel: sentiment, aspects, emotion, opinion, topics,<br/>keywords, entities, suggestions, questions, concerns, flags"]
    F --> U{"Confidence below 0.7<br/>and LLM configured?"}
    U -->|yes| X["Second opinion from the LLM"]
    U -->|no| S["Priority and explanation"]
    X --> S
    S --> D["Stored in comment_insights and the result tables"]
    D --> W{"Flagged, urgent or unsure?"}
    W -->|yes| V["Moderation queue, alert or AI review"]
    C --> MOD["A moderator approves or rejects"]
```

The steps are a LangGraph graph in `ai-service/app/graph/comment_graph.py`.

## What happens to a report

An administrator asks for a report. The graph in `consultation.py` computes insights, writes a draft, checks that every cited comment exists, and then pauses. The paused state is kept in SQLite, so it survives a restart. When a person approves it, Laravel publishes the text; until then only administrators see it.

## Decisions

| Decision | Reason |
|---|---|
| Rules and small models first, LLM optional | Works without a key, without cost and without comments leaving the server |
| AI flags but never rejects or hides | A wrong flag must not silence a citizen |
| The first answer and the human correction are both kept (`ai_feedback`) | It measures agreement and gives training data |
| Analysis runs in a queue | Sending a comment stays fast, and an AI outage loses nothing: `ai:analyze-missing` catches up every hour |
| One current row per comment in `comment_insights` | Dashboards and filters read one indexed table; history stays in `ai_analyses` |
| Groups under 5 people are hidden in analytics | A district and an occupation can identify someone |
| Cookie session instead of tokens in the browser | A script cannot read the session |
