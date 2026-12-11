/**
 * Checks the Grade 2 game worlds: the registry covers all 12 Grade 2 topics, level progress and unlocking work,
 * and Block Builder's place-value math (bundling, number names, expanded form, hints, generated orders) is right.
 * Run: node tests/g2world.mjs
 */
import assert from 'node:assert/strict';

const mem = {};
globalThis.window = globalThis;
globalThis.localStorage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => (mem[k] = String(v)), removeItem: (k) => delete mem[k] };
globalThis.sessionStorage = globalThis.localStorage;
globalThis.location = { pathname: '/', search: '', href: '' };

const { makeRng } = await import('../js/utils/random.js');
const M = await import('../js/g2world/games/blockBuilder/model.js');
const { G2_GAMES } = await import('../js/g2world/registry.js');
const grade2 = await import('../js/data/topics/grade-2.js');
const P = await import('../js/g2world/progress.js');
const NUM = await import('../js/g2world/num.js');
const TI = await import('../js/g2world/games/treasureIsland/model.js');
const RL = await import('../js/g2world/games/rocketLaunch/model.js');
const JR = await import('../js/g2world/games/jungleRescue/model.js');
const MD = await import('../js/g2world/games/mysteryDetective/model.js');
const RF = await import('../js/g2world/games/robotFactory/model.js');
const S = await import('../js/utils/storage.js');

let checks = 0;
const ok = (v, msg) => {
  checks += 1;
  assert.ok(v, msg);
};
const eq = (a, b, msg) => {
  checks += 1;
  assert.deepEqual(a, b, msg);
};

/* Registry */
const topicIds = (grade2.default || grade2.TOPICS || Object.values(grade2).find(Array.isArray)).map((t) => t.id);
eq(G2_GAMES.length, 12, '12 games');
eq(new Set(G2_GAMES.map((g) => g.topic)).size, 12, 'one game per topic');
G2_GAMES.forEach((g) => ok(topicIds.includes(g.topic), `${g.title} points at a real Grade 2 topic (${g.topic})`));
eq(G2_GAMES.map((g) => g.title), ['Treasure Island', 'Block Builder', 'Rocket Launch', 'Jungle Rescue', 'Mystery Detective', 'Robot Sorting Factory', 'Monster Groups', 'Geometry World', 'Pizza Planet', "Builder's Workshop", 'Busy Town', 'Data Detective'], 'game names in order');

/* Place-value model */
for (let n = 0; n <= 999; n++) {
  const c = M.standard(n);
  eq(M.valueOf(c), n, `standard(${n})`);
  ok(M.isStandard(c), `standard form of ${n} has every pile under 10`);
  eq(M.expanded(n).split(' + ').reduce((s, v) => s + Number(v), 0), n, `expanded(${n})`);
  ok(M.buildHint(c, n, { standard: true }) === null, `no hint for a right build of ${n}`);
}
eq(M.words(407), 'four hundred seven');
eq(M.words(560), 'five hundred sixty');
eq(M.words(813), 'eight hundred thirteen');
eq(M.words(999), 'nine hundred ninety-nine');
eq(M.words(1000), 'one thousand');
eq(M.expanded(407), '400 + 7');
eq(M.bundle({ h: 0, t: 2, o: 13 }, 'o'), { h: 0, t: 3, o: 3 });
eq(M.bundle({ h: 1, t: 10, o: 0 }, 't'), { h: 2, t: 0, o: 0 });
eq(M.bundle({ h: 0, t: 2, o: 9 }, 'o'), null);
eq(M.breakApart({ h: 2, t: 0, o: 0 }, 'h'), { h: 1, t: 10, o: 0 });
eq(M.breakApart({ h: 0, t: 1, o: 0 }, 't'), { h: 0, t: 0, o: 10 });
ok(M.buildHint({ h: 0, t: 12, o: 3 }, 123, { standard: true }).includes('bundle'), 'unbundled build gets the bundle hint');
eq(M.buildHint({ h: 1, t: 2, o: 3 }, 223, {}), 'Your blocks make 123. To make 223, add 1 hundred.');
eq(M.buildHint({ h: 2, t: 3, o: 3 }, 223, {}), 'Your blocks make 233. To make 223, take away 1 ten.');
eq(M.buildHint({ h: 0, t: 1, o: 0 }, 23, {}), 'Your blocks make 10. To make 23, add 1 ten and add 3 ones.');
ok(M.buildHint({ h: 0, t: 12, o: 3 }, 223, {}).includes('more hundred'), 'messy build: missing a hundred');
ok(M.buildHint({ h: 1, t: 5, o: 0 }, 150, { noHundreds: true }).includes('no hundreds'), 'no-hundreds rule');
ok(M.buildHint({ h: 0, t: 15, o: 0 }, 150, { noHundreds: true }) === null, '15 tens is 150 with no hundreds');
ok(M.buildHint({ h: 1, t: 4, o: 10 }, 150, { blocks: 6 }).includes('exactly 6'), 'block-count rule');
ok(M.buildHint({ h: 1, t: 5, o: 0 }, 150, { blocks: 6 }) === null, '1 hundred and 5 tens is 6 blocks');

