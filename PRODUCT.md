# PRODUCT.md — Melos Alidema Portfolio

## Offer

A personal portfolio and seven case studies for **Melos Alidema**, full-stack developer (Pozheran, Kosovo). Goal: win full-stack roles and freelance work by showing real, live products and the craft behind them.

## Users & jobs

| User | Context | Job |
|---|---|---|
| Recruiter / hiring manager | Skimming, 60 seconds | Decide if this person ships real things → open a live project |
| Potential client | Evaluating taste + reliability | See proof of work, understand the stack, make contact |
| Dev peer | Verifying craft | Check the details: motion, a11y, code quality, live links |

## Facts vs assumptions

**Facts (verifiable):**
- Seven products: stayinkosovo.netlify.app, nuraskincare-dev.netlify.app, godrivekorea.com, copperkitchen.netlify.app and geo-land.netlify.app — all verified live on 2026-10-08 and re-checked 2026-10-09. casasole.netlify.app is currently Netlify-protected (owner action required); Fixpoint's public artifact is its demo video (the repository is private).
- stay-in-kosovo repository is public on GitHub.
- Role history, education, certificates, languages: from the user's own CV.
- Contact details: from the user's own CV; Instagram (https://www.instagram.com/melosalidema/) is portfolio-only and deliberately excluded from the CV.

**Assumptions (flagged for confirmation before launch):**
- "Available for work" status.

## Non-goals

No blog, no CMS, no fabricated testimonials, metrics, client logos or awards. Nothing on the page that cannot be traced to a live URL or the CV.

## Content gaps (designed around, easy to fill)

- **Portrait photo** — not available; the About section uses a facts card instead. A portrait slot can replace or sit beside it.
- **OG image** — a 1200×630 capture of the dark Digital Ink hero (`public/og.png`); regenerate if the hero composition changes.

## Accessibility target

WCAG 2.2 AA target across the dark theme: keyboard pass with visible focus (skip link, nav, menu, plates), contrast on `#08090D` and `#10121A` (metadata 8.26:1, body 12.00:1, headline/accent/CTA 18.25:1), reduced-motion path, semantic landmarks, one h1 per page, alt text on all images, dark `color-scheme` and browser theme color.

Digital Ink hero: the WebGL layer and atmospheric light layer are decorative (`aria-hidden`, `pointer-events-none`). Fine pointers get organic mask deformation, multi-layer parallax and local refraction; touch devices get the slower automatic ink motion only. Three soft blue/violet CSS light fields drift behind the artwork (28s/32s/35s) with no blur filters or extra colors: blue peaks at 35% centered around 72%/48%, violet near 10% at 80%/65%, and faint blue haze near 7% at 60%/45% on desktop, with responsive shifts on tablet and mobile. A visible Pause/Play motion control pauses both the WebGL scene and the ambient lights; they also pause when the hero leaves view or the tab is hidden. Reduced-motion users get one static frame and static ambient light, with no pointer listeners or toggle. Without WebGL, a static vector artwork from the same silhouette is shown and the toggle is removed. Without JavaScript, hero copy remains visible with a static fallback shape. The canvas and lights end at the hero boundary and do not bleed into Work or later sections.

## Success criteria

- A recruiter reaches a live product in ≤2 clicks from the hero.
- Zero console errors; no horizontal overflow at 320–1920px.
- The site still reads completely with JavaScript animations disabled.
- All hero copy, actions and bottom metadata fit inside the first viewport at 320×568, 375×667, 390×844, 820×1180, 1024×768, 1280×720, 1440×900 and 1920×1080.
- “See the work” and nav links land each section directly under the fixed header, with no strip of the hero left above the next section.
- The “Available for work — Pozheran, Kosovo, time” line clears the hero’s bottom fade at every tested size.
- The whole portfolio (home sections, project cards, case studies, footer, mobile menu, 404 and browser chrome) uses the near-black Digital Ink theme; links, forms and content remain unchanged.
