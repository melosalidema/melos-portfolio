/**
 * Digital Ink scene.
 *
 * One fragment shader paints both sides of the reveal: an organic, moving ink
 * boundary and the blue-violet system architecture inside it. The boundary uses
 * a hand-tuned Fourier silhouette (not a radial circle or CSS border-radius);
 * pointer proximity deforms the contour, while pointer motion refracts the
 * artwork around the cursor.
 */

export const INK_VERTEX_SHADER = /* glsl */ `
attribute vec2 aPosition;

void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const INK_FRAGMENT_SHADER = /* glsl */ `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uCssSize;
uniform float uDpr;
uniform float uRadius;
uniform vec2 uOrigin;
uniform vec2 uPointer;
uniform float uPresence;
uniform float uEnergy;
uniform float uTime;
uniform float uReveal;

const vec3 C_BLUE = vec3(0.271, 0.420, 0.792);
const vec3 C_VIOLET = vec3(0.459, 0.349, 0.718);
const vec3 C_SILVER = vec3(0.769, 0.788, 0.835);
const vec3 C_LIGHT = vec3(0.510, 0.588, 0.780);
const vec3 C_DEEP = vec3(0.032, 0.055, 0.128);
const vec3 KEY_LIGHT = vec3(-0.5477, -0.8367, 0.0);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 rot(vec2 p, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
}

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdSegment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.00001), 0.0, 1.0);
  return length(pa - ba * h);
}

vec2 toLocal(vec2 d, vec2 A, vec2 B) {
  float det = A.x * B.y - A.y * B.x;
  return vec2(
    (B.y * d.x - B.x * d.y) / det,
    (-A.y * d.x + A.x * d.y) / det
  );
}

/* -------------------------------------------------------------------------
   Ink boundary: Fourier fit to a hand-placed, asymmetric liquid silhouette.
   Growth and harmonic wobble keep it alive without ever becoming geometric.
   ------------------------------------------------------------------------- */

float inkRadius(float th, float t) {
  float w = th
    + 0.065 * sin(2.0 * th + 0.4 + 0.085 * t)
    + 0.040 * sin(3.0 * th - 0.8 - 0.060 * t)
    + 0.011 * sin(th + 0.6 + 0.040 * t);

  float r = 0.72320;
  r += 0.10687 * cos(w) + 0.03795 * sin(w);
  r += 0.03764 * cos(2.0 * w) - 0.04348 * sin(2.0 * w);
  r -= 0.00797 * cos(3.0 * w) + 0.00135 * sin(3.0 * w);
  r -= 0.09524 * cos(4.0 * w) + 0.01759 * sin(4.0 * w);
  r += 0.02318 * cos(5.0 * w) + 0.05912 * sin(5.0 * w);
  r += 0.03177 * cos(6.0 * w) + 0.06889 * sin(6.0 * w);
  r -= 0.05692 * cos(7.0 * w) + 0.01733 * sin(7.0 * w);
  r += 0.02747 * cos(8.0 * w) - 0.02397 * sin(8.0 * w);

  r += 0.024 * sin(3.0 * th + 0.7 + 0.21 * t);
  r += 0.017 * sin(5.0 * th - 0.4 - 0.16 * t);
  r += 0.011 * sin(2.0 * th + 1.3 + 0.10 * t);
  r += 0.008 * sin(7.0 * th + 0.5 + 0.19 * t);
  return r;
}

/* -------------------------------------------------------------------------
   Atmosphere
   ------------------------------------------------------------------------- */

