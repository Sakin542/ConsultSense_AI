# Brand and illustration

[Back to design docs](README.md)

## Logo

<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/logo-dark.svg">
  <img src="../assets/logo-light.svg" width="420" alt="ConsultSense AI logo">
</picture>

</div>

The mark is a **speech bubble holding four equaliser bars**: a voice becoming insight. The bars use the sentiment palette (green, amber, blue, red), and a small amber four-point star sits on the top-right corner.

| Part | Detail |
| --- | --- |
| Bubble | White fill, 2.6 px ink outline, rounded corners, tail at bottom left |
| Bars | `#138a72`, `#f5a524`, `#4c6ed1`, `#e0412f`, rounded ends |
| Star | `#f5a524` with a thin ink outline |
| Wordmark | "ConsultSense" in Plus Jakarta Sans bold, a red `.`, then "AI" |

**In the app** ([`Logo.jsx`](../../frontend/src/components/layout/Logo.jsx)) the logo is animated. The bubble outline draws itself in, the bars rise and fall like a live audio meter, the star spins, the letters of the wordmark rise in one by one and the red dot bounces every few seconds. With reduced motion the bars and star appear still.

**Static files** for documents and the README: [`logo-light.svg`](../assets/logo-light.svg) (dark text) and [`logo-dark.svg`](../assets/logo-dark.svg) (light text). Use a `<picture>` element so GitHub picks the right one.

**Do not** recolour the bars, put the logo on a busy photo without a white plate, or stretch it.

## Hand-drawn accents

From [`Decor.jsx`](../../frontend/src/components/ui/Decor.jsx). These keep the interface friendly and human next to the data.

| Accent | Look | Where |
| --- | --- | --- |
| `Leaf` | A sprig of five green leaves on an ink stem. Gently sways | Hero, How It Works, dashboard welcome |
| `Burst` | Three short ink strokes, like an exclamation in a sketch | Above section headings |
| `HandNote` | A tilted Caveat note that writes itself in | "Your feedback shapes a better tomorrow", "Real people. Real feedback. Real change.", "Better communities start with your voice." |
| `Scribble` | A loose double blue pen stroke that draws itself | Under the hero headline and the "Listen to the community" heading |
| `IconBubble` | A Lucide icon in a pastel circle, in one of five tones | Every feature, challenge, value and role card |

Rules: at most one hand-drawn note per section, and never on top of data.

## Illustration and imagery

| Asset | Style | Used on |
| --- | --- | --- |
| `hero-background.jpg` | Watercolour panorama of Dhaka: the parliament building, the lake, the skyline and the metro | Home hero, behind a white fade |
| Hero illustration | Ink-and-watercolour people around a table with speech bubbles ("Better transport for our city!", "More green spaces!") | Home hero, right side |
| `auth-background.jpg` | Matching watercolour scene | Login and register |
| `sidebar-city.png` | Ink city street with a bus and trees, "Better communities through your voice" | Dashboard sidebar |
| `welcome-citizen.png` | Citizen beside a government building, "Your opinion counts!" | Dashboard welcome banner |
| `stat-*.png` | Small ink doodles (clipboard, speech bubbles, envelope, group) | Dashboard stat cards |
| Consultation photos (`images/bd/`) | Real photographs of Bangladeshi places: metro, parks, hospitals, schools, rivers | Consultation cards and transparency hero |

Photo credits are listed in [`frontend/public/images/CREDITS.md`](../../frontend/public/images/CREDITS.md).

Illustration style: ink outlines with flat watercolour fills, warm yellows and leaf greens, diverse people, no gradients or 3D. Photographs are documentary, not stock-polished.

## Voice

- Plain, warm and direct. "Share your feedback", not "Submit input".
- Second person for citizens ("Your voice shapes tomorrow's policy"), neutral and precise for analysts ("Signed in as Analyst. Here is what the public is saying.").
- AI is described honestly: "AI-generated", "Results are reviewed by people". Never claim certainty the model does not have.
- Bengali and English sit side by side without apology: "English, বাংলা, or both, write freely."
