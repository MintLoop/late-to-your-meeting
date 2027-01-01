// The street: everything you see except your own body. Reads a route and a theme, never changes the game.
//
// World.build(route, look, variety)   makes the street for one commute, or the first part of an endless one.
//                                     For streets joined by corners look is a list, one per district.
//                                     look is a theme (themes.js), or a place: a theme plus its own buildings, shops and props.
// World.turn(n)                      you rounded a corner: street n is now the one you are on.
// World.animate(dt, view)             moves snow, doors, taxi and reflections. view = {x, s, heading, left, near, hour}
//
// Everything is modelled with the office on the left. For a right-hand office the whole street is mirrored.
const World = (() => {
let seed = 5, theme, mirrored = false;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = list => list[rnd() * list.length | 0];

// ---------- pixel textures and simple shapes ----------
function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
const speck = (base, cols, n) => (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let i = 0; i < n; i++) { g.fillStyle = pick(cols); g.fillRect(rnd() * w | 0, rnd() * h | 0, 1 + rnd() * 2 | 0, 1 + rnd() * 2 | 0); }
};
const mat = o => new THREE.MeshLambertMaterial(o.isTexture ? { map: o } : typeof o === 'object' ? o : { color: o });
const glow = o => new THREE.MeshBasicMaterial(o.isTexture ? { map: o } : typeof o === 'object' ? o : { color: o });
function mesh(p, geometry, m, x, y, z) { const b = new THREE.Mesh(geometry, m); b.position.set(x, y, z); p.add(b); return b; }
const box = (p, w, h, d, x, y, z, m) => mesh(p, new THREE.BoxGeometry(w, h, d), m, x, y, z);
function plane(p, w, h, x, y, z, ry, m) { const b = mesh(p, new THREE.PlaneGeometry(w, h), m, x, y, z); b.rotation.y = ry; return b; }
function floor(p, w, d, x, y, z, m) { const b = mesh(p, new THREE.PlaneGeometry(w, d), m, x, y, z); b.rotation.x = -Math.PI / 2; return b; }

// Lighter (k > 0) or darker (k < 0) version of a hex colour.
function shade(hex, k) {
  const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).map(c => Math.round(Math.max(0, Math.min(255, k > 0 ? c + (255 - c) * k : c * (1 + k)))));
  return '#' + v.map(c => c.toString(16).padStart(2, '0')).join('');
}
const grain = (base, k = 0.1) => [shade(base, k), shade(base, -k), shade(base, k / 2), shade(base, k * 2.2)];
const isNight = () => parseInt(theme.skyTop.slice(1, 3), 16) + parseInt(theme.skyTop.slice(3, 5), 16) + parseInt(theme.skyTop.slice(5, 7), 16) < 260;

