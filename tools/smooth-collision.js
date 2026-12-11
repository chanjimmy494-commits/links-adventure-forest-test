#!/usr/bin/env node
'use strict';
/* Smooth the collision outlines of Forest Map Kit maps, so the hero slides along them instead of catching.

   Why: the kit traces each outline from the artwork, so outlines come out as pixel staircases with small notches.
   Every inside corner of a staircase is a pocket that stops a body sliding past at an angle.

   What it does, per outline (object feet, object parts, water): a morphological closing with a disc of radius RADIUS,
   measured on the ground (y stretched by 1.6, like the runtime's body). Closing fills every inside corner and notch
   narrower than the disc and rounds the rest; outside corners and the overall shape stay where they were.
   The smoothed outline always contains the traced one (with a 1 px margin), so nothing that blocked before becomes walkable.
   Gaps between separate objects are not touched.

   Then the same closing runs over all outlines of the map together, with JOIN_RADIUS, and what it adds between
   outlines is stored as map.collisionFills: these fill the V where two outlines meet (a rock against a tree, a rock
   on the pond edge). A gap between two outlines wider than 2 x JOIN_RADIUS stays open.

   The traced outlines are kept beside the smoothed ones (feetTraced, partsTraced, water.polygonsTraced), and the tool
   always starts from them, so running it twice gives the same result.

   Usage: node tools/smooth-collision.js <map.json> [more map.json ...]          (rewrites each file in place)
*/
const fs = require('fs');
const GS = 1.6;          // ground stretch in y, as in forest-map-runtime.js
const RADIUS = 12;       // ground px; 1.5 x the hero's body radius (8) so the body slides through every rounded corner
const JOIN_RADIUS = 12;   // ground px, for the junctions between outlines
const KEEP = 0.75;        // ground px: outline points closer than this to the simplified edge are dropped

function inPoly(x, y, p) { let yes = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) yes = !yes; return yes; }

// Squared Euclidean distance transform (Felzenszwalb-Huttenlocher) of a w x h grid; f: 0 at sources, Infinity elsewhere.
function edt(f, w, h) {
  const n = Math.max(w, h), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n);
  function pass(get, set, len) {
    for (let q = 0; q < len; q++) g[q] = get(q);
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      if (g[q] === Infinity) continue;
      if (g[v[k]] === Infinity) { v[k] = q; continue; }
      let s;
      while ((s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])) <= z[k]) { k--; if (k < 0) break; }
      k++; v[k] = q; z[k] = s; z[k + 1] = Infinity;
    }
    if (g[v[0]] === Infinity) { for (let q = 0; q < len; q++) set(q, Infinity); return; }
    k = 0;
    for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; set(q, (q - v[k]) * (q - v[k]) + g[v[k]]); }
  }
  for (let x = 0; x < w; x++) pass(y => f[y * w + x], (y, val) => { f[y * w + x] = val; }, h);
  for (let y = 0; y < h; y++) pass(x => f[y * w + x], (x, val) => { f[y * w + x] = val; }, w);
  return f;
}

// Douglas-Peucker on an open chain.
function simplifyChain(pts, tol) {
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop(); const a = pts[i], b = pts[j];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    let far = -1, worst = tol;
    for (let k = i + 1; k < j; k++) {
      const px = pts[k][0] - a[0], py = pts[k][1] - a[1];
      const t = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0;
      const dd = Math.hypot(px - t * dx, py - t * dy);
      if (dd > worst) { worst = dd; far = k; }
    }
    if (far >= 0) { keep[far] = 1; stack.push([i, far], [far, j]); }
  }
  return pts.filter((_, k) => keep[k]);
}

