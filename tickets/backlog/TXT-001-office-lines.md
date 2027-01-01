# TXT-001: The game's deadpan lines

The humour is a deadpan Japanese office: nobody is cruel, everyone is disappointed. Write `lines.js` in this exact shape:

    const LINES = {
      made: ['Morning. We are waiting for Tanaka.'],
      madeLate: ['You are on time. Technically.'],
      late: ["We started. Tanaka's presenting your slides."],
      remote: ['Please join remotely.'],
      doubleLost: ['...'], warriorLost: ['...'], bonusWon: ['...'], bonusLost: ['...'], pto: ['...'], sleepOver: ['...'],
    };
    if (typeof module !== 'undefined') module.exports = LINES;

- made: 10 lines, said at the office door between days. madeLate: 5, for arriving with under a second left.
- late: 8, for a missed meeting. remote: 4, for running out of health (keep "Please join remotely." first).
- doubleLost: 4, the whole score is gone. warriorLost: 4, the week failed but the score is safe.
- bonusWon and bonusLost: 4 each, for reaching or missing the restaurant or karaoke on Friday night.
- pto: 4, for taking the day off instead of gambling. sleepOver: 6, for the end of a 3 a.m. run.
- 4 to 58 characters each, all different. One dry sentence or two short ones. No exclamation marks, no emoji, no swearing,
  no real brands, nothing about real injury or death.

```json
{"output": "lines.js", "check": "node tools/check_lines.js", "type": "PRODUCT", "capability": "copywriting"}
```