// Text is drawn backwards on a mirrored street, so it reads the right way round.
function sign(text, bg, fg, w = 128, h = 32, size = 20) {
  return tex(w, h, g => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (mirrored) { g.translate(w, 0); g.scale(-1, 1); }
    g.fillStyle = fg; g.font = `bold ${size}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 1);
  });
}

// ---------- state of the current street ----------
// What an ordinary street has. A place (places/README.md) can change any of it.
const PLAIN = { keep: { trees: true, poles: true, fence: true }, near: { height: [5, 10], width: [6, 12] }, across: { height: [8, 16], width: [8, 14] }, shops: [], props: [], landmark: [] };
let here = PLAIN, landmark = null;
let scene, root, iceTex, slushMat, bankMat, tower, towerTex, faceWas, snow, taxi, doors, doorZ, route, chunks, sparks;

function dispose(group) {
  group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && o.material.map !== iceTex) o.material.map.dispose(); if (o.material !== slushMat && o.material !== bankMat) o.material.dispose(); } });
}

// Ice, slush and snowbanks share one set of textures per street.
function surfaces() {
  // black ice: streaks that slide as you move, so it reads as a reflection
  iceTex = tex(64, 128, (g, W, H) => {
    g.fillStyle = theme.ice; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 150; i++) { g.fillStyle = shade(theme.ice, pick([0.1, 0.22, -0.25, 0.42])); g.fillRect(rnd() * W | 0, rnd() * H | 0, 1 + rnd() * 3 | 0, 4 + rnd() * 13 | 0); }
    for (let i = 0; i < 26; i++) { g.fillStyle = pick(theme.shine); g.fillRect(rnd() * W * 0.5 | 0, rnd() * H | 0, 2 + rnd() * 2 | 0, 5 + rnd() * 12 | 0); }
  }, 1, 1.4);
  const slush = shade(theme.snow, -0.2);
  slushMat = mat(tex(16, 64, speck(slush, grain(slush, 0.16), 300), 1, 1));
  bankMat = mat(tex(32, 32, speck(theme.snow, grain(theme.snow, 0.14), 260), 2, 2));
  return { iceTex, slushMat, bankMat };
}
const wear = look => { theme = look.theme || look; here = look.theme ? { ...PLAIN, ...look } : PLAIN; };
// Sky, fog, light and falling snow.
function mood() {
  if (air) { scene.remove(air); air.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); scene.background.dispose(); }
  air = new THREE.Group(); scene.add(air);
  scene.fog = new THREE.Fog(theme.fog, theme.fogNear, theme.fogFar);
  scene.background = tex(4, 128, (g, w, h) => { const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0, theme.skyTop); k.addColorStop(0.55, theme.skyMid); k.addColorStop(1, theme.skyLow); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  air.add(new THREE.HemisphereLight(theme.light, theme.ground, theme.lightPower));
  const sun = new THREE.DirectionalLight(theme.sun, theme.sunPower); sun.position.set(6, 9, 5); air.add(sun);
  snowfall(air);
}

function build(day, look, variety = 1) {
  if (scene) { for (const b of blocks.values()) drop(b); dispose(scene); for (const t of [iceTex, slushMat && slushMat.map, bankMat && bankMat.map]) if (t) t.dispose(); scene.background.dispose(); }
  route = day; joined = !!day.legs; looks = [].concat(look); wear(looks[0]); mirrored = day.side > 0; seed = 5 + variety * 7919; doors = []; chunks = new Map(); blocks = new Map(); sparks = []; air = null;
  scene = new THREE.Scene(); mood();
  root = new THREE.Group(); if (mirrored && !day.legs) root.scale.x = -1; scene.add(root);
  surfaces();
  if (day.legs) { pivot = new THREE.Group(); pivot.matrixAutoUpdate = false; scene.add(pivot); legs = day.legs; turn(0); }
  else if (day.endless) { for (let k = -1; k < 3; k++) addChunk(k); }
  else commute(day);
  far(day.endless ? 90 : day.end);
  taxi.visible = !joined;
  faceWas = '';
}

// ---------- streets joined by corners ----------
// Each street is built as if it turned left, with buildings close on the left and a narrow road on the right, and mirrored if
// it turns right. `pivot` moves the whole neighbourhood so that the street you are on always starts at the origin.
const TIGHT = 1.95, OPEN = 7, DEEP = 6;
let joined = false, street_things = [], legs, blocks = new Map(), pivot, looks, air;
function drop(b) { pivot.remove(b.group); const { iceTex: i, slushMat: m, bankMat: k } = b.kit; b.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); i.dispose(); for (const q of [m, k]) { q.map.dispose(); q.dispose(); } }
const lookOf = n => looks[legs[n].district % looks.length];
function turn(n) {
  const old = theme;
  for (let k = n; k <= n + 2 && k < legs.length; k++) if (!blocks.has(k)) addBlock(k);
  for (const [k, b] of blocks) if (k < n - 1) { drop(b); blocks.delete(k); }
  route = legs[n]; mirrored = route.side > 0; wear(lookOf(n)); ({ iceTex, slushMat, bankMat } = blocks.get(n).kit);
  pivot.matrix.copy(blocks.get(n).frame).invert(); pivot.matrixWorldNeedsUpdate = true;
  if (n && theme !== old && legs[n].district !== legs[n - 1].district) mood();
  if (tower && n) { tower.position.z = -(route.end + 44); faceWas = ''; }
}
// Oversized floating voxel mascots stay above the road, outside the playable lanes.
const slopArt={
 fish:['    oo   ','   oooo o','  oowoo oo',' oookooooo','poooooo oo','  yyyy  o','    oo   '],
 toilet:['      www','      wcw','      www','wwwwwwwww',' ccccccc ','  wwwww  ','    ww   ','   wwww  '],
 eyeball:['   kkk   ',' kkwwwkk ','kwwcccwwk','kwcckkcwk','kwcckkcwk','kwwcccwwk',' kkwwwkk ','   kkk   '],
 banana:['       k ','      yy ','     yyy ','    yyyy ','  yyyyy  ','kyyyyo   ',' oooo    '],
 toast:[' ooooooo ','owwwwwwwo','owwwwwwwo',' owwyywo ',' owwyywo ',' owkwwko ',' owwppwo ',' ooooooo '],
 UFO:['   ccc   ','  cwwcc  ',' ccccccc ','kkkkkkkkk','pypypypyp','  kkkkk  ','   y y   '],
 cat:['o       o','opo   opo','ooooooooo','owkoookwo','oooowoooo','wwopppoww',' ooooooo '],
 egg:['   www   ','  wwwww  ',' wwwwwww ',' wyyyyyw ','wwyoyoyww','wwyyyyyww',' wwwwwww ','  wwwww  '],
 tooth:[' ww   ww ','wwwwwwwww','wwwwwwwww','wwkwwwkww',' wwwpwww ',' www www ',' ww   ww ',' w     w ']
};
function slopSign(p,icon,L){
  const colors={k:0x201933,w:0xfff9ee,p:0xff467f,y:0xffde38,o:0xf78527,c:0x37cddb};
  const sign=new THREE.Group();p.add(sign);
  sign.position.set(2.9,4.6,-(L-2));
  slopArt[icon].forEach((row,y)=>{
    for(const m of row.matchAll(/([a-z])\1*/g)){
      const w=m[0].length;
      box(sign,w*.45,.46,.62,(m.index+w/2-4.5)*.45,(3.5-y)*.45,0,mat(colors[m[1]]));
    }
  });
  (p.userData.streetMotion??=[]).push(t=>{
    sign.position.y=4.6+.32*Math.sin(t*2);
    sign.rotation.z=.12*Math.sin(t*3);
    sign.rotation.y=.3*Math.sin(t*1.5);
  });
}
function addBlock(k) {
  const t = legs[k], prev = legs[k - 1], next = legs[k + 1] || t, frame = new THREE.Matrix4(), group = new THREE.Group(), p = new THREE.Group();
  if (prev) frame.copy(blocks.get(k - 1).frame).multiply(new THREE.Matrix4().makeTranslation(0, 0, -prev.door)).multiply(new THREE.Matrix4().makeRotationY(-prev.side * Math.PI / 2));
  group.matrixAutoUpdate = false; group.matrix.copy(frame); group.add(p); pivot.add(group);
  mirrored = t.side > 0; p.scale.x = mirrored ? -1 : 1; wear(lookOf(k)); const kit = surfaces(); const movers = []; blocks.set(k, { group, frame, kit, movers });

  // Where the walls start and stop depends on how the streets on either side of this one lie.
  const last = !t.corner, wall = t.door_s0 - 8;            // the last street of an errand ends at a door instead of a corner
  const L = last ? t.end : t.door, on = next.side === t.side, back = prev && prev.side === t.side;
  let a1 = !prev ? -14 : back ? TIGHT + DEEP : -OPEN, a2 = !prev ? -14 : back ? -OPEN : TIGHT + DEEP; const b1 = last ? Math.max(wall, a1 + 1) : L - (on ? TIGHT : OPEN), b2 = last ? L + 12 : L + (on ? OPEN : TIGHT), from = prev ? -1.5 : -14, open = prev ? 2 : -14;
  if(here.icon)slopSign(p,here.icon,L);
  const strip = (w, a, b, x, y, m) => floor(p, w, b - a, x, y, -(a + b) / 2, m);
  strip(3, from, last ? L + 4 : L + 1.5, 0, 0, mat(tex(48, 64, (g, w, h) => { speck(theme.pavement, grain(theme.pavement), 420)(g, w, h); g.fillStyle = shade(theme.pavement, -0.18); g.fillRect(0, 0, w, 1); g.fillRect(w / 2 | 0, 0, 1, h); }, 1, (L + 1.5 - from) / 3)));
  strip(21, Math.min(a1, a2), L + 9, 2.5, -0.08 - k % 3 * 0.01, mat(tex(32, 32, speck(theme.snow, grain(theme.snow, 0.14), 260), 6, 10)));
  strip(OPEN - 2.7, back || !prev ? a2 : 2.7, b2, (OPEN + 2.7) / 2, -0.05 + k % 3 * 0.005, mat(tex(32, 32, speck(theme.road, grain(theme.road, 0.08), 120), 2, L / 3)));
  for (let s = back || !prev ? from - (prev ? 0.6 : 0) : open; s < L + 1.7; s += 0.95) lump(p, 2.2 + rnd() * 0.2, -s, 0.6 + rnd() * 0.2, 0.45 + rnd() * 0.35);
  if (!on && !last) for (let s = b1; s < L - 1.9; s += 0.9) lump(p, -2.1, -s, 0.45, 0.35 + rnd() * 0.2);

  const machines = t.vending, room = b1 - 1, start = Math.max(a1, open), taken = [];
  if (!here.shops.length && k % 2 === 0 && room - start > 14) { const s = Math.ceil(start + 1); if (!machines.some(v => v > s - 1 && v < s + 13)) taken.push([s, s + 12]); }
  const own = ownShops(start, room, taken, machines), gaps = [...taken, ...own.map(q => [q.s, q.s + 6])];
  neighbours(p, a1, b1, gaps, machines);
  for (const q of taken) friendlyMart(p, q[0], 12); for (const q of own) shopfront(p, q.s, q.shop);
  for (let s = a2; s < b2 - 0.5;) { const f = here.across, w = Math.min(between(f.width) * 0.7, b2 - s), h = Math.round(between(f.height) * 0.6) + 1; box(p, DEEP, h, w, OPEN + DEEP / 2, h / 2, -(s + w / 2), wallMat(w * 4, h * 4, pick(theme.walls), 11, 12, 7, 6)); box(p, DEEP + 0.3, 0.3, w, OPEN + DEEP / 2, h + 0.1, -(s + w / 2), mat(theme.snow)); s += w; }
  roadside(p, Math.max(open, a2), L + 1.5, 15);
  props(p, Math.max(open, 2), L - 3, room, gaps, machines, OPEN - 0.4);
  ice(p, t.ice); for (const s of machines) machine(p, s);
  stand(p, t.obstacles, movers);

  if (last) {
    if (t.place === 'mart') { const m = mat(0xf26b2c); box(p, 0.54, 0.36, t.end - b1, -1.8, 4.2, -(b1 + t.end) / 2, m); }
    destination(p, t, b1); closed(p, t.end); return;
  }
  // The corner: a time check, and arrows on the far side that you cannot miss.
  if (next.clock) timeCheck(p, L - 2.4);
  const arrows = mirrored ? '\u25B6 \u25B6 \u25B6' : '\u25C0 \u25C0 \u25C0';
  for (const x of [-1, 1]) box(p, 0.1, 1.6, 0.1, x, 0.8, -(L + 1.72), mat(0x2c2f47));
  plane(p, 2.8, 0.95, 0, 1.75, -(L + 1.66), 0, glow(sign(arrows, '#ffd23f', '#c02a1a', 84, 28, 22)));
}

// ---------- one commute with a door at the end ----------
function commute(day) {
  const from = -14, to = day.end + 26, wallStart = day.door_s0 - 8;
  street(root, from, to);
  ice(root, day.ice);
  const shop = day.place || here.shops.length ? null : Math.max(-2, Math.round((wallStart - 12) * pick([1, 1, 0.55, 0])));
  const taken = shop === null ? [] : [[shop, shop + 12]], own = ownShops(from, wallStart, taken, day.vending);
  neighbours(root, from, wallStart, [...taken, ...own.map(q => [q.s, q.s + 6])], [...day.vending]);
  for (const q of own) shopfront(root, q.s, q.shop);
  props(root, from, to, wallStart, [...taken, ...own.map(q => [q.s, q.s + 6])], day.vending);
  if (shop !== null) friendlyMart(root, shop, 12);
  destination(root, day, wallStart);
  for (const s of day.vending) machine(root, s);
  street_things = []; stand(root, day.obstacles, street_things);
  closed(root, day.end);
}

// The street is closed after the door.
function closed(p, end) {
  for (let i = 0; i < 16; i++) lump(p, -1.5 + rnd() * 3.4, -(end + 0.9 + rnd() * 1.8), 0.8 + rnd() * 0.5, 0.7 + rnd() * 0.9);
  box(p, 3, 0.16, 0.1, 0, 1.25, -(end + 0.55), mat(tex(32, 4, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f7f7ff' : '#e8622c'; g.fillRect(i * 4, 0, 4, 4); } })));
}

// ---------- an endless street, 30 m at a time ----------
const CHUNK = 30;
function addChunk(k) {
  if (chunks.has(k)) return;
  const g = new THREE.Group(), a = k * CHUNK, b = a + CHUNK; chunks.set(k, g); root.add(g);
  street(g, a, b);
  ice(g, route.ice.filter(p => p.s0 >= a && p.s0 < b));
  const machines = route.vending.filter(s => s >= a && s < b), shop = k % 2 === 0 && !here.shops.length ? a + pick([2, 15]) : null;
  const blocked = shop !== null && machines.some(s => s > shop - 1 && s < shop + 13);
  const taken = shop === null || blocked ? [] : [[shop, shop + 12]], own = ownShops(a, b, taken, machines);
  neighbours(g, a, b, [...taken, ...own.map(q => [q.s, q.s + 6])], machines);
  for (const q of own) shopfront(g, q.s, q.shop);
  props(g, a, b, b, [...taken, ...own.map(q => [q.s, q.s + 6])], machines);
  if (shop !== null && !blocked) friendlyMart(g, shop, 12);
  for (const s of machines) machine(g, s);
  if (route.gates.some(t => t.s === a)) timeCheck(g, a);
}
function follow(s) {
  const k = Math.floor(s / CHUNK);
  if (!chunks.has(k + 2)) addChunk(k + 2);                 // at most one new piece per frame
  for (const [n, g] of chunks) if (n < k - 1) { root.remove(g); dispose(g); chunks.delete(n); }
}
function timeCheck(p, s) {
  for (const x of [-1.62, 1.62]) { box(p, 0.16, 3.1, 0.16, x, 1.55, -s, mat(0x2c2f47)); box(p, 0.2, 0.5, 0.2, x, 1.2, -s, glow(0xffb347)); }
  box(p, 3.5, 0.62, 0.14, 0, 3.05, -s, mat(0x1a1430));
  plane(p, 3.3, 0.5, 0, 3.05, -s + 0.08, 0, glow(sign('TIME CHECK', '#1a1430', '#ffb347', 96, 15, 14)));
  floor(p, 3, 0.3, 0, 0.026, -s, glow(tex(24, 2, g => { for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#ffb347' : '#1a1430'; g.fillRect(i * 2, 0, 2, 2); } })));
}

// ---------- parts of a street, from a to b metres ----------
function street(p, a, b) {
  const len = b - a, mid = -(a + b) / 2;
  floor(p, 3, len, 0, 0, mid, mat(tex(48, 64, (g, w, h) => { speck(theme.pavement, grain(theme.pavement), 420)(g, w, h); g.fillStyle = shade(theme.pavement, -0.18); g.fillRect(0, 0, w, 1); g.fillRect(w / 2 | 0, 0, 1, h); }, 1, len / 3)));
  floor(p, 24, len, 14.7, -0.06, mid, mat(tex(32, 32, speck(theme.road, grain(theme.road, 0.08), 120), 6, len / 3)));
  floor(p, 8, len, -5.5, -0.05, mid, mat(tex(32, 32, speck(theme.snow, grain(theme.snow, 0.14), 260), 4, len / 3)));
  for (let s = a; s < b; s += 0.95) lump(p, 2.2 + rnd() * 0.25, -s, 0.62 + rnd() * 0.25, 0.5 + rnd() * 0.42);

  roadside(p, a, b, 15);
  const frost = mat(theme.snow);
  for (let s = a; s < b - 1;) {                             // across the road
    const f = here.across, w = Math.min(between(f.width), b - s), h = Math.round(between(f.height));
    box(p, 6, h, w, 17, h / 2, -(s + w / 2), wallMat(40, h * 4, pick(theme.walls), 9, 9, 6, 5)); box(p, 6.3, 0.4, w, 17, h + 0.2, -(s + w / 2), frost);
    s += w + 0.4;
  }
}
// Fence, poles and wires, lamps at night, and trees along the kerb.
function roadside(p, a, b, gap) {
  const len = b - a, mid = -(a + b) / 2, night = isNight();
  const green = mat(0x2f5a52), wood = mat(0x5d566c), dark = mat(0x2c2f47), grey = mat(0x868aa4), bark = mat(0x594850), frost = mat(theme.snow);
  if (here.keep.fence) for (const y of [0.55, 0.95]) box(p, 0.07, 0.09, len, 3.05, y, mid, green);
  if (here.keep.fence) for (let s = Math.ceil(a / 2.4) * 2.4; s < b; s += 2.4) box(p, 0.12, 1.1, 0.12, 3.05, 0.55, -s, green);
  if (here.keep.poles) for (let s = a + 3; s < b; s += gap) {
    box(p, 0.3, 10, 0.3, 2.75, 5, -s, wood); box(p, 2.2, 0.16, 0.16, 2.75, 9, -s, wood); box(p, 1.6, 0.14, 0.14, 2.75, 8.1, -s, wood); box(p, 0.45, 0.8, 0.45, 3.1, 7.2, -s, grey);
    if (night) {                                            // street lamp and its pool of light
      box(p, 1.3, 0.1, 0.12, 2.1, 4.6, -s, wood); box(p, 0.5, 0.14, 0.3, 1.5, 4.5, -s, glow(0xfff0c0));
      floor(p, 3, 5, 0.1, 0.018, -s, new THREE.MeshBasicMaterial({ map: pool('255,214,140', 0.34), transparent: true, depthWrite: false }));
    }
  }
  if (here.keep.poles) for (const x of [1.8, 2.75, 3.7]) box(p, 0.035, 0.035, len, x, 9.1 + x * 0.05, mid, dark);
  if (here.keep.trees) for (let s = a + 9; s < b; s += gap) {
    const tree = new THREE.Group(); tree.position.set(3.7, 0, -s); p.add(tree); box(tree, 0.2, 3, 0.2, 0, 1.5, 0, bark);
    for (let i = 0; i < 6; i++) { const t = box(tree, 0.09, 1.6, 0.09, -Math.sin(i) * 0.5, 3.2, Math.cos(i) * 0.5, i % 2 ? bark : frost); t.rotation.set(Math.cos(i) * 0.7, 0, Math.sin(i) * 0.8); }
  }
}
const between = ([lo, hi]) => lo + rnd() * (hi - lo);
const pool = (colour, strength) => tex(16, 16, g => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) { const d = Math.hypot(x - 7.5, y - 7.5) / 8; g.fillStyle = `rgba(${colour},${Math.max(0, strength * (1 - d)).toFixed(3)})`; g.fillRect(x, y, 1, 1); } });

function wallMat(w, h, colour, stepX, stepY, ww, wh) {
  return mat(tex(Math.max(w | 0, 4), h | 0, (g, W, H) => {
    speck(colour, ['#0000000c', '#ffffff0c'], 220)(g, W, H);
    for (let y = 4; y < H - 12; y += stepY) for (let x = 3; x < W - ww; x += stepX) { g.fillStyle = rnd() < theme.lit ? theme.windows : shade(theme.road, -0.12); g.fillRect(x, y, ww, wh); g.fillStyle = '#2b2f48'; g.fillRect(x + (ww >> 1), y, 1, wh); }
  }));
}

function lump(p, x, z, r, h) { const m = mesh(p, new THREE.DodecahedronGeometry(1, 0), bankMat, x, 0, z); m.scale.set(r, h, r * 1.3); m.rotation.y = rnd() * 6; }

function ice(p, patches) {
  for (const q of patches) {
    const [x0, x1] = mirrored ? [-q.x1, -q.x0] : [q.x0, q.x1], d = q.s1 - q.s0, z = -(q.s0 + d / 2);
    floor(p, x1 - x0, d, (x0 + x1) / 2, 0.022, z, glow(iceTex));
    if (x1 < 1.5) floor(p, 1.5 - x1, d, (1.5 + x1) / 2, 0.024, z, slushMat);
    if (x0 > -1.5) floor(p, x0 + 1.5, d, (x0 - 1.5) / 2, 0.024, z, slushMat);
  }
}

// Buildings on the near side, leaving gaps where shops stand, and snow along their feet.
function neighbours(p, a, b, shops, machines) {
  const roof = mat(theme.snow);
  for (let s = a; s < b - 0.5;) {
    const shop = shops.find(q => s >= q[0] - 0.01 && s < q[1] - 0.01); if (shop) { s = shop[1]; continue; }
    const next = shops.filter(q => q[0] > s).map(q => q[0]).concat(b)[0], e = Math.min(s + between(here.near.width), next), w = e - s, h = Math.round(between(here.near.height));
    box(p, 6, h, w, -4.95, h / 2, -(s + e) / 2, wallMat(w * 4, h * 4, pick(theme.walls), 13, 14, 8, 7)); box(p, 6.3, 0.3, w + 0.1, -4.95, h + 0.1, -(s + e) / 2, roof);
    s = e;
  }
  for (let s = a; s < b - 0.4; s += 0.9) if (!machines.some(v => Math.abs(v - s) < 1.1)) lump(p, -1.88, -s, 0.3 + rnd() * 0.12, 0.22 + rnd() * 0.24);
}

function friendlyMart(p, s, len) {
  const z = -(s + len / 2), K = -1.95, name = sign('FriendlyMart', '#f26b2c', '#ffffff', 104, 18, 14);
  box(p, 6, 3.9, len, K - 3.04, 1.95, z, mat(0x55586f));
  plane(p, len - 0.6, 2.3, K - 0.02, 1.4, z, Math.PI / 2, glow(tex(192, 32, (g, w, h) => {
    g.fillStyle = '#ffe7ad'; g.fillRect(0, 0, w, h); g.fillStyle = '#fffbe8'; for (let x = 4; x < w; x += 30) g.fillRect(x, 2, 20, 2);
    for (let y = 11; y < 30; y += 6) { for (let x = 0; x < w; x += 3) { g.fillStyle = pick(['#e2603a', '#3f8f7a', '#e9b23c', '#f6efe0', '#5a78c8', '#b8443c']); g.fillRect(x, y, 2, 4); } g.fillStyle = '#b98d55'; g.fillRect(0, y + 4, w, 1); }
    g.fillStyle = '#3a3d52'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
  })));
  box(p, 0.5, 0.95, len + 0.2, K + 0.1, 3.1, z, mat(0x2a6fb8)); box(p, 0.54, 0.36, len + 0.22, K + 0.1, 3.28, z, mat(0xf26b2c));
  for (const q of [3, 9]) plane(p, 5.6, 0.9, K + 0.38, 3.1, -(s + q), Math.PI / 2, glow(name));
  plane(p, 1.4, 0.55, K + 0.8, 2.95, -(s - 0.12), 0, glow(sign('24H', '#ffffff', '#f26b2c', 40, 16, 13)));
  box(p, 6.5, 0.35, len + 0.3, K - 2.9, 3.9, z, mat(theme.snow));
  if (isNight()) floor(p, 3, len, 0, 0.019, z, new THREE.MeshBasicMaterial({ map: pool('255,205,120', 0.5), transparent: true, depthWrite: false }));
}

// ---------- a place's own things ----------
// Where its shops go: 6 m each, in turn, wherever there is room on the near side.
function ownShops(a, b, taken, machines) {
  const out = []; if (!here.shops.length) return out;
  for (let s = Math.ceil(a) + 1; s + 6 <= b;) {
    const clash = taken.find(q => s < q[1] + 0.5 && s + 6 > q[0] - 0.5), near = machines.find(v => v > s - 1 && v < s + 7);
    if (clash) { s = Math.ceil(clash[1] + 1); continue; } if (near !== undefined) { s = Math.ceil(near + 1.5); continue; }
    out.push({ s, shop: here.shops[out.length % here.shops.length] }); s += 6 + 5;
  }
  return out;
}
function shopfront(p, s, q) {
  const K = -1.95, z = -(s + 3), h = q.floors * 3 + 0.9;
  box(p, 6, h, 6, K - 3.04, h / 2, z, wallMat(24, h * 4, q.wall, 13, 14, 8, 7)); box(p, 6.3, 0.3, 6.1, K - 3, h + 0.1, z, mat(theme.snow));
  plane(p, 5.2, 2.1, K - 0.02, 1.3, z, Math.PI / 2, glow(tex(80, 32, (g, w, y) => {
    g.fillStyle = q.window; g.fillRect(0, 0, w, y); g.fillStyle = shade(q.window, 0.45); g.fillRect(0, 0, w, 5);
    for (let x = 3; x < w - 6; x += 9) { g.fillStyle = pick(q.goods); const t = 6 + rnd() * 10 | 0; g.fillRect(x, y - 5 - t, 6, t); }
    g.fillStyle = shade(q.window, -0.45); g.fillRect(0, y - 5, w, 5); for (let x = 0; x < w; x += 20) g.fillRect(x, 0, 2, y);
  })));
  box(p, 0.5, 0.3, 5.8, K + 0.1, 2.6, z, mat(+('0x' + q.awning.slice(1)))); box(p, 0.54, 0.14, 5.9, K + 0.1, 2.82, z, mat(theme.snow));
  plane(p, 5, 0.75, K + 0.02, 3.3, z, Math.PI / 2, glow(sign(q.sign, q.board, q.text, 100, 15, 12)));
  box(p, 0.12, 0.72, 0.9, K + 0.35, 3.4, -(s + 0.2), glow(+('0x' + q.board.slice(1))));
  plane(p, 0.95, 0.5, K + 0.75, 3.4, -(s + 0.1), 0, glow(sign(q.sign, q.board, q.text, 72, 15, Math.min(12, 110 / q.sign.length | 0))));
}
// A model is a list of boxes: { size: [w, h, d], at: [x, y, z], color, glow }. x is across, y up, z towards you.
function model(p, boxes, s) {
  for (const b of boxes) { const c = +('0x' + b.color.slice(1)); box(p, ...b.size, b.at[0], b.at[1], b.at[2] - s, b.glow ? glow(c) : mat(c)); }
}
// In joined streets the far pavement is closer. Keep decorative geometry
// within its block. Animation callbacks live and die with their parent group.
function winterFeature(p,q,s,compact) {
  const g=new THREE.Group(), scale=compact?.53:1;
  p.add(g);
  g.scale.setScalar(scale);
  const x=compact?4.75:8.5;
  g.position.set(x,0,-s);
  model(g,q.boxes.map(b=>({...b,at:[b.at[0]-8.5,b.at[1],b.at[2]]})),0);
  const motion={
    Jet(t){
      const phase=(t*.14+s*.05)%1;
      g.position.y=phase**2*15;g.position.z=-s-18*phase;
      g.rotation.x=phase*.36;g.rotation.z=.13*Math.sin(phase*5);
    },
    'Stock chart'(t){
      for(let j=2;j<g.children.length;j++){
        const bar=g.children[j],ratio=.75+.24*Math.sin(t*3+j*1.2);
        bar.scale.y=ratio;bar.position.y=2+q.boxes[j].size[1]*ratio/2;
      }
    },
    Trawler(t){g.position.y=.13+.09*Math.sin(t*1.6+s);g.rotation.z=.06*Math.cos(t*1.6+s)},
    'Eighth notes'(t){g.position.y=.36+.32*Math.sin(t*2+s);g.rotation.z=.11*Math.sin(t*2+s)},
    Workstation(t){g.children[3].visible=Math.floor(t*2+s)%13!==0},
    Sakura(t){g.rotation.z=Math.sin(t+s)*.025},
  }[q.name];
  (p.userData.streetMotion??=[]).push(motion);
}
const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function animateFurniture(group){
  for(const update of group.userData.streetMotion||[])update(time);
}
function props(p, a, b, wallEnd, shops, machines, widest = 99) {
  for (const q of here.props) {
    const special=/^PLC-07[4-9]$/.test(here.id)&&q===here.props[3];
    if (!special&&q.boxes.some(k => k.at[0] + k.size[0] / 2 > widest)) continue;
    const left = q.boxes.some(k => k.at[0] - k.size[0] / 2 < -1.5), deep = Math.max(...q.boxes.map(k => Math.abs(k.at[2]) + k.size[2] / 2));
    for (let s = Math.ceil((a - q.first) / q.every) * q.every + q.first; s < b; s += q.every) {
      if (left && (s + deep > wallEnd || shops.some(k => s + deep > k[0] && s - deep < k[1]) || machines.some(v => Math.abs(v - s) < deep + 1))) continue;
      if(special)winterFeature(p,q,s,widest<8);else model(p, q.boxes, s);
    }
  }
}

// A real vending machine: the only thing on the street you can use.
function machine(p, s) {
  box(p, 0.75, 2, 1.15, -1.8, 1, -s, mat(0xd23b3b));
  const front = tex(16, 24, g => { g.fillStyle = '#eaf3ff'; g.fillRect(0, 0, 16, 24); for (let y = 2; y < 20; y += 6) for (let x = 1; x < 15; x += 3) { g.fillStyle = pick(['#8a4a22', '#c98d3c', '#38a860', '#3a78e0']); g.fillRect(x, y, 2, 4); } });
  plane(p, 0.95, 1.3, -1.41, 1.25, -s, Math.PI / 2, glow(front)); plane(p, 0.6, 1.3, -1.8, 1.25, -s + 0.59, 0, glow(front));
  box(p, 0.1, 0.42, 1.3, -1.35, 2.3, -s, mat(0x8a2222)); const label = sign('HOT', '#ffd23f', '#a32020', 32, 12, 11);
  plane(p, 1.3, 0.42, -1.29, 2.3, -s, Math.PI / 2, glow(label)); plane(p, 0.8, 0.42, -1.75, 2.3, -s + 0.6, 0, glow(label));
  floor(p, 1.9, 2.8, -0.75, 0.021, -s, new THREE.MeshBasicMaterial({ map: pool('255,230,150', 0.6), transparent: true, depthWrite: false }));
}

// ---------- where you are going ----------
const PLACES = {
  office: { sign: ['OFFICE', '#20264a', '#ffdf9a'], light: 0xffb95e, awning: 0x85869e, floors: 4 },
  bus: { sign: ['BUS STOP', '#1f5f9a', '#ffffff'], light: 0xbfe0ff, awning: 0x2f5f8a, floors: 0, wall: '#7f93a8' },
  tour: { sign: ['TOUR BUS', '#f0c020', '#2a1a10'], light: 0xffe08a, awning: 0xd8502a, floors: 0, wall: '#d8604a' },
  station: { sign: ['STATION', '#1a4a3a', '#ffffff'], light: 0xfff0c8, awning: 0x4a6a5a, floors: 2, wall: '#9a9488' },
  mart: { sign: ['MART', '#f26b2c', '#ffffff'], light: 0xffe7ad, awning: 0x2a6fb8, floors: 0, wall: '#8a8ea8' },
  cafe: { sign: ['COFFEE', '#4a2c1a', '#ffe2a8'], light: 0xffc88a, awning: 0x6b4630, floors: 1, wall: '#8a6a50' },
  home: { sign: ['HOME', '#3a3d52', '#ffdf9a'], light: 0xffc070, awning: 0x5a4a44, floors: 3, wall: '#8a7f78' },
  restaurant: { sign: ['IZAKAYA', '#7a1f1a', '#ffe2a8'], light: 0xff8a4a, awning: 0x5a3424, floors: 1, wall: '#6b4a38' },
  karaoke: { sign: ['KARAOKE', '#1b0f3a', '#ff5fd0'], light: 0xff5fd0, awning: 0x2a1a55, floors: 5, wall: '#4a4168' },
};
function destination(p, t, oa) {
  const place = PLACES[t.place || 'office'], O = -1.52, d0 = t.door_s0, d1 = t.door_s1, ob = t.end + 2, z = -(d0 + d1) / 2, w = d1 - d0, colour = place.wall || theme.office;
  const lamp = new THREE.PointLight(place.light, 1.3, 9, 1.6); lamp.position.set(-1.2, 2.2, z); p.add(lamp);
  const stone = (W, h) => mat(tex(W * 8 | 0, h * 8 | 0, (g, a, q) => { speck(colour, [shade(colour, 0.07), shade(colour, -0.08)], a * q / 14)(g, a, q); g.fillStyle = shade(colour, -0.2); for (let y = 0; y < q; y += 12) g.fillRect(0, y, a, 1); for (let x = 0; x < a; x += 16) g.fillRect(x, 0, 1, q); }));
  const seg = (a, b, y0, y1, m) => box(p, 0.5, y1 - y0, b - a, O - 0.25, (y0 + y1) / 2, -(a + b) / 2, m || stone(b - a, y1 - y0));
  seg(oa, d0, 0, 2.7); seg(d1, ob, 0, 2.7); seg(oa, ob, 2.7, 4.5);
  for (let f = 0; f < place.floors; f++) {
    const y = 4.5 + f * 3, off = shade(theme.road, 0.1);
    seg(oa, ob, y, y + 1.8, glow(tex(96, 12, (g, a, h) => { for (let x = 0; x < a; x += 8) { const on = rnd() < Math.max(theme.lit, 0.35) + 0.2; g.fillStyle = on ? theme.windows : off; g.fillRect(x, 0, 8, h); if (on) { g.fillStyle = shade(theme.windows, 0.5); g.fillRect(x + 1, 3, 6, 1); } g.fillStyle = '#34384f'; g.fillRect(x, 0, 1, h); } })));
    seg(oa, ob, y + 1.8, y + 3);
  }
  const top = 4.5 + place.floors * 3; plane(p, 6, top, O - 3, top / 2, -(oa - 0.02), 0, stone(6, top)); box(p, 6.4, 0.3, ob - oa, O - 3, top + 0.1, -(oa + ob) / 2, mat(theme.snow));

  // lobby, with someone at the desk
  floor(p, 3.4, w + 2, O - 1.7, 0.015, z, glow(0xe7bd7b));
  plane(p, w + 2, 2.8, O - 3.4, 1.4, z, Math.PI / 2, glow(tex(48, 32, g => { const r = (c, x, y, a, b) => { g.fillStyle = c; g.fillRect(x, y, a, b); }; r('#ffdf9f', 0, 0, 48, 32); r('#fff6da', 4, 3, 40, 3); r('#a8703c', 11, 20, 26, 12); r('#c98d52', 11, 19, 26, 3); r('#2c3560', 21, 13, 6, 7); r('#e8b98f', 22, 9, 4, 4); r('#332a2a', 22, 8, 4, 2); })));
  for (const s of [d0 - 0.98, d1 + 0.98]) plane(p, 3.4, 2.8, O - 1.7, 1.4, -s, s < d0 ? Math.PI : 0, glow({ color: 0xf3c988, side: 2 }));
  floor(p, 3.4, w + 2, O - 1.7, 2.72, z, glow({ color: 0xfff0c8, side: 2 }));
  doorZ = z; doors = [-1, 1].map(k => box(p, 0.05, 2.6, w / 2, O - 0.4, 1.3, z + k * w * 0.72, new THREE.MeshBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0.35 })));
  for (const s of [d0, d1]) box(p, 0.14, 2.7, 0.1, O + 0.03, 1.35, -s, mat(0x30344c));

  // awning, sign and light on the ground, so the door reads from far away
  box(p, 1.7, 0.34, w + 2.2, O + 0.8, 3, z, mat(place.awning)); box(p, 1.8, 0.18, w + 2.3, O + 0.8, 3.26, z, mat(theme.snow)); floor(p, 1.5, w + 1.9, O + 0.8, 2.82, z, glow({ color: 0xffe2a0, side: 2 }));
  plane(p, 1.7, 0.42, O + 0.82, 3.6, -(d0 - 1.12), 0, glow(sign(...place.sign, 72, 17, 15)));
  floor(p, 2.5, w + 1.5, O + 1.25, 0.03, z, new THREE.MeshBasicMaterial({ map: tex(16, 16, g => { for (let x = 0; x < 16; x++) { g.fillStyle = `rgba(255,196,96,${0.6 * (1 - x / 16)})`; g.fillRect(x, 0, 1, 16); } }), transparent: true, depthWrite: false }));
  if (t.place === 'restaurant') for (let i = 0; i < 6; i++) { const s = d0 - 6 + i * 1.1, l = mesh(p, new THREE.CylinderGeometry(0.2, 0.2, 0.46, 8), glow(i % 2 ? 0xff5a3c : 0xffd9a0), O + 0.35, 2.35, -s); sparks.push(l); }
  else if (t.place === 'karaoke') for (let i = 0; i < 5; i++) { sparks.push(box(p, 0.12, 0.14, 3.4, O + 0.1, 5 + i * 2.6, z + 4, glow(i % 2 ? 0x39e6ff : 0xff5fd0))); sparks.push(box(p, 0.16, 2.2, 0.16, O + 0.14, 6 + i * 2.6, z + 2.2 + (i % 2) * 3.6, glow(i % 2 ? 0xff5fd0 : 0x39e6ff))); }
  else for (const s of [d0 - 0.6, d1 + 0.6]) { box(p, 0.36, 0.4, 0.36, O + 0.22, 0.2, -s, mat(0x8b8fa6)); mesh(p, new THREE.ConeGeometry(0.24, 0.8, 5), mat(0x2f7a45), O + 0.22, 0.78, -s); }
}

// ---------- far away ----------
function far(end) {
  tower = new THREE.Group(); tower.position.set(8.5, 0, -(end + 44)); root.add(tower);
  const fogFree = c => new THREE.MeshBasicMaterial({ color: c, fog: false }), red = fogFree(isNight() ? 0xd8405a : 0xb8485a);
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(tower, 0.5, 34, 0.5, a * 2.3, 17, b * 2.3, red); l.rotation.z = a * 0.105; l.rotation.x = -b * 0.105; }
  for (let y = 3; y < 33; y += 3.4) { const q = 4.9 * (1 - y / 40); box(tower, q + 0.4, 0.35, q + 0.4, 0, y, 0, red); box(tower, q * 1.25, 0.3, 0.3, 0, y + 1.6, q / 2, red).rotation.z = y % 2 > 1 ? 0.7 : -0.7; }
  box(tower, 0.4, 12, 0.4, 0, 40, 0, red); box(tower, 6, 2, 6, 0, 24.5, 0, fogFree(0xe8ecff));
  const c = document.createElement('canvas'); c.width = 48; c.height = 14; towerTex = new THREE.CanvasTexture(c); towerTex.magFilter = towerTex.minFilter = THREE.NearestFilter; towerTex.generateMipmaps = false;
  plane(tower, 10, 3.2, 0, 20.5, 4, 0, new THREE.MeshBasicMaterial({ map: towerTex, fog: false }));
  for (const y of [0, 1, 2]) box(tower, 7, 9 + y * 4, 7, -13.5 + y * 8, 4.5 + y * 2, 20 - y * 9, fogFree(new THREE.Color(theme.skyMid).lerp(new THREE.Color(theme.fog), y * 0.3).multiplyScalar(0.82).getHex()));

  const mark = new THREE.Group(); mark.position.set(0, 0, -(end + 40)); root.add(mark);
  for (const b of here.landmark) box(mark, ...b.size, ...b.at, fogFree(+('0x' + b.color.slice(1))));
  if (route.endless && here.landmark.length) landmark = mark; else landmark = null;

  taxi = new THREE.Group(); root.add(taxi); const white = mat(0xf1f1f8), dark = mat(0x2c2f47);
  box(taxi, 1.8, 0.7, 4.2, 0, 0.7, 0, white); box(taxi, 1.6, 0.6, 2.2, 0, 1.3, -0.1, mat(0x46507a)); box(taxi, 1.62, 0.12, 2.1, 0, 1.64, -0.1, white); box(taxi, 0.5, 0.2, 0.25, 0, 1.8, -0.1, glow(0xffa53a));
  for (const x of [-0.6, 0.6]) { box(taxi, 0.35, 0.22, 0.06, x, 0.75, 2.12, glow(0xfff0b0)); for (const z of [-1.3, 1.3]) box(taxi, 0.25, 0.6, 0.6, x * 1.35, 0.3, z, dark); }
}

const story = (ticks, hour = 8) => { const s = Math.ceil(ticks / 60); return s <= 0 ? `${hour + 1}:00:00` : `${hour}:59:${String(60 - s).padStart(2, '0')}`; };
function face(ticks, hour) {
  const v = story(ticks, hour); if (v === faceWas) return; faceWas = v;
  const g = towerTex.image.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1a1430'; g.fillRect(0, 0, 48, 14);
  if (mirrored && !joined) { g.translate(48, 0); g.scale(-1, 1); }   // on joined streets the tower stands outside the mirror
  g.fillStyle = '#ffb347'; g.font = 'bold 11px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v, 24, 8); towerTex.needsUpdate = true;
}

function snowfall(p) {
  const n = Math.round(60 + 380 * theme.snowfall), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = rnd() * 16 - 8; a[i * 3 + 1] = rnd() * 9; a[i * 3 + 2] = rnd() * -22 + 2; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  snow = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.045 + 0.012 * theme.snowfall })); snow.frustumCulled = false; p.add(snow);
}

// ---------- every frame ----------
let time = 0; const slide = [null, null];
// Builds a street's obstacles into group p, and lists them in `into`, in the order the simulation has them.
function stand(p, obstacles, into) {
  for (const o of obstacles || []) {
    const g = new THREE.Group(), made = OBSTACLES.find(q => q.name === o.name); model(g, made.boxes, 0); p.add(g); into.push(g);
    floor(g, o.half * 2 + 0.2, 0.7, 0, 0.012, 0, new THREE.MeshBasicMaterial({ map: pool('10,12,30', 0.55), transparent: true, depthWrite: false }));
    if (o.kind === 'stopping') { const f = box(g, 0.9, 0.9, 0.05, 0.2, 1.66, -0.5, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); g.userData.flash = f.material; }
    g.position.set((mirrored ? -1 : 1) * (o.kind === 'crossing' ? -o.dir * 1.75 : o.x), 0, -o.s);
  }
}
// Obstacles go where the simulation says. One you ran into spins aside, embarrassed.
function moveThings(things) {
  const m = mirrored ? -1 : 1;
  (joined ? blocks.get(legs.indexOf(route)).movers : street_things).forEach((g, i) => {
    const t = things[i], going = t.on && !t.hit && !t.passed && !t.photo; if (t.hit) g.userData.hit = Math.min((g.userData.hit || 0) + 0.03, 1);
    const h = g.userData.hit || 0, away = (t.x < 0 ? -1 : 1) * h * 0.9;
    g.position.set(m * (t.x + away), going && t.kind !== 'sliding' ? Math.abs(Math.sin(time * 9)) * 0.05 : 0, -t.s);
    const f = g.userData.flash; if (f && t.photo) { g.userData.shot = (g.userData.shot ?? 1.2) - 0.05; f.opacity = Math.max(0, Math.min(1, g.userData.shot)) * 0.95; }
    g.rotation.set(0, (t.kind === 'crossing' && Math.abs(t.x) < 1.74 ? m * t.dir * Math.PI / 2 * 0.8 : 0) + (t.kind === 'sliding' && going ? time * 2.5 : 0) + h * 5, h * (1 - h) * 0.9);
  });
}
// The fly that races you: about the size of a cat, in a tie, with a briefcase. It hovers where its recorded run was at this moment.
let ghost = null;
function flyModel() {
  const g = new THREE.Group(), body = mat(0x3a3f4a), eye = glow(0xd83a3a), wing = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, side: 2, depthWrite: false });
  box(g, 0.3, 0.28, 0.5, 0, 0, 0.1, body); box(g, 0.26, 0.24, 0.3, 0, 0.02, 0.44, mat(0x565d6c)); box(g, 0.28, 0.24, 0.2, 0, 0.06, -0.24, body); for (const x of [-0.13, 0.13]) box(g, 0.12, 0.16, 0.14, x, 0.1, -0.3, eye);
  box(g, 0.08, 0.2, 0.03, 0, -0.12, -0.34, mat(0xd23b3b)); box(g, 0.24, 0.16, 0.08, 0, -0.38, 0.1, mat(0x8a5f38)); box(g, 0.03, 0.12, 0.03, 0, -0.24, 0.1, body); for (const x of [-0.12, 0.12]) box(g, 0.03, 0.2, 0.03, x, -0.2, 0, body);
  g.userData.wings = [-1, 1].map(k => { const w = new THREE.Group(); w.position.set(k * 0.1, 0.16, 0.05); g.add(w); box(w, 0.42, 0.02, 0.24, k * 0.22, 0, 0.06, wing); return w; }); return g;
}
function commuterGhost() {
  const g = new THREE.Group();
  const ice = new THREE.MeshBasicMaterial({ color: 0x76edff, transparent: true, opacity: 0.38, depthWrite: false });
  const white = ice.clone(); white.color.setHex(0xfaffff);
  box(g, .32,.32,.32, 0,.28,0, white);
  box(g, .46,.58,.26, 0,-.2,0, ice);
  box(g, .5,.08,.29, 0,.06,0, white);
  g.userData.legs = [-1,1].map(side=>{
    box(g,.11,.48,.16, side*.3,-.22,0,ice);
    const leg = new THREE.Group(); g.add(leg); leg.position.set(side*.13,-.49,0);
    box(leg,.16,.64,.18,0,-.32,0,ice);
    box(leg,.18,.1,.3,0,-.69,-.05,white);
    return leg;
  });
  return g;
}
function chase(f, human = false, overlap = false) {                                         // f: { leg, x, s, heading, down } or null
  if (ghost && (!f || ghost.userData.scene !== scene)) { if (ghost.parent) ghost.parent.remove(ghost); ghost.traverse(o => { if (o.geometry) { o.geometry.dispose(); o.material.dispose(); } }); ghost = null; }
  if (!f) return; if (!ghost) { ghost = human ? commuterGhost() : flyModel(); ghost.userData.scene = scene; }
  const b = blocks.get(f.leg); if (!b) { ghost.visible = false; return; } ghost.visible = true; if (ghost.parent !== b.group) b.group.add(ghost);
  ghost.position.set(f.x, f.down ? 0.4 : 1.25 + Math.sin(time * 5) * 0.06, -f.s); ghost.rotation.set(f.down ? 0.8 : 0.12, -f.heading, f.down ? 0.9 : Math.sin(time * 3) * 0.08); if (human) {
    ghost.visible = !overlap;
    ghost.userData.legs.forEach((leg,i)=>leg.rotation.x=(i?1:-1)*Math.sin(f.s*3)*.48);
    return;
  }
  ghost.userData.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (f.down ? 0.2 : Math.sin(time * 70) * 0.7));
}
function animate(dt, { x, s, heading, left, near, hour, things }) {
  time += dt;
  if(!reduceMotion.matches){
    if(joined)for(const b of blocks.values())animateFurniture(b.group.children[0]);
    else animateFurniture(root);
  }
  if (things && things.length) moveThings(things);
  if (route.endless) { follow(s); tower.position.z = -(s + 134); if (landmark) landmark.position.z = -(s + 130); }
  for (const t of joined ? [...blocks.values()].map(b => b.kit.iceTex) : [iceTex]) t.offset.set((mirrored ? -x : x) * 0.12, -s * 0.11);
  doors.forEach((d, i) => { const to = doorZ + (i ? 1 : -1) * (near ? 1.5 : 0.5); d.position.z += (to - d.position.z) * (1 - Math.exp(-5 * dt)); });
  taxi.position.set(5.2, 0, (time * 7) % 150 - 110 - (route.endless ? s : 0));
  sparks.forEach((l, i) => { l.visible = route.place !== 'karaoke' || (time * 3 + i) % 7 > 0.6; if (route.place === 'restaurant') l.rotation.x = Math.sin(time * 2 + i) * 0.12; });
  const p = snow.geometry.attributes.position, a = p.array, wind = 0.25 + 0.35 * theme.snowfall;
  for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (0.9 + i % 7 * 0.08 + theme.snowfall * 0.3); a[i] += dt * wind; if (a[i + 1] < 0) a[i + 1] += 9; if (a[i] > 8) a[i] -= 16; }
  snow.material.color.setHex(here.id==="PLC-076"?0xffb7da:0xffffff);
  p.needsUpdate = true; snow.position.set(x, 0, -s + (Math.cos(heading) < 0 ? 20 : 0));
  face(left, hour);
}

return { build, turn, chase, animate, story, tex, mat, glow, box, get scene() { return scene; }, get time() { return time; } };
})();
