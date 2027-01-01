# TXT-002: Lines for Arcade

Arcade is a new endless mode: the player runs street after street, flicking round corners, always late. Add two lists to `lines.js`.
Keep every existing line exactly as it is.

- `arcade`: 10 lines for the end of a run, when time or health runs out somewhere in the city. The office has stopped expecting you,
  the map has run out of patience, the street goes on without you.
- `bonk`: 5 very short lines, at most 24 characters, for running straight into the snowbank at a corner.

Lines are 4 to 58 characters, all different from each other and from the existing ones. One dry sentence or two short ones, deadpan.
No exclamation marks, no emoji, no swearing, no real brands, nothing about real injury or death.

```json
{"output": "lines.js", "check": "node tools/check_lines.js arcade", "type": "PRODUCT", "capability": "copywriting"}
```
