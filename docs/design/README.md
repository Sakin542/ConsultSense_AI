<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/logo-dark.svg">
  <img src="../assets/logo-light.svg" width="380" alt="ConsultSense AI">
</picture>

## Design documentation

The visual language, components, pages and motion of the ConsultSense AI frontend.

</div>

## Contents

| Document | What it covers |
| --- | --- |
| [Design system](01-design-system.md) | Colour tokens, typography, spacing, radius, shadows, utility classes |
| [Brand and illustration](02-brand.md) | Logo, hand-drawn accents, illustrations, photography, voice |
| [Components](03-components.md) | Every reusable component, grouped by role, with where it is used |
| [Pages](04-pages.md) | Each page section by section, with screenshots |
| [Motion](05-motion.md) | Every animation, its timing, and how reduced motion is handled |

## Design principles

1. **Calm and civic.** White surfaces on a faint grid, hairline borders and soft shadows. The interface should feel like a public notice board, not a sales page.
2. **Every voice is visible.** Feedback, sentiment and outcomes are shown openly. Aggregates come first, and individual comments stay one click away.
3. **AI is labelled, people decide.** AI-generated results always carry a provenance badge and are kept visually distinct from human-reviewed and official results.
4. **Bilingual by default.** Layouts and type are tested with English, Bengali and mixed text.
5. **Colour carries meaning.** Green, grey, amber and red always mean positive, neutral, mixed and negative. They are never used decoratively for anything else.
6. **Motion explains, then gets out of the way.** Animations reveal structure or show a process, play once where possible, and stop for people who prefer reduced motion.

## Source of truth

| Area | File |
| --- | --- |
| Tokens and utilities | [`frontend/src/index.css`](../../frontend/src/index.css) |
| Shared UI pieces | [`frontend/src/components/ui/`](../../frontend/src/components/ui/) |
| Layout (navbar, footer, backgrounds) | [`frontend/src/components/layout/`](../../frontend/src/components/layout/) |
| Pages | [`frontend/src/pages/`](../../frontend/src/pages/) |

When the code and these documents disagree, the code wins. Update the document in the same pull request as the change.
