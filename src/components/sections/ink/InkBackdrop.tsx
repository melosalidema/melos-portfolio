"use client";

import { useEffect, useRef } from "react";
import {
  computeInkLayout,
  FALLBACK_INK_PATH,
  INK_FRAGMENT_SHADER,
  INK_TIMING,
  INK_VERTEX_SHADER,
  type InkLayout,
} from "./inkScene";

type InkBackdropProps = {
  reduced: boolean;
  paused: boolean;
  onFallbackChange?: (active: boolean) => void;
};

type Uniforms = {
  uCssSize: WebGLUniformLocation | null;
  uDpr: WebGLUniformLocation | null;
  uRadius: WebGLUniformLocation | null;
  uOrigin: WebGLUniformLocation | null;
  uPointer: WebGLUniformLocation | null;
  uPresence: WebGLUniformLocation | null;
  uEnergy: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uReveal: WebGLUniformLocation | null;
};

type Gpu = {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  buffer: WebGLBuffer;
  uniforms: Uniforms;
};

type MotionState = {
  time: number;
  rawX: number;
  rawY: number;
  rawQx: number;
  rawQy: number;
  qx: number;
  qy: number;
  presence: number;
  energy: number;
  inside: boolean;
  needsMap: boolean;
  travel: number;
  lastX: number;
  lastY: number;
  lastMove: number;
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("Digital Ink shader did not compile:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function initGpu(gl: WebGLRenderingContext): Gpu | null {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, INK_VERTEX_SHADER);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, INK_FRAGMENT_SHADER);
  if (!vertex || !fragment) {
    if (vertex) gl.deleteShader(vertex);
    if (fragment) gl.deleteShader(fragment);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("Digital Ink shader program did not link:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    return null;
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );

  const position = gl.getAttribLocation(program, "aPosition");
  if (position < 0) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    return null;
  }
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniforms: Uniforms = {
    uCssSize: gl.getUniformLocation(program, "uCssSize"),
    uDpr: gl.getUniformLocation(program, "uDpr"),
    uRadius: gl.getUniformLocation(program, "uRadius"),
    uOrigin: gl.getUniformLocation(program, "uOrigin"),
    uPointer: gl.getUniformLocation(program, "uPointer"),
    uPresence: gl.getUniformLocation(program, "uPresence"),
    uEnergy: gl.getUniformLocation(program, "uEnergy"),
    uTime: gl.getUniformLocation(program, "uTime"),
    uReveal: gl.getUniformLocation(program, "uReveal"),
  };

  return { gl, program, buffer, uniforms };
}

function emptyMotion(): MotionState {
  return {
    time: 0,
    rawX: 0,
    rawY: 0,
    rawQx: 0,
    rawQy: 0,
    qx: 0,
    qy: 0,
    presence: 0,
    energy: 0,
    inside: false,
    needsMap: false,
    travel: 0,
    lastX: 0,
    lastY: 0,
    lastMove: -100,
  };
}

function fallbackArt() {
  const plates = [
    { cx: 132, cy: 132, hw: 430, hh: 255, fill: "rgba(45,51,118,.78)", stroke: "#6976c8", grid: 0.38 },
    { cx: 72, cy: -22, hw: 402, hh: 236, fill: "rgba(69,67,150,.74)", stroke: "#7b8ada", grid: 0.32 },
    { cx: 132, cy: -150, hw: 372, hh: 216, fill: "rgba(56,88,170,.72)", stroke: "#87a5ee", grid: 0.27 },
    { cx: 74, cy: -300, hw: 340, hh: 195, fill: "rgba(72,111,202,.66)", stroke: "#b4c8ff", grid: 0.22 },
  ];

  return (
    <svg viewBox="-1160 -1160 2320 2320" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="ink-fb-atmos" cx="34%" cy="30%" r="82%">
            <stop offset="0" stopColor="#284f9a" />
            <stop offset="0.38" stopColor="#172f62" />
            <stop offset="0.7" stopColor="#211d4e" />
            <stop offset="1" stopColor="#090d22" />
          </radialGradient>
          <radialGradient id="ink-fb-violet" cx="72%" cy="72%" r="48%">
            <stop offset="0" stopColor="#7559b7" stopOpacity="0.62" />
            <stop offset="1" stopColor="#7559b7" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="ink-fb-edge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#dbe6ff" />
            <stop offset="0.45" stopColor="#6e84c9" />
            <stop offset="1" stopColor="#7559b7" />
          </linearGradient>
          <clipPath id="ink-fb-clip">
            <path d={FALLBACK_INK_PATH} />
          </clipPath>
        </defs>

        <g clipPath="url(#ink-fb-clip)">
          <rect x="-1160" y="-1160" width="2320" height="2320" fill="url(#ink-fb-atmos)" />
          <rect x="-1160" y="-1160" width="2320" height="2320" fill="url(#ink-fb-violet)" />

          <g fill="none" strokeLinecap="round">
            <ellipse
              cx="20"
              cy="-80"
              rx="760"
              ry="265"
              transform="rotate(-19 20 -80)"
              stroke="#5b7bd4"
              strokeWidth="11"
              opacity="0.46"
            />
            <ellipse
              cx="-30"
              cy="40"
              rx="520"
              ry="405"
              transform="rotate(32 -30 40)"
              stroke="#92a7e3"
              strokeWidth="8"
              opacity="0.34"
            />
            <path
              d="M -560 -350 L -240 -560 L 410 -570 L 810 60"
              stroke="#86a1e9"
              strokeWidth="7"
              opacity="0.46"
            />
            <path
              d="M -500 130 L 690 -90 L 560 450 L 80 610"
              stroke="#8773ca"
              strokeWidth="7"
              opacity="0.42"
            />
          </g>

          {[
            [-520, -320],
            [-250, -500],
            [420, -560],
            [665, -270],
            [680, 320],
            [290, 600],
            [-170, 510],
            [-510, 150],
            [360, -470],
            [575, 440],
            [70, 565],
            [-315, 400],
          ].map(([x, y], index) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r={index % 3 === 0 ? 34 : 24} fill="#456bca" opacity="0.22" />
              <circle cx={x} cy={y} r={index % 3 === 0 ? 16 : 11} fill="#b8c8f4" />
              <circle cx={x} cy={y} r={index % 3 === 0 ? 27 : 19} fill="none" stroke="#9bb5ee" strokeWidth="5" opacity="0.55" />
            </g>
          ))}

          {plates.map((plate, index) => (
            <g
              key={plate.cy}
              transform={`matrix(0.876 0.266 -0.581 0.354 ${plate.cx} ${plate.cy})`}
            >
              <rect
                x={-plate.hw + 24}
                y={-plate.hh + 38}
                width={plate.hw * 2}
                height={plate.hh * 2}
                rx="54"
                fill="#030614"
                opacity="0.34"
              />
              <rect
                x={-plate.hw}
                y={-plate.hh}
                width={plate.hw * 2}
                height={plate.hh * 2}
                rx="52"
                fill={plate.fill}
                stroke={plate.stroke}
                strokeWidth="13"
              />
              <rect
                x={-plate.hw + 32}
                y={-plate.hh + 28}
                width={plate.hw * 2 - 64}
                height={plate.hh * 2 - 56}
                rx="32"
                fill="none"
                stroke="#adc1f4"
                strokeWidth="5"
                opacity="0.3"
              />
              <rect
                x={plate.hw * 0.06}
                y={-plate.hh * 0.36}
                width={plate.hw * 0.44}
                height={plate.hh * 0.58}
                rx="20"
                fill="#78a0ef"
                fillOpacity="0.12"
                stroke="#b8ceff"
                strokeWidth="7"
                opacity="0.72"
              />
              <g stroke="#a7c0f4" strokeWidth="5" opacity={plate.grid}>
                {[-0.66, -0.32, 0.02, 0.36, 0.7].map((f) => (
                  <line
                    key={`v${f}`}
                    x1={plate.hw * f}
                    y1={-plate.hh * 0.9}
                    x2={plate.hw * f}
                    y2={plate.hh * 0.9}
                  />
                ))}
                {[-0.58, -0.22, 0.14, 0.5].map((f) => (
                  <line
                    key={`h${f}`}
                    x1={-plate.hw * 0.9}
                    y1={plate.hh * f}
                    x2={plate.hw * 0.9}
                    y2={plate.hh * f}
                  />
                ))}
              </g>
              <circle
                cx={plate.hw * 0.31}
                cy={-plate.hh * 0.32}
                r="17"
                fill="#f0f4ff"
                opacity={index === 3 ? 1 : 0.72}
              />
            </g>
          ))}

          <path
            d="M -720 590 C -390 500 -120 690 170 590 C 390 510 560 500 840 590 L 840 760 L -720 760 Z"
            fill="#5667b9"
            opacity="0.42"
          />
          <path
            d="M -720 590 C -390 500 -120 690 170 590 C 390 510 560 500 840 590"
            fill="none"
            stroke="#cfdcff"
            strokeWidth="9"
            opacity="0.36"
          />
        </g>

        <path
          d={FALLBACK_INK_PATH}
          fill="none"
          stroke="url(#ink-fb-edge)"
          strokeWidth="18"
          opacity="0.86"
        />
    </svg>
  );
}

