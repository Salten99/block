// Block Time core rules: pure logic, no DOM. Used by index.html and test.js.
(function (root) {
  // Appalachian fall farm palette. Letters are used in the picture strings below.
  const PALETTE = {
    R: '#8e2b24', // barn red
    O: '#d9702b', // pumpkin
    S: '#c8402a', // maple scarlet
    G: '#e0a82e', // goldenrod
    A: '#8fa876', // sage
    P: '#2f5233', // pine
    W: '#6b4430', // walnut
    C: '#efe0b9', // haystack cream
    B: '#4f86a8', // lake blue (water, sky things, planets)
  };
  const ART = typeof module !== 'undefined' ? require('./art.js') : root.ART;
  const CC0 = ART.distinct((typeof module !== 'undefined' ? require('./art-cc0.js') : root.CC0) || []); // repeats get new colourways
  const KEYS = Object.keys(PALETTE);
  const COLORS = KEYS.map(k => PALETTE[k]);

  // Original hand-drawn pixel art. '.' = empty.
  const PICTURES = [
    { name: 'Pumpkin', rows: [
      '......PW......',
      '.....PWW......',
      '...OOOWOOOO...',
      '..OOROOOOROO..',
      '.OOROOOOOOROO.',
      'OOROOOOOOOOROO',
      'OOROOOOOOOOROO',
      'OOROOOOOOOOROO',
      'OOROOOOOOOOROO',
      '.OOROOOOOOROO.',
      '..OOROOOOROO..',
      '...OOOOOOOO...'] },
    { name: 'Apple', rows: [
      '.......W......',
      '......WA.AA...',
      '......W.AAA...',
      '...SSSWSSS....',
      '..SSSSSSSSSS..',
      '.SSCSSSSSSSSS.',
      '.SCSSSSSSSSSS.',
      '.SCSSSSSSSSSS.',
      '.SSSSSSSSSSSS.',
      '.SSSSSSSSSSSR.',
      '..SSSSSSSSSR..',
      '..SSSSSSSSRR..',
      '...SSRRSSRR...',
      '....RR..RR....'] },
    { name: 'Maple Leaf', rows: [
      '......S......',
      '.....SSS.....',
      '..S..SSS..S..',
      '..SSSSOSSSS..',
      'S.SSSSOSSSS.S',
      'SSSSSSOSSSSSS',
      '.SSSSOOOSSSS.',
      '..SSSSOSSSS..',
      '.SSSSSOSSSSS.',
      'SSSS..O..SSSS',
      '......W......',
      '......W......'] },
    { name: 'Acorn', rows: [
      '....WW....',
      '...WW.....',
      '.WWWWWWWW.',
      'WWGWWGWWGW',
      'WGWWGWWGWW',
      '.WWWWWWWW.',
      '.GGGGGGGG.',
      '.GGGGGGOG.',
      '.GGGGGGOG.',
      '..GGGGOG..',
      '...GGGG...',
      '....GG....'] },
    { name: 'Pine', rows: [
      '.....P.....',
      '....PPP....',
      '...PPAPP...',
      '....PPP....',
      '...PPPPP...',
      '..PPAPPPP..',
      '...PPPPP...',
      '..PPPPPAP..',
      '.PPPAPPPPP.',
      'PPPPPPPPPPP',
      '.....W.....',
      '.....W.....'] },
    { name: 'Corn', rows: [
      '.....GG.....',
      '....GGGG....',
      '...GCGGCG...',
      '...GGCGGG...',
      '...GCGGCG...',
      '.A.GGCGGG.A.',
      '.AAGCGGCGAA.',
      '..AGGCGGGA..',
      '..AAGCGGAA..',
      '...AAGGAA...',
      '....AAAA....',
      '.....AA.....',
      '.....AA.....'] },
    { name: 'Barn', rows: [
      '.......WW.......',
      '......WRRW......',
      '.....WRRRRW.....',
      '....WRRCCRRW....',
      '...WRRRCCRRRW...',
      '..WRRRRRRRRRRW..',
      '.WRRRRRRRRRRRRW.',
      '..RCRRRCCRRRCR..',
      '..RRRRCRRCRRRR..',
      '..RRRRCCCCRRRR..',
      '..RRRRCRRCRRRR..',
      '..RRRRCCCCRRRR..',
      '..RRRRCRRCRRRR..',
      'AAAAAAAAAAAAAAAA'] },
    { name: 'Preserves', rows: [
      '...GGGGGGG...',
      '...GWGWGWG...',
      '..CCCCCCCCC..',
      '..C.......C..',
      '.CSSSSSSSSSC.',
      '.CSSSSSSSSSC.',
      '.CSOCCCCCOSC.',
      '.CSOCWWWCOSC.',
      '.CSOCCCCCOSC.',
      '.CSSSSSSSSSC.',
      '.CSSSSSSSSSC.',
      '..CCCCCCCCC..'] },
    { name: 'Sunflower', rows: [
      '....GGG....',
      '..GGGGGGG..',
      '.GGGWWWGGG.',
      'GGGWWRWWGGG',
      '.GGWRWRWGG.',
      'GGGWWRWWGGG',
      '.GGGWWWGGG.',
      '..GGGGGGG..',
      '....GPG....',
      '..AA.P.....',
      '...AAP.AA..',
      '.....PAA...',
      '.....P.....'] },
    { name: 'Quilt', rows: [
      'RRRRGGGGRRRR',
      'RCCRGOOGRCCR',
      'RCCRGOOGRCCR',
      'RRRRGGGGRRRR',
      'GGGGPPPPGGGG',
      'GOOGPAAPGOOG',
      'GOOGPAAPGOOG',
      'GGGGPPPPGGGG',
      'RRRRGGGGRRRR',
      'RCCRGOOGRCCR',
      'RCCRGOOGRCCR',
      'RRRRGGGGRRRR'] },
  ];
  const BY_NAME = Object.fromEntries(PICTURES.map(p => [p.name, p]));
  // Hand-drawn pictures, hardest (colours nested inside colours) first.
  const HAND = ['Quilt', 'Preserves', 'Barn', 'Apple', 'Sunflower', 'Pumpkin', 'Acorn', 'Corn', 'Pine', 'Maple Leaf'];
  const HAND_EVERY = 12; // 10 pictures, one every 12 levels: each comes back only every 120 levels
  const BASE = 39; // level 1 uses the colours and settings of the old level 40

  function rng(seed) { // mulberry32: deterministic so Restart replays the same level
    return function () {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Level 1 and every 12th level after it is hand-drawn. The levels between walk through the
  // generated pictures and CC0 sprites (32x32, drawn at 2x2 blocks per pixel), alternating, with no
  // repeat until all ~2000 are used; each later lap gets new colourways.
  function pictureFor(level) {
    const k = level - 1;
    if (k % HAND_EVERY === 0) return { ...BY_NAME[HAND[(k / HAND_EVERY) % HAND.length]], pattern: true };
    const list = others(), n = k - Math.floor(k / HAND_EVERY) - 1;
    const pic = list[n % list.length], lap = Math.floor(n / list.length);
    return lap ? { ...pic, rows: ART.recolor(pic.rows, lap) } : pic;
  }

  // Generated pictures and CC0 sprites interleaved; a picture whose pixels and colours exactly match
  // an earlier one (two sprites can share art under different names) gets a new colourway.
  let OTHERS = null;
  function others() {
    if (OTHERS) return OTHERS;
    const gen = Array.from({ length: ART.COUNT }, (_, i) => ART.art(i));
    const cc0 = CC0.map(a => ({ ...a, pattern: false, scale: 2 }));
    const mixed = [];
    for (let i = 0; i < Math.max(gen.length, cc0.length); i++) { if (gen[i]) mixed.push(gen[i]); if (cc0[i]) mixed.push(cc0[i]); }
    const seen = new Set();
    OTHERS = mixed.map(p => {
      let rows = p.rows;
      for (let n = 1; seen.has(rows.join('/')) && n < 60; n++) rows = ART.recolor(p.rows, n * 977);
      seen.add(rows.join('/'));
      return rows === p.rows ? p : { ...p, rows };
    });
    return OTHERS;
  }

  function levelSpec(level) {
    const pic = pictureFor(level);
    const r = rng((level + BASE) * 7919);
    const perm = KEYS.map((_, i) => i);
    // Shuffle the 8 fall colours (blue stays put); only hand-drawn art and patterns get recoloured,
    // so generated things keep natural colours.
    for (let i = 7; i > 0; i--) { const j = Math.floor(r() * (i + 1)); if (pic.pattern) [perm[i], perm[j]] = [perm[j], perm[i]]; }
    const mirror = r() < 0.5;
    const scale = pic.scale || 4; // blocks per art pixel side: 4 for our art, 2 for 32x32 sprites (48-64 wide)
    const w0 = Math.max(...pic.rows.map(s => s.length)), h0 = pic.rows.length;
    const W = w0 * scale, H = h0 * scale, cells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = Math.floor(x / scale), row = pic.rows[Math.floor(y / scale)];
      const ch = row[mirror ? w0 - 1 - sx : sx] || '.';
      cells.push(ch === '.' ? -1 : perm[KEYS.indexOf(ch)]);
    }
    // More colours: from level 6, one extra colour every 5 levels (up to all 9).
    // The lower half of a big colour patch turns into an unused colour, like a shadow.
    const count = KEYS.map((_, c) => cells.filter(v => v === c).length);
    const unused = KEYS.map((_, c) => c).filter(c => !count[c]);
    const split = KEYS.map((_, c) => c).filter(c => count[c]).sort((a, b) => count[b] - count[a]);
    const extra = pic.pattern ? Math.floor((level - 1) / 5) : 0; // only patterns: splitting a thing (an alligator) would spoil it
    for (let k = 0; k < Math.min(extra, unused.length, split.length); k++) {
      const c = split[k], rows = [];
      cells.forEach((v, i) => { if (v === c) rows.push(Math.floor(i / W)); });
      const mid = rows[rows.length >> 1];
      cells.forEach((v, i) => { if (v === c && Math.floor(i / W) > mid) cells[i] = unused[k]; });
    }
    return {
      level, name: pic.name, grid: { W, H, cells }, cols: 6, slots: 5,
      maxUses: Math.min(150, 90 + Math.floor((level - 1) * 1.5)), // 90 at level 1, 150 from level 41
      tries: Math.min(16, 1 + Math.floor((level - 1) / 2)),        // layouts to compare; keep the meanest
    };
  }

  // Open space is tracked incrementally: st.out marks empty cells connected to the outside
  // (on a grid padded by 1), st.exp[c] holds the blocks of colour c touching it.
  function newState(grid, cols, nslots) {
    const W = grid.W, H = grid.H, PW = W + 2, PH = H + 2;
    const st = {
      W, H, cells: grid.cells.slice(),
      left: grid.cells.filter(c => c >= 0).length,
      slots: new Array(nslots).fill(null),
      cols: cols.map(col => col.map(n => ({ ...n }))),
      out: new Uint8Array(PW * PH), exp: KEYS.map(() => new Set()),
      // Layer peeling: each same-colour patch (comp) is peeled one layer at a time. gen[i] is the layer a
      // block joined when it became exposed; only blocks in their patch's lowest exposed layer can be taken.
      comp: new Int32Array(W * H).fill(-1), gen: new Int32Array(W * H).fill(-1), layers: [], low: [],
      avail: KEYS.map(() => new Set()), // blocks of each colour that can be taken right now
    };
    for (let i = 0; i < W * H; i++) {
      if (st.cells[i] < 0 || st.comp[i] >= 0) continue;
      const id = st.layers.length, c = st.cells[i], todo = [i];
      st.layers.push(new Map()); st.low.push(Infinity); st.comp[i] = id;
      while (todo.length) {
        const j = todo.pop(), x = j % W, y = (j / W) | 0;
        for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
          const q = ny * W + nx;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && st.comp[q] < 0 && st.cells[q] === c) { st.comp[q] = id; todo.push(q); }
        }
      }
    }
    const stack = [];
    for (let p = 0; p < PW * PH; p++) {
      const x = p % PW, y = (p / PW) | 0;
      if (x === 0 || y === 0 || x === PW - 1 || y === PH - 1) { st.out[p] = 1; stack.push(p); }
    }
    spread(st, stack, 0);
    return st;
  }

  // st.layers[comp] maps layer -> exposed blocks; st.low[comp] is the patch's outermost exposed layer,
  // whose blocks are the ones in st.avail.
  function setLow(st, k, g) {
    const c = st.cells, old = st.layers[k].get(st.low[k]);
    if (old) for (const j of old) st.avail[c[j]].delete(j);
    st.low[k] = g;
    const now = st.layers[k].get(g);
    if (now) for (const j of now) st.avail[c[j]].add(j);
  }
  function expose(st, j, g) {
    const k = st.comp[j], m = st.layers[k];
    st.exp[st.cells[j]].add(j); st.gen[j] = g;
    if (!m.has(g)) m.set(g, new Set());
    m.get(g).add(j);
    if (g < st.low[k]) setLow(st, k, g);
    else if (g === st.low[k]) st.avail[st.cells[j]].add(j);
  }
  function unexpose(st, j) {
    const k = st.comp[j], m = st.layers[k], s = m.get(st.gen[j]);
    st.exp[st.cells[j]].delete(j); st.avail[st.cells[j]].delete(j); s.delete(j);
    if (!s.size) { m.delete(st.gen[j]); if (st.gen[j] === st.low[k]) setLow(st, k, m.size ? Math.min(...m.keys()) : Infinity); }
  }

  function spread(st, stack, g) {
    const { W, H, cells, out, exp } = st, PW = W + 2;
    while (stack.length) {
      const p = stack.pop(), x = p % PW, y = (p / PW) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 1 || ny < 1 || nx > W || ny > H) continue; // padding is already open
        const q = ny * PW + nx, j = (ny - 1) * W + nx - 1;
        if (out[q]) continue;
        if (cells[j] < 0) { out[q] = 1; stack.push(q); }
        else if (!exp[cells[j]].has(j)) expose(st, j, g);
      }
    }
  }

  function clearCell(st, i) {
    const PW = st.W + 2, p = (Math.floor(i / st.W) + 1) * PW + (i % st.W) + 1;
    unexpose(st, i);
    st.cells[i] = -1; st.left--;
    st.out[p] = 1; spread(st, [p], st.gen[i] + 1); // open space flows in; blocks behind join the next layer
  }

  // A block of colour c that can be taken now (exposed, in its patch's outermost layer), or -1.
  function available(st, c) {
    for (const i of st.avail[c]) return i;
    return -1;
  }

  // Exposed blocks grouped by colour (kept for callers that want lists).
  function exposed(st) {
    const by = {};
    st.exp.forEach((set, c) => { if (set.size) by[c] = [...set]; });
    return by;
  }

  // One step: every slotted nest clears one available block of its colour.
  function tick(st, onClear) {
    let moved = false;
    for (let s = 0; s < st.slots.length; s++) {
      const n = st.slots[s];
      if (!n) continue;
      const i = available(st, n.c);
      if (i < 0) continue;
      clearCell(st, i); n.uses--; moved = true;
      if (onClear) onClear(i, s, n.c);
      if (n.uses === 0) st.slots[s] = null;
    }
    return moved;
  }

  // Move the front nest of column k into the first free slot. Returns slot index or -1.
  function place(st, k) {
    const col = st.cols[k], s = st.slots.indexOf(null);
    if (!col || !col.length || s < 0) return -1;
    st.slots[s] = col.shift();
    return s;
  }

  function status(st) {
    if (st.left === 0) return 'won';
    if (st.slots.every(Boolean) && !st.slots.some(n => available(st, n.c) >= 0)) return 'lost';
    return 'play';
  }

  // Share of games lost by a careless player who takes random front nests.
  function trapRate(lv, r, runs) {
    let fails = 0;
    for (let k = 0; k < runs; k++) {
      const st = newState(lv.grid, lv.cols, lv.slots);
      for (;;) {
        while (tick(st));
        const s = status(st);
        if (s !== 'play') { if (s === 'lost') fails++; break; }
        const fronts = st.cols.map((c, i) => (c.length ? i : -1)).filter(i => i >= 0);
        if (!fronts.length || place(st, fronts[Math.floor(r() * fronts.length)]) < 0) { fails++; break; }
      }
    }
    return fails / runs;
  }

  // Build a level from a known solution: peel the picture with simulated nests,
  // record the order, then deal that order into columns (keeping the order inside each column),
  // so taking nests in the recorded order always works. Later levels build several such
  // layouts and keep the one a careless player loses most often.
  function generate(level) {
    const spec = levelSpec(level), maxUses = spec.maxUses;
    let best = null, found = 0;
    for (let a = 0; a < 300 && found < spec.tries; a++) {
      const r = rng((level + BASE) * 9973 + a * 31 + 1);
      const st = newState(spec.grid, [], spec.slots), R = new Array(KEYS.length).fill(0);
      st.cells.forEach(c => { if (c >= 0) R[c]++; });
      const seq = [];
      let ok = true;
      for (;;) {
        while (tick(st));
        if (st.left === 0) break;
        const free = st.slots.indexOf(null);
        const opts = KEYS.map((_, c) => c).filter(c => R[c] > 0 && available(st, c) >= 0);
        if (free < 0 || !opts.length) { ok = false; break; }
        const c = opts[Math.floor(r() * opts.length)];
        let u = Math.min(R[c], 5 + Math.floor(r() * (maxUses - 4)));
        const rest = R[c] - u;
        if (rest > 0 && rest < 5) u = R[c] <= maxUses ? R[c] : R[c] - 5; // no tiny leftover nests
        R[c] -= u;
        seq.push({ id: seq.length, c, uses: u });
        st.slots[free] = { c, uses: u };
      }
      if (!ok) continue;
      const ncols = Math.min(spec.cols, seq.length), cols = Array.from({ length: ncols }, () => []);
      seq.forEach((n, i) => cols[i < ncols ? i : Math.floor(r() * ncols)].push(n)); // no empty columns
      const lv = { ...spec, cols, seq };
      found++;
      if (spec.tries === 1) return lv;
      lv.trap = trapRate(lv, r, 24);
      if (!best || lv.trap > best.trap) best = lv;
    }
    if (best) return best;
    throw new Error('Could not build level ' + level);
  }

  const BT = { PALETTE, COLORS, PICTURES, CC0, levelSpec, generate, newState, exposed, available, tick, place, status, trapRate };
  if (typeof module !== 'undefined') module.exports = BT; else root.BT = BT;
})(this);