for (let seed = 1; seed <= 400; seed++) {
  const r = makeRng(seed);
  const f = M.factoryOrders(r);
  eq(f.length, 6, 'six factory orders');
  eq(new Set(f.map((o) => o.n)).size, 6, `factory orders are all different (seed ${seed})`);
  f.slice(0, 2).forEach((o) => ok(o.n >= 21 && o.n <= 99 && o.n % 10, `two-digit order ${o.n}`));
  f.slice(2, 5).forEach((o) => ok(o.n >= 100 && o.n <= 999, `three-digit order ${o.n}`));
  ok(M.T(f[3].n) === 0 || M.O(f[3].n) === 0, `order 4 has a zero (${f[3].n})`);
  const tidy = f[5];
  eq(M.valueOf(tidy.start), tidy.n, 'tidy start is worth the number');
  ok(tidy.start.o >= 10 && tidy.start.t >= 0, 'tidy start needs bundling');

  M.machineRounds(r).forEach((q) => {
    ok(q.n >= 100 && q.n <= 999, `machine number ${q.n}`);
    if (q.blocks) eq(M.valueOf(q.blocks), q.n, `machine blocks are worth ${q.n}`);
    if (q.by) {
      const t = q.n + q.by;
      ok(t >= 100 && t <= 999, `${q.n} ${q.by > 0 ? '+' : ''}${q.by} stays in range`);
      eq(Math.floor(t / 100) !== Math.floor(q.n / 100) || Math.floor(t / 10) % 10 !== Math.floor(q.n / 10) % 10, true, 'one digit changes');
      if (Math.abs(q.by) === 10) eq(M.H(t), M.H(q.n), `adding 10 to ${q.n} does not carry`);
    }
  });

  M.megaOrders(r).forEach((o) => {
    ok(o.n >= 100 && o.n <= 999, `${o.name} number ${o.n}`);
    if (o.id === 'library') eq(o.text, M.describe(M.standard(o.n)));
    if (o.id === 'library') ok(!/\b1 (hundreds|tens|ones)\b/.test(o.text), `singular names: ${o.text}`);
    if (o.id === 'tower') eq(M.words(o.n), o.text);
    if (o.id === 'bridge') eq(o.text, M.expanded(o.n));
    if (o.id === 'park') {
      ok(o.n / 10 <= 29 && o.n % 10 === 0, 'park fits on the tens pad');
      ok(M.buildHint({ h: 0, t: o.n / 10, o: 0 }, o.n, o.rules) === null, 'park can be built with tens');
    }
    if (o.id === 'school') {
      const best = M.standard(o.n);
      eq(M.blockCount(best), o.rules.blocks, 'school block count is the standard build');
      ok(M.buildHint(best, o.n, o.rules) === null, 'school standard build passes');
      if (best.h) ok(M.buildHint({ ...best, h: best.h - 1, t: best.t + 10 }, o.n, o.rules) !== null, 'school: breaking a hundred uses too many blocks');
    }
  });
}


/* Shared number helpers */
for (let n = 0; n <= 1000; n++) {
  if (n < 1000) eq(NUM.words(n), M.words(n), `num.words(${n}) matches`);
  const e = NUM.expanded(n);
  if (n < 1000) eq(e.split(' + ').reduce((s, v) => s + Number(v), 0), n, `num.expanded(${n})`);
}
eq(NUM.fmt(1000), '1,000');
eq(NUM.placeWords(207), '2 hundreds, 0 tens and 7 ones');
eq(NUM.placeWords(111), '1 hundred, 1 ten and 1 one');