function smooth(poly) {
  // grid in ground space, 1 px cells, with a margin for the disc
  const g = poly.map(([x, y]) => [x, y * GS]);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of g) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const m = RADIUS + 4; x0 = Math.floor(x0) - m; y0 = Math.floor(y0) - m; x1 = Math.ceil(x1) + m; y1 = Math.ceil(y1) + m;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, N = w * h;
  // cells touched by the traced outline count as solid (cell (i,j) covers [x0+i, x0+i+1) x [y0+j, y0+j+1) )
  const solid = new Uint8Array(N);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const cx = x0 + i + 0.5, cy = (y0 + j + 0.5) / GS;
    if (inPoly(cx, cy, poly)) solid[j * w + i] = 1;
  }
  for (let k = 0; k < g.length; k++) {           // also every cell an edge passes through, so the result covers the traced outline
    const a = g[k], b = g[(k + 1) % g.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) + 1;
    for (let s = 0; s <= n; s++) { const x = a[0] + (b[0] - a[0]) * s / n, y = a[1] + (b[1] - a[1]) * s / n; solid[(Math.floor(y) - y0) * w + (Math.floor(x) - x0)] = 1; }
  }
  // closing = dilate by RADIUS, then erode by RADIUS
  let f = new Float64Array(N); for (let q = 0; q < N; q++) f[q] = solid[q] ? 0 : Infinity;
  edt(f, w, h);
  const r2 = RADIUS * RADIUS;
  const outside = new Float64Array(N); for (let q = 0; q < N; q++) outside[q] = f[q] <= r2 ? Infinity : 0;
  edt(outside, w, h);
  // closed shape, grown by a further 1 px so the simplification below (which moves edges by at most KEEP) never cuts into it
  const grow = new Float64Array(N); for (let q = 0; q < N; q++) grow[q] = outside[q] > r2 || solid[q] ? 0 : Infinity;
  edt(grow, w, h);
  const closed = new Uint8Array(N); for (let q = 0; q < N; q++) closed[q] = grow[q] <= 1 ? 1 : 0;
  return traceOuter(closed, w, h, x0, y0) || poly;
}

// Outer outline of the solid cells of mask (enclosed holes count as solid), in world coordinates.
// (x0, y0): ground-space position of cell (0, 0). Returns null for an empty mask.
function traceOuter(closed, w, h, x0, y0) {
  const N = w * h;
  // fill enclosed holes: flood the outside from the border
  const out = new Uint8Array(N), queue = [];
  for (let i = 0; i < w; i++) { queue.push(i, (h - 1) * w + i); } for (let j = 0; j < h; j++) { queue.push(j * w, j * w + w - 1); }
  while (queue.length) { const q = queue.pop(); if (out[q] || closed[q]) continue; out[q] = 1; const i = q % w, j = (q - i) / w;
    if (i > 0) queue.push(q - 1); if (i < w - 1) queue.push(q + 1); if (j > 0) queue.push(q - w); if (j < h - 1) queue.push(q + w); }
  const at = (i, j) => i >= 0 && j >= 0 && i < w && j < h && !out[j * w + i];
  // trace the outer boundary along cell edges (corners of solid cells), clockwise in screen coordinates
  let si = -1, sj = -1;
  find: for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (at(i, j)) { si = i; sj = j; break find; }
  if (si < 0) return null;
  // vertices are grid corners; walk with the solid on the right
  const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // E, S, W, N
  const pts = []; let x = si, y = sj, d = 0;          // start at top-left corner of the first solid cell, heading east
  const startX = x, startY = y; let guard = 0;
  do {
    pts.push([x, y]);
    // cells around corner (x,y): we move along d; solid must be on the right side
    // try to turn right, else straight, else left, else back
    for (const turn of [1, 0, 3, 2]) {
      const nd = (d + turn) % 4, [dx, dy] = dirs[nd];
      // the cell to the right of the edge from (x,y) going nd
      const rc = nd === 0 ? [x, y] : nd === 1 ? [x - 1, y] : nd === 2 ? [x - 1, y - 1] : [x, y - 1];
      const lc = nd === 0 ? [x, y - 1] : nd === 1 ? [x, y] : nd === 2 ? [x - 1, y] : [x - 1, y - 1];
      if (at(rc[0], rc[1]) && !at(lc[0], lc[1])) { d = nd; x += dx; y += dy; break; }
    }
    if (++guard > 4 * N) throw new Error('outline trace did not close');
  } while (x !== startX || y !== startY);
  // closed chain -> simplify in two halves, then back to world coordinates (y / 1.6), rounded to 0.1 px
  const half = Math.floor(pts.length / 2);
  const a = simplifyChain(pts.slice(0, half + 1), KEEP), b = simplifyChain(pts.slice(half).concat([pts[0]]), KEEP);
  const ring = a.concat(b.slice(1, -1));
  return ring.map(([gx, gy]) => [Math.round((gx + x0) * 10) / 10, Math.round((gy + y0) / GS * 10) / 10]);
}


