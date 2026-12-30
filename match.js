/* Matching boards for the stop screen (2026-12-30), used while learning.js has `match: true`.
 * The class study guide pages (Unit 1 Lesson 3): 7 homes, 7 clothing, 7 tools, each land used ONCE per page. Same format as the
 * test's matching questions. One board per stop. The three pages come first, each until it is right on the first try that day;
 * then a word board; then mixed boards (one artifact per land from all 21). A miss: he sees the fix, then redoes the whole board.
 * Answers: the test key puts deerskin leggings in the Southeast, so (each land once) the turkey-feather cape is Eastern Woodlands.
 */
(function (root) {
  'use strict';
  var L = { nw: 'Northwest Coast', pl: 'Plateau', ci: 'California-Intermountain', sw: 'Southwest', gp: 'Great Plains', ew: 'Eastern Woodlands', se: 'Southeast' };
  var PAGES = {
    h: { t: 'Match each HOME to its land', i: {
      se: ['palm-leaf chickee built on platform', 'Palm trees, and a floor above the swamp.'], gp: ['buffalo-skin teepee', 'Buffalo herds. It packs up fast to follow them.'],
      ew: ['birch-bark wigwam', 'Birch trees fill these forests.'], ci: ['cone-shaped redwood house', 'Redwoods grow in California.'],
      pl: ['underground winter house', 'The earth keeps it warm in freezing winters.'], nw: ['wood house with cedar totem poles', 'Giant cedars grow in the rain.'],
      sw: ['adobe pueblo apartments', 'Adobe is sun-dried clay. Dry land, few trees.'] } },
    c: { t: 'Match each piece of CLOTHING to its land', i: {
      nw: ['waterproof cedar-bark cape', 'Cedar again, and it keeps the rain off.'], pl: ['woven-grass basket hat', 'Inland and grassy. No ocean, so not the clamshells.'],
      ew: ['turkey-feather ceremonial cape', 'Wild turkeys live in these forests.'], gp: ['buffalo-hide blanket', 'Buffalo means Great Plains.'],
      ci: ['clamshell necklace', 'Clams come from the ocean.'], sw: ['woven cotton dress', 'Desert farmers grew cotton.'],
      se: ['deerskin leggings', 'They stopped sharp sawgrass cutting legs in Florida.'] } },
    t: { t: 'Match each TOOL to its land', i: {
      ci: ['grass basket with shells, beads, and feathers', 'Shells come from the ocean.'], sw: ['clay pot', 'Clay land: adobe homes and clay pots.'],
      pl: ['wood-handled tool for digging roots', 'Plateau people dug wild roots.'], nw: ['cedar-bark fish trap', 'Cedar bark, and rivers full of salmon.'],
      gp: ['buffalo-hide shield', 'Buffalo means Great Plains.'], se: ['cypress dugout canoe', 'Cypress trees grow in swamps.'],
      ew: ['birch-bark canoe', 'Birch forests, lakes and rivers.'] } },
  };
  var WORDS = [ // id, word, meaning, fix
    ['pueblo', 'pueblo', 'apartments of stone and adobe', 'A pueblo is a building.'], ['mesa', 'mesa', 'hill with a flat top and steep sides', 'A mesa is land, not a building.'],
    ['nomadic', 'nomadic', 'moving from place to place', 'Plains hunters followed the buffalo.'], ['artifact', 'artifact', 'object people made and used', 'Pots, tools and clothes are artifacts.'],
    ['sawgrass', 'sawgrass', 'why Seminoles wore leggings', 'It is sharp. Florida is not cold.'], ['wigwam', 'wigwam', 'home of small trees and birch bark', 'Birch means Eastern Woodlands.']];
  var KEY = 'pa_match_v1';
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function day() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function shuffle(a) { a = a.slice(); for (var i = a.length; i > 1;) { var j = Math.floor(Math.random() * i--), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // rows: { id, left, right, why }
  function row(p, r) { return { id: p + '-' + r, left: PAGES[p].i[r][0], right: L[r], why: PAGES[p].i[r][1] }; }
  function page(p) { return { id: p, title: PAGES[p].t, rows: Object.keys(L).map(function (r) { return row(p, r); }) }; }
  function mixed(small) {
    var miss = load().miss || {}, lands = shuffle(Object.keys(L));
    var rows = lands.map(function (r) { // the item he missed most in each land comes first
      return shuffle(['h', 'c', 't']).map(function (p) { return row(p, r); }).sort(function (a, b) { return (miss[b.id] || 0) - (miss[a.id] || 0); })[0]; });
    if (small) rows = rows.sort(function (a, b) { return (miss[b.id] || 0) - (miss[a.id] || 0); }).slice(0, 3);
    return { id: small ? 'mini' : 'mixed', title: 'Match each ARTIFACT to its land', rows: rows };
  }
  function pick(small) {
    if (small) return mixed(true);
    var clean = load().clean || {}, d = day(), todo = ['h', 'c', 't', 'words'].filter(function (b) { return clean[b] !== d; });
    if (!todo.length) return mixed(false);
    if (todo[0] === 'words') return { id: 'words', title: 'Match each WORD to its meaning', rows: WORDS.map(function (w) { return { id: 'w-' + w[0], left: w[1], right: w[2], why: w[3] }; }) };
    return page(todo[0]);
  }
  function save(board, wrongIds) { // first try only
    var s = load(); s.clean = s.clean || {}; s.miss = s.miss || {};
    board.rows.forEach(function (r) { if (wrongIds.indexOf(r.id) >= 0) s.miss[r.id] = (s.miss[r.id] || 0) + 1; else if (s.miss[r.id]) s.miss[r.id]--; });
    if (!wrongIds.length) s.clean[board.id] = day();
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  // Draws a board in `el`. cb.first(rows with .got) after the first check; cb.done(tries) when he gets it all right (or after 3 tries).
  function play(el, board, cb) {
    var tries = 0, rows, rights, got, sel, checked;
    function deal() { rows = shuffle(board.rows); rights = shuffle(board.rows.map(function (r) { return r.right; })); got = {}; checked = false; sel = rows[0].id; draw(); }
    function firstOpen() { var o = rows.filter(function (r) { return !got[r.id]; })[0]; return o ? o.id : null; }
    function draw() {
      var wrong = checked ? rows.filter(function (r) { return got[r.id] !== r.right; }).length : 0;
      el.innerHTML = '<div class="mt">' + board.title + '</div><div class="ms">' + (checked ? (rows.length - wrong) + ' of ' + rows.length + ' right' :
        tries ? 'Do the ones you are SURE of first. If two need the same one, check both.' : 'Each one is used only once. Click left, then right.') + '</div>' +
        '<div class="mg' + (checked ? ' one' : '') + '"><div>' + rows.map(function (r) {
          var g = got[r.id], c = checked ? (g === r.right ? 'ok' : 'no') : sel === r.id ? 'sel' : '';
          return '<button class="mb ' + c + '" data-l="' + r.id + '"><span>' + esc(r.left) + '</span>' + (g ? '<i>' + (checked && g !== r.right ? '✗ ' : checked ? '✓ ' : '') + esc(g) + '</i>' : '') +
            (checked && g !== r.right ? '<em>→ <b>' + esc(r.right) + '</b>. ' + esc(r.why) + '</em>' : '') + '</button>'; }).join('') + '</div>' +
        (checked ? '' : '<div>' + rights.map(function (x, n) { var u = rows.some(function (r) { return got[r.id] === x; }); return '<button class="mb r' + (u ? ' used' : '') + '" data-r="' + n + '">' + esc(x) + '</button>'; }).join('') + '</div>') + '</div>' +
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
  root.Match = { on: function () { return !!(root.__LEARN || {}).match; }, pick: pick, save: save, play: play, _pages: PAGES, _lands: L };
})(window);
