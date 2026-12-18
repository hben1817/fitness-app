// Animated anatomy figure: a side-view body built from muscle shapes,
// with bones showing at the skull, collarbone, elbows, knees and ankles.
// The figure is posed by keyframes; elbows and knees are solved with
// two-bone inverse kinematics so hands and feet stay where they are put.
// Muscles listed as active are drawn in red and pulse.

export const G = 285; // floor line
export const L = { torso: 62, neck: 9, ua: 36, fa: 32, hand: 10, th: 52, sh: 52, foot: 15 };
const NS = "http://www.w3.org/2000/svg";
const R = (d) => (d * Math.PI) / 180;
const V = (a, l) => [Math.sin(R(a)) * l, -Math.cos(R(a)) * l];
const add = (p, q) => [p[0] + q[0], p[1] + q[1]];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const lerp = (a, b, t) => a + (b - a) * t;
const lp = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const angOf = (v) => (Math.atan2(v[0], -v[1]) * 180) / Math.PI; // 0 = up, 90 = right
const ease = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
const LIMBS = { aN: ["ua", "fa", "hand"], aF: ["ua", "fa", "hand"], lN: ["th", "sh", "foot"], lF: ["th", "sh", "foot"] };

// ---------- Muscles (shapes in each segment's own frame) ----------
// u: 0..1 along the bone, v: pixels across, positive = front of the body.
const MUS = {
  torso: { side: 1, base: [13, 12], m: {
    lowback: [[.02, -6], [.32, -6], [.33, -11], [.05, -11.5]],
    lats: [[.3, -6], [.6, -1], [.85, -6], [.82, -12], [.5, -12.5], [.32, -10]],
    traps: [[.82, -6], [1, -3], [1.08, -6], [1, -11], [.85, -12]],
    obliques: [[.05, 2], [.55, 4.5], [.6, -1.5], [.3, -5], [.08, -4]],
    serratus: [[.55, 4.5], [.68, 7.5], [.72, 1], [.6, -1]],
    abs: [[.08, 7.5], [.6, 10.5], [.64, 5], [.1, 3.5]],
    chest: [[.62, 3], [.7, 11.5], [.86, 13], [.98, 9], [.97, 2], [.8, 1]] },
    bone: { clav: [[.93, 1], [.97, 11], [1.01, 11], [.98, 1]] }, lines: [[.22, 4, 10], [.35, 4.3, 10.3], [.48, 4.6, 10.5]] },
  neck: { side: 1, base: [5.5, 5], m: { neck: [[0, 4.5], [.6, 3.5], [.65, -1], [.05, 0]] } },
  ua: { side: -1, base: [7, 5.2], m: {
    triceps: [[.25, -1], [.4, -6.8], [.7, -6.2], [.95, -3], [.7, -1]],
    biceps: [[.3, 1], [.45, 6.8], [.75, 5.8], [.92, 2], [.7, 0]],
    shoulders: [[-.1, -6], [0, -8], [.25, -6.5], [.45, -1], [.25, 6.5], [0, 8], [-.12, 6], [-.18, 0]] } },
  fa: { side: -1, base: [5.4, 4], m: {
    forearms: [[.02, 1], [.15, 5.4], [.5, 4.2], [.75, 1.5], [.5, 0]],
    forearmsB: [[0, -1], [.12, -5.2], [.45, -4.6], [.75, -1.5], [.5, 0]] },
    bone: { wrist: [[.72, -2.2], [1.02, -2.6], [1.02, 2.6], [.72, 2.2]], elbow: [[-.12, -2], [-.02, -5.5], [.1, -5], [.06, -1.5]] } },
  th: { side: -1, base: [10, 7], m: {
    hamstrings: [[.3, -3], [.35, -9.5], [.7, -8], [.95, -4.5], [.85, -1], [.5, -1]],
    quads: [[.08, 4], [.15, 10], [.55, 9.5], [.85, 7], [.92, 3], [.6, 1], [.2, 0]],
    quadsB: [[.68, 1.2], [.75, 6.5], [.9, 7], [.94, 2]],
    glutes: [[-.12, -4], [-.05, -11], [.15, -13.5], [.36, -10], [.33, -4], [.1, -2]] },
    bone: { knee: [[.9, 3.2], [.95, 7.8], [1.05, 7.2], [1.05, 3]] } },
  sh: { side: -1, base: [7, 4.6], m: {
    calves: [[0, -2], [.05, -8.5], [.25, -10], [.55, -6.5], [.65, -2.8], [.4, -1]],
    shin: [[.02, 2], [.08, 6], [.55, 3.8], [.75, 2], [.5, .5]] },
    bone: { achilles: [[.6, -2.6], [.62, -4.6], [1.02, -3.6], [1.02, -1]] } },
};
const PAL = {
  near: { base: "#8C3A33", m: "#CB7A6E", act: [4, 85, 52], line: "#6E2620", bone: "#EFE3CF", boneL: "#B3A288" },
  far: { base: "#5E2622", m: "#97564E", act: [4, 75, 40], line: "#4A1A16", bone: "#C9BCA6", boneL: "#8E7F68" },
};

