# Components

[Back to design docs](README.md)

All components are in [`frontend/src/components/`](../../frontend/src/components/). Icons come from [Lucide](https://lucide.dev) at a 2 to 2.5 stroke width.

## Layout

| Component | File | Description |
| --- | --- | --- |
| `Navbar` | `layout/Navbar.jsx` | Sticky white bar with the logo, links (Home, About, Consultations, Transparency, How It Works, Who It Serves), Login and a black "Get Started" button. "Home" hides on mid-size screens. Collapses to a menu button on mobile. The active link is blue with an underline |
| `Marquee` | `layout/Marquee.jsx` | Black band under the navbar with the analysis types (Sentiment, Emotion, Opinion, Topics and more) scrolling sideways, separated by white sparkles |
| `Footer` | `layout/Footer.jsx` | Logo, link columns, and Log out when signed in |
| `Logo` | `layout/Logo.jsx` | Animated mark and wordmark (see [Brand](02-brand.md)) |
| `NetworkBackground` | `layout/NetworkBackground.jsx` | Fixed full-screen canvas of drifting blue dots that link up when close. Behind every public page except the home hero |
| `MainLayout` | `layouts/MainLayout.jsx` | Public shell: network background, red scroll-progress bar, navbar, animated page transitions, footer |
| `DashboardLayout` | `layouts/DashboardLayout.jsx` | Signed-in shell: dark sidebar (Dashboard, My Feedback, Consultations, Notifications with a count, Profile, Settings, and the city illustration), a top bar with search, a notification bell and the user menu |

## Building blocks

| Component | File | Description |
| --- | --- | --- |
| `SectionHeading` | `ui/SectionHeading.jsx` | Eyebrow, heading and optional subtitle. The eyebrow draws a short blue line, then slides in |
| `Reveal` | `ui/Motion.jsx` | Fades and lifts its children in once when scrolled into view |
| `Stagger` + `item` | `ui/Motion.jsx` | Grid wrapper whose children animate in one after another |
| `Floating` | `ui/Motion.jsx` | Pops an illustration card in with a spring, then floats it gently |
| `WordReveal` | `ui/AnimatedText.jsx` | Heading whose words slide up out of a mask. Can colour single words |
| `RotatingWords` | `ui/AnimatedText.jsx` | A word that cycles through a list in place, flipping up |
| `Marker` | `ui/AnimatedText.jsx` | Highlighter stroke that sweeps in behind text |
| `IconBubble` | `ui/Decor.jsx` | Icon in a pastel circle. Tones: blue, purple, green, amber, red |
| `HandNote`, `Leaf`, `Burst`, `Scribble` | `ui/Decor.jsx` | Hand-drawn accents (see [Brand](02-brand.md)) |

## Data display

| Component | File | Description |
| --- | --- | --- |
| `SentimentBadge` | `ui/Badges.jsx` | Chip with icon, label and optional confidence ("Positive · 94%") |
| `StatusBadge` | `ui/Badges.jsx` | Consultation status chip (Open, Closing Soon and so on) |
| `ProvenanceBadge` | `ui/Badges.jsx` | Original comment, AI-generated, Human-reviewed or Official outcome |
| `Tag` | `ui/Badges.jsx` | Neutral chip for topics and keywords |
| `SentimentBar` | `SentimentBar.jsx` | Thin segmented bar: positive, neutral, mixed, negative |
| `Lifecycle` | `Lifecycle.jsx` | Seven-step tracker: Draft, Review, Public Participation, Closing, Closed, AI Analysis and Review, Outcome Published. Done steps are ticked, the current one is filled black |
| `SentimentDonut` | `dashboard/Widgets.jsx` | Donut chart with the dominant share in the middle and a legend |
| `TopicBars` | `dashboard/Widgets.jsx` | Horizontal bars of topic share |
| `StatCard` | `dashboard/Widgets.jsx` | Icon, label, big number, monthly change and an ink doodle |
| `Panel` | `dashboard/Widgets.jsx` | Titled white panel with an optional "View All" link |
| `ActivityList` | `dashboard/Widgets.jsx` | Recent events with coloured icons and relative times |
| `RecommendedItem` | `dashboard/Widgets.jsx` | Consultation row with photo, category, status, dates and "View Details" |
| `ProfileSummary` | `dashboard/Widgets.jsx` | Avatar initials, role badge and a profile-completion bar |

## Cards

| Component | File | Used on | Description |
| --- | --- | --- | --- |
| `ConsultationCard` | `pages/Consultations.jsx` | Home, Consultations | Photo with category and status chips, title, organisation, two-line summary, sentiment bar, end date or days left, comment count and an arrow button. The bar always sits on the same line across a row |
| `CardSkeleton` | `pages/Consultations.jsx` | Home, Consultations | Pulsing placeholder with the same shape |
| `CommentJourneyCard` | `visuals/InfoCards.jsx` | Home, challenge section | "What happens to a comment": Submitted, Language detected, Analysed, Grouped, Reviewed |
| `SignalsCard` | `visuals/InfoCards.jsx` | Home, features | "One comment, many signals" chips |
| `QuickLinksCard` | `visuals/InfoCards.jsx` | Home, about | Shortcuts into the platform |
| `ReviewLoopCard` | `visuals/InfoCards.jsx` | Home, roles | The human review loop |
| `TakePartCard` | `visuals/InfoCards.jsx` | Home, call to action | Invitation to join a consultation |
| `CommentTipsCard` | `visuals/InfoCards.jsx` | Consultations | "Tips for a useful comment" |

## Available but not placed on a page

These are built and styled, ready to use.

| Component | File | Description |
| --- | --- | --- |
| `LiveAnalyzer` | `LiveAnalyzer.jsx` | Text box that analyses a comment in English, Bengali or both and shows sentiment, emotion and keywords with provenance |
| `LiveFeedPanel`, `LivePulsePanel` | `live/LivePanels.jsx` | A scrolling feed of incoming comments and a live pulse chart |
| `OpenNowCard` | `home/OpenNowCard.jsx` | "Open now" card with a pinging live dot |
| `InsightPreview` | `home/InsightPreview.jsx` | Preview of an insight report |
| `DonutCard`, `EmotionBarsCard`, `KeywordsCard`, `LanguageCard`, `AlertCard`, `SummaryCard`, `TrendCard`, `ReviewCard`, `CommentCard`, `PublicRecordCard` | `visuals/UiCards.jsx` | Illustration-style mini dashboards for marketing sections |

## Forms

| Piece | Look |
| --- | --- |
| Text field (`input`) | 12 px radius, hairline border, blue focus border with a soft blue ring |
| Auth field | Input with a leading icon and a display-font label |
| Comment box | Four-row textarea, "Post anonymously" checkbox, black Submit button that turns into a spinner with "Analyzing…" |
| Category filter | Row of pill buttons. The active one is filled grey |
| Status select | Native select styled like the input |
