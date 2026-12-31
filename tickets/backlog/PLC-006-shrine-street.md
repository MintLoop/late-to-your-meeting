# PLC-006: The shrine road

A quiet road that leads to a shrine on a clear winter afternoon. Red gates stand over the sidewalk, stone lanterns and paper charms
line the kerb, low wooden houses, and a very large red gate closes the street. Calm, open, golden light.

Write `places/candidates/PLC-006.json`. Read `places/README.md` for the fields and the coordinates, and copy the shape of
`places/example.json`. Do not reuse its shops, props or colours.

- This place will also be a district in Arcade, where the street is narrower: keep every prop between x -2.6 and 6.6. Wider ones
  are left out there.
- The player runs through this in ten seconds on a phone, in chunky low-resolution 3D. A few big, clear, recognisable shapes
  beat many small ones. Build each prop from boxes the way you would build it from toy bricks: a base, a body, a top, a detail.
- Give it one clear idea and two or three main colours, with one bright accent in the shop signs and glowing boxes.
- It is winter and there is snow everywhere. `name` up to 24 characters. `line` is one dry office-worker sentence, up to 58
  characters. No exclamation marks, no real brands.
- Ice must stand out from the pavement. The checker measures it.

```json
{"output": "places/candidates/PLC-006.json", "check": "node tools/check_places.js places/candidates/PLC-006.json", "type": "PRODUCT", "capability": "set designer"}
```