/* Treasure Island */
const parseShown = (n, form) => {
  const t = TI.show(n, form);
  if (form === 'words') return t === NUM.words(n);
  return t.replace(',', '').split(' + ').reduce((s, v) => s + Number(v), 0) === n;
};
for (let seed = 1; seed <= 400; seed++) {
  const r = makeRng(seed);
  const hs = TI.hiddenSet(r);
  eq(hs.coins.length, 6, 'six coins');
  eq(new Set([...hs.coins, hs.demo]).size, 7, 'all coins different');
  hs.clues.forEach((c) => {
    ok(hs.coins.includes(c.n) && hs.coins.includes(c.trap), `clue ${c.n} and its trap are hidden`);
    ok(c.n >= 100 && c.n <= 999 && c.trap >= 100 && c.trap <= 999, 'three-digit coins');
  });
  ok(Math.floor(hs.clues[0].n / 10) % 10 === 0, 'the words clue has a zero in the tens');

  TI.sortRounds(r).forEach((rd, i) => {
    eq(rd.nums.length, [2, 3, 3, 4, 5][i], `round ${i + 1} chest count`);
    eq(new Set(rd.nums).size, rd.nums.length, 'chests all different');
    ok(TI.orderHint(rd.nums) !== null, 'chests start out of order');
    eq(TI.orderHint([...rd.nums].sort((a, b) => a - b)), null, 'sorted chests pass');
  });

  TI.bridgeRounds(r).forEach((b, i) => {
    ok(b.seq.every((v, k) => k === 0 || v - b.seq[k - 1] === b.step), `bridge ${i + 1} counts by ${b.step}`);
    ok(b.seq.every((v) => v >= 0 && v <= 1000), `bridge ${i + 1} stays within 1,000 (${b.seq})`);
    ok(b.gaps.length >= 1 && b.gaps.every((g) => g > 0 && g < b.seq.length), 'gaps are inside the bridge');
    b.gaps.forEach((g) => ok(b.choices.includes(b.seq[g]), 'the right plank floats in the river'));
    eq(new Set(b.choices).size, b.choices.length, 'river planks all different');
    ok(b.choices.filter((c) => b.seq.includes(c)).length === b.gaps.length, 'only the missing planks fit');
    if (i === 0 || i === 4) {
      const g = b.gaps[0];
      ok(Math.floor(b.seq[g] / 100) !== Math.floor(b.seq[g - 1] / 100), `bridge ${i + 1}'s gap crosses a hundred (${b.seq})`);
    }
  });
  eq(TI.bridgeRounds(r).map((b) => b.step).slice(0, 5), [1, 10, 5, 100, 10], 'bridge steps in order');

  TI.gateRounds(r).forEach((g, i) => {
    eq(g.answer, TI.symbolFor(g.left.n, g.right.n), 'gate answer matches the numbers');
    ok(parseShown(g.left.n, g.left.form) && parseShown(g.right.n, g.right.form), `gate ${i + 1} shows its numbers right`);
    if (i === 3) eq(g.answer, '=', 'gate 4 is equal');
    else ok(g.answer !== '=', `gate ${i + 1} is not equal`);
  });

  const mp = TI.mapPieces(r);
  eq(new Set(mp.map((p) => p.n)).size, 4, 'four different map pieces');
  ok(TI.orderHint(mp.map((p) => p.n)) !== null, 'map pieces start out of order');
  mp.forEach((p) => ok(parseShown(p.n, p.form), 'map piece shows its number'));

  const bh = TI.bridgeHome(r);
  ok(bh.step < 0 && bh.gaps.length === 2 && bh.seq.every((v) => v >= 100 && v <= 999), `bridge home counts back (${bh.seq})`);

  const hunt = TI.coinHunt(r);
  eq(hunt.coins.length, 6);
  eq(hunt.coins.filter((v) => v > hunt.lo && v < hunt.hi).sort((a, b) => a - b), hunt.want, 'exactly the wanted coins are in range');
  eq(hunt.want.length, 3);

  const mg = TI.missionGate(r);
  ok(mg.left.n !== mg.right.n && mg.answer === TI.symbolFor(mg.left.n, mg.right.n), 'mission gate is not equal');

  const lr = TI.lockRiddle(r);
  const fits = [];
  for (let x = 0; x <= 999; x++) if (lr.clues.every((c) => c.test(x))) fits.push(x);
  eq(fits, [lr.n], `riddle has one answer (${lr.clues.map((c) => c.text).join(' / ')})`);
}
ok(TI.orderHint([409, 94]).includes('no hundreds'), 'two-digit hint');
ok(TI.orderHint([472, 427]).includes('tens'), 'tens hint');
ok(TI.orderHint([475, 472]).includes('ones'), 'ones hint');
eq(TI.show(375, 'scrambled'), '5 + 70 + 300');


/* Rocket Launch */
const kindOf = (a, b) => { const g = RL.regroups(a, b); return g.ones && g.tens ? 'both' : g.ones ? 'ones' : g.tens ? 'tens' : 'none'; };
eq(RL.regroups(247, 135), { ones: true, tens: false });
eq(RL.regroups(362, 175), { ones: false, tens: true });
eq(RL.regroups(458, 267), { ones: true, tens: true });
eq(RL.regroups(395, 5), { ones: true, tens: true }, 'a carried ten can make a new hundred');
eq(RL.columnHint(458, 267, 715).includes('tens'), true, 'hint points at the tens');
eq(RL.columnHint(458, 267, 726).includes('ones'), true, 'hint points at the ones');
for (let seed = 1; seed <= 400; seed++) {
  const r = makeRng(seed);
  const fr = RL.fuelRounds(r);
  eq(fr.map(([a, b]) => kindOf(a, b)), ['none', 'ones', 'tens', 'both', 'both'], 'fuel rounds get harder');
  fr.forEach(([a, b]) => ok(a >= 100 && b >= 100 && a + b <= 999, `fuel ${a} + ${b} fits the tanks`));

  RL.hopRounds(r).forEach((q, i) => {
    ok(q.start + q.add <= 999 && q.start >= 100, `hop ${i + 1}: ${q.start} + ${q.add}`);
    eq(RL.hopsFor(q.add).reduce((s, c, k) => s + c * [100, 10, 1][k], 0), q.add, 'the jumps add up');
    if (i === 3) ok((q.start % 10) + (q.add % 10) >= 10, 'round 4 crosses a ten');
    if (i === 4) ok(q.add === 10 || q.add === 100, 'round 5 is 10 or 100 more');
  });

  RL.cargoRounds(r).forEach((q, i) => {
    eq(new Set(q.crates).size, q.crates.length, `cargo ${i + 1}: crates all different`);
    if (q.all) eq(q.crates.reduce((s, v) => s + v, 0), q.target, 'all crates make the total');
    else eq(RL.waysToMake(q.crates, q.pick, q.target), 1, `cargo ${i + 1}: exactly one way to make ${q.target}`);
    if (i === 0) eq(q.target, 100);
    if (i === 5) eq(q.target, 1000);
    if (i === 4) ok(q.crates.length === 4 && q.crates.every((v) => v >= 10 && v <= 99), 'four two-digit crates');
  });

  const cr = RL.columnRounds(r);
  eq(cr.slice(0, 4).map(([a, b]) => kindOf(a, b)), ['none', 'ones', 'tens', 'both'], 'asteroids get harder');
  ok(Math.floor(cr[4][0] / 10) % 10 === 0, 'asteroid 5 has a zero in the tens');
  eq(cr[5][0] + cr[5][1], 1000, 'the last asteroid makes 1,000');
  cr.forEach(([a, b]) => eq(RL.columnHint(a, b, a + b).length > 0, true));

  const rc = RL.routeChoice(r);
  eq(rc.routes.filter((rt) => rt.total === rc.fuel).length, 1, 'exactly one route uses all the fuel');
  rc.routes.forEach((rt) => eq(rt.legs[0] + rt.legs[1], rt.total));
  const fp = RL.fuelPod(r);
  eq(fp.have + fp.pod, fp.need);
  eq(fp.pods.filter((p) => fp.have + p === fp.need).length, 1, 'one fuel pod fits');
  const sd = RL.supplyDrops(r);
  ok(sd.drops.length === 4 && sd.drops.every((d) => d >= 10 && d <= 99), 'four two-digit supply drops');
  const ft = RL.finalTrip(r);
  ok(ft.total <= 999 && ft.legs.reduce((s, v) => s + v, 0) === ft.total, 'the final trip adds up');
  const tl = RL.twoLegs(r);
  ok(tl.total <= 999 && kindOf(...tl.legs) !== 'none', 'the first trip needs a new ten or hundred');
}


/* Jungle Rescue */
eq(JR.kindOf(52, 27), 'ones');
eq(JR.kindOf(425, 163), 'tens');
eq(JR.kindOf(603, 278), 'both', 'across a zero');
eq(JR.countUpPlan(368, 500), [2, 30, 100]);
eq(JR.countUpPlan(47, 60), [3, 10]);
ok(JR.ledgerSteps(603, 278).join(' ').includes('no tens'), 'across-zero explanation');
// The written method in ledgerSteps always ends with the right answer
for (let a = 100; a <= 999; a += 7) for (let b = 11; b < a; b += 53) {
  const steps = JR.ledgerSteps(a, b);
  const digits = ['Ones', 'Tens', 'Hundreds'].map((w) => Number(steps.find((t) => t.startsWith(w)).match(/= (-?\d+)\*\*/)[1]));
  eq(digits[2] * 100 + digits[1] * 10 + digits[0], a - b, `ledgerSteps(${a}, ${b})`);
  ok(digits.every((d) => d >= 0 && d <= 9), `ledger digits are single digits (${a} - ${b})`);
}
for (let seed = 1; seed <= 400; seed++) {
  const r = makeRng(seed);
  eq(JR.bananaRounds(r).map(([a, b]) => JR.kindOf(a, b)), ['none', 'ones', 'ones', 'tens', 'both'], 'banana rounds get harder');
  JR.bananaRounds(r).forEach(([a, b], i) => ok(a > b && a - b >= 10 && (i < 2 ? a < 100 : a >= 100), `bananas ${a} - ${b}`));
  JR.crossingRounds(r).forEach((q) => {
    ok(q.to > q.from && q.to <= 999, `crossing ${q.from} to ${q.to}`);
    const plan = JR.countUpPlan(q.from, q.to);
    eq(plan.reduce((s, v) => s + v, 0), q.to - q.from, 'the count-up jumps add to the difference');
    ok(plan.every((v) => v > 0), 'no empty jumps');
  });
  const lr = JR.ledgerRounds(r);
  eq(lr.slice(0, 4).map(([a, b]) => JR.kindOf(a, b)), ['none', 'ones', 'tens', 'both'], 'ledger rounds get harder');
  ok(Math.floor(lr[4][0] / 10) % 10 === 0 && JR.kindOf(...lr[4]) === 'both', 'ledger 5 is across a zero');
  ok(lr[5][1] === 10 || lr[5][1] === 100, 'ledger 6 is 10 or 100 less');
  lr.forEach(([a, b]) => ok(a > b && a <= 999, `ledger ${a} - ${b}`));
  JR.balanceRounds(r).forEach((q) => ok(q.missing > 0 && q.part > 0 && q.part + q.missing === q.total, `balance ${q.total} = ${q.part} + ${q.missing}`));
  const sl = JR.suppliesLeft(r); eq(sl.have - sl.used, sl.left);
  const vc = JR.vineCompare(r); ok(vc.long > vc.short && vc.diff === vc.long - vc.short, 'vines');
  const ts = JR.twoStep(r); ok(ts.end === ts.start - ts.a - ts.b && ts.end >= 50, 'two steps');
  const dc = JR.doorCode(r); eq(dc.code, dc.start - 120, 'door code is 120 less'); ok(dc.code >= 100, 'door code stays three-digit');
  const pr = JR.poolRope(r); eq(pr.ropes.filter((v) => v === pr.far - pr.near).length, 1, 'one rope fits');
}

