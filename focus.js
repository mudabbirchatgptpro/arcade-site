/* Daily learning focus (edit this file to change what Parker works on; live at his next stop, no app update).
 * weights: how often each skill comes up as a boss question (bigger = more). Gretchen's order: facts (always, every stop),
 *   then class maths, then spelling, then grammar. 0 switches a skill off.
 * updated / why: say who asked for it, so the change is traceable.
 */
(function () {
  // Social studies test (Unit 1 Lesson 3, the seven lands): Tue 8 Dec 2026. Until 3:30 pm that day the lands come first;
  // after that this file switches itself to the maths-first weights, with the lands as light review.
  var beforeTest = Date.now() < new Date(2026, 11, 8, 15, 30).getTime();
  window.__FOCUS = {
    version: '2026-12-06c',
    updated: '2026-12-06',
    why: 'Gretchen 12/6: social studies test Tue 12/8 (he has a C), then long division with decimals, lessons 6-1 to 6-4; 84% on the whole-number test. 12/6 session: he swapped Northwest Coast and California-Intermountain on the map and read 5.2 ÷ 8 backwards. Mudaber 12/6 night: no quick facts; grammar and earlier maths back in the mix as hard review; lands still first until the test.',
    weights: beforeTest ? {
      lands: 45,
      'dec-div': 16, 'pow10-div': 5, 'est-div': 5, 'long-div': 6, 'rem-word': 3, 'zeros-div': 1, 'dec-mul': 3,
      spell: 4,
      sentence: 4, subject: 2, agreement: 3, pronoun: 2, fragrun: 3, verbals: 1, voice: 1, irregular: 1,
    } : {
      lands: 3,
      'dec-div': 30, 'pow10-div': 8, 'est-div': 8, 'long-div': 16, 'rem-word': 7, 'zeros-div': 3, 'dec-mul': 6,
      spell: 10,
      sentence: 6, subject: 3, agreement: 5, pronoun: 3, fragrun: 5, verbals: 3, voice: 2, irregular: 2,
    },
  };
})();
