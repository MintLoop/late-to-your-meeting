# BAG-011: Bags Quest loot

Twelve bags around one idea: what a fantasy adventurer carries to a quarterly review. The player sees the bag swinging in one hand all the time.
Nods are welcome, copies are not: use the genre, the mood and the cliches that everybody shares. No names, characters, logos, catchphrases
or exact costumes that belong to a film, game, show, band or company. Go as far as you like with colour and ideas.

Write one JSON file in this exact shape, with exactly 12 bags:

```
{ "name": "Set title", "kind": "bags", "bags": [
  { "name": "Standard Issue", "line": "Holds one laptop and no hope.", "shape": "briefcase",
    "colors": { "bag": "#3a2f31", "trim": "#282123", "buckle": "#d6a748" } }
] }
```

That example is the standard bag. Do not include it.

- `shape` is one of these. Use every shape at least once and none more than 3 times:
  briefcase; suitcase (a cabin case with wheels, `buckle` is the zip line); tote (cloth, `buckle` is the print on its side);
  paper (a gift shop carrier bag, `buckle` is the label); duffel; bundle (a lunch box wrapped in cloth, `trim` is the band);
  box (a cardboard box with your desk in it, `trim` is the tape, `buckle` is the plant pot).
- The colours must suit the thing: cardboard is brown, a gift bag may be loud. `trim` and `buckle` must stand out from `bag`.
- `name`: 3 to 20 characters. `line`: one dry sentence or two short ones, at most 58 characters, a different joke each time.
  Deadpan: nobody is cruel, everyone is tired. No exclamation marks, emoji, long dashes, swearing or real brands.

```json
{"output": "skins/candidates/BAG-011.json", "check": "node tools/check_bags.js skins/candidates/BAG-011.json", "type": "PRODUCT", "capability": "skin designer"}
```
