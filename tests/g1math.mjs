/**
 * Checks the Grade 1 games: every topic loads with its three games, and the helpers behind the questions
 * (comparing, making ten, stories within 20, patterns, coins, clocks, surveys) are correct.
 * Run: node tests/g1math.mjs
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
const { G1_WORLDS, G1_PACK } = await import('../js/g1games/index.js');
const grade1 = await import('../js/data/topics/grade-1.js');
const T = (f) => import(`../js/g1games/topics/${f}.js`);
const K = await import('../js/g1games/kit.js');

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

// Every Grade 1 topic has a world, and every world loads with a lesson, 5 practice levels and 3 missions.
const topics = Object.values(grade1).find((v) => Array.isArray(v) || Array.isArray(v?.topics));
const ids = (Array.isArray(topics) ? topics : topics.topics).map((t) => t.id);
eq(ids.length, 11, 'Grade 1 has 11 topics');
for (const id of ids) ok(G1_WORLDS[id], `${id} has a Grade 1 world`);
ok(G1_PACK.voice === true, 'Grade 1 reads instructions aloud');
const themes = new Set();
for (const [id, w] of Object.entries(G1_WORLDS)) {
  const game = (await T(w.file)).default;
  ok(game.learn.steps.length >= 3, `${id}: lesson parts`);
  eq(game.practice.levels.length, 5, `${id}: practice levels`);
  ok(typeof game.practice.round === 'function', `${id}: practice round`);
  eq(game.apply.missions.length, 3, `${id}: missions`);
  ok(game.apply.missions.every((m) => typeof m.play === 'function' && m.name && m.icon && m.brief), `${id}: mission details`);
  ok(game.themes.learn && game.themes.practice && game.themes.apply, `${id}: themes`);
  Object.values(game.themes).forEach((t) => themes.add(t));
}
eq(themes.size, 33, 'all 33 Grade 1 games have their own look');

// Clocks: hour and half hour
eq(K.digital(3, 0), '3:00');
eq(K.digital(11, 30), '11:30');
eq(K.clockWords(7, 30), 'half past 7');
eq(K.clockWords(12, 0), '12 o’clock');

// Comparing: symbol and reason agree
const CN = await T('comparing');
for (let a = 10; a <= 99; a++) for (let b = 10; b <= 99; b += 7) {
  eq(CN.sym(a, b), a > b ? '>' : a < b ? '<' : '=');
  ok(a === b || CN.whyCompare(a, b).endsWith(`${a} ${CN.sym(a, b)} ${b}.`), `why ${a} ${b}`);
}

// Addition: make a ten steps are right
const AD = await T('addition');
for (let a = 6; a <= 9; a++) for (let b = 10 - a + 1; b <= 9; b++) {
  const t = AD.makeTen(a, b);
  eq(a + t.need, 10);
  eq(t.need + t.rest, b);
  ok(t.text.endsWith(`= ${a + b}.`), `make ten ${a}+${b}`);
}

// Word problems: answers match the operation and stay within 20
const WP = await T('wordProblems');
for (const kind of ['add', 'take', 'join', 'compare', 'change']) {
  for (let i = 0; i < 400; i++) {
    const s = WP.makeStory(r, kind);
    const [p, q] = s.nums;
    eq(s.op === '+' ? p + q : p - q, s.answer, `${kind} answer`);
    ok(s.answer >= 0 && s.answer <= 20 && p <= 20 && q <= 20, `${kind} within 20: ${s.text}`);
    ok(s.nums.every((n) => s.text.includes(String(n))), `${kind}: numbers in the story`);
  }
}

// Patterns
const PT = await T('patterns');
eq(PT.repeatTo(['a', 'b'], 5), ['a', 'b', 'a', 'b', 'a']);
eq(PT.countBy(5, 5, 4), [5, 10, 15, 20]);
ok(PT.isRepeating(['⭐', '🌙', '⭐', '🌙', '⭐', '🌙']));
ok(PT.isRepeating(['⭐', '⭐', '🌙', '⭐', '⭐', '🌙']));
ok(!PT.isRepeating(['⭐', '⭐', '⭐', '⭐', '⭐', '⭐']), 'one thing is not a pattern');
ok(!PT.isRepeating(['⭐', '🌙', '🌙', '⭐', '🌙', '⭐']), 'broken pattern');

// Money: coin sets and counting on
const TM = await T('timeMoney');
for (let i = 0; i < 500; i++) {
  const kinds = TM.coinSet(r, { quarter: r.chance() });
  ok(K.totalOf(kinds) > 0 && K.totalOf(kinds) < 100, 'small coin set');
  eq(Number(TM.countOn(kinds).split(', ').pop().replace('¢', '')), K.totalOf(kinds), 'count on to the total');
  const c = r.int(1, 49);
  eq(K.totalOf(K.makeChange(c, ['d', 'n', 'p'])), c);
}

// Shapes: clue facts match the shapes
const SH = await T('shapes');
for (const [k, clue] of Object.entries(SH.CLUES)) if (K.FLATS[k].sides >= 3 && k !== 'square' && k !== 'rectangle') ok(clue.includes(`${K.FLATS[k].sides} sides`), `${k} clue`);

// Data: three categories, all different, single-unit scale
const DA = await T('data');
for (let i = 0; i < 300; i++) {
  const d = DA.survey(r, { lo: 1, hi: 9 });
  eq(d.cats.length, 3);
  eq(new Set(d.cats.map((c) => c.value)).size, 3, 'counts differ so most and fewest are clear');
}

console.log(`Grade 1 games: ${checks} checks passed.`);
