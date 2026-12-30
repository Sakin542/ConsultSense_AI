# Roadmap status

**Done** means built and tested. **Partly** names what is missing.

| Steps | Area | Status |
|---|---|---|
| 1 to 5 | Project, interface, API base, sign-in, database | Done |
| 6 to 9 | Consultations, connected interface, comments, moderation | Done |
| 10 to 12 | Text cleaning, languages, sentiment | Done. Translation needs a language model |
| 13 to 23 | Aspects, emotions, opinions, topics, keywords, entities, similarity, concerns, suggestions, questions, contradictions | Partly. Based on word lists and rules, so new wording is missed. No subtopics |
| 24 to 27 | Consensus, trends, anomalies, priority | Done |
| 28 to 31 | Summaries, explanations, human review | Done. Aspects cannot be corrected by hand |
| 32 to 34 | Evaluation, fairness, dataset | Partly. Accuracy by language, not by category. The dataset is 132 sentences written for this project |
| 35 | Models | Partly. Logistic regression, naive Bayes, random forest and XGBoost are compared. **No transformer and no trained Bengali or multilingual model** |
| 36 to 41 | Prediction API, Laravel link, Redis, queues, Horizon, automatic analysis | Done |
| 42 to 44 | Analytics, sentiment, topics | Done |
| 45 to 47 | Stakeholders, geography, engagement | Partly. Districts and divisions are tables, not a map |
| 48 to 50 | Comparison, search, filters | Done |
| 51 to 57 | Dashboards, notifications, alerts, lifecycle, outcomes, transparency | Done |
| 58 | Reports | Partly. One report per consultation plus the analytics page. No report builder |
| 59 | Export | Partly. CSV and JSON files. CSV opens in Excel, PDF is made by the browser. No native `.xlsx` or chart images |
| 60 to 62 | API, security, privacy | Done |
| 63 | Testing | Partly. Backend, AI service and some interface tests. No load test |
| 64 to 66 | Performance, monitoring, backup | Partly. No external error tracking. Not measured with large data |
| 67 | Documentation | Done |
| 68 | CI/CD | Partly. Tests and image builds run on every pull request. No automatic deployment |
| 69 | Deployment | Partly. The production setup is ready. **It is not deployed**: a server, domain and mail account are needed |
| 70 | Final system | The whole path from draft to published outcome works |

## Language model and agents

| Feature | Status |
|---|---|
| Choice of provider: none, Anthropic, OpenAI, Ollama | Done. When a call fails, the rules answer |
| LangChain structured answers, LangGraph workflows, pause for human approval | Done |
| Assistant that answers from comments and cites them, simple explanations, drafted replies, translation | Done, tested with a simulated model. **Not yet tried with a real provider** |
| Personal data removed before text is sent, comments marked as untrusted | Done |
| Voice input and read-aloud in Bengali and English | Done, depends on the browser |

## Possible next steps

Vector database and search inside PDF and scanned documents, help with writing a comment, a question builder, policy version comparison, campaign and bot detection, cost and speed tracking for the language model, a map, a transformer model for Bengali.
