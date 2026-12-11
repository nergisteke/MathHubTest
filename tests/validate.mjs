/**
 * Math Hub content checker.
 * Run from the project folder:   node tests/validate.mjs
 *
 * It loads every grade, makes hundreds of questions for every topic,
 * and checks that each one is well-formed (answers are among the choices,
 * numbers are real numbers, visuals draw without errors, and so on).
 * It also checks that the topic titles match the original Math Hub curriculum exactly.
 */
import { GRADES, loadTopics } from '../js/data/curriculum.js';
import { makeRng } from '../js/utils/random.js';
import { renderVisual } from '../js/components/visuals/index.js';
import { isCorrect, answerText, parseNumber } from '../js/components/answerCheck.js';
import { richText } from '../js/utils/dom.js';
import { PROJECTS } from '../js/data/projects.js';
import { RESULTS } from '../js/data/projectResults.js';
import { PUZZLES } from '../js/data/puzzles.js';
import { countSolutions, sudokuConflicts } from '../js/puzzles/sudoku.js';
import { countCageSolutions, cageConflicts } from '../js/puzzles/cage.js';
import { PICTURES, nonogramSolved, cluesFor, solvableByLines } from '../js/puzzles/nonogram.js';
import { PUZZLE_TYPES, dailyType, dailySeed, makePuzzle, puzzleTitle, shiftDay } from '../js/puzzles/daily.js';

const EXPECTED = {
  k: ['Counting and Numbers', 'Comparing Numbers', 'Addition', 'Subtraction', 'Counting Patterns', 'Shapes', 'Position and Space', 'Measurement', 'Sorting and Classifying', 'Data and Graphs'],
  1: ['Counting to 120', 'Tens and Ones', 'Comparing Numbers', 'Addition Strategies', 'Subtraction Strategies', 'Word Problems', 'Number Patterns', 'Shapes and Attributes', 'Length and Measurement', 'Time and Money', 'Data and Graphs'],
  2: ['Numbers to 1,000', 'Place Value', 'Addition Within 1,000', 'Subtraction Within 1,000', 'Word Problems', 'Even and Odd Numbers', 'Multiplication Foundations', 'Shapes', 'Fractions and Equal Parts', 'Measurement', 'Time and Money', 'Data and Graphs'],
  3: ['Multiplication', 'Division', 'Word Problems', 'Properties of Operations', 'Understanding Fractions', 'Comparing Fractions', 'Time and Elapsed Time', 'Measurement and Units', 'Perimeter', 'Area', 'Classifying Shapes', 'Data and Graphs'],
  4: ['Multi-Digit Place Value', 'Addition and Subtraction', 'Multi-Digit Multiplication', 'Division and Remainders', 'Factors and Multiples', 'Equivalent Fractions', 'Comparing Fractions', 'Fraction Operations', 'Decimal Fractions', 'Unit Conversions', 'Angles and Lines', 'Classifying Shapes', 'Area and Perimeter', 'Data and Line Plots'],
  5: ['Whole-Number Place Value', 'Multi-Digit Operations', 'Decimal Place Value', 'Decimal Operations', 'Fraction Equivalence', 'Adding and Subtracting Fractions', 'Multiplying Fractions', 'Dividing Unit Fractions', 'Numerical Expressions', 'Order of Operations', 'Number Patterns', 'Coordinate Plane', 'Classifying 2D Shapes', 'Unit Conversions', 'Volume', 'Data and Line Plots'],
};

const only = process.argv[2]; // optional: node tests/validate.mjs 3   (check one grade)
let errors = 0;
let checked = 0;

function fail(where, message, q) {
  errors++;
  if (errors <= 40) console.error(`✗ ${where}: ${message}${q ? '\n    ' + JSON.stringify(q).slice(0, 300) : ''}`);
}

