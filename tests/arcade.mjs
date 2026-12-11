/**
 * Math Arcade content checks (Grades 3 and 5), run with: node tests/arcade.mjs
 *
 * For every topic: generates many practice challenges at each difficulty, every lesson and every mission,
 * and checks that
 *  - the answer is among the options exactly once, options are distinct, and nothing reads NaN / undefined
 *  - number-line challenges land on a tick, collect challenges can be reached exactly
 *  - every picture draws without throwing (on a fake canvas)
 */
import { makeRng } from '../js/utils/random.js';

let checks = 0;
const fails = [];
const ok = (cond, msg) => {
  checks += 1;
  if (!cond && fails.length < 40) fails.push(msg);
};

/* A fake 2D canvas context: every method is a no-op, measureText estimates width. */
function fakeCtx() {
  const target = {
    measureText: (t) => ({ width: String(t).length * 12 }),
    createLinearGradient: () => ({ addColorStop() {} }),
    getTransform: () => ({}),
  };
  return new Proxy(target, {
    get: (t, k) => (k in t ? t[k] : typeof k === 'string' && /^[a-z]/.test(k) ? () => {} : undefined),
    set: (t, k, v) => {
      t[k] = v;
      return true;
    },
  });
}
const ctx = fakeCtx();
const box = { x: 0, y: 0, w: 900, h: 140 };
const draw = (pic, where) => {
  if (!pic) return;
  try {
    pic(ctx, box, 0.3);
    pic(ctx, { x: 0, y: 0, w: 120, h: 80 }, 5);
  } catch (e) {
    ok(false, `${where}: picture threw ${e.message}`);
  }
};

const same = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-6 : String(a) === String(b));
const bad = (v) => /NaN|undefined|null|Infinity|\[object/.test(String(v));

function checkChallenge(ch, where) {
  ok(ch && typeof ch.text === 'string' && ch.text.length > 3, `${where}: missing text`);
  ok(!bad(ch.text), `${where}: bad text "${ch.text}"`);
  ok(!bad(ch.hint) && !bad(ch.explain), `${where}: bad hint/explain "${ch.hint}" / "${ch.explain}"`);
  draw(ch.pic, where);
  if (ch.collect) {
    const { items, target } = ch.collect;
    ok(items.length >= 2 && items.every((i) => i.value > 0 && i.label), `${where}: collect items`);
    const step = Math.min(...items.map((i) => i.value));
    ok(Math.abs(target / step - Math.round(target / step)) < 1e-9, `${where}: collect target ${target} not reachable`);
    ok(same(ch.answer, target), `${where}: collect answer`);
    ok(!bad(ch.collect.fmt(target)), `${where}: collect fmt`);
    return;
  }
  ok(Array.isArray(ch.options) && ch.options.length >= 2, `${where}: needs 2+ options`);
  if (!Array.isArray(ch.options)) return;
  const right = ch.options.filter((v) => (ch.check ? ch.check(v) : same(v, ch.answer)));
  ok(right.length === 1, `${where}: answer ${JSON.stringify(ch.answer)} appears ${right.length} times in ${JSON.stringify(ch.options)} (${ch.text})`);
  const keys = ch.options.map((v) => (typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v)));
  ok(new Set(keys).size === keys.length, `${where}: repeated options ${JSON.stringify(ch.options)}`);
  ok(ch.options.every((v) => !bad(v) && !bad(ch.show ? ch.show(v) : v)), `${where}: bad option ${JSON.stringify(ch.options)}`);
  ok(ch.options.every((v) => typeof v !== 'number' || v >= 0), `${where}: negative option ${JSON.stringify(ch.options)} (${ch.text})`);
  if (ch.line) {
    const { min, max, step } = ch.line;
    const k = (ch.answer - min) / step;
    ok(Math.abs(k - Math.round(k)) < 1e-4 && ch.answer >= min - 1e-9 && ch.answer <= max + 1e-9, `${where}: number-line answer ${ch.answer} is not on a tick`);
  }
  if (ch.grid) {
    const [x, y] = String(ch.answer).split(',').map(Number);
    ok(x >= 0 && y >= 0 && x <= ch.grid.max && y <= ch.grid.max, `${where}: grid answer off the grid`);
  }
  if (ch.drawOpt) for (const v of ch.options) draw((c, b) => ch.drawOpt(c, v, b.x + 40, b.y + 40, 40), `${where} option`);
}

const GAMES = ['hop', 'blaster', 'racer', 'catcher', 'fishing', 'slingshot', 'lander', 'drone'];

async function checkGrade(id, topics) {
  for (const [topicId, T] of Object.entries(topics)) {
    const mod = (await import(`../js/arcade/content/g${id}/${T.file}.js`)).default;
    const where = `G${id} ${topicId}`;
    draw(T.icon, `${where} icon`);
    ok(GAMES.includes(mod.practice.game), `${where}: unknown game ${mod.practice.game}`);
    ok(mod.apply.length === 3, `${where}: needs 3 missions`);
    for (let seed = 1; seed <= 60; seed++) {
      const r = makeRng(seed * 7919 + id.charCodeAt(0));
      for (let diff = 1; diff <= 3; diff++) for (let i = 0; i < 3; i++) checkChallenge(mod.practice.make(r, diff, i), `${where} practice d${diff}`);
      if (seed <= 15) {
        const steps = mod.learn(r);
        ok(steps.length >= 4, `${where}: lesson too short`);
        steps.forEach((st, k) => {
          if (st.try) checkChallenge(st.try, `${where} learn ${k}`);
          else {
            ok(!bad(st.text) && st.text, `${where} learn ${k}: text`);
            if (st.explore) {
              const e = st.explore;
              for (let v = e.min; v <= e.max; v += e.step) {
                draw(st.pic(v), `${where} learn ${k} v=${v}`);
                if (st.caption) ok(!bad(st.caption(v)), `${where} learn ${k}: caption ${st.caption(v)}`);
              }
            } else draw(st.pic, `${where} learn ${k}`);
          }
        });
        mod.apply.forEach((m, k) => {
          const stations = m.stations(r);
          ok(stations.length >= 2, `${where} mission ${k}: needs stations`);
          stations.forEach((ch, j) => checkChallenge(ch, `${where} mission ${k + 1} gate ${j + 1}`));
        });
      }
    }
  }
}

const { G3_TOPICS } = await import('../js/arcade/content/g3/topics.js');
await checkGrade('3', G3_TOPICS);
try {
  const { G5_TOPICS } = await import('../js/arcade/content/g5/topics.js');
  await checkGrade('5', G5_TOPICS);
} catch (e) {
  if (!/Cannot find module/.test(e.message)) throw e;
}

if (fails.length) {
  console.log(fails.join('\n'));
  console.log(`\nArcade: ${fails.length} problem(s) found in ${checks} checks.`);
  process.exit(1);
}
console.log(`Arcade: ${checks} checks passed. ✨`);
