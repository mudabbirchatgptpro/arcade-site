/* Difficulty dial for Parker's learning (changed from Mudaber's side; push the site and it applies on his next stop).
 * pace 1 = gentle, 2 = push, 3 = hard. Each pace sets the values below; any value can also be set directly.
 *   stepUp            right answers in a row to move up a level
 *   minLevel          lowest level any skill can sit at (0 = the first level; maths has 4 levels, grammar 3)
 *   fluentFirstKeyMs  a fact only counts as FAST if he starts typing within this many ms ...
 *   fluentTotalMs     ... and finishes within this many ms
 *   bossShare         chance a stop includes a boss (school) question, rising to 0.85 as facts get fluent
 *   bossPerStop       most boss questions in one stop
 *   bossEvery         a boss question can come every Nth stop (3 = one stop in three)
 *   facts             false = no quick facts (4 × 9) at stops: every question is a school (boss) question
 *   stopMin, stopMax  with facts off: the fewest and the most school questions one stop asks
 */
(function () {
  var PACE = 2; // ← the dial (2026-11-22: Mudaber asked for more challenge)
  var BY_PACE = {
    1: { stepUp: 4, minLevel: 0, fluentFirstKeyMs: 3000, fluentTotalMs: 5000, bossShare: 0.25, bossPerStop: 1 },
    2: { stepUp: 3, minLevel: 1, fluentFirstKeyMs: 2500, fluentTotalMs: 4000, bossShare: 0.45, bossPerStop: 1 },
    3: { stepUp: 2, minLevel: 2, fluentFirstKeyMs: 2000, fluentTotalMs: 3500, bossShare: 0.65, bossPerStop: 2 },
  };
  var cfg = BY_PACE[PACE] || BY_PACE[2];
  cfg.pace = PACE;
  cfg.bossEvery = 3;
  // Until the social studies test (Tue 8 Dec 2026, 3:30 pm): every other stop, so the seven lands come up often enough.
  // Mudaber 12/6 evening: meet both goals (lands by Tuesday, lessons 6-1 to 6-4), so a boss stop may ask two questions until then.
  if (Date.now() < new Date(2026, 11, 8, 15, 30).getTime()) { cfg.bossEvery = 2; cfg.bossPerStop = 2; }
  // Mudaber 12/6 night: drop the easy mental maths. Every stop question is a school question (the lands until the test,
  // lessons 6-1 to 6-4, grammar, spelling, earlier maths), pitched hard, measured quickly, not drilled.
  // This replaces Gretchen's 11/22 rule of 5 quick facts at every stop; facts = true brings it back.
  cfg.facts = false;
  cfg.stopMin = 2;      // school questions he must finish at each stop (a stop he quit costs one more)
  cfg.stopMax = 4;      // the most one stop asks, however many he misses
  cfg.twicePerStop = Date.now() < new Date(2026, 11, 8, 15, 30).getTime() ? { lands: 1 } : {}; // any other skill comes once per stop at most
  cfg.stepUp = 2;       // two right in a row moves him up a level
  cfg.minLevel = 2;     // a skill he has not met yet starts at its third level (maths: lesson 6-4 size; grammar: the hardest)
  cfg.hootMic = false;          // old hold-to-talk button (replaced by Talk to Hoot below)
  cfg.hootVoice = true;         // 🦉 Ask Hoot: live voice conversation (ElevenLabs agent), on Home and every stop
  cfg.hootVoiceMinPerDay = 10;  // cost guard: total minutes of Hoot calls per day (each call also ends at 2 min)
  // 2026-12-30: until the social studies test (Tue 5 Jan 2027, 3:30 pm) every stop is ONE mastery board (match.js): everything
  // on that test, chosen by what is still weak. Then the stops go back to the school questions above by themselves.
  cfg.match = Date.now() < new Date(2027, 0, 5, 15, 30).getTime();
  if (cfg.match) { cfg.stopMin = 1; cfg.stopMax = 1; }
  window.__LEARN = cfg;
})();
