'use strict';
/* Forest Map Kit - HTML5 canvas runtime (reference implementation of MAP_FORMAT.md, version 2).
   No dependencies. Load a map.json (or a world.json), draw it in layers with depth sorting, test collision, move an actor,
   walk from map to map across the edges. Use it as it is, or read it as the specification for your own engine.

   const kit = ForestMapKit;
   const map = await kit.loadMap('sample/cells/A1/map.json', '../../');     // the map file, and the kit folder (tiles/, overlays/, objects/)
   kit.drawMap(ctx, map, camera, [actor]);                                   // actor: { x, y, r, draw(ctx) }  (x, y = feet, r = body radius)
   kit.move(map, actor, dx, dy);                                             // slides along walls and round corners, never ends inside a blocked polygon
   const world = await kit.loadWorld('sample/world.json', '../../');        // a grid of maps
   const next = kit.travel(world, 'A1', actor);                              // { cell, map } when the actor crossed an edge, else null
*/
const ForestMapKit = (() => {
  const images = new Map();
  function loadImage(url) {
    if (!images.has(url)) images.set(url, new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => bad(new Error('missing ' + url)); im.src = url; }));
    return images.get(url);
  }
  const bbox = p => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of p) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
  const inPoly = (x, y, p) => { let yes = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) yes = !yes; return yes; };
  const dirname = url => url.slice(0, url.lastIndexOf('/') + 1);

  // ---- a map: pictures loaded, draw list and collision list prepared
  async function prepare(data, kitBase) {
    if (data.format !== 'forest-map-kit-map') throw new Error('not a Forest Map Kit map file');
    const m = { data, size: data.size[0], under: [], sorted: [], blockers: [], water: [] };
    [m.tile, m.overlay] = await Promise.all([loadImage(kitBase + data.ground.tile), loadImage(kitBase + data.ground.overlay)]);
    const ims = await Promise.all(data.objects.map(o => loadImage(kitBase + o.file)));
    data.objects.forEach((o, i) => {
      const im = ims[i];
      if (o.collision === 'ground') m.under.push({ im, x: o.x, y: o.y, sortY: o.sortY });                    // lying objects: always under actors
      else if (o.pieces && o.pieces.length) for (const p of o.pieces) m.sorted.push({ im, sx: p.srcX, sw: p.srcW, x: p.x, y: o.y, h: o.h, sortY: p.sortY });   // a long object, slice by slice
      else m.sorted.push({ im, x: o.x, y: o.y, sortY: o.sortY });
      for (const poly of [o.feet, ...(o.parts || [])]) if (poly) addBlocker(m, poly);
    });
    for (const poly of (data.water && data.water.polygons) || []) { const b = addBlocker(m, poly); if (b) m.water.push(b); }
    for (const poly of data.collisionFills || []) addBlocker(m, poly);            // fills between touching outlines (tools/smooth-collision.js)
    m.sorted.sort((a, b) => a.sortY - b.sortY);
    return m;
  }
  async function loadMap(url, kitBase) { return prepare(await (await fetch(url)).json(), kitBase); }

  // ---- drawing: tile, overlay, lying objects, then standing objects and actors together by their sort line
  function drawMap(ctx, m, cam, actors) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
    ctx.drawImage(m.tile, 0, 0, m.size, m.size);
    ctx.drawImage(m.overlay, 0, 0, m.size, m.size);
    for (const e of m.under) ctx.drawImage(e.im, e.x, e.y);
    drawShadows(ctx, m);
    const items = m.sorted.slice();
    for (const a of actors || []) items.push({ actor: a, sortY: a.y });
    items.sort((a, b) => a.sortY - b.sortY);
    for (const e of items) {
      if (e.actor) e.actor.draw(ctx);
      else if (e.sw !== undefined) ctx.drawImage(e.im, e.sx, 0, e.sw, e.h, e.x, e.y, e.sw, e.h);
      else ctx.drawImage(e.im, e.x, e.y);
    }
    // v0.17: no see-through. Anything drawn after an actor (a roof, a tree top, the gate arch) hides it fully, as Jason asked.
    ctx.restore();
  }

  // ---- v0.16 depth: soft shadows cast by standing objects, toward the lower right (light from the upper left).
  // All shadows go into one layer per map, so overlaps never double up; the layer is rebuilt only when objects change.
  const SH_A = 0.50, SH_B = 0.20, SH_ALPHA = 0.28;
  const imId = new WeakMap(); let imNext = 1;
  const idOf = im => { let n = imId.get(im); if (!n) { n = imNext++; imId.set(im, n); } return n; };
  let shCache = null;
  function shadowKey(m) {
    let k = m.sorted.length * 7919;
    for (const e of m.sorted) k = (k * 31 + e.x * 7 + e.sortY * 13 + (e.sx || 0) + idOf(e.im) * 101) % 2147483647;
    return k;
  }
  function drawShadows(ctx, m) {
    if (typeof document === 'undefined' || !m.sorted.length) return;
    const key = shadowKey(m);
    if (!shCache || shCache.m !== m || shCache.key !== key) {
      const cv = (shCache && shCache.cv) || document.createElement('canvas');
      if (cv.width !== m.size || cv.height !== m.size) { cv.width = m.size; cv.height = m.size; }
      const c = cv.getContext('2d'); if (!c) return;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, m.size, m.size);
      c.imageSmoothingEnabled = false;
      for (const e of m.sorted) {
        if (!e.im || e.noShadow) continue;
        const X = e.x, Y = e.y, B = e.sortY;          // a point h above the base B lands h*SH_A right and h*SH_B below it
        c.setTransform(1, 0, -SH_A, -SH_B, X + SH_A * (B - Y), B + SH_B * (B - Y));
        if (e.sw !== undefined) c.drawImage(e.im, e.sx, 0, e.sw, e.h, 0, 0, e.sw, e.h);
        else c.drawImage(e.im, 0, 0);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0a1408'; c.fillRect(0, 0, m.size, m.size);
      c.globalCompositeOperation = 'source-over';
      shCache = { m, key, cv };
    }
    ctx.save(); ctx.globalAlpha = SH_ALPHA; ctx.drawImage(shCache.cv, 0, 0); ctx.restore();
  }
  function drawCollision(ctx, m, cam) {           // debug view: blocking polygons (red) and water (cyan)
    ctx.save(); ctx.translate(-Math.round(cam.x), -Math.round(cam.y)); ctx.lineWidth = 2;
    for (const b of m.blockers) {
      const water = m.water.includes(b);
      ctx.fillStyle = water ? 'rgba(40,230,230,.35)' : 'rgba(255,60,40,.3)'; ctx.strokeStyle = water ? '#28e6e6' : '#ff3c28';
      ctx.beginPath(); b.poly.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- collision: the actor is an oval on the ground (radius r, 1.6 x flatter in y, like a top-down body)
  // All collision maths runs in "ground space", where y is stretched by groundScaleY so the oval becomes a circle of radius r.
  const groundScaleY = 1.6;

  // Collision outlines are traced from the artwork, so they carry pixel staircases (the pond edge steps every 4 px) and
  // near-duplicate points. A body sliding along such an edge catches on every step. Simplify each outline once, at load:
  // drop points that lie within outlineTolerance (ground px) of the simplified edge. Real shape (notches deeper than
  // the tolerance) is kept, and no outline moves by more than the tolerance.
  const outlineTolerance = 1;
  function simplifyOutline(poly) {
    const pts = [];
    for (const [x, y] of poly) { const last = pts[pts.length - 1]; if (!last || last[0] !== x || last[1] !== y) pts.push([x, y]); }
    if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts.pop();
    if (pts.length < 4) return pts;
    const gap = (p, a, b) => {                    // distance from p to segment a-b, in ground space
      const dx = b[0] - a[0], dy = (b[1] - a[1]) * groundScaleY, px = p[0] - a[0], py = (p[1] - a[1]) * groundScaleY, l = dx * dx + dy * dy;
      const t = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0;
      return Math.hypot(px - t * dx, py - t * dy);
    };
    const keep = new Array(pts.length).fill(false);
    function dp(i, j) {                           // Douglas-Peucker between kept points i and j (j may wrap past the end)
      let far = -1, worst = outlineTolerance;
      for (let k = i + 1; k < j; k++) { const d = gap(pts[k % pts.length], pts[i % pts.length], pts[j % pts.length]); if (d > worst) { worst = d; far = k; } }
      if (far < 0) return;
      keep[far % pts.length] = true; dp(i, far); dp(far, j);
    }
    let opposite = 0, best = -1;                  // split the closed outline at point 0 and the point farthest from it
    for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[0][0], (pts[k][1] - pts[0][1]) * groundScaleY); if (d > best) { best = d; opposite = k; } }
    keep[0] = keep[opposite] = true;
    dp(0, opposite); dp(opposite, pts.length);
    const out = pts.filter((_, k) => keep[k]);
    return out.length >= 3 ? out : pts;
  }
  function addBlocker(m, poly) {
    const clean = simplifyOutline(poly);
    if (clean.length < 3) return null;
    const b = { poly: clean, box: bbox(clean), source: poly };
    m.blockers.push(b);
    return b;
  }

  // How far the body at (x, y) overlaps one outline: { depth, nx, ny } in ground space, (nx, ny) pointing out of the
  // outline towards where the body should go. null when there is no overlap.
  function overlap(b, x, y, r) {
    const { box, poly } = b;
    if (x < box[0] - r || x > box[2] + r || y < box[1] - r / groundScaleY || y > box[3] + r / groundScaleY) return null;
    let best = Infinity, cx = 0, cy = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], c = poly[(i + 1) % poly.length];
      const dx = c[0] - a[0], dy = (c[1] - a[1]) * groundScaleY;
      const px = x - a[0], py = (y - a[1]) * groundScaleY;
      const l = dx * dx + dy * dy;
      const t = l ? Math.max(0, Math.min(1, (px * dx + py * dy) / l)) : 0;
      const ex = px - t * dx, ey = py - t * dy, d = ex * ex + ey * ey;
      if (d < best) { best = d; cx = ex; cy = ey; }
    }
    const d = Math.sqrt(best);
    if (inPoly(x, y, poly)) {                     // centre inside the outline: leave by the nearest edge
      return d ? { depth: d + r, nx: -cx / d, ny: -cy / d } : { depth: r, nx: 0, ny: -1 };
    }
    if (d >= r) return null;
    return d ? { depth: r - d, nx: cx / d, ny: cy / d } : { depth: r, nx: 0, ny: -1 };
  }
  // A map edge with no neighbour (set by loadWorld) is a straight wall, so the body slides along it like any other.
  function edgeOverlap(m, x, y, r) {
    const w = m.walls; if (!w) return null;
    let worst = null;
    const test = (gap, nx, ny) => { if (gap < r && (!worst || r - gap > worst.depth)) worst = { depth: r - gap, nx, ny }; };
    if (w.W) test(x, 1, 0);
    if (w.E) test(m.size - x, -1, 0);
    if (w.N) test(y * groundScaleY, 0, 1);
    if (w.S) test((m.size - y) * groundScaleY, 0, -1);
    return worst;
  }
  function deepest(m, x, y, r) {
    let worst = edgeOverlap(m, x, y, r);
    for (const b of m.blockers) { const o = overlap(b, x, y, r); if (o && (!worst || o.depth > worst.depth)) worst = o; }
    return worst;
  }
  // The body may stand partly past an open map edge (that is how it walks into the next map); outlines count everywhere.
  function blocked(m, x, y, r) {
    if (edgeOverlap(m, x, y, r)) return true;
    for (const b of m.blockers) if (overlap(b, x, y, r)) return true;
    return false;
  }

  // Move with sliding: advance in short steps; after each step, push the body back out of anything it overlaps,
  // along the shortest way out. Walking into a wall at an angle keeps the part of the motion that runs along the wall,
  // so the body slides along edges and rounds corners and rocks. Where it cannot get free (a gap narrower than the body)
  // it stays where it was: it never ends a step inside a blocker.
  const stepLength = 2;                           // ground px per step; far less than the body radius, so nothing is skipped
  const skin = 0.01;
  function move(m, actor, dx, dy) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy * groundScaleY) / stepLength));
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      let x = actor.x + sx, y = actor.y + sy;
      for (let k = 0; k < 6; k++) {
        const o = deepest(m, x, y, actor.r);
        if (!o) break;
        x += o.nx * (o.depth + skin);
        y += o.ny * (o.depth + skin) / groundScaleY;
      }
      if (blocked(m, x, y, actor.r)) continue;    // pinched: stay put for this step
      actor.x = x; actor.y = y;
    }
  }
  function freeNear(m, x, y, r) {                 // the nearest open spot (to place an actor)
    if (!blocked(m, x, y, r)) return [x, y];
    for (let d = 8; d < 600; d += 8) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a * Math.PI / 8) * d, py = y + Math.sin(a * Math.PI / 8) * d; if (px > r && py > r && px < m.size - r && py < m.size - r && !blocked(m, px, py, r)) return [px, py]; }
    return [x, y];
  }

  // ---- a world: world.json + cells/<name>/map.json, loaded when first entered
  async function loadWorld(url, kitBase) {
    const data = await (await fetch(url)).json();
    if (data.format !== 'forest-map-kit-world') throw new Error('not a Forest Map Kit world file');
    const w = { data, base: dirname(url), kitBase, maps: new Map() };
    w.cell = async name => {
      const c = data.cells[name]; if (!c) return null;
      if (!w.maps.has(name)) w.maps.set(name, loadMap(w.base + c.folder + 'map.json', kitBase).then(m => {
        m.walls = { N: !c.neighbours.N, S: !c.neighbours.S, W: !c.neighbours.W, E: !c.neighbours.E };
        return m;
      }));
      return w.maps.get(name);
    };
    return w;
  }
  // The actor left the map across an edge: enter the neighbour at the same place on its opposite edge. A missing neighbour is a wall.
  async function travel(w, cellName, actor) {
    const S = w.data.cellSize, c = w.data.cells[cellName];
    const side = actor.x < 0 ? 'W' : actor.x >= S ? 'E' : actor.y < 0 ? 'N' : actor.y >= S ? 'S' : null;
    if (!side) return null;
    const next = c.neighbours[side];
    if (!next) { actor.x = Math.max(actor.r, Math.min(S - actor.r, actor.x)); actor.y = Math.max(actor.r, Math.min(S - actor.r, actor.y)); return null; }
    const map = await w.cell(next);
    const x = side === 'W' ? actor.x + S : side === 'E' ? actor.x - S : actor.x;
    const y = side === 'N' ? actor.y + S : side === 'S' ? actor.y - S : actor.y;
    if (blocked(map, x, y, actor.r)) {           // the neighbour has something standing right at this edge: it acts as a wall here
      actor.x = Math.max(0, Math.min(S - 0.01, actor.x)); actor.y = Math.max(0, Math.min(S - 0.01, actor.y));
      return null;
    }
    actor.x = x; actor.y = y;
    return { cell: next, map };
  }

  return { loadImage, loadMap, loadWorld, drawMap, drawCollision, blocked, move, freeNear, travel };
})();