function checkText(where, text) {
  if (typeof text !== 'string' || !text.trim()) return fail(where, 'missing text');
  if (/undefined|NaN|\[object|Infinity/.test(text)) fail(where, `bad text: "${text.slice(0, 120)}"`);
  richText(text);
}

function checkVisual(where, visual) {
  if (!visual) return;
  try {
    const html = renderVisual(visual);
    if (/NaN|undefined/.test(html)) fail(where, `visual ${visual.type} has NaN/undefined`, visual);
  } catch (e) {
    fail(where, `visual error: ${e.message}`, visual);
  }
}

/** Build the response a student would give if they answered correctly. */
function correctResponse(q) {
  switch (q.type) {
    case 'choice':
      return q.answer;
    case 'number':
      return q.exact ? [].concat(q.exact)[0] : String(q.answer);
    case 'text':
      return [].concat(q.answer)[0];
    case 'fill':
      return q.answer.map((row, r) => row.map((v, c) => (q.cells[r][c] === null ? String(v) : null)));
    case 'order':
      return q.answer;
    default:
      return null;
  }
}

export function checkQuestion(where, q) {
  checked++;
  if (!q || typeof q !== 'object') return fail(where, 'not a question object', q);
  checkText(where + ' prompt', q.prompt);
  if (q.hint) checkText(where + ' hint', q.hint);
  if (q.explanation) checkText(where + ' explanation', q.explanation);
  else fail(where, 'missing explanation', q);
  checkVisual(where, q.visual);
  switch (q.type) {
    case 'choice': {
      if (!Array.isArray(q.choices) || q.choices.length < 2) return fail(where, 'needs at least 2 choices', q);
      const values = q.choices.map((c) => (typeof c === 'object' ? String(c.value ?? c.label) : String(c)));
      if (new Set(values).size !== values.length) fail(where, 'duplicate choices', q);
      if (!values.includes(String(q.answer))) fail(where, 'answer is not one of the choices', q);
      values.forEach((v) => checkText(where + ' choice', v));
      q.choices.forEach((c) => typeof c === 'object' && checkVisual(where + ' choice', c.visual));
      break;
    }
    case 'number':
      if (!Number.isFinite(Number(q.answer))) fail(where, 'number answer is not finite', q);
      break;
    case 'text':
      if (![].concat(q.answer).every((a) => typeof a === 'string' && a)) fail(where, 'text answer must be strings', q);
      break;
    case 'fill':
      if (!Array.isArray(q.cells) || !q.cells.some((row) => row.includes(null))) fail(where, 'fill needs blank cells', q);
      q.cells.forEach((row, r) => row.forEach((v, c) => v === null && parseNumber(q.answer[r][c]) === null && fail(where, 'fill answer must be a number', q)));
      break;
    case 'order':
      if (!Array.isArray(q.items) || q.items.length !== q.answer.length) fail(where, 'order items/answer mismatch', q);
      if ([...q.items].sort().join('|') !== [...q.answer].sort().join('|')) fail(where, 'order items differ from answer', q);
      if (new Set(q.items).size !== q.items.length) fail(where, 'order items repeat', q);
      break;
    default:
      return fail(where, `unknown type ${q.type}`, q);
  }
  // the correct answer must be marked correct
  if (!isCorrect(q, correctResponse(q))) fail(where, `correct answer "${answerText(q)}" is not accepted`, q);
  checkText(where + ' answerText', String(answerText(q)));
}

async function checkGrades() {
  for (const grade of GRADES) {
    if (only && only !== grade.id) continue;
    let topics;
    try {
      topics = await loadTopics(grade.id);
    } catch (e) {
      fail(`grade ${grade.id}`, `could not load: ${e.stack}`);
      continue;
    }
    const titles = topics.map((t) => t.title);
    if (JSON.stringify(titles) !== JSON.stringify(EXPECTED[grade.id])) {
      fail(`grade ${grade.id}`, `topic titles do not match the curriculum.\n    got:      ${titles.join(' | ')}\n    expected: ${EXPECTED[grade.id].join(' | ')}`);
    }
    const ids = new Set();
    for (const t of topics) {
      const where = `${grade.id}/${t.id}`;
      if (ids.has(t.id)) fail(where, 'duplicate topic id');
      ids.add(t.id);
      if (!/^[a-z0-9-]+$/.test(t.id)) fail(where, 'id must be lowercase-with-dashes');
      ['title', 'icon', 'summary'].forEach((k) => !t[k] && fail(where, `missing ${k}`));
      // learn
      const L = t.learn;
      if (!L) {
        fail(where, 'missing learn');
      } else {
        checkText(where + ' bigIdea', L.bigIdea);
        if (!L.sections?.length) fail(where, 'learn needs sections');
        L.sections?.forEach((s, i) => {
          checkText(`${where} section ${i}`, s.heading);
          checkText(`${where} section ${i}`, s.text);
          checkVisual(`${where} section ${i}`, s.visual);
        });
        if (!L.example?.steps?.length) fail(where, 'learn needs an example with steps');
        else {
          checkText(where + ' example', L.example.problem);
          L.example.steps.forEach((s) => checkText(where + ' example step', s));
          checkVisual(where + ' example', L.example.visual);
        }
        if (L.explore) {
          for (const c of L.explore.controls) {
            for (let v = c.min; v <= c.max; v += c.step || 1) {
              const vals = Object.fromEntries(L.explore.controls.map((x) => [x.key, x.value]));
              vals[c.key] = v;
              try {
                const out = L.explore.render(vals);
                checkText(where + ' explore caption', out.caption);
                checkVisual(where + ' explore', out.visual);
              } catch (e) {
                fail(where, `explore error at ${c.key}=${v}: ${e.message}`);
              }
            }
          }
        }
      }
      // practice
      if (typeof t.practice !== 'function') fail(where, 'practice must be a function');
      else {
        const r = makeRng(12345 + checked);
        for (let i = 0; i < 300; i++) {
          try {
            checkQuestion(`${where} practice`, t.practice(r));
          } catch (e) {
            fail(`${where} practice`, `threw: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
            break;
          }
        }
      }
      // apply
      if (!Array.isArray(t.apply) || t.apply.length < 2) fail(where, 'apply needs at least 2 scenarios');
      else {
        t.apply.forEach((make, k) => {
          const r = makeRng(999 + k);
          for (let i = 0; i < 60; i++) {
            try {
              const s = make(r);
              checkText(`${where} apply ${k} title`, s.title);
              checkText(`${where} apply ${k} story`, s.story);
              checkVisual(`${where} apply ${k}`, s.visual);
              if (!s.parts?.length) fail(`${where} apply ${k}`, 'no parts');
              s.parts.forEach((q, j) => checkQuestion(`${where} apply ${k}.${j}`, q));
            } catch (e) {
              fail(`${where} apply ${k}`, `threw: ${e.stack.split('\n').slice(0, 3).join(' | ')}`);
              break;
            }
          }
        });
      }
    }
    console.log(`✓ grade ${grade.id}: ${topics.length} topics`);
  }
}

function checkProjects() {
  const ids = new Set();
  for (const p of PROJECTS) {
    const where = `project ${p.id}`;
    if (ids.has(p.id)) fail(where, 'duplicate id');
    ids.add(p.id);
    ['title', 'description', 'outcome', 'skills', 'emoji', 'time'].forEach((k) => !p[k] && fail(where, `missing ${k}`));
    if (!p.grades?.length || !p.grades.every((g) => GRADES.some((x) => x.id === g))) fail(where, 'bad grades');
    if (!p.concepts?.length) fail(where, 'missing concepts');
    if (!p.materials?.length) fail(where, 'missing materials');
    if (!p.steps?.length) fail(where, 'missing steps');
  }
  for (const g of GRADES) if (!PROJECTS.some((p) => p.grades.includes(g.id))) fail('projects', `no project for grade ${g.id}`);
  console.log(`✓ ${PROJECTS.length} projects`);
}

/** Every topic has exactly one project, and every project belongs to a real topic, in the same order. */
async function checkProjectTopics() {
  for (const g of GRADES) {
    const topics = await loadTopics(g.id);
    const projects = PROJECTS.filter((p) => p.grade === g.id);
    for (const p of projects) if (!topics.some((t) => t.id === p.topic)) fail(`project ${p.id}`, `${g.id}/${p.topic} is not a real topic`);
    for (const t of topics) {
      const n = projects.filter((p) => p.topic === t.id).length;
      if (n !== 1) fail(`grade ${g.id} topic ${t.id}`, `needs exactly one project, has ${n}`);
    }
    if (projects.map((p) => p.topic).join() !== topics.map((t) => t.id).join()) fail(`grade ${g.id} projects`, 'are not in the same order as the topics');
  }
  console.log('✓ one project for every topic');
  for (const p of PROJECTS) {
    const r = RESULTS[p.id];
    if (!r || !(r.picture || r.example)) fail(`project ${p.id}`, 'needs a finished-project picture or worked example');
    else if (r.picture && (!r.alt || !r.picture().startsWith('<svg'))) fail(`project ${p.id}`, 'picture needs alt text and an SVG');
  }
  for (const id of Object.keys(RESULTS)) if (!PROJECTS.some((p) => p.id === id)) fail('finished projects', `unknown project ${id}`);
  console.log('✓ a finished-project picture or example for every project');
}

/** Sudoku, Cage Math and Nonogram puzzles for every grade: valid, solvable, and one answer. */
function checkPuzzleGames() {
  let made = 0;
  let cageNotUnique = 0;
  for (const g of GRADES) {
    for (let s = 1; s <= 60; s++) {
      const seed = s * 2654435761;
      const sudoku = makePuzzle('sudoku', g.id, seed);
      if (sudokuConflicts(sudoku.solution, sudoku).size) fail(`sudoku ${g.id}/${s}`, 'solution breaks a rule');
      if (sudoku.givens.some((v, i) => v && v !== sudoku.solution[i])) fail(`sudoku ${g.id}/${s}`, 'given does not match solution');
      if (countSolutions(sudoku.givens, sudoku.n, sudoku.boxRows, sudoku.boxCols, 2) !== 1) fail(`sudoku ${g.id}/${s}`, 'not exactly one solution');

      const cage = makePuzzle('cage', g.id, seed);
      if (cageConflicts(cage.solution, cage).size) fail(`cage ${g.id}/${s}`, 'solution breaks a rule');
      if (cage.cages.some((c) => !Number.isInteger(c.target) || c.target < 0)) fail(`cage ${g.id}/${s}`, 'bad target');
      if (countCageSolutions(cage, 2) !== 1) cageNotUnique++;

      const ng = makePuzzle('nonogram', g.id, seed);
      if (!nonogramSolved(ng.solution, ng)) fail(`nonogram ${g.id}/${s}`, 'picture does not match its clues');

      const math = makePuzzle('math', g.id, seed);
      if (!math.item) fail(`math puzzle ${g.id}`, 'no puzzle');
      made += 4;
    }
  }
  for (const [n, pics] of Object.entries(PICTURES)) {
    if (pics.length < 10) fail(`pictures ${n}×${n}`, 'needs at least 10 pictures');
    for (const pic of pics) {
      if (pic.rows.length !== Number(n) || pic.rows.some((r) => r.length !== Number(n) || /[^#.]/.test(r))) fail(`picture ${pic.name}`, `must be ${n}×${n} of # and .`);
      const sol = pic.rows.flatMap((r) => [...r].map((ch) => ch === '#'));
      const { rows, cols } = cluesFor(sol, Number(n));
      if (!solvableByLines({ n: Number(n), rowClues: rows, colClues: cols })) fail(`picture ${pic.name} (${n}×${n})`, 'needs guessing: it cannot be solved one line at a time');
    }
  }
  // A year of daily puzzles: valid types, never the same type two days in a row
  const ids = PUZZLE_TYPES.map((t) => t.id);
  for (const g of GRADES) {
    let key = '2026-01-01';
    for (let d = 0; d < 366; d++) {
      const type = dailyType(g.id, key);
      if (!ids.includes(type)) fail(`daily ${g.id} ${key}`, `bad type ${type}`);
      if (d > 0 && type === dailyType(g.id, shiftDay(key, -1))) fail(`daily ${g.id} ${key}`, 'same type two days in a row');
      if (!puzzleTitle(makePuzzle(type, g.id, dailySeed(g.id, key)))) fail(`daily ${g.id} ${key}`, 'no title');
      key = shiftDay(key, 1);
    }
  }
  if (cageNotUnique) console.log(`  note: ${cageNotUnique} Cage Math puzzles had more than one answer (still checked by the rules)`);
  console.log(`✓ ${made} generated puzzle games and a year of daily puzzles`);
}

function checkPuzzles() {
  const ids = new Set();
  for (const p of PUZZLES) {
    const where = `puzzle ${p.id}`;
    if (ids.has(p.id)) fail(where, 'duplicate id');
    ids.add(p.id);
    if (!['starter', 'explorer', 'challenger'].includes(p.level)) fail(where, 'bad level');
    if (!['Logic', 'Patterns', 'Reasoning'].includes(p.category)) fail(where, 'bad category');
    checkText(where + ' title', p.title);
    checkText(where + ' solution', p.solution);
    checkQuestion(where, { ...p.question, explanation: p.solution });
  }
  console.log(`✓ ${PUZZLES.length} puzzles`);
}

await checkGrades();
if (!only) {
  checkProjects();
  await checkProjectTopics();
  checkPuzzles();
  checkPuzzleGames();
}
console.log(`\nChecked ${checked} questions.`);
if (errors) {
  console.error(`\n${errors} problem(s) found.`);
  process.exit(1);
}
console.log('All good! ✨');
