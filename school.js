/* School items for charge stops (redesign 2026-11-22).
 * Priority (Gretchen first): 1 facts fluency (facts.js) 2 what class is on: decimal x decimal (4-5, his 56%),
 * long division by 2-digit divisors (Topic 5), dividing decimals (Topic 6, lessons 6-1 to 6-4), remainder word problems;
 * social studies Unit 1 Lesson 3, the seven lands (added 2026-12-06 for the test on 2026-12-08)
 * 3 spelling by chunks and rules 4 sentence structure (simple / compound / complex / compound-complex, hidden "you").
 * Always pitched hard (levels 3-5, start at 4); a miss shows the full breakdown, he types the answer
 * (spelling: twice) and the skill steps down one level. Two right in a row steps it up.
 * Maths items are generated, so every answer is computed, never typed by hand.
 */
(function (root) {
  'use strict';
  var KEY = 'pa_school_v1';
  var mem = null;
  function load() {
    if (mem) return mem;
    try { mem = JSON.parse(root.localStorage.getItem(KEY) || 'null'); } catch (e) { mem = null; }
    mem = mem || { skills: {}, words: {}, gram: {}, last: null };
    return mem;
  }
  function save() { try { root.localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} }
  var R = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pickOf = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  var fmtInt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

  // Exact decimals as integer + scale (value = i / 10^s), so no float errors.
  function dec(i, s) { return { i: i, s: s }; }
  function dstr(d) {
    var neg = d.i < 0, str = String(Math.abs(d.i));
    if (d.s === 0) return (neg ? '-' : '') + str;
    while (str.length <= d.s) str = '0' + str;
    var out = str.slice(0, str.length - d.s) + '.' + str.slice(str.length - d.s);
    out = out.replace(/0+$/, '').replace(/\.$/, '');
    return (neg ? '-' : '') + out;
  }
  function dPlaces(d) { var t = dstr(d); return t.indexOf('.') < 0 ? 0 : t.length - t.indexOf('.') - 1; }

  // ── Maths generators: {q, ans, accept(fn), steps[], value, mode} ──
  // Each generator returns the question, the answer, steps (the full worked solution, shown only as a last
  // resort) and guide: the steps HE answers after a miss, so he rebuilds the method instead of copying.
  var GEN = {
    'dec-mul': function (lvl) { // Topic 4-5: multiply a decimal by a decimal
      var a, b;
      if (lvl <= 3) { a = dec(R(12, 98), 1); b = dec(R(13, 89), 0); }
      else if (lvl === 4) { a = dec(R(12, 98), 1); b = dec(R(12, 98), 1); }
      else if (lvl === 5) { a = dec(R(102, 989), 2); b = pickOf([dec(R(2, 9), 2), dec(R(12, 89), 1), dec(R(3, 9), 1)]); }
      else { a = dec(R(102, 989), 2); b = dec(R(12, 98), 2); } // level 6: e.g. 3.47 × 0.58 (4 decimal places)
      if (a.i % 10 === 0) a.i += 3; if (b.i % 10 === 0 && b.s) b.i += 1;
      var p = dec(a.i * b.i, a.s + b.s), ans = dstr(p), q = dstr(a) + ' × ' + dstr(b), pl = a.s + b.s;
      return {
        q: q, ans: ans, mode: 'num', value: 30,
        guide: [
          { p: 'Forget the points for now. What is ' + a.i + ' × ' + b.i + '?', a: String(a.i * b.i), why: a.i + ' × ' + b.i + ' = ' + fmtInt(a.i * b.i) + '.' },
          { p: dstr(a) + ' has ' + a.s + ' digit' + (a.s === 1 ? '' : 's') + ' after the point and ' + dstr(b) + ' has ' + b.s + '. How many digits go after the point in the answer?', a: String(pl), why: 'Add them: ' + a.s + ' + ' + b.s + ' = ' + pl + '.' },
        ],
        finalPrompt: 'Put the point ' + pl + ' place' + (pl > 1 ? 's' : '') + ' in from the right of ' + (a.i * b.i) + '. So ' + q + ' = ?',
        steps: ['Ignore the points: ' + a.i + ' × ' + b.i + ' = ' + fmtInt(a.i * b.i) + '.',
          'Count decimal places: ' + a.s + ' + ' + b.s + ' = ' + pl + '.',
          'Put the point ' + pl + ' place' + (pl > 1 ? 's' : '') + ' in from the right: ' + ans + '.'],
      };
    },
    'long-div': function (lvl) { // Topic 5: divide by 2-digit divisors
      var d, q, r = 0;
      if (lvl <= 3) { d = R(21, 49); q = R(13, 39); }
      else if (lvl === 4) { d = R(23, 89); q = pickOf([R(101, 109), R(201, 209), R(301, 309), R(401, 409), R(110, 190)]); }
      else if (lvl === 5) { d = R(31, 97); q = R(120, 890); r = R(1, d - 1); }
      else { d = R(41, 98); q = R(1, 9) * 1000 + R(0, 9) * 10 + R(1, 9); r = R(1, d - 1); } // level 6: 4-digit answer with a 0 inside, plus a remainder
      if (d % 10 === 0) d += 3;
      var D = d * q + r;
      return {
        q: fmtInt(D) + ' ÷ ' + d, ans: r ? q + ' R ' + r : String(q), mode: r ? 'rem' : 'num', value: r ? 40 : 30,
        hint: r ? 'Answer like 207 R 12' : '', steps: divSteps(D, d), guide: divGuide(D, d),
        finalPrompt: 'Read your digits from the top' + (r ? ', then the last thing left is the remainder' : '') + '. So ' + fmtInt(D) + ' ÷ ' + d + ' = ?',
      };
    },
    'dec-div': function (lvl) { // Topic 6, lessons 6-3 and 6-4: a decimal divided by a WHOLE number (class has not reached dividing BY a decimal)
      // lvl 3 = 6-3 one-digit divisor · 4 = 6-3 tricky · 5 = 6-4 two-digit divisor · 6 = 6-4 tricky.
      // Tricky = his three slips: an answer below 1 (0.57), a zero inside the answer (1.06), a zero to add at the end (5.2 ÷ 8).
      var two = lvl >= 5, tricky = lvl === 4 || lvl >= 6, kind = tricky ? pickOf(['small', 'zero', 'add']) : '', qi, s, d, Di, g = 0;
      do {
        if (kind === 'add') d = two ? pickOf([12, 14, 15, 16, 18, 24, 25, 28, 32, 35, 36, 45, 48]) : pickOf([4, 5, 6, 8]); // divisors that need a zero added
        else { d = two ? R(12, 48) : R(3, 9); if (d % 10 === 0) d += 1; }
        if (kind === 'small') { s = 2; qi = R(12, 98); }                      // 0.12 to 0.98
        else if (kind === 'zero') { s = 2; qi = R(1, 9) * 100 + R(1, 9); }    // 1.06, 3.07
        else if (Math.random() < 0.5) { s = 1; qi = R(12, 98); }              // 1.2 to 9.8
        else { s = 2; qi = R(112, 989); }                                     // 1.12 to 9.89
        Di = qi * d;
      } while (++g < 500 && (qi % 10 === 0 || Di >= 40000 || (kind === 'add') !== (Di % 10 === 0) || (kind !== 'zero' && String(qi).indexOf('0') >= 0)));
      var Ds = dstr(dec(Di, s)), full = String(Di); while (full.length <= s) full = '0' + full;
      full = full.slice(0, full.length - s) + '.' + full.slice(full.length - s);   // the dividend with s digits after the point (5.2 -> 5.20)
      var ans = dstr(dec(qi, s)), qs = Ds + ' ÷ ' + d, added = kind === 'add';
      return { q: qs, sub: Di < d * Math.pow(10, s) ? 'On paper: ' + d + ' ) ' + Ds + '   (the first number goes inside)' : undefined, ans: ans, mode: 'num', value: two ? 40 : 30,
        guide: [{ p: (added ? 'Write ' + Ds + ' as ' + full + ' (a zero on the end changes nothing). ' : '') + 'Divide as if the point were not there: ' + fmtInt(Di) + ' ÷ ' + d + ' = ?', a: String(qi), why: fmtInt(Di) + ' ÷ ' + d + ' = ' + qi + '.' },
          { p: 'How many digits come after the point in ' + full + '?', a: String(s), why: full + ' has ' + s + '.' }],
        finalPrompt: 'The point goes straight up, so the answer also has ' + s + ' digit' + (s > 1 ? 's' : '') + ' after the point' + (qi < Math.pow(10, s) ? ' (write 0 in front of the point)' : '') + '. So ' + qs + ' = ?',
        steps: (added ? ['Write ' + Ds + ' as ' + full + '.'] : []).concat(['Divide as if there were no point: ' + fmtInt(Di) + ' ÷ ' + d + ' = ' + qi + '.', 'The point goes straight up into the answer: ' + ans + '.']) };
    },
    'pow10-div': function (lvl) { // Topic 6, lesson 6-1: divide by 10, 100 or 1,000 (the point moves left)
      var z, i, s;
      if (lvl <= 3) { z = R(1, 2); s = R(1, 2); i = R(12, 989); }               // 34.5 ÷ 100
      else if (lvl === 4) { z = R(2, 3); s = R(1, 2); i = R(2, 98); }            // 0.6 ÷ 100, 7.2 ÷ 1,000 (zeros to fill)
      else { z = R(1, 3); s = 0; i = R(3, 98) * pickOf([1, 10, 100]); }          // 47 ÷ 1,000, 3,600 ÷ 100
      if (s && i % 10 === 0) i += 1;
      var pw = Math.pow(10, z), ans = dstr(dec(i, s + z)), ns = s ? dstr(dec(i, s)) : fmtInt(i), qs = ns + ' ÷ ' + fmtInt(pw), pl = z + ' place' + (z > 1 ? 's' : '');
      return { q: qs, ans: ans, mode: 'num', value: 20, sub: z > 1 ? fmtInt(pw) + ' is the same as 10' + (z === 2 ? '²' : '³') : '',
        guide: [{ p: 'Dividing by ' + fmtInt(pw) + ' makes the number smaller. Does the decimal dot move left or right? type left or right', a: 'left', mode: 'text', why: 'Left makes it smaller.' },
          { p: 'How many places does the point move when you divide by ' + fmtInt(pw) + '? (count the zeros)', a: String(z), why: fmtInt(pw) + ' has ' + z + ' zero' + (z > 1 ? 's' : '') + '.' }],
        finalPrompt: 'Move the point ' + pl + ' LEFT. Fill any empty places with zeros. So ' + qs + ' = ?',
        steps: [fmtInt(pw) + ' has ' + z + ' zero' + (z > 1 ? 's' : '') + '.', 'Move the point ' + pl + ' left: ' + ns + ' → ' + ans + '.'] };
    },
    'est-div': function (lvl) { // Topic 6, lesson 6-2: estimate to place the decimal point
      var d = pickOf([18, 19, 21, 22, 28, 29, 31, 32, 38, 39, 41, 42, 48]), qi = R(105, 989), s = lvl <= 3 ? 2 : lvl === 4 ? 1 : pickOf([1, 2, 3]);
      if (qi % 10 === 0) qi += 1;
      var Ds = dstr(dec(qi * d, s)), ans = dstr(dec(qi, s)), qs = Ds + ' ÷ ' + d, digs = String(qi).split('').join(' '), rd = Math.round(d / 10) * 10;
      var it = { q: qs, ans: ans, mode: 'num', value: 20, sub: 'The answer has the digits ' + digs + '. Estimate to place the point.' };
      if (s === 3) { // an answer below 1
        it.guide = [{ p: 'Is ' + Ds + ' smaller than ' + d + '? type y or n', a: 'y', mode: 'text', why: 'Yes.' }];
        it.finalPrompt = 'A smaller number divided by a bigger one is less than 1. The digits are ' + digs + '. So ' + qs + ' = ?';
        it.steps = [Ds + ' is smaller than ' + d + ', so the answer is less than 1.', 'So it is ' + ans + '.'];
      } else {
        var raw = qi * d / Math.pow(10, s) / rd, m = s === 2 ? Math.max(1, Math.round(raw)) : Math.max(1, Math.round(raw / 10)) * 10;
        it.guide = [{ p: 'Use easy numbers: ' + fmtInt(m * rd) + ' ÷ ' + rd + ' = ?', a: String(m), why: fmtInt(m * rd) + ' ÷ ' + rd + ' = ' + m + '.' }];
        it.finalPrompt = 'So the answer is near ' + m + '. The digits are ' + digs + '. So ' + qs + ' = ?';
        it.steps = ['Use easy numbers: ' + fmtInt(m * rd) + ' ÷ ' + rd + ' = ' + m + '.', 'The answer is near ' + m + ', so it is ' + ans + '.'];
      }
      return it;
    },
    'zeros-div': function (lvl) { // his dropped-zero mistake (4800 ÷ 6 answered 80)
      var a = R(2, 9), b = R(2, 9), z1 = lvl >= 6 ? R(4, 6) : lvl >= 5 ? R(3, 5) : R(2, 4), z2 = R(1, Math.min(2, z1 - 1));
      var D = a * b * Math.pow(10, z1), d = b * Math.pow(10, z2), q = a * Math.pow(10, z1 - z2), D2 = D / Math.pow(10, z2), qs = fmtInt(D) + ' ÷ ' + fmtInt(d);
      return { q: qs, ans: String(q), mode: 'num', value: 30,
        guide: [{ p: 'Cross off the same number of zeros from both. How many zeros does ' + fmtInt(d) + ' have?', a: String(z2), why: fmtInt(d) + ' has ' + z2 + '.' },
          { p: 'Cross ' + z2 + ' off ' + fmtInt(D) + ' too. What is left?', a: String(D2), why: fmtInt(D) + ' → ' + fmtInt(D2) + '.' },
          { p: 'Now ' + fmtInt(D2) + ' ÷ ' + b + ' = ?', a: String(q), why: fmtInt(D2) + ' ÷ ' + b + ' = ' + fmtInt(q) + '.' }],
        finalPrompt: 'Crossing off the same zeros does not change the answer. So ' + qs + ' = ?',
        steps: ['Cancel the same number of zeros from both: take ' + z2 + ' off each.', fmtInt(D2) + ' ÷ ' + b + ' = ' + fmtInt(q) + '.'] };
    },
    'rem-word': function (lvl) { // remainder word problems: round up, drop, or leftover
      var d = R(lvl >= 5 ? 24 : 12, lvl >= 5 ? 48 : 30), q = R(lvl >= 5 ? 21 : 11, lvl >= 5 ? 79 : 40), r = R(1, d - 1), N = d * q + r;
      if (lvl >= 6) { // level 6: two steps (multiply first, then divide and decide)
        var per = R(36, 96), days = R(3, 9), box = R(12, 30), tot = per * days; while (tot % box === 0) { box++; }
        var fb = Math.floor(tot / box), lft = tot % box;
        return { q: 'A farm collects ' + per + ' eggs a day for ' + days + ' days. A carton holds ' + box + ' eggs. How many cartons can be FILLED?', ans: String(fb), mode: 'num', value: 40, long: true,
          guide: [{ p: 'First, how many eggs in total? ' + per + ' × ' + days + ' = ?', a: String(tot), why: per + ' × ' + days + ' = ' + tot + '.' },
            { p: tot + ' ÷ ' + box + ': how many WHOLE times does ' + box + ' fit?', a: String(fb), why: box + ' × ' + fb + ' = ' + box * fb + '.' },
            { p: 'How many eggs are left over?', a: String(lft), why: tot + ' − ' + box * fb + ' = ' + lft + '.' }],
          finalPrompt: 'Can the leftover eggs fill a whole carton? So how many cartons are FILLED?',
          steps: [per + ' × ' + days + ' = ' + tot + ' eggs.', tot + ' ÷ ' + box + ' = ' + fb + ' R ' + lft + '.', 'Only full cartons count: ' + fb + '.'] };
      }
      var t = pickOf(['up', 'drop', 'left']), it;
      var g = [{ p: N + ' ÷ ' + d + ': how many WHOLE times does ' + d + ' fit?', a: String(q), why: d + ' × ' + q + ' = ' + d * q + '.' },
        { p: 'And how many are left over?', a: String(r), why: N + ' − ' + d * q + ' = ' + r + '.' }];
      if (t === 'up') it = { q: N + ' kids are going on a field trip. Each bus holds ' + d + '. How many buses do they need?', ans: String(q + 1),
        finalPrompt: 'The ' + 'leftover kids cannot stay home. So how many buses?', steps: [N + ' ÷ ' + d + ' = ' + q + ' R ' + r + '.', 'The leftover kids still need a bus, so round UP: ' + (q + 1) + '.'] };
      else if (t === 'drop') it = { q: 'A pack holds ' + d + ' trading cards. Parker has ' + N + ' cards. How many FULL packs can he make?', ans: String(q),
        finalPrompt: 'Can the leftover cards fill a whole pack? So how many FULL packs?', steps: [N + ' ÷ ' + d + ' = ' + q + ' R ' + r + '.', 'The leftover cards cannot fill a pack, so drop them: ' + q + '.'] };
      else it = { q: N + ' emeralds are shared equally among ' + d + ' players. How many emeralds are left over?', ans: String(r),
        finalPrompt: 'Read the question again: what is it asking for?', steps: [N + ' ÷ ' + d + ' = ' + q + ' R ' + r + '.', 'It asks what is LEFT: the remainder, ' + r + '.'] };
      it.mode = 'num'; it.value = 40; it.long = true; it.guide = g;
      return it;
    },
  };

  // ── Micro questions: one 20-second decision on the step he is missing (productive struggle, not a full problem) ──
  // Built from a real item at his level, so the numbers stay as hard as his level.
  var MICRO = {
    'dec-mul': function (lvl) {
      var it = GEN['dec-mul'](Math.max(3, lvl - R(0, 2))), m = it.q.split(' × '), pl = (m[0].split('.')[1] || '').length + (m[1].split('.')[1] || '').length;
      var a = Number(m[0]), b = Number(m[1]);
      if (Math.random() < 0.5) return { q: it.q, sub: 'Just this: how many digits go AFTER the point in the answer?', ans: String(pl), steps: ['Count the digits after the point in both numbers: ' + pl + '.'] };
      var whole = it.ans.split('.')[0].replace(/^0*/, '') || '0';
      return { q: it.q, sub: 'Just this: what is the WHOLE-number part of the answer (the digits before the point)?', ans: whole, steps: ['Estimate first: about ' + Math.round(a) + ' × ' + (Math.round(b * 10) / 10) + '. The exact answer is ' + it.ans + '.'] };
    },
    'dec-div': function (lvl) {
      var it, m, D, d, f, g = 0; // skip answers that sit close to a half, where rounding is a coin flip
      do { it = GEN['dec-div'](lvl); m = it.q.replace(/,/g, '').split(' ÷ '); D = Number(m[0]); d = Number(m[1]); f = D / d - Math.floor(D / d); } while (Math.abs(f - 0.5) < 0.1 && ++g < 50);
      return { q: it.q, sub: 'Just this: about how much is it? Round to the nearest whole number.', ans: String(Math.round(D / d)), steps: ['Use easy numbers: ' + it.q + ' is about ' + Math.round(D / d) + '. (Exactly ' + it.ans + '.)'] };
    },
    'long-div': function (lvl) {
      var it = GEN['long-div'](lvl), m = it.q.replace(/,/g, '').split(' ÷ '), D = String(m[0]), d = Number(m[1]), cur = 0, i = 0;
      while (i < D.length && cur < d) { cur = cur * 10 + Number(D[i]); i++; }
      var qd = Math.floor(cur / d);
      return { q: 'How many ' + d + 's fit into ' + cur + '?', sub: 'First digit of ' + it.q + '. Round ' + d + ' to ' + Math.round(d / 10) * 10 + ' to guess, then check.', ans: String(qd), steps: [qd + ' × ' + d + ' = ' + qd * d + (qd < 9 ? ', and ' + (qd + 1) + ' × ' + d + ' = ' + (qd + 1) * d + ' is too big.' : '.')] };
    },
    'zeros-div': function (lvl) {
      var it = GEN['zeros-div'](lvl), m = it.q.replace(/,/g, '').split(' ÷ '), z = Math.min((m[0].match(/0+$/) || [''])[0].length, (m[1].match(/0+$/) || [''])[0].length);
      return { q: it.q, sub: 'Just this: how many zeros can you cross off BOTH numbers?', ans: String(z), steps: ['Both end in at least ' + z + ' zero' + (z > 1 ? 's' : '') + '.'] };
    },
    'rem-word': function () {
      var d = R(12, 40), q = R(11, 60), r = R(1, d - 1), N = d * q + r, t = pickOf(['up', 'drop', 'left']);
      var story = t === 'up' ? N + ' kids, ' + d + ' per bus. ' + N + ' ÷ ' + d + ' = ' + q + ' R ' + r + '. How many buses?' : t === 'drop' ? N + ' cards, ' + d + ' per pack. ' + N + ' ÷ ' + d + ' = ' + q + ' R ' + r + '. How many FULL packs?' : N + ' gems shared by ' + d + ' players. ' + N + ' ÷ ' + d + ' = ' + q + ' R ' + r + '. How many are left over?';
      var ans = t === 'up' ? q + 1 : t === 'drop' ? q : r;
      return { q: story, sub: 'Just this: what does the remainder mean here?', ans: String(ans), long: true, steps: [t === 'up' ? 'The leftover still needs a bus: round up.' : t === 'drop' ? 'Leftovers cannot fill a pack: drop them.' : 'It asks for what is left: the remainder.'] };
    },
  };

  // Guided long division: he answers "how many fit?" at every step and "what's left?" at the first one.
  function divGuide(D, d) {
    var digits = String(D), cur = 0, started = false, g = [], first = true;
    for (var i = 0; i < digits.length; i++) {
      cur = cur * 10 + Number(digits[i]);
      if (!started && cur < d) continue;
      var qd = Math.floor(cur / d);
      g.push({ p: (started ? 'Bring down the ' + digits[i] + ' to make ' + cur + '. ' : 'Start with ' + cur + ' (' + d + ' is about ' + Math.round(d / 10) * 10 + '). ') + 'How many ' + d + 's fit into ' + cur + '?', a: String(qd), why: qd + ' × ' + d + ' = ' + qd * d + (qd < 9 ? ', and ' + (qd + 1) + ' × ' + d + ' = ' + (qd + 1) * d + ' is too big.' : '.') });
      if (first) { g.push({ p: cur + ' − ' + qd * d + ' = ? (what is left)', a: String(cur - qd * d), why: cur + ' − ' + qd * d + ' = ' + (cur - qd * d) + '.' }); first = false; }
      started = true; cur -= qd * d;
    }
    return g;
  }

  function divSteps(D, d) {
    var digits = String(D), cur = 0, q = '', steps = ['Estimate first: ' + d + ' is about ' + Math.round(d / 10) * 10 + '.'];
    for (var i = 0; i < digits.length; i++) {
      cur = cur * 10 + Number(digits[i]);
      if (q === '' && cur < d) continue;
      var qd = Math.floor(cur / d);
      steps.push((q === '' ? '' : 'Bring down ' + digits[i] + ': ') + cur + ' ÷ ' + d + ' → ' + qd + ', ' + qd + ' × ' + d + ' = ' + qd * d + ', ' + (cur - qd * d) + ' left.');
      q += String(qd); cur -= qd * d;
    }
    steps.push('Answer: ' + Number(q) + (cur ? ' R ' + cur : '') + '.');
    return steps.length > 7 ? [steps[0]].concat(steps.slice(-5)) : steps;
  }

  // ── Spelling: chunks (phonics breakdown) and rules. Every answer is the word itself. ──
  // c = the word in chunks; m = index of the hard chunk; bad = the common misspelling; r = the rule.
  var WORDS = [
    { w: 'necessary', d: 'needed; you must have it', c: ['nec', 'es', 'sar', 'y'], m: 2, bad: 'neccesary', r: 'One c, two s (one collar, two sleeves).' },
    { w: 'separate', d: 'apart; not together', c: ['sep', 'a', 'rate'], m: 1, bad: 'seperate', r: 'There is "a rat" in sep-A-RATe.' },
    { w: 'definitely', d: 'for sure, no doubt', c: ['def', 'i', 'nite', 'ly'], m: 2, bad: 'definately', r: 'Built from finite: de + FINITE + ly.' },
    { w: 'receive', d: 'to get something given to you', c: ['re', 'ceive'], m: 1, bad: 'recieve', r: 'i before e, except after c.' },
    { w: 'ceiling', d: 'the top of a room, above your head', c: ['ceil', 'ing'], m: 0, bad: 'cieling', r: 'After c it is ei.' },
    { w: 'achieve', d: 'to reach a goal by working for it', c: ['a', 'chieve'], m: 1, bad: 'acheive', r: 'Sounds like "ee" and not after c: ie.' },
    { w: 'weird', d: 'strange or odd', c: ['weird'], m: 0, bad: 'wierd', r: 'Rule breaker: weird is weird, it breaks i before e.' },
    { w: 'neighbor', d: 'a person who lives next door', c: ['neigh', 'bor'], m: 0, bad: 'nieghbor', r: 'ei when it sounds like "ay", as in neigh.' },
    { w: 'foreign', d: 'from another country', c: ['for', 'eign'], m: 1, bad: 'foriegn', r: 'Rule breaker: for + EIGN, like reign.' },
    { w: 'environment', d: 'the world around you: air, water, land, nature', c: ['en', 'vi', 'ron', 'ment'], m: 2, bad: 'enviroment', r: 'Hidden IRON: env-IRON-ment.' },
    { w: 'government', d: 'the people who run a country or state', c: ['gov', 'ern', 'ment'], m: 1, bad: 'goverment', r: 'govern + ment: keep the n.' },
    { w: 'February', d: 'the second month of the year', c: ['Feb', 'ru', 'ar', 'y'], m: 1, bad: 'Febuary', r: 'Say the first r: Feb-RU-ary.' },
    { w: 'Wednesday', d: 'the day after Tuesday', c: ['Wed', 'nes', 'day'], m: 1, bad: 'Wensday', r: 'Say it in chunks: WED-NES-day.' },
    { w: 'restaurant', d: 'a place where you pay to eat a meal', c: ['res', 'tau', 'rant'], m: 1, bad: 'resturant', r: 'The tricky middle is TAU.' },
    { w: 'embarrass', d: 'to make someone feel awkward or ashamed', c: ['em', 'bar', 'rass'], m: 2, bad: 'embarass', r: 'Double r AND double s: you go Really Red and Smile Shyly.' },
    { w: 'accommodate', d: 'to make room for someone or something', c: ['ac', 'com', 'mo', 'date'], m: 1, bad: 'accomodate', r: 'Double c AND double m: room for two of each.' },
    { w: 'occasion', d: 'a special event or time', c: ['oc', 'ca', 'sion'], m: 0, bad: 'ocassion', r: 'Double c, one s.' },
    { w: 'recommend', d: 'to say something is good and someone should try it', c: ['rec', 'om', 'mend'], m: 2, bad: 'reccomend', r: 're + commend: one c, double m.' },
    { w: 'privilege', d: 'a special right or advantage', c: ['priv', 'i', 'lege'], m: 2, bad: 'priviledge', r: 'No d anywhere: privi-LEGE.' },
    { w: 'knowledge', d: 'what you know', c: ['know', 'ledge'], m: 1, bad: 'knowlege', r: 'know + LEDGE: silent k, and keep the d.' },
    { w: 'conscience', d: 'the voice inside you that says right from wrong', c: ['con', 'science'], m: 1, bad: 'concience', r: 'con + SCIENCE.' },
    { w: 'muscle', d: 'the body part that moves your bones', c: ['mus', 'cle'], m: 1, bad: 'mussle', r: 'Silent c: mus-CLE.' },
    { w: 'guarantee', d: 'a promise that something will happen', c: ['guar', 'an', 'tee'], m: 0, bad: 'garantee', r: 'Silent u after g: GUar.' },
    { w: 'interrupt', d: 'to cut in while someone is talking', c: ['in', 'ter', 'rupt'], m: 2, bad: 'interupt', r: 'inter + rupt: two r where they meet.' },
    { w: 'responsible', d: 'in charge; someone you can count on', c: ['re', 'spon', 'si', 'ble'], m: 3, bad: 'responsable', r: '-ible when what is left is not a whole word (respons- is not a word).' },
    { w: 'visible', d: 'able to be seen', c: ['vis', 'i', 'ble'], m: 2, bad: 'visable', r: '-ible: vis- is not a word on its own.' },
    { w: 'comfortable', d: 'cozy and relaxed', c: ['com', 'fort', 'a', 'ble'], m: 2, bad: 'comfortible', r: '-able: comfort IS a whole word.' },
    { w: 'dependable', d: 'someone you can count on', c: ['de', 'pend', 'a', 'ble'], m: 2, bad: 'dependible', r: '-able: depend IS a whole word.' },
    { w: 'musician', d: 'a person who plays music', c: ['mu', 'si', 'cian'], m: 2, bad: 'musition', r: '-cian for a person who does it (music → musician).' },
    { w: 'explanation', d: 'words that make something clear', c: ['ex', 'pla', 'na', 'tion'], m: 1, bad: 'explaination', r: 'explain loses its i: ex-PLA-nation.' },
    { w: 'permission', d: 'being allowed to do something', c: ['per', 'mis', 'sion'], m: 2, bad: 'permision', r: 'permit → permission: double s.' },
  ];
  // Build items: base + suffix (or prefix + base). r = the rule that decides the spelling.
  if (root.__FOCUS && Array.isArray(root.__FOCUS.words)) root.__FOCUS.words.forEach(function (w) { if (w && w.w && !WORDS.some(function (x) { return x.w === w.w; })) WORDS.push(w); });
  var BUILDS = [
    ['begin', '+ing', 'beginning', 'Stress on the last syllable (be-GIN) and one short vowel: double the last consonant.'],
    ['occur', '+ed', 'occurred', 'Stress on the last syllable (oc-CUR): double the r.'],
    ['prefer', '+ed', 'preferred', 'Stress on the last syllable (pre-FER): double the r.'],
    ['forget', '+able', 'forgettable', 'Stress on GET: double the t.'],
    ['regret', '+able', 'regrettable', 'Stress on GRET: double the t.'],
    ['offer', '+ing', 'offering', 'Stress on the FIRST syllable (OF-fer): do not double.'],
    ['visit', '+ed', 'visited', 'Stress on the FIRST syllable (VIS-it): do not double.'],
    ['argue', '+ment', 'argument', 'Rule breaker: argue drops its e before -ment.'],
    ['true', '+ly', 'truly', 'Rule breaker: true drops its e.'],
    ['notice', '+able', 'noticeable', 'Keep the e after c so it still sounds like "s".'],
    ['courage', '+ous', 'courageous', 'Keep the e after g so it still sounds like "j".'],
    ['change', '+able', 'changeable', 'Keep the e after g so it still sounds like "j".'],
    ['happy', '+ness', 'happiness', 'Consonant before y: change y to i.'],
    ['carry', '+ed', 'carried', 'Consonant before y: change y to i.'],
    ['beauty', '+ful', 'beautiful', 'Consonant before y: change y to i.'],
    ['busy', '+est', 'busiest', 'Consonant before y: change y to i.'],
    ['mercy', '+less', 'merciless', 'Consonant before y: change y to i.'],
    ['enjoy', '+ment', 'enjoyment', 'Vowel before y: keep the y.'],
    ['copy', '+ing', 'copying', 'Keep y before -ing (never "ii").'],
    ['un+', 'necessary', 'unnecessary', 'Prefix + word: keep every letter, so two n.'],
    ['mis+', 'spell', 'misspell', 'Prefix + word: keep every letter, so two s.'],
    ['dis+', 'satisfied', 'dissatisfied', 'Prefix + word: keep every letter, so two s.'],
    ['ir+', 'responsible', 'irresponsible', 'ir- before r: two r.'],
    ['il+', 'legal', 'illegal', 'il- before l: two l.'],
  ];

  // ── Grammar (advanced). Each item: s = the prompt, a = the answer, l = level 1-3, why = the breakdown. ──
  // ── Social Studies Unit 1 Lesson 3: the seven Native American cultural regions (test Tue 2026-12-08) ──
  // From the class study guide: 21 artifacts (homes, clothing, tools) and the map. Those are `core` and come first,
  // in this order (hardest lands first), each until he gets it right that day; then the extras; then round again.
  // The land for each artifact is from general knowledge of the lesson: if his textbook disagrees, the textbook wins.
  var LAND = { nw: 'Northwest Coast', pl: 'Plateau', ci: 'California-Intermountain', sw: 'Southwest', gp: 'Great Plains', ew: 'Eastern Woodlands', se: 'Southeast' };
  var LFIN = {
    nw: 'The rainy coast with giant cedar trees and rivers full of salmon. Which land?',
    pl: 'High land between the mountain ranges, far from the ocean, with freezing winters. Which land?',
    ci: 'An ocean coast with redwoods and clams, plus dry basin land beside it. Which land?',
    sw: 'The hot, dry desert with few trees. Which land?',
    gp: 'Grass to the horizon in the middle of the country. Which land?',
    ew: 'Thick forests and many lakes in the northeast. Which land?',
    se: 'Hot, sticky and swampy, in the bottom right corner of the map. Which land?',
  };
  function LI(id, r, s, why, gp, ga, core) { return { id: id, s: s, a: LAND[r], l: 1, why: why, g: { p: gp, a: ga }, f: LFIN[r], core: !!core }; }
  function LA(id, r, thing, why, gp, ga) { return LI(id, r, 'Which land made the ' + thing + '?', why, gp, ga, true); }
  function LW(id, s, a, why, gp, ga) { return { id: id, s: s, a: a, l: 1, why: why, g: { p: gp, a: ga }, f: 'Now type it again from memory.', sub: 'Type one word.', k: 0 }; }
  var CEDAR = 'The clue word is CEDAR. Cedar trees grow huge where it rains almost every day. Is that land rainy or dry? type rainy or dry';
  var BUFF = 'The clue word is BUFFALO. Buffalo herds lived on huge open land covered in what? type grass or forest';
  var LPTS = {
    nw: '95,60 150,60 152,120 155,205 150,238 108,245 98,215 88,160 88,110',
    pl: '150,60 290,60 285,140 265,205 155,205 152,120',
    ci: '108,245 150,238 155,205 265,205 300,250 310,330 245,345 225,412 252,520 236,526 190,425 150,350 120,290',
    sw: '245,345 310,330 400,335 405,430 300,430 225,412',
    gp: '290,60 560,60 575,150 590,260 585,330 600,400 560,452 522,522 482,462 432,472 405,430 400,335 310,330 300,250 265,205 285,140',
    ew: '560,60 600,92 655,78 700,118 745,150 790,122 900,58 925,95 898,150 860,200 842,258 852,300 838,325 700,335 585,330 590,260 575,150',
    se: '585,330 700,335 838,325 800,372 790,412 832,500 815,542 778,482 760,424 700,428 640,442 560,452 600,400'
  };
  function landPic(r) {
    var h = '<svg viewBox="70 45 870 510" xmlns="http://www.w3.org/2000/svg" style="display:block;width:300px;max-width:100%;height:auto;margin:0 auto 8px">';
    for (var x in LPTS) if (x !== r) h += '<polygon points="' + LPTS[x] + '" fill="#6f6aa0" stroke="#15122c" stroke-width="5" stroke-linejoin="round"/>';
    return h + '<polygon points="' + LPTS[r] + '" fill="#ffd25e" stroke="#ffffff" stroke-width="6" stroke-linejoin="round"/></svg>';
  }
  function LM(id, r, why, gp, ga) { var it = LI(id, r, 'Which land is gold on this map?', why, gp, ga, true); it.pic = landPic(r); return it; }
  var LANDS = [
    // first: the three west-side lands he mixed up on 12-06, on the map and by their tools
    LM('m-ci', 'ci', 'California-Intermountain covers the coast and the dry basin next to it.', 'Is this land north or south of the Northwest Coast? type north or south', 'south'),
    LM('m-nw', 'nw', 'The Northwest Coast is the thin strip along the Pacific.', 'Is this land on the west side of the map or the east side? type west or east', 'west'),
    LM('m-pl', 'pl', 'The Plateau is high land between the mountains, away from the ocean.', 'Does this land touch the ocean? type y or n', 'n'),
    LA('t-ci', 'ci', 'grass basket with shells, beads, and feathers', 'SHELLS come from the ocean, so this basket is from California-Intermountain.', 'The clue word is SHELLS. Where do shells come from? type ocean or desert', 'ocean'),
    LA('t-nw', 'nw', 'cedar-bark fish trap', 'CEDAR bark and rivers full of salmon: Northwest Coast.', CEDAR, 'rainy'),
    LA('t-pl', 'pl', 'wood-handled tool for digging roots', 'Plateau people dug wild ROOTS for food.', 'What did people dig up with this tool to eat? type roots or shells', 'roots'),
    // the chickee he missed, then the rest of the tools (not reached in the session)
    LA('h-se', 'se', 'palm-leaf chickee built on a platform', 'PALM trees grow in the hot Southeast. The platform keeps the floor above swampy ground.', 'Palm trees grow where it is hot, and the platform keeps the floor above wet ground. Is this land swampy or dry? type swampy or dry', 'swampy'),
    LA('t-se', 'se', 'cypress dugout canoe', 'CYPRESS trees grow in Southeast swamps.', 'Cypress trees grow with their roots in water. Is this land swampy or dry? type swampy or dry', 'swampy'),
    LA('t-sw', 'sw', 'clay pot', 'CLAY is the building block of the Southwest: adobe homes, clay pots.', 'This land made homes AND pots from clay because it had few of these. type trees or rocks', 'trees'),
    LA('t-ew', 'ew', 'birch-bark canoe', 'BIRCH bark means Eastern Woodlands, a land of lakes and rivers.', 'The clue word is BIRCH, a tree. Is this land thick forest or open desert? type forest or desert', 'forest'),
    LA('t-gp', 'gp', 'buffalo-hide shield', 'BUFFALO hide means Great Plains.', BUFF, 'grass'),
    // clothing
    LA('c-ci', 'ci', 'clamshell necklace', 'Clams live in the OCEAN. California has a coast, the Plateau does not.', 'Clams live in the ocean. Does this land have an ocean coast? type y or n', 'y'),
    LA('c-nw', 'nw', 'waterproof cedar-bark cape', 'CEDAR again, and waterproof for all that rain: Northwest Coast.', CEDAR, 'rainy'),
    LA('c-pl', 'pl', 'woven-grass basket hat', 'The clamshell needs an ocean (California), so the grass hat is the Plateau.', 'Two lands are easy to mix up: one made a clamshell necklace, one made this grass hat. Clams need an ocean. Does the Plateau touch the ocean? type y or n', 'n'),
    LA('c-se', 'se', 'turkey-feather ceremonial cape', 'On the study guide, the turkey-feather cape is the one from the Southeast.', 'There are two capes. The cedar-bark cape is from the Northwest Coast, so this one is from the hot, swampy land. Is that land in the north or the south? type north or south', 'south'),
    LA('c-sw', 'sw', 'woven cotton dress', 'Farmers in the desert Southwest grew COTTON and wove it.', 'Cotton was farmed in a hot, dry land. Is that a desert or a swamp? type desert or swamp', 'desert'),
    LA('c-ew', 'ew', 'deerskin leggings', 'DEER live in forests. Deerskin means Eastern Woodlands.', 'Deer live among trees. Is this land forest or desert? type forest or desert', 'forest'),
    LA('c-gp', 'gp', 'buffalo-hide blanket', 'BUFFALO means Great Plains, every time.', BUFF, 'grass'),
    // the rest of the map
    LM('m-se', 'se', 'The Southeast is the bottom right corner of the map.', 'Florida is hot and wet. Is this land swampy or dry? type swampy or dry', 'swampy'),
    LM('m-sw', 'sw', 'The Southwest is the desert corner.', 'Arizona and New Mexico are hot and dry. Is this land a desert or a swamp? type desert or swamp', 'desert'),
    LM('m-ew', 'ew', 'The Eastern Woodlands cover the northeast and the Great Lakes.', 'Is this land in the east or the west? type east or west', 'east'),
    LM('m-gp', 'gp', 'The Great Plains fill the middle of the map.', 'Is this land in the middle of the country or on a coast? type middle or coast', 'middle'),
    // homes (the part he practised most on 12-06)
    LA('h-ci', 'ci', 'cone-shaped redwood house', 'REDWOOD trees grow in California.', 'The clue word is REDWOOD. In which state do giant redwood trees grow? type california or florida', 'california'),
    LA('h-nw', 'nw', 'wood house with cedar totem poles', 'CEDAR trees grow huge on the rainy Northwest Coast.', CEDAR, 'rainy'),
    LA('h-pl', 'pl', 'underground winter house', 'Plateau winters are freezing. A house dug into the earth stays warm.', 'A house dug into the ground stays warm. So were winters in this land freezing or mild? type freezing or mild', 'freezing'),
    LA('h-sw', 'sw', 'adobe pueblo apartments', 'ADOBE is sun-dried clay brick. The desert Southwest has clay and sun, but few trees.', 'ADOBE is brick made of clay dried in the sun. Is this land wet or dry? type wet or dry', 'dry'),
    LA('h-ew', 'ew', 'birch-bark wigwam', 'BIRCH trees fill the forests of the Eastern Woodlands.', 'The clue word is BIRCH, a tree. Is this land thick forest or open desert? type forest or desert', 'forest'),
    LA('h-gp', 'gp', 'buffalo-skin teepee', 'BUFFALO lived on the Great Plains. A teepee packs up fast to follow the herds.', BUFF, 'grass'),
    // extras: the land from its description, with no artifact to lean on
    LI('e-pl', 'pl', 'High land between mountain ranges, far from the ocean. Winters are freezing and people dig wild roots. Which land?', 'That describes the Plateau.', 'Does this land touch the ocean? type y or n', 'n'),
    LI('e-ci', 'ci', 'A long ocean coast with giant redwood trees, plus dry basin land with grasses. Which land?', 'That describes California-Intermountain.', 'In which state do giant redwood trees grow? type california or florida', 'california'),
    LI('e-se', 'se', 'Hot, sticky and swampy, with palm and cypress trees. Which land?', 'That describes the Southeast.', 'Is this land in the north or the south? type north or south', 'south'),
    LI('e-ew', 'ew', 'Thick forests, many lakes and snowy winters. Deer live in the woods. Which land?', 'That describes the Eastern Woodlands.', 'Is this land in the east or the west? type east or west', 'east'),
    LI('e-sw', 'sw', 'Hot, dry desert with few trees. People farm cotton and build with sun-dried clay. Which land?', 'That describes the Southwest.', 'Is this land wet or dry? type wet or dry', 'dry'),
    LI('e-nw', 'nw', 'It rains most days. The trees are giant and the rivers are full of salmon. Which land?', 'That describes the Northwest Coast.', 'Is this land rainy or dry? type rainy or dry', 'rainy'),
    LI('e-gp', 'gp', 'Almost no trees. Just grass to the horizon and thundering herds. Which land?', 'That describes the Great Plains.', 'Which animal moved in thundering herds across the grass? type buffalo or deer', 'buffalo'),
    // extras: recall the material or the home (typed from memory, one word)
    LW('w-buffalo', 'Great Plains people made teepees, blankets and shields from one animal. Which animal?', 'buffalo', 'Buffalo gave the Great Plains people homes, blankets and shields.', 'It moved in huge herds across the grass. type buffalo or deer', 'buffalo'),
    LW('w-cedar', 'Northwest Coast people made capes, fish traps and totem poles from one tree. Which tree?', 'cedar', 'Cedar grows huge on the rainy Northwest Coast.', 'It grows huge where it rains almost every day. type cedar or palm', 'cedar'),
    LW('w-birch', 'Eastern Woodlands people covered wigwams and canoes with the bark of one tree. Which tree?', 'birch', 'Birch bark covered wigwams and canoes.', 'Its bark peels off in big light sheets. type birch or cypress', 'birch'),
    LW('w-adobe', 'Southwest pueblos were built from bricks of sun-dried clay. What is that brick called?', 'adobe', 'Adobe is sun-dried clay brick.', 'type adobe or cedar', 'adobe'),
    LW('w-redwood', 'California people built cone-shaped houses from the bark of one giant tree. Which tree?', 'redwood', 'Redwoods grow in California.', 'It is the tallest tree in the world and grows in California. type redwood or birch', 'redwood'),
    LW('w-palm', 'Southeast chickees had roofs made from the leaves of one tree. Which tree?', 'palm', 'Palm leaves roofed the chickee.', 'It grows where it is hot. type palm or cedar', 'palm'),
    LW('w-cypress', 'Southeast dugout canoes were carved from one swamp tree. Which tree?', 'cypress', 'Cypress trees grow in Southeast swamps.', 'It grows with its roots in water. type cypress or birch', 'cypress'),
    LW('w-under', 'Plateau people kept warm in winter in houses built where? (one word)', 'underground', 'Plateau winter houses were dug into the ground.', 'Were they built on platforms or underground? type platforms or underground', 'underground'),
    LW('w-teepee', 'What is the Great Plains home made of buffalo skin called?', 'teepee', 'A teepee packs up fast to follow the buffalo.', 'type teepee or wigwam', 'teepee'),
    LW('w-wigwam', 'What is the Eastern Woodlands home covered in birch bark called?', 'wigwam', 'A wigwam is covered in birch bark.', 'type wigwam or pueblo', 'wigwam'),
    LW('w-chickee', 'What is the Southeast home with a palm-leaf roof on a platform called?', 'chickee', 'A chickee stands on a platform above swampy ground.', 'type chickee or teepee', 'chickee'),
    LW('w-pueblo', 'What is the Southwest apartment-style home made of adobe called?', 'pueblo', 'A pueblo is built from adobe.', 'type pueblo or chickee', 'pueblo'),
  ];

  var G = {
    lands: { k: 7, core: true, mode: 'text', items: LANDS,
      sub: 'Type the land: Northwest Coast · Plateau · California · Southwest · Great Plains · Eastern Woodlands · Southeast' },
    sentence: { k: 4, sub: 'Type 1 simple · 2 compound · 3 complex · 4 compound-complex', mode: 'text', items: [
      { s: 'Parker and his cousin built a tower and defended it all night.', a: '1', l: 2, why: 'One subject (Parker and his cousin), one verb set (built and defended). One clause: SIMPLE.' },
      { s: 'After the long, noisy storm, the creepers crept out of the cave.', a: '1', l: 2, why: '"After the long, noisy storm" has no verb: a phrase. One clause: SIMPLE.' },
      { s: 'Running down the hallway, the dog slid into the wall.', a: '1', l: 2, why: '"Running down the hallway" has no subject doing a verb: a phrase. One clause: SIMPLE.' },
      { s: 'During the game, neither the coach nor the players noticed the rain.', a: '1', l: 2, why: 'Two people in one subject, one verb (noticed). One clause: SIMPLE.' },
      { s: 'The boy with the red backpack won the spelling bee.', a: '1', l: 1, why: '"with the red backpack" is a phrase. One clause: SIMPLE.' },
      { s: 'Rolf jumped onto the counter and knocked over a glass of milk.', a: '1', l: 1, why: 'One subject (Rolf) with two verbs, no second subject. SIMPLE.' },
      { s: 'The zombies attacked at midnight, but the villagers were ready.', a: '2', l: 1, why: 'Two full sentences joined by ", but". COMPOUND.' },
      { s: 'Parker finished his math, so he earned extra game time.', a: '2', l: 1, why: 'Two full sentences joined by ", so". COMPOUND.' },
      { s: 'The test was hard; however, everyone passed.', a: '2', l: 2, why: 'Two full sentences joined by a semicolon. COMPOUND.' },
      { s: 'You can build the bridge, or you can swim across the river.', a: '2', l: 1, why: 'Two full sentences joined by ", or". COMPOUND.' },
      { s: 'Mia likes soccer; her brother prefers chess.', a: '2', l: 2, why: 'Two full sentences joined by a semicolon. COMPOUND.' },
      { s: 'Because the server crashed, nobody could log in.', a: '3', l: 1, why: '"Because the server crashed" cannot stand alone. One main + one dependent clause: COMPLEX.' },
      { s: 'The player who found the diamond shared it with the team.', a: '3', l: 2, why: '"who found the diamond" is a dependent clause inside the main one. COMPLEX.' },
      { s: 'When the bell rings, put your pencils down.', a: '3', l: 2, why: '"When the bell rings" is dependent; "(you) put your pencils down" is the main clause. COMPLEX.' },
      { s: 'We stayed inside until the storm passed.', a: '3', l: 1, why: '"until the storm passed" is dependent. COMPLEX.' },
      { s: 'The book that Parker borrowed is overdue.', a: '3', l: 2, why: '"that Parker borrowed" is a dependent clause. COMPLEX.' },
      { s: 'Although he was tired, Parker finished the last level.', a: '3', l: 1, why: '"Although he was tired" is dependent. COMPLEX.' },
      { s: 'When the creeper exploded, the wall fell, and the sheep ran away.', a: '4', l: 3, why: 'Two main clauses + one dependent (When the creeper exploded). COMPOUND-COMPLEX.' },
      { s: 'Parker wanted to play outside, but it rained because a storm rolled in.', a: '4', l: 3, why: 'Two main clauses joined by ", but" + the dependent "because a storm rolled in". COMPOUND-COMPLEX.' },
      { s: 'The team that practiced hardest won, so the coach bought pizza.', a: '4', l: 3, why: 'Two main clauses joined by ", so" + the dependent "that practiced hardest". COMPOUND-COMPLEX.' },
      { s: 'Although the map was old, it was accurate, and we found the treasure.', a: '4', l: 3, why: 'Two main clauses joined by ", and" + the dependent "Although the map was old". COMPOUND-COMPLEX.' },
      { s: 'I will help you if you ask, but you must ask nicely.', a: '4', l: 3, why: 'Two main clauses joined by ", but" + the dependent "if you ask". COMPOUND-COMPLEX.' },
    ] },
    subject: { sub: 'Type the SUBJECT (one word).', mode: 'text', items: [
      { s: 'After dinner, please take out the trash.', a: 'you', l: 1, why: 'A command: the subject is the hidden "you".' },
      { s: "Don't forget your lunch!", a: 'you', l: 1, why: 'A command: the subject is the hidden "you".' },
      { s: 'Before the game starts, grab your helmet and stretch.', a: 'you', l: 2, why: 'A command: "(you) grab and stretch". The subject is the hidden "you".' },
      { s: 'Close to the door stood a tall man.', a: 'man', l: 2, why: 'Who stood? A tall MAN. The subject comes after the verb here.' },
      { s: 'Here comes the bus.', a: 'bus', l: 2, why: 'What comes? The BUS. "Here" is never the subject.' },
      { s: 'In the box were three sleepy puppies.', a: 'puppies', l: 3, why: 'What were in the box? PUPPIES. "box" is inside a phrase, so it cannot be the subject.' },
      { s: 'One of the players on the team was injured.', a: 'one', l: 3, why: 'Who was injured? ONE. "players" sits inside the phrase "of the players".' },
      { s: 'There are two creepers behind you.', a: 'creepers', l: 2, why: 'What are behind you? CREEPERS. "There" is never the subject.' },
    ] },
    agreement: { k: 2, sub: 'Type the verb that agrees.', mode: 'text', items: [
      { s: 'The box of old crayons (is / are) on the shelf.', a: 'is', l: 1, subj: 'box', num: 'one', why: 'The subject is BOX (one). "of old crayons" is a phrase, so ignore it: box IS.' },
      { s: 'The players on the team (practice / practices) every day.', a: 'practice', l: 1, subj: 'players', num: 'many', why: 'The subject is PLAYERS (many). "on the team" is a phrase: players PRACTICE.' },
      { s: 'The team (has / have) won every game this season.', a: 'has', l: 1, subj: 'team', num: 'one', why: 'TEAM is one group acting together: the team HAS.' },
      { s: 'Each of the players (has / have) a helmet.', a: 'has', l: 2, subj: 'each', num: 'one', why: 'EACH is the subject and each means one: each HAS.' },
      { s: 'Neither the coach nor the players (was / were) ready.', a: 'were', l: 2, subj: 'players', num: 'many', why: 'With neither/nor, the verb agrees with the NEARER subject: players WERE.' },
      { s: 'Neither the players nor the coach (was / were) ready.', a: 'was', l: 2, subj: 'coach', num: 'one', why: 'With neither/nor, the verb agrees with the NEARER subject: coach WAS.' },
      { s: 'Everybody in the stands (cheer / cheers) when he scores.', a: 'cheers', l: 2, subj: 'everybody', num: 'one', why: 'EVERYBODY is singular (every + body = one): everybody CHEERS.' },
      { s: 'Mathematics (is / are) his best subject.', a: 'is', l: 3, subj: 'mathematics', num: 'one', why: 'Mathematics ends in s but is ONE subject: mathematics IS.' },
      { s: 'Ten dollars (is / are) too much for that sword.', a: 'is', l: 3, subj: 'dollars', num: 'one', why: 'An amount of money is treated as ONE sum: ten dollars IS.' },
      { s: 'The news from the trip (was / were) good.', a: 'was', l: 3, subj: 'news', num: 'one', why: 'NEWS is singular even though it ends in s: the news WAS.' },
    ] },
    pronoun: { k: 2, sub: 'Type the correct word.', mode: 'text', items: [
      { s: 'Parker and (I / me) went to the game.', a: 'i', l: 1, g: { p: 'Cover up "Parker and". Which sounds right: "___ went to the game"? type I or me', a: 'I' }, why: 'Take away "Parker and": "I went", not "me went". So: Parker and I.' },
      { s: 'The coach gave the prize to Mia and (he / him).', a: 'him', l: 1, g: { p: 'Cover up "Mia and". Which sounds right: "gave the prize to ___"? type he or him', a: 'him' }, why: 'Take away "Mia and": "gave the prize to him". After "to", use him.' },
      { s: 'Between you and (I / me), the test was easy.', a: 'me', l: 2, g: { p: '"Between" is a preposition (like to, for, with). After a preposition, is it I or me?', a: 'me' }, why: '"Between" is a preposition, and after a preposition you use me: between you and ME.' },
      { s: '(We / Us) kids want a longer recess.', a: 'we', l: 2, g: { p: 'Cover up "kids". Which sounds right: "___ want a longer recess"? type we or us', a: 'we' }, why: 'Take away "kids": "WE want a longer recess", not "us want".' },
      { s: '(Who / Whom) is at the door?', a: 'who', l: 2, g: { p: 'Answer the question with he or him: "___ is at the door."', a: 'he' }, why: 'Answer it: "HE is at the door" (he = who). He → WHO.' },
      { s: '(Who / Whom) did you invite to the party?', a: 'whom', l: 3, g: { p: 'Answer the question with he or him: "You invited ___."', a: 'him' }, why: 'Answer it: "you invited HIM" (him = whom). Him → WHOM.' },
      { s: 'Give the extra emeralds to (whoever / whomever) needs them.', a: 'whoever', l: 3, g: { p: 'Look only at the little clause: "___ needs them". he or him?', a: 'he' }, why: 'Inside its own clause, "WHOEVER needs them" (he needs them). The clause decides, not "to".' },
      { s: 'The trophy belongs to (whoever / whomever) the judges choose.', a: 'whomever', l: 3, g: { p: 'Look only at the little clause: "the judges choose ___". he or him?', a: 'him' }, why: 'Inside the clause: "the judges choose HIM" (him = whomever).' },
    ] },
    fragrun: { k: 3, sub: 'Type C correct · F fragment · R run-on', mode: 'text', items: [
      { s: 'Because the game crashed again.', a: 'f', l: 1, n: 0, why: 'Starts with "Because" and nothing finishes the thought: a FRAGMENT.' },
      { s: 'The game crashed, we lost all our progress.', a: 'r', l: 1, n: 2, why: 'Two full sentences joined only by a comma (a comma splice): a RUN-ON.' },
      { s: 'Parker loves Minecraft he plays it every day.', a: 'r', l: 1, n: 2, why: 'Two full sentences with nothing between them: a RUN-ON.' },
      { s: 'The game crashed; we lost all our progress.', a: 'c', l: 2, n: 2, why: 'A semicolon can join two full sentences: CORRECT.' },
      { s: 'Running through the forest with a torch in his hand.', a: 'f', l: 2, n: 0, why: 'No subject doing a main verb ("running" is not a full verb here): a FRAGMENT.' },
      { s: 'Although the creeper was close, Parker kept mining.', a: 'c', l: 2, n: 1, why: 'Dependent clause + comma + full sentence: CORRECT.' },
      { s: 'The dog that chased the cat across the yard.', a: 'f', l: 3, n: 0, why: '"that chased the cat" describes the dog, but the dog never DOES anything: a FRAGMENT.' },
      { s: 'Go.', a: 'c', l: 3, n: 1, why: 'A command with the hidden subject "you": "(You) go." One word, still a CORRECT sentence.' },
      { s: 'Parker studied hard, however, he still felt nervous.', a: 'r', l: 3, n: 2, why: '"however" cannot join two sentences with commas: a RUN-ON. Fix: "hard; however, he".' },
    ] },
    verbals: { k: 3, sub: 'The CAPITAL word is a: type G gerund · P participle · I infinitive', mode: 'text', items: [
      { s: 'SWIMMING is Parker\'s favorite sport.', a: 'g', l: 1, why: 'It names an activity and acts as a noun (the subject): GERUND.' },
      { s: 'The SWIMMING dog finally reached the shore.', a: 'p', l: 1, why: 'It describes the dog, like an adjective: PARTICIPLE.' },
      { s: 'Parker wants TO WIN the race.', a: 'i', l: 1, why: '"to" + verb: INFINITIVE.' },
      { s: 'The BROKEN sword lay on the ground.', a: 'p', l: 2, why: 'It describes the sword: PARTICIPLE (past participles count too).' },
      { s: 'Parker enjoys BUILDING with redstone.', a: 'g', l: 2, why: 'It is the thing he enjoys, a noun: GERUND.' },
      { s: 'His goal is TO BUILD a castle.', a: 'i', l: 2, why: '"to" + verb: INFINITIVE.' },
      { s: 'EXHAUSTED, the miners climbed out of the cave.', a: 'p', l: 3, why: 'It describes the miners: PARTICIPLE.' },
      { s: 'After WINNING the match, the team celebrated.', a: 'g', l: 3, why: 'It follows the preposition "after" and acts as a noun: GERUND.' },
    ] },
    voice: { k: 2, sub: 'Type A active · P passive', mode: 'text', items: [
      { s: 'The creeper destroyed the castle.', a: 'a', l: 1, why: 'The subject (creeper) DOES the action: ACTIVE.' },
      { s: 'The castle was destroyed by the creeper.', a: 'p', l: 1, why: 'The subject (castle) RECEIVES the action, with "was + destroyed": PASSIVE.' },
      { s: 'Parker has finished his homework.', a: 'a', l: 2, why: '"has finished" is just a tense; Parker still DOES the finishing: ACTIVE.' },
      { s: 'The tests will be graded tomorrow.', a: 'p', l: 2, why: 'The tests RECEIVE the grading ("will be graded"), even with no "by": PASSIVE.' },
      { s: 'Mistakes were made.', a: 'p', l: 3, why: 'Nobody is named as doing it; the mistakes RECEIVE the action: PASSIVE.' },
      { s: 'The team was celebrating its win.', a: 'a', l: 3, why: '"was celebrating" is a past progressive verb; the team DOES the celebrating: ACTIVE.' },
    ] },
    irregular: { sub: 'Type the right form of the verb in brackets.', mode: 'text', items: [
      { s: 'The pond has (freeze) solid.', a: 'frozen', l: 1, why: 'freeze, froze, has FROZEN.' },
      { s: 'They had (choose) the blue team.', a: 'chosen', l: 1, why: 'choose, chose, had CHOSEN.' },
      { s: 'Yesterday Parker (swim) across the lake.', a: 'swam', l: 1, why: 'swim, SWAM (yesterday), has swum.' },
      { s: 'He had (swim) there many times before.', a: 'swum', l: 2, why: 'After had/has: swim, swam, had SWUM.' },
      { s: 'The bell has already (ring).', a: 'rung', l: 2, why: 'ring, rang, has RUNG.' },
      { s: 'The sun had (rise) before we woke up.', a: 'risen', l: 2, why: 'rise, rose, had RISEN.' },
      { s: 'Yesterday she (lie) down for a nap.', a: 'lay', l: 3, why: 'lie (rest), LAY (yesterday), has lain. Trap: "lay" is also the present of a different verb.' },
      { s: 'Yesterday he (lay) the book on the table.', a: 'laid', l: 3, why: 'lay (put something down), LAID (yesterday), has laid.' },
    ] },
  };
  // Back-compat exports for scripts/check-school.js and the blind check.
  var SENT = G.sentence.items.map(function (x) { return { s: x.s, t: Number(x.a), why: x.why }; });
  var SUBJ = G.subject.items.map(function (x) { return { s: x.s, a: x.a, why: x.why }; });

  // Guided steps after a miss on an authored item: he works out the key idea, then answers again himself.
  function gGuide(k, y) {
    var T = function (p, a, mode) { return { p: p, a: a, mode: mode || 'text' }; };
    if (k === 'lands') return { guide: [T(y.g.p, y.g.a)], finalPrompt: y.f };
    if (k === 'sentence') {
      var n = (y.a === '2' || y.a === '4') ? '2' : '1', dep = (y.a === '3' || y.a === '4') ? 'y' : 'n';
      return { guide: [T('How many parts could stand alone as a full sentence (a subject + a verb)? type 1 or 2', n, 'num'),
        T('Is there a part that CANNOT stand alone (it starts with because, when, although, if, until, who, that...)? type y or n', dep)],
        finalPrompt: '1 alone = simple · 2 = compound · 1 + a dependent = complex · 2 + a dependent = compound-complex. Which number?' };
    }
    if (k === 'subject') return { guide: [T('Is it a command (telling someone to do something)? type y or n', y.a === 'you' ? 'y' : 'n')],
      finalPrompt: y.a === 'you' ? 'In a command, who is being told to do it? So the subject is?' : 'Ask: who or what does the verb? (Never "here" or "there", never a word inside a phrase.) Subject?' };
    if (k === 'agreement') return { guide: [T('Find the REAL subject (skip phrases like "of the..." or "on the..."; with neither/nor, take the nearer one). Type it.', y.subj),
      T('Is "' + y.subj + '" one thing or many? type one or many', y.num)], finalPrompt: 'One goes with is / has / was / a verb ending in s. Many goes with are / have / were. So?' };
    if (k === 'pronoun') return { guide: [T(y.g.p, y.g.a)], finalPrompt: 'I / he / who do the action; me / him / whom receive it. So?' };
    if (k === 'fragrun') {
      var g = [T('How many complete sentences (subject + verb + a finished thought) are in it? type 0, 1 or 2', String(y.n), 'num')];
      if (y.n === 2) g.push(T('Are the two joined the right way (a semicolon, or a comma + and/but/so)? type y or n', y.a === 'c' ? 'y' : 'n'));
      return { guide: g, finalPrompt: '0 complete = F · joined right (or just 1) = C · two run together = R. So?' };
    }
    if (k === 'verbals') return { guide: [T('What job does the CAPITAL word do here: a thing, a describer, or "to + verb"? type thing, describer or to', { g: 'thing', p: 'describer', i: 'to' }[y.a])],
      finalPrompt: 'thing = G · describer = P · to + verb = I. So?' };
    if (k === 'voice') return { guide: [T('Look at the subject. Does it DO the action or RECEIVE it? type do or receive', y.a === 'a' ? 'do' : 'receive')], finalPrompt: 'do = A · receive = P. So?' };
    if (k === 'irregular') {
      var helper = /\b(has|have|had)\b[^(]*\(/.test(y.s);
      return { guide: [T('Is there a has, have or had before the verb? type y or n', helper ? 'y' : 'n')],
        finalPrompt: helper ? 'With has/have/had you need the 3rd form (like eaten, gone). So?' : 'With no helper it is the simple past (like ate, went). So?' };
    }
    return { guide: [], finalPrompt: '' };
  }

  // ── Mastery: push fast, confirm slowly ──
  // 4 right in a row at a level moves him up straight away (push). That level is then "passed" and comes
  // back as a recall check after 1, 3, 7 and 21 days; passing checks on 2 later days makes it MASTERED.
  // Failing a check sends him back to that level. 2 misses in his last 3 at a level steps down one.
  var DAY = 86400000, GAPS = [1, 3, 7, 21];
  function LCFG() { return root.__LEARN || {}; }
  var SKILLS = {
    'dec-mul': { levels: [3, 4, 5, 6], w: 13 }, 'long-div': { levels: [3, 4, 5, 6], w: 11 }, 'dec-div': { levels: [3, 4, 5, 6], w: 11 },
    'rem-word': { levels: [4, 5, 6], w: 7 }, 'zeros-div': { levels: [3, 4, 5, 6], w: 4 },
    'pow10-div': { levels: [3, 4, 5], w: 6 }, 'est-div': { levels: [3, 4, 5], w: 6 },
    lands: { levels: [1], w: 6 },
    spell: { w: 18 },
    sentence: { levels: [1, 2, 3], w: 6 }, subject: { levels: [1, 2, 3], w: 4 }, agreement: { levels: [1, 2, 3], w: 6 },
    pronoun: { levels: [1, 2, 3], w: 5 }, fragrun: { levels: [1, 2, 3], w: 6 }, verbals: { levels: [1, 2, 3], w: 4 },
    voice: { levels: [1, 2, 3], w: 3 }, irregular: { levels: [1, 2, 3], w: 4 },
  };
  function today(t) { var d = new Date(t || Date.now()); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function st(k) {
    var s = load().skills; var x = s[k];
    if (!x || x.v !== 2) x = s[k] = { v: 2, i: 0, run: [], passed: {}, n: 0, right: 0, missAt: 0 };
    // The dial's floor: never below minLevel (raising it moves him up straight away).
    var floor = Math.min(LCFG().minLevel || 0, ((SKILLS[k] && SKILLS[k].levels) || [0]).length - 1);
    if (x.i < floor && !x.n) { x.i = floor; x.run = []; } // start level only; after misses he may drop below it
    return x;
  }
  function mastered(k) { var x = st(k), L = SKILLS[k].levels || []; return L.length > 0 && L.every(function (_, i) { return x.passed[i] && x.passed[i].mastered; }); }
  function dueReview(k) {
    var x = st(k), now = Date.now(), best = null;
    Object.keys(x.passed).forEach(function (i) { var p = x.passed[i]; if (p.due <= now && (best === null || p.due < x.passed[best].due)) best = i; });
    return best === null ? null : Number(best);
  }

  // A core skill (lands) with every item already right on the first try today has nothing new to ask: it rests until tomorrow.
  function coreLeft(k) {
    var g = G[k]; if (!g || !g.core) return true;
    var gs = load().gram, d = today();
    return g.items.some(function (z) { return (gs[k + ':' + (z.id || z.s.slice(0, 28))] || {}).rightDay !== d; });
  }
  // avoid: skills the stop screen does not want right now (already asked this stop, or paper work when one was just done).
  function chooseSkill(avoid) {
    var last = load().last, tot = 0, now = Date.now();
    var ws = Object.keys(SKILLS).map(function (k) {
      var F = (root.__FOCUS && root.__FOCUS.weights) || {};
      var w = k === last ? 0 : (k in F ? F[k] : SKILLS[k].w), x = st(k);
      if (x.missAt && now - x.missAt < DAY) w *= 1.8;        // missed today: back sooner
      if (dueReview(k) !== null) w *= 1.5;                     // a recall check is due
      if (mastered(k)) w *= 0.25;                              // mastered: light review only
      if (w && !coreLeft(k)) w = 0;                            // all done today: no repeats
      if (avoid && avoid[k]) w = 0;
      tot += w; return [k, w];
    });
    var q = load().nextSkill; if (q && SKILLS[q] && !(avoid && avoid[q])) { load().nextSkill = null; save(); return q; } // missed last stop: a fresh one now
    if (!tot && avoid) return chooseSkill(null); // everything is avoided: pick as usual
    var r = Math.random() * tot;
    for (var i = 0; i < ws.length; i++) { r -= ws[i][1]; if (r <= 0) return ws[i][0]; }
    return ws[0][0];
  }
  function leastSeen(list, store, idOf) {
    var now = Date.now();
    var scored = list.map(function (it) {
      var s = store[idOf(it)] || { n: 0, right: 0, missAt: 0 };
      var pri = (s.missAt && now - s.missAt > 60000 && s.lastOk === false ? -1000 : 0) + s.n * 10 + Math.random();
      return [pri, it];
    });
    scored.sort(function (a, b) { return a[0] - b[0]; });
    return scored[0][1];
  }

  // A `core` skill (lands): the core items first, six at a time in list order, each until he gets it right today;
  // then every other item until right today; then round again.
  function corePool(items, idOf) {
    var gs = load().gram, d = today(), todo = function (z) { return (gs[idOf(z)] || {}).rightDay !== d; };
    var a = items.filter(function (z) { return z.core && todo(z); }); if (a.length) return a.slice(0, 6);
    a = items.filter(todo); return a.length ? a : items;
  }

  function spellItem() {
    var L = load(), now = Date.now();
    var pool = WORDS.map(function (w) { return { kind: 'chunk', w: w }; }).concat(WORDS.map(function (w) { return { kind: 'fix', w: w }; }))
      .concat(BUILDS.map(function (b) { return { kind: 'build', b: b }; }));
    var idOf = function (x) { return x.kind + ':' + (x.w ? x.w.w : x.b[2]); };
    var due = pool.filter(function (x) { var s = L.words[idOf(x)]; return s && s.due && s.due <= now; });
    var fresh = pool.filter(function (x) { var s = L.words[idOf(x)]; return !s || !s.mastered; });
    var p, review = false;
    if (due.length && Math.random() < 0.4) { p = due[Math.floor(Math.random() * due.length)]; review = true; }
    else p = leastSeen(fresh.length ? fresh : pool, L.words, idOf);
    var it;
    if (p.kind === 'chunk') {
      it = { q: p.w.c.map(function (c, i) { return i === p.w.m ? '___' : c; }).join(' · '), sub: 'Meaning: ' + p.w.d + '. Type the WHOLE word.', say: p.w.w, ans: p.w.w, mode: 'text', value: 30, copies: 2,
        steps: ['In chunks: ' + p.w.c.join(' · ') + '.', p.w.r] };
      it.guide = [{ p: 'The trick: ' + p.w.r + ' Type just the missing chunk.', a: p.w.c[p.w.m], mode: 'text' }];
      it.finalPrompt = 'Now the whole word, from memory.';
    } else if (p.kind === 'fix') {
      it = { q: p.w.bad, sub: 'This is spelled wrong. Type it correctly.', ans: p.w.w, mode: 'text', value: 30, copies: 2,
        steps: ['In chunks: ' + p.w.c.join(' · ') + '.', p.w.r] };
      it.guide = [{ p: 'The trick: ' + p.w.r + ' It splits into ' + p.w.c.map(function (c, i) { return i === p.w.m ? '___' : c; }).join(' · ') + '. Type the missing chunk.', a: p.w.c[p.w.m], mode: 'text' }];
      it.finalPrompt = 'Now spell the whole word correctly, from memory.';
    } else {
      var b = p.b, prefix = /\+$/.test(b[0]);
      it = { q: prefix ? b[0].replace('+', '') + ' + ' + b[1] : b[0] + ' + ' + b[1].replace('+', ''), sub: 'Join them into one word.', ans: b[2], mode: 'text', value: 30, copies: 2,
        steps: [b[3], 'So it is ' + b[2] + '.'] };
      it.guide = []; it.finalPrompt = 'The rule: ' + b[3] + ' Try the word again.';
    }
    it.key = idOf(p); it.id = 'sch-spell-' + it.key.replace(':', '-'); it.review = review;
    return it;
  }

  function next(opts) {
    var k = chooseSkill(opts && opts.avoid), x = st(k), def = SKILLS[k], it;
    if (k === 'spell') { it = spellItem(); it.skill = k; it.lvlIndex = 0; it.lvlCount = 1; }
    else {
      var rv = dueReview(k), review = rv !== null && Math.random() < 0.6;
      var li = review ? rv : Math.min(x.i, def.levels.length - 1), lvl = def.levels[li];
      if (MICRO[k] && !review && (x.scaffold || x.nearMiss)) {
        it = MICRO[k](lvl); it.mode = 'num'; it.value = 20; it.micro = true; it.guide = []; it.finalPrompt = ''; it.microPenalty = 10; // a wrong quick answer costs 10 s: guessing loses
        it.id = 'sch-' + k + '-micro-' + Date.now().toString(36); x.nearMiss = null;
      } else if (GEN[k]) { var cap = { 'long-div': 4 }[k] || 6; it = GEN[k](Math.min(lvl, cap)); it.id = 'sch-' + k + '-' + Date.now().toString(36); }
      else {
        var g = G[k], items = g.items.filter(function (y) { return y.l === lvl; });
        if (!items.length) items = g.items;
        var idOf = function (z) { return k + ':' + (z.id || z.s.slice(0, 28)); };
        if (g.core) items = corePool(items, idOf);
        var y = leastSeen(items, load().gram, idOf);
        it = { q: y.s, sub: y.sub || g.sub, ans: y.a, mode: g.mode, value: 30, long: true, steps: [y.why], key: idOf(y), k: y.k != null ? y.k : (g.k || 0) };
        if (y.pic) it.pic = y.pic;
        var gg = gGuide(k, y); it.guide = gg.guide; it.finalPrompt = gg.finalPrompt;
        it.id = 'sch-' + k + '-' + it.key.slice(k.length + 1).replace(/[^a-z0-9]+/gi, '-').toLowerCase();
      }
      it.skill = k; it.level = lvl; it.lvlIndex = li; it.lvlCount = def.levels.length; it.review = review;
    }
    it.copies = it.copies || 1;
    // Anti-inflation: a recall check on something already passed pays half; a guess on a k-choice item
    // costs value/(k-1) when wrong, so guessing is worth nothing on average.
    var seenToday = it.key && ((k === 'spell' ? load().words : load().gram)[it.key] || {}).rightDay === today();
    if (it.review || seenToday || (k === 'spell' && (load().words[it.key] || {}).mastered)) it.value = Math.round(it.value / 2);
    it.penalty = it.k ? Math.round(it.value / (it.k - 1)) : (it.microPenalty || 0);
    load().last = k; save();
    return it;
  }

  function norm(v, mode) {
    v = String(v || '').trim().toLowerCase();
    if (mode === 'text') return v.replace(/[^a-z0-9]/g, '');
    if (mode === 'rem') { var m = /^(\d[\d,]*)\s*r\s*(\d+)$/.exec(v.replace(/\s+/g, ' ')); return m ? Number(m[1].replace(/,/g, '')) + 'r' + Number(m[2]) : v; }
    v = v.replace(/,/g, '');
    if (!/^-?\d*\.?\d+$/.test(v) && !/^-?\d+\.$/.test(v)) return v;
    var n = v.replace(/^(-?)0+(?=\d)/, '$1'); if (n.indexOf('.') >= 0) n = n.replace(/0+$/, '').replace(/\.$/, ''); if (n[0] === '.') n = '0' + n;
    return n;
  }
  // Letter/number answers also accept the full word (he typed "passive" for p and was marked wrong).
  var WORDS_FOR = {
    voice: { active: 'a', passive: 'p' },
    verbals: { gerund: 'g', participle: 'p', infinitive: 'i' },
    fragrun: { correct: 'c', fragment: 'f', runon: 'r', runonsentence: 'r', commasplice: 'r' },
    sentence: { simple: '1', compound: '2', complex: '3', compoundcomplex: '4' },
    lands: { nw: 'northwest coast', northwest: 'northwest coast', nwcoast: 'northwest coast', pacificnorthwest: 'northwest coast',
      pl: 'plateau', theplateau: 'plateau',
      ci: 'california-intermountain', california: 'california-intermountain', cali: 'california-intermountain', intermountain: 'california-intermountain', californiaandintermountain: 'california-intermountain',
      sw: 'southwest', gp: 'great plains', plains: 'great plains', theplains: 'great plains',
      ew: 'eastern woodlands', woodlands: 'eastern woodlands', eastern: 'eastern woodlands', woodland: 'eastern woodlands', easternwoodland: 'eastern woodlands',
      se: 'southeast',
      bison: 'buffalo', buffalos: 'buffalo', buffaloes: 'buffalo', tipi: 'teepee', tepee: 'teepee', teepees: 'teepee', wigwams: 'wigwam', chikee: 'chickee', chickees: 'chickee', pueblos: 'pueblo', palms: 'palm', palmetto: 'palm', redwoods: 'redwood' },
  };
  // Throwaway answers (he types "0" or a key-mash to skip): never pay, never lower his level, never let him move on.
  var MATHS = { 'dec-mul': 1, 'long-div': 1, 'dec-div': 1, 'rem-word': 1, 'zeros-div': 1 };
  function isJunk(it, typed, ms) {
    var t = String(typed || '').trim().toLowerCase(), a = String(it.ans || '').toLowerCase();
    if (check(it, typed)) return false;
    if (/^0+([.,]0*)?$/.test(t) && !/^0+$/.test(a)) return true;              // "0", "00", "0.0"
    if (MATHS[it.skill] && !it.micro && ms < 5000) return true;                 // no real working in under 5 s
    if (MATHS[it.skill] && it.micro && ms < 1500) return true;                  // a micro answered before reading it
    var dg = function (v) { return String(v).replace(/[^0-9]/g, '').replace(/^0+/, ''); };
    if (MATHS[it.skill] && !it.micro && dg(a).length >= 2 && dg(t).length * 2 <= dg(a).length) {   // "1" for 23, "5" for 640
      var tv = Number(t.replace(/,/g, '')), av = Number(a.replace(/,/g, ''));
      if (!av || Math.abs(tv - av) / Math.abs(av) > 0.5) return true;
    }
    if (it.mode === 'text' && a.length >= 4 && t.length <= 1) return true;      // one letter for a word
    if (/^(.)\1{2,}$/.test(t) || /^(asdf|qwer|idk|dunno|skip|pass|no|xxx)$/.test(t)) return true; // mash / refusal
    return false;
  }
  // Typed only part of the word (e.g. the missing chunk): not a miss, just a nudge to type the whole word.
  function isPartial(it, typed) {
    if (it.skill !== 'spell') return false;
    var t = norm(typed, 'text'), a = norm(it.ans, 'text');
    return t.length >= 2 && t.length < a.length && a.indexOf(t) >= 0;
  }
  function check(it, typed) {
    var w = WORDS_FOR[it.skill], t = String(typed || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (w && w[t]) return w[t] === String(it.ans).toLowerCase();
    return norm(typed, it.mode) === norm(it.ans, it.mode);
  }

  function record(it, correct, meta) {
    meta = meta || {};
    var now = Date.now(), d = today(now);
    if (meta.junk) { // a throwaway answer: logged, but it never changes his level or mastery
      if (root.arcadeLog && root.arcadeLog.event) root.arcadeLog.event('learn.junk', { item_id: it.id, skill: it.skill, typed: meta.typed == null ? null : String(meta.typed), answer: it.ans, total_ms: Math.round(meta.totalMs || 0), surface: meta.surface || null }, { game_key: meta.gameKey || null, question_id: it.id, severity: 'audit' });
      return;
    }
    if (!correct && it.skill) { load().nextSkill = it.skill; }
    if (it.skill === 'spell') {
      var w = load().words, s = w[it.key] || (w[it.key] = { n: 0, right: 0, days: [], step: -1, due: 0 });
      s.n++; s.lastOk = !!correct;
      if (correct) {
        s.right++; s.rightDay = d; if (s.days.indexOf(d) < 0) s.days.push(d);
        s.step = Math.min(s.step + 1, GAPS.length - 1); s.due = now + GAPS[s.step] * DAY;
        if (s.days.length >= 2) s.mastered = true;   // right on 2 separate days
      } else { s.missAt = now; s.step = -1; s.due = now + 10 * 60000; s.mastered = false; s.days = []; }
    } else {
      var x = st(it.skill), def = SKILLS[it.skill];
      x.n++; if (correct) x.right++; else x.missAt = now;
      if (it.review) {
        var p = x.passed[it.lvlIndex];
        if (p && correct) {
          if (p.days.indexOf(d) < 0) p.days.push(d);
          p.step = Math.min(p.step + 1, GAPS.length - 1); p.due = now + GAPS[p.step] * DAY;
          if (p.days.length >= 2) p.mastered = true;
        } else if (p) { delete x.passed[it.lvlIndex]; x.i = Math.min(x.i, it.lvlIndex); x.run = []; }
      } else {
        if (it.micro) { // scaffold mode: 2 quick ones right -> back to full problems at the same level; 2 missed -> one level down
          if (correct) { x.microRight = (x.microRight || 0) + 1; x.microMiss = 0; if (x.microRight >= 2) { x.scaffold = false; x.microRight = 0; } }
          else { x.microMiss = (x.microMiss || 0) + 1; x.microRight = 0; if (x.microMiss >= 2) { if (x.i > 0) x.i--; x.microMiss = 0; x.scaffold = false; x.run = []; } }
          save(); return logItem(it, correct, meta);
        }
        x.run.push(correct ? 1 : 0); if (x.run.length > 6) x.run.shift(); // micro items never count toward level-ups
        if (!correct && MATHS[it.skill] && meta.typed != null) { // near miss: right digits, wrong point / within 5% -> a micro on that step next
          var dg = function (v) { return String(v).replace(/[^0-9]/g, '').replace(/^0+|0+$/g, ''); }, tv = Number(String(meta.typed).replace(/,/g, '')), av = Number(String(it.ans).replace(/,/g, ''));
          if (dg(meta.typed) && dg(meta.typed) === dg(it.ans)) x.nearMiss = 'point'; else if (av && Math.abs(tv - av) / Math.abs(av) <= 0.05) x.nearMiss = 'close';
        }
        var need = LCFG().stepUp || 4, tail = x.run.slice(-need), last3 = x.run.slice(-3);
        if (tail.length === need && tail.every(Boolean)) {                       // push: up a level now
          if (!x.passed[x.i]) x.passed[x.i] = { at: now, step: 0, due: now + GAPS[0] * DAY, days: [], mastered: false };
          if (x.i < def.levels.length - 1) x.i++;
          x.run = [];
        } else if (last3.length === 3 && last3.filter(function (v) { return !v; }).length >= 2) {
          // Struggling: scaffold with micro questions first (productive struggle); the level only drops if those fail too.
          if (MICRO[it.skill]) { x.scaffold = true; x.run = []; } else if (x.i > 0) { x.i--; x.run = []; }
        }
      }
    }
    if (it.key && it.skill !== 'spell') {
      var gs = load().gram, g = gs[it.key] || (gs[it.key] = { n: 0, right: 0, missAt: 0 });
      g.n++; g.lastOk = !!correct; if (correct) { g.right++; g.rightDay = today(now); } else g.missAt = now;
    }
    save();
    logItem(it, correct, meta);
  }

  function logItem(it, correct, meta) {
    if (root.arcadeLog && root.arcadeLog.event) {
      var xs = it.skill === 'spell' ? null : st(it.skill);
      root.arcadeLog.event('learn.item', {
        item_id: it.id, skill: it.skill, level: it.level == null ? null : it.level, level_index: it.lvlIndex, level_count: it.lvlCount,
        review: !!it.review, micro: !!it.micro, scaffold: xs ? !!xs.scaffold : null, prompt: it.q, correct: !!correct, typed: meta.typed == null ? null : String(meta.typed), answer: it.ans,
        total_ms: Math.round(meta.totalMs || 0), surface: meta.surface || null,
        now_level_index: xs ? xs.i : null, mastered_levels: xs ? Object.keys(xs.passed).filter(function (i) { return xs.passed[i].mastered; }).length : null,
        passed_levels: xs ? Object.keys(xs.passed).length : null, skill_mastered: xs ? mastered(it.skill) : null,
        word_mastered: it.skill === 'spell' ? !!(load().words[it.key] || {}).mastered : null,
      }, { game_key: meta.gameKey || null, question_id: it.id, severity: 'audit' });
    }
  }

  root.School = { queue: function (k) { if (SKILLS[k]) { load().nextSkill = k; save(); } }, snapshot: function () { return JSON.parse(JSON.stringify(load())); }, isPartial: isPartial, isJunk: isJunk, next: next, check: check, record: record, norm: norm, _gen: GEN, _words: WORDS, _builds: BUILDS, _sent: SENT, _subj: SUBJ, _g: G, _skills: SKILLS, _divSteps: divSteps, _dstr: dstr, _dec: dec, _st: st, _mastered: mastered, levels: function () { return load().skills; } };
})(typeof window !== 'undefined' ? window : globalThis);
