# SKN-002: Twelve colour sets

Twelve colour schemes for the standard shoes and suit. Each needs an idea behind it that the name makes clear, such as a
time of day, a train line colour, a drink or a season. Spread them out: some dark and formal, some pale, a few loud. Not
twelve shades of navy. A good scheme has two or three main colours and one small bright accent in `buckle` or `stripe`.

Write one JSON file in this exact shape. `skins` holds exactly 12 of these objects, each with every field:

```
{ "name": "Set title", "kind": "colours", "skins": [
  { "name": "Standard Issue", "line": "Regulation shoes. No grip whatsoever.", "shape": "oxford", "shine": 90,
    "colors": { "shoe": "#17151c", "sole": "#8a5f38", "accent": "#17151c", "trousers": "#2d3060", "stripe": "#2d3060",
      "glove": "#2b2a33", "cuff": "#eff1ff", "bag": "#3a2f31", "trim": "#282123", "buckle": "#d6a748" },
    "pattern": "plain",
    "sound": { "step": { "pitch": 900, "ring": 0.9, "volume": 0.4, "length": 0.07 },
      "ice": { "pitch": 3400, "ring": 5, "volume": 0.5, "length": 0.06 }, "extra": null } }
] }
```

That example is what the player wears now. Do not include it. The player looks down and sees their own shoes and trouser
legs, a sleeve with a cuff and glove, and a briefcase.

- `name`: 3 to 20 characters. `line`: one dry sentence or two short ones, at most 58 characters. The humour is deadpan:
  nobody is cruel, everyone is tired. No exclamation marks, emoji, long dashes, swearing or real brands.
- `shape`: oxford, loafer, sneaker, boot, geta or slipper. `accent` is the strap, laces, boot collar or slipper trim. In
  geta and slippers the sock shows, and it uses the `cuff` colour. In geta, `shoe` is the wooden board.
- `pattern`: plain, pinstripe or check, drawn on trousers and sleeve in the `stripe` colour. `shine`: 0 cloth, 100 polished.
- Colour sets keep `shape` "oxford" and copy the whole `sound` object from the example exactly. Only colours, pattern,
  shine, name and line change. The checker rejects schemes that look alike.

```json
{"output": "skins/candidates/SKN-002.json", "check": "node tools/check_skins.js skins/candidates/SKN-002.json", "type": "PRODUCT", "capability": "skin designer"}
```
