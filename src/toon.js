// toon.js — Real-time 60fps Sci-Fi Toon 2D Vector Engine
// Adapted directly from the @toplessemesta / scifi-toon-engine aesthetic:
// - Screen-space constant ink outlines (#1b1422)
// - Authentic 12fps hand-drawn cartoon line boil
// - Flat cel-shaded fill -> clipped shadow blocks -> ink stroke last
// - 2-Bone IK solver & noodle limb primitives

export const TAU = Math.PI * 2;
export const INK = '#1b1422';

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const k = clamp((x - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};

export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function vnoise(x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash(i), hash(i + 1), u);
}

export let g = null;
let mainG = null;
export let W = 1280;
export let H = 720;

export function init(canvas, w = 1280, h = 720) {
  W = w;
  H = h;
  mainG = canvas.getContext('2d');
  g = mainG;
  return g;
}

export function setContext(ctx, w = W, h = H) {
  g = ctx || mainG;
  W = w;
  H = h;
}

export function restoreMainContext(w = 1280, h = 720) {
  g = mainG;
  W = w;
  H = h;
}

// —— Matrix stack ——
let M = [1, 0, 0, 1, 0, 0];
const ST = [];
export const push = () => ST.push(M.slice());
export const pop = () => { if (ST.length) M = ST.pop(); };
export const getDepth = () => ST.length;
export const restoreDepth = d => { while (ST.length > d) M = ST.pop(); };
export const reset = () => { M = [1, 0, 0, 1, 0, 0]; ST.length = 0; };

export function translate(x, y) {
  M = [
    M[0], M[1], M[2], M[3],
    M[0] * x + M[2] * y + M[4],
    M[1] * x + M[3] * y + M[5],
  ];
}

export function rotate(a) {
  const c = Math.cos(a), s = Math.sin(a);
  M = [
    M[0] * c + M[2] * s,
    M[1] * c + M[3] * s,
    -M[0] * s + M[2] * c,
    -M[1] * s + M[3] * c,
    M[4], M[5],
  ];
}

export function scale(sx, sy = sx) {
  M = [M[0] * sx, M[1] * sx, M[2] * sy, M[3] * sy, M[4], M[5]];
}

export const tx = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
export const zoom = () => Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));
export const mirrored = () => M[0] * M[3] - M[1] * M[2] < 0;

// —— Global per-frame toon state ——
export const S = { boil: 0, amp: 1.05, sid: 0, lw: 4.8, lwScale: 1 };

export function frame(t, { amp = 1.05, lw = 4.8, lwScale = 1 } = {}) {
  S.boil = Math.floor(t * 12 + 1e-6) % 3;
  S.amp = amp;
  S.sid = 0;
  S.lw = lw;
  S.lwScale = lwScale;
  reset();
  if (g) g.setTransform(1, 0, 0, 1, 0, 0);
}

// —— Shape primitives in local coordinates ——
export function ell(cx, cy, rx, ry, n = 0, a0 = 0) {
  if (!n) n = Math.max(12, Math.min(36, Math.round((rx + ry) * 0.28)));
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * TAU;
    p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return p;
}

export function arc(cx, cy, rx, ry, a0, a1, n = 14) {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n);
    p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return p;
}

export function spline(c, closed = true, k = 5) {
  const n = c.length;
  const out = [];
  const P = i => closed ? c[(i + n) % n] : c[clamp(i, 0, n - 1)];
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(c[n - 1]);
  return out;
}

export function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  const p = [];
  const corners = [
    [x + w - r, y + r, -Math.PI / 2],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, Math.PI / 2],
    [x + r, y + r, Math.PI],
  ];
  for (const [cx, cy, a] of corners) {
    for (let i = 0; i <= 4; i++) {
      const b = a + (i / 4) * (Math.PI / 2);
      p.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]);
    }
  }
  return p;
}

export const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export function quad(a, c, b, n = 10) {
  const p = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    p.push([
      u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
      u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
    ]);
  }
  return p;
}

export function quadPoint(a, c, b, u) {
  const v = 1 - u;
  return [
    v * v * a[0] + 2 * v * u * c[0] + u * u * b[0],
    v * v * a[1] + 2 * v * u * c[1] + u * u * b[1],
  ];
}

export function quadTangent(a, c, b, u) {
  const dx = 2 * (1 - u) * (c[0] - a[0]) + 2 * u * (b[0] - c[0]);
  const dy = 2 * (1 - u) * (c[1] - a[1]) + 2 * u * (b[1] - c[1]);
  const l = Math.hypot(dx, dy) || 1;
  return [dx / l, dy / l];
}

