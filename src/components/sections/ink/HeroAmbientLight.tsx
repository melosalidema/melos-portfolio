"use client";

import { useEffect, useRef } from "react";

/**
 * Hero-only atmospheric light: three soft blue/violet radial fields drifting
 * behind the ink canvas. Animation is pure CSS (transform + opacity); this
 * component only pauses it when the hero is off-screen or the tab is hidden.
 * Reduced-motion users see the static resting composition.
 */
export function HeroAmbientLight({ paused }: { paused: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const hero = root?.closest("section");
    if (!root || !hero) return;

    let inView = true;
    let tabHidden = document.hidden;

    const sync = () => {
      root.dataset.paused = !inView || tabHidden || paused ? "true" : "false";
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        inView = entry.isIntersecting;
        sync();
      },
      // The fixed header hides the top 56px of the plate; ignore that band so
      // the lights stop as soon as the visible hero has scrolled away.
      { rootMargin: "-64px 0px 0px 0px", threshold: 0 },
    );
    io.observe(hero);

    const onVisibility = () => {
      tabHidden = document.hidden;
      sync();
    };
    document.addEventListener("visibilitychange", onVisibility);
    sync();

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [paused]);

  return (
    <div ref={rootRef} aria-hidden="true" className="hero-ambient">
      <span className="ambient-light ambient-light--blue" />
      <span className="ambient-light ambient-light--violet" />
      <span className="ambient-light ambient-light--haze" />
    </div>
  );
}
