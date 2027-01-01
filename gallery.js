// /?gallery: try Qwen's outfits, bags and streets in the real game and keep or toss them. Loaded only on that address.
// Picks are saved on this device, and sent to tools/serve.js, which writes skins/picks.json.
(async () => {
  const G = window.__late, $ = id => document.getElementById(id), KEY = 'late.v2.picks';
  let picks = {}; try { picks = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* storage is off */ }
  try { picks = { ...await (await fetch('skins/picks')).json(), ...picks }; } catch (e) { /* not on the test server */ }
  const root = document.createElement('section'); root.id = 'gallery'; root.className = 'card';
  root.innerHTML = `<style>#gallery{background:linear-gradient(#1d2147c0,#1d214700 22%,#1d214700 60%,#1d2147e0 78%,#1d2147)}
    #gallery header{margin-bottom:auto;font:13px/1.6 var(--px);text-shadow:2px 2px 0 #0b0d26}#gallery h2{font:20px/1.35 var(--px);margin:0 0 6px;color:var(--warm)}#gallery p{margin:0 0 10px}
    #gallery .row{flex-wrap:nowrap;gap:8px}#gallery .row button{flex:1;margin:0 0 10px;text-align:center;padding:12px 4px;font-size:14px}
    #gallery #gPrev,#gallery #gNext{flex:0 0 48px}#gallery #gSet{font:13px/1.4 var(--px);margin:0 0 8px;background:#1d2147b0}#gallery .on{outline:4px solid #ffe14a}#gKeep{background:#74d13a;box-shadow:0 5px 0 #3b7a14}#gToss{background:#c62f2f;color:#fff;box-shadow:0 5px 0 #6e1313}#gStatus{font-size:15px;opacity:.85}</style>
    <header><button class="plain" id="gSet" aria-label="Next set"></button><div id="gCount"></div></header>
    <h2 id="gName"></h2><p id="gLine"></p>
    <div class="row"><button class="plain" id="gStep">Steps</button><button class="plain" id="gIce">On ice</button><button class="plain" id="gPlay">Play with it</button></div>
    <div class="row"><button class="plain" id="gPrev" aria-label="Previous skin">\u25C0</button><button id="gToss">Toss</button><button id="gKeep">Keep</button><button class="plain" id="gNext" aria-label="Next skin">\u25B6</button></div><div id="gStatus" role="status"></div>`;
  $('stage').append(root);
  let list = [], at = 0;
  try {
    const sets = await (await fetch('skins/candidates.json')).json();
    for (const set of sets) for (const kind of ['skins', 'bags', 'places', 'obstacles', 'errands']) for (const skin of set[kind] || []) list.push({ id: set.id + '/' + skin.name, group: kind === 'places' ? 'PLC' : set.id, set: set.name, kind, skin });
  } catch (e) { /* reported below */ }
  if (!list.length) { $('gName').textContent = 'Nothing here yet'; $('gLine').textContent = 'Open this from the test server: node tools/serve.js'; return; }
  const status = text => { $('gStatus').textContent = text; };
  function show(i) {
    at = (i + list.length) % list.length; const { id, set, kind, skin } = list[at], done = list.filter(s => picks[s.id]);
    $('gSet').textContent = set + ' \u25B6'; $('gCount').textContent = `${at + 1} of ${list.length}. Kept ${done.filter(s => picks[s.id] === 'keep').length}, tossed ${done.filter(s => picks[s.id] === 'toss').length}`;
    $('gName').textContent = skin.name; $('gLine').textContent = (skin.pair ? `${skin.pair}, ${skin.office}. ` : '') + skin.line;
    $('gKeep').classList.toggle('on', picks[id] === 'keep'); $('gToss').classList.toggle('on', picks[id] === 'toss');
    // An outfit or bag you like stays on while you look at the rest.
    if (kind === 'skins') { G.fitting(); G.wear(skin); } else if (kind === 'bags') { G.fitting(null, 'bag'); G.shapeBag(skin); } else if (kind === 'places') G.fitting(skin, 'street');
    else if (kind === 'errands') G.fitting(Scenery.street(skin.look), 'street');
    else G.fitting({ theme: G.plain, props: [{ every: 7, first: 5, boxes: skin.boxes }] }, 'street');
    G.place = kind === 'places' ? skin : null; $('gStep').hidden = $('gIce').hidden = kind !== 'skins'; $('gPlay').hidden = kind === 'obstacles';
  }
  async function pick(verdict) {
    const id = list[at].id; picks[id] = verdict; try { localStorage.setItem(KEY, JSON.stringify(picks)); } catch (e) { /* storage is off */ }
    show(at + 1);
    try { const r = await fetch('skins/picks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ [id]: verdict }) }); status(r.ok ? 'Picks saved to the project.' : 'Saved on this device only.'); } catch (e) { status('Saved on this device only.'); }
  }
  const steps = ice => { G.audio(); for (let i = 0; i < 4; i++) setTimeout(() => G.footstep(ice, i), i * 330); };
  $('gStep').onclick = () => steps(false); $('gIce').onclick = () => steps(true);
  $('gKeep').onclick = () => pick('keep'); $('gToss').onclick = () => pick('toss'); $('gPrev').onclick = () => show(at - 1); $('gNext').onclick = () => show(at + 1);
  $('gPlay').onclick = () => { root.hidden = true; const { kind, skin } = list[at]; if (kind === 'errands') G.begin('errand', { ...skin, routes: Object.fromEntries(Object.entries(skin.routes).map(([k, r]) => [k, { ...r, medals: r.medals || [30, 40, 60] }])) }); else G.begin('classic'); };
  $('gSet').onclick = () => { let i = at; do i = (i + 1) % list.length; while (i !== at && list[i].group === list[at].group); while (i && list[i - 1].group === list[i].group) i--; show(i); };
  // Leaving a run comes back here instead of the main menu.
  const open = () => { root.hidden = false; show(at); };
  $('toMenu').onclick = $('quit').onclick = open;
  const first = list.findIndex(s => !picks[s.id]); at = first < 0 ? 0 : first; open();
})();
