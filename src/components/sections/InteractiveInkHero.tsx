"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { InkBackdrop } from "@/components/sections/ink/InkBackdrop";
import { HeroAmbientLight } from "@/components/sections/ink/HeroAmbientLight";
import { MaskedLines } from "@/components/ui/MaskedLines";
import { MetaLabel } from "@/components/ui/MetaLabel";
import { Magnetic } from "@/components/ui/Magnetic";
import { ArrowLink } from "@/components/ui/ArrowLink";
import { LocalTime } from "@/components/layout/LocalTime";
import { DUR, EASE_OUT } from "@/lib/motion";
import { useReducedMotion } from "@/lib/useFinePointer";

/**
 * Digital Ink hero.
 *
 * The editorial composition, copy and actions are the existing portfolio's.
 * The dark plate, ambient light and interactive WebGL aperture are the only
 * layers here; the rest of the site shares the same near-black theme tokens.
 */
export function InteractiveInkHero() {
  const reduced = useReducedMotion();
  const [greeting, setGreeting] = useState(true);
  const [paused, setPaused] = useState(false);
  const [staticFallback, setStaticFallback] = useState(false);
  const showGreeting = greeting && !reduced;

  useEffect(() => {
    if (reduced) return;
    const id = window.setTimeout(() => setGreeting(false), 1900);
    return () => window.clearTimeout(id);
  }, [reduced]);

  return (
    <section
      aria-label="Introduction"
      className="ink-hero relative isolate flex min-h-[100svh] flex-col justify-between overflow-hidden px-gutter pb-10 pt-28"
    >
      <HeroAmbientLight paused={paused} />
      <InkBackdrop reduced={reduced} paused={paused} onFallbackChange={setStaticFallback} />

      {/* Visible grid rules: the editorial skeleton, now part of the dark plate. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] mx-auto hidden w-full max-w-[1500px] px-gutter lg:block"
      >
        <div className="relative h-full">
          {["left-0", "left-1/4", "left-1/2", "left-3/4", "right-0"].map((pos) => (
            <span key={pos} className={`absolute inset-y-0 ${pos} w-px bg-line/70`} />
          ))}
        </div>
      </div>

      <div className="ink-hero-content relative z-10 mx-auto flex w-full max-w-[1500px] flex-1 flex-col justify-between gap-16">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DUR.mid, ease: EASE_OUT, delay: 0.1 }}
          className="flex items-center justify-between gap-6"
        >
          <MetaLabel>Full-stack developer — Kosovo</MetaLabel>
          <MetaLabel className="hidden sm:block">Portfolio 2026</MetaLabel>
        </motion.div>

        <div className="ink-hero-main">
          <MaskedLines
            as="h1"
            trigger="load"
            delay={0.25}
            lines={[
              <>Melos</>,
              <>
                Alidema<span className="text-accent">.</span>
              </>,
            ]}
            className="font-display text-display leading-[0.98] tracking-[-0.02em]"
          />

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.mid, ease: EASE_OUT, delay: 0.7 }}
            className="ink-hero-copy mt-8 max-w-[54ch] text-body text-ink-2"
          >
            I build complete web products — marketplaces, storefronts, platforms — from the data
            model to the last hover state.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.mid, ease: EASE_OUT, delay: 0.85 }}
            className="ink-hero-actions mt-10 flex flex-wrap items-center gap-x-10 gap-y-6"
          >
            <Magnetic>
              <a
                href="#work"
                className="group inline-flex min-h-12 items-center gap-3 bg-accent px-7 font-mono text-meta uppercase tracking-[0.14em] text-paper-on-accent transition-colors hover:bg-accent-deep active:translate-y-px"
              >
                See the work
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M1 8h13M9 3l5 5-5 5" />
                </svg>
              </a>
            </Magnetic>
            <ArrowLink
              href="#contact"
              className="font-mono text-meta uppercase tracking-[0.14em] text-ink-2 hover:text-ink"
            >
              Get in touch
            </ArrowLink>
            <a
              href="/MelosAlidema_CV_C1.pdf"
              download="MelosAlidema_CV_C1.pdf"
              className="group/dl inline-flex min-h-11 items-center gap-2 font-mono text-meta uppercase tracking-[0.14em] text-ink-2 transition-colors hover:text-ink pointer-fine:min-h-0"
            >
              Download CV
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 transition-transform duration-300 group-hover/dl:translate-y-0.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                <path d="M8 1v11M3 7l5 5 5-5M2 15h12" />
              </svg>
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: DUR.mid, delay: 1.1 }}
          className="flex items-end justify-between gap-4"
        >
          <MetaLabel className="inline-flex items-start gap-3">
            <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
            <AnimatePresence mode="wait" initial={false}>
              {showGreeting ? (
                <motion.span key="sq" exit={{ y: -6 }} transition={{ duration: 0.2 }}>
                  Përshëndetje
                </motion.span>
              ) : (
                <motion.span
                  key="en"
                  initial={{ y: 6 }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  Available for work{" "}
                  <span className="whitespace-nowrap">
                    — Pozheran, Kosovo, <LocalTime />
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </MetaLabel>

          <div className="flex items-center gap-x-5 sm:gap-x-7">
            <MetaLabel className="hidden lg:block">07 projects — 2026</MetaLabel>
            {!reduced && !staticFallback ? (
              <button
                type="button"
                data-ink-motion-toggle=""
                onClick={() => setPaused((value) => !value)}
                aria-label={paused ? "Play motion" : "Pause motion"}
                className="group/pause inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap font-mono text-meta uppercase tracking-[0.14em] text-ink-3 transition-colors hover:text-ink focus-visible:text-ink pointer-fine:min-h-8"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 12 12"
                  className="size-3 shrink-0"
                  fill="currentColor"
                >
                  {paused ? (
                    <path d="M2.5 1.2 10.2 6l-7.7 4.8Z" />
                  ) : (
                    <>
                      <rect x="2" y="1.5" width="2.8" height="9" />
                      <rect x="7.2" y="1.5" width="2.8" height="9" />
                    </>
                  )}
                </svg>
                <span className="hidden sm:inline">{paused ? "Play motion" : "Pause motion"}</span>
              </button>
            ) : null}
          </div>
        </motion.div>
      </div>

      <div aria-hidden="true" className="ink-hero-falloff pointer-events-none absolute inset-x-0 bottom-0 z-20" />
    </section>
  );
}