export function noodle(a, b, bend, w0, w1 = w0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  const c = [(a[0] + b[0]) / 2 + nx * bend, (a[1] + b[1]) / 2 + ny * bend];
  const mid = quad(a, c, b, 10);
  const L1 = [], R1 = [];
  for (let i = 0; i < mid.length; i++) {
    const p = mid[i];
    const q = mid[Math.min(mid.length - 1, i + 1)];
    const o = mid[Math.max(0, i - 1)];
    let tx_ = q[0] - o[0], ty_ = q[1] - o[1];
    const l = Math.hypot(tx_, ty_) || 1;
    tx_ /= l; ty_ /= l;
    const w = lerp(w0, w1, i / (mid.length - 1)) / 2;
    L1.push([p[0] - ty_ * w, p[1] + tx_ * w]);
    R1.push([p[0] + ty_ * w, p[1] - tx_ * w]);
  }
  const endA = Math.atan2(mid[mid.length - 1][1] - mid[mid.length - 2][1], mid[mid.length - 1][0] - mid[mid.length - 2][0]);
  const begA = Math.atan2(mid[1][1] - mid[0][1], mid[1][0] - mid[0][0]);
  const capB = arc(b[0], b[1], w1 / 2, w1 / 2, endA + Math.PI / 2, endA - Math.PI / 2, 5);
  const capA = arc(a[0], a[1], w0 / 2, w0 / 2, begA - Math.PI / 2, begA - Math.PI * 1.5, 5);
  return [...L1, ...capB, ...R1.reverse(), ...capA];
}

// —— Transform + lightweight 12fps boil (fast for 60fps real-time play!) ——
function toScreen(pts, closed, boilAmp) {
  if (!pts || !pts.length) return [];
  const s = new Array(pts.length);
  for (let i = 0; i < pts.length; i++) s[i] = tx(pts[i][0], pts[i][1]);
  if (boilAmp <= 0.01) return s;

  // Resample every ~14px in screen space for crisp 12fps cartoon wobble without heavy CPU cost
  const out = [];
  const step = 14;
  let acc = 0;
  const n = closed ? s.length : s.length - 1;
  out.push(s[0]);
  for (let i = 0; i < n; i++) {
    const a = s[i], b = s[(i + 1) % s.length];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 0.001) continue;
    let pos = step - acc;
    while (pos < d) {
      const u = pos / d;
      out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
      pos += step;
    }
    acc = d - (pos - step);
  }
  if (!closed) out.push(s[s.length - 1]);
  return out;
}

function boilPts(s, closed, amp, seed) {
  if (amp <= 0.01 || s.length < 3) return s;
  const n = s.length;
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    const p = s[i];
    const ia = closed ? s[(i - 1 + n) % n] : s[Math.max(0, i - 1)];
    const ib = closed ? s[(i + 1) % n] : s[Math.min(n - 1, i + 1)];
    let nx = -(ib[1] - ia[1]), ny = ib[0] - ia[0];
    const l = Math.hypot(nx, ny) || 1;
    nx /= l; ny /= l;
    const x = (i * 14) / 42;
    let v = vnoise(x + seed) * 2 - 1;
    if (closed) {
      const w = i / n;
      v = lerp(v, vnoise(x - (n * 14) / 42 + seed) * 2 - 1, w);
    }
    const d = v * amp;
    out[i] = [p[0] + nx * d, p[1] + ny * d];
  }
  return out;
}

function pathOf(s, closed) {
  const P = new Path2D();
  if (!s || !s.length) return P;
  P.moveTo(s[0][0], s[0][1]);
  for (let i = 1; i < s.length; i++) P.lineTo(s[i][0], s[i][1]);
  if (closed) P.closePath();
  return P;
}

export function shape(pts, o = {}) {
  const closed = o.closed !== false;
  const id = S.sid++;
  const boilAmp = (o.boil ?? 1) * S.amp;
  const seed = hash(id * 1.37 + 3) * 90 + S.boil * 23.7;
  let s = toScreen(pts, closed, boilAmp);
  if (boilAmp > 0.01) s = boilPts(s, closed, boilAmp, seed);
  const P = pathOf(s, closed);
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.fill && closed) {
    g.fillStyle = o.fill;
    g.fill(P);
  }
  if (o.shade) {
    g.save();
    g.clip(P);
    o.shade();
    g.restore();
  }
  if (o.stroke !== false && o.line !== null) {
    outline(P, o.lw ?? S.lw, o.line ?? INK);
  }
  if (o.alpha != null) g.globalAlpha = 1;
  return P;
}

export function outline(P, lw = S.lw, col = INK) {
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.lineWidth = lw * S.lwScale;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.strokeStyle = col;
  g.stroke(P);
}

export const fillOnly = (pts, fill, o = {}) => shape(pts, { ...o, fill, stroke: false });
export const stroke = (pts, lw = S.lw, o = {}) => shape(pts, { ...o, closed: false, lw });

export const dot = (x, y, r, col = INK) => {
  const [a, b] = tx(x, y);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = col;
  g.beginPath();
  g.arc(a, b, Math.max(1.4, r * zoom()), 0, TAU);
  g.fill();
};

