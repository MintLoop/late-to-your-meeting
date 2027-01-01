# APT-001 Design six Sapporo apartments and their upgrades

```json
{"output":"apartments.json","check":"node -e \"const a=require('./apartments.json'); if(a.length!==6||a.some(r=>r.colors.length!==8||r.props.length!==3||!r.name||!r.line||!r.upgrade))throw Error('Check rooms');console.log('RESULT: PASS')\"","type":"ART","capability":"apartment designer"}
```

Menta, design the apartment progression for Ben's game. Write ONLY apartments.json as an array of six objects. No code. Each is a complete charming original pixel art interior art direction for a morning in snowy Sapporo. Codex will build a renderer from your choices. From cramped starter rental to lavish penthouse, six distinct personalities with increasing luxury. Every home has a window, bed, clock and table. Give each one these fields:
- name: memorable English room name up to 22 characters.
- line: one wry commuter joke up to 70 characters, no brands or references to existing characters.
- upgrade: concrete short description of the most exciting visible improvement or starter features, up to 48 characters.
- colors: eight #rrggbb hex strings in exact order wall, floor, wood, bedding, rug, accent, sky top, sky horizon. Make cohesive but contrasting palettes, dawn light, legible furniture.
- bed: futon, single, double or canopy
- window: small, wide, tall or panoramic
- floor: boards, tatami, tile or marble
- props: exactly three distinct values from plant, books, ramen, laptop, bonsai, cat, coffee, record, fish, flowers, telescope, chandelier, suitcase, heater, painting, guitar, lamp, bicycle. Pick meaningful upgrade details. Do not repeat the same trio. Include a cat somewhere.
- price: in order 0, 15000, 60000, 200000, 650000, 2000000.
Your output determines the visuals, so describe only what the listed selections can show. Reply briefly.
