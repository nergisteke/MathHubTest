/**
 * Checks the Grade 3 games: every topic loads with its three games, and the helpers behind
 * the questions (time jumps, ruler lengths, L-shapes, shape families, graph data) are correct.
 * Run: node tests/g3math.mjs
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
const { G3_WORLDS } = await import('../js/g3games/index.js');
const grade3 = await import('../js/data/topics/grade-3.js');
const T = (f) => import(`../js/g3games/topics/${f}.js`);
const K = await import('../js/g3games/kit.js');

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

// Every Grade 3 topic has a world, and every world loads with a lesson, 5 practice levels and 3 missions.
const topics = Object.values(grade3).find((v) => Array.isArray(v) || Array.isArray(v?.topics));
const ids = (Array.isArray(topics) ? topics : topics.topics).map((t) => t.id);
eq(ids.length, 12, 'Grade 3 has 12 topics');
for (const id of ids) ok(G3_WORLDS[id], `${id} has a Grade 3 world`);
const themes = new Set();
for (const [id, w] of Object.entries(G3_WORLDS)) {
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
ok(themes.size >= 30, 'Grade 3 worlds have their own looks');

// Time: text, durations, and timeline jumps that add up and land on friendly times
eq(K.timeText(0), '12:00 a.m.');
eq(K.timeText(13 * 60 + 5), '1:05 p.m.');
eq(K.timeText(12 * 60), '12:00 p.m.');
eq(K.durText(75), '1 hour 15 minutes');
eq(K.durText(60), '1 hour');
eq(K.durText(1), '1 minute');
const TM = await T('time');
for (let i = 0; i < 2000; i++) {
  const s = r.int(6 * 60, 18 * 60);
  const e = s + r.int(1, 180);
  const j = TM.jumpsFor(s, e);
  eq(j.reduce((a, b) => a + b, 0), e - s, `jumps ${s}→${e}`);
  ok(j.every((x) => x > 0), 'jumps are forward');
}

// Measurement: ruler text
const MS = await T('measurement');
eq(MS.inchText(10), '2 ½ in');
eq(MS.inchText(7), '1 ¾ in');
eq(MS.inchText(8), '2 in');
eq(MS.inchText(1), '¼ in');

// Perimeter and area: L-shapes are consistent (sides add to the perimeter, area splits correctly)
const PM = await T('perimeter');
const AR = await T('area');
for (let i = 0; i < 2000; i++) {
  const L = PM.lShape(r);
  eq(L.sides.reduce((a, b) => a + b, 0), L.per, 'L perimeter');
  const cells = new Set();
  const [w, h] = [L.pts[1][0], L.pts[2][1]];
  const [W, H] = [L.pts[3][0], L.pts[4][1]];
  K.rectCells(0, 0, w, h).forEach((c) => cells.add(c));
  K.rectCells(0, h, W, H - h).forEach((c) => cells.add(c));
  const st = K.cellStats(cells);
  eq(st.perimeter, L.per, 'L perimeter matches the grid');
  eq(AR.lArea(L).total, st.area, 'L area matches the grid');
  ok(L.sides.every((s) => s > 0), 'L sides positive');
}
eq(K.cellStats(new Set(K.rectCells(0, 0, 4, 3))), { area: 12, perimeter: 14 });
eq(K.rectOf(new Set(K.rectCells(2, 1, 3, 2))), [3, 2]);
eq(K.rectOf(new Set(['0,0', '1,1'])), null);
ok(K.isConnected(new Set(['0,0', '0,1', '1,1'])), 'connected');
ok(!K.isConnected(new Set(['0,0', '2,0'])), 'not connected');

// Shapes: families of the exhibits
const CS = await T('shapes');
const { SHAPES } = await import('../js/g4games/topics/shapes.js');
eq(CS.family(SHAPES.square.pts), 'square');
eq(CS.family(SHAPES.rectangle.pts), 'rectangle');
eq(CS.family(SHAPES.rhombus.pts), 'rhombus');
for (const k of ['parallelogram', 'trapezoid', 'rightTrapezoid', 'kite', 'quad']) eq(CS.family(SHAPES[k].pts), 'quad', k);
for (const k of ['rightTri', 'equilateral', 'pentagon', 'hexagon', 'house', 'ell']) eq(CS.family(SHAPES[k].pts), 'other', k);
// The "show me" answers on the dot grid are what they claim to be
eq(CS.family([[3, 0], [4, -2], [3, -4], [2, -2]]), 'rhombus');
eq(CS.family([[1, -1], [4, -1], [5, -3], [1, -3]]), 'quad');
eq(CS.family([[1, -1], [4, -1], [4, -3], [1, -3]]), 'rectangle');

// Data: graph data values are distinct multiples, and labels read right
const DG = await T('data');
for (let i = 0; i < 500; i++) {
  const unit = r.pick([1, 2, 5, 10]);
  const d = DG.makeData(r, unit, { lo: 1, hi: 9 });
  eq(new Set(d.cats.map((c) => c.value)).size, d.cats.length, 'distinct values');
  ok(d.cats.every((c) => c.value % unit === 0 && c.value > 0), 'multiples of the unit');
}
eq(DG.mixed(9), '2¼');
eq(DG.mixed(2), '½');
eq(DG.mixed(12), '3');
eq(DG.tally(7), '𝍸 ||');

console.log(`Grade 3 games: ${checks} checks passed.`);