/* Mystery Detective */
for (let seed = 1; seed <= 400; seed++) {
  const r = makeRng(seed);
  const levels = [MD.cookieCases(r), MD.schoolCases(r), MD.toyCases(r), MD.partyCases(r), MD.finalCases(r)];
  eq(levels.map((l) => l.length), [4, 4, 5, 4, 5], 'cases per level');
  levels.forEach((cases, li) => cases.forEach((c) => {
    const ids = [...c.facts, ...c.distractors].map((f) => f.id);
    eq(c.spots.filter(Boolean).sort(), [...ids].sort(), `every clue is hidden in the room once (${c.kind})`);
    ok(c.distractors.every((d) => !c.facts.some((f) => f.value === d.value) && !c.steps.some((s) => s.answer === d.value)), 'a distractor never repeats a story number');
    c.steps.forEach((s, si) => {
      eq(MD.solveStep(c, s), s.answer, `${c.kind} step ${si + 1} answer`);
      ok(s.answer >= 10 && s.answer <= 99, `answer within 100 (${s.answer})`);
      const vals = [s.whole, ...s.parts].map((id) => (id === 'q' ? s.answer : MD.cardValue(c, id)));
      eq(vals[0], vals[1] + vals[2], `${c.kind}: the whole is the sum of the parts`);
      eq(MD.opFor(s), s.op, 'unknown whole adds, unknown part subtracts');
      eq([s.whole, ...s.parts].filter((id) => id === 'q').length, 1, 'one question card per step');
      [s.whole, ...s.parts].filter((id) => id !== 'q').forEach((id) => ok(s.cards.includes(id), `card ${id} is on the board`));
      eq(MD.modelHint(c, s, { whole: s.whole, parts: s.parts }), null, 'a right model has no hint');
      eq(MD.modelHint(c, s, { whole: s.whole, parts: [...s.parts].reverse() }), null, 'parts in either order');
      ok(MD.modelHint(c, s, { whole: s.parts[0], parts: [s.whole, s.parts[1]] }), 'a wrong whole gets a hint');
      if (c.distractors.length) ok(MD.modelHint(c, s, { whole: s.whole, parts: [s.parts[0], c.distractors[0].id] }).includes('Not needed'), 'distractor hint');
      eq(MD.opHint(s, s.op), null);
      ok(MD.opHint(s, s.op === '+' ? '-' : '+'), 'wrong operation hint');
      ok(MD.answerHint(c, s, s.answer + 10).length > 0, 'wrong answer hint');
      eq(s.sorted, si === c.steps.length - 1, 'sorting is checked on the last step');
    });
    if (li === 3) eq(c.steps.length, 2, 'party cases are two-step');
    if (c.steps.length === 2) ok(c.steps[1].cards.includes('s1') && [c.steps[1].whole, ...c.steps[1].parts].includes('s1'), 'step 2 uses the step 1 answer');
  }));
  eq(levels[0].map((c) => c.distractors.length), [0, 0, 0, 0], 'Missing Cookies has no extra clues');
  ok(levels[1].every((c) => c.distractors.length === 1), 'School Mystery has one extra clue');
  ok(levels[2].some((c) => c.distractors.length === 2), 'Toy Store has two extra clues');
  eq(levels[4].map((c) => c.place), ['kitchen', 'classroom', 'toystore', 'party', 'hall'], 'the final trail');
  ok(new Set(levels[2].map((c) => c.kind)).size >= 4, 'toy store mixes kinds');
}
eq(MD.parts(makeRng(5), { easy: true }).reduce((s, v) => s + (v % 10), 0) < 10, true, 'easy parts do not regroup');

