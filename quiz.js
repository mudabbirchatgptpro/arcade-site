/* One-at-a-time questions and the picture tour for the stop screen. match.js decides WHAT to ask; this draws it.
 * Types: mc (choose), map (click the land), lit (name the lit-up land), fill (type it), hoot (explain it to Hoot).
 * A miss shows the answer and its clue, and that question comes back at the end of the same quiz. Colors match the study guide map.
 */
(function () {
  'use strict';
  var M = window.Match, L = M._lands, MAP = M._map, KEYS = ['nw', 'pl', 'ci', 'sw', 'gp', 'ew', 'se'];
  var COLOR = { nw: '#b79be0', pl: '#b9d08b', ci: '#3fa796', sw: '#e8963e', gp: '#a98467', ew: '#e6c65c', se: '#b5566b' };
  var TOUR = { // clues in pictures, what they made there, the one line to remember
    nw: [['🌧️', 'rain'], ['🌲', 'giant cedars'], ['🐟', 'salmon'], 'cedar house with totem poles · cedar-bark cape · fish trap', 'See cedar? Think Northwest Coast.'],
    pl: [['❄️', 'freezing winters'], ['🏔️', 'no ocean'], ['🌱', 'wild roots'], 'underground house · digging stick · grass basket hat', 'Digging roots, or a house in the ground? Think Plateau.'],
    ci: [['🌊', 'ocean'], ['🐚', 'shells'], ['🌲', 'redwoods'], 'redwood cone house · clamshell necklace · grass basket with shells', 'Shells or redwood? Think California-Intermountain.'],
    sw: [['☀️', 'hot desert'], ['🧱', 'clay'], ['🌵', 'few trees'], 'adobe pueblo · clay pot · cotton dress', 'Clay or adobe? Think Southwest.'],
    gp: [['🌾', 'open grass'], ['🦬', 'buffalo herds'], ['🏕️', 'always moving'], 'tepee · buffalo-hide blanket · buffalo-hide shield', 'Buffalo? Think Great Plains.'],
    ew: [['🌳', 'birch forests'], ['🦃', 'wild turkeys'], ['🛶', 'lakes'], 'birch-bark wigwam · birch-bark canoe · turkey-feather cape', 'Birch bark? Think Eastern Woodlands.'],
    se: [['🐊', 'hot swamps'], ['🌴', 'palm trees'], ['🌿', 'sharp sawgrass'], 'palm-leaf chickee · deerskin leggings · cypress canoe', 'Swamp, palm or sawgrass? Think Southeast.'] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function up(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  // on: lands in color (others gray). label: lands with their name on.
  function map(on, label, cls) {
    return '<svg class="qmap ' + (cls || '') + '" viewBox="70 45 870 510">' + KEYS.map(function (r) { return '<polygon data-m="' + r + '" points="' + MAP[r][0] + '" style="fill:' + (on.indexOf(r) >= 0 ? COLOR[r] : '#333c6b') + '"/>'; }).join('') +
      label.map(function (r) { var w = L[r].split(/[ -]/), x = MAP[r][1], y = MAP[r][2]; return '<text class="ql" x="' + x + '" y="' + y + '">' + w.map(function (t, i) { return '<tspan x="' + x + '" dy="' + (i ? 26 : 0) + '">' + t + '</tspan>'; }).join('') + '</text>'; }).join('') + '</svg>';
  }
  function keyOf(text) { return KEYS.filter(function (r) { return text === L[r] || text.slice(-L[r].length - 2) === '= ' + L[r]; })[0]; }
  function thumb(text) { var k = keyOf(text); return k ? map([k], [], 'qth') : ''; }

  function tour(el, cb, then) {
    var at = 0, t0 = Date.now();
    function draw() {
      var r = KEYS[at], t = TOUR[r], seen = KEYS.slice(0, at + 1);
      el.innerHTML = '<div class="mt">Quick tour: the seven lands</div><div class="ms">Each land gave people different things. Find the CLUE and you find the land.</div>' +
        '<div class="qtour">' + map(seen, seen, 'big') + '<div class="qland" style="border-color:' + COLOR[r] + '"><h2 style="color:' + COLOR[r] + '">' + L[r] + '</h2>' +
        '<div class="qpics">' + t.slice(0, 3).map(function (c) { return '<div><b>' + c[0] + '</b>' + c[1] + '</div>'; }).join('') + '</div><p>They made: ' + t[3].split(' · ').map(esc).join(', ') + '.</p><p class="qkey">' + t[4] + '</p></div></div>' +
        '<button class="mgo">' + (at < 6 ? 'Next land (' + (at + 1) + ' of 7)' : 'Now the test question') + '</button>';
      if (cb.say) cb.say(L[r] + '. ' + t[4]);
      el.querySelector('polygon[data-m="' + r + '"]').classList.add('now');
      el.querySelector('.mgo').onclick = function () { if (at < 6) { at++; draw(); } else { if (cb.toured) cb.toured(Date.now() - t0); then(); } };
    }
    draw();
  }

  function play(el, board, cb) {
    var queue = board.rows.slice(), total = queue.length, first = [], bad = [], tries = {}, r, told = false, t0 = Date.now();
    function ask() {
      if (!queue.length) return cb.done(1, !bad.length);
      r = queue.shift(); tries[r.id] = (tries[r.id] || 0) + 1; told = false;
      if (cb.show) cb.show(r, tries[r.id] > 1);
      draw();
    }
    function draw() {
      var dots = board.rows.map(function (x) { var f = first.filter(function (y) { return y.id === x.id; })[0]; return '<i class="' + (f ? (f.ok ? 'ok' : 'no') : x === r ? 'now' : '') + '"></i>'; }).join('');
      var body = r.type === 'mc' || r.type === 'lit' ? (r.type === 'lit' ? map([r.land], [], 'mid') : '') + '<div class="qopts">' + r.opts.map(function (o, i) { return '<button class="mb qo" data-o="' + i + '">' + (r.type === 'lit' ? '' : thumb(o)) + '<span>' + esc(up(o)) + '</span></button>'; }).join('') + '</div>' :
        r.type === 'map' ? map(KEYS, [], 'mid click') :
        '<form class="qform"><input class="qin' + (r.type === 'hoot' ? ' long' : '') + '" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="200" placeholder="' + (r.type === 'hoot' ? 'It goes in the ... because ...' : 'Type it') + '"><button class="mgo">' + (r.type === 'hoot' ? 'Tell Hoot' : 'Check') + '</button></form>';
      el.innerHTML = '<div class="qtop"><span>' + board.title + '</span><span class="qdots">' + dots + '</span></div>' +
        (r.type === 'hoot' ? '<div class="qhoot"><b>🦉</b><div>' + esc(r.left) + '</div></div>' : (r.ask ? '<div class="ms">' + esc(r.ask) + '</div>' : '') + (r.left ? '<div class="qq">' + esc(up(r.left)) + '</div>' : '')) + body + '<div class="qfb"></div>';
      el.querySelectorAll('[data-o]').forEach(function (b) { b.onclick = function () { answer(r.opts[b.dataset.o], r.opts[b.dataset.o] === r.right, b); }; });
      if (r.type === 'map') el.querySelectorAll('polygon').forEach(function (g) { g.onclick = function () { answer(L[g.dataset.m], g.dataset.m === r.land, g); }; });
      var f = el.querySelector('.qform'); if (!f) return;
      var inp = f.querySelector('.qin'); inp.focus(); inp.onkeydown = function (e) { e.stopPropagation(); };
      f.onsubmit = function (e) {
        e.preventDefault(); if (told) return; var v = inp.value.trim(); if (!v) return;
        if (r.type === 'fill') { var ok = M.same(r, v); if (!ok && r.land && M.landIn(v) === '' && !r.nudge) { r.nudge = true; note('Type the NAME of the land.'); return; } if (ok === null) { note(M.landIn(v) === null ? 'Which one? Type the whole name again.' : 'Type the whole answer.'); return; } return answer(v, ok); }
        var land = M.landIn(v); if (land === null || (land === '' && !r.nudge)) { r.nudge = true; note('Say which land it goes in, and the clue.'); return; }
        if (land !== r.land) return answer(v, false);
        f.querySelector('.mgo').disabled = true; note('🦉 thinking...');
        var mine = r; Promise.resolve(cb.hoot ? cb.hoot(r, v) : null).then(function (h) { // the land decides the score; Hoot only answers his reason
          if (r !== mine) return; h = h || { yes: true, say: r.why };
          if (!h.yes && !r.again) { r.again = true; f.querySelector('.mgo').disabled = false; note('🦉 ' + h.say); inp.focus(); return; }
          answer(v, true, null, '🦉 ' + h.say);
        });
      };
    }
    function note(t) { el.querySelector('.qfb').textContent = t; }
    function answer(got, ok, node, say) {
      if (told) return; told = true;
      if (tries[r.id] === 1) { first.push({ id: r.id, left: r.thing || r.left || r.ask, right: r.right, got: got, ok: ok, type: r.type }); if (!ok) bad.push(r.id); }
      if (!ok && tries[r.id] < 3) queue.push(r);
      if (node) node.classList.add(ok ? 'ok' : 'no');
      if (r.type === 'map') el.querySelector('.qmap').outerHTML = map([r.land], [r.land].concat(ok ? [] : KEYS.filter(function (k) { return L[k] === got; })), 'mid');
      if (r.type === 'mc' || r.type === 'lit') el.querySelectorAll('[data-o]').forEach(function (b) { b.disabled = true; if (r.opts[b.dataset.o] === r.right) b.classList.add('ok'); });
      if (r.type === 'fill' || r.type === 'hoot') el.querySelector('.qform').style.display = 'none';
      if (cb.show) cb.show(r, true);
      el.querySelector('.qfb').innerHTML = '<div class="' + (ok ? 'good' : 'bad') + '">' + (ok ? '✓ ' : '✗ ') + (ok && r.type !== 'fill' ? '' : '<b>' + esc(up(r.right)) + '</b>. ') + esc(say || r.why) + '</div>' + '<button class="mgo">' + (ok ? 'Next' : 'Got it') + '</button>';
      var b = el.querySelector('.qfb .mgo'), gone = false, go = function () { if (gone) return; gone = true; ask(); };
      b.onclick = go; b.focus();
      if (first.length === total && !board.saved) { board.saved = true; if (cb.first) cb.first(first, bad); }
      if (ok && !say) setTimeout(go, 1800);
    }
    ask();
  }
  window.Quiz = { play: play, tour: tour, thumb: thumb };
})();
