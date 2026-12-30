/* Mastery boards for the stop screen (2026-12-30), used while learning.js has `match: true`.
 * Everything on the Unit 1 Lesson 3 test, 45 facts: 21 artifacts (study guide homes, clothing, tools), 7 resources, 7 map
 * regions, 10 words. One board per stop, each answer used once, like the test's matching questions.
 * Each fact climbs its own ladder, counted on first tries only:
 *   step 1 the study guide name -> land    step 2 harder wording -> land    step 3 name -> WHY (what that land was like)
 *   MASTERED = right again on a later day. (Map has 1 step, words have 2: word -> meaning, then example -> word.)
 * Right: up a step, back after 3 stops, then 8, then the next day. Miss: down a step, back at the next stop, and it needs two
 * right answers to climb again.
 * THE FIRST SESSION (PLAN, 9 to 15 boards, most important first): a picture tour of the seven lands, then the artifact matching
 * question; the CLUE that joins each artifact to its land; seven multiple choice questions like the test's; the other 14
 * artifacts; the words, typed; then the easier parts (resources, map); then the first question again. A repair quiz follows any miss.
 * QUIZZES (quiz.js draws them) ask one thing at a time and mix types, harder as a fact climbs: choose (mc), click the map (map),
 * name the lit-up land (lit), type it (fill), explain it to Hoot (hoot: he fixes the wrong land he picked himself last time).
 * After that every board is built from what is weakest. Nothing weak: EXTRA, next-door knowledge that uses the same clues.
 * From the day before the test everything not yet right since then is due once more.
 * Test: node scripts/sim-match.js
 * Answers: the test key puts deerskin leggings in the Southeast, so (each land once) the turkey-feather cape is Eastern Woodlands.
 */