// Where two outlines touch or nearly touch, the V between them is a pocket of its own. Close the union of all outlines
// the same way and keep what that adds between outlines ("junction fills"). A gap wider than 2 x JOIN_RADIUS stays open.
function junctionFills(outlines) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of outlines) for (const [x, y] of p) { x0 = Math.min(x0, x); y0 = Math.min(y0, y * GS); x1 = Math.max(x1, x); y1 = Math.max(y1, y * GS); }
  const m = JOIN_RADIUS + 4; x0 = Math.floor(x0) - m; y0 = Math.floor(y0) - m; x1 = Math.ceil(x1) + m; y1 = Math.ceil(y1) + m;
  const w = x1 - x0 + 1, h = y1 - y0 + 1, N = w * h, solid = new Uint8Array(N);
  for (const p of outlines) {                     // scanline fill of each outline, cell centres
    let py0 = Infinity, py1 = -Infinity; for (const [, y] of p) { py0 = Math.min(py0, y * GS); py1 = Math.max(py1, y * GS); }
    for (let j = Math.max(0, Math.floor(py0) - y0); j <= Math.min(h - 1, Math.ceil(py1) - y0); j++) {
      const cy = (y0 + j + 0.5) / GS, xs = [];
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) if ((p[a][1] > cy) !== (p[b][1] > cy)) xs.push((p[b][0] - p[a][0]) * (cy - p[a][1]) / (p[b][1] - p[a][1]) + p[a][0]);
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let i = Math.max(0, Math.ceil(xs[k] - 0.5) - x0); i <= Math.min(w - 1, Math.floor(xs[k + 1] - 0.5) - x0); i++) solid[j * w + i] = 1;
    }
  }
  const f = new Float64Array(N); for (let q = 0; q < N; q++) f[q] = solid[q] ? 0 : Infinity;
  edt(f, w, h);
  const r2 = JOIN_RADIUS * JOIN_RADIUS, outside = new Float64Array(N);
  for (let q = 0; q < N; q++) outside[q] = f[q] <= r2 ? Infinity : 0;
  edt(outside, w, h);
  const fill = new Uint8Array(N); for (let q = 0; q < N; q++) fill[q] = !solid[q] && outside[q] > r2 ? 1 : 0;
  // each connected piece of fill becomes one outline, grown by 1 px so it overlaps the outlines it joins
  const fills = [], seen = new Uint8Array(N);
  for (let q0 = 0; q0 < N; q0++) {
    if (!fill[q0] || seen[q0]) continue;
    const cells = [q0]; seen[q0] = 1; let i0 = w, j0 = h, i1 = 0, j1 = 0;
    for (let c = 0; c < cells.length; c++) { const q = cells[c], i = q % w, j = (q - i) / w;
      i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
      for (const d of [i > 0 ? q - 1 : -1, i < w - 1 ? q + 1 : -1, j > 0 ? q - w : -1, j < h - 1 ? q + w : -1]) if (d >= 0 && fill[d] && !seen[d]) { seen[d] = 1; cells.push(d); } }
    if (cells.length < 24) continue;              // slivers under 24 ground px² are raster noise along an outline
    const pad = 3, cw = i1 - i0 + 1 + 2 * pad, ch = j1 - j0 + 1 + 2 * pad, cn = cw * ch, g = new Float64Array(cn).fill(Infinity);
    for (const q of cells) { const i = q % w, j = (q - i) / w; g[(j - j0 + pad) * cw + (i - i0 + pad)] = 0; }
    edt(g, cw, ch);
    const mask = new Uint8Array(cn); for (let k = 0; k < cn; k++) mask[k] = g[k] <= 1 ? 1 : 0;
    const ring = traceOuter(mask, cw, ch, x0 + i0 - pad, y0 + j0 - pad);
    if (ring && ring.length >= 3) fills.push(ring);
  }
  return fills;
}

for (const file of process.argv.slice(2)) {
  const map = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (map.format !== 'forest-map-kit-map') throw new Error(file + ' is not a Forest Map Kit map');
  let count = 0;
  for (const o of map.objects) {
    if (o.feet) { o.feetTraced = o.feetTraced || o.feet; o.feet = smooth(o.feetTraced); count++; }
    if (o.parts && o.parts.length) { o.partsTraced = o.partsTraced || o.parts; o.parts = o.partsTraced.map(smooth); count += o.parts.length; }
  }
  if (map.water && map.water.polygons) { map.water.polygonsTraced = map.water.polygonsTraced || map.water.polygons; map.water.polygons = map.water.polygonsTraced.map(smooth); count += map.water.polygons.length; }
  const outlines = [];
  for (const o of map.objects) { if (o.feet) outlines.push(o.feet); for (const p of o.parts || []) outlines.push(p); }
  for (const p of (map.water && map.water.polygons) || []) outlines.push(p);
  map.collisionFills = junctionFills(outlines);
  map.collisionSmoothing = { tool: 'tools/smooth-collision.js', radius: RADIUS, joinRadius: JOIN_RADIUS, groundScaleY: GS };
  fs.writeFileSync(file, JSON.stringify(map, null, 1) + '\n');
  console.log(file, count, 'outlines smoothed,', map.collisionFills.length, 'junction fills');
}
