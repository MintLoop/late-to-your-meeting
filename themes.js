// themes.js: eight street looks for the same Sapporo street model. One per day of the week.
// Keys and ranges are checked by tools/check_themes.js.
const THEMES = [
  // 0 Monday, clear blue morning. The original look, kept exactly as given.
  { name: 'Clear Monday', skyTop: '#6d88e2', skyMid: '#a9bcf8', skyLow: '#d3dcff', fog: '#b4c2f6', fogNear: 16, fogFar: 95,
    light: '#d5defe', ground: '#7d83ad', lightPower: 0.86, sun: '#ffffff', sunPower: 0.32,
    road: '#5b5f7c', pavement: '#82839a', snow: '#ccd5fb', ice: '#262c4c', shine: ['#ffd98a', '#e8a955', '#cbd8ff'],
    walls: ['#8a7f8f', '#6f7793', '#96889a', '#7a7488'], windows: '#ffd88f', lit: 0.45, office: '#73748c', snowfall: 1 },

  // 1 Tuesday, heavy snow and grey light. Everything desaturated, snowfall maxed.
  { name: 'Snowy Tuesday', skyTop: '#9aa1a8', skyMid: '#b4bac0', skyLow: '#ccd1d5', fog: '#c6ccd1', fogNear: 10, fogFar: 55,
    light: '#d8dce0', ground: '#9aa1a8', lightPower: 0.84, sun: '#e8eaec', sunPower: 0.14,
    road: '#6c7176', pavement: '#8d9196', snow: '#eef1f4', ice: '#22262e', shine: ['#c9ced6', '#aab0b9', '#e4e8ec'],
    walls: ['#8a8d92', '#767a80', '#94979c', '#7e8288'], windows: '#dfe3e6', lit: 0.3, office: '#7f8388', snowfall: 3 },

  // 2 Wednesday, golden sunrise. Warm amber light, long shadows, low fog.
  { name: 'Golden Wednesday', skyTop: '#8a5a9c', skyMid: '#e08a4e', skyLow: '#ffc46b', fog: '#f2b46a', fogNear: 20, fogFar: 120,
    light: '#ffe8d2', ground: '#8f7f96', lightPower: 0.84, sun: '#ffe2b0', sunPower: 0.34,
    road: '#6a5c66', pavement: '#8c8088', snow: '#f4e2dc', ice: '#1e2a4a', shine: ['#ffd27a', '#e89a4a', '#ffbe5e'],
    walls: ['#9c7a6a', '#8a6a5c', '#a8846e', '#7e6252'], windows: '#ffdf9a', lit: 0.5, office: '#8a7460', snowfall: 0 },

  // 3 Thursday, thick pale fog. Fog closes right in, colours washed to near-white.
  { name: 'Foggy Thursday', skyTop: '#b3ab9a', skyMid: '#d2cbb2', skyLow: '#e4d9ba', fog: '#ded3b6', fogNear: 4, fogFar: 42,
    light: '#e6e0cc', ground: '#b4b0a0', lightPower: 0.98, sun: '#f0ead6', sunPower: 0.08,
    road: '#7a776a', pavement: '#9a9c8e', snow: '#f2efe2', ice: '#232830', shine: ['#c6c0aa', '#adb0a0', '#d8d6c4'],
    walls: ['#9a9888', '#87867a', '#a3a092', '#8e8d80'], windows: '#e8e2c8', lit: 0.2, office: '#8b8a7c', snowfall: 0 },

  // 4 Friday, pink and violet dawn. Magenta sky over cool violet street.
  { name: 'Pink Friday', skyTop: '#5e3a7e', skyMid: '#b45e96', skyLow: '#f09ab4', fog: '#e492ac', fogNear: 14, fogFar: 80,
    light: '#f4b8d0', ground: '#7a5e7e', lightPower: 0.78, sun: '#ffe0ec', sunPower: 0.3,
    road: '#584a66', pavement: '#7e7089', snow: '#f2d8e8', ice: '#1c2440', shine: ['#ff9ab8', '#d86a92', '#f4c0d4'],
    walls: ['#7e5e78', '#6a4e68', '#8c6a84', '#5e465e'], windows: '#ffd0e0', lit: 0.55, office: '#6e5e78', snowfall: 0 },

  // 5 Night, warm shop light: a restaurant street. Dark sky, amber windows, lantern glow.
  { name: 'Warm Restaurant Night', skyTop: '#140e1c', skyMid: '#2a1a24', skyLow: '#4a2c2e', fog: '#452a2c', fogNear: 12, fogFar: 70,
    light: '#ffb066', ground: '#2e2226', lightPower: 0.5, sun: '#ffd9a0', sunPower: 0.1,
    road: '#241a1e', pavement: '#3e3236', snow: '#e8d8c8', ice: '#4a80c0', shine: ['#ffb066', '#e08a3a', '#ffd9a0'],
    walls: ['#4a3438', '#3a282c', '#573c40', '#332226'], windows: '#ffb85e', lit: 0.75, office: '#3a2c2e', snowfall: 0 },

  // 6 Night, neon magenta and cyan: a karaoke street. Dark sky, hot pink and electric blue light.
  { name: 'Neon Karaoke Night', skyTop: '#0e0a1a', skyMid: '#1a1038', skyLow: '#30185c', fog: '#2e1858', fogNear: 10, fogFar: 75,
    light: '#ff4fa8', ground: '#1e1428', lightPower: 0.55, sun: '#ff9ad0', sunPower: 0.12,
    road: '#181022', pavement: '#332840', snow: '#d8c8ec', ice: '#4a80c0', shine: ['#ff4fa8', '#3ae0ff', '#c86aff'],
    walls: ['#3a2444', '#2c1a36', '#462a52', '#241430'], windows: '#ff5ec4', lit: 0.8, office: '#2e2038', snowfall: 0 },

  // 7 Three in the morning. Deep teal dark, almost nobody awake, cold and lonely.
  { name: 'Lonely 3am', skyTop: '#041418', skyMid: '#0a2228', skyLow: '#123238', fog: '#113036', fogNear: 8, fogFar: 60,
    light: '#a8d4de', ground: '#3c6470', lightPower: 0.85, sun: '#c8dce0', sunPower: 0.06,
    road: '#0a161a', pavement: '#1e2e34', snow: '#b8ccd2', ice: '#3e8a94', shine: ['#7ab0bc', '#4a7a86', '#a0c4cc'],
    walls: ['#2e464e', '#263c44', '#38525a', '#22363e'], windows: '#8ab4be', lit: 0.42, office: '#18282e', snowfall: 1 },
];
if (typeof module !== 'undefined') module.exports = THEMES;