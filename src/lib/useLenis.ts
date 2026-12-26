"use client";
import { useEffect } from "react";
import Lenis from "lenis";

let lenis: Lenis | null = null;

export function getLenis(): Lenis | null {
  return lenis;
}

export function useLenis(): void {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Section targets carry the 56px header clearance via `scroll-mt-14`;
    // keeping the Lenis offset at 0 avoids double-counting it and landing with
    // the previous section (or the dark hero plate) still visible on screen.
    lenis = new Lenis({ autoRaf: true, anchors: { offset: 0 } });
    return () => {
      lenis?.destroy();
      lenis = null;
    };
  }, []);
}
