# WIN-003 Carry-on bags and corporate jazz cases

```json
{"output": "WIN-003.txt", "check": "node -e \"const r=require('fs').readFileSync('WIN-003.txt','utf8').trim().split(/\\r?\\n/);if(r.length!==24||r.some(x=>x.split('|').length!==7))throw Error('Expected 24 lines with 7 fields each');console.log('RESULT: PASS')\"", "type": "ART", "capability": "collection designer"}
```

Menta, design every item yourself. Codex will compile your art direction into game objects. Write only plain text rows, one per design, no header, no markdown, no blank lines. Use a pipe | between fields. Colors are six hex digits without #. Original, funny, dry English commuter humor. No brands, licensed characters or real people. No exclamation marks. No extra research needed. Write the file immediately.
24 matching bags in this order: 12 Airport Security (black box, baggage, flight cases etc), 6 Hostile Takeover (corporate excess), 6 Midnight Jazz (instruments and nightlife). Format:
name|joke|shape|bagColor|trimColor|buckleColor|charm
Names 3-20 characters, dry jokes 3-54. Each group of twelve should use all seven shapes: briefcase, suitcase, tote, paper, duffel, bundle, box. No more than 3 each per twelve. Bold colors with high contrast between the three colors. Charm: cat, fuji, daruma, bell, fox, star, fish, leaf, moon, bolt, lantern, bear.