(function (root) {
  'use strict';
  var L = { nw: 'Northwest Coast', pl: 'Plateau', ci: 'California-Intermountain', sw: 'Southwest', gp: 'Great Plains', ew: 'Eastern Woodlands', se: 'Southeast' };
  var WHY = { nw: 'rainy coast, giant cedars, salmon', pl: 'inland, freezing winters, wild roots', ci: 'ocean beaches and redwoods', sw: 'hot desert, clay, few trees',
    gp: 'open grass and buffalo herds', ew: 'thick forests, birch trees, lakes', se: 'hot swamps, palms, sharp sawgrass' };
  var FINAL = new Date(2027, 0, 4).getTime(); // the day before the test: check everything once more
  // land: [study guide name, harder wording, the fix shown after a miss]
  var PAGES = {
    h: { t: 'Match each HOME to its land', i: {
      se: ['palm-leaf chickee built on platform', 'open house with a raised floor and a leaf roof', 'Palm trees, and a floor above the swamp.'],
      gp: ['buffalo-skin teepee', 'tent that packs up fast when the herd moves', 'Buffalo herds. It packs up fast to follow them.'],
      ew: ['birch-bark wigwam', 'round house of bent young trees covered in bark', 'Birch trees fill these forests.'],
      ci: ['cone-shaped redwood house', 'cone house made from the tallest trees on Earth', 'Redwoods grow in California.'],
      pl: ['underground winter house', 'house dug into the earth to stay warm', 'The earth keeps it warm in freezing winters.'],
      nw: ['wood house with cedar totem poles', 'big wooden house with tall carved poles in front', 'Giant cedars grow in the rain.'],
      sw: ['adobe pueblo apartments', 'stacked clay apartments with ladders', 'Adobe is sun-dried clay. Dry land, few trees.'] } },
    c: { t: 'Match each piece of CLOTHING to its land', i: {
      nw: ['waterproof cedar-bark cape', 'tree-bark cape that keeps the rain off', 'Cedar again, and it keeps the rain off.'],
      pl: ['woven-grass basket hat', 'grass hat made far from any ocean', 'Inland and grassy. No ocean, so not the clamshells.'],
      ew: ['turkey-feather ceremonial cape', 'cape made from feathers of a wild forest bird', 'Wild turkeys live in these forests.'],
      gp: ['buffalo-hide blanket', 'warm blanket from the hide of a herd animal', 'Buffalo means Great Plains.'],
      ci: ['clamshell necklace', 'jewelry made from things found on the beach', 'Clams come from the ocean.'],
      sw: ['woven cotton dress', 'dress woven from a crop farmed in the desert', 'Desert farmers grew cotton.'],
      se: ['deerskin leggings', 'leg covers that stop sharp plants cutting you', 'They stopped sharp sawgrass cutting legs in Florida.'] } },
    t: { t: 'Match each TOOL to its land', i: {
      ci: ['grass basket with shells, beads, and feathers', 'basket made from grasses, roots, and branches', 'Baskets here used grasses, roots and shells from the ocean.'],
      sw: ['clay pot', 'painted pot from a dry land with few trees', 'Clay land: adobe homes and clay pots.'],
      pl: ['wood-handled tool for digging roots', 'digging stick', 'Plateau people dug wild roots with a stick.'],
      nw: ['cedar-bark fish trap', 'trap for catching salmon', 'Cedar bark, and rivers full of salmon.'],
      gp: ['buffalo-hide shield', 'shield made from the skin of a herd animal', 'Buffalo means Great Plains.'],
      se: ['cypress dugout canoe', 'canoe carved from one swamp tree', 'Cypress trees grow in swamps.'],
      ew: ['birch-bark canoe', 'light bark canoe for lakes and rivers', 'Birch forests, lakes and rivers.'] } },
    r: { t: 'Match each RESOURCE to the land that used it', i: {
      ci: ['seashells', 'what the Pomos made jewelry from', 'The Pomos got seashells from the ocean.'],
      sw: ['adobe / clay', 'earth shaped into bricks and dried in the sun', 'Clay for adobe homes and pots.'],
      se: ['cypress or palm', 'swamp trees used for canoes and roofs', 'Cypress canoes, palm-leaf roofs.'],
      nw: ['cedar', 'the tree carved into totem poles', 'Cedar houses, capes and totem poles.'],
      gp: ['bison (buffalo)', 'the animal used for clothing, shelter, and shields', 'Bison gave Plains people almost everything.'],
      ew: ['birch bark', 'peeled in sheets to cover wigwams and canoes', 'Birch bark covered wigwams and canoes.'],
      pl: ['wild roots', 'food dug out of the ground with a stick', 'Plateau people dug roots to eat.'] } },
  };
  var WORDS = { // word: [meaning, example, fix]
    artifact: ['object made and used by people', 'an old clay pot in a museum', 'Pots, tools and clothes are artifacts.'],
    culture: ['a group\'s whole way of life', 'the food, homes, stories and beliefs a group shares', 'Culture is how a group lives.'],
    nomadic: ['moving from place to place', 'a group that packs up its homes to follow the herd', 'Nomadic people do not stay in one place.'],
    pueblo: ['apartments made of stone and adobe', 'one stacked building where many families live', 'A pueblo is a BUILDING. The flat hill is a mesa.'],
    mesa: ['hill with a flat top and steep sides', 'land shaped like a giant table', 'A mesa is LAND. The apartments are a pueblo.'],
    gorge: ['deep, narrow valley with steep sides', 'look down: a river far below, between two cliffs', 'A gorge goes down. A mesa goes up.'],
    adobe: ['brick of sun-dried clay', 'mix clay, shape it, leave it in the sun', 'Adobe is the brick. A pueblo is what they built with it.'],
    sawgrass: ['sharp plant that cuts bare legs', 'the reason Seminoles wore deer-hide leggings', 'Leggings were for sharp sawgrass, not for warmth. Florida is hot.'],
    bison: ['another name for buffalo', 'the most important animal on the Great Plains', 'Bison and buffalo are the same animal here.'],
    wigwam: ['home of small trees and birch bark', 'bend young trees into a frame, cover with bark or mats', 'Small trees plus bark or mats: Eastern Woodlands.'] };
  // The first session, most important first. test = artifact matching in test wording (left side), with each one's clue.
  var PLAN = ['test', 'clue', 'words', 'art1', 'words2', 'art2', 'r', 'm', 'again'];
  var TEST = { 'c-se': ['deerskin leggings', 'sharp sawgrass'], 'h-ew': ['wigwam', 'birch forests'], 'h-gp': ['tepee', 'buffalo herds'], 't-pl': ['digging stick', 'wild roots'],
    't-sw': ['clay pot', 'dry land, lots of clay'], 't-ci': ['basket made from grasses, roots, and branches', 'grasses and beach shells'], 'h-nw': ['wooden house with totem poles', 'giant cedar trees'] };
  var ART1 = ['c-nw', 'c-pl', 'c-ci', 'c-sw', 'c-gp', 'c-ew', 'h-se'], ART2 = ['t-nw', 'h-pl', 'h-ci', 'h-sw', 't-gp', 't-ew', 't-se'];
  var W2 = ['mesa', 'pueblo', 'adobe', 'gorge', 'sawgrass', 'culture', 'nomadic'];
  var MAP = { // outline (same as school.js), where the letter goes, fix
    nw: ['95,60 150,60 152,120 155,205 150,238 108,245 98,215 88,160 88,110', 122, 160, 'The thin strip on the Pacific, at the top.'],
    pl: ['150,60 290,60 285,140 265,205 155,205 152,120', 215, 145, 'Next to the Northwest Coast, but no ocean.'],
    ci: ['108,245 150,238 155,205 265,205 300,250 310,330 245,345 225,412 252,520 236,526 190,425 150,350 120,290', 210, 300, 'The coast under the Northwest Coast, plus the dry land beside it.'],
    sw: ['245,345 310,330 400,335 405,430 300,430 225,412', 318, 395, 'The desert corner: Arizona and New Mexico.'],
    gp: ['290,60 560,60 575,150 590,260 585,330 600,400 560,452 522,522 482,462 432,472 405,430 400,335 310,330 300,250 265,205 285,140', 440, 250, 'The middle of the country.'],
    ew: ['560,60 600,92 655,78 700,118 745,150 790,122 900,58 925,95 898,150 860,200 842,258 852,300 838,325 700,335 585,330 590,260 575,150', 715, 235, 'The northeast and the Great Lakes.'],
    se: ['585,330 700,335 838,325 800,372 790,412 832,500 815,542 778,482 760,424 700,428 640,442 560,452 600,400', 700, 395, 'The bottom right corner, with Florida.'] };

  // Multiple choice like the test's seven: [question, right, three wrong ones]
  var MC = { 'w-artifact': ['What do we call an object that people made and used?', 'artifact', 'culture', 'mesa', 'gorge'],
    'w-nomadic': ['A nomadic group is one that...', 'moves from place to place', 'lives far away from everyone', 'owns very few things', 'fights with its neighbors'],
    'r-ci': ['The Pomos of California-Intermountain made jewelry from seashells. What gave them the shells?', 'the ocean', 'the mountains', 'the high desert', 'the redwood forest'],
    'w-pueblo': ['What is a pueblo?', 'apartments made of stone and adobe', 'a hill with a flat top and steep sides', 'a basket woven from bright plants', 'a ceremony for becoming an adult'],
    'w-bison': ['Which animal gave Great Plains people clothing, shelter, and shields?', 'bison', 'bear', 'eagle', 'horse'],
    'w-wigwam': ['What were wigwams in the Eastern Woodlands made from?', 'small trees and birch bark or mats', 'rocks and clay bricks', 'animal skins and poles', 'holes in the ground and grass'],
    'w-sawgrass': ['Why did the Seminoles of Florida wear deer-hide leggings?', 'to protect their legs from sharp sawgrass', 'to stay warm in cold winters', 'to show they were good hunters', 'to trap alligators'] };
  // Next-door knowledge, only when nothing on the test is weak. Every one leans on a test clue.
  var EXTRA = [
    { t: 'EXTRA: match each PEOPLE to their land', i: { nw: ['Makah, who hunted whales at sea', 'They lived on the rainy Pacific shore.'], pl: ['Nez Perce, who dug camas roots', 'Wild roots mean Plateau.'], ci: ['Pomo, who made shell jewelry', 'Shells come from the ocean beaches.'], sw: ['Hopi, who lived in pueblos', 'Adobe pueblos mean Southwest.'], gp: ['Lakota, who hunted buffalo', 'Buffalo means Great Plains.'], ew: ['Iroquois, who lived in bark longhouses', 'Bark houses need forests.'], se: ['Seminole, who lived in chickees', 'Palm-leaf chickees stood above the swamps.'] } },
    { t: 'EXTRA: match each FOOD to its land', i: { nw: ['salmon dried by the sea', 'Rivers and coast full of salmon.'], pl: ['camas roots dug with a stick', 'The digging stick is from the Plateau.'], ci: ['acorns gathered in grass baskets', 'Oak trees and grass baskets: California.'], sw: ['corn grown in the desert', 'Desert farmers grew corn and cotton.'], gp: ['buffalo meat', 'Buffalo herds lived on the open grass.'], ew: ['maple sugar from forest trees', 'Maple trees grow in the northeast forests.'], se: ['alligator from the swamps', 'Swamps mean Southeast.'] } },
    { t: 'EXTRA: what if?', q: [
      ['Why were there no totem poles in the Southwest?', 'the desert has few big trees', 'people there did not like art', 'it was too cold to carve', 'the wood was all used for tepees', 'Totem poles need giant cedars, and those grow in the rainy Northwest.'],
      ['Why was a tepee better than a pueblo for people who followed the herds?', 'it can be packed up and moved', 'it is made of stone', 'it keeps out alligators', 'it has more floors', 'Nomadic people move. A pueblo stays where it is.'],
      ['Why does a chickee have a raised floor and no walls?', 'the land is wet and hot', 'to stay warm in the snow', 'to keep buffalo inside', 'there was no wood', 'Swamp water stays below and the breeze blows through.'],
      ['Why dig a house into the ground on the Plateau?', 'the earth keeps it warm in winter', 'to hide from the ocean waves', 'the ground was made of adobe', 'to be close to the salmon', 'The Plateau has freezing winters.'],
      ['You find a canoe made of birch bark. What was the land like?', 'forests with lakes and rivers', 'desert with canyons', 'open grass with no trees', 'a beach with redwoods', 'Birch forests, lakes and rivers: Eastern Woodlands.'],
      ['A museum has a shield and a blanket from the same animal. Which animal and land?', 'buffalo, Great Plains', 'deer, Southeast', 'turkey, Eastern Woodlands', 'salmon, Northwest Coast', 'Buffalo-hide blanket and shield: Great Plains.']] }];

  // Every fact: k = kind (land / map / word), top = steps on its ladder
  var LANDS = Object.keys(L), ALL = {};
  Object.keys(PAGES).forEach(function (p) { LANDS.forEach(function (r) { ALL[p + '-' + r] = { id: p + '-' + r, k: 'land', p: p, r: r, top: 3 }; }); });
  LANDS.forEach(function (r) { ALL['m-' + r] = { id: 'm-' + r, k: 'map', p: 'm', r: r, top: 1 }; });
  Object.keys(WORDS).forEach(function (w) { ALL['w-' + w] = { id: 'w-' + w, k: 'word', p: 'w', w: w, top: 2 }; });
  var IDS = Object.keys(ALL), PATH = ['h', 'c', 't', 'r', 'm', 'w'];

  var KEY = 'pa_match_v2';
  function load() { var s; try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return s && s.f ? s : { n: 0, f: {}, log: [] }; }
  function put(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function day(t) { var d = t ? new Date(t) : new Date(); d.setHours(12, 0, 0, 0); return Math.round(d.getTime() / 86400000); }
  function shuffle(a) { a = a.slice(); for (var i = a.length; i > 1;) { var j = Math.floor(Math.random() * i--), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function st(s, id) { return s.f[id] || { lv: 0, seen: 0, stop: 0, day: 0 }; }

  // How badly a fact needs asking now. 0 = not due.
  function need(s, id) {
    var x = st(s, id), top = ALL[id].top;
    if (!x.seen) return 50;
    if (x.bad) return s.n >= x.stop ? 100 + 60 * (s.n - x.stop) : 0;             // the longer a miss waits, the more it pulls
    if (Date.now() >= FINAL && x.okDay < day(FINAL)) return 60 + (top - x.lv) * 5;
    if (s.n < x.stop || day() < x.day) return 0;
    return x.m ? 10 : 30 + (top - x.lv) * 5;
  }
  function row(id, form, letter) {
    var a = ALL[id];
    if (a.k === 'word') { var w = WORDS[a.w]; return form === 2 ? { id: id, form: 2, left: w[1], right: a.w, why: w[2] } : { id: id, form: 1, left: a.w, right: w[0], why: w[2] }; }
    if (a.k === 'map') return { id: id, form: 1, left: letter, right: L[a.r], why: MAP[a.r][3] };
    var p = PAGES[a.p].i[a.r];
    return form === 3 ? { id: id, form: 3, left: p[0], right: WHY[a.r], why: L[a.r] + '.' } : { id: id, form: form, left: p[form - 1], right: L[a.r], why: p[2] };
  }
  function top1(s, ids) { return shuffle(ids).sort(function (a, b) { return need(s, b) - need(s, a) || st(s, a).lv - st(s, b).lv; }); }
  function mapBoard() {
    var o = shuffle(LANDS), pic = '<svg viewBox="70 45 870 510">' + LANDS.map(function (r) { return '<polygon points="' + MAP[r][0] + '"/>'; }).join('') +
      o.map(function (r, i) { return '<text x="' + MAP[r][1] + '" y="' + MAP[r][2] + '">' + 'ABCDEFG'[i] + '</text>'; }).join('') + '</svg>';
    return { id: 'm', title: 'Match each LETTER on the map to its land', pic: pic, rows: o.map(function (r, i) { return row('m-' + r, 1, 'ABCDEFG'[i]); }), keep: true };
  }
  // ── Quiz questions. type: mc, map, lit, fill, hoot. ask = the instruction, left = the thing asked about.
  function others(all, right, first, n) { var o = shuffle(all.filter(function (x) { return x !== right && x !== first; })); if (first && first !== right && all.indexOf(first) >= 0) o.unshift(first); return o.slice(0, n); }
  function names(o) { return Object.keys(o).map(function (k) { return o[k]; }); }
  function lastWrong(s, id) { for (var i = s.log.length; i--;) if (s.log[i][1] === id && !s.log[i][3]) return s.log[i][4]; return ''; }
  function mcRow(id) { var m = MC[id]; return { id: id, form: 1, type: 'mc', ask: '', left: m[0], right: m[1], opts: shuffle(m.slice(1)), why: row(id, 1).why }; }
  function quizRow(s, id, form, type, n) {                                        // n = place in the quiz: types take turns
    var a = ALL[id], r, was = lastWrong(s, id), coin = n === undefined ? Math.random() < 0.5 : n % 2 === 1;
    if (a.k === 'map') return { id: id, form: 1, type: 'lit', ask: 'Which land is lit up?', left: '', land: a.r, right: L[a.r], opts: shuffle([L[a.r]].concat(others(names(L), L[a.r], was, 3))), why: MAP[a.r][3] };
    r = row(id, form);
    if (a.k === 'word') {
      if (form === 2) { r.type = 'fill'; r.ask = 'Type the word. It starts with "' + a.w.charAt(0) + '"'; return r; }
      if (MC[id] && coin) return mcRow(id);
      r.type = 'mc'; r.ask = 'What does this word mean?'; r.opts = shuffle([r.right].concat(others(Object.keys(WORDS).map(function (w) { return WORDS[w][0]; }), r.right, was, 3))); return r;
    }
    var thing = PAGES[a.p].i[a.r][0];
    if (type === 'hoot') { r = row(id, Math.min(2, form)); r.form = form; r.type = 'hoot'; r.thing = thing; r.land = a.r; r.wrong = others(names(L), L[a.r], was, 1)[0]; r.why = PAGES[a.p].i[a.r][2]; r.left = 'I put this in the ' + r.wrong + ': ' + thing + '. Where does it really go, and what is the clue?'; return r; }
    if (form === 3) { r.type = 'mc'; r.ask = 'Why was it used in the ' + L[a.r] + '? What was that land like?'; r.opts = shuffle([r.right].concat(others(names(WHY), r.right, was, 3))); r.why = PAGES[a.p].i[a.r][2]; return r; }
    r.type = type || (form === 2 ? (coin ? 'fill' : 'map') : (coin ? 'mc' : 'map')); r.land = a.r;
    r.ask = r.type === 'map' ? 'Click its land on the map' : r.type === 'fill' ? 'Type the name of its land' : 'Which land is it from?';
    if (r.type === 'mc') r.opts = shuffle([r.right].concat(others(names(L), r.right, was, 3)));
    return r;
  }
  // The neediest facts he has met, one question each; the first missed artifact is explained to Hoot.
  function quizBoard(s, seen, title) {
    var due = top1(s, seen).filter(function (i) { return need(s, i) > 0; }).slice(0, 7), hoot = false;
    if (due.length < 4) due = due.concat(top1(s, seen.filter(function (i) { return due.indexOf(i) < 0; })).slice(0, 4 - due.length));
    return { id: 'quiz', title: title, quiz: true, rows: due.map(function (i, n) {
      var x = st(s, i), h = !hoot && ALL[i].k === 'land' && (x.bad || x.lv >= 2); if (h) hoot = true;
      return quizRow(s, i, Math.min(ALL[i].top, x.lv + 1), h ? 'hoot' : null, n); }) };
  }
  function extraBoard(s) {
    var n = (s.x || 0) % EXTRA.length, e = EXTRA[n];
    return e.q ? { id: 'extra' + n, title: e.t, quiz: true, extra: true, rows: shuffle(e.q.map(function (q, i) { return { id: 'x-' + n + '-' + i, form: 0, type: 'mc', ask: '', left: q[0], right: q[1], opts: shuffle(q.slice(1, 5)), why: q[5] }; })) } :
      { id: 'extra' + n, title: e.t, extra: true, rows: LANDS.map(function (r) { return { id: 'x-' + n + '-' + r, form: 0, left: e.i[r][0], right: L[r], why: e.i[r][1] }; }) };
  }
  // Typed answers: small spelling slips are fine. Two lands equally close (southest) = null, ask again.
  function lev(a, b) { var p = [], i, j, q; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { q = [i]; for (j = 1; j <= b.length; j++) q[j] = Math.min(q[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
  var NICK = { nw: ['northwest'], pl: ['plateau'], ci: ['california', 'intermountain'], sw: ['southwest'], gp: ['plains'], ew: ['woodlands', 'woodland'], se: ['southeast'] };
  function landIn(text) {
    var w = String(text).toLowerCase().replace(/(north|south)[\s-]+(west|east)/g, '$1$2').replace(/[^a-z]+/g, ' ').trim().split(' '), best = 3, hit = [];
    LANDS.forEach(function (r) { var d = 9; NICK[r].forEach(function (n) { w.forEach(function (x) { if (x.length > 4) d = Math.min(d, lev(x, n)); }); }); if (d < best) { best = d; hit = [r]; } else if (d === best && d < 3) hit.push(r); });
    return hit.length === 1 ? hit[0] : hit.length ? null : '';
  }
  function same(r, text) { // true, false, or null = unclear, let him type again
    if (ALL[r.id].k !== 'word') { var l = landIn(text); return l === null || l === '' ? (l === '' && String(text).trim().length > 2 ? false : null) : l === r.land; }
    var t = String(text).toLowerCase().replace(/[^a-z]/g, ''); if (t.length < 2) return null; return lev(t, r.right) <= (r.right.length > 5 ? 2 : 1);
  }
  function planBoard(p, s) {
    var b = p === 'm' ? mapBoard() : p === 'words' ? { title: 'TEST QUESTIONS: multiple choice', quiz: true, rows: shuffle(Object.keys(MC)).map(mcRow) } :
      p === 'words2' ? { title: 'Which WORD is it?', quiz: true, rows: W2.map(function (w) { return quizRow(s, 'w-' + w, st(s, 'w-' + w).seen ? 2 : 1); }) } :
      p === 'art1' ? { title: 'Where on the MAP?', quiz: true, rows: shuffle(ART1).map(function (i) { return quizRow(s, i, 1, 'map'); }) } : p === 'r' ? { title: PAGES.r.t, rows: LANDS.map(function (r) { return row('r-' + r, 1); }) } :
      p === 'art2' ? { title: 'Match each ARTIFACT to its land', rows: ART2.map(function (i) { return row(i, 1); }) } :
      p === 'clue' ? { title: 'Every artifact has a CLUE. Match them', rows: Object.keys(TEST).map(function (i) { return { id: i, form: 0, left: TEST[i][0], right: TEST[i][1] + ' = ' + L[ALL[i].r], why: PAGES[ALL[i].p].i[ALL[i].r][2] }; }) } :
      { title: p === 'test' ? 'TEST QUESTION: match each artifact to its land' : 'Same TEST QUESTION. Beat your first score', rows: Object.keys(TEST).map(function (i) { var x = row(i, 1); x.left = TEST[i][0]; return x; }) };
    b.id = p; b.plan = true; b.tour = p === 'test'; return b;
  }
  // One fact per land, the neediest that this kind of board can teach. why = step 3.
  function landBoard(s, why) {
    var rows = LANDS.map(function (r) {
      var ids = PATH.slice(0, 4).map(function (p) { return p + '-' + r; }), seen = ids.filter(function (i) { return st(s, i).seen; }); if (seen.length) ids = seen;
      var fit = ids.filter(function (i) { return why === (st(s, i).lv >= 2); }), id = top1(s, fit.length ? fit : ids)[0];
      return row(id, why ? 3 : Math.min(2, st(s, id).lv + 1));
    });
    return why ? { id: 'why', title: 'WHY? Match each artifact to what its land was like', rows: rows } : { id: 'mix', title: 'Match each ARTIFACT to its land', rows: rows };
  }
  function wordBoard(s) {
    var ids = top1(s, IDS.filter(function (i) { return ALL[i].k === 'word'; })), form = Math.min(2, st(s, ids[0]).lv + 1);
    ids = ids.sort(function (a, b) { return (need(s, b) > 0 && st(s, b).lv + 1 >= form ? need(s, b) : 0) - (need(s, a) > 0 && st(s, a).lv + 1 >= form ? need(s, a) : 0); }).slice(0, 7);
    return form === 2 ? { id: 'word2', title: 'Match each EXAMPLE to its word', rows: ids.map(function (i) { return row(i, 2); }) } : { id: 'word1', title: 'Match each WORD to its meaning', rows: ids.map(function (i) { return row(i, 1); }) };
  }
  function pick(small) {
    var s = load(), sum = function (ids) { return ids.reduce(function (t, i) { return t + need(s, i); }, 0); };
    var seen = IDS.filter(function (i) { return st(s, i).seen; }), of = function (k, f) { return seen.filter(function (i) { return ALL[i].k === k && (!f || f(st(s, i))); }); };
    if (small) return short(s, seen);
    if ((s.step || 0) <= PLAN.indexOf('words2')) seen = seen.filter(function (i) { return ALL[i].k !== 'word'; }); // missed words come back on words2
    var fix = seen.some(function (i) { return st(s, i).bad && need(s, i); });
    var next = PLAN[s.step || 0];
    if (next && (next === 'clue' || next === 'm' || !fix || s.last === 'fix')) return planBoard(next, s); // clues straight after the test question; 15 boards at most
    if (fix || (sum(seen) && s.n % 3)) return quizBoard(s, seen, fix ? 'Fix it' : 'Mixed questions'); // two mixed quizzes, then one matching board like the test
    var opts = [[sum(of('land', function (x) { return x.lv < 2; })), function () { return landBoard(s, false); }], [sum(of('land', function (x) { return x.lv >= 2; })), function () { return landBoard(s, true); }],
      [sum(of('map')), mapBoard], [sum(next ? of('word') : IDS.filter(function (i) { return ALL[i].k === 'word'; })), function () { return wordBoard(s); }]].sort(function (a, b) { return b[0] - a[0]; });
    return opts[0][0] ? opts[0][1]() : s.n % 2 ? extraBoard(s) : quizBoard(s, seen, 'Keep it sharp');
  }
  // Three rows, the least sure facts, at their hardest step: bonus rounds and tired stops.
  function short(s, seen) {
    var b = landBoard(s, seen.length > 27 && Math.random() < 0.5), o = top1(s, b.rows.map(function (r) { return r.id; })).slice(0, 3);
    b.rows = b.rows.filter(function (r) { return o.indexOf(r.id) >= 0; }); b.id = 'short'; return b;
  }
  // First try only. Moves each fact on its ladder and books when it comes back.
  function save(board, wrongIds, got) {
    var s = load(), d = day(); s.n++;
    s.last = board.plan ? 'page' : 'fix';
    if (board.plan) s.step = (s.step || 0) + (board.id === 'test' && !wrongIds.length ? 2 : 1); // all right cold: no need for the clues
    if (board.extra) s.x = (s.x || 0) + 1;
    board.rows.forEach(function (r) {
      if (board.extra) { s.log.push([Date.now(), r.id, 0, wrongIds.indexOf(r.id) < 0 ? 1 : 0, (got || {})[r.id] || '']); return; }
      var x = s.f[r.id] = st(s, r.id), top = ALL[r.id].top, ok = wrongIds.indexOf(r.id) < 0; x.seen++;
      s.log.push([Date.now(), r.id, r.form, ok ? 1 : 0, ok ? '' : (got || {})[r.id] || '']);
      if (!r.form) return;                                                        // the clue board teaches, it does not score
      if (!ok) { x.miss = (x.miss || 0) + 1; x.lv = Math.max(0, x.lv - 1); x.bad = 2; x.m = 0; x.stop = s.n; x.day = 0; return; }
      x.okDay = d;
      if (x.bad) { x.bad--; if (x.bad) { x.stop = s.n + 1; return; } }              // a miss must come right twice
      if (x.lv === top) { if (d > x.topDay) { x.m = 1; x.day = d + 2; } }
      else if (r.form > x.lv) { x.lv++; if (x.lv === top) x.topDay = d; }
      if (x.lv === top) { if (!x.m) x.day = x.topDay + 1; } else x.stop = s.n + (x.lv === 1 ? 3 : 8);
    });
    s.log = s.log.slice(-600); put(s);
  }
  // pct: steps climbed plus "right on a later day", over everything on the test. known: right the last time it was asked.
  function ready() {
    var s = load(), a = 0, b = 0, m = 0, k = 0, weak = [];
    IDS.forEach(function (i) { var x = st(s, i), t = ALL[i].top; a += x.lv + (x.m ? 1 : 0); b += t + 1; if (x.m) m++; if (x.seen && x.bad !== 2) k++; if (x.bad) weak.push(i); });
    return { pct: Math.floor(100 * a / b), mastered: m, known: k, step: s.step || 0, steps: PLAN.length, of: IDS.length, weak: weak, stops: s.n };
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  // Draws a board in `el`. cb.first(rows with .got) after the first check; cb.done(tries) when he gets it all right (or after 3 tries).
  function play(el, board, cb) {
    if (board.tour) { board.tour = false; return root.Quiz.tour(el, cb, function () { play(el, board, cb); }); }
    if (board.quiz) return root.Quiz.play(el, board, cb);
    var tries = 0, rows, rights, got, sel, checked;
    function deal() { rows = board.keep ? board.rows : shuffle(board.rows); rights = shuffle(board.rows.map(function (r) { return r.right; })); got = {}; checked = false; sel = rows[0].id; draw(); }
    function firstOpen() { var o = rows.filter(function (r) { return !got[r.id]; })[0]; return o ? o.id : null; }
    function draw() {
      var wrong = checked ? rows.filter(function (r) { return got[r.id] !== r.right; }).length : 0;
      el.innerHTML = '<div class="mt">' + board.title + '</div><div class="ms">' + (checked ? (rows.length - wrong) + ' of ' + rows.length + ' right' :
        tries ? 'Do the ones you are SURE of first. If two need the same one, check both.' : 'Each one is used only once. Click left, then right.') + '</div>' +
        '<div class="mg' + (checked ? ' one' : '') + (board.pic ? ' map' : '') + '">' + (board.pic || '') + '<div>' + rows.map(function (r) {
          var g = got[r.id], c = checked ? (g === r.right ? 'ok' : 'no') : sel === r.id ? 'sel' : '';
          return '<button class="mb ' + c + '" data-l="' + r.id + '"><span>' + esc(r.left) + '</span>' + (g ? '<i>' + (checked && g !== r.right ? '✗ ' : checked ? '✓ ' : '') + esc(g) + '</i>' : '') +
            (checked && g !== r.right ? '<em>→ <b>' + esc(r.right) + '</b>. ' + esc(r.why) + '</em>' : '') + '</button>'; }).join('') + '</div>' +
        (checked ? '' : '<div>' + rights.map(function (x, n) { var u = rows.some(function (r) { return got[r.id] === x; }); return '<button class="mb r' + (u ? ' used' : '') + '" data-r="' + n + '">' + (board.pic || !root.Quiz ? '' : root.Quiz.thumb(x)) + esc(x) + '</button>'; }).join('') + '</div>') + '</div>' +
        '<button class="mgo"' + (!checked && firstOpen() ? ' disabled' : '') + '>' + (!checked ? 'Check' : wrong && tries < 3 ? 'Got it. Do it again' : 'Go!') + '</button>';
      el.querySelector('.mgo').onclick = function () {
        if (checked) { if (wrong && tries < 3) deal(); else cb.done(tries, !wrong); return; }
        checked = true; tries++;
        var bad = rows.filter(function (r) { return got[r.id] !== r.right; }).map(function (r) { return r.id; });
        if (cb.first && tries === 1) cb.first(rows.map(function (r) { return { id: r.id, left: r.left, right: r.right, got: got[r.id], ok: got[r.id] === r.right }; }), bad);
        draw();
        if (!bad.length) { el.querySelector('.mgo').disabled = true; setTimeout(function () { cb.done(tries, true); }, 900); }
      };
      if (checked) return;
      el.querySelectorAll('[data-l]').forEach(function (b) { b.onclick = function () { sel = b.dataset.l; delete got[sel]; draw(); }; });
      el.querySelectorAll('[data-r]').forEach(function (b) { b.onclick = function () {
        if (!sel) return; var x = rights[b.dataset.r];
        rows.forEach(function (r) { if (got[r.id] === x) delete got[r.id]; });
        got[sel] = x; sel = firstOpen(); draw(); }; });
    }
    deal();
  }
  root.Match = { on: function () { return !!(root.__LEARN || {}).match; }, pick: pick, save: save, play: play, ready: ready, same: same, landIn: landIn, _map: MAP, _why: WHY, _pages: PAGES, _lands: L, _all: ALL, _load: load, _need: function (id) { return need(load(), id); } };
})(typeof window !== 'undefined' ? window : globalThis);
