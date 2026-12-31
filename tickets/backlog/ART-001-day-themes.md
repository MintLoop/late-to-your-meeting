# ART-001: Eight street themes

Every commute happens on the same model of a Sapporo street. A theme recolours it so that each day feels like a different
place and weather. Write `themes.js` in this exact shape, with exactly 8 entries in this order:

0 Monday, clear blue morning. 1 Tuesday, heavy snow and grey light. 2 Wednesday, golden sunrise. 3 Thursday, thick pale fog.
4 Friday, pink and violet dawn. 5 night with warm shop light, for a restaurant street. 6 night with neon magenta and cyan,
for a karaoke street. 7 three in the morning, deep teal and lonely.

    const THEMES = [
      { name: 'Clear Monday', skyTop: '#6d88e2', skyMid: '#a9bcf8', skyLow: '#d3dcff', fog: '#b4c2f6', fogNear: 16, fogFar: 95,
        light: '#d5defe', ground: '#7d83ad', lightPower: 0.86, sun: '#ffffff', sunPower: 0.32,
        road: '#5b5f7c', pavement: '#82839a', snow: '#ccd5fb', ice: '#262c4c', shine: ['#ffd98a', '#e8a955', '#cbd8ff'],
        walls: ['#8a7f8f', '#6f7793', '#96889a', '#7a7488'], windows: '#ffd88f', lit: 0.45, office: '#73748c', snowfall: 1 },
    ];
    if (typeof module !== 'undefined') module.exports = THEMES;

Entry 0 above is the current look. Keep it exactly. Colours are 6-digit hex.
- `lit` is the share of lit windows, 0 to 1: high at night. `snowfall` is 0 to 3: how much is falling.
- Fair play: ice has to stand out from the pavement in every theme, and snow must stay lighter than the pavement. The
  checker measures both. At night the pavement may be dark, so the ice may be darker still or clearly bluer and brighter.
- The themes must look clearly different from one another, not eight shades of blue.

```json
{"output": "themes.js", "check": "node tools/check_themes.js", "type": "PRODUCT", "capability": "art direction"}
```