vec3 atmosphere(vec2 s, float t) {
  vec3 col = mix(
    vec3(0.036, 0.060, 0.140),
    vec3(0.026, 0.040, 0.088),
    smoothstep(-0.8, 0.8, s.y)
  );

  vec2 g1 = s - vec2(-0.22 + 0.035 * sin(t * 0.12), -0.24 + 0.030 * cos(t * 0.10));
  col += vec3(0.105, 0.190, 0.455) * exp(-dot(g1, g1) * 2.6) * 0.96;

  vec2 g2 = s - vec2(0.38 + 0.040 * sin(t * 0.09 + 1.2), 0.28 + 0.030 * cos(t * 0.11));
  col += vec3(0.250, 0.145, 0.430) * exp(-dot(g2, g2) * 3.4) * 0.74;

  vec2 g3 = s - vec2(0.10 + 0.025 * sin(t * 0.08 + 0.5), -0.10);
  col += vec3(0.055, 0.115, 0.265) * exp(-dot(g3, g3) * 6.0) * 0.48;

  // Slow volumetric light folding through the space.
  float beamPhase = (s.x * 0.835 + s.y * 0.55) * 4.2
    + 0.55 * sin(s.y * 3.0 + t * 0.07) + t * 0.025;
  float beam = smoothstep(0.15, 0.95, sin(beamPhase));
  vec2 bd = s - vec2(-0.05, -0.20);
  col += vec3(0.075, 0.140, 0.310) * beam * exp(-dot(bd, bd) * 2.1) * 0.36;

  // Sparse blueprint field.
  vec2 g = s * 4.4 + vec2(0.16 * sin(s.y * 2.3), -0.12 * sin(s.x * 1.9));
  vec2 cell = abs(fract(g) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.028, min(cell.x, cell.y));
  float fog = exp(-dot(s, s) * 1.5);
  col += C_LIGHT * line * 0.044 * fog;

  col *= mix(1.0, 0.64, smoothstep(0.55, 1.15, length(s)));
  return col;
}

float ellipseD(vec2 p, vec2 radii, out float ang) {
  vec2 rr = p / radii;
  ang = atan(rr.y, rr.x);
  float k0 = length(rr);
  float k1 = length(p / (radii * radii));
  return (k0 - 1.0) * k0 / max(k1, 0.00001);
}

/* -------------------------------------------------------------------------
   Orbital arcs: large, slow ellipses circling the architecture.
   ------------------------------------------------------------------------- */

vec3 orbits(vec3 col, vec2 s, float t) {
  vec2 center = vec2(0.02, -0.08);
  vec2 r = s - center;
  float ang;
  float d;

  vec2 q = rot(r, -0.34 + 0.10 * sin(t * 0.065));
  vec2 radii = vec2(0.75 + 0.018 * sin(t * 0.13), 0.255 + 0.012 * cos(t * 0.10));
  d = ellipseD(q, radii, ang);
  float gate = smoothstep(-0.35, 0.18, sin(ang + 0.7 + t * 0.045));
  float line = (1.0 - smoothstep(0.0, 0.0085, abs(d))) * gate;
  float glow = exp(-abs(d) * 58.0) * gate * 0.30;
  vec3 tint = mix(C_BLUE, C_VIOLET, 0.38 + 0.35 * sin(ang + 0.5));
  col += tint * (line * 0.36 + glow * 0.42);

  q = rot(r, 0.56 - 0.08 * sin(t * 0.054 + 0.4));
  radii = vec2(0.52 + 0.014 * sin(t * 0.11 + 1.0), 0.405 + 0.015 * cos(t * 0.09));
  d = ellipseD(q, radii, ang);
  gate = smoothstep(0.02, 0.55, sin(ang * 2.0 - 1.1 - t * 0.03));
  line = (1.0 - smoothstep(0.0, 0.0075, abs(d))) * gate;
  glow = exp(-abs(d) * 64.0) * gate * 0.24;
  col += C_LIGHT * (line * 0.21 + glow * 0.27);

  q = rot(r, 0.18 + 0.06 * cos(t * 0.07));
  radii = vec2(0.92, 0.350);
  d = ellipseD(q, radii, ang);
  gate = smoothstep(0.45, 0.90, sin(ang + 2.1 + t * 0.025));
  line = (1.0 - smoothstep(0.0, 0.0065, abs(d))) * gate;
  col += C_VIOLET * line * 0.16;

  return col;
}

/* -------------------------------------------------------------------------
   Glass strata: an exploded stack of translucent software planes.
   ------------------------------------------------------------------------- */

