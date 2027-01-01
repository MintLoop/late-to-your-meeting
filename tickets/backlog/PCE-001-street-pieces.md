# PCE-001: Street pieces for Arcade

Arcade is an endless run. Streets are joined by corners, and every street is put together from 10 m pieces that the game shuffles.
Write `pieces.js` with 24 to 40 pieces. The 10 pieces already in the file are a start: keep them exactly, in place, and add yours
below them. Keep the comment at the top and the two export lines at the bottom.

- Ice is `[start, end, slush side]` in metres from the start of the piece, inside 0.5 to 9.5. The slush side is a slow but safe
  way round. Up to 3 patches, at least 1.5 m apart, in order. `vending` is an optional coffee machine, 1 m clear of ice.
- `tier` is how hard it is: 1 easy, 2 normal, 3 hard, 4 brutal. The checker sends bots over each piece and measures the seconds
  they lose. The tier must match what is measured, so run it early, look at the numbers and change the tier or the ice.
- At least 4, 6, 6 and 4 pieces of tiers 1 to 4, and 4 to 8 with a machine.
- Every piece should ask the player for something different: brake late, pick a side, keep a rhythm, resist the coffee. Names are
  3 to 20 characters and say what it feels like.

```json
{"output": "pieces.js", "check": "node tools/check_pieces.js", "type": "PRODUCT", "capability": "level designer"}
```
