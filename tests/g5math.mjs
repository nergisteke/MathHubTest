/**
 * Checks the exact math used by the Grade 5 games: answer parsing, fraction arithmetic,
 * expression evaluation and the order-of-operations question generator.
 * Run: node tests/g5math.mjs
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

const M = await import('../js/g5games/math.js');
const { makeRng } = await import('../js/utils/random.js');
const O = await import('../js/g5games/topics/orderOps.js');
const { G5_WORLDS } = await import('../js/g5games/index.js');

let checks = 0;
const eq = (a, b, msg) => {
  checks += 1;
  assert.deepEqual(a, b, msg);
};

// Parsing typed answers
eq(M.parseAnswer('1,250'), { n: 1250, d: 1 });
eq(M.parseAnswer('3.25'), { n: 13, d: 4 });
eq(M.parseAnswer('.5'), { n: 1, d: 2 });
eq(M.parseAnswer('3/4'), { n: 3, d: 4 });
eq(M.parseAnswer('1 3/4'), { n: 7, d: 4 });
eq(M.parseAnswer('abc'), null);
eq(M.parseAnswer('3/0'), null);

// Exact arithmetic
eq(M.add(M.frac(1, 10), M.frac(2, 10)), { n: 3, d: 10 });
eq(M.equal(M.parseAnswer('0.30'), M.frac(3, 10)), true);
eq(M.sub(M.frac(3, 4), M.frac(1, 3)), { n: 5, d: 12 });
eq(M.mul(M.frac(2, 3), M.frac(3, 4)), { n: 1, d: 2 });
eq(M.div(M.frac(1, 3), M.frac(4, 1)), { n: 1, d: 12 });
eq(M.div(M.frac(4, 1), M.frac(1, 5)), { n: 20, d: 1 });
eq(M.roundPlaces('3.145', 2), '3.15');
eq(M.roundPlaces('2.995', 2), '3');
eq(M.fracToDecimal(M.frac(3, 8)), '0.375');
eq(M.fracToDecimal(M.frac(1, 3)), null);

// Expressions
eq(M.evalExpr('2 × (8 + 7)'), { n: 30, d: 1 });
eq(M.evalExpr('8 + 7 × 2'), { n: 22, d: 1 });
eq(M.evalExpr('{ [ ( 3 + 4 ) × 2 ] − 5 } × 2'), { n: 18, d: 1 });
eq(M.evalExpr('24 ÷ 4 × 3'), { n: 18, d: 1 });
eq(M.evalExpr('7 − 2 − 1'), { n: 4, d: 1 });
eq(M.evalExpr('2 × ( 8 + 7 ]'), null);
eq(M.evalExpr('5 ÷ 0'), null);

// Order of operations: stepping through by the rules always matches exact evaluation,
// and every step gives a whole number above zero.
const r = makeRng();
for (let level = 1; level <= 5; level++) {
  for (let i = 0; i < 300; i++) {
    const expr = O.makeExpr(r, level);
    let toks = expr.split(' ');
    while (toks.length > 1) {
      const step = O.reduce(toks, O.nextOp(toks));
      assert.ok(Number.isInteger(step.value) && step.value > 0, `${expr}: step gave ${step.value}`);
      toks = step.toks;
    }
    eq(Number(toks[0]), M.evalExpr(expr).n, expr);
  }
}
for (let i = 0; i < 300; i++) {
  const p = O.parenPuzzle(r);
  assert.equal(p.opts.length, 3, 'three placements offered');
  eq(p.opts.filter((o) => M.evalExpr(o).n === p.tv), [p.target], `only one placement makes ${p.tv}`);
}

// Every Grade 5 topic loads with a lesson, 5 practice levels and 3 missions
for (const [id, w] of Object.entries(G5_WORLDS)) {
  const game = (await import(`../js/g5games/topics/${w.file}.js`)).default;
  assert.ok(game.learn.steps.length >= 3, `${id}: lesson parts`);
  eq(game.practice.levels.length, 5, `${id}: practice levels`);
  eq(game.apply.missions.length, 3, `${id}: missions`);
  checks += 1;
}

console.log(`Grade 5 math checks passed (${checks}).`);
