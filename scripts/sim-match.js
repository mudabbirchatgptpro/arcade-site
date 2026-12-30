// Simulated students play match.js from Dec 30 to the test. Checks the boards and that the engine really adapts.
const fs = require('fs'), path = require('path'), code = fs.readFileSync(path.join(__dirname, '..', 'match.js'), 'utf8');
let bad = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 15) console.log('FAIL', m); } };
// Every quiz question can be answered, has one right answer, and typed answers are judged right.
function quiz(T, b) {
  const L = Object.values(T._lands);
  b.rows.forEach(r => {
    const m = b.id + ' ' + r.type + ' ' + r.id;
    ok(['mc', 'map', 'lit', 'fill', 'hoot'].includes(r.type), 'type? ' + m);
    if (r.type === 'mc' || r.type === 'lit') ok(r.opts.length === 4 && new Set(r.opts).size === 4 && r.opts.filter(o => o === r.right).length === 1, 'options ' + m + ' ' + r.opts);
    if (r.type === 'map' || r.type === 'lit' || r.type === 'hoot') ok(T._lands[r.land], 'no land ' + m);
    if (r.type === 'map') ok(T._lands[r.land] === r.right, 'map answer ' + m);
    if (r.type === 'hoot') ok(L.includes(r.wrong) && r.wrong !== T._lands[r.land] && !r.left.includes(T._lands[r.land]), 'hoot gives it away ' + m + r.left);
    if (r.type === 'fill') { ok(T.same(r, r.right) === true, 'right answer refused ' + m); ok(T.same(r, T._all[r.id].k === 'word' ? 'canyon' : L.find(x => x !== r.right)) === false, 'wrong answer accepted ' + m); ok(!r.left.toLowerCase().includes(r.right.toLowerCase()), 'answer in the question ' + m); }
  });
}
function run(name, know, learn, stopsPerDay, seed) {
  let now = new Date(2026, 11, 30, 15).getTime(), r = seed; const R = Date, rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  class D extends R { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
  const M = Object.create(Math); ['floor', 'round', 'max', 'min'].forEach(k => M[k] = Math[k]); M.random = rnd;
  const box = {}, ls = { getItem: k => box[k] || null, setItem: (k, v) => { box[k] = v; } }, g = {};
  new Function('window', 'localStorage', 'Date', 'Math', code)(g, ls, D, M); const T = g.Match;
  const p = {}, asked = {}, days = []; Object.keys(T._all).forEach(i => { p[i] = know(i); asked[i] = 0; });
  let extras = 0; const types = {}, missed = {}; let plan = 0, first = null, again = null, sess = 0, know1 = 0;
  for (let d = 0; d < 7; d++) {
    const n = d === 6 ? 4 : stopsPerDay; // test morning is short
    for (let k = 0; k < n; k++) {
      const b = T.pick(false), rights = b.rows.map(x => x.right), lefts = b.rows.map(x => x.left);
      if (b.quiz) quiz(T, b); else ok(new Set(rights).size === rights.length, name + ' two rows share an answer: ' + b.id + ' ' + rights); ok(new Set(b.rows.map(x => x.id)).size === b.rows.length, 'same fact twice'); if (!b.quiz) ok(new Set(lefts).size === lefts.length, 'same left twice');
      ok(b.quiz ? b.rows.length >= 4 && b.rows.length <= 7 : b.rows.length === 7 || b.id === 'short', b.id + ' has ' + b.rows.length); ok(b.rows.every(x => (x.left || x.type === 'lit') && x.right && x.why), 'empty text ' + b.id);
      if (b.extra) { extras++; ok(Object.keys(T._all).every(i => !T._need(i)), 'extra while something is due'); T.save(b, []); now += 4 * 60000; continue; }
      const w = []; b.rows.forEach(x => { types[x.type || 'match'] = (types[x.type || 'match'] || 0) + 1; asked[x.id]++; const pr = p[x.id] >= 1 ? 1 : Math.max(0, p[x.id] - (x.form - 1) * 0.12); if (rnd() > pr) w.push(x.id); if (p[x.id] < 1) p[x.id] = Math.min(0.98, p[x.id] + (w.includes(x.id) ? learn : learn / 3)); });
      const t = T._load().n; Object.keys(missed).forEach(i => { if (b.rows.some(x => x.id === i)) delete missed[i]; else if (learn && t - missed[i] > 6) { ok(false, name + ' miss not back in 6 stops: ' + i); delete missed[i]; } });
      if (b.id === 'test') { first = 7 - w.length; ok(T._load().n === 0, 'the test question is not first'); }
      if (b.id === 'again') { again = 7 - w.length; plan = T._load().n + 1; }
      if (b.id === 'clue') ok(first < 7, 'clues shown to someone who had them all right');
      const got = {}; w.forEach(i => { const x = b.rows.find(y => y.id === i); got[i] = (x.opts || Object.values(T._lands)).find(o => o !== x.right); }); T.save(b, w, got); if (T._load().n === 15) { sess = T.ready().known; know1 = Object.keys(T._all).filter(i => T._load().f[i]).length; } w.forEach(i => { missed[i] = t; }); now += 4 * 60000;
    }
    days.push(T.ready().pct + '%'); const x = new R(now); now = new R(x.getFullYear(), x.getMonth(), x.getDate() + 1, d === 5 ? 7 : 15).getTime();
  }
  ok(plan >= 8 && plan <= 15, name + ' first session took ' + plan + ' boards'); if (stopsPerDay >= 15) ok(know1 === 45, 'not everything seen in the first session: ' + know1);
  console.log('   first session:', plan, 'boards | test question', first + '/7 ->', again + '/7 | right on last try after 15 boards:', sess + '/45');
  const ids = Object.keys(p), avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), rd = T.ready();
  const weak = ids.filter(i => know(i) < 0.5), strong = ids.filter(i => know(i) >= 0.5);
  console.log(name.padEnd(26), 'ready by day', days.join(' '), '| mastered', rd.mastered + '/' + rd.of, '| times asked: weak', weak.length ? avg(weak.map(i => asked[i])) : '-', 'strong', strong.length ? avg(strong.map(i => asked[i])) : '-');
  console.log('   question types', JSON.stringify(types), '| extra boards', extras);
  ok(ids.every(i => asked[i] > 0), name + ' never asked: ' + ids.filter(i => !asked[i]));
  const lg = T._load().log, wt = []; lg.forEach((e, k) => { if (!e[3]) { const nx = lg.slice(k + 1).find(f => f[1] === e[1]); if (nx) wt.push(nx[0] - e[0]); } });
  return { extras, types, rd, asked, weak, strong, avg };
}
const hard = i => i === 't-pl' ? 0.9 : /^(h|c|t)-|w-(pueblo|sawgrass|mesa)/.test(i) ? 0.25 : 0.9; // artifacts weak, map and resources strong
for (const s of [7, 77, 777]) {
  const a = run('weak on artifacts, 15/day', hard, 0.25, 15, s); ok(+a.avg(a.weak.map(i => a.asked[i])) > +a.avg(a.strong.map(i => a.asked[i])), 'weak facts not asked more');
  run('weak on artifacts, 8/day', hard, 0.25, 8, s);
  const c = run('knows it all, 12/day', () => 1, 0, 12, s); ok(c.extras >= 3, 'nothing extra for someone who knows it all'); ok(+a.types.hoot > 3 && +a.types.map > 10 && +a.types.fill > 10 && +a.types.mc > 10 && +a.types.match > 30, 'types not mixed ' + JSON.stringify(a.types)); ok(c.rd.mastered >= 43, 'perfect student not mastered: ' + c.rd.mastered);
  const z = run('guesses, never learns', () => 0.15, 0, 12, s); ok(z.rd.pct < 20 && !z.rd.mastered, 'guessing looks ready: ' + z.rd.pct + ' mastered ' + z.rd.mastered);
}
{ // spelling
  const g = {}; new Function('window', 'localStorage', code)(g, { getItem: () => null, setItem() {} }); const L = g.Match.landIn;
  [['southeast', 'se'], ['South East', 'se'], ['south-west', 'sw'], ['north west coast', 'nw'], ['plataeu', 'pl'], ['Platoe', ''], ['great planes', 'gp'], ['plains because of buffalo', 'gp'], ['eastern woodlans', 'ew'], ['californa', 'ci'], ['calfornia intermountin', 'ci'], ['southest', null], ['i dont know', ''],
    ['it goes in the eastern woodlands because birch trees grow there', 'ew'], ['southeast becuase of the sawgrass', 'se']].forEach(([t, w]) => ok(L(t) === w || (w === '' && !L(t)), 'typed "' + t + '" read as ' + L(t)));
}
console.log(checks + ' checks, ' + bad + ' problems'); process.exit(bad ? 1 : 0);
