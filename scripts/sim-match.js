// Simulated students play match.js from Dec 30 to the test. Checks the boards and that the engine really adapts.
const fs = require('fs'), path = require('path'), code = fs.readFileSync(path.join(__dirname, '..', 'match.js'), 'utf8');
let bad = 0, checks = 0; const ok = (c, m) => { checks++; if (!c) { bad++; if (bad < 15) console.log('FAIL', m); } };
function run(name, know, learn, stopsPerDay, seed) {
  let now = new Date(2026, 11, 30, 15).getTime(), r = seed; const R = Date, rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  class D extends R { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
  const M = Object.create(Math); ['floor', 'round', 'max', 'min'].forEach(k => M[k] = Math[k]); M.random = rnd;
  const box = {}, ls = { getItem: k => box[k] || null, setItem: (k, v) => { box[k] = v; } }, g = {};
  new Function('window', 'localStorage', 'Date', 'Math', code)(g, ls, D, M); const T = g.Match;
  const p = {}, asked = {}, days = []; Object.keys(T._all).forEach(i => { p[i] = know(i); asked[i] = 0; });
  const missed = {};
  for (let d = 0; d < 7; d++) {
    const n = d === 6 ? 4 : stopsPerDay; // test morning is short
    for (let k = 0; k < n; k++) {
      const b = T.pick(false), rights = b.rows.map(x => x.right), lefts = b.rows.map(x => x.left);
      ok(new Set(rights).size === rights.length, name + ' two rows share an answer: ' + b.id + ' ' + rights); ok(new Set(lefts).size === lefts.length, 'same left twice');
      ok(b.rows.length === 7 || b.id === 'short', b.id + ' has ' + b.rows.length); ok(b.rows.every(x => x.left && x.right && x.why), 'empty text ' + b.id);
      const w = []; b.rows.forEach(x => { asked[x.id]++; const pr = p[x.id] >= 1 ? 1 : Math.max(0, p[x.id] - (x.form - 1) * 0.12); if (rnd() > pr) w.push(x.id); if (p[x.id] < 1) p[x.id] = Math.min(0.98, p[x.id] + (w.includes(x.id) ? learn : learn / 3)); });
      const t = T._load().n; Object.keys(missed).forEach(i => { if (b.rows.some(x => x.id === i)) delete missed[i]; else if (learn && t - missed[i] > 6) { ok(false, name + ' miss not back in 6 stops: ' + i); delete missed[i]; } });
      T.save(b, w); w.forEach(i => { missed[i] = t; }); now += 4 * 60000;
    }
    days.push(T.ready().pct + '%'); const x = new R(now); now = new R(x.getFullYear(), x.getMonth(), x.getDate() + 1, d === 5 ? 7 : 15).getTime();
  }
  const ids = Object.keys(p), avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), rd = T.ready();
  const weak = ids.filter(i => know(i) < 0.5), strong = ids.filter(i => know(i) >= 0.5);
  console.log(name.padEnd(26), 'ready by day', days.join(' '), '| mastered', rd.mastered + '/' + rd.of, '| times asked: weak', weak.length ? avg(weak.map(i => asked[i])) : '-', 'strong', strong.length ? avg(strong.map(i => asked[i])) : '-');
  ok(ids.every(i => asked[i] > 0), name + ' never asked: ' + ids.filter(i => !asked[i]));
  const lg = T._load().log, wt = []; lg.forEach((e, k) => { if (!e[3]) { const nx = lg.slice(k + 1).find(f => f[1] === e[1]); if (nx) wt.push(nx[0] - e[0]); } });
  return { rd, asked, weak, strong, avg };
}
const hard = i => /^(c|t)-|w-(pueblo|sawgrass|mesa)/.test(i) ? 0.3 : 0.9; // artifacts weak, map and resources strong
for (const s of [7, 77, 777]) {
  const a = run('weak on artifacts, 12/day', hard, 0.25, 12, s); ok(+a.avg(a.weak.map(i => a.asked[i])) > +a.avg(a.strong.map(i => a.asked[i])), 'weak facts not asked more');
  run('weak on artifacts, 6/day', hard, 0.25, 6, s);
  const c = run('knows it all, 12/day', () => 1, 0, 12, s); ok(c.rd.mastered >= 43, 'perfect student not mastered: ' + c.rd.mastered);
  const z = run('guesses, never learns', () => 0.15, 0, 12, s); ok(z.rd.pct < 15, 'guessing looks ready: ' + z.rd.pct);
}
console.log(checks + ' checks, ' + bad + ' problems'); process.exit(bad ? 1 : 0);