vec3 drawPlate(
  vec3 col,
  vec2 s,
  vec2 A,
  vec2 B,
  vec2 c,
  vec2 hs,
  vec3 tint,
  float idx,
  float t
) {
  float aa = 0.0042;
  vec2 d = s - c;

  // Soft contact shadow gives each floating plane depth above the last one.
  vec2 ls = toLocal(d - vec2(0.022, 0.045), A, B);
  float sh = sdRoundBox(ls, hs * 1.015 + vec2(0.015, 0.012), 0.060);
  col *= 1.0 - 0.28 * (1.0 - smoothstep(-0.025, 0.130, sh));

  vec2 l = toLocal(d, A, B);
  float box = sdRoundBox(l, hs, 0.052);
  float inside = 1.0 - smoothstep(-aa, aa, box);
  if (inside < 0.002) return col;

  float gx = clamp(l.x / hs.x * 0.5 + 0.5, 0.0, 1.0);
  float gy = clamp(l.y / hs.y * 0.5 + 0.5, 0.0, 1.0);
  float sweep = l.x + l.y * 0.72 - hs.x * (0.62 + 0.11 * sin(idx * 1.9))
    + 0.20 * sin(t * 0.12 + idx);
  float sheen = exp(-pow(sweep / 0.22, 2.0));

  vec3 fill = mix(vec3(0.030, 0.050, 0.118), tint, 0.38 + 0.28 * gy);
  fill += tint * 0.17 * (1.0 - gx);
  fill += C_SILVER * sheen * 0.095;

  // Architectural grid etched inside the glass.
  float sx = 0.090 + 0.012 * idx;
  float sy = 0.076 + 0.010 * idx;
  float lx = abs(fract(l.x / sx + 0.52) - 0.52) * sx;
  float ly = abs(fract(l.y / sy + 0.47) - 0.47) * sy;
  float grid = 1.0 - smoothstep(0.0, 0.0062, min(lx, ly));
  float gate = smoothstep(
    -0.55,
    0.35,
    sin(l.x * 17.0 + idx * 2.4 + t * 0.045) * sin(l.y * 22.0 - idx * 1.3 - t * 0.03)
  );
  fill += C_LIGHT * grid * inside * (0.055 + 0.105 * gate);

  // One nested module per plane: a quiet interface-like sub-structure.
  vec2 mc = vec2(
    hs.x * (0.20 * sin(idx * 1.7 + 0.7)),
    hs.y * (-0.12 + 0.19 * cos(idx * 1.34 + 0.2))
  );
  vec2 mh = vec2(
    hs.x * (0.22 + 0.025 * cos(idx * 1.2)),
    hs.y * (0.24 + 0.04 * sin(idx * 1.6))
  );
  float mb = sdRoundBox(l - mc, mh, 0.018);
  float mIn = 1.0 - smoothstep(-aa, aa, mb);
  fill = mix(fill, fill + tint * 0.20 + C_BLUE * 0.045, mIn * 0.85);
  fill += mix(tint, C_SILVER, 0.42) * (1.0 - smoothstep(0.0, 0.0085, abs(mb))) * 0.42;

  // Inset perimeter hairline.
  float ib = sdRoundBox(l, hs - vec2(0.030, 0.027), 0.030);
  fill += C_LIGHT * (1.0 - smoothstep(0.0, 0.0055, abs(ib))) * 0.10 * inside;

  // Ports read as live connections without becoming noisy LEDs.
  vec2 p1 = mc + vec2(mh.x * 0.58, -mh.y * 0.45);
  vec2 p2 = vec2(-hs.x * 0.53, hs.y * 0.16);
  vec2 p3 = vec2(hs.x * 0.54, -hs.y * 0.32);
  float pd = min(length(l - p1), min(length(l - p2), length(l - p3)));
  float pulse = 0.78 + 0.22 * sin(t * 0.55 + idx * 1.9);
  float portCore = 1.0 - smoothstep(0.004, 0.015, pd);
  float portGlow = exp(-pd * pd * 420.0);
  fill += mix(tint, C_SILVER, 0.62) * (portCore * 0.92 + portGlow * 0.25) * pulse;

  float alpha = 0.80 + 0.045 * idx;
  col = mix(col, fill, inside * alpha);

  float lit = clamp(0.58 - (d.x * 0.85 + d.y * 1.0) * 1.55, 0.0, 1.0);
  float rim = 1.0 - smoothstep(0.0, 0.014, abs(box));
  vec3 edgeCol = mix(tint, C_SILVER, 0.30 + 0.50 * lit);
  col += edgeCol * rim * (0.24 + 0.42 * lit);
  col += tint * exp(-abs(box) * 38.0) * 0.055;
  return col;
}

vec3 beam(vec3 col, vec2 s, vec2 a, vec2 b, float phase, float t) {
  float d = sdSegment(s, a, b);
  float line = 1.0 - smoothstep(0.0, 0.008, d);
  float glow = exp(-d * d * 3200.0);
  vec3 tint = mix(C_VIOLET, C_LIGHT, 0.45);
  col += tint * (line * 0.25 + glow * 0.10);

  float k = fract(t * 0.075 + phase);
  vec2 p = mix(a, b, k);
  float pd = length(s - p);
  col += mix(C_BLUE, C_SILVER, 0.68) * (1.0 - smoothstep(0.008, 0.020, pd)) * 0.95;
  col += C_LIGHT * exp(-pd * pd * 5200.0) * 0.34;
  return col;
}

vec3 stackScene(vec3 col, vec2 s, float t) {
  float roll = -0.10 + 0.055 * sin(t * 0.07 + 0.8);
  vec2 A = rot(vec2(0.88, 0.27), roll);
  vec2 B = rot(vec2(-0.62, 0.36), roll);
  vec2 base = vec2(
    0.10 + 0.018 * sin(t * 0.085 + 0.3),
    -0.08 + 0.010 * sin(t * 0.15)
  );

  vec2 c0 = base + vec2(-0.018, -0.235);
  vec2 c1 = base + vec2(0.036, -0.078);
  vec2 c2 = base + vec2(-0.018, 0.078);
  vec2 c3 = base + vec2(0.034, 0.232);

  vec2 h0 = vec2(0.340, 0.195);
  vec2 h1 = vec2(0.372, 0.216);
  vec2 h2 = vec2(0.402, 0.236);
  vec2 h3 = vec2(0.430, 0.255);

  // Four tension beams between the top and foundation plates.
  col = beam(col, s, c0 + A * (-0.93 * h0.x) + B * (-0.90 * h0.y),
    c3 + A * (-0.94 * h3.x) + B * (-0.92 * h3.y), 0.13, t);
  col = beam(col, s, c0 + A * (0.93 * h0.x) + B * (-0.90 * h0.y),
    c3 + A * (0.94 * h3.x) + B * (-0.92 * h3.y), 0.48, t);
  col = beam(col, s, c0 + A * (0.93 * h0.x) + B * (0.90 * h0.y),
    c3 + A * (0.94 * h3.x) + B * (0.92 * h3.y), 0.77, t);
  col = beam(col, s, c0 + A * (-0.93 * h0.x) + B * (0.90 * h0.y),
    c3 + A * (-0.94 * h3.x) + B * (0.92 * h3.y), 0.31, t);

  col = drawPlate(col, s, A, B, c3, h3, vec3(0.23, 0.28, 0.58), 3.0, t);
  col = drawPlate(col, s, A, B, c2, h2, vec3(0.32, 0.34, 0.72), 2.0, t);
  col = drawPlate(col, s, A, B, c1, h1, vec3(0.27, 0.40, 0.78), 1.0, t);
  col = drawPlate(col, s, A, B, c0, h0, vec3(0.29, 0.43, 0.83), 0.0, t);

  // A quiet glass reflection drifting over the crown plate.
  vec2 topLocal = toLocal(s - c0, A, B);
  float topBox = sdRoundBox(topLocal, h0, 0.052);
  float topInside = 1.0 - smoothstep(-0.004, 0.004, topBox);
  float streak = exp(-pow((topLocal.x - 0.08 + topLocal.y * 0.9) / 0.028, 2.0));
  col += C_SILVER * streak * topInside * 0.10;
  return col;
}

/* -------------------------------------------------------------------------
   Soft network: nodes and data paths drifting around the architecture.
   ------------------------------------------------------------------------- */