/**
 * Hero-only WebGL layer for the Digital Ink reveal.
 *
 * - Geometry, mask, refraction and lighting are rendered in one fragment shader.
 * - Pointer coordinates live in refs; no React state updates run per frame.
 * - Animation pauses when hidden, off-screen, or paused by the reader.
 * - `prefers-reduced-motion` draws one composed static frame and stops.
 */
export function InkBackdrop({ reduced, paused, onFallbackChange }: InkBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  const controllerRef = useRef<{ setPaused: (value: boolean) => void } | null>(null);
  const fallbackChangeRef = useRef(onFallbackChange);

  useEffect(() => {
    pausedRef.current = paused;
    controllerRef.current?.setPaused(paused);
  }, [paused]);

  useEffect(() => {
    fallbackChangeRef.current = onFallbackChange;
  }, [onFallbackChange]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = canvas?.closest("section") as HTMLElement | null;
    const fallback = fallbackRef.current;
    if (!canvas || !section || !fallback) return;

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fineQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const still = reduced || reducedQuery.matches;
    let finePointer = fineQuery.matches && !still;

    let heroW = 1;
    let heroH = 1;
    let compact = false;
    let layout: InkLayout = computeInkLayout({ width: 1, height: 1, compact });
    let pausedLocal = pausedRef.current;

    const placeFallback = () => {
      const span = layout.radius * 2.32;
      fallback.style.left = `${layout.cx - span / 2}px`;
      fallback.style.top = `${layout.cy - span / 2}px`;
      fallback.style.width = `${span}px`;
      fallback.style.height = `${span}px`;
    };

    const measureLayout = () => {
      const rect = section.getBoundingClientRect();
      heroW = Math.max(1, rect.width);
      heroH = Math.max(1, rect.height);
      compact = heroW < 640;
      layout = computeInkLayout({ width: heroW, height: heroH, compact });
    };

    const showFallback = () => {
      canvas.hidden = true;
      fallback.hidden = false;
      placeFallback();
      fallbackChangeRef.current?.(true);
    };

    measureLayout();

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      }) as WebGLRenderingContext | null;
    } catch {
      gl = null;
    }

    if (!gl) {
      showFallback();
      const ro = new ResizeObserver(() => {
        measureLayout();
        placeFallback();
      });
      ro.observe(section);
      return () => ro.disconnect();
    }

    let gpu = initGpu(gl);
    if (!gpu) {
      showFallback();
      const ro = new ResizeObserver(() => {
        measureLayout();
        placeFallback();
      });
      ro.observe(section);
      return () => ro.disconnect();
    }

    const canvasEl = canvas;
    const sectionEl = section;
    const glRef = gl;
    let dprScale = 1;
    let dpr = 1;

    const applyCanvasMetrics = () => {
      const active = gpu;
      if (!active) return;
      const baseDpr = Math.min(window.devicePixelRatio || 1, compact ? 1.25 : 1.5);
      dpr = Math.max(0.72, baseDpr * dprScale);
      const bw = Math.max(1, Math.round(layout.width * dpr));
      const bh = Math.max(1, Math.round(layout.height * dpr));
      if (canvasEl.width !== bw || canvasEl.height !== bh) {
        canvasEl.width = bw;
        canvasEl.height = bh;
      }
      canvasEl.style.left = `${layout.x0}px`;
      canvasEl.style.top = `${layout.y0}px`;
      canvasEl.style.width = `${layout.width}px`;
      canvasEl.style.height = `${layout.height}px`;
      active.gl.viewport(0, 0, bw, bh);
    };

    const draw = (motion: MotionState) => {
      const active = gpu;
      if (!active || active.gl.isContextLost()) return;
      const { gl: context, uniforms: u } = active;
      context.useProgram(active.program);
      context.uniform2f(u.uCssSize, layout.width, layout.height);
      context.uniform1f(u.uDpr, dpr);
      context.uniform1f(u.uRadius, layout.radius);
      context.uniform2f(u.uOrigin, layout.originX, layout.originY);
      context.uniform2f(u.uPointer, motion.qx, motion.qy);
      context.uniform1f(u.uPresence, motion.presence);
      context.uniform1f(u.uEnergy, motion.energy);
      context.uniform1f(u.uTime, motion.time);
      context.uniform1f(
        u.uReveal,
        clamp((motion.time - INK_TIMING.introDelay) / INK_TIMING.introDuration, 0, 1),
      );
      context.clearColor(0, 0, 0, 0);
      context.clear(context.COLOR_BUFFER_BIT);
      context.drawArrays(context.TRIANGLES, 0, 3);
      if (canvasEl.dataset.ready !== "true") canvasEl.dataset.ready = "true";
    };

    measureLayout();
    applyCanvasMetrics();

    // ---------------------------------------------------------------- static
    if (still) {
      const stillMotion = emptyMotion();
      stillMotion.time = INK_TIMING.introDelay + INK_TIMING.introDuration + 1.2;
      draw(stillMotion);

      const ro = new ResizeObserver(() => {
        measureLayout();
        applyCanvasMetrics();
        draw(stillMotion);
      });
      ro.observe(sectionEl);

      return () => {
        ro.disconnect();
        controllerRef.current = null;
        glRef.deleteBuffer(gpu?.buffer ?? null);
        glRef.deleteProgram(gpu?.program ?? null);
        gpu = null;
      };
    }

    // ----------------------------------------------------------- live motion
    const motion = emptyMotion();
    const C = INK_TIMING;
    const timeScale = compact ? 0.84 : 1;

    const mapPointer = () => {
      const rect = sectionEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const localX = (motion.rawX - rect.left) * (heroW / rect.width);
      const localY = (motion.rawY - rect.top) * (heroH / rect.height);
      motion.rawQx = (localX - layout.cx) / layout.radius;
      motion.rawQy = (localY - layout.cy) / layout.radius;
      motion.needsMap = false;
    };

    let rafId = 0;
    let last = 0;
    let visible = true;
    let docHidden = document.hidden;
    let contextLost = false;
    let perfElapsed = 0;
    let perfFrames = 0;

    const step = (dt: number) => {
      if (dt <= 0) return;
      const idle = motion.time - motion.lastMove;
      const active = finePointer && motion.inside && idle < C.idleBeforeSettle;

      if (active) {
        if (motion.needsMap) mapPointer();
        const follow = 1 - Math.exp(-dt * C.pointerFollow);
        motion.qx += (motion.rawQx - motion.qx) * follow;
        motion.qy += (motion.rawQy - motion.qy) * follow;

        const travelNorm = 1 - Math.exp(-motion.travel / 22);
        motion.travel = 0;
        const targetEnergy = Math.min(1, 0.34 + 0.66 * travelNorm);
        motion.presence += (1 - motion.presence) * (1 - Math.exp(-dt * C.presenceAttack));
        motion.energy += (targetEnergy - motion.energy) * (1 - Math.exp(-dt * C.energyAttack));
      } else {
        motion.travel = 0;
        motion.presence += (0 - motion.presence) * (1 - Math.exp(-dt * C.presenceRelease));
        motion.energy += (0 - motion.energy) * (1 - Math.exp(-dt * C.energyRelease));
        if (motion.presence < 0.0005) motion.presence = 0;
        if (motion.energy < 0.0005) motion.energy = 0;
      }
    };

    const pause = () => {
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const frame = (now: number) => {
      rafId = 0;
      if (pausedLocal || !visible || docHidden || contextLost) return;
      const first = last === 0;
      const rawDt = first ? 0 : Math.max(0, (now - last) / 1000);

      // Compact devices render the same slow scene at ~40 fps to save battery.
      if (!first && compact && rawDt < 1 / 41) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      last = now;
      const dt = first ? 0 : Math.min(rawDt, 0.05);
      motion.time += dt * timeScale;
      step(dt);
      draw(motion);

      // Graceful degradation if the GPU cannot hold the frame budget.
      if (!first && rawDt > 0.001 && rawDt < 0.1) {
        perfElapsed += rawDt;
        perfFrames += 1;
        if (perfFrames >= 70) {
          const slow = perfElapsed / perfFrames > (compact ? 0.038 : 0.030);
          if (slow && dprScale > 0.69) {
            dprScale = Math.max(0.68, dprScale - 0.16);
            applyCanvasMetrics();
          }
          perfElapsed = 0;
          perfFrames = 0;
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    const resume = () => {
      if (rafId !== 0 || pausedLocal || !visible || docHidden || contextLost) return;
      last = 0;
      rafId = requestAnimationFrame(frame);
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (!finePointer || pausedLocal || event.pointerType === "touch") return;
      motion.inside = true;
      motion.rawX = event.clientX;
      motion.rawY = event.clientY;
      motion.needsMap = true;
      mapPointer();
      motion.qx = motion.rawQx;
      motion.qy = motion.rawQy;
      motion.lastX = event.clientX;
      motion.lastY = event.clientY;
      motion.lastMove = motion.time;
      motion.travel = 0;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!finePointer || pausedLocal || event.pointerType === "touch") return;
      if (!motion.inside) {
        onPointerEnter(event);
        return;
      }
      const dx = event.clientX - motion.lastX;
      const dy = event.clientY - motion.lastY;
      motion.travel += Math.min(160, Math.hypot(dx, dy));
      motion.lastX = event.clientX;
      motion.lastY = event.clientY;
      motion.rawX = event.clientX;
      motion.rawY = event.clientY;
      motion.needsMap = true;
      motion.lastMove = motion.time;
    };

    const onPointerLeave = () => {
      motion.inside = false;
      motion.needsMap = false;
      motion.travel = 0;
    };

    const onFinePointerChange = () => {
      finePointer = fineQuery.matches && !still;
      if (!finePointer) onPointerLeave();
    };

    const onVisibility = () => {
      docHidden = document.hidden;
      if (docHidden) pause();
      else resume();
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      pause();
    };

    const onContextRestored = () => {
      contextLost = false;
      gpu = initGpu(glRef);
      if (!gpu) {
        showFallback();
        return;
      }
      applyCanvasMetrics();
      last = 0;
      resume();
    };

    controllerRef.current = {
      setPaused(value: boolean) {
        pausedLocal = value;
        if (pausedLocal) {
          pause();
        } else {
          last = 0;
          motion.lastMove = motion.time;
          motion.travel = 0;
          resume();
        }
      },
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        visible = entry.isIntersecting;
        if (visible) resume();
        else pause();
      },
      { threshold: 0 },
    );
    io.observe(sectionEl);

    const ro = new ResizeObserver(() => {
      measureLayout();
      applyCanvasMetrics();
      if (rafId === 0 && !docHidden && !contextLost) draw(motion);
    });
    ro.observe(sectionEl);

    sectionEl.addEventListener("pointerenter", onPointerEnter, { passive: true });
    sectionEl.addEventListener("pointermove", onPointerMove, { passive: true });
    sectionEl.addEventListener("pointerleave", onPointerLeave, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, {
      passive: true,
    });
    window.addEventListener("blur", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);
    fineQuery.addEventListener("change", onFinePointerChange);
    canvasEl.addEventListener("webglcontextlost", onContextLost);
    canvasEl.addEventListener("webglcontextrestored", onContextRestored);

    resume();

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      sectionEl.removeEventListener("pointerenter", onPointerEnter);
      sectionEl.removeEventListener("pointermove", onPointerMove);
      sectionEl.removeEventListener("pointerleave", onPointerLeave);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      fineQuery.removeEventListener("change", onFinePointerChange);
      canvasEl.removeEventListener("webglcontextlost", onContextLost);
      canvasEl.removeEventListener("webglcontextrestored", onContextRestored);
      controllerRef.current = null;
      if (gpu) {
        glRef.deleteBuffer(gpu.buffer);
        glRef.deleteProgram(gpu.program);
        gpu = null;
      }
    };
  }, [reduced]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        data-ready="false"
        className="ink-canvas pointer-events-none absolute z-[1] block"
      />
      <div
        ref={fallbackRef}
        aria-hidden="true"
        hidden
        className="ink-fallback pointer-events-none absolute z-[1]"
      >
        {fallbackArt()}
      </div>
      <noscript>
        <div className="ink-fallback ink-fallback-noscript pointer-events-none absolute inset-0 z-[1]">
          <svg viewBox="-1160 -1160 2320 2320" preserveAspectRatio="xMidYMid meet">
            <defs>
              <radialGradient id="ink-ns-atmos" cx="34%" cy="30%" r="82%">
                <stop offset="0" stopColor="#284f9a" />
                <stop offset="0.45" stopColor="#172f62" />
                <stop offset="1" stopColor="#090d22" />
              </radialGradient>
              <linearGradient id="ink-ns-edge" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#dbe6ff" />
                <stop offset="1" stopColor="#7559b7" />
              </linearGradient>
            </defs>
            <path d={FALLBACK_INK_PATH} fill="url(#ink-ns-atmos)" />
            <path d={FALLBACK_INK_PATH} fill="none" stroke="url(#ink-ns-edge)" strokeWidth="18" />
          </svg>
        </div>
      </noscript>
    </>
  );
}
