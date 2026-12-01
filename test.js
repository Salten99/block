// Self-check: every generated level is solvable by its recorded order, and difficulty ramps. Run: node test.js
const assert = require('assert');
const BT = require('./game.js');

const LEVELS = 50, rows = [];
let slowest = 0;
for (let L = 1; L <= LEVELS; L++) {
  const t0 = Date.now();
  const lv = BT.generate(L);
  slowest = Math.max(slowest, Date.now() - t0);
  const st = BT.newState(lv.grid, lv.cols, lv.slots);
  for (const n of lv.seq) {
    assert(n.uses >= 1 && n.uses <= lv.maxUses && lv.maxUses <= 150, `L${L} uses ${n.uses}`);
    const k = st.cols.findIndex(c => c.length && c[0].id === n.id);
    assert(k >= 0, `L${L}: nest ${n.id} not at a column front`);
    assert(BT.place(st, k) >= 0, `L${L}: no free slot`);
    while (BT.tick(st));
    assert.notStrictEqual(BT.status(st), 'lost', `L${L}: stuck`);
  }
  assert.strictEqual(BT.status(st), 'won', `L${L}: not cleared`);
  // Difficulty probe: how often a quick, careless player loses this level.
  rows.push({ L, rate: BT.trapRate(lv, Math.random, 20), colours: new Set(lv.grid.cells.filter(c => c >= 0)).size });
}

// All 1000 generated pictures: rectangular, valid palette letters, at least 2 colours and 30 pixels.
const ART = require('./art.js'), names = {};
for (let i = 0; i < ART.COUNT; i++) {
  const a = ART.art(i), letters = a.rows.join('').replace(/\./g, '');
  assert(a.rows.every(r => r.length === a.rows[0].length), `art ${i} not rectangular`);
  assert([...letters].every(ch => ch in BT.PALETTE), `art ${i} bad colour`);
  assert(new Set(letters).size >= 2 && letters.length >= 30, `art ${i} too plain`);
  names[a.name] = (names[a.name] || 0) + 1;
}
assert.deepStrictEqual(ART.art(7), ART.art(7)); // deterministic

// CC0 sprites: rectangular, valid colours, fit in 32x32.
const CC0 = require('./art-cc0.js');
assert(CC0.length > 900, 'CC0 sprites missing');
for (const [i, a] of CC0.entries()) {
  assert(a.rows.length <= 32 && a.rows.every(r => r.length === a.rows[0].length && r.length <= 32), `cc0 ${i} shape`);
  assert([...a.rows.join('')].every(ch => ch === '.' || ch in BT.PALETTE), `cc0 ${i} bad colour`);
}
// Repeats of a name never share the exact same pixels+colours.
for (const list of [BT.CC0, Array.from({ length: ART.COUNT }, (_, i) => ART.art(i))]) {
  const seen = new Set();
  for (const a of list) {
    const key = ART.baseName(a.name) + '|' + a.rows.join('/');
    assert(!seen.has(key), `duplicate colourway: ${a.name}`);
    seen.add(key);
  }
}
// No picture (same pixels and colours) comes back within 100 levels, across two full laps of the pool.
const lastSeen = new Map();
for (let L = 1; L <= 4200; L++) {
  const key = BT.levelSpec(L).grid.cells.join(',');
  assert(!lastSeen.has(key) || L - lastSeen.get(key) >= 100, `L${L} repeats L${lastSeen.get(key)}`);
  lastSeen.set(key, L);
}
const kinds = [1, 2, 3, 4].map(L => BT.levelSpec(L).name); // hand, generated, cc0, generated
assert.strictEqual(kinds[0], 'Quilt');

