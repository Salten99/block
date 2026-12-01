// Block Time procedural pixel art: 1000 seeded pictures of things and patterns, built from
// palette letters (see PALETTE in game.js; '.' = empty). Pure, no DOM. art(i) always returns the same picture.
(function (root) {
  const COUNT = 1000;

  function rng(seed) { // mulberry32
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const pickNot = (r, a, not) => pick(r, a.filter(c => c !== not));
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

  function grid(w, h) {
    const g = Array.from({ length: h }, () => Array(w).fill('.'));
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; };
    const api = {
      set,
      get: (x, y) => (g[y] && g[y][x]) || '.',
      rect(x0, y0, x1, y1, c) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, c); },
      ell(cx, cy, rx, ry, c) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.05) set(x, y, c); },
      disc(cx, cy, rad, c) { api.ell(cx, cy, rad, rad, c); },
      tri(cx, top, bottom, halfW, c) { // pointing up, widening to halfW at the bottom
        for (let y = top; y <= bottom; y++) { const hw = Math.round(halfW * (y - top + 1) / (bottom - top + 1)); api.rect(cx - hw, y, cx + hw, y, c); }
      },
      orbit(cx, cy, rad, c) { for (let a = 0; a < 6.283; a += 0.5 / rad) if (Math.floor(a * rad) % 2 === 0) set(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, c); },
      recolor(from, to, area) { for (const [x, y] of area) if (api.get(x, y) === from) set(x, y, to); },
      rows: () => g.map(row => row.join('')),
    };
    return api;
  }

  // ---- things ----
  function landscape(r) {
    const g = grid(16, 12), horizon = ri(r, 6, 8), ph = r() * 6;
    if (r() < 0.6) g.disc(ri(r, 2, 13), ri(r, 1, 3), ri(r, 1, 2), pick(r, ['G', 'O', 'C']));
    for (let k = ri(r, 0, 2); k > 0; k--) { const cx = ri(r, 2, 13), cy = ri(r, 1, 3); g.rect(cx - 1, cy, cx + 1, cy, 'C'); g.set(cx, cy - 1, 'C'); }
    const far = pick(r, ['B', 'A', 'W']), near = pickNot(r, ['P', 'A', 'W'], far);
    for (let x = 0; x < 16; x++) {
      g.rect(x, Math.round(horizon - 2 - 2 * Math.abs(Math.sin(x * 0.35 + ph))), x, 11, far);
      g.rect(x, Math.round(horizon - Math.sin(x * 0.5 + ph * 2) * 1.2), x, 11, near);
    }
    g.rect(0, 10, 15, 11, pickNot(r, ['G', 'W', 'O', 'A'], near));
    if (r() < 0.5) { const crop = pick(r, ['O', 'R', 'C']); for (let x = ri(r, 0, 1); x < 16; x += 2) g.set(x, 10, crop); }
    if (r() < 0.5) { const tx = ri(r, 1, 14); g.rect(tx, horizon - 1, tx, 9, 'W'); g.disc(tx, horizon - 2, 1, pick(r, ['S', 'O', 'G', 'P'])); }
    return ['Landscape', g];
  }

  function boat(r) {
    const g = grid(16, 13), water = 10, cx = ri(r, 6, 9);
    if (r() < 0.5) g.disc(ri(r, 12, 14), ri(r, 1, 3), 1, pick(r, ['G', 'O']));
    const hull = pick(r, ['W', 'R', 'S']), sail = pick(r, ['C', 'G', 'O', 'S']);
    g.rect(cx, 1, cx, water - 3, 'W'); // mast
    for (let y = 2; y <= water - 4; y++) g.rect(cx + 1, y, cx + 1 + Math.round((y - 1) * 0.7), y, sail);
    if (r() < 0.6) { const jib = pickNot(r, ['C', 'G', 'O', 'R'], sail); for (let y = 4; y <= water - 4; y++) g.rect(cx - 1 - Math.round((y - 3) * 0.6), y, cx - 1, y, jib); }
    g.rect(cx, 0, cx + 1, 0, 'S'); // flag
    g.rect(cx - 6, water - 2, cx + 6, water - 2, hull);
    g.rect(cx - 5, water - 1, cx + 5, water - 1, hull);
    g.rect(0, water, 15, 12, 'B');
    for (let y = water + 1; y <= 12; y++) for (let x = ri(r, 0, 2); x < 16; x += 4) g.set(x, y, 'C'); // wave caps
    return ['Sailboat', g];
  }

  function tree(r) {
    const g = grid(14, 15), cx = 7, kind = ri(r, 0, 2);
    g.rect(0, 14, 13, 14, pick(r, ['A', 'P', 'W']));
    g.rect(cx - 1, 9, cx, 13, 'W');
    if (kind === 0) {
      g.ell(cx - 0.5, 5, 6, 5, pick(r, ['S', 'O', 'G', 'R']));
      for (let k = 0; k < 10; k++) g.set(ri(r, 2, 11), ri(r, 1, 9), pick(r, ['G', 'O', 'S', 'R']));
    } else if (kind === 1) {
      for (let t = 0; t < 3; t++) g.tri(cx - 0.5, 1 + t * 3, 4 + t * 3, 2 + t * 2, 'P');
      if (r() < 0.5) for (let k = 0; k < 5; k++) g.set(ri(r, 3, 10), ri(r, 3, 9), pick(r, ['G', 'S', 'C']));
    } else {
      g.ell(cx - 0.5, 5, 6, 4.5, 'A');
      for (let k = 0; k < 8; k++) g.set(ri(r, 2, 11), ri(r, 2, 8), 'R');
    }
    return [['Maple Tree', 'Pine Tree', 'Apple Tree'][kind], g];
  }

  function solar(r) {
    const g = grid(17, 17), c = 8, n = ri(r, 2, 4);
    const rads = Array.from({ length: n }, (_, k) => 3.5 + k * (4.5 / n));
    rads.forEach(rad => g.orbit(c, c, rad, 'C'));
    g.disc(c, c, 2.2, pick(r, ['G', 'O']));
    rads.forEach(rad => {
      const a = r() * 6.283, px = c + Math.cos(a) * rad, py = c + Math.sin(a) * rad, col = pick(r, ['B', 'S', 'A', 'R', 'C', 'P']);
      if (r() < 0.25) g.rect(Math.round(px) - 2, Math.round(py), Math.round(px) + 2, Math.round(py), 'C'); // ringed planet
      g.disc(px, py, r() < 0.5 ? 1.2 : 0.9, col);
    });
    return ['Solar System', g];
  }

  function fish(r) {
    const g = grid(16, 11), body = pick(r, ['O', 'G', 'S', 'A', 'B']), fin = pickNot(r, ['O', 'R', 'G', 'W', 'S'], body);
    for (let x = 12; x <= 15; x++) g.rect(x, 5 - (x - 11), x, 5 + (x - 11), fin); // tail
    g.rect(5, 1, 8, 1, fin); g.rect(6, 0, 7, 0, fin);                         // top fin
    g.ell(6.5, 5, 5.5, 3.5, body);
    if (r() < 0.6) for (const x of [5, 8]) for (let y = 0; y < 11; y++) if (g.get(x, y) === body) g.set(x, y, fin);
    g.set(3, 4, 'W'); g.set(3, 3, 'C');
    return ['Fish', g];
  }

  function cat(r) {
    const g = grid(15, 14), fur = pick(r, ['O', 'W', 'G', 'C']), dark = fur === 'W' ? 'C' : 'W';
    g.tri(3, 0, 4, 2, fur); g.tri(11, 0, 4, 2, fur);
    g.ell(7, 8, 6.5, 5.2, fur);
    g.set(3, 2, 'S'); g.set(11, 2, 'S');
    if (r() < 0.5) { g.rect(6, 4, 6, 5, dark); g.rect(8, 4, 8, 5, dark); g.set(7, 3, dark); }
    const eye = pickNot(r, ['A', 'G', 'B'], fur), pupil = fur === 'W' ? 'P' : 'W';
    g.rect(4, 7, 5, 8, eye); g.rect(9, 7, 10, 8, eye); g.set(5, 8, pupil); g.set(10, 8, pupil);
    g.set(7, 10, 'S'); g.set(6, 11, dark); g.set(8, 11, dark);
    g.rect(0, 10, 2, 10, dark); g.rect(12, 10, 14, 10, dark);
    return ['Cat', g];
  }

  function bird(r) {
    const g = grid(15, 13), body = pick(r, ['S', 'B', 'G', 'R', 'O']), wing = pickNot(r, ['W', 'P', 'R', 'B', 'C'], body);
    if (r() < 0.6) g.rect(0, 12, 14, 12, 'W'); // branch
    g.rect(6, 10, 6, 11, 'W'); g.rect(9, 10, 9, 11, 'W'); // legs
    g.rect(0, 5, 2, 7, wing); // tail
    g.ell(7, 7, 5, 3.4, body);
    g.disc(11, 4, 2.3, body);
    g.ell(6, 7, 3, 1.6, wing);
    g.rect(13, 4, 14, 4, body === 'O' ? 'G' : 'O');
    g.set(12, 3, 'W');
    return ['Bird', g];
  }

  function turtle(r) {
    const g = grid(16, 11), shell = pick(r, ['P', 'A', 'W', 'G']), skin = pickNot(r, ['A', 'G', 'O', 'P'], shell);
    const pat = pickNot(r, ['W', 'C', 'O', 'G', 'P'], shell);
    g.rect(3, 7, 4, 9, skin); g.rect(11, 7, 12, 9, skin); g.set(0, 6, skin);
    g.disc(14, 5, 1.6, skin);
    g.ell(7.5, 5, 6, 4, shell);
    for (let y = 2; y <= 7; y += 2) for (let x = 3 + (y % 4 ? 1 : 0); x <= 12; x += 3) if (g.get(x, y) === shell) g.set(x, y, pat);
    g.set(15, 4, 'W');
    return ['Turtle', g];
  }

  function flower(r) {
    const g = grid(13, 15), petal = pick(r, ['S', 'O', 'G', 'C', 'R']), mid = pickNot(r, ['W', 'G', 'O'], petal), n = ri(r, 5, 8);
    g.rect(6, 7, 6, 14, 'P'); g.ell(4, 11, 2, 1, 'A'); g.ell(8, 10, 2, 1, 'A');
    for (let k = 0; k < n; k++) { const a = k * 6.283 / n; g.disc(6 + Math.cos(a) * 3.2, 5 + Math.sin(a) * 3.2, 1.6, petal); }
    g.disc(6, 5, 1.7, mid);
    return ['Flower', g];
  }

  function mushroom(r) {
    const g = grid(14, 13), cap = pick(r, ['S', 'R', 'O', 'W', 'G']), stem = pickNot(r, ['C', 'G'], cap);
    g.ell(6.5, 6, 6.5, 5.5, cap); g.rect(0, 7, 13, 12, '.');
    for (let k = 0; k < 6; k++) { const x = ri(r, 1, 12), y = ri(r, 1, 5); if (g.get(x, y) === cap) g.set(x, y, 'C'); }
    g.rect(4, 7, 9, 11, stem);
    g.rect(0, 12, 13, 12, 'A');
    return ['Mushroom', g];
  }

  function cabin(r) {
    const g = grid(16, 14), wall = pick(r, ['W', 'R', 'G', 'O']), roof = pickNot(r, ['R', 'P', 'W', 'S'], wall);
    g.rect(11, 0, 12, 3, 'W'); // chimney
    g.tri(7.5, 1, 5, 8, roof);
    g.rect(2, 6, 13, 12, wall);
    const glass = pickNot(r, ['G', 'C'], wall);
    g.rect(7, 9, 8, 12, wall === 'W' ? 'C' : 'W'); g.rect(3, 8, 5, 10, glass); g.rect(10, 8, 12, 10, glass);
    g.rect(0, 13, 15, 13, 'A');
    return ['Cabin', g];
  }

  // ---- patterns ----
  const threeColours = r => { const all = ['R', 'O', 'S', 'G', 'A', 'P', 'W', 'C', 'B'], out = []; while (out.length < ri(r, 3, 5)) { const c = pick(r, all); if (!out.includes(c)) out.push(c); } return out; };

  function quiltBlock(r) { // mirrored random tile, like a quilt square
    const g = grid(12, 12), cols = threeColours(r);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const c = r() < 0.85 ? pick(r, cols) : '.';
      for (const [px, py] of [[x, y], [11 - x, y], [x, 11 - y], [11 - x, 11 - y]]) g.set(px, py, c);
    }
    return ['Quilt Square', g];
  }

  function rings(r) {
    const g = grid(14, 14), cols = threeColours(r), diamond = r() < 0.5, band = ri(r, 1, 2);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 14; x++) {
      const dx = Math.abs(x - 6.5), dy = Math.abs(y - 6.5), d = diamond ? dx + dy : Math.max(dx, dy);
      if (!diamond || d <= 7.5) g.set(x, y, cols[Math.floor(d / band) % cols.length]);
    }
    return [diamond ? 'Diamond' : 'Squares', g];
  }

  function stripes(r) {
    const g = grid(14, 12), cols = threeColours(r), mode = ri(r, 0, 2), w = ri(r, 1, 3);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 14; x++) {
      const k = mode === 0 ? Math.floor((x + y) / w) : mode === 1 ? Math.floor(x / w) + Math.floor(y / w) : Math.floor(Math.hypot(x - 6.5, y - 5.5) / w);
      g.set(x, y, cols[k % cols.length]);
    }
    return [['Stripes', 'Checks', 'Ripples'][mode], g];
  }

  const THINGS = [landscape, boat, tree, solar, fish, cat, bird, turtle, flower, mushroom, cabin];
  const PATTERNS = [quiltBlock, rings, stripes];
  const MAKERS = [...THINGS, ...PATTERNS];

  function rawArt(i) {
    const r = rng(i * 7919 + 13), make = MAKERS[Math.floor(r() * MAKERS.length)];
    const [name, g] = make(r);
    return { name, rows: g.rows(), pattern: PATTERNS.includes(make) };
  }

  // Colourway n: a fixed shuffle of the 9 palette letters (n = 0 keeps the original colours).
  const LETTERS = 'ROSGAPWCB';
  function recolor(rows, n) {
    if (!n) return rows;
    const r = rng(n * 104729 + 7), p = [...LETTERS];
    for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    const map = Object.fromEntries([...LETTERS].map((c, i) => [c, p[i]]));
    return rows.map(row => row.replace(/[^.]/g, ch => map[ch] || ch));
  }
  // "Butterfly New" and "Butterfly Old" count as the same picture.
  const baseName = name => name.replace(/\b(New|Old)\b/g, '').replace(/\s+/g, ' ').trim();

  // Repeats of the same picture name get a different colourway each. First copies keep their colours;
  // a repeat tries colourways until it no longer matches any earlier copy (a colourway can leave a
  // picture unchanged if it only swaps colours the picture doesn't use).
  function distinct(list) {
    const count = {}, seen = new Set();
    return list.map(a => {
      const k = baseName(a.name), n0 = (count[k] = k in count ? count[k] + 1 : 0);
      const orig = a.rows.join('/');
      let rows = a.rows;
      for (let n = n0, t = 0; n0 && t < 60; n += 977, t++) { // repeats: find a colourway not used yet
        rows = recolor(a.rows, n);
        const key = rows.join('/');
        if (key !== orig && !seen.has(k + '|' + key)) break;
      }
      seen.add(k + '|' + rows.join('/'));
      return { ...a, rows };
    });
  }

  let generated = null; // all 1000, built on first use
  // Picture i of COUNT: { name, rows, pattern } where pattern pictures may have their colours shuffled.
  function art(i) {
    if (!generated) generated = distinct(Array.from({ length: COUNT }, (_, k) => rawArt(k)));
    return generated[i];
  }

  const ART = { COUNT, art, distinct, baseName, recolor, rng };
  if (typeof module !== 'undefined') module.exports = ART; else root.ART = ART;
})(this);
