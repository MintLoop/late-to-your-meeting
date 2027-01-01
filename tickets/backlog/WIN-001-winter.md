# WIN-001 Six interiors, six streets and eight obstacles

```json
{"output": "WIN-001.txt", "check": "node -e \"const r=require('fs').readFileSync('WIN-001.txt','utf8').trim().split(/\\r?\\n/);if(r.length!==20||r.some(x=>x.split('|').length!==7))throw Error('Expected 20 lines with 7 fields each');console.log('RESULT: PASS')\"", "type": "ART", "capability": "collection designer"}
```

Menta, design every item yourself. Codex will compile your art direction into game objects. Write only plain text rows, one per design, no header, no markdown, no blank lines. Use a pipe | between fields. Colors are six hex digits without #. Original, funny, dry English commuter humor. No brands, licensed characters or real people. No exclamation marks. No extra research needed. Write the file immediately.
20 rows, 7 fields per row. Names up to 20 characters and jokes up to 54. In order:
First 6 rooms: Showa Nostalgia, Tokyo Minimalist, Gamer Cave, Cat Landlord, Corporate Nightmare, Ridiculous Luxury. Format name|joke|wallColor|floorColor|beddingColor|accentColor|signature furniture. Make the Cat Landlord and Corporate Nightmare absurd.
Next 6 street designs: airport runway, stock exchange, night cherry blossoms, frozen marina, jazz district, endless outdoor cubicle office. Format name|joke|skyMidColor|horizonColor|facadeColor|accentColor|three shop signs separated by commas (each 3-7 uppercase letters). Make the sky palettes striking and distinct.
Last 8 obstacle designs: rolling office chair, escaped photocopier, curling stone, bowing businessman, pigeon conference, hotel luggage trolley, dancing inflatable, giant salary envelope. Format name|joke|mainColor|trimColor|highlightColor|movement (still, crossing or sliding)|distinctive physical detail.