// Layer peeling: a green patch open only on its right side loses its whole right column first.
//   R R R .
//   R G G .
//   R G G .
//   R R R .
{
  const R = 0, G = 4, _ = -1;
  const lst = BT.newState({ W: 4, H: 4, cells: [R, R, R, _, R, G, G, _, R, G, G, _, R, R, R, _] }, [], 1);
  const has = i => lst.avail[G].has(i);
  assert(has(6) && has(10) && !has(5) && !has(9), 'only the right column is available');
  lst.slots[0] = { c: G, uses: 1 }; BT.tick(lst); // takes one of the right column
  const left = has(6) ? 6 : 10;
  assert(has(left) && !has(5) && !has(9), 'inner column waits for the rest of the outer column');
  lst.slots[0] = { c: G, uses: 1 }; BT.tick(lst);
  assert(has(5) && has(9), 'inner column opens once the outer column is gone');
}

// Lose state: 5 slots of a colour that isn't exposed.
const g = { W: 3, H: 3, cells: [0, 0, 0, 0, 1, 0, 0, 0, 0] };
const st = BT.newState(g, [], 5);
st.slots = [1, 1, 1, 1, 1].map(c => ({ c, uses: 1 }));
assert.strictEqual(BT.status(st), 'lost');

const lv1 = BT.generate(1);
assert(lv1.name === 'Quilt' && lv1.maxUses === 90 && lv1.cols.length === 6);
assert(BT.generate(41).maxUses === 150);

const avg = (a, b) => rows.slice(a - 1, b).reduce((s, r) => s + r.rate, 0) / (b - a + 1);
console.log(`ok: ${LEVELS} levels solvable, lose state detected; slowest generate ${slowest}ms`);
console.log(`careless-player loss rate: L1-10 ${(avg(1, 10) * 100).toFixed(0)}%, L21-30 ${(avg(21, 30) * 100).toFixed(0)}%, L41-50 ${(avg(41, 50) * 100).toFixed(0)}%`);
console.log('generated art:', Object.entries(names).map(([n, k]) => n + ' ' + k).join(', '));
console.log('colours at L1/L11/L21/L41:', [1, 11, 21, 41].map(L => rows[L - 1].colours).join('/'));

// Offline script (sw.js): online loads the site's file and saves it, offline plays the saved copy,
// a slow network falls back to the saved copy after 3 s, other sites are left alone.
(async () => {
  const vm = require('vm'), fs = require('fs'), saved = new Map(), on = {};
  let net = 'online';
  const cache = { put: async (req, res) => saved.set(req.url, res), match: async req => saved.get(req.url), addAll: async () => {} };
  const body = b => ({ ok: true, body: b, clone() { return this; } });
  const sandbox = {
    self: { addEventListener: (t, f) => (on[t] = f), skipWaiting() {}, clients: { claim() {} } },
    location: { origin: 'https://site' }, URL, setTimeout, Promise, Error,
    caches: { open: async () => cache, keys: async () => [] }, Response: { error: () => 'NETWORK ERROR' },
    fetch: (req, init) => {
      assert.strictEqual(init.cache, 'no-cache', 'must ask the site whether files changed');
      if (net === 'offline') return Promise.reject(new Error('offline'));
      if (net === 'slow') return new Promise(r => setTimeout(() => r(body('late')), 3500));
      return Promise.resolve(body('v2'));
    },
  };
  vm.runInNewContext(fs.readFileSync(__dirname + '/sw.js', 'utf8'), sandbox);
  const get = url => { let res; on.fetch({ request: { method: 'GET', url }, respondWith: p => (res = p) }); return res; };
  assert.strictEqual((await get('https://site/game.js')).body, 'v2');
  assert.strictEqual(saved.get('https://site/game.js').body, 'v2', 'online copy is saved');
  net = 'offline';
  assert.strictEqual((await get('https://site/game.js')).body, 'v2', 'offline plays the saved copy');
  assert.strictEqual(await get('https://site/never-saved.js'), 'NETWORK ERROR');
  net = 'slow';
  const t0 = Date.now();
  assert.strictEqual((await get('https://site/game.js')).body, 'v2', 'slow network uses the saved copy');
  assert(Date.now() - t0 < 3400, 'falls back after about 3 s');
  assert.strictEqual(get('https://cdn.example/lib.js'), undefined, 'other sites are not intercepted');
  console.log('ok: offline script loads fresh files online and saved ones offline');
})().catch(e => { console.error(e); process.exitCode = 1; });
