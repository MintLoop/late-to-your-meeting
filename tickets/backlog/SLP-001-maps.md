# SLP-001 AI Slop Arcade micro maps

```json
{"output": "SLP-001.txt", "check": "node -e \"const r=require('fs').readFileSync('SLP-001.txt','utf8').trim().split(/\\r?\\n/);if(r.length!==9||r.some(x=>x.split('|').length!==8))throw Error('Expected 9 lines with 8 fields each');console.log('RESULT: PASS')\"", "type": "ART", "capability": "arcade designer"}
```
Menta, invent nine completely bizarre original absurdist tiny sprint maps. Write SLP-001.txt immediately. Nine plain pipe-delimited rows, no header. No brands or recognizable characters. Each row:
title|dry punchline|sky hex without #|building hex without #|giant absurd landmark|leg lengths|sides|hazard
Title max 22 chars, punchline max 49 chars. Landmark must be one of these, use each once in any order: fish, toilet, eyeball, banana, toast, UFO, cat, egg, tooth. Invent an absurd world around each. Lengths either one number 18-26 or two numbers 15-21 comma separated. Sides L or R per leg e.g. LR. Hazard one of: pigeon, copier, luggage, ice. Vary layouts. Codex builds geometry, rewards, rotations.