/* Robot Sorting Factory */
eq(RF.doublesFact(14), '7 + 7 = 14');
eq(RF.doublesFact(15), '7 + 7 + 1 = 15');
eq(RF.pairsOf(13), { pairs: 6, left: 1 });
eq(RF.bestOdd([4, 7, 2]), 47);
eq(RF.bestOdd([8, 0, 3]), 83);
eq(RF.bestOdd([2, 4, 6]), null, 'no odd digit, no odd number');
eq(RF.splitHint(7, 7, 1), null, 'odd split leaves one');
ok(RF.splitHint(6, 7, 0).includes('not equal'));
ok(RF.splitHint(3, 3, 6).includes('crate'));
eq(RF.codeHint([4, 7, 2], 74).includes('even'), true);
eq(RF.codeHint([4, 7, 2], 27).includes('bigger'), true);
eq(RF.codeHint([4, 7, 2], 47), null);
for (let n = 0; n <= 999; n++) {
  const w = RF.why({ kind: 'num', n });
  ok(w.includes(RF.isEven(n) ? 'even' : 'odd'), `why(${n}) names the right kind`);
}
for (let seed = 1; seed <= 400; seed++) {
  const r = makeRng(seed);
  const pr = RF.pairRounds(r);
  eq(pr.slice(0, 4).map(RF.isEven), [true, false, true, false], 'pairing rounds alternate');
  pr.forEach((n) => ok(n >= 4 && n <= 20, `pairing group ${n} up to 20`));
  const sr = RF.splitRounds(r);
  ok(RF.isEven(sr[0]) && !RF.isEven(sr[1]), 'split: an even then an odd');
  ok(sr.slice(2).some(RF.isEven) && sr.slice(2).some((n) => !RF.isEven(n)), `split: both kinds later (${sr})`);
  sr.forEach((n) => ok(n >= 8 && n <= 20, `split crate ${n}`));
  const ci = RF.conveyorItems(r);
  eq(ci.length, 10);
  eq(ci.filter((x) => RF.isEven(x.n)).length, 5, 'half the boxes are even');
  eq(ci[0].kind, 'dots', 'the belt starts with dots');
  ci.forEach((x) => ok(x.kind === 'dots' ? x.n <= 20 : x.n <= 99, 'conveyor ranges'));
  const oi = RF.overloadItems(r);
  eq(oi.length, 12);
  oi.forEach((x) => {
    if (x.kind === 'double') ok(x.a === x.b && x.n === 2 * x.a && RF.isEven(x.n), 'doubles are even');
    if (x.kind === 'near') ok(x.b === x.a + 1 && x.n === x.a + x.b && !RF.isEven(x.n), 'near doubles are odd');
    ok(x.n <= 999, 'overload range');
  });
  const os = RF.orderSpec(r);
  ok(Array.from({ length: 30 }, (_, n) => n).some(os.fits), 'an order can be filled');
  const T = RF.pressTarget(r); ok(RF.isEven(T) && T / 2 <= 15, 'press target is even and fits the stacks');
  const tr = RF.skipTrack(r);
  tr.seq.forEach((v, i) => i && eq(v - tr.seq[i - 1], 2, 'track counts by 2s'));
  eq(tr.tiles.length, 4); tr.want.forEach((w) => ok(tr.tiles.includes(w), 'the right tiles are there'));
  ok(tr.tiles.filter((t) => !tr.seq.includes(t)).length === 2, 'two tiles do not fit');
  const sp = RF.sprintItems(r); eq(sp.length, 6);
  ok(sp.some((x) => RF.isEven(x.n)) && sp.some((x) => !RF.isEven(x.n)), 'sprint has both kinds');
  const ct = RF.codeTiles(r);
  eq(ct.best, RF.bestOdd(ct.digits)); ok(ct.best % 2 === 1 && ct.biggest > ct.best && ct.biggest % 2 === 0, 'the code is not just the biggest number');
}

/* Progress: unlocking, stars, and the shared topic progress */
const game = { id: 'test-game', topic: 'place-value', levels: [
  { id: 'a', mode: 'learn', name: 'A' }, { id: 'b', mode: 'learn', name: 'B' },
  { id: 'c', mode: 'practice', name: 'C' }, { id: 'd', mode: 'practice', name: 'D' }, { id: 'e', mode: 'apply', name: 'E' },
] };
eq(P.levelStates(game).map((s) => s.state), ['current', 'locked', 'open', 'locked', 'open'], 'first level of each mode is open');
eq(P.nextLevel(game, 'practice').id, 'c');
let res = P.completeLevel(game, game.levels[0], 2, 2);
eq(res.stars, 3);
eq(res.unlocked && res.unlocked.id, 'b', 'finishing A unlocks B');
ok(!S.getTopicProgress('2', 'place-value').learned, 'not learned until every Learn level is done');
P.completeLevel(game, game.levels[1], 1, 2);
ok(S.getTopicProgress('2', 'place-value').learned, 'learned after both Learn levels');
eq(P.levelStates(game).map((s) => s.state), ['done', 'done', 'current', 'locked', 'open']);
res = P.completeLevel(game, game.levels[2], 4, 6);
eq(res.stars, 2);
eq(S.getTopicProgress('2', 'place-value').practice, { best: 4, total: 6 }, 'practice score saved to topic progress');
P.completeLevel(game, game.levels[2], 2, 6);
eq(P.gameSave('test-game').levels.c.stars, 2, 'a worse replay keeps the best stars');
eq(P.gameSave('test-game').levels.c.plays, 2);
P.completeLevel(game, game.levels[4], 5, 5);
eq(S.getTopicProgress('2', 'place-value').apply, { best: 5, total: 5 }, 'apply score saved');
eq(P.gameTotals(game), { done: 4, total: 5, stars: 3 + 1 + 2 + 3, maxStars: 15 });
ok(JSON.parse(mem['mathhub-progress:student']).g2 === undefined, 'the older g2 save is untouched');

console.log(`Grade 2 worlds: ${checks} checks passed.`);