export function text(str, x, y, {
  font = '800 32px "Baloo 2", "Fredoka", sans-serif',
  fill = INK,
  align = 'center',
  base = 'middle',
  rot = 0,
  outlineW = 0,
  outlineCol = INK,
  alpha = 1,
} = {}) {
  g.save();
  g.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]);
  if (alpha < 1) g.globalAlpha *= clamp(alpha);
  g.translate(x, y);
  if (rot) g.rotate(rot);
  if (mirrored()) g.scale(-1, 1);
  g.font = font;
  g.textAlign = align;
  g.textBaseline = base;
  if (outlineW) {
    g.lineWidth = outlineW;
    g.lineJoin = 'round';
    g.strokeStyle = outlineCol;
    g.strokeText(str, 0, 0);
  }
  g.fillStyle = fill;
  g.fillText(str, 0, 0);
  g.restore();
}

export function bands(cols, y0, y1, x0 = -800, x1 = 2200) {
  const n = cols.length;
  for (let i = 0; i < n; i++) {
    fillOnly(rect(x0, lerp(y0, y1, i / n), x1 - x0, (y1 - y0) / n + 2), cols[i], { boil: 0 });
  }
}

// —— 2-Bone IK Solver (matching rig.js) ——
export function solveIK2(root, target, L1, L2, bendDir = 1) {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const dRaw = Math.hypot(dx, dy);
  const d = clamp(dRaw, Math.abs(L1 - L2) + 2, L1 + L2 - 1);
  const baseAng = Math.atan2(dy, dx);
  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const ang = baseAng + bendDir * Math.acos(cosA);
  const elbow = [root[0] + Math.cos(ang) * L1, root[1] + Math.sin(ang) * L1];
  const end = dRaw > L1 + L2 - 1
    ? [root[0] + (dx / (dRaw || 1)) * (L1 + L2 - 1), root[1] + (dy / (dRaw || 1)) * (L1 + L2 - 1)]
    : [target[0], target[1]];
  const lowerAng = Math.atan2(end[1] - elbow[1], end[0] - elbow[0]);
  return { root, elbow, end, lowerAng };
}

export function solveNaturalArmIK(sh, target, L1, L2, sideSign) {
  const dx = target[0] - sh[0];
  const dy = target[1] - sh[1];
  const rawD = Math.hypot(dx, dy);
  const minSafe = (L1 + L2) * 0.36;
  let effTarget = target;
  if (rawD < minSafe) {
    const ux = rawD > 1 ? dx / rawD : sideSign * 0.72;
    const uy = rawD > 1 ? dy / rawD : 0.69;
    effTarget = [sh[0] + ux * minSafe, sh[1] + uy * minSafe];
  }
  const ikPos = solveIK2(sh, effTarget, L1, L2, 1);
  const ikNeg = solveIK2(sh, effTarget, L1, L2, -1);
  const score = (e) => (e[0] - sh[0]) * sideSign * 1.15 + (e[1] - sh[1]) * 0.85;
  return score(ikPos.elbow) >= score(ikNeg.elbow) ? ikPos : ikNeg;
}

export function drawIKLimb(root, elbow, end, w0, wMid, w1, { fill, shadeFill, lw = 4.8, seamlessRoot = true } = {}) {
  const seg1 = quad(root, elbow, end, 10);
  const L1 = [], R1 = [];
  for (let i = 0; i < seg1.length; i++) {
    const p = seg1[i];
    const q = seg1[Math.min(seg1.length - 1, i + 1)];
    const o = seg1[Math.max(0, i - 1)];
    let tx_ = q[0] - o[0], ty_ = q[1] - o[1];
    const l = Math.hypot(tx_, ty_) || 1;
    tx_ /= l; ty_ /= l;
    const u = i / (seg1.length - 1);
    const w = (u < 0.5 ? lerp(w0, wMid, u * 2) : lerp(wMid, w1, (u - 0.5) * 2)) / 2;
    L1.push([p[0] - ty_ * w, p[1] + tx_ * w]);
    R1.push([p[0] + ty_ * w, p[1] - tx_ * w]);
  }
  const endA = Math.atan2(seg1[seg1.length - 1][1] - seg1[seg1.length - 2][1], seg1[seg1.length - 1][0] - seg1[seg1.length - 2][0]);
  const begA = Math.atan2(seg1[1][1] - seg1[0][1], seg1[1][0] - seg1[0][0]);
  const capB = arc(end[0], end[1], w1 / 2, w1 / 2, endA + Math.PI / 2, endA - Math.PI / 2, 5);
  const capA = arc(root[0], root[1], w0 / 2, w0 / 2, begA - Math.PI / 2, begA - Math.PI * 1.5, 5);
  const poly = [...L1, ...capB, ...R1.reverse(), ...capA];

  shape(poly, {
    fill,
    lw,
    shade: shadeFill ? () => {
      fillOnly([...R1.slice().reverse(), ...capB.slice(0, 3)], shadeFill, { boil: 0.2, alpha: 0.55 });
    } : undefined,
  });

  if (seamlessRoot) {
    fillOnly(ell(root[0], root[1], w0 * 0.44, w0 * 0.44, 10), fill, { boil: 0.15 });
  }
}
