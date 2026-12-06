/* Difficulty dial for Parker's learning (changed from Mudaber's side; push the site and it applies on his next stop).
 * pace 1 = gentle, 2 = push, 3 = hard. Each pace sets the values below; any value can also be set directly.
 *   stepUp            right answers in a row to move up a level
 *   minLevel          lowest level any skill can sit at (0 = the first level; maths has 4 levels, grammar 3)
 *   fluentFirstKeyMs  a fact only counts as FAST if he starts typing within this many ms ...
 *   fluentTotalMs     ... and finishes within this many ms
 *   bossShare         chance a stop includes a boss (school) question, rising to 0.85 as facts get fluent
 *   bossPerStop       most boss questions in one stop
 *   bossEvery         a boss question can come every Nth stop (3 = one stop in three)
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
  cfg.hootMic = false;          // old hold-to-talk button (replaced by Talk to Hoot below)
  cfg.hootVoice = true;         // 🦉 Ask Hoot: live voice conversation (ElevenLabs agent), on Home and every stop
  cfg.hootVoiceMinPerDay = 10;  // cost guard: total minutes of Hoot calls per day (each call also ends at 2 min)
  window.__LEARN = cfg;
})();
