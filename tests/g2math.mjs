/**
 * Checks the Grade 2 games: every topic loads with its three games, and the helpers behind the questions
 * (place value, adding and subtracting steps, stories, shapes, fractions, lengths, clocks, coins, graphs) are correct.
 * Run: node tests/g2math.mjs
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
const { G2_WORLDS, G2_PACK } = await import('../js/g2games/index.js');
const grade2 = await import('../js/data/topics/grade-2.js');
const T = (f) => import(`../js/g2games/topics/${f}.js`);
const K = await import('../js/g2games/kit.js');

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

// Every Grade 2 topic has a world, and every world loads with a lesson, 5 practice levels and 3 missions.
const topics = Object.values(grade2).find((v) => Array.isArray(v) || Array.isArray(v?.topics));
const ids = (Array.isArray(topics) ? topics : topics.topics).map((t) => t.id);
eq(ids.length, 12, 'Grade 2 has 12 topics');
for (const id of ids) ok(G2_WORLDS[id], `${id} has a Grade 2 world`);
ok(G2_PACK.voice === true, 'Grade 2 reads instructions aloud');
const themes = new Set();
for (const [id, w] of Object.entries(G2_WORLDS)) {
  const game = (await T(w.file)).default;
  ok(game.learn.steps.length >= 3, `${id}: lesson parts`);
  eq(game.practice.levels.length, 5, `${id}: practice levels`);
  ok(typeof game.practice.round === 'function', `${id}: practice round`);
  eq(game.apply.missions.length, 3, `${id}: missions`);
  ok(game.apply.missions.every((m) => typeof m.play === 'function' && m.name && m.icon && m.brief), `${id}: mission details`);
  ok(game.themes.learn && game.themes.practice && game.themes.apply, `${id}: themes`);
  ok(w.learn && w.practice && w.apply && w.world && w.icon, `${id}: game names`);
  Object.values(game.themes).forEach((t) => themes.add(t));
}
ok(themes.size >= 30, 'Grade 2 worlds have their own looks');

// Numbers and place value: words, expanded form, digit values, comparing
eq(K.words(305), 'three hundred five');
eq(K.words(1000), 'one thousand');
eq(K.expanded(407), '400 + 7');
eq(K.expanded(560), '500 + 60');
eq(K.expanded(0), '0');
const NU = await T('numbers');
const PV = await T('placeValue');
for (let n = 0; n <= 999; n++) {
  const parts = K.expanded(n).split(' + ').map(Number);
  eq(parts.reduce((a, b) => a + b, 0), n, `expanded ${n}`);
  eq(PV.digitValue(n, 0) + PV.digitValue(n, 1) + PV.digitValue(n, 2), n, `digit values of ${n}`);
  ok(/^[a-z -]+$/.test(K.words(n || 1)), `words ${n}`);
}
eq(K.words(42), 'forty-two');
eq(K.words(919), 'nine hundred nineteen');
for (let i = 0; i < 400; i++) {
  const a = r.int(100, 999);
  const b = r.int(100, 999);
  eq(NU.sym(a, b), a > b ? '>' : a < b ? '<' : '=');
  ok(NU.compareWhy(a, b).includes(`${a} ${NU.sym(a, b)} ${b}`) || a === b, `compare ${a} ${b}`);
  const c = NU.closeNumbers(r, 4);
  eq(new Set(c).size, 4, 'close numbers differ');
  ok(c.every((v) => v >= 100 && v <= 999), 'close numbers are 3-digit');
}

// Adding and subtracting: hops land on the sum, place steps add up, regrouping steps give the difference
const AD = await T('addition');
const SB = await T('subtraction');
for (let i = 0; i < 2000; i++) {
  const a = r.int(10, 899);
  const b = r.int(1, 999 - a);
  eq(a + AD.hopPlan(a, b).reduce((s, v) => s + v, 0), a + b, `hops ${a}+${b}`);
  const p = AD.placeSteps(a, b);
  eq(p.hs + p.ts + p.os, a + b, `place steps ${a}+${b}`);
  ok(p.text.endsWith(`= ${a + b}.`), 'place steps end on the sum');
  const x = r.int(10, 999);
  const y = r.int(1, x);
  const s = SB.subSteps(x, y);
  const part = (name) => Number((s.match(new RegExp(`${name}: \\d+ − \\d+ = (\\d+)`)) || [])[1] || 0);
  eq(part('Hundreds') * 100 + part('Tens') * 10 + part('Ones'), x - y, `subtract steps ${x}−${y}`);
  ok(!/= -/.test(s), 'no negative step');
  ok(s.endsWith(`${x} − ${y} = ${x - y}.`), 'subtraction steps end on the difference');
}
eq(SB.flipMistake(52, 37), 25, 'the "smaller from bigger" mistake');

// Word problems: every story kind has a matching equation and a whole-number answer
const WP = await T('wordProblems');
for (const kind of ['add', 'take', 'join', 'apart', 'compare', 'startUnknown', 'change']) {
  for (let i = 0; i < 200; i++) {
    const st = WP.makeStory(r, kind);
    ok(Number.isInteger(st.answer) && st.answer > 0 && st.answer <= 100, `${kind} answer in range`);
    const [lhs, rhs] = st.eq.split(' = ');
    const [p, q] = lhs.split(/ [+−] /).map(Number);
    eq(lhs.includes('+') ? p + q : p - q, Number(rhs), `${kind}: equation is true`);
    eq(Number(rhs), st.answer, `${kind}: equation gives the answer`);
    ok(st.nums.every((n) => st.text.includes(String(n))), `${kind}: numbers appear in the story`);
  }
}

// Even and odd, equal groups
const EO = await T('evenOdd');
const GG = await T('groups');
for (let n = 0; n <= 20; n++) eq(EO.isEven(n), n % 2 === 0);
eq(GG.repeat(3, 4), '4 + 4 + 4');

// Shapes: solids and flat shapes have the right counts
eq([K.SOLIDS.cube.faces, K.SOLIDS.cube.edges, K.SOLIDS.cube.corners], [6, 12, 8]);
eq([K.SOLIDS.pyramid.faces, K.SOLIDS.pyramid.edges, K.SOLIDS.pyramid.corners], [5, 8, 5]);
eq([K.SOLIDS.prism.faces, K.SOLIDS.prism.edges, K.SOLIDS.prism.corners], [6, 12, 8]);
for (const [k, f] of Object.entries(K.FLATS)) if (f.pts) eq(f.pts.length, f.sides, `${k} has ${f.sides} corners drawn`);

// Fractions: names
const PP = await T('fractions');
eq([PP.NAME[2], PP.NAME[3], PP.NAME[4]], ['half', 'third', 'fourth']);
eq([PP.PLURAL[2], PP.PLURAL[3], PP.PLURAL[4]], ['halves', 'thirds', 'fourths']);

// Measurement: estimates are sensible and the right one is always offered once
const ME = await T('measurement');
for (const t of ME.THINGS) {
  if (t.small) ok(t.cm > t.in && Math.abs(t.cm / t.in - 2.54) < 0.6, `${t.name}: cm about 2.5 × inches`);
  else ok(t.ft > t.m && Math.abs(t.ft / t.m - 3.28) < 0.6, `${t.name}: feet about 3.3 × meters`);
  for (let i = 0; i < 30; i++) {
    const e = ME.estimateChoices(r, t);
    eq(e.options.filter((o) => o === e.right).length, 1, `${t.name}: one right estimate`);
    eq(new Set(e.options).size, e.options.length, `${t.name}: estimates differ`);
  }
}

// Time and money: choices, coins and change
const TM = await T('timeMoney');
for (let i = 0; i < 500; i++) {
  const h = r.int(1, 12);
  const m = r.int(0, 11) * 5;
  const c = TM.timeChoices(r, h, m);
  eq(c.right, `${h}:${String(m).padStart(2, '0')}`);
  ok(c.options.includes(c.right) && new Set(c.options).size === c.options.length && c.options.length >= 2, 'time choices');
  ok(c.options.every((o) => /^(1[0-2]|[1-9]):[0-5][05]$/.test(o)), `time choices are real times: ${c.options}`);
  const coins = TM.coinHandful(r);
  ok(K.totalOf(coins) > 0 && K.totalOf(coins) < 100, 'a handful is under a dollar');
  eq(Number(TM.countOn(coins).split(', ').pop().replace('¢', '')), K.totalOf(coins), 'counting on reaches the total');
  const cents = r.int(1, 999);
  eq(K.totalOf(K.makeChange(cents)), cents, `make ${cents}`);
}
for (const d of TM.DAY) ok(d.h >= 1 && d.h <= 12 && d.m % 5 === 0, `${d.what} time`);
eq(K.cash(45), '45¢');
eq(K.cash(105), '$1.05');
eq(K.cash(300), '$3.00');
eq(K.makeChange(41, ['q', 'd', 'n', 'p']), ['q', 'd', 'n', 'p']);

// Data: surveys have different counts in range and up to 4 categories
const DC = await T('data');
for (let i = 0; i < 300; i++) {
  const n = r.int(2, 4);
  const d = DC.survey(r, { n, lo: 1, hi: 10 });
  eq(d.cats.length, n);
  ok(d.cats.every((c) => c.value >= 1 && c.value <= 10), 'single-unit scale fits');
  eq(new Set(d.cats.map((c) => c.value)).size, n, 'counts differ so "most" is clear');
}

console.log(`Grade 2 games: ${checks} checks passed.`);
