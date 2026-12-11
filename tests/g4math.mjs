/**
 * Checks the Grade 4 games: every topic loads with its three games, and the question
 * generators and geometry helpers give correct, solvable problems.
 * Run: node tests/g4math.mjs
 */
import assert from 'node:assert/strict';

// The game modules expect a browser; give them just enough to load.
const mem = {};
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.document = { createElement: () => ({}), addEventListener() {}, querySelector: () => null, body: { classList: { add() {} } } };
globalThis.location = { pathname: '/', search: '', href: '' };

const { makeRng } = await import('../js/utils/random.js');
const { G4_WORLDS } = await import('../js/g4games/index.js');
const grade4 = await import('../js/data/topics/grade-4.js');
const T = (f) => import(`../js/g4games/topics/${f}.js`);

let checks = 0;
const ok = (v, msg) => {
  checks += 1;
  assert.ok(v, msg);
};
const eq = (a, b, msg) => {
  checks += 1;
  assert.deepEqual(a, b, msg);
};
const r = makeRng();

// Every Grade 4 topic has a world, and every world loads with a lesson, 5 practice levels and 3 missions.
const topics = Object.values(grade4).find((v) => Array.isArray(v) || Array.isArray(v?.topics));
const ids = (Array.isArray(topics) ? topics : topics.topics).map((t) => t.id);
eq(ids.length, 14, 'Grade 4 has 14 topics');
for (const id of ids) ok(G4_WORLDS[id], `${id} has a Grade 4 world`);
for (const [id, w] of Object.entries(G4_WORLDS)) {
  const game = (await T(w.file)).default;
  ok(game.learn.steps.length >= 3, `${id}: lesson parts`);
  eq(game.practice.levels.length, 5, `${id}: practice levels`);
  ok(typeof game.practice.round === 'function', `${id}: practice round`);
  eq(game.apply.missions.length, 3, `${id}: missions`);
  ok(game.apply.missions.every((m) => typeof m.play === 'function' && m.name && m.icon), `${id}: mission details`);
  ok(game.themes.learn && game.themes.practice && game.themes.apply, `${id}: themes`);
}

// Place value: number words
const PV = await T('placeValue');
eq(PV.numberWords(305120), 'three hundred five thousand one hundred twenty');
eq(PV.numberWords(1000000), 'one million');

// Addition and subtraction explanations end with the right answer
const AS = await T('addSub');
for (let i = 0; i < 300; i++) {
  const a = r.int(1000, 999999);
  const b = r.int(1, a);
  ok(AS.addSteps(a, b).includes(`**${(a + b).toLocaleString('en-US')}**`), `add ${a} + ${b}`);
  ok(AS.subSteps(a, b).includes(`**${(a - b).toLocaleString('en-US')}**`), `sub ${a} − ${b}`);
}

// Multiplication partial products add up
const MU = await T('multiply');
for (let i = 0; i < 300; i++) {
  const a = r.int(2, 9999);
  const b = r.int(2, 99);
  const ps = MU.partials(a, b);
  eq(ps.reduce((s, p) => s + (p.v ?? p.value ?? p), 0), a * b, `partials ${a} × ${b}`);
}

// Division ladders give the quotient and remainder
const DV = await T('divide');
for (let i = 0; i < 300; i++) {
  const a = r.int(10, 9999);
  const d = r.int(2, 9);
  const rows = DV.ladder(a, d);
  eq(rows.reduce((s, x) => s + x.q, 0), Math.floor(a / d), `ladder ${a} ÷ ${d}`);
  eq(rows.length ? rows[rows.length - 1].left : a, a % d, `remainder ${a} ÷ ${d}`);
}

// Factors
const FC = await T('factors');
eq(FC.factorsOf(36), [1, 2, 3, 4, 6, 9, 12, 18, 36]);
eq(FC.pairsOf(24), [[1, 24], [2, 12], [3, 8], [4, 6]]);
eq([2, 3, 4, 9, 11, 51, 97].map(FC.isPrime), [true, true, false, false, true, false, true]);

// Equivalent fractions stay inside the Grade 4 denominators
const EF = await T('equivFractions');
const ALLOWED = [2, 3, 4, 5, 6, 8, 10, 12, 100];
for (const d of ALLOWED) for (const k of EF.scales(d)) ok(ALLOWED.includes(d * k), `scale ${d} × ${k}`);

// Comparing fractions: generated pairs use Grade 4 denominators and the comparisons are right
const CF = await T('compareFractions');
for (const kind of ['den', 'num', 'half', 'related', 'hard']) {
  for (let i = 0; i < 200; i++) {
    const [a, b] = CF.pairOf(r, kind);
    ok(ALLOWED.includes(a[1]) && ALLOWED.includes(b[1]), `${kind} denominators ${a} ${b}`);
    eq(CF.cmp(a[0], a[1], b[0], b[1]), Math.sign(a[0] / a[1] - b[0] / b[1]), `${kind} compare`);
  }
}

