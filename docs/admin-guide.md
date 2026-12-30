# Admin guide

*Admin Dashboard* lists what is waiting: comments, replies, reports, AI labels, questions and alerts.

## Run a consultation

| Stage | What to do |
|---|---|
| Draft | Fill in the form. Paste the **policy text**: the simple explanation and drafted replies use it. Add questions and documents |
| Review | A last internal check. Publishing is only possible from here |
| Published | Every verified user is notified. It closes by itself after the last day |
| Closed | No new comments. Finish the moderation queue |
| Analysis | Write the AI report under *Insights*, correct it, approve it. Then fill in the outcome |
| Outcome published | Participants are notified, and the decision is on the transparency page |

## Moderate

*To approve* holds new comments. *Flagged by AI* shows possible spam, abuse, duplicates or personal data with the reason. The AI only points; you decide. A reason is required to reject or hide, and the author sees it.

Set `COMMENTS_AUTO_APPROVE=true` in Laravel's environment to publish unflagged comments without waiting.

## Check the AI

*AI review* lists the labels the AI is unsure about. Confirm or correct them. Each decision counts in *AI Models* as agreement and becomes training data for *Train with reviewer corrections*. Look at the gap between languages there: a large gap means one group is read less well.

## Answer

*Questions & Ideas* lists questions found in comments. Your answer appears on the consultation page. *Draft with AI* under a comment proposes a reply; read it before you publish it.

## Export

*Comments* exports what the filters show as CSV (opens in Excel) or JSON. *Print or PDF* on *Insights* and *Analytics* uses the browser's print window. Names are left out of exports.

## Follow the system

*System & Audit* shows the services, the AI queue and who did what. The job dashboard is at `/horizon`.
