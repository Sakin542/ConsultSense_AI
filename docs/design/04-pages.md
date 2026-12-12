# Pages

[Back to design docs](README.md)

Screenshots are captured from the frontend running on demo data at 1440 × 900 (desktop) and 390 × 844 (mobile).

## Public site

### Home `/`

<div align="center">
<img src="../screenshots/home.png" width="100%" alt="Home page hero">
</div>

Sections, top to bottom ([`Home.jsx`](../../frontend/src/pages/Home.jsx)):

| # | Section | Design |
| --- | --- | --- |
| 1 | **Hero** | Watercolour Dhaka panorama behind a white fade. Handwritten note "Your feedback shapes a better tomorrow" with a leaf. Headline "Every Voice Matters. Turn Feedback Into Insight." with "Insight." in the moving gradient and a drawn underline. A typewriter line cycles through Collect Feedback, Analyze Sentiment and more. Buttons: Explore Consultations (black) and How It Works (outline). Right side: the people illustration with Positive, Neutral and Concerned chips |
| 2 | **Listen to the community** | Narrow heading column where the last word rotates (community, citizens, public, people), a drawn scribble and a link. Three featured consultation cards. "Real people. Real feedback. Real change." note on the right |
| 3 | **How It Works** | Light band. Four steps (Collect, Analyze, Discover, Act) in coloured icon bubbles joined by nudging arrows. A spotlight moves from step to step. "Better communities start with your voice." note on the left |
| 4 | **The challenge** | "Thousands of Voices, One Clear Picture" with a highlighter on "Clear Picture". Comment-journey card on the left. Eight challenge cards on the right, stretched to the height of the left column |
| 5 | **Why ConsultSense AI?** | Gradient title, two paragraphs, quick-links card, four principle cards |
| 6 | **Core features** | Light band. "Intelligence for Every Comment", signals card, nine feature cards in three columns |
| 7 | **About us** | Mission (black card) and vision cards, then six value cards |
| 8 | **Who it serves** | "A Digital Agora for All" with "Agora" in gradient, review-loop card, six role cards |
| 9 | **Call to action** | Black rounded banner. "Your voice shapes tomorrow's" plus a rotating word (policy, services, streets, schools) in light gradient. Take-part card on the right |

<div align="center">

| How It Works | Core features |
| --- | --- |
| <img src="../screenshots/how-it-works.png" width="100%" alt="How It Works section"> | <img src="../screenshots/features.png" width="100%" alt="Core features section"> |

</div>

### Consultations `/consultations`

<div align="center">
<img src="../screenshots/consultations.png" width="100%" alt="Consultations list">
</div>

- Title "Open Consultations" with a one-line description.
- Search field and a status select on one row, category pills below (All, Transport, Environment, Health, Climate, Education, Housing, Digital Governance).
- Three-column card grid. Cards animate into their new places when the filter changes.
- A floating "Tips for a useful comment" card in the header area on wide screens.

### Consultation detail `/consultations/:id`

<div align="center">
<img src="../screenshots/consultation-detail.png" width="100%" alt="Consultation detail">
</div>

- Back link, category and status chips, large title, organisation, dates and comment count.
- Lifecycle tracker across the full width.
- Main column: About this proposal, numbered consultation questions, the comment form, and the public feedback list with sentiment filters.
- Side column: Sentiment overview donut (aggregated, AI-generated), main topics, and accepted languages.
- Each comment shows author or Anonymous, time, language, text, then sentiment, opinion-type and provenance chips, with Reply and Report actions.

### Transparency `/transparency`

<div align="center">
<img src="../screenshots/transparency.png" width="100%" alt="Transparency page">
</div>

Sections ([`Transparency.jsx`](../../frontend/src/pages/Transparency.jsx)):

1. **Hero:** soft blue-to-green rounded panel, "Open by default. Accountable by design." with "Accountable" in blue. Promise chips (Every comment kept, AI checked by people, Decisions published) and a fan of three consultation photo cards.
2. **The consultation journey:** "Where every consultation stands". Pick a stage to filter.
3. **The public record:** consultation cards with a stage track and sentiment bar. Shows 8, then expands.
4. **Published outcomes, "You said. We listened.":** how a published outcome report is laid out.
5. **How the record stays honest, "Four layers, always labelled":** Your words, untouched (original), AI reads and sorts (AI), People check the AI (human-reviewed), The institution answers (official).
6. **Privacy band, "Transparent about decisions. Private about people.":** No identities exposed, Aggregated results only, Every change on record.

### Login and register `/login`, `/register`

- Full-screen watercolour background (`auth-background.jpg`).
- Centred heading, then a frosted white card (90 % opacity, blur, lift shadow).
- Fields with leading icons. Register adds a full name and a role select (Citizen, Participant, Moderator, Analyst, Reviewer, Consultation Manager, Organization Manager).

### Not found

Centred 404: a tilted search icon tile wobbles into place, a large "404", a short apology and a black "Return home" button.

### Mobile

<div align="center">

| Home | Consultations |
| --- | --- |
| <img src="../screenshots/mobile-home.png" width="260" alt="Home on mobile"> | <img src="../screenshots/mobile-consultations.png" width="260" alt="Consultations on mobile"> |

</div>

- The navbar collapses to the logo and a menu button.
- The hero headline wraps word by word, and the illustration moves below the buttons.
- All grids become a single column. Handwritten notes and side illustrations hide below their breakpoint.

## Signed-in area

### Dashboard `/dashboard`

<div align="center">
<img src="../screenshots/dashboard.png" width="100%" alt="Citizen dashboard">
</div>

- Welcome banner "Welcome back, Name!" with the citizen illustration and a date range.
- Four stat cards in two columns: Consultations Participated In, Feedback Submitted, Replies Received, Active Discussions. Each has an ink doodle.
- Side column: Recent Activity and Your Profile.
- Recommended Consultations list, then a sentiment donut and topic bars.
- "Real people. Real feedback. Real change." note image beside the insights banner.

### Analytics `/dashboard/analytics`

<div align="center">
<img src="../screenshots/analytics.png" width="100%" alt="Analytics dashboard">
</div>

- Eyebrow "ANALYTICS DASHBOARD", title "Public feedback insights" and an Export report button.
- Tabs: **Overview**, **Intelligence**, **Review Queue** (with a red count) and **Models**. The selected tab is remembered for the session.
- Overview: six KPI cards (consultations, comments, AI predictions, participants, human-reviewed, awaiting review), a 14-day sentiment trend line chart with a dashed anomaly marker, and the sentiment split donut.
- Intelligence: topic table with comment counts, a positive and negative split bar and trend, emotion distribution bars, opinion classification and a keyword cloud.
- Review Queue: low-confidence predictions waiting for a person.
- Models: model versions and evaluation metrics.

### My Feedback, Notifications, Profile, Settings

Share one pattern: a page title with a subtitle, white panels, and a friendly empty state (icon, title, text and a call-to-action button) when there is nothing to show.
