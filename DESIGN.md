# DESIGN.md — Melos Alidema Portfolio

**Art direction sentence:** Digital Ink / Editorial Engineer — a near-black studio monograph in porcelain type, hairline rules, numbered plates and mono captions. One organic aperture reveals a cobalt-violet system architecture; behind it, restrained blue and violet atmospheric light slowly breathes around the artwork while the rest of the site stays quiet and dark.

**Brand attributes:** precise · technical · calm · quietly daring.

**Anti-references:** light-template resets, dark-purple SaaS gradients, neon cyberpunk frames, generic particle fields, spotlight followers, visible light orbs, lens flares, progress-bar skill meters, fake stats, logos or testimonials. The Digital Ink aperture is not a cursor follower or a spotlight: it is a single organic reveal mask whose contour, depth layers and refraction respond to the pointer, then settle on their own. The ambient light is not visible decoration: it is soft atmosphere behind the artwork.

## Palette (semantic tokens — `src/app/globals.css`)

The site-wide tokens now share the dark theme established by the hero. Every section, card, navigation state, case study, 404 and footer inherit these values.

| Token | Value | Role |
|---|---|---|
| `paper` | `#08090D` | page ground and footer/sticky header ground |
| `surface` | `#10121A` | raised plates, facts card, project cards, mobile menu |
| `ink` | `#F5F5F5` | primary text, display type (18.25:1 on `#08090D`) |
| `ink-2` | `#C4C9D5` | body copy and secondary links (12.00:1 on `#08090D`) |
| `ink-3` | `#98A7CA` | metadata, captions, indexes (8.26:1 on `#08090D`) |
| `line` | `rgba(196,201,213,0.16)` | hairlines across the site |
| `accent` | `#F5F5F5` | porcelain signal — CTA surface, active nav, selection background |
| `accent-deep` | `#D9DEEA` | porcelain hover |
| `paper-on-accent` | `#08090D` | dark text on porcelain controls (18.25:1) |
| hero `line` | `rgba(196,201,213,0.20)` | the hero's five-rule grid only |

### Hero atmospheric light (exact palette)

Only the four specified light colors appear in the ambient layer, alongside the `#08090D` ground:

| Name | Value |
|---|---|
| deep blue | `#142D70` |
| soft blue | `#3659BD` |
| violet | `#5942A5` |
| soft purple | `#7662C5` |

Existing artwork colors inside the ink aperture are unchanged. Blue/violet saturation beyond the ambient layer remains exclusive to the revealed artwork.

## Typography roles (unchanged)

- **Display — Fraunces**: h1/h2, project titles, the email link. Leading 0.98–1.08, tracking −0.02em, `text-display` clamp(3.5–8.5rem).
- **Body — Instrument Sans**: paragraphs, lede. `text-body` clamp(1–1.15rem), measure ≤68ch.
- **Meta — Geist Mono**: labels, indexes, dates, tags, buttons. Uppercase, tracking 0.14em, `text-meta` 0.78rem.

## Space, form, depth

- Gutter `clamp(1.25–4.5rem)`; section rhythm `clamp(5–9.5rem)`; hairline `.rule` separates blocks.
- **Radius 0 everywhere; no CSS shadows.** Depth on the page comes from `#10121A` plates, hairline borders and tonal contrast. Inside the WebGL artwork, depth comes from translucent strata, rims and cast shadows.
- One visible grid: five vertical rules in the hero only.
- `.ink-hero-falloff` is a 20px transparent-to-`#08090D` veil. The footer meta row keeps at least 8px clearance above it on compact short screens and 20px on standard screens, so the full “Available for work — Pozheran, Kosovo” line is never clipped.
- Compact short-viewport rules reduce only vertical rhythm so the hero fits inside 320×568, 375×667 and 1280×720 without changing copy or hierarchy.
- A fixed 3.5% screen-blended grain adds barely-there atmospheric texture on the dark ground.

## Motion language (`src/lib/motion.ts`)