// Decimals
const DL = await T('decimals');
eq([7, 30, 130, 5].map(DL.dec), ['0.07', '0.3', '1.3', '0.05']);

// Conversions: big unit to small unit
const MC = await T('conversions');
eq(Object.fromEntries(Object.entries(MC.UNITS).map(([k, u]) => [k, u.k])), { ftin: 12, ydft: 3, lboz: 16, hrmin: 60, minsec: 60, kmm: 1000, mcm: 100, kgg: 1000, lml: 1000 });

// Angles: every laser maze can be solved, with one bounce per mirror on the path
const AG = await T('angles');
for (let i = 0; i < 600; i++) {
  const turns = 2 + (i % 3);
  const m = AG.makeMaze(r, turns, 2);
  ok(m, 'maze made');
  const res = AG.traceBeam(m, m.solution);
  ok(res.hit && res.bounces === turns, `maze with ${turns} mirrors is solvable`);
}

// Shapes: measured properties of the exhibits
const SH = await T('shapes');
const P = (k) => SH.props(SH.SHAPES[k].pts);
eq([P('square').right, P('square').parallelPairs, P('square').symmetry], [4, 2, 4]);
eq([P('rectangle').symmetry, P('rhombus').symmetry, P('parallelogram').symmetry], [2, 2, 0]);
eq(P('trapezoid').parallelPairs, 1, 'trapezoid has exactly one pair of parallel sides');
eq(P('rightTri').right, 1);
eq(P('obtuseTri').obtuse, 1);
eq(P('equilateral').acute, 3);
eq([P('pentagon').symmetry, P('hexagon').symmetry, P('octagon').symmetry], [5, 6, 8]);
eq(P('ell').right, 5, 'the L-shape has 5 right angles (the inside corner is 270°)');
for (const [k, sh] of Object.entries(SH.SHAPES)) {
  ok(SH.isSimple(sh.pts), `${k} is a simple polygon`);
  const p = SH.props(sh.pts);
  eq(p.angles.reduce((a, b) => a + b, 0), (p.n - 2) * 180, `${k} angles add up`);
  if (p.n === 3 || p.n === 4) ok(p.angles.every((a) => a === 90 || Math.abs(a - 90) >= 10), `${k}: no angle looks like a right angle without being one`);
}
eq(SH.isSimple([[0, 0], [2, 2], [2, 0], [0, 2]]), false, 'crossed quadrilateral');
eq(SH.isSimple([[0, 0], [1, 0], [2, 0], [1, 1]]), false, 'straight corner');
for (const [k, rule] of Object.entries(SH.RULES)) {
  const shape = rule.example.map(([x, y]) => [x, -y]);
  ok(SH.isSimple(shape), `${k} example is a proper polygon`);
  eq(rule.test(SH.props(shape)), true, `${k} example meets its rule`);
  ok(rule.example.every(([x, y]) => x >= 0 && x < 7 && y >= 0 && y < 5), `${k} example fits the dot paper`);
}

// Area and perimeter: the playground packer only gives non-overlapping layouts inside the lot
const AP = await T('areaPerimeter');
const keys = Object.keys(AP.EQUIPMENT);
for (let i = 0; i < 300; i++) {
  const L = r.int(8, 11);
  const W = r.int(6, 8);
  const pick = r.sample(keys, r.int(2, 4));
  const plan = AP.packItems(L, W, pick);
  if (!plan) continue;
  const used = new Set();
  for (const p of plan) {
    ok(p.x + p.w <= L && p.y + p.h <= W, 'inside the lot');
    for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) {
      ok(!used.has(`${x},${y}`), 'no overlap');
      used.add(`${x},${y}`);
    }
  }
}

// Data: line-plot data sets have one most-common value and labels are simplified
const DD = await T('data');
eq([DD.mixed(6, 4), DD.mixed(3, 8), DD.mixed(8, 8), DD.mixed(2, 4), DD.mixed(12, 8)], ['1 1/2', '3/8', '1', '1/2', '1 1/2']);
for (let i = 0; i < 500; i++) {
  const den = r.pick([2, 4, 8]);
  const d = DD.makeData(r, den, { min: den, span: den === 2 ? 4 : 5 });
  const top = Math.max(...d.counts);
  eq(d.counts.filter((c) => c === top).length, 1, 'one most-common value');
  eq(d.mode, d.lo + d.counts.indexOf(top), 'mode');
  eq(d.values.length, d.counts.reduce((a, b) => a + b, 0), 'values match counts');
  ok(d.counts[0] > 0 && d.counts[d.counts.length - 1] > 0, 'shortest and longest are on the plot');
}

console.log(`Grade 4 math checks passed (${checks}).`);
