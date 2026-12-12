# Motion

[Back to design docs](README.md)

Animations use [Framer Motion](https://motion.dev) and a few CSS keyframes. The standard easing curve is `[0.22, 1, 0.36, 1]`: a quick start and a long, soft landing.

<div align="center">

| How It Works spotlight | Filtering consultations |
| --- | --- |
| <img src="../screenshots/motion-how-it-works.gif" width="100%" alt="How It Works steps highlighting in turn"> | <img src="../screenshots/motion-consultations.gif" width="100%" alt="Consultation cards rearranging when a category is picked"> |
| **Posting a comment** | **Analytics dashboard** |
| <img src="../screenshots/motion-comment.gif" width="100%" alt="A comment being typed, analysed and posted"> | <img src="../screenshots/motion-analytics.gif" width="100%" alt="Dashboard counters and charts animating in"> |

</div>

## Principles

1. **Reveal, don't decorate.** Content enters once as you scroll to it, then stays still.
2. **Loops are slow and small.** Anything that repeats (sway, float, gradients, the network) takes at least 5 seconds per cycle and moves only a few pixels.
3. **Reduced motion wins.** `MotionConfig reducedMotion="user"` in `main.jsx` turns off Framer Motion transforms. A CSS media query cuts all keyframe animations to a single instant frame. Timers such as rotating words and the How It Works spotlight do not start.

## Page level

| Animation | Timing | Detail |
| --- | --- | --- |
| Page transition | 0.35 s | Leaving page fades up 10 px, new page fades in from 16 px below |
| Scroll progress bar | spring (stiffness 120, damping 24) | Thin red bar across the top that fills as you scroll |
| Network background | continuous | Up to 90 drifting dots, lines fade in under 130 px apart. Pauses when the tab is hidden. One still frame with reduced motion |
| Hero background | 1.6 s in, then 26 s loop | Fades and scales in, slow Ken Burns drift, slight parallax and fade as you scroll |
| Marquee | 32 s loop | Analysis types scroll sideways under the navbar |

## Text

| Animation | Component | Timing |
| --- | --- | --- |
| Word reveal | `WordReveal` | Each word slides up from a mask with a 6 degree tilt, 0.75 s per word, 0.07 s apart. Hero plays on load, others on scroll |
| Rotating word | `RotatingWords` | New word flips up every 2.4 s, 0.55 s transition. Width stays fixed to the longest word |
| Gradient shine | `.text-shine` | Blue to purple to green slides through the text every 6 s |
| Highlighter | `Marker` | Band sweeps left to right in 0.9 s after a 0.35 s delay |
| Typewriter | `useTypewriter` | Types at 70 ms per letter, holds 1.5 s, deletes, moves to the next phrase |
| Handwritten note | `HandNote` | Clip-path wipe left to right over 1.4 s, like writing |
| Scribble | `Scribble` | SVG path draws over 1.1 s |
| Eyebrow | `SectionHeading` | 24 px blue line grows in 0.6 s, then the label slides in from the left |
| Logo wordmark | `Logo` | Letters rise in one by one, 35 ms apart. The red dot bounces every 3.5 s |

## Components

| Animation | Where | Timing |
| --- | --- | --- |
| Reveal | `Reveal` | Fade and 28 px lift, 0.6 s, once at 20 % visibility |
| Stagger | `Stagger` + `item` | Children fade and lift 22 px, 0.08 s apart |
| Card hover | `card-hover` | Lifts 4 px with a deeper shadow, 0.3 s |
| Icon pop | `.icon-pop` | Icon bubble scales to 112 % and tilts 8 degrees with an overshoot, 0.35 s |
| How It Works spotlight | Home | Active step every 1.8 s: icon lifts 8 px and scales to 108 % on a spring, pulsing ring in the step colour, blue title. Arrows nudge 6 px forward in a 1.2 s loop, staggered |
| Floating card | `Floating` | Springs in from 60 % scale and -8 degrees, then floats 12 px up and down every 6 s |
| Leaf sway | `animate-sway` | Rotates between -5 and 5 degrees every 5 s |
| Consultation filter | Consultations | Cards use layout animation to slide into new positions, fading and scaling from 95 % |
| Logo mark | `Logo` | Bubble outline draws in 0.9 s, bars bounce between heights in 1.3 to 1.8 s loops, star spins every 4.7 s |
| Live dot | Status indicators | Tailwind `animate-ping` |
| 404 icon | Not found | Wobbles from -20 degrees to rest over 1 s |
| Submit button | Comment form | Icon swaps to a spinner, label to "Analyzing…" |

## Adding a new animation

1. Prefer `Reveal`, `Stagger` or an existing component before writing a new one.
2. Use the standard easing and keep entrances between 0.3 s and 0.9 s.
3. If it repeats, check it with reduced motion turned on in your operating system.
4. Keep the real text available to screen readers when you split or swap words.