- Eases: expo-out for reveals, cut for the curtain. Durations 0.3 / 0.6 / 0.9 / 1.2s. Stagger 0.06.
- Reveals: y+opacity once (`Reveal`), line masks (`MaskedLines`), hover scale ≤1.03, magnetic CTAs ≤12px (fine pointers, reduced-motion gated), cover-wipe route transitions (`TransitionLink` + `RouteCurtain`, now using the near-black ground).
- **Reduced motion:** curtain, Lenis, entrance choreography and magnetic drift are disabled; `MotionConfig reducedMotion="user"` is a second net. The Digital Ink renderer draws one static frame, registers no pointer listeners and runs no rAF. Ambient lights have `animation: none` and hold their static resting composition.
- **Work rail:** a fixed `01–07` index (`WorkIndex`, xl+ only) tracks the pinned plate while the work stack is active, with the current number in porcelain accent. Supplementary orientation only — aria-hidden, never interactive, moves only with the reader.
- **Continuous renderer — Digital Ink (`InkBackdrop`):**
  - **Load:** dark plate and hero copy first; aperture begins forming at ~0.1s, opens through a twist-and-scale deformation, and reaches its resting scale at ~2.1s. Content is never delayed or covered by an intro overlay.
  - **Idle:** contour harmonics and layer drift move slowly on cycles measured in tens of seconds; no obvious loop.
  - **Pointer (fine pointers only):** eased pointer coordinates drive (1) a local contour bulge or recession at the nearest boundary, (2) five artwork layers at different parallax depths, and (3) a localized push + transverse wave that refracts the artwork around the cursor. Distortion exists only near the cursor; there is no spotlight.
  - **Rest:** after ~1.05s without pointer movement, or when the pointer leaves the hero, presence and distortion decay smoothly back to zero while the scene continues its idle drift.
  - **Lifecycle:** pauses on tab hide, off-screen hero, explicit Pause, or lost WebGL context. Canvas backing DPR steps down if frame cadence stays slow. Compact devices render at ~40fps and slower scene time.
  - **Pause control:** the hero footer includes a visible `Pause motion` / `Play motion` button (icon-only on narrow phones with an accessible name). It freezes/resumes both the WebGL scene and the ambient lights. Hidden under reduced motion or a static fallback.
- **Atmosphere (`HeroAmbientLight`)** — pure CSS, behind the artwork:
  - Three independent radial fields in `#142D70`, `#3659BD`, `#5942A5`, `#7662C5`: a dominant blue field behind the aperture anchored at 72%/48%, a softer violet accent at 80%/65% around the artwork's lower-right, and a very faint blue haze at 60%/45% bridging toward the center.
  - Strength is restrained at the core: blue peaks at 35% opacity (33–37% through its cycle), violet at ~10% (9–10%), and haze at ~7% (6–8%). Each gradient falls to zero alpha before its edge; sizes are `clamp(620px, 68vw, 1040px)` (blue, aspect 1.08), `clamp(420px, 44vw, 700px)` (violet, aspect 1.3) and `clamp(560px, 58vw, 920px)` (haze, aspect 1.15).
  - Durations 28s, 32s and 35s with negative delays (−6s, −13s, −18s), each on a 0% → 50% → 100% looping transform/opacity path with `cubic-bezier(0.45, 0.05, 0.55, 0.95)`. Horizontal and vertical drift, scale and opacity all move very slowly, and each loop closes on its own starting state.
  - Only `transform` and `opacity` animate. No blur filters, no SVG blur, no canvas or JavaScript per frame. Gradients are sized with `closest-side`, so there is no hard edge.
  - A soft horizontal mask holds the left side at `#08090D`: 0 alpha through 30%, rising through 50%, full strength from 69% rightward. Isolation captures show the leftmost 25% of the hero unchanged from base.
  - Pauses when the hero is off-screen or the tab is hidden (`IntersectionObserver` with a 64px top margin so the header-covered strip does not count, plus `visibilitychange`), or when the reader presses Pause motion.

## Digital Ink hero architecture (`src/components/sections/`)

- **`InteractiveInkHero.tsx`** — the existing hero section, copy, hierarchy and actions, plus the pause control and falloff veil.
- **`ink/HeroAmbientLight.tsx`** — decorative, `aria-hidden`, non-interactive light field; owns the visibility pause state for the three CSS light elements.
- **`ink/InkBackdrop.tsx`** — WebGL setup, layout, pointer/lifecycle handling, visibility and intersection observers, pause controller, context-loss handling and static SVG fallback.
- **`ink/inkScene.ts`** — custom GLSL vertex/fragment shaders, Fourier silhouette, pointer timing, layout rules and fallback path sampling. No 3D engine or new dependency.
- **`Nav.tsx`** — transparent at the top of the home hero with porcelain/silver ink; on scroll it becomes the 56px dark header with a hairline. The mobile menu opens on the near-black overlay and the header switches back to light ink.
- **Anchor landing:** sections use `scroll-mt-14` (56px) and Lenis uses offset 0, so anchor navigation lands precisely below the fixed header. The hero cannot sit visibly beneath the header after “See the work” or nav jumps.