vec3 addLink(
  vec3 col,
  vec2 s,
  vec2 a,
  vec2 b,
  vec3 tint,
  float strength,
  float flow,
  float phase,
  float t
) {
  float d = sdSegment(s, a, b);
  float line = 1.0 - smoothstep(0.0, 0.010, d);
  float glow = exp(-d * d * 2100.0);
  col += tint * (line * 0.22 + glow * 0.05) * strength;

  if (flow > 0.001) {
    float k = fract(t * flow + phase);
    vec2 p = mix(a, b, k);
    float pd = length(s - p);
    col += mix(tint, C_SILVER, 0.55) * (1.0 - smoothstep(0.006, 0.015, pd)) * 0.84 * strength;
    col += tint * exp(-pd * pd * 7000.0) * 0.36 * strength;
  }
  return col;
}

vec3 addNode(vec3 col, vec2 s, vec2 p, float r, vec3 tint, float strength) {
  float l = length(s - p);
  float core = 1.0 - smoothstep(r * 0.56, r, l);
  float ring = 1.0 - smoothstep(0.0, 0.0038, abs(l - r * 1.8));
  float halo = exp(-l * l * 1200.0);
  col += tint * (core * 0.68 + ring * 0.16 + halo * 0.16) * strength;
  col += C_SILVER * (1.0 - smoothstep(0.0, r * 0.34, l)) * 0.32 * strength;
  return col;
}

vec3 networkFar(vec3 col, vec2 s, float t) {
  vec2 n0 = vec2(-0.47, -0.30);
  vec2 n1 = vec2(-0.22, -0.48);
  vec2 n2 = vec2(0.40, -0.56);
  vec2 n3 = vec2(0.64, -0.28);
  vec2 n4 = vec2(0.66, 0.32);
  vec2 n5 = vec2(0.28, 0.62);
  vec2 n6 = vec2(-0.16, 0.50);
  vec2 n7 = vec2(-0.52, 0.14);

  vec3 blue = mix(C_BLUE, C_LIGHT, 0.35);
  vec3 violet = mix(C_VIOLET, C_BLUE, 0.35);

  col = addLink(col, s, n0, n1, blue, 0.85, 0.070, 0.10, t);
  col = addLink(col, s, n1, n2, blue, 0.80, 0.000, 0.00, t);
  col = addLink(col, s, n2, n3, C_LIGHT, 0.95, 0.058, 0.42, t);
  col = addLink(col, s, n3, n4, blue, 0.85, 0.000, 0.00, t);
  col = addLink(col, s, n4, n5, violet, 0.90, 0.064, 0.71, t);
  col = addLink(col, s, n5, n6, violet, 0.78, 0.000, 0.00, t);
  col = addLink(col, s, n6, n7, blue, 0.88, 0.082, 0.27, t);
  col = addLink(col, s, n7, n0, blue, 0.78, 0.000, 0.00, t);
  col = addLink(col, s, n2, n4, violet, 0.48, 0.000, 0.00, t);
  col = addLink(col, s, n1, n7, C_LIGHT, 0.42, 0.000, 0.00, t);

  col = addNode(col, s, n0, 0.011, blue, 0.88);
  col = addNode(col, s, n1, 0.009, C_LIGHT, 0.90);
  col = addNode(col, s, n2, 0.013, C_SILVER, 0.92);
  col = addNode(col, s, n3, 0.010, blue, 0.90);
  col = addNode(col, s, n4, 0.012, violet, 0.95);
  col = addNode(col, s, n5, 0.010, C_LIGHT, 0.88);
  col = addNode(col, s, n6, 0.009, violet, 0.84);
  col = addNode(col, s, n7, 0.012, blue, 0.88);
  return col;
}