function crPath(P) {
  const n = P.length;
  let d = `M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

// ---------- Pose solving ----------
function ik(root, a, b, t, sign) {
  let d = dist(root, t);
  const dir = Math.atan2(t[1] - root[1], t[0] - root[0]);
  if (d >= a + b - 0.01) {
    const m = [root[0] + Math.cos(dir) * a, root[1] + Math.sin(dir) * a];
    return [m, [root[0] + Math.cos(dir) * (a + b), root[1] + Math.sin(dir) * (a + b)]];
  }
  d = Math.max(d, Math.abs(a - b) + 0.01);
  const ang = Math.acos((a * a + d * d - b * b) / (2 * a * d));
  const th = dir + sign * ang;
  return [[root[0] + Math.cos(th) * a, root[1] + Math.sin(th) * a], t];
}

/** A keyframe: { hip, sh, head?, aN, aF, lN, lF } where each limb is { to:[x,y] } or { a:[upper, lower] }, plus t (tip angle) and b (bend sign). */
function limbEnd(k, n, root) {
  const l = k[n];
  if (l.to) return l.to;
  const ln = LIMBS[n];
  return add(add(root, V(l.a[0], L[ln[0]])), V(l.a[1], L[ln[1]]));
}

function solve(A, B, t) {
  const hip = lp(A.hip, B.hip, t);
  const shA = A.sh, shB = B.sh;
  // keep torso length exact while interpolating its angle
  const angA = angOf(sub(shA, A.hip)), angB = angOf(sub(shB, B.hip));
  const torsoAng = lerp(angA, angB, t);
  const sh = add(hip, V(torsoAng, L.torso));
  const headA = A.head ?? angA, headB = B.head ?? angB;
  const headAng = lerp(headA, headB, t);
  const z = { hip, sh, headAng, head: add(sh, V(headAng, L.neck + 10)) };
  for (const n in LIMBS) {
    const root = n[0] === "a" ? sh : hip;
    const rootA = n[0] === "a" ? A.sh : A.hip, rootB = n[0] === "a" ? B.sh : B.hip;
    const target = lp(limbEnd(A, n, rootA), limbEnd(B, n, rootB), t);
    const ln = LIMBS[n];
    const sign = A[n].b ?? B[n].b ?? 1;
    const [mid, end] = ik(root, L[ln[0]], L[ln[1]], target, sign);
    const tipA = A[n].t, tipB = B[n].t;
    let tip = tipA != null && tipB != null ? lerp(tipA, tipB, t) : tipA ?? tipB;
    z[n] = { root, mid, end, tip, db: A[n].db || B[n].db };
  }
  return z;
}

// ---------- Drawing ----------
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent.appendChild(e);
  return e;
}
function seg(p, q, r1, r2, c, g) {
  const d = sub(q, p), l = Math.hypot(...d) || 1, n = [-d[1] / l, d[0] / l];
  el("path", { d: `M${p[0] + n[0] * r1},${p[1] + n[1] * r1}L${q[0] + n[0] * r2},${q[1] + n[1] * r2}L${q[0] - n[0] * r2},${q[1] - n[1] * r2}L${p[0] - n[0] * r1},${p[1] - n[1] * r1}Z`, fill: c }, g);
  el("circle", { cx: p[0], cy: p[1], r: r1, fill: c }, g);
  el("circle", { cx: q[0], cy: q[1], r: r2, fill: c }, g);
}

function part(def, p, q, far, g, act, pulse) {
  const pal = far ? PAL.far : PAL.near;
  const d = sub(q, p), len = Math.hypot(...d) || 1, ux = [d[0] / len, d[1] / len], nx = [-ux[1] * def.side, ux[0] * def.side];
  const W = (u, v) => [p[0] + ux[0] * u * len + nx[0] * v, p[1] + ux[1] * u * len + nx[1] * v];
  seg(p, q, def.base[0], def.base[1], pal.base, g);
  for (const k in def.m) {
    const on = act.has(k.replace(/B$/, ""));
    const a = pal.act;
    el("path", { d: crPath(def.m[k].map(([u, v]) => W(u, v))), fill: on ? `hsl(${a[0]},${a[1]}%,${a[2] + pulse * 8}%)` : pal.m, stroke: pal.line, "stroke-width": 0.7, "stroke-linejoin": "round" }, g);
  }
  if (def.lines) for (const [u, v1, v2] of def.lines) { const a = W(u, v1), b = W(u, v2); el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: pal.line, "stroke-width": 0.7 }, g); }
  if (def.bone) for (const k in def.bone) el("path", { d: crPath(def.bone[k].map(([u, v]) => W(u, v))), fill: pal.bone, stroke: pal.boneL, "stroke-width": 0.6 }, g);
}

function skull(z, g) {
  const h = z.head, hd = sub(h, z.sh), hl = Math.hypot(...hd) || 1, u = [hd[0] / hl, hd[1] / hl], f = [-u[1], u[0]];
  const P = (a, b) => [h[0] + f[0] * a + u[0] * b, h[1] + f[1] * a + u[1] * b];
  el("path", { d: crPath([P(-9, 1), P(-7, 8), P(1, 11), P(8, 7), P(10.5, 1), P(9, -4), P(5, -7), P(3, -10), P(-2, -9), P(-7, -5)]), fill: PAL.near.bone, stroke: PAL.near.boneL, "stroke-width": 0.8 }, g);
  el("path", { d: crPath([P(2, -7), P(8.5, -6), P(9, -10), P(3, -11.5)]), fill: PAL.near.bone, stroke: PAL.near.boneL, "stroke-width": 0.8 }, g);
  const e = P(5.5, 1.5); el("circle", { cx: e[0], cy: e[1], r: 2.7, fill: "#3A2A22" }, g);
  const ns = P(9.2, -2); el("circle", { cx: ns[0], cy: ns[1], r: 1.1, fill: "#3A2A22" }, g);
}

const FAR = [3, -1];
function arm(l, far, g, act, pulse) {
  const o = far ? FAR : [0, 0];
  const r = add(l.root, o), m = add(l.mid, o), e = add(l.end, o);
  const tip = l.tip ?? (l.end[1] >= G - 6 ? 90 : angOf(sub(l.end, l.mid)));
  part(MUS.ua, r, m, far, g, act, pulse);
  part(MUS.fa, m, e, far, g, act, pulse);
  const pal = far ? PAL.far : PAL.near;
  seg(e, add(e, V(tip, L.hand)), 4, 3.2, pal.m, g);
  if (l.db) {
    // a dumbbell seen end-on, held in the hand
    const c = add(e, V(tip, 7));
    el("circle", { cx: c[0], cy: c[1], r: 9, fill: far ? "#2A303B" : "#38404D", stroke: far ? "#5A6270" : "#9AA3B2", "stroke-width": 2 }, g);
    el("circle", { cx: c[0], cy: c[1], r: 3, fill: far ? "#5A6270" : "#9AA3B2" }, g);
  }
}
function leg(l, far, g, act, pulse) {
  const o = far ? FAR : [0, 0];
  const r = add(l.root, o), m = add(l.mid, o), e = add(l.end, o);
  const tip = l.tip ?? 90;
  part(MUS.th, r, m, far, g, act, pulse);
  part(MUS.sh, m, e, far, g, act, pulse);
  const pal = far ? PAL.far : PAL.near;
  seg(e, add(e, V(tip, L.foot)), 4.8, 3.4, pal.m, g);
  el("circle", { cx: e[0], cy: e[1], r: 3.4, fill: pal.bone, stroke: pal.boneL, "stroke-width": 0.5 }, g);
}

function drawProps(props, g) {
  for (const p of props || []) {
    if (p.type === "bar") {
      el("line", { x1: p.x1, y1: p.y, x2: p.x2, y2: p.y, stroke: "#8A93A3", "stroke-width": 5, "stroke-linecap": "round" }, g);
      if (p.posts) for (const x of [p.x1, p.x2]) el("line", { x1: x, y1: p.y, x2: x, y2: G, stroke: "#5A6270", "stroke-width": 4 }, g);
    } else if (p.type === "box") {
      el("rect", { x: p.x, y: p.y, width: p.w, height: G - p.y, rx: 3, fill: "#2B323D", stroke: "#3D4654", "stroke-width": 1.5 }, g);
    } else if (p.type === "table") {
      el("rect", { x: p.x, y: p.y, width: p.w, height: 9, rx: 2, fill: "#5A4636" }, g);
      for (const x of [p.x + 6, p.x + p.w - 12]) el("rect", { x, y: p.y + 9, width: 6, height: G - p.y - 9, fill: "#4A3A2D" }, g);
    } else if (p.type === "incline") {
      // adjustable bench: seat, angled back rest, frame
      el("rect", { x: p.x, y: p.y, width: p.w, height: 8, rx: 3, fill: "#2B323D", stroke: "#3D4654", "stroke-width": 1.5 }, g);
      const end = add([p.x + 4, p.y + 2], V(p.ang, p.len));
      el("line", { x1: p.x + 4, y1: p.y + 2, x2: end[0], y2: end[1], stroke: "#2B323D", "stroke-width": 12, "stroke-linecap": "round" }, g);
      el("line", { x1: p.x + 4, y1: p.y + 2, x2: end[0], y2: end[1], stroke: "#3D4654", "stroke-width": 1.5 }, g);
      for (const x of [p.x + 8, p.x + p.w - 8]) el("line", { x1: x, y1: p.y + 8, x2: x, y2: G, stroke: "#5A6270", "stroke-width": 4 }, g);
    } else if (p.type === "wall") {
      el("rect", { x: p.x, y: -400, width: p.w, height: G + 400, fill: "#262C36" }, g);
    }
  }
}

/** Draw one pose into an svg element. */
export function drawPose(svg, z, ex, pulse) {
  svg.textContent = "";
  const g = el("g", {}, svg);
  drawProps(ex.props, g);
  el("line", { x1: -400, y1: G, x2: 800, y2: G, stroke: "#4A5260", "stroke-width": 2 }, g);
  const act = new Set(ex.act);
  arm(z.aF, true, g, act, pulse);
  leg(z.lF, true, g, act, pulse);
  part(MUS.neck, z.sh, z.head, false, g, act, pulse);
  part(MUS.torso, z.hip, z.sh, false, g, act, pulse);
  skull(z, g);
  leg(z.lN, false, g, act, pulse);
  arm(z.aN, false, g, act, pulse);
}

/** The bounding box of an exercise over a full loop, for framing. */
function frameBox(ex) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const take = (p, r = 14) => { x0 = Math.min(x0, p[0] - r); y0 = Math.min(y0, p[1] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); };
  const keys = ex.keys;
  for (let i = 0; i < keys.length; i++) for (const t of [0, 0.5]) {
    const z = solve(keys[i], keys[(i + 1) % keys.length], t);
    take(z.head, 14); take(z.hip); take(z.sh);
    for (const n in LIMBS) { take(z[n].mid, 10); take(z[n].end, 22); }
  }
  for (const p of ex.props || []) {
    if (p.type === "bar") { take([p.x1, p.y], 6); take([p.x2, p.y], 6); }
    if (p.type === "table") { take([p.x, p.y], 4); take([p.x + p.w, p.y], 4); }
    if (p.type === "box") { take([p.x, p.y], 4); take([p.x + p.w, p.y], 4); }
    if (p.type === "incline") { take([p.x, p.y], 4); take([p.x + p.w, p.y], 4); take(add([p.x, p.y], V(p.ang, p.len)), 8); }
  }
  y1 = Math.max(y1, G + 6);
  const pad = 8; // muscles bulge past the joints
  return [x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad];
}

/** Fit a box to an aspect ratio (w/h) around its centre. */
function fit(box, aspect) {
  let [x, y, w, h] = box;
  if (w / h < aspect) { const nw = h * aspect; x -= (nw - w) / 2; w = nw; }
  else { const nh = w / aspect; y -= (nh - h) / 2 + (nh - h) / 2 * 0.6; h = nh; }
  return [x, y, w, h].map((v) => Math.round(v));
}

/**
 * Mount an animated exercise into `container`.
 * Pauses while it is off screen. Returns a stop() function.
 */
export function mountExercise(container, ex, { aspect = 4 / 3, label = "" } = {}) {
  container.textContent = "";
  if (!ex) return () => {};
  const svg = document.createElementNS(NS, "svg");
  const vb = fit(frameBox(ex), aspect);
  svg.setAttribute("viewBox", vb.join(" "));
  svg.setAttribute("class", "ex-figure");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label || "Exercise animation");
  container.appendChild(svg);

  const keys = ex.keys;
  const seq = ex.seq || keys.map((_, i) => [i, ex.hold ?? 300]);
  const move = ex.move ?? 700;
  const total = seq.reduce((a, [, h]) => a + h + move, 0);
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function render(ms) {
    let t = ms % total;
    for (let j = 0; j < seq.length; j++) {
      const [i, hold] = seq[j], A = keys[i], B = keys[seq[(j + 1) % seq.length][0]];
      if (t < hold) return drawPose(svg, solve(A, A, 0), ex, (Math.sin(ms / 260) + 1) / 2);
      t -= hold;
      if (t < move) return drawPose(svg, solve(A, B, ease(t / move)), ex, (Math.sin(ms / 260) + 1) / 2);
      t -= move;
    }
  }

  if (reduce) { render(ex.still ?? 0); return () => {}; }

  let raf = 0, visible = true, stopped = false, last = 0;
  const step = (now) => {
    if (stopped) return;
    if (visible && now - last > 33) { last = now; render(now); }
    raf = requestAnimationFrame(step);
  };
  render(0);
  raf = requestAnimationFrame(step);
  let io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); });
    io.observe(container);
  }
  return () => { stopped = true; cancelAnimationFrame(raf); if (io) io.disconnect(); };
}

// ---------- Pose helpers used by the exercise library ----------
/** A straight body from an ankle to a shoulder at height shY: returns { hip, sh }. dir 1 = head to the right. */
export function bodyLine(ankle, shY, dir = 1) {
  const len = L.th + L.sh + L.torso, dy = ankle[1] - shY;
  const sh = [ankle[0] + dir * Math.sqrt(Math.max(0, len * len - dy * dy)), shY];
  const k = (L.th + L.sh) / len;
  return { hip: lp(ankle, sh, k), sh };
}
/** A point at distance d from p, in direction angle a (0 = up, 90 = right). */
export const at = (p, a, d) => add(p, V(a, d));
export { solve, frameBox, fit };
