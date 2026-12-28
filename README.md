# Melos Alidema — Portfolio

Personal portfolio and case studies for Melos Alidema, full-stack developer (Kosovo).

**Stack:** Next.js 16 (App Router, static export) · TypeScript · Tailwind CSS v4 · Motion (React) · Lenis · next/font (Fraunces / Instrument Sans / Geist Mono)

## Commands

```bash
npm install
npm run dev        # develop at http://localhost:3000
npm run build      # build the static export into out/
npm run lint       # eslint
npx tsc --noEmit   # typecheck
npm run preview    # serve the built export
```

## Project structure

```
src/app/            layout (fonts, metadata, chrome) · page (home) · globals.css tokens
                    work/[slug]/  case studies · sitemap.ts · robots.ts
src/components/layout/   Nav · MobileNav · Footer · SmoothScroll · TransitionLink
                         RouteCurtain · LocalTime
src/components/ui/       Reveal · MaskedLines · MetaLabel · Magnetic · ArrowLink · SectionHead
src/components/sections/ InteractiveInkHero · ink/InkBackdrop · ink/HeroAmbientLight · ink/inkScene · Work · About · Experience · Skills · Education · Contact
src/components/work/     ProjectPlate (sticky numbered card) · WorkIndex (fixed stack rail)
src/content/        site.ts · projects.ts · resume.ts
src/lib/            motion.ts · useLenis.ts · useSectionSpy.ts · useFinePointer.ts
public/work/        project screenshots (WebP, captured from the live sites)
docs/plans/         implementation plan + refinement audit
```

## Dark theme and Digital Ink hero

The whole portfolio shares the near-black Digital Ink theme through semantic tokens in `src/app/globals.css`: `paper`/`night #08090D`, `surface #10121A`, porcelain text and signal `#F5F5F5`, silver body `#C4C9D5`, meta `#98A7CA`, and hairlines at low silver alpha. Work plates, About facts, all later sections, case studies, footer, mobile menu, 404, route curtain, favicon, browser theme color and the social preview follow the same dark palette.

The opening plate is a self-contained WebGL scene, with no extra dependency: one fragment shader in `ink/inkScene.ts` draws the Fourier ink boundary, the cobalt-violet glass architecture, the localized pointer refraction and the wet-edge lighting. `ink/InkBackdrop.tsx` handles sizing, eased pointer state, visibility/tab pausing, adaptive DPR, pause/play and the static fallback. `ink/HeroAmbientLight.tsx` adds three slow CSS radial light fields behind the canvas and grid; only the four specified blue/violet colors are used. `InteractiveInkHero.tsx` keeps the original hero copy, hierarchy and actions.

- Fine pointers get contour deformation, five-layer parallax and near-cursor liquid refraction; touch gets slower automatic motion only.
- Ambient blue (35% peak, anchored 72%/48%), violet (~10% peak, 80%/65%) and faint blue haze (~7% peak, 60%/45%) animate transform/opacity on 28s, 32s and 35s loops with no blur filters or JavaScript per frame. Positions shift on tablet and mobile to protect the copy. They pause when the hero scrolls out of view, when the tab is hidden, or when Pause motion is pressed.
- `prefers-reduced-motion` draws one static WebGL frame and static ambient lights, with no pointer listeners or animation loop.
- A visible Pause/Play control freezes and resumes both background layers; it is hidden when reduced motion or the static SVG fallback is active.
- The transparent header uses porcelain/silver ink over the hero; on scroll it becomes a 56px dark header with a hairline. The mobile menu opens on a near-black overlay.
- Anchor targets use `scroll-mt-14` with Lenis `offset: 0`, so sections land exactly below the fixed header.
- `public/og.png` is regenerated from the dark Digital Ink hero; regenerate it if the hero composition changes. The hero footer keeps its full availability line clear of the 20px falloff veil on short screens.

## Before launch

- `NEXT_PUBLIC_SITE_URL` (Netlify → Site configuration → Environment variables) overrides the
  canonical origin; without it the site falls back to `https://melosalidema.netlify.app`.
- **Casa Sole:** `https://casasole.netlify.app/` currently returns 401 (Netlify visitor
  protection). Disable the protection so the live link works for visitors.
- Regenerate `/public/og.png` (1200×630) if the hero composition changes.
- `public/MelosAlidema_CV_C1.pdf` is the downloadable CV served by the hero CTA: the owner's
  C1 export, with the in-progress Probit entry removed before publishing. When the CV changes,
  replace this file and update the `href`/`download` pair in `InteractiveInkHero.tsx`.

## Deploying (Netlify)

`netlify.toml` builds `npm run build` and publishes `out/`. Every push to the production
branch goes live; PRs get preview URLs.