vec3 networkNear(vec3 col, vec2 s, float t) {
  vec2 a = vec2(-0.49, 0.08);
  vec2 b = vec2(-0.38, -0.34);
  vec2 c = vec2(0.34, -0.48);
  vec2 d = vec2(0.68, -0.06);
  vec2 e = vec2(0.56, 0.44);
  vec2 f = vec2(0.06, 0.58);
  vec2 g = vec2(-0.32, 0.40);

  vec3 blue = mix(C_BLUE, C_SILVER, 0.14);
  vec3 violet = mix(C_VIOLET, C_LIGHT, 0.20);

  col = addLink(col, s, a, b, blue, 0.62, 0.000, 0.00, t);
  col = addLink(col, s, b, c, C_LIGHT, 0.72, 0.066, 0.34, t);
  col = addLink(col, s, c, d, blue, 0.50, 0.000, 0.00, t);
  col = addLink(col, s, d, e, violet, 0.66, 0.055, 0.62, t);
  col = addLink(col, s, e, f, C_LIGHT, 0.68, 0.074, 0.18, t);
  col = addLink(col, s, f, g, violet, 0.56, 0.000, 0.00, t);
  col = addLink(col, s, g, a, blue, 0.46, 0.000, 0.00, t);
  col = addLink(col, s, d, f, violet, 0.28, 0.000, 0.00, t);

  col = addNode(col, s, a, 0.013, C_LIGHT, 0.92);
  col = addNode(col, s, b, 0.010, blue, 0.82);
  col = addNode(col, s, c, 0.013, C_SILVER, 0.95);
  col = addNode(col, s, d, 0.014, C_LIGHT, 0.90);
  col = addNode(col, s, e, 0.011, violet, 0.88);
  col = addNode(col, s, f, 0.013, C_SILVER, 0.94);
  col = addNode(col, s, g, 0.010, blue, 0.86);
  return col;
}

/* -------------------------------------------------------------------------
   Foreground silk: two translucent folds, like liquid light over the glass.
   ------------------------------------------------------------------------- */

vec3 ribbons(vec3 col, vec2 s, float t) {
  float cy = 0.590
    + 0.062 * sin(s.x * 2.4 + 0.6 + t * 0.055)
    + 0.026 * sin(s.x * 5.1 - 0.3 - t * 0.040);
  float d = s.y - cy;
  float thick = 0.075 + 0.025 * sin(s.x * 1.7 + t * 0.04);
  float band = 1.0 - smoothstep(thick * 0.45, thick, abs(d));
  vec3 rc = mix(C_VIOLET * 0.78, C_BLUE * 0.92, smoothstep(-0.6, 0.7, s.x));
  col = mix(col, col + rc * 0.42, band * 0.62);

  float edge = exp(-pow((d + thick * 0.45 + 0.008 * sin(s.x * 7.0 + t * 0.07)) / 0.011, 2.0));
  col += mix(C_VIOLET, C_SILVER, 0.42) * edge * 0.26;

  float fold = exp(-pow((d - thick * 0.20) / 0.028, 2.0));
  col += C_BLUE * fold * 0.12;

  float cy2 = -0.560 + 0.035 * sin(s.x * 3.1 + 1.6 + t * 0.05);
  float d2 = s.y - cy2;
  float arc = (1.0 - smoothstep(0.0, 0.014, abs(d2)))
    * (1.0 - smoothstep(-0.25, 0.55, s.x));
  col += C_LIGHT * arc * 0.16;
  return col;
}

/* -------------------------------------------------------------------------
   One frame
   ------------------------------------------------------------------------- */

