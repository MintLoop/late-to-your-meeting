# SKN-003: Two offices, one commute

Five pairs of outfits, ten skins. Each pair shows the same work problem in Japan and in the United States, such as the
last train and the red-eye flight, or the compulsory team dinner and the compulsory team picnic. The joke is always how
alike the two working lives are. Laugh at offices, bosses and schedules, never at a nationality, and use no stereotypes
about how people look or speak. Do not use the two examples above.

Write one JSON file in this exact shape. `skins` holds 10 of these objects, each with every field:

```
{ "name": "Set title", "kind": "pairs", "skins": [
  { "name": "Standard Issue", "line": "Regulation shoes. No grip whatsoever.", "shape": "oxford", "shine": 90,
    "colors": { "shoe": "#17151c", "sole": "#8a5f38", "accent": "#17151c", "trousers": "#2d3060", "stripe": "#2d3060",
      "glove": "#2b2a33", "cuff": "#eff1ff", "bag": "#3a2f31", "trim": "#282123", "buckle": "#d6a748" },
    "pattern": "plain",
    "sound": { "step": { "pitch": 900, "ring": 0.9, "volume": 0.4, "length": 0.07 },
      "ice": { "pitch": 3400, "ring": 5, "volume": 0.5, "length": 0.06 }, "extra": null },
    "pair": "The shared problem", "office": "Japan" }
] }
```

That example is what the player wears now. Do not include it. The player looks down and sees their own shoes and trouser
legs, a sleeve with a cuff and glove, and a briefcase.

- `name`: 3 to 20 characters. `line`: one dry sentence or two short ones, at most 58 characters. The humour is deadpan:
  nobody is cruel, everyone is tired. No exclamation marks, emoji, long dashes, swearing or real brands.
- `shape`: oxford, loafer, sneaker, boot, geta or slipper. `accent` is the strap, laces, boot collar or slipper trim. In
  geta and slippers the sock shows, and it uses the `cuff` colour. In geta, `shoe` is the wooden board.
- `pattern`: plain, pinstripe or check, drawn on trousers and sleeve in the `stripe` colour. `shine`: 0 cloth, 100 polished.
- `sound` is made from filtered noise. Low `pitch` is a heavy thud, high is a light click. High `ring` sounds hollow or
  metallic, low sounds dull. `extra` is null or a short second note that slides, such as a rubber squeak, a wooden clack
  or a tiny bell: `{ "from": 700, "to": 1300, "volume": 0.05, "length": 0.08, "every": 2, "wave": "sine" }`. `every` 2
  means every second step. `wave`: sine, triangle, square or sawtooth. Players hear it hundreds of times, so keep it subtle.
  The sound must suit the shoe: geta clack, slippers shuffle, boots thud.
- The number limits are in `RANGES` in skins.js. The checker also rejects skins that look or sound alike.
- `pair` is the shared problem, 3 to 24 characters, spelled the same on both skins. `office` is "Japan" or "US", one each.

```json
{"output": "skins/candidates/SKN-003.json", "check": "node tools/check_skins.js skins/candidates/SKN-003.json", "type": "PRODUCT", "capability": "skin designer"}
```