Z-order inside the isolated hero: section ground → ambient light (`z-0`) → InkBackdrop canvas/fallback (`z-1`) → five vertical grid rules (`z-2`) → hero content (`z-10`) → falloff veil (`z-20`). The fixed header (`z-40`) stays above all of it. Ambient light has no pointer events and cannot cover controls.

Only the hero contains the canvas. It is `aria-hidden`, `pointer-events-none`, and positioned inside the hero's overflow boundary. The ambient lights are clipped by the same boundary.

## Background

All sections below the hero share the `#08090D` ground with `#10121A` raised surfaces and grain. Work plates, About facts, Experience rows, Skills rows, Education lists, Contact, project case studies, 404 and Footer use the same semantic tokens; no canvas, particles, cursor follower or ambient light continues past the hero.

**Hero only:** WebGL Digital Ink aperture plus the three CSS ambient light fields behind it.

## Responsive principles

- Container 1500px; breakpoints from content failure (lg = sticky stacking boundary, xl = availability chip).
- Work plates: sticky numbered stacking ≥lg; plain stack below; project screenshots retain their original source colors inside dark `#10121A` frames.
- Mobile nav: full-screen near-black overlay with focus trap, Esc, scroll lock.
- Desktop: aperture sits opposite the left-aligned name, with a top clearance band for metadata; the ambient light anchors are 72%/48% for blue, 80%/65% for violet and 60%/45% for haze (their slow transforms drift a few percent around these points); left copy remains over near-black ground.
- Tablet (640–1023px): aperture occupies the upper-right; ambient blue shifts to 77%/39%, violet 88%/56%, haze 68%/38% to stay with the artwork while protecting the copy.
- Compact (<640px): aperture enters from the upper-right above the headline; ambient blue is centered at 84%/24%, violet at 95%/42% (up to 400px wide), haze at 70%/31% with a stronger horizontal mask (0 alpha to 34%, partial at 56%, full at 73%) protecting the copy. No pointer listeners act on touch.
- All type is clamp-scaled; grids collapse by re-composing, not by shrinking.

## Case-study imagery

Each case study carries two evidence plates: a full-bleed homepage capture, and one interior view of the live product (1440×900 WebP, lazy) with a mono caption stating exactly what it shows. Fixpoint (video-only) and Casa Sole (gated URL) carry no interior plate — no invented imagery. Social preview `public/og.png` is regenerated from the dark Digital Ink hero.

## Accessibility

- Decorative canvas and ambient layer are `aria-hidden`, `pointer-events-none`, and never receive focus; all copy, buttons, links and headings remain ordinary DOM.
- Reduced motion: one composed static WebGL frame, no rAF loop, no pointer listeners or distortion, no pause button; ambient lights hold a static low-opacity composition and their `animation-name` is `none`. Verified pixel-identical over time.
- Pause motion: 44px minimum target on touch, 32px high on fine pointers, freezes both the WebGL and ambient animations; label switches with `aria-label`.
- Contrast site-wide: headline/CTA/accent 18.25:1, body 12.00:1, metadata 8.26:1 on `#08090D` (still ≥7.6:1 on `#10121A`).
- All controls use the porcelain accent focus outline on the dark ground.
- No WebGL: static SVG artwork rendered from the same silhouette, ambient lights still present behind it, no dead pause control. No JavaScript: copy stays visible, the static noscript aperture renders, the route curtain stays parked off-screen, and the motion toggle is hidden.
- “Available for work — Pozheran, Kosovo, time” is fully visible above the falloff veil at all tested sizes, including 320×568, 375×667, 1280×720 and 1366×768.

## Intentional exceptions

- Hero shows the only visible grid; no other section repeats it.
- The whole portfolio now uses the dark theme; the project screenshots keep their own captured colors as content.
- Project plates carry their own screenshot accents; the site signal is porcelain on near-black.
- Ambient light colors are limited to the four specified palette values; the blue family is dominant, violet secondary, and the left side stays almost black.
