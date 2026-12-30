/* Fuel stop: ignition + pit stop (redesign 2026-11-22). Replaces /overlay/ when the manifest
 * points ui.overlay here.
 *   break=1  -> pit stop: the game paused because about a minute of play went by.
 *   else     -> ignition: a game is starting.
 * Play costs fuel and fuel comes only from typed answers (fast fact +20 s, slow +10 s, school item +30/40 s, wrong 0).
 * Either way he types until the tank holds the next minute (the tank holds no more); if it already does, the
 * stop is a one-second "tank ok" and the game carries on. Nothing opens with time; Enter is
 * required; a miss shows the fact and its pattern, he types it once, and it earns nothing.
 * The "start game" button only appears after the tank is full (and only if the shell says
 * the game is stuck).
 */
(function () {
  'use strict';
  var E = window.FactEngine;
  var qs = new URLSearchParams(location.search);
  var gameKey = qs.get('game') || 'unknown';
  var player = qs.get('player') || 'parker';
  var isBreak = qs.get('break') === '1';
  var surface = isBreak ? 'pit' : 'ignition';
  var ov = window.arcadeOverlay || null;
  var NEED = E.FUEL.CHUNK;

  var $ = function (id) { return document.getElementById(id); };
  var $card = $('card'), $fact = $('fact'), $ans = $('ans'), $hint = $('hint'), $sub = $('sub'),
      $label = $('label'), $go = $('go'), $root = $('root');

  var startFuel = E.fuelDrain();      // burn the play since the last stop
  var typed = 0, right = 0;
  var cur = null, shownAt = 0, firstKeyAt = null, backspace = false;
  var copyMode = false;      // after a miss: type the shown answer to continue
  var inputMode = 'num', copiesLeft = 0, guide = null;
  // Gretchen (2026-11-22): 5 quick math facts right before he continues, every stop and every game start.
  // Quitting a stop does not dodge it: an unfinished stop carries over (missing facts + 3) and its boss comes back.
  var OWED = null; try { OWED = JSON.parse(localStorage.getItem('pa_open_stop') || 'null'); } catch (e) {}
  if (OWED && Date.now() - OWED.at > 3 * 3600000) OWED = null; // a stop left open hours ago (laptop closed) is forgiven
  var FACTS_REQ = 5 + (OWED ? Math.min(8, Math.max(0, 5 - (OWED.right || 0)) + 3) : 0), factsRight = 0, schoolCount = 0, stopStart = Date.now(), fiveAt = null, clockT = null;
  function done() { return SCHOOL_ONLY ? solved >= Q_MIN && (E.fuelMs() >= NEED || solved >= Q_CAP) : E.fuelMs() >= NEED && factsRight >= FACTS_REQ; }
  function markOpen() { try { localStorage.setItem('pa_open_stop', JSON.stringify({ at: Date.now(), right: factsRight, boss: cur && cur.school ? cur.skill : (OWED && OWED.boss) || null })); } catch (e) {} }
  if (OWED && OWED.boss && window.School) { window.School.queue(OWED.boss); }
  var gain = 0; // how many more facts he has right after this stop
  function clock() {
    if (loadingPractice || leaving) return;
    var secs = Math.floor((Date.now() - stopStart) / 1000);
    if (SCHOOL_ONLY && window.Match && window.Match.on()) { var rd = window.Match.ready(); $('factline').innerHTML = (rd.step < rd.steps ? '🎯 Mission <b>' + (rd.step + 1) + '</b> of ' + rd.steps + ' · ' : '🏆 ') + 'got right <b>' + rd.known + '</b> of ' + rd.of + (gain > 0 ? ' <b>▲' + gain + '</b>' : '') + (rd.mastered ? ' · locked in <b>' + rd.mastered + '</b>' : ''); return; }
    if (SCHOOL_ONLY) { $('factline').innerHTML = '⚔️ Boss questions <b>' + solved + '</b>' + (solved < Q_MIN ? ' of at least ' + Q_MIN : '') + ' · ' + secs + ' s'; return; }
    $('factline').innerHTML = '🔢 Facts <b>' + Math.min(factsRight, FACTS_REQ) + ' / ' + FACTS_REQ + '</b>' + (fiveAt ? ' · done in ' + Math.round((fiveAt - stopStart) / 1000) + ' s' : ' · ' + secs + ' s');
  }
  var busy = false, finishedFacts = false, gameReady = false, gameStuck = false, leaving = false;

  function log(type, payload) {
    if (window.arcadeLog) window.arcadeLog.event(type, payload || {}, { game_key: gameKey });
  }
  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  function gauge(earned) {
    var ms = E.fuelMs();
    $('tankfill').style.width = Math.min(100, 100 * ms / NEED) + '%';
    $('tankms').textContent = E.fmtFuel(ms);
    $('tankneed').textContent = E.fmtFuel(NEED);
    $('earn').textContent = earned > 0 ? '+' + Math.round(earned / 1000) + ' s' : earned < 0 ? Math.round(earned / 1000) + ' s' : (loadingPractice || E.fuelMs() >= NEED ? '⚡ full' : '');
    $('rates').textContent = window.Match && window.Match.on() ? '' : SCHOOL_ONLY ? 'first try +' + Math.round(NEED / (LC.stopMin || 2) / 1000) + ' · help +' + Math.round(NEED / (LC.stopMin || 2) / 2000) : 'fast ⚡+' + E.FUEL.FAST / 1000 + ' · slow +' + E.FUEL.SLOW / 1000;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function setMode(mode) {
    inputMode = mode;
    $ans.setAttribute('inputmode', mode === 'text' ? 'text' : 'decimal');
    $ans.maxLength = mode === 'num' && cur && !cur.school ? 6 : 24;
    $ans.style.width = mode === 'num' && cur && !cur.school ? '220px' : '360px';
  }

  // One school item opens a stop when it comes up (what class is on, spelling, sentences);
  // facts stay the main diet until they are fluent (Gretchen's first priority).
  // Each card is a school item with probability pSchool (rises as facts get fluent); while the game is
  // loading after he is charged, mostly school items: the wait is learning time, and it earns nothing.
  var schoolFirst = qs.get('school') === '1' || !!(OWED && OWED.boss); // testing, or the boss he walked away from
  var LC = window.__LEARN || {};
  var pSchool = window.School ? Math.min(0.85, (LC.bossShare || 0.25) + 0.6 * E.counts().fluent / Math.max(1, E.counts().total)) : 0;
  var BOSS_MAX = LC.bossPerStop || 1;
  // Mudaber 2026-12-06: learning.js facts = false -> no quick facts (4 × 9). Every card is a school question and the tank
  // fills only from those: right on the first try fills at least half the tank, after the one guided step half of that,
  // copied nothing. So two first-try answers end a stop, each miss adds a question, and Q_CAP ends it whatever happens
  // (the tank is topped up then, so a stuck stop still ends).
  var SCHOOL_ONLY = LC.facts === false && !!window.School, solved = 0, askedSkills = {}, heavyAsked = false;
  var TWICE = LC.twicePerStop || {};                                         // skills that may come twice in one stop (the lands before the test)
  if (SCHOOL_ONLY && E.fuelMs() < 0) E.fuelGive(-E.fuelMs());                // play past empty is not a debt when every question is a school one
  function payMs(it) { return SCHOOL_ONLY && !it.micro ? Math.max(it.value * 1000, NEED / (LC.stopMin || 2)) : it.value * 1000; }
  var HEAVY = { 'dec-mul': 1, 'long-div': 1, 'dec-div': 1, 'rem-word': 1 }; // worked on paper: one per stop at most, none at a game start
  var Q_MIN = (LC.stopMin || 2) + (OWED ? 1 : 0), Q_CAP = Math.max(Q_MIN, LC.stopMax || 4); // a stop he quit costs one more question
  function avoidNow() { var a = {}, k; for (k in askedSkills) if (askedSkills[k] >= (TWICE[k] ? 2 : 1)) a[k] = 1; if (heavyAsked || flowEasy || !isBreak) for (k in HEAVY) a[k] = 1; return a; }
  function schoolSolved(delay) { // he reached the right answer on a school question (first try, after the step, or by copying)
    if (!loadingPractice) { solved++; clock(); }
    if (done() && !loadingPractice) setTimeout(factsDone, delay); else setTimeout(next, delay);
  }
  var JUNK_COST = 20000, junkCount = 0, junkTotal = 0, factMs = 0, cardIndex = 0, itemJunked = false, nearTried = false, extraFacts = 0;
  // Flow guard: keep him in flow. After 2 long stops in a row (over 90 s), a quit, or 25 min of play in a session,
  // the next 2 stops are facts only (quick wins), then bosses come back.
  var FLOW = null; try { FLOW = JSON.parse(localStorage.getItem('pa_flow') || 'null'); } catch (e) {}
  var nowT = Date.now();
  if (!FLOW || nowT - (FLOW.last || 0) > 15 * 60000) FLOW = { start: nowT, last: nowT, long: 0, easy: 0, longBreakGiven: false };
  FLOW.last = nowT;
  if (OWED && !SCHOOL_ONLY) FLOW.easy = Math.max(FLOW.easy, 1);                                     // just quit a stop: no boss now
  if (!FLOW.longBreakGiven && nowT - FLOW.start > 25 * 60000) { FLOW.easy = Math.max(FLOW.easy, 2); FLOW.longBreakGiven = true; }
  var flowEasy = FLOW.easy > 0; if (flowEasy) { BOSS_MAX = 0; FLOW.easy--; }
  if (SCHOOL_ONLY && flowEasy) { Q_MIN = 1; Q_CAP = 1; }                             // flow guard, no facts: one quick question
  // At most one boss in three stops (learning.js bossEvery), so a stop is usually 5 quick facts (about 15 s).
  FLOW.since = (FLOW.since == null ? 2 : FLOW.since); var bossTurn = schoolFirst || FLOW.since >= (LC.bossEvery || 3) - 1;
  function saveFlow() { try { localStorage.setItem('pa_flow', JSON.stringify(FLOW)); } catch (e) {} }
  saveFlow();
  try { if (isBreak && localStorage.getItem('pa_boss_free') === '1') { localStorage.removeItem('pa_boss_free'); BOSS_MAX = 0; } } catch (e) {} // won the last boss
  var loadingPractice = false;

  function next() {
    guide = null; copyMode = false; itemJunked = false; nearTried = false; copiesLeft = 0; firstKeyAt = null; backspace = false; busy = false;
    $card.className = 'card';
    $ans.value = '';
    $hint.className = 'hint';
    cardIndex++;
    if (SCHOOL_ONLY && window.Match && window.Match.on()) return nextBoard();
    if (window.School && (SCHOOL_ONLY || schoolFirst || (loadingPractice ? Math.random() < 0.8 : (schoolCount < BOSS_MAX && bossTurn && cardIndex <= 3 && Math.random() < pSchool)))) {
      if (!loadingPractice) schoolCount++;
      schoolFirst = false;
      cur = window.School.next(SCHOOL_ONLY && !loadingPractice ? { avoid: avoidNow() } : undefined); cur.school = true;
      if (SCHOOL_ONLY && !loadingPractice) { askedSkills[cur.skill] = (askedSkills[cur.skill] || 0) + 1; if (HEAVY[cur.skill]) heavyAsked = true; }
      $fact.className = 'fact' + (cur.long || cur.q.length > 22 ? ' long' : cur.q.length > 12 ? ' mid' : '');
      $fact.innerHTML = (cur.pic || '') + esc(cur.q) + (cur.long || cur.mode === 'text' ? '' : ' <span class="eq">=</span>') + (cur.sub ? '<div class="ask">' + esc(cur.sub) + '</div>' : '') +
        (cur.say ? '<div><button id="sayit" class="sayit">🔊 Hear the word</button></div>' : '');
      if (cur.say) sayWord();
      $hint.textContent = (cur.hint ? cur.hint + ' · ' : '') + (loadingPractice ? '⚔️ Bonus boss while it loads' : '⚔️ Boss · win +' + Math.round(payMs(cur) / 1000) + ' s' + (cur.penalty ? ' · lose -' + cur.penalty + ' s' : '')) + ' · Enter';
      setMode(cur.mode);
    } else {
      cur = E.pick(); cur.school = false;
      $fact.className = 'fact';
      $fact.innerHTML = cur.q + ' <span class="eq">=</span>';
      $hint.textContent = 'Type it + Enter';
      setMode('num');
    }
    shownAt = performance.now();
    window.__pitCur = cur; // read by the automated tests only
    hootReset();
    if (window.HootVoice) window.HootVoice.screen();
    if (cur.school && !loadingPractice) markOpen();
    $ans.focus();
  }


  // Matching boards (match.js): one board is the whole stop. Right on the first try fills the tank; after a miss he redoes
  // the board and factsDone tops the tank up. Each artifact is recorded once, from the first try.
  function nextBoard() {
    var bonus = loadingPractice, t0 = performance.now(), rd0 = window.Match.ready(), board = window.Match.pick(bonus || (flowEasy && rd0.step >= rd0.steps)); // no short boards during the first session
    cur = { school: true, skill: 'lands', q: board.title, sub: 'Each one is used only once. On the left: ' + board.rows.map(function (r) { return r.left; }).join('; '), ans: '', mode: 'text', steps: [], id: 'match-' + board.id };
    // What Hoot knows: the whole board, or just the one question on screen in a quiz.
    function tell(rows, tried) {
      var kind = rows[0].id.charAt(0), isMap = kind === 'm' && !board.quiz;
      cur.tried = tried;
      cur.gloss = kind === 'w' ? 'Do the words you know first. For the others ask: is it LAND, a BUILDING, a PLANT, an ANIMAL, or a way of living?' :
        kind === 'm' ? 'Start with the lands that touch an ocean. Then fill in the middle.' : GLOSS.lands;
      cur.notes = rows.map(function (r) { return (isMap ? r.right : r.thing || r.left || r.ask) + ': ' + r.why + (isMap ? ' (letter ' + r.left + ')' : ' (answer: ' + r.right + ')'); }).join(' | ');
      if (board.quiz) { cur.q = (rows[0].ask + ' ' + rows[0].left).trim(); cur.sub = rows[0].opts ? 'Choices: ' + rows[0].opts.join('; ') : ''; }
    }
    tell(board.quiz ? [board.rows[0]] : board.rows, false);
    window.__pitCur = cur; shownAt = t0;
    $card.className = 'card match'; $fact.className = 'fact';
    $hint.textContent = bonus ? '⚔️ Bonus while it loads' : '⚔️ All right on the first try = full power';
    hootReset(); if (window.HootVoice) window.HootVoice.screen();
    if (!bonus) { schoolCount++; markOpen(); }
    window.Match.play($fact, board, {
      say: function (t) { hootSpeak(t); },
      toured: function (ms) { t0 = performance.now(); log('learn.tour', { ms: ms }); },
      show: function (r, tried) { if (!tried) hootReset(); tell([r], tried); },
      hoot: hootJudge,
      first: function (rows, bad) {
        if (bonus) return;
        if (!board.quiz) cur.tried = true;                                                        // after the first check Hoot may explain the answers
        var ms = Math.round((performance.now() - t0) / rows.length);
        var got = {}; rows.forEach(function (r) { got[r.id] = r.got; });
        window.Match.save(board, bad, got); var now = window.Match.ready();
        gain = now.known - rd0.known; clock();
        rows.forEach(function (r) {
          typed++; if (r.ok) right++;
          if (board.id === 'clue' || board.extra) return; // not on the test, or teaches only
          window.School.record({ skill: 'lands', key: 'lands:' + r.id, id: 'sch-lands-' + r.id, q: board.title + ': ' + r.left, ans: r.right, level: 1, lvlIndex: 0, lvlCount: 1 }, r.ok, { typed: r.got, totalMs: ms, surface: surface, gameKey: gameKey });
          if (ov && ov.recordAttempt) ov.recordAttempt({ deviceLocalKey: player, attemptId: uuid(), overrideId: null, questionId: 'sch-lands-' + r.id, correct: r.ok, gameKey: gameKey }).catch(function () {});
        });
        log('learn.match', { board: board.id, right: rows.length - bad.length, of: rows.length, missed: bad, types: rows.map(function (r) { return r.type || 'match'; }).join(','), total_ms: Math.round(performance.now() - t0), ready: now.pct, known: now.known, step: now.step, mastered: now.mastered, weak: now.weak });
        $card.classList.add(bad.length ? 'wrong' : 'right');
        if (!bad.length) gauge(E.fuelGive(NEED));
      },
      done: function () { if (leaving) return; if (bonus) return next(); solved++; clock(); factsDone(); },
    });
  }

  // ── Ask Hoot: when he is confused on a boss question. The idea in plain words straight away, then Hoot (AI)
  // explains in kid words and reads it aloud; he can type follow-ups (mic only if learning.js allows it).
  // Hoot never gets the answer, so he cannot give it away.
  var GLOSS = {
    verbals: 'GERUND = a verb + ing used as a THING: "Reading is fun." PARTICIPLE = a verb form that DESCRIBES something: "the barking dog", "the broken vase". INFINITIVE = to + verb: "I want to win."',
    voice: 'ACTIVE: the subject DOES the action ("The dog chased the ball"). PASSIVE: the subject has it done TO it ("The ball was chased by the dog").',
    agreement: 'The verb must match the REAL subject. One thing → is, has, runs. Many → are, have, run. Skip phrases like "of the..." to find the real subject.',
    pronoun: 'I, he, she, we, who DO the action. Me, him, her, us, whom RECEIVE it. Trick: cover the other person and say it alone.',
    fragrun: 'A sentence needs a subject + a verb + a finished thought. FRAGMENT = something is missing. RUN-ON = two sentences jammed together with no period, semicolon, or comma + and/but/so.',
    sentence: 'INDEPENDENT clause = can stand alone. DEPENDENT clause = starts with because, when, although, who, that... and cannot stand alone. Simple = 1 independent. Compound = 2. Complex = 1 + a dependent. Compound-complex = 2 + a dependent.',
    subject: 'The SUBJECT is who or what does the verb. In a command ("Sit down!") it is the hidden "you". "Here" and "there" are never the subject.',
    irregular: 'Some verbs change shape: swim → swam (yesterday) → swum (with has / have / had).',
    spell: 'Break the word into chunks (syllables), say each chunk, and find the ONE tricky part.',
    'dec-mul': 'Multiply as if there were no points. Then count ALL the digits after the points in both numbers and put that many back in the answer.',
    'long-div': 'Divide, multiply, subtract, bring down, repeat. Round the divisor first to guess each digit.',
    'dec-div': 'Dividing a decimal by a whole number: divide as if there were no point, then put the point straight up into the answer. Nothing to share yet? Write 0. Something left at the end? Add a 0 and keep going.',
    'pow10-div': 'Dividing by 10, 100 or 1,000: count the zeros and move the point that many places LEFT.',
    'est-div': 'Swap in easy numbers that are close (91.44 ÷ 36 is about 80 ÷ 40 = 2). The estimate tells you where the point goes.',
    lands: 'Find the clue word (a material, plant or animal), then ask: where does it grow or live?',
    'zeros-div': 'Cross off the same number of zeros from both numbers first. The answer does not change.',
    'rem-word': 'After dividing, decide what the leftover means: does it need one more (round up), get dropped, or IS it the answer?',
  };
  var hootMsgs = [], $hb = $('hootbox'), $hbsay = $('hbsay');
  // Matching boards: one Hoot only, the typed one (it reads its answer aloud). The voice call's own rules do not cover this topic.
  function hootReset() { hootMsgs = []; var noCall = cur && (cur.skill === 'spell' || cur.notes); $('askhoot').textContent = cur && cur.notes ? '🦉 Ask Hoot' : '✍️ Type to Hoot'; $hb.style.display = 'none'; var sc = cur && cur.school && cur.skill !== 'spell'; $('askhoot').style.display = sc ? 'inline-block' : 'none'; var tb = $('talkhoot'); if (tb && window.HootVoice && window.HootVoice.enabled()) tb.style.display = noCall ? 'none' : ''; if (noCall && window.HootVoice && window.HootVoice.on()) document.getElementById('talkhoot').click(); $('callhoot').style.display = sc && MIC ? 'inline-block' : 'none'; }
  function hootSpeak(text) {
    if (!ov || !ov.speak) return;
    ov.speak(text).then(function (r) { if (r && r.audio) { try { new Audio('data:audio/mpeg;base64,' + r.audio).play().catch(function () {}); } catch (e) {} } }).catch(function () {});
  }
  // Matching boards: Hoot gets the true facts, so it never has to guess. Clues only before his first check, full answers after it.
  function hootNotes() {
    if (!cur || !cur.notes) return '';
    return ' TRUE FACTS, use only these and never make up others: ' + cur.notes + '. ' + (cur.tried ?
      'He has ALREADY tried this board, so now teach: if he asks about one item, tell him its answer and the reason in one short sentence. This overrides the rule about not giving the answer.' :
      'He has NOT tried yet: if he asks about one item, give a helpful clue about THAT item from its fact, but never say its answer, its land or its letter, and never say if his guess is right.') + ' Do not ask him to say anything back.';
  }
  // He explains an artifact to Hoot (quiz type "hoot"). The land he typed is already right; Hoot answers his reason.
  function hootJudge(r, text) {
    if (!ov || !ov.tutorChat) return null;
    var ask = ov.tutorChat({ context: { stem: r.left, topic: 'lands', correctText: '', chosenText: '',
      learningObjective: 'Parker is TEACHING you why ' + r.thing + ' belongs in the ' + r.right + '. The true clue: ' + r.why + ' His land is right. Judge only his REASON, and be kind about spelling. Your reply must start with the word YES if he gives any true reason (a material, plant, animal, weather or way of living that fits), or NO if he gives no reason or a false one. After YES: one short sentence that agrees and adds the clue. After NO: one short question that points him to the clue. Under 25 words. No tags, no example, no igloos.' }, messages: [{ role: 'user', content: text }] })
      .then(function (t) {
        t = String(t || '').replace(/\[\[[A-Z_]+\]\]/g, '').trim(); var m = t.match(/^\W*(yes|no)\b\W*/i); if (!m) return null;
        var say = t.slice(m[0].length).replace(/^reason/i, 'No reason').replace(/^[a-z]/, function (c) { return c.toUpperCase(); }); if (!say) return null; hootSpeak(say); log('hoot.taught', { item: r.id, said: text, yes: /yes/i.test(m[1]), reply: say }); return { yes: /yes/i.test(m[1]), say: say };
      }).catch(function () { return null; });
    return Promise.race([ask, new Promise(function (ok) { setTimeout(function () { ok(null); }, 9000); })]);
  }
  function hootAsk(userText) {
    if (!cur) return;
    hootMsgs.push({ role: 'user', content: userText });
    if (!ov || !ov.tutorChat) { $hbsay.textContent = '(Hoot can chat inside the arcade app.)'; return; }
    $hbsay.textContent = '🦉 thinking…';
    var ctx = { stem: cur.q + (cur.sub ? ' (' + cur.sub + ')' : ''), topic: cur.skill, correctText: '', chosenText: '',
      learningObjective: 'Parker is CONFUSED and asked for help, he has not answered yet. Answer what he asked in kid words: ONE short sentence, then ONE quick example that is NOT this question (under 30 words in total). Never give or hint the answer to this question. Use SAY only: never ask him to write anything and never mention a camera. No tags.' + hootNotes() };
    ov.tutorChat({ context: ctx, messages: hootMsgs }).then(function (t) {
      t = String(t || '').replace(/\[\[[A-Z_]+\]\]/g, '').trim();
      if (!t) { $hbsay.textContent = '🦉 Hoot could not answer just now. Read the idea above.'; return; }
      hootMsgs.push({ role: 'assistant', content: t });
      $hbsay.textContent = '🦉 ' + t; hootSpeak(t);
      log('hoot.ask', { skill: cur.skill, item: cur.q, asked: userText, reply: t });
    });
  }
  $('askhoot').addEventListener('click', function () {
    $hb.style.display = 'block'; $('askhoot').style.display = 'none';
    $('hbgloss').textContent = cur.gloss || GLOSS[cur.skill] || '';
    hootAsk('I am confused. Can you explain what this is asking and what the words mean?');
  });
  $('hbsend').addEventListener('click', function () { var v = $('hbq').value.trim(); if (v) { $('hbq').value = ''; hootAsk(v); } $ans.focus(); });
  $('hbq').addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); $('hbsend').click(); } });
  $('hbclose').addEventListener('click', function () { $hb.style.display = 'none'; $('askhoot').style.display = 'inline-block'; $ans.focus(); });
  $('hbmic').style.display = 'none';
  // 📞 Call Hoot: hold the button and talk; let go and Hoot answers out loud (ElevenLabs speech-to-text + voice).
  // Only when learning.js says hootMic: true. The mic is open only while the button is held.
  var MIC = !!((window.__LEARN || {}).hootMic && ov && ov.transcribe && navigator.mediaDevices && window.MediaRecorder);
  var rec = null, chunks = [], $call = $('callhoot');
  $call.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    if (!MIC || (rec && rec.state === 'recording')) return;
    $hb.style.display = 'block'; $('askhoot').style.display = 'none'; $('hbgloss').textContent = GLOSS[cur.skill] || '';
    $hbsay.textContent = '🎙️ Talk now… let go when you are done';
    (ov.ensureMic ? ov.ensureMic() : Promise.resolve({ ok: true })).then(function () { return navigator.mediaDevices.getUserMedia({ audio: true }); }).then(function (st) {
      chunks = []; rec = new MediaRecorder(st); rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = function () {
        st.getTracks().forEach(function (t) { t.stop(); });
        var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
        if (blob.size < 2000) { $hbsay.textContent = '🦉 I did not catch that. Hold the button while you talk.'; return; }
        $hbsay.textContent = '🦉 listening…';
        var fr = new FileReader();
        fr.onload = function () {
          ov.transcribe(String(fr.result).split(',')[1], blob.type).then(function (txt) {
            if (!txt) { $hbsay.textContent = '🦉 I did not catch that. Try again, or type it below.'; return; }
            log('hoot.call', { skill: cur.skill, said: txt });
            hootAsk(txt);
          });
        };
        fr.readAsDataURL(blob);
      };
      rec.start(); $call.classList.add('live'); $call.textContent = '🔴 Listening… let go to send';
    }).catch(function () { $hbsay.textContent = '🦉 The microphone is not allowed yet. Type your question below.'; });
  });
  function stopCall() { if (rec && rec.state === 'recording') { rec.stop(); } $call.classList.remove('live'); $call.textContent = '📞 Hold to talk to Hoot'; }
  window.addEventListener('pointerup', stopCall); window.addEventListener('pointercancel', stopCall);

  // 🦉 Ask Hoot (voice): tell Hoot what is on screen (never the answer).
  function hootScreen() {
    if (!cur) return '';
    var on = cur.school ? 'a boss question (' + cur.skill + '): "' + cur.q + '"' + (cur.sub ? ' | ' + cur.sub : '') : 'the times-table fact "' + cur.q + '"';
    var g = guide && cur.guide && cur.guide[guide.i] ? ' He got it wrong and is now on a guided step: "' + cur.guide[guide.i].p + '".' : '';
    return 'SCREEN: Parker is on ' + on + '.' + g + ' Do not give or confirm the answer.';
  }
  // Hoot opens by explaining the idea on screen (never the answer), so he never has to explain what he is stuck on.
  function hootOpener() {
    if (!cur) return 'Hoo! Ask me anything.';
    if (cur.school && GLOSS[cur.skill]) return GLOSS[cur.skill].replace(/"/g, '');
    var p = E.pattern && E.pattern(cur.id); return p ? 'Trick: ' + p : 'Hoo! Ask me anything.';
  }
  if (window.HootVoice) window.HootVoice.mount($('talkhoot'), hootScreen, hootOpener);

  // Spelling: the word is spoken (Hoot's voice), so a chunk question is always answerable.
  function sayWord() { if (cur && cur.say && ov && ov.speak) ov.speak(cur.say).then(function (r) { if (r && r.audio) { try { new Audio('data:audio/mpeg;base64,' + r.audio).play().catch(function () {}); } catch (e) {} } }).catch(function () {}); }
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'sayit') { sayWord(); $ans.focus(); } });

  function submitSchool(raw) {
    var S = window.School, t = performance.now(), correct = S.check(cur, raw), ms = t - shownAt;
    // Typed only a chunk of the word: a nudge, not a miss.
    if (!correct && S.isPartial && S.isPartial(cur, raw)) {
      busy = false; $ans.value = ''; $hint.className = 'hint'; $hint.textContent = '✏️ Good start. Now type the WHOLE word.'; $ans.focus(); return;
    }
    // A throwaway answer ("0", a key-mash, an instant guess): costs power, changes nothing, and he stays on this question.
    if (!correct && !loadingPractice && S.isJunk && S.isJunk(cur, raw, ms)) {
      junkCount++; junkTotal++; itemJunked = true;
      if (junkTotal <= 3) { FACTS_REQ++; if (SCHOOL_ONLY) { Q_MIN++; Q_CAP++; } clock(); } // and one more to earn back (power alone never binds)
      S.record(cur, false, { junk: true, typed: raw, totalMs: ms, surface: surface, gameKey: gameKey });
      gauge(E.fuelGive(-JUNK_COST));
      $card.className = 'card wrong'; busy = false; $ans.value = '';
      if (junkCount >= 2) {          // second throwaway in a row: straight into one step, he has to engage
        junkCount = 0;
        guide = { i: 0, phase: 'step', stepsRight: 0, total: Math.min(1, (cur.guide || []).length), start: Date.now() };
        return showGuide();
      }
      $hint.className = 'hint miss';
      $hint.innerHTML = '🎯 That is a guess, not an answer. Guesses cost ' + JUNK_COST / 1000 + ' s of power and you stay on this one. A real try earns +' + Math.round(payMs(cur) / 1000) + ' s.';
      $ans.focus(); return;
    }
    junkCount = 0;
    if (loadingPractice) { // bonus round while loading: practice only, nothing recorded, no penalties
      busy = false; $ans.value = '';
      if (correct) { $card.className = 'card right'; setTimeout(next, 300); }
      else { $card.className = 'card wrong'; $hint.className = 'hint miss'; $hint.innerHTML = 'It is <b>' + esc(cur.ans) + '</b>. Next one!'; busy = true; setTimeout(next, 1400); }
      return;
    }
    // So close (point slip, or within 5%): one more try at full pay before any help.
    if (!correct && !nearTried && !cur.micro && /^[0-9.,]+$/.test(String(raw).trim())) {
      var dgt = function (v) { return String(v).replace(/[^0-9]/g, '').replace(/^0+|0+$/g, ''); }, tv = Number(String(raw).replace(/,/g, '')), av = Number(String(cur.ans).replace(/,/g, ''));
      if ((dgt(raw) && dgt(raw) === dgt(cur.ans)) || (av && Math.abs(tv - av) / Math.abs(av) <= 0.05)) {
        nearTried = true; busy = false; $ans.value = ''; $card.className = 'card';
        $hint.className = 'hint'; $hint.innerHTML = '🔥 So close! ' + (dgt(raw) === dgt(cur.ans) ? 'Check where the point goes.' : 'Check your last step.') + ' One more try for full power.';
        log('learn.near', { item_id: cur.id, skill: cur.skill, typed: raw, answer: cur.ans });
        $ans.focus(); return;
      }
    }
    S.record(cur, correct, { typed: raw, totalMs: ms, surface: surface, gameKey: gameKey });
    if (ov && ov.recordAttempt) {
      ov.recordAttempt({ deviceLocalKey: player, attemptId: uuid(), overrideId: null, questionId: cur.id, correct: correct, gameKey: gameKey }).catch(function () {});
    }
    typed++;
    if (correct) {
      right++;
      if (itemJunked) { gauge(0); $card.className = 'card right'; }   // after a throwaway, getting it right pays nothing
      else {
        gauge(E.fuelGive(payMs(cur)));
        $card.className = 'card right';
        if (!cur.micro) {
          // A real boss win: this stop needs only 2 facts, the next stop has no boss, and his streak grows.
          if (!SCHOOL_ONLY) { FACTS_REQ = Math.max(2, Math.min(FACTS_REQ, factsRight + 2)); clock(); }
          var sk = 0; try { sk = Number(localStorage.getItem('pa_boss_streak') || 0) + 1; localStorage.setItem('pa_boss_streak', String(sk)); localStorage.setItem('pa_boss_free', '1'); } catch (e) {}
          $hint.className = 'hint'; $hint.innerHTML = '⚔️ Boss beaten!' + (SCHOOL_ONLY ? '' : ' Only ' + FACTS_REQ + ' facts this stop') + (sk >= 2 ? ' · 🔥 Boss streak ' + sk : '');
        }
      }
      if (SCHOOL_ONLY) return schoolSolved(300);
      if (done() && !loadingPractice) setTimeout(factsDone, 300); else setTimeout(next, 300);
      return;
    }
    // A miss earns nothing, and a wrong guess on a choice item costs fuel (guessing is worth zero on average).
    var lost = cur.penalty && !loadingPractice ? E.fuelGive(-cur.penalty * 1000) : 0;
    gauge(lost);
    $card.className = 'card wrong';
    if (!cur.micro) { try { localStorage.setItem('pa_boss_streak', '0'); } catch (e) {} }
    // One step aimed at his mistake (not the whole walkthrough), then he answers again himself.
    // A point slip (right digits, wrong place) gets the decimal-point step; anything else gets the first step.
    var gs = cur.guide || [], pick = 0, digits = function (v) { return String(v).replace(/[^0-9]/g, '').replace(/^0+|0+$/g, ''); };
    if (gs.length && digits(raw) && digits(raw) === digits(cur.ans)) {
      for (var gi = 0; gi < gs.length; gi++) if (/point|after the point|places/i.test(gs[gi].p)) pick = gi;
    }
    guide = { i: pick, phase: 'step', stepsRight: 0, total: Math.min(gs.length, pick + 1), start: Date.now() };
    showGuide();
  }

  function showGuide() {
    busy = false; $ans.value = '';
    if (window.HootVoice) setTimeout(function () { window.HootVoice.screen(); }, 0);
    $hint.className = 'hint miss';
    if (guide.i < guide.total) {
      var g = cur.guide[guide.i];
      setMode(g.mode || 'num'); guide.phase = 'step';
      $hint.innerHTML = '<div class="gtitle">🔧 One step to unlock it</div>' +
        (guide.i === 0 && GLOSS[cur.skill] ? '<div class="gsub">💡 ' + esc(GLOSS[cur.skill]) + '</div>' : '') + '<div class="gq">' + esc(g.p) + '</div>';
    } else {
      setMode(cur.mode); guide.phase = 'final';
      $hint.innerHTML = '<div class="gtitle">🎯 Your turn</div><div class="gq">' + esc(cur.finalPrompt || 'Answer the question above.') + '</div>' +
        (cur.hint ? '<div class="gsub">' + esc(cur.hint) + '</div>' : '');
    }
    $ans.focus();
  }

  function guideSubmit(raw) {
    var S = window.School;
    if (guide.start && Date.now() - guide.start > 60000 && guide.phase !== 'final') { guide.i = guide.total; return showGuide(); } // 60 s cap: straight to his own try
    if (guide.phase === 'step' || guide.phase === 'stepCopy') {
      var g = cur.guide[guide.i], ok = S.norm(raw, g.mode || 'num') === S.norm(g.a, g.mode || 'num');
      if (ok) { if (guide.phase === 'step') guide.stepsRight++; guide.i++; $card.className = 'card'; return showGuide(); }
      if (guide.phase === 'step') {
        guide.phase = 'stepCopy';
        $hint.innerHTML = '<div class="gtitle">🔧 One step to unlock it</div><div class="gq">' + esc(g.p) + '</div>' +
          '<div class="gsub">It is <b>' + esc(g.a) + '</b>.' + (g.why ? ' ' + esc(g.why) : '') + ' Type it to go on.</div>';
      }
      $ans.value = ''; $ans.focus(); return;
    }
    if (guide.phase === 'final') {
      var right = S.check(cur, raw);
      if (!right && S.isJunk(cur, raw, 99999 /* time is not the test here */) ) {   // a throwaway here never reveals the answer
        junkTotal++; itemJunked = true; gauge(E.fuelGive(-JUNK_COST)); if (junkTotal <= 3) { FACTS_REQ++; if (SCHOOL_ONLY) { Q_MIN++; Q_CAP++; } clock(); }
        S.record(cur, false, { junk: true, typed: raw, totalMs: 0, surface: surface, gameKey: gameKey });
        guide.i = Math.max(0, guide.total - 1); showGuide();
        $hint.innerHTML = '<div class="gtitle">🎯 That is a guess. Work this step:</div>' + $hint.innerHTML; return;
      }
      log('learn.guide', { item_id: cur.id, skill: cur.skill, steps: guide.total, steps_right: guide.stepsRight, final_correct: right, typed: raw });
      if (right) {
        guide = null; $card.className = 'card right';
        var half = itemJunked ? 0 : SCHOOL_ONLY ? Math.round(payMs(cur) / 2) : Math.round((cur.value || 0) / 2) * 1000; if (half) gauge(E.fuelGive(half));
        $hint.className = 'hint'; $hint.innerHTML = '<div class="gtitle">✅ You worked it out.' + (half ? ' +' + half / 1000 + ' s' : '') + '</div>';
        busy = true; if (SCHOOL_ONLY) schoolSolved(900); else setTimeout(next, 900); return;
      }
      // Still stuck: now show the whole solution, and he types the answer (spelling: twice).
      guide = null; copiesLeft = cur.copies || 1;
      $hint.innerHTML = '<ol class="steps">' + cur.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>' +
        'Type <b>' + esc(cur.ans) + '</b>' + (copiesLeft > 1 ? ' ' + copiesLeft + ' times' : '') + ' to respawn';
      $ans.value = ''; copyMode = true; $ans.focus();
    }
  }

  function submit() {
    if (busy || !cur) return;
    var raw = $ans.value.trim();
    if (raw === '') return;
    var val = parseFloat(String(raw).replace(/,/g, ''));
    var factOk = function () { return !isNaN(val) && Math.abs(val - cur.ans) < 1e-9; };
    if (copyMode) {
      var ok = cur.school ? window.School.check(cur, raw) : factOk();
      if (ok && cur.school && --copiesLeft > 0) { $ans.value = ''; $hint.lastChild.textContent = ' one more time to respawn'; $ans.focus(); return; }
      if (ok) { copyMode = false; busy = true; if (SCHOOL_ONLY && cur.school) schoolSolved(250); else setTimeout(next, 250); }
      else { $ans.value = ''; $ans.focus(); }
      return;
    }
    if (guide) return guideSubmit(raw);
    if (cur.school) { busy = true; return submitSchool(raw); }
    if (val === 0 && cur.ans !== 0 && !loadingPractice) { // "0" on a fact is a skip attempt: costs power, stays
      gauge(E.fuelGive(-JUNK_COST / 2)); $card.className = 'card wrong'; $ans.value = ''; $hint.className = 'hint miss';
      $hint.textContent = '🎯 0 is a skip, not an answer. It costs ' + JUNK_COST / 2000 + ' s. Real try?';
      if (window.arcadeLog) window.arcadeLog.event('learn.junk', { item_id: cur.id, skill: 'fact', typed: raw, answer: cur.ans }, { game_key: gameKey });
      return;
    }
    busy = true;
    var t = performance.now();
    var correct = factOk();
    factMs += t - shownAt;
    var res = E.record(cur.id, correct, {
      firstKeyMs: firstKeyAt == null ? null : firstKeyAt - shownAt,
      totalMs: t - shownAt, backspace: backspace, typed: raw, surface: surface, gameKey: gameKey,
    });
    if (ov && ov.recordAttempt) {
      ov.recordAttempt({ deviceLocalKey: player, attemptId: uuid(), overrideId: null, questionId: cur.id, correct: correct, gameKey: gameKey }).catch(function () {});
    }
    typed++;
    gauge(res.earned);
    if (correct) {
      right++;
      $card.className = 'card right';
      if (!loadingPractice && ++factsRight === FACTS_REQ) fiveAt = Date.now();
      if (!loadingPractice) markOpen();
      clock();
      if (done() && !loadingPractice) setTimeout(factsDone, 300);
      else setTimeout(next, 300);
    } else {
      // Show the fact and its pattern; he types it once. A miss earns no fuel.
      $card.className = 'card wrong';
      $fact.innerHTML = cur.full.replace('=', '<span class="eq">=</span>');
      $hint.className = 'hint miss';
      $hint.innerHTML = 'Type <b>' + cur.ans + '</b> to respawn' + (E.pattern(cur.id) ? '<div class="pat">' + E.pattern(cur.id) + '</div>' : '');
      $ans.value = '';
      copyMode = true;
      busy = false;
      $ans.focus();
    }
  }

  function factsDone() {
    finishedFacts = true;
    clearInterval(clockT);
    try { localStorage.removeItem('pa_open_stop'); } catch (e) {}
    FLOW.since = schoolCount > 0 ? 0 : (FLOW.since || 0) + 1;
    var topped = SCHOOL_ONLY && E.fuelMs() < NEED ? E.fuelGive(NEED - E.fuelMs()) : 0; if (topped) gauge(topped); // the cap ended the stop
    var dur = Date.now() - stopStart; FLOW.long = dur > 90000 ? FLOW.long + 1 : 0; if (FLOW.long >= 2) { FLOW.easy = 2; FLOW.long = 0; } FLOW.last = Date.now(); saveFlow();
    log('pit.done', { surface: surface, typed: typed, right: right, facts_right: factsRight, ms_to_five: fiveAt ? fiveAt - stopStart : null, flow_easy: flowEasy, school_only: SCHOOL_ONLY, school_solved: solved, topped_ms: topped, fact_ms: Math.round(factMs), junk: junkTotal, fuel_start_ms: startFuel, fuel_ms: E.fuelMs() });
    if (isBreak) return leave('break');
    if (gameReady) return leave('ready');
    // Charged but the game is still loading: keep the questions coming (the tank is full, so no fuel).
    loadingPractice = true;
    $label.textContent = '⚡ Full power · bonus round while the game loads';
    $sub.innerHTML = '<span class="loading-dot"></span>Game loading…';
    if (gameStuck) $go.style.display = 'inline-block';
    // If the shell's 'ready' was missed, never strand him: offer Start after 15 s.
    setTimeout(function () { if (!leaving) $go.style.display = 'inline-block'; }, 15000);
    next();
  }

  function leave(why) {
    if (leaving) return;
    leaving = true;
    E.fuelPlay(); // the clock on his fuel starts when the game does
    try { if (window.arcadeLog) window.arcadeLog.event('state.snapshot', { v: 1, facts: E.snapshot(), school: window.School ? window.School.snapshot() : null, focus: (window.__FOCUS || {}).version || null }, { game_key: gameKey }); } catch (e) {}
    $root.classList.add('fading');
    // Send the log before the shell closes this view, or the attempts are lost.
    var flushed = (window.arcadeLog && window.arcadeLog.flush) ? window.arcadeLog.flush().catch(function () {}) : Promise.resolve();
    var timeout = new Promise(function (r) { setTimeout(r, 1500); });
    Promise.race([flushed, timeout]).then(function () { return new Promise(function (r) { setTimeout(r, 250); }); }).then(function () {
      if (!ov) { $sub.textContent = '(test page: would return to the game: ' + why + ')'; $root.classList.remove('fading'); return; }
      if (isBreak) { if (ov.breakDone) ov.breakDone(); }
      else if (ov.finished) ov.finished();
    });
  }

  $ans.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); submit(); return; }
    if (e.key === 'Backspace') { backspace = true; return; }
    if (/^[0-9]$/.test(e.key)) {
      if (firstKeyAt == null && !copyMode) firstKeyAt = performance.now();
      return;
    }
    if (e.key.length === 1) {
      var okKey = inputMode === 'text' ? /^[a-zA-Z' -]$/.test(e.key)
        : inputMode === 'rem' ? /^[0-9rR ,]$/.test(e.key)
        : (cur && (cur.school || cur.dec) ? /^[0-9.,]$/.test(e.key) : false);
      if (!okKey) e.preventDefault();
    }
  });
  // First-key time also from the input event (some input methods send no digit keydown).
  $ans.addEventListener('input', function () { if (firstKeyAt == null && !copyMode && $ans.value !== '') firstKeyAt = performance.now(); });
  document.addEventListener('mousedown', function (e) { if (e.target !== $go && e.target.id !== 'exit' && !$hb.contains(e.target) && e.target.id !== 'askhoot' && e.target.id !== 'talkhoot') setTimeout(function () { $ans.focus(); }, 0); });
  window.addEventListener('focus', function () { if (!leaving) $ans.focus(); });

  $('exit').addEventListener('click', function () {
    log('pit.exit', { surface: surface, typed: typed, facts_right: factsRight, fuel_ms: E.fuelMs() });
    var go = function () { if (ov && ov.requestExit) ov.requestExit(); };
    var f = (window.arcadeLog && window.arcadeLog.flush) ? window.arcadeLog.flush().catch(function () {}) : Promise.resolve();
    Promise.race([f, new Promise(function (r) { setTimeout(r, 1200); })]).then(go); // the quit must reach the log
  });
  $go.addEventListener('click', function () { if (finishedFacts) leave('manual'); });

  if (ov && ov.onState) {
    ov.onState(function (state) {
      if (state === 'ready') { gameReady = true; if (finishedFacts && !isBreak) leave('ready'); }
      else if (state === 'manual') { gameStuck = true; if (finishedFacts && !isBreak) $go.style.display = 'inline-block'; }
    });
  }

  log('pit.load', { surface: surface, fuel_ms: startFuel, focus: (window.__FOCUS || {}).version || null, pace: (window.__LEARN || {}).pace || null });
  gauge(0);
  $label.textContent = isBreak ? '⚡ Recharge!' : '⚡ Power up to play';
  if (startFuel < 0) { extraFacts = Math.min(3, Math.ceil(-startFuel / 15000)); FACTS_REQ += extraFacts; } // played past empty: pay it back in facts
  if (OWED) { $label.textContent = (isBreak ? '⚡ Recharge!' : '⚡ Power up to play') + (window.Match && window.Match.on() ? ' · finish your board first' : ' · unfinished stop: ' + FACTS_REQ + ' facts'); log('pit.owed', { facts: FACTS_REQ, boss: OWED.boss || null }); }
  clock(); clockT = setInterval(clock, 1000);
  next();
  markOpen();
})();
