# RTE-001: Sixteen Classic routes

Classic mode is an endless streak of short commutes. It needs 16 hand-made routes that get harder in order.

Write `routes.js` in this exact shape, with 16 entries:

    // Classic mode routes, easiest first.
    const ROUTES = [
      { name: 'Short title', par: 9.4, door: 28, side: -1, ice: [[9, 11, 'right']], vending: 14, theme: 0 },
    ];
    if (typeof module !== 'undefined') module.exports = ROUTES;

- `par` is the careful bot's arrival time in seconds. The checker prints the right number for every route: copy it in.
- `side` is the side the office is on: -1 left, 1 right. Use each side at least 6 times.
- `ice` is a list of [start, end, 'left' or 'right'], in metres. `vending` is optional, metres, on dry ground. Use 4 to 7.
- `theme` is 0 to 7. Neighbouring routes never share one.
- **Variety is the point.** Earlier levels all began with ice at 9 to 11 m. Here first patches must start anywhere from 5
  to 13 m, doors range from 24 to 32 m, and no two routes may be alike.
- Names: 16 different ones, short and dry, like an office worker's inner voice. No real brands.

Suggested way of working: write a small script outside the repo that proposes layouts and measures them with the bots, then
pick good ones and give each a name that fits. Then run the checker and fix every FAIL line.

```json
{"output": "routes.js", "check": "node tools/check_routes.js", "type": "PRODUCT", "capability": "level designer"}
```
