// What you wear, and how it sounds. A skin is plain data; nothing here changes how you walk.
//
// Works in Node (the checker) and in the browser, where foot() and paint() need THREE.
// Skins.DEFAULT is the standard issue. Every other skin has the same fields.
const Skins = (() => {
const SHAPES = ['oxford', 'loafer', 'sneaker', 'boot', 'geta', 'slipper'], PATTERNS = ['plain', 'pinstripe', 'check', 'dots', 'camo', 'waves', 'hemp', 'arrows', 'flames', 'stars'],
  TIERS = ['low', 'medium', 'high', 'extra'], CHARMS = ['cat', 'fuji', 'daruma', 'bell', 'fox', 'star', 'fish', 'leaf', 'moon', 'bolt', 'lantern', 'bear'], WAVES = ['sine', 'triangle', 'square', 'sawtooth'];

const BAG_SHAPES = ['briefcase', 'suitcase', 'tote', 'paper', 'duffel', 'bundle', 'box'];

const DEFAULT = {
  name: 'Standard Issue', line: 'Regulation shoes. No grip whatsoever.', shape: 'oxford', shine: 90,
  colors: { shoe: '#17151c', sole: '#8a5f38', accent: '#17151c', trousers: '#2d3060', stripe: '#2d3060', glove: '#2b2a33', cuff: '#eff1ff', bag: '#3a2f31', trim: '#282123', buckle: '#d6a748' },
  pattern: 'plain',
  sound: { step: { pitch: 900, ring: 0.9, volume: 0.4, length: 0.07 }, ice: { pitch: 3400, ring: 5, volume: 0.5, length: 0.06 }, extra: null },
};

// Allowed numbers. `extra` is an optional second noise, a squeak or a jingle, on every step or every 2nd to 4th.
const RANGES = {
  step: { pitch: [120, 2000], ring: [0.5, 8], volume: [0.2, 0.6], length: [0.04, 0.18] },
  ice: { pitch: [2200, 6000], ring: [1, 12], volume: [0.3, 0.6], length: [0.04, 0.14] },
  extra: { from: [80, 2400], to: [80, 2400], volume: [0.02, 0.12], length: [0.03, 0.25], every: [1, 4] },
};

// Shoes, suit and gloves from up to three outfits. Socks and the sound go with the shoes, the shirt cuff with the gloves, the charm with the suit.
function mix(shoes, suit, gloves = suit) {
  const { shoe, sole, accent } = shoes.colors, { glove, cuff } = gloves.colors; return { ...suit, shape: shoes.shape, shine: shoes.shine, sound: shoes.sound, colors: { ...suit.colors, shoe, sole, accent, glove, cuff, sock: shoes.colors.cuff } };
}
// Plays one footstep. hit(pitch, ring, volume, length) is filtered noise, tone(from, to, volume, length, delay, wave) a note.
function step(skin, onIce, count, hit, tone) {
  const s = onIce ? skin.sound.ice : skin.sound.step, x = skin.sound.extra;
  hit(s.pitch, s.ring, s.volume, s.length);
  if (x && count % x.every === 0) tone(x.from, x.to, x.volume, x.length, 0.02, x.wave);
}

// ---------- drawing (browser only) ----------
const hex = c => parseInt(c.slice(1), 16);
// Woven patterns, 8 by 8. '#' is the stripe colour, 'o' the same but softer.
const ART = {
  dots: ['........', '.##.....', '.##.....', '........', '........', '.....##.', '.....##.', '........'],
  camo: ['##..oo..', '###.ooo.', '.##..oo#', '.....o##', 'oo....##', 'ooo#....', '.o###..o', '...##..o'],
  waves: ['..####..', '.#oooo#.', '#o.##.o#', '#.#..#.#', '##....##', 'o#....#o', '.o#..#o.', '#.o##o.#'],
  hemp: ['#..##..#', '.#.##.#.', '..####..', '########', '########', '..####..', '.#.##.#.', '#..##..#'],
  arrows: ['#...#...', '##..##..', '.##..##.', '..##..##', '..##..##', '.##..##.', '##..##..', '#...#...'],
  flames: ['...#....', '..##...#', '.###..##', '.##o.##o', '##oo###o', '#oo##oo#', 'oooooooo', '########'],
  stars: ['...#....', '...#....', '.#####..', '..###...', '..#.#...', '......#.', '.....###', '......#.'],
};
function cloth(skin) {
  if (skin.pattern === 'plain') return null;
  const c = document.createElement('canvas'), g = c.getContext('2d'), n = 16; c.width = c.height = n;
  g.fillStyle = skin.colors.trousers; g.fillRect(0, 0, n, n); g.fillStyle = skin.colors.stripe;
  if (ART[skin.pattern]) ART[skin.pattern].forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { g.globalAlpha = c === 'o' ? 0.55 : 1; g.fillRect(x * 2, y * 2, 2, 2); } }));
  else g.fillRect(3, 0, 2, n);
  if (skin.pattern === 'check') { g.globalAlpha = 0.6; g.fillRect(0, 3, n, 2); g.fillRect(11, 0, 1, n); g.fillRect(0, 11, n, 1); }
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 4); return t;
}
// M is the body's set of materials. Recolouring them dresses everything that uses them.
function paint(M, skin) {
  const c = skin.colors, set = (m, v) => m.color.setHex(hex(v));
  set(M.shoe, c.shoe); M.shoe.shininess = Math.max(skin.shine, 1); M.shoe.specular.setHex(skin.shine < 20 ? 0x111111 : 0xcfd6ff);
  set(M.sole, c.sole); set(M.accent, c.accent); set(M.glove, c.glove); set(M.cuff, c.cuff); set(M.sock, c.sock || c.cuff); set(M.bag, c.bag); set(M.bagD, c.trim); set(M.gold, c.buckle);
  if (M.pant.map) M.pant.map.dispose();
  M.pant.map = cloth(skin); set(M.pant, M.pant.map ? '#ffffff' : c.trousers); M.pant.needsUpdate = true;
}
const OXFORD = [[-.050, -.05], [.05, -.05], [.062, .09], [.058, .18], [.03, .25], [-.02, .255], [-.055, .19], [-.06, .08]];
const ROUND = [[-.055, -.05], [.055, -.05], [.07, .08], [.072, .17], [.05, .235], [.015, .255], [-.02, .255], [-.055, .23], [-.072, .16], [-.068, .07]];
// Bags are chosen apart from outfits: { name, line, shape, colors: { bag, trim, buckle } }. No bag means the outfit's own briefcase.
function paintBag(M, colors) { M.bag.color.setHex(hex(colors.bag)); M.bagD.color.setHex(hex(colors.trim)); M.gold.color.setHex(hex(colors.buckle)); }
const empty = f => { while (f.children.length) { const o = f.children[0]; f.remove(o); o.geometry.dispose(); } };
// Fills group f with one bag. The grip is at the origin, z runs along the bag, and you see it from behind and above.
function bag(f, shape, M, detail) {
  empty(f);
  const add = (geometry, m, x, y, z) => { const o = new THREE.Mesh(geometry, m); o.position.set(x, y, z); f.add(o); return o; };
  const box = (w, h, d, x, y, z, m) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const loops = (x, y, half, m) => { for (const k of [-1, 1]) { for (const z of [-half, half]) box(.014, .11, .018, k * x, y, z, m); box(.014, .016, half * 2, k * x, y + .055, 0, m); } };
  if (shape === 'suitcase') {
    box(.21, .46, .34, 0, -.34, 0, M.bag); for (const z of [-.1, 0, .1]) box(.222, .4, .022, 0, -.34, z, M.bagD);
    box(.216, .03, .346, 0, -.2, 0, M.gold); for (const z of [-.06, .06]) box(.016, .13, .016, 0, -.055, z, M.bagD); box(.03, .025, .16, 0, .012, 0, M.bagD);
    for (const x of [-.08, .08]) for (const z of [-.13, .13]) box(.035, .05, .05, x, -.59, z, M.bagD);
  } else if (shape === 'tote') {
    box(.12, .32, .38, 0, -.27, 0, M.bag); box(.124, .05, .384, 0, -.13, 0, M.bagD); box(.126, .1, .12, 0, -.28, 0, M.gold); loops(.045, -.055, .09, M.bagD);
  } else if (shape === 'paper') {
    box(.15, .36, .3, 0, -.28, 0, M.bag); box(.154, .07, .304, 0, -.36, 0, M.bagD); box(.156, .09, .1, 0, -.22, 0, M.gold); loops(.055, -.05, .06, M.bagD);
  } else if (shape === 'duffel') {
    add(new THREE.CylinderGeometry(.14, .14, .5, 9), M.bag, 0, -.21, 0).rotation.x = Math.PI / 2;
    for (const z of [-.25, .25]) add(new THREE.CylinderGeometry(.145, .145, .03, 9), M.bagD, 0, -.21, z).rotation.x = Math.PI / 2;
    for (const z of [-.1, .1]) add(new THREE.CylinderGeometry(.147, .147, .03, 9), M.bagD, 0, -.21, z).rotation.x = Math.PI / 2;
    box(.02, .02, .3, 0, -.068, 0, M.gold); loops(.03, -.045, .1, M.bagD);
  } else if (shape === 'bundle') {                            // a cloth wrapped round a lunch box and knotted on top
    add(new THREE.DodecahedronGeometry(.17, 0), M.bag, 0, -.24, 0).scale.set(.95, .8, 1.25); box(.25, .035, .06, 0, -.22, 0, M.bagD);
    add(new THREE.DodecahedronGeometry(.045, 0), M.bagD, 0, -.08, 0); for (const k of [-1, 1]) box(.04, .035, .16, 0, -.04, k * .08, M.bag).rotation.x = k * -.6;
    box(.05, .05, .05, 0, -.075, 0, M.gold);
  } else if (shape === 'box') {                               // everything from your desk
    box(.27, .24, .4, 0, -.24, 0, M.bag); box(.275, .245, .05, 0, -.24, 0, M.bagD); box(.29, .03, .42, 0, -.125, 0, M.bag);
    add(new THREE.CylinderGeometry(.045, .035, .07, 6), M.gold, .02, -.08, -.11); add(new THREE.ConeGeometry(.07, .17, 5), new THREE.MeshLambertMaterial({ color: 0x2f7a45 }), .02, .03, -.11);
    box(.02, .02, .14, -.08, -.06, .08, M.bagD);
  } else {
    box(.15, .3, .44, 0, -.2, 0, M.bag); box(.156, .13, .445, 0, -.09, 0, M.bagD); box(.02, .07, .05, -.08, -.15, .05, M.gold);
    // The broad face is visible in the fitting room and the top edge while running.
    const panel = (z,y,w,h,m=M.gold,angle=0) => {
      const o=box(.009,h,w,-.084,y,z,m);o.rotation.x=angle;
    };
    switch(detail) {
      case 'straps':
        for(const z of [-.14,.14]){box(.166,.314,.034,0,-.2,z,M.bagD);panel(z,-.19,.047,.045)}
        break;
      case 'corners':
        for(const z of [-.19,.19])for(const y of [-.075,-.325])box(.169,.053,.064,0,y,z,M.gold);
        break;
      case 'envelope':
        for(const side of [-1,1])panel(side*.105,-.147,.23,.014,M.gold,-side*.45);
        panel(0,-.207,.05,.05,M.bagD,Math.PI/4);break;
      case 'racing':
        for(const z of [-.13,-.075])box(.164,.31,.032,0,-.2,z,M.gold);
        break;
      case 'check':
        for(let i=0;i<7;i++)for(let j=0;j<3;j++)if((i+j)%2===0)panel((i-3)*.06,-.19-j*.06,.059,.058,M.bagD);
        break;
      case 'pocket':
        box(.035,.128,.29,-.085,-.25,0,M.bagD);box(.04,.016,.26,-.086,-.21,0,M.gold);break;
      case 'ribs':
        for(let j=-4;j<=4;j++)box(.166,.295,.014,0,-.2,j*.045,M.bagD);
        break;
      case 'lock':
        panel(0,-.2,.145,.09);box(.012,.038,.106,-.093,-.2,0,M.bagD);
        for(const z of [-.035,0,.035])box(.012,.03,.014,-.103,-.2,z,M.gold);
        break;
      case 'studs':
        for(const y of [-.069,-.325])for(let i=-5;i<=5;i++)panel(i*.039,y,.014,.014);
        break;
      case 'sash':panel(0,-.2,.46,.054,M.gold,.51);break;
      case 'tiles':
        for(let i=-3;i<=3;i++)panel(i*.055,-.23,.039,.039,i%2?M.gold:M.bagD,Math.PI/4);
        break;
      case 'sunrise':
        add(new THREE.CylinderGeometry(.062,.062,.015,14),M.gold,-.085,-.221,0).rotation.z=Math.PI/2;
        for(let i=0;i<3;i++)box(.012,.018,.38,-.097,-.24-.035*i,0,M.bagD);
        break;
    }
    for (const z of [-.08, .08]) box(.025, .07, .025, 0, -.02, z, M.bagD); box(.03, .025, .19, 0, .02, 0, M.bagD);
  }
}
// A small thing on a string, hanging from the bag. Every charm is a few boxes in its own colours.
const CHARM = {
  cat: [[.05, .045, .03, 0, 0, 0, '#f7f7ff'], [.015, .02, .02, -.017, .03, 0, '#f7f7ff'], [.015, .02, .02, .017, .03, 0, '#f7f7ff'], [.05, .012, .034, 0, -.022, 0, '#d23b3b'], [.014, .035, .02, .032, .012, 0, '#f7f7ff']],
  fuji: [[.075, .02, .03, 0, -.025, 0, '#3f5fa8'], [.055, .02, .03, 0, -.005, 0, '#4a6cb8'], [.034, .018, .03, 0, .014, 0, '#f7f7ff'], [.016, .012, .03, 0, .029, 0, '#f7f7ff']],
  daruma: [[.055, .055, .04, 0, 0, 0, '#d2302a'], [.036, .026, .044, 0, .006, 0, '#ffe2c0'], [.009, .009, .048, -.009, .008, 0, '#17151c'], [.02, .006, .046, 0, -.018, 0, '#ffd23f']],
  bell: [[.045, .035, .045, 0, 0, 0, '#ffd23f'], [.055, .01, .055, 0, -.02, 0, '#e0a820'], [.012, .012, .012, 0, -.03, 0, '#17151c']],
  fox: [[.05, .04, .03, 0, 0, 0, '#f7f7ff'], [.014, .026, .02, -.018, .03, 0, '#e8622c'], [.014, .026, .02, .018, .03, 0, '#e8622c'], [.012, .012, .036, 0, -.008, 0, '#d2302a']],
  star: [[.07, .02, .02, 0, .004, 0, '#ffd23f'], [.02, .07, .02, 0, .004, 0, '#ffd23f'], [.042, .042, .024, 0, .002, 0, '#ffe680']],
  fish: [[.07, .036, .025, 0, 0, 0, '#e0923a'], [.02, .05, .02, .044, 0, 0, '#c87828'], [.008, .008, .03, -.022, .008, 0, '#17151c']],
  leaf: [[.03, .055, .012, 0, 0, 0, '#e0502a'], [.06, .025, .012, 0, .006, 0, '#e0502a'], [.006, .03, .014, 0, -.035, 0, '#7a4a20']],
  moon: [[.05, .05, .016, 0, 0, 0, '#ffe9a0'], [.016, .02, .022, -.006, .004, 0, '#e8c860'], [.01, .01, .022, .012, -.01, 0, '#e8c860']],
  bolt: [[.022, .035, .016, .01, .02, 0, '#ffe14a'], [.045, .014, .016, 0, 0, 0, '#ffe14a'], [.02, .035, .016, -.01, -.02, 0, '#ffe14a']],
  lantern: [[.045, .05, .045, 0, 0, 0, '#ff5a3c'], [.03, .01, .03, 0, .03, 0, '#17151c'], [.03, .01, .03, 0, -.03, 0, '#17151c'], [.047, .008, .047, 0, 0, 0, '#ffd9a0']],
  bear: [[.05, .045, .035, 0, 0, 0, '#7a4a2a'], [.018, .018, .02, -.02, .028, 0, '#7a4a2a'], [.018, .018, .02, .02, .028, 0, '#7a4a2a'], [.024, .018, .042, 0, -.008, 0, '#d8a878']],
};
function charm(f, name) {
  while (f.children.length) { const o = f.children[0]; f.remove(o); o.geometry.dispose(); o.material.dispose(); }
  if (!CHARM[name]) return; const add = (w, h, d, x, y, z, c) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: hex(c) })); o.position.set(x, y, z); f.add(o); };
  add(.006, .07, .006, 0, .075, 0, '#eff1ff'); for (const [w, h, d, x, y, z, c] of CHARM[name]) add(w * 1.5, h * 1.5, d * 1.5, x * 1.5, y * 1.5 + .005, z * 1.5, c);
}
// Fills group f with one shoe. y points to the toes, z up out of the shoe towards you.
function foot(f, shape, M) {
  empty(f);
  const add = (geometry, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geometry, m); o.position.set(x, y, z); f.add(o); return o; };
  const slab = (pts, depth, m, z, size, thick) => add(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), { depth, bevelEnabled: true, bevelSize: size, bevelThickness: thick, bevelSegments: 1 }), m, 0, 0, z);
  const box = (w, h, d, x, y, z, m) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const ankle = (a, b, h, m, z) => { add(new THREE.CylinderGeometry(a, b, h, 7), m, 0, 0, z).rotation.x = Math.PI / 2; };
  const top = .075;
  if (shape === 'oxford' || shape === 'loafer') {
    slab(OXFORD, .055, M.shoe, 0, .012, .02); slab(OXFORD, .018, M.sole, -.045, .02, .004); ankle(.05, .066, .1, M.shoe, .1);
    if (shape === 'loafer') { box(.135, .035, .012, 0, .105, top + .006, M.accent); box(.04, .02, .012, 0, .105, top + .014, M.gold); }
  } else if (shape === 'sneaker') {
    slab(ROUND, .06, M.shoe, 0, .012, .02); slab(ROUND, .035, M.sole, -.06, .024, .006); ankle(.06, .072, .09, M.shoe, .1);
    for (const y of [.075, .11, .145]) box(.08, .014, .012, 0, y, top + .01, M.accent);
    box(.1, .035, .012, 0, .222, top + .004, M.sole);
  } else if (shape === 'boot') {
    slab(ROUND, .075, M.shoe, 0, .016, .02); slab(ROUND, .03, M.sole, -.055, .024, .006); ankle(.112, .085, .3, M.shoe, .23); ankle(.122, .122, .045, M.accent, .38);
  } else if (shape === 'geta') {
    slab(OXFORD.map(([x, y]) => [x * .8, y * .9]), .045, M.sock, 0, .01, .015); ankle(.05, .055, .1, M.sock, .09);
    box(.17, .36, .03, 0, .095, -.04, M.shoe); for (const y of [0, .17]) box(.17, .035, .07, 0, y, -.085, M.sole);
    for (const k of [-1, 1]) box(.022, .15, .02, k * .032, .125, top - .008, M.accent).rotation.z = k * .42;
  } else {                                                    // slipper: a wide padded front, and your sock behind it
    slab(OXFORD.map(([x, y]) => [x * .75, y * .8]), .03, M.sock, 0, .01, .015); ankle(.05, .055, .1, M.sock, .08);
    slab(ROUND.map(([x, y]) => [x * 1.1, Math.max(y, .06)]), .07, M.shoe, 0, .02, .025); slab(ROUND, .02, M.sole, -.045, .026, .004);
    box(.15, .03, .03, 0, .062, top + .012, M.accent);
  }
}

return { DEFAULT, mix, SHAPES, BAG_SHAPES, TIERS, CHARMS, charm, PATTERNS, WAVES, RANGES, step, paint, foot, bag, paintBag };
})();
if (typeof module !== 'undefined') module.exports = Skins;
