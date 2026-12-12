# Design system

[Back to design docs](README.md)

The theme lives in the `@theme` block of [`frontend/src/index.css`](../../frontend/src/index.css). Tailwind CSS v4 turns each token into utility classes, for example `--color-ink` becomes `text-ink`, `bg-ink` and `border-ink`.

## Colour

<div align="center">

<img src="assets/palette.svg" width="100%" alt="Colour palette: surfaces and text, accents, sentiment and chart colours, pastel tints">

</div>

### Surfaces and text

| Token | Hex | Use |
| --- | --- | --- |
| `paper` | `#ffffff` | Page and card background |
| `ink` | `#111827` | Body text, headings, outlines, the dark primary button |
| `muted` | `#6b7280` | Secondary text, captions, axis labels |
| `line` | `#e5e7eb` | Borders and dividers |
| `peach` | `#eef2f7` | Quiet fills such as the 404 icon tile |
| `peach-soft` | `#f6f8fb` | Alternating section bands on the home page |
| `cream` | `#f7f8fa` | Hover fill for ghost buttons, skeleton loaders |
| `sand` | `#e9edf2` | Placeholder bars and tracks |

### Accents

| Token | Hex | Use |
| --- | --- | --- |
| `gold` | `#111827` | The primary accent. The name is historic: it is black. Primary buttons, the call-to-action banner, the mission card |
| `blue` | `#4c6ed1` | Links, eyebrow labels, focus and active states, the network background |
| `plum` | `#8b5cf6` | Secondary chart series, purple icon bubbles |
| `rose` | `#ef4444` | Notification counts, the scroll progress bar, the dot in the logo |
| `leaf` | `#2f9e57` | Hand-drawn leaf illustrations |

Anything with the `bg-gold`, `btn-primary` or `on-gold` class always gets white text. This rule is set outside the Tailwind layers so it always wins.

### Sentiment and charts

| Token | Hex | Meaning |
| --- | --- | --- |
| `pos` | `#138a72` | Positive |
| `neu` | `#9aa0ac` | Neutral |
| `mix` | `#c98a12` | Mixed |
| `neg` | `#e0412f` | Negative |
| `mix-text` | `#a16207` | Text on amber tints, where `mix` would be too light to read |

These four colours were checked for colour-vision-deficiency separation. Charts use them in the fixed order positive, neutral, mixed, negative (see the sentiment bar on every consultation card).

### Pastel tints

`tint-blue`, `tint-purple`, `tint-green`, `tint-amber`, `tint-red` and `tint-gray` sit behind chips, icon bubbles, chart tracks and alerts. Always pair a tint with its strong colour for text, for example `bg-tint-green text-pos`.

## Typography

| Role | Font | Weights | Token |
| --- | --- | --- | --- |
| Headings and buttons | Plus Jakarta Sans | 600, 700, 800 | `font-display` |
| Body and UI | Inter | 400, 500, 600 | `font-sans` (default) |
| Handwritten notes | Caveat | 600, 700 | `font-hand` |

Fonts load from Google Fonts in [`frontend/index.html`](../../frontend/index.html). All headings (`h1` to `h4`) use the display font with tight tracking.

| Element | Size | Example |
| --- | --- | --- |
| Hero heading | `text-[2.6rem]`, `sm:text-6xl`, `xl:text-[3.6rem]`, extra bold | "Every Voice Matters." |
| Section heading | `text-4xl`, `sm:text-5xl`, bold, `leading-[1.05]` | "How It Works" |
| Card title | `text-lg` display bold | "Large comment volumes" |
| Body | `text-base` or `text-lg` at `text-ink/75` or `text-muted` | Section introductions |
| Eyebrow | `text-xs` bold, `tracking-[0.16em]`, uppercase, blue | "THE CHALLENGE" |
| Handwritten note | `text-xl`, `sm:text-2xl`, Caveat, slightly rotated | "Your feedback shapes a better tomorrow" |

## Layout

- **Content width:** `max-w-7xl` with `px-4 sm:px-6` gutters.
- **Section rhythm:** `py-16` to `py-24`. Alternate sections use the `peach-soft` band with a top and bottom border.
- **Grids:** two-column splits are usually uneven (`0.75fr / 2.25fr` or `1.1fr / 0.9fr`) so the heading column stays narrow.
- **Background:** the body has a 44 px grid in `#f2f3f6`, like graph paper. The animated network sits behind it on public pages (see [Motion](05-motion.md)).

## Radius and shadow

| Token or class | Value | Use |
| --- | --- | --- |
| `rounded-2xl` | 16 px | Cards |
| `rounded-xl` | 12 px | Buttons and inputs |
| `rounded-full` | | Chips, icon bubbles, avatars, sentiment bars |
| `rounded-3xl` | 24 px | Large banners such as the call-to-action and the transparency hero |
| `shadow-soft` | `0 1px 2px / 0 10px 30px -12px` | Resting cards |
| `shadow-lift` | `0 2px 4px / 0 22px 44px -16px` | Hovered cards, primary buttons on hover, floating panels |

## Utility classes

Defined with `@utility` in `index.css`.

| Class | What it gives you |
| --- | --- |
| `card` | White, 16 px radius, hairline border, soft shadow |
| `card-hover` | Lifts 4 px and deepens the shadow on hover. Icon bubbles inside also pop (see `icon-pop`) |
| `btn` | 1.5 px ink border, 12 px radius, display font, pressed scale of 98 % |
| `btn-primary` | Black fill, white text, lifts on hover |
| `btn-dark` | Same as primary, using `ink` |
| `btn-ghost` | White fill, cream on hover |
| `chip` | Small pill: 12 px semibold text, border, tight padding |
| `input` | Full-width field with a blue focus ring |
| `label` | Display-font form label |
| `eyebrow` | Small blue uppercase label above section headings |
| `ring-dot` | Hollow red dot used as a bullet |
| `font-hand` | The Caveat handwriting font |

Components layer (plain classes):

| Class | Effect |
| --- | --- |
| `highlight` | Static blue highlighter band behind text |
| `text-shine` | Blue to purple to green gradient that slowly slides through the text |
| `text-shine-light` | The same in lighter tones, for dark surfaces |
| `icon-pop` | Bouncy scale and tilt when the parent `card-hover` is hovered |

## Status and provenance badges

From [`Badges.jsx`](../../frontend/src/components/ui/Badges.jsx).

| Consultation status | Label | Fill |
| --- | --- | --- |
| `draft` | Draft | White |
| `review` | In Review | Cream |
| `published` | Open | Green tint |
| `closing` | Closing Soon | Peach |
| `closed` | Closed | Grey tint |
| `analysis` | AI Analysis | Blue tint |
| `outcome_published` | Outcome Published | Black |

| Provenance | Label | Fill |
| --- | --- | --- |
| `original` | Original comment | White |
| `ai` | AI-generated | Blue tint |
| `human` | Human-reviewed | Green tint |
| `official` | Official outcome | Black |

## Accessibility

- Text colours meet WCAG AA on their intended backgrounds. Use `mix-text`, not `mix`, for text on amber.
- Focus is always visible: a 3 px `#93b4f5` outline with a 2 px offset.
- Sentiment is never shown by colour alone. Badges carry an icon and a label, and charts have legends with percentages.
- Animated headings keep the full sentence in a screen-reader-only span, and the animated copies are hidden from assistive technology.
- Reduced motion is respected everywhere (see [Motion](05-motion.md)).