void main() {
  vec2 fragCss = gl_FragCoord.xy / uDpr;
  vec2 p = vec2(
    fragCss.x - 0.5 * uCssSize.x,
    0.5 * uCssSize.y - fragCss.y
  ) / uRadius;
  vec2 q = p - uOrigin;

  float theta = atan(q.y, q.x);
  float r = length(q);
  float base = inkRadius(theta, uTime);

  float growth = clamp((uReveal - 0.07) / 0.93, 0.0, 1.0);
  growth = 1.0 - pow(1.0 - growth, 3.0);

  // While forming, the silhouette twists a little more before settling.
  float form = (1.0 - growth) * (
    0.060 * sin(theta * 3.0 + uTime * 0.9 + 0.4)
    + 0.034 * sin(theta * 2.0 - uTime * 0.7)
  );
  float boundary = (base + form) * growth;

  // Pointer proximity: expand where the cursor sits inside, recede when far
  // outside, and reach toward it when it brushes the boundary. All effects are
  // gated by uPresence, which settles slowly to zero after idling or leaving.
  float ptrAngle = atan(uPointer.y, uPointer.x);
  float dAng = atan(sin(theta - ptrAngle), cos(theta - ptrAngle));
  float signedEdge = boundary - r;
  float signInput = clamp(signedEdge / 0.10, -1.5, 1.5);
  float insideSign = signInput / sqrt(1.0 + signInput * signInput);
  float proximity = exp(-pow(signedEdge / 0.17, 2.0));
  float localArc = exp(-pow(dAng / 0.34, 2.0));
  float wideArc = exp(-pow(dAng / 0.62, 2.0));
  float reaction = 0.060 * insideSign * localArc
    + 0.034 * proximity * wideArc
    + 0.012 * proximity * localArc * sin(theta * 5.0 + uTime * 1.8);
  boundary += uPresence * reaction * growth;

  float aa = 0.85 / uRadius;
  float inner = boundary - r;
  float cover = smoothstep(-aa, aa, inner);
  if (cover < 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float presence = uPresence * smoothstep(0.25, 0.95, growth);
  float energy = uEnergy * smoothstep(0.40, 0.95, growth);
  vec2 rel = clamp(uPointer, vec2(-1.15), vec2(1.15));

  // Organic refraction: a radial push plus a transverse wake around the cursor.
  vec2 dd = q - uPointer;
  float dl = length(dd);
  vec2 dn = dd / max(dl, 0.0001);
  float env = exp(-pow(dl / 0.24, 2.0));
  float wave = sin(dl * 40.0 - uTime * 2.6);
  vec2 displace = dn * wave * 0.024
    + vec2(-dn.y, dn.x) * cos(dl * 29.0 - uTime * 2.1) * 0.012
    + dn * 0.028;
  displace *= env * energy;
  vec2 aq = q + displace;

  vec2 drift = vec2(sin(uTime * 0.110), cos(uTime * 0.087 + 0.4)) * 0.014;

  vec2 p0 = aq + drift * 0.20 - rel * presence * 0.012;
  vec2 p1 = aq + drift * 0.42 - rel * presence * 0.028;
  vec2 p2 = aq + drift * 0.55 - rel * presence * 0.044;
  vec2 p3 = aq + drift * 0.72 - rel * presence * 0.060;
  vec2 p4 = aq + drift * 0.86 - rel * presence * 0.078;
  vec2 p5 = aq + drift * 1.00 - rel * presence * 0.098;

  vec3 col = atmosphere(p0, uTime);
  col = orbits(col, p1, uTime);
  col = networkFar(col, p2, uTime);
  col = stackScene(col, p3, uTime);
  col = networkNear(col, p4, uTime);
  col = ribbons(col, p5, uTime);

  // A restrained glint on the refracted crest.
  float glint = pow(max(0.0, cos(dl * 40.0 - uTime * 2.6 + 1.1)), 10.0)
    * exp(-pow(dl / 0.16, 2.0)) * energy;
  col += vec3(0.38, 0.48, 0.80) * glint * 0.10;

  // Artwork emerges a moment after the mouth starts opening.
  col *= mix(0.50, 1.0, smoothstep(0.06, 0.86, uReveal));

  // Inner shadow makes the revealed space sit below the dark surface.
  col *= mix(0.35, 1.0, smoothstep(0.0, 0.14, inner));

  // Wet edge: lit from the upper left, quieter on the opposite side.
  vec2 ndir = q / max(r, 0.0001);
  float rimLit = smoothstep(-0.20, 0.95, dot(ndir, KEY_LIGHT.xy));
  float rim = exp(-pow((inner - 0.010) / 0.008, 2.0));
  vec3 rimCol = mix(C_BLUE * 0.8, vec3(0.72, 0.80, 1.0), rimLit);
  col += rimCol * rim * (0.12 + 0.48 * rimLit) * smoothstep(0.25, 0.92, uReveal);

  float rim2 = exp(-pow((inner - 0.032) / 0.012, 2.0));
  col += C_VIOLET * rim2 * 0.10 * smoothstep(0.40, 0.95, uReveal);

  col = clamp(col, 0.0, 1.0);
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.16);

  // Static micro-grain keeps the gradients from banding and matches print grain.
  float grain = (hash21(floor(gl_FragCoord.xy * 0.72) + 11.3) - 0.5) * 0.016;
  col += grain;

  gl_FragColor = vec4(col * cover, cover);
}
`;

export type InkLayout = {
  /** Hero-space centre and characteristic radius, in CSS pixels. */
  cx: number;
  cy: number;
  radius: number;
  /** Bounding canvas region, in hero CSS pixels. */
  x0: number;
  y0: number;
  width: number;
  height: number;
  /** Shape centre relative to the canvas centre, in units of radius. */
  originX: number;
  originY: number;
};

export type InkLayoutInput = {
  width: number;
  height: number;
  compact: boolean;
};

/**
 * Where the aperture lives for each composition. Desktop and tablet keep it
 * opposite the left-aligned name; compact viewports let it enter from the
 * upper-right edge, above the headline and clear of every action.
 */
export function computeInkLayout({ width, height, compact }: InkLayoutInput): InkLayout {
  let radius: number;
  let cx: number;
  let cy: number;

  if (compact) {
    if (width < 340) {
      // Very narrow phones: lift and right-align the bloom so it clears the
      // narrow second headline line entirely.
      radius = Math.max(100, Math.min(width * 0.42, height * 0.20, 170));
      cx = width;
      cy = height * 0.22;
    } else {
      radius = Math.max(108, Math.min(width * 0.44, height * 0.215, 180));
      cx = width * 0.94;
      cy = height * 0.265;
    }
  } else if (width < 1024) {
    radius = Math.min(width * 0.30, height * 0.28, 300);
    cx = width * 0.73;
    cy = height * 0.365;
  } else {
    // Clear the top metadata row even on short laptop viewports, then settle
    // the aperture on the vertical midpoint.
    const topCap = Math.max(230, (height * 0.5 - 142) / 0.78);
    radius = Math.min(width * 0.285, height * 0.455, topCap, 560);
    cx = width * 0.715;
    cy = height * 0.5;
  }

  const margin = radius * 1.16;
  const x0 = Math.max(0, Math.floor(cx - margin));
  const y0 = Math.max(0, Math.floor(cy - margin));
  const x1 = Math.min(width, Math.ceil(cx + margin));
  const y1 = Math.min(height, Math.ceil(cy + margin));
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);

  return {
    cx,
    cy,
    radius,
    x0,
    y0,
    width: cw,
    height: ch,
    originX: (cx - x0 - cw / 2) / radius,
    originY: (cy - y0 - ch / 2) / radius,
  };
}

export const INK_TIMING = {
  introDelay: 0.08,
  introDuration: 2.05,
  idleBeforeSettle: 1.05,
  pointerFollow: 5.0,
  presenceAttack: 7.0,
  presenceRelease: 1.35,
  energyAttack: 9.0,
  energyRelease: 2.0,
  settle: 30,
} as const;

/**
 * Static silhouette for the no-WebGL fallback. It samples the same Fourier
 * boundary the shader uses, so the fallback still reads as the same artwork.
 */
function buildFallbackInkPath(): string {
  const samples = 140;
  const unit = 1000;
  const points: string[] = [];
  for (let i = 0; i < samples; i++) {
    const th = (i / samples) * Math.PI * 2 - Math.PI;
    const w =
      th +
      0.065 * Math.sin(2 * th + 0.4) +
      0.04 * Math.sin(3 * th - 0.8) +
      0.011 * Math.sin(th + 0.6);
    const r =
      0.7232 +
      0.10687 * Math.cos(w) +
      0.03795 * Math.sin(w) +
      0.03764 * Math.cos(2 * w) -
      0.04348 * Math.sin(2 * w) -
      0.00797 * Math.cos(3 * w) +
      0.00135 * Math.sin(3 * w) -
      0.09524 * Math.cos(4 * w) +
      0.01759 * Math.sin(4 * w) +
      0.02318 * Math.cos(5 * w) +
      0.05912 * Math.sin(5 * w) +
      0.03177 * Math.cos(6 * w) +
      0.06889 * Math.sin(6 * w) -
      0.05692 * Math.cos(7 * w) +
      0.01733 * Math.sin(7 * w) +
      0.02747 * Math.cos(8 * w) -
      0.02397 * Math.sin(8 * w) +
      0.024 * Math.sin(3 * th + 0.7) +
      0.017 * Math.sin(5 * th - 0.4) +
      0.011 * Math.sin(2 * th + 1.3) +
      0.008 * Math.sin(7 * th + 0.5);
    const x = Math.cos(th) * r * unit;
    const y = Math.sin(th) * r * unit;
    points.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `${points.join(" ")} Z`;
}

export const FALLBACK_INK_PATH = buildFallbackInkPath();
