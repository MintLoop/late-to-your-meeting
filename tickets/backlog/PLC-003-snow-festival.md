# PLC-003: Snow festival week

The week of the snow festival. Big blocky snow sculptures stand along the road side, food stalls glow, strings of lights
cross overhead, and a huge snow castle closes the street. Bright, pale and a little absurd to be late in.

Write `places/candidates/PLC-003.json`. Read `places/README.md` for the fields and the coordinates, and copy the shape of
`places/example.json`. Do not reuse its shops, props or colours.

- The player runs through this in ten seconds on a phone, in chunky low-resolution 3D. A few big, clear, recognisable shapes
  beat many small ones. Build each prop from boxes the way you would build it from toy bricks: a base, a body, a top, a detail.
- Give it one clear idea and two or three main colours, with one bright accent in the shop signs and glowing boxes.
- It is winter and there is snow everywhere. `name` up to 24 characters. `line` is one dry office-worker sentence, up to 58
  characters. No exclamation marks, no real brands.
- Ice must stand out from the pavement. The checker measures it.

```json
{"output": "places/candidates/PLC-003.json", "check": "node tools/check_places.js places/candidates/PLC-003.json", "type": "PRODUCT", "capability": "set designer"}
```
