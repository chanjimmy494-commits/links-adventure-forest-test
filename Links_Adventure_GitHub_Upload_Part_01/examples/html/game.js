'use strict';
// Version and date shown in the strip across the top of the screen. Change them here for each new build.
const GAME_VERSION = 'v0.18.4', BUILD_DATE = '2026-12-14';
let screenOpen = null;   // v0.15: the title screen or the ending is showing
document.getElementById('titlebar').textContent = `Link's Adventure · ${GAME_VERSION} · ${BUILD_DATE}`;
// A whole world from the tool's "Export world (.zip)", unzipped next to this page as sample/ (world.json + cells/<A1>/map.json).
// The kit folder (tiles/, overlays/, objects/) is two levels up: this page lives in ForestMapKit/examples/html/.
// Serve the kit folder over http (python -m http.server, VS Code Live Server, ...): browsers do not fetch json from file://.
// The new overworld (64 screens, 8 x 8) lives in Links_Adventure_Overworld/ at the repository root. Add ?world=forest to the address to play the old forest.
// Dungeon 1 (the Hollow, five cave rooms behind the Deep Woods door) lives in Links_Adventure_Dungeon1/, with its own sprites/ folder.
const FOREST = new URLSearchParams(location.search).get('world') === 'forest';
const WORLD = FOREST ? 'sample/world.json' : BASE + 'Links_Adventure_Overworld/world.json', KIT = FOREST ? '../../' : BASE + 'Links_Adventure_Overworld/';
const DKIT = BASE + 'Links_Adventure_Dungeon1/', DWORLD = DKIT + 'world.json', SPR = DKIT + 'sprites/';
// v0.8: the sword loop's pictures (coins, billet, sword icons, the shield soldier, the merchant) and the Armory cards
const LOOP = BASE + 'Links_Adventure_Loop/';
// v0.9: dungeons, each a small world of its own. bossRoom and bossFlag are for the pause map.
const DUNGEONS = { hollow: { kit: DKIT, name: 'DUNGEON 1: THE HOLLOW', title: 'The Hollow', entry: { world: 'hollow', cell: 'B3', x: 624, y: 1008, face: 'N' },
  wake: 'the hollow’s entrance', first: 'The Hollow. Something stirs in the dark.', bossRoom: 'C1', bossFlag: 'boss1' },
  ember: { kit: BASE + 'Links_Adventure_Dungeon2/', name: 'DUNGEON 2: THE EMBER CAVE', title: 'The Ember Cave', entry: { world: 'ember', cell: 'B3', x: 624, y: 1008, face: 'N' },
  wake: 'the Ember Cave’s entrance', first: 'The Ember Cave. The air is hot, and the rock glows.', bossRoom: 'C1', bossFlag: 'boss2' },
  tide: { kit: BASE + 'Links_Adventure_Dungeon3/', name: 'DUNGEON 3: THE TIDE SHRINE', title: 'The Tide Shrine', entry: { world: 'tide', cell: 'B3', x: 624, y: 1008, face: 'N' },
  wake: 'the Tide Shrine’s entrance', first: 'The Tide Shrine. Sea water drips from the old stones.', bossRoom: 'C1', bossFlag: 'boss3' },
  keep: { kit: BASE + 'Links_Adventure_Dungeon4/', name: 'THE CASTLE KEEP', title: 'The Castle Keep', entry: { world: 'keep', cell: 'B3', x: 624, y: 1008, face: 'N' },
  wake: 'the keep’s entrance', first: 'The Castle Keep. Torches burn, and somewhere above you the Orc King waits.', bossRoom: 'B1', bossFlag: 'boss4' },
  // v0.18: the Temple Depths under the Ruined Temple (optional). Its rooms share the keep's folder and pictures; its own world file is temple.json.
  temple: { kit: BASE + 'Links_Adventure_Dungeon4/', wfile: 'temple.json', name: 'THE TEMPLE DEPTHS', title: 'The Temple Depths', entry: { world: 'temple', cell: 'B3', x: 624, y: 1008, face: 'N' },
  wake: 'the foot of the temple stairs', first: 'The Temple Depths. Old crystals hum in the dark, and the floor is worn smooth by feet long gone.', bossRoom: 'B1', bossFlag: 'boss7' } };
// v0.16: rooms inside the houses, tents and castle wall doors (one small world, one room per screen)
const INSIDE_KIT = BASE + 'Links_Adventure_Interiors/';
let outsideCell = null;   // the overworld screen the hero went indoors from, for the map
// v0.8.4: the action button shows a white icon, no text (Jason, 2026-12-12)
const ACT_ICONS = {
"Sword": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><g transform=\"rotate(45 32 32)\"><path d=\"M32 4l5 7v29h-10V11z\"/><path d=\"M32 12v26\" stroke=\"rgba(0,0,0,.22)\" stroke-width=\"2\"/><rect x=\"19\" y=\"40\" width=\"26\" height=\"5\" rx=\"2\"/><rect x=\"29.5\" y=\"45\" width=\"5\" height=\"10\" rx=\"1.5\"/><circle cx=\"32\" cy=\"58.5\" r=\"3.6\"/></g></svg>",
"Talk": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><rect x=\"8\" y=\"10\" width=\"48\" height=\"32\" rx=\"11\"/><path d=\"M18 40l-4 14 14-12z\"/><circle cx=\"21\" cy=\"26\" r=\"3.5\" fill=\"rgba(0,0,0,.35)\"/><circle cx=\"32\" cy=\"26\" r=\"3.5\" fill=\"rgba(0,0,0,.35)\"/><circle cx=\"43\" cy=\"26\" r=\"3.5\" fill=\"rgba(0,0,0,.35)\"/></svg>",
"Open": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M10 28V22c0-6 5-10 11-10h22c6 0 11 4 11 10v6z\"/><rect x=\"10\" y=\"30\" width=\"44\" height=\"22\" rx=\"3\"/><rect x=\"28\" y=\"26\" width=\"8\" height=\"10\" rx=\"2\" fill=\"rgba(0,0,0,.35)\"/></svg>",
"Lift": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M32 4l15 17h-9v13H26V21h-9z\"/><rect x=\"14\" y=\"40\" width=\"36\" height=\"16\" rx=\"6\"/></svg>",
"Throw": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M10 50C14 26 30 14 46 18\" fill=\"none\" stroke=\"#fff\" stroke-width=\"7\" stroke-linecap=\"round\"/><path d=\"M40 6l16 14-19 8z\"/><circle cx=\"14\" cy=\"52\" r=\"6\"/></svg>",
"Grapple": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M12 52L44 20\" stroke=\"#fff\" stroke-width=\"5\" stroke-dasharray=\"6 5\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"M42 8v22M42 30c0 8 -10 8 -12 2M42 30c0 8 10 8 12 2\" stroke=\"#fff\" stroke-width=\"5\" stroke-linecap=\"round\" fill=\"none\"/><circle cx=\"42\" cy=\"8\" r=\"5\"/></svg>",
"Sail": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><path d=\"M30 6v34\" stroke=\"#fff\" stroke-width=\"4\"/><path d=\"M33 8l20 26H33z\"/><path d=\"M27 14L12 34h15z\" opacity=\".7\"/><path d=\"M8 42h48l-7 9H15z\"/><path d=\"M4 58c6-4 10-4 16 0s10 4 16 0 10-4 16 0 6 2 8 1\" fill=\"none\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg>",
"Read": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\"><rect x=\"8\" y=\"10\" width=\"48\" height=\"28\" rx=\"4\"/><rect x=\"28.5\" y=\"38\" width=\"7\" height=\"20\" rx=\"2\"/><path d=\"M16 20h32M16 28h22\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"3.5\" stroke-linecap=\"round\"/></svg>"
};
function setActIcon(btn, act) { if (btn.dataset.act === act) return; btn.dataset.act = act; btn.setAttribute('aria-label', act); btn.innerHTML = ACT_ICONS[act] || ACT_ICONS.Sword; }
const kit = ForestMapKit;
const view = document.getElementById('view'), ctx = view.getContext('2d'), hud = document.getElementById('hud');
// Zoom follows the window every frame, so turning a phone or resizing a computer window just works.
// It shows about 600 map px (phones) or 860 map px (computers) across the short side, and never more than one screen (1248 px)
// across the long side, so there are no black bars at the edges of a screen.
const COARSE = matchMedia('(pointer:coarse)').matches;
function zoomFor(w, h, size) { return Math.max(Math.min(w, h) / (COARSE ? 600 : 860), Math.max(w, h) / size); }
window.addEventListener('error',e=>{hud.hidden=false;hud.textContent='Game error: '+e.message;});
window.addEventListener('unhandledrejection',e=>{hud.hidden=false;hud.textContent='Loading error: '+String(e.reason?.message||e.reason);});
const keys = new Set();
addEventListener('keydown', e => { if (screenOpen) { const big = document.querySelector('#screen .bigcard'); if (e.key === 'Escape' && big) { big.remove(); return; } if (e.key === 'Escape') { document.querySelector('#screen .opt .back')?.click(); return; } if (e.key === 'Enter') { e.preventDefault(); (document.querySelector('#screen .opt button') || document.querySelector('#screen button'))?.click(); } return; } if (e.key === 'i' || e.key === 'I') { toggleArmory(); return; } if (e.key === 'Escape' && armoryOpen) { if (armoryPop) { armoryPop = false; renderArmory(); } else toggleArmory(false); return; } if (e.key === 'Escape' && panelOpen) { closePanel(); return; } if ((e.key === 'm' || e.key === 'M' || e.key === 'p' || e.key === 'P') && !armoryOpen) { panelOpen === 'map' ? closePanel() : !panelOpen && openPanel('map'); return; } if (panelOpen === 'map' && mapKey(e.key)) { e.preventDefault(); return; } if (e.key === 'Escape' && !armoryOpen && !panelOpen) { goTitle(); return; } if (armoryOpen || panelOpen) return; keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key); if (e.key === 'c') showCol = !showCol; if (e.key === 't') document.body.classList.toggle('touch-controls'); if (e.key.startsWith('Arrow')) e.preventDefault(); });
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key));
let showCol = false;
let attackTime=0,attackCooldown=0,swingId=0,attackLen=.32;
function swingSword(){if(attackCooldown>0||carried||hero.guarding)return;const s=sw();attackTime=attackLen=s.time;attackCooldown=s.cd;swingId++;sfx('swing');swingAbility(s);}
// One button does what fits: throw what you carry, open a chest or a locked door you face, lift a pot or rock you face, else swing the sword.
let actionQueued=false;
addEventListener('keydown',e=>{if(screenOpen)return;if((e.code==='Space'||e.key.toLowerCase()==='j')&&!e.repeat){e.preventDefault();actionQueued=true;}});
document.getElementById('attack').addEventListener('pointerdown',e=>{e.preventDefault();actionQueued=true;});
function drawSword(c,a){
 if(attackTime<=0)return;
 const s=sw(),progress=1-attackTime/attackLen,smoothed=progress*progress*(3-2*progress),start=a.face-s.arc/2-0.2,angle=start+smoothed*s.arc;
 const x=a.x+Math.cos(a.face)*6,y=a.y-24+Math.sin(a.face)*5,reach=s.reach+12,fadeA=Math.sin(Math.PI*progress);
 c.save();c.lineCap='round';
 if(s.ability){c.globalAlpha=.4*fadeA;c.strokeStyle='#fff1c2';c.lineWidth=12;c.beginPath();c.ellipse(x,y,reach+4,(reach+4)*.72,0,start,angle);c.stroke();}   // Sweeping Strike: a wide bright arc
 c.globalAlpha=.5*fadeA;c.strokeStyle=s.blade;c.lineWidth=s.width+2;c.beginPath();c.ellipse(x,y,reach,reach*.72,0,Math.max(start,angle-1.2),angle);c.stroke();
 c.restore();
}

// ---- the game's state: which world and screen, what is opened, cut, lifted or solved (kept until the page reloads)
const state = { world: 'overworld', flags: new Set(), gone: new Set(), keys: 0, gloves: false, grapple: false, raft: false, hp: 6, maxHp: 6,   // hp in half hearts
  coins: 0, billets: {}, xp: 0, lxp: 0, tusks: 0, visited: new Set(), owned: { soldier: 1 }, equipped: 'soldier' };   // v0.8: kept in a save that survives a reload
const worlds = {}, kitBase = { overworld: KIT, inside: INSIDE_KIT, ...Object.fromEntries(Object.entries(DUNGEONS).map(([k, d]) => [k, d.kit])) };
let world = null, cell = null, map = null;
const cutDone = new Set(), leaves = [];
const objKey = o => state.world + ':' + cell + ':' + o.id;
// Map objects can be taken away and put back: link each one to its picture and its collision outline once.
function link(m) {
  if (m._linked) return; m._linked = true;
  const used = new Set();
  for (const o of m.data.objects) {
    const list = o.collision === 'ground' ? m.under : m.sorted;
    const e = list.find(e => !used.has(e) && e.sw === undefined && e.x === o.x && e.y === o.y && e.sortY === o.sortY);
    if (e) { used.add(e); o._e = e; o._list = list; o._file = o.file; }
    o._b = o.feet ? m.blockers.find(b => b.source === o.feet) : null;
    o._shown = true;
  }
}
function hideObj(m, o) {
  if (!o._shown) return; o._shown = false;
  if (o._e) { const i = o._list.indexOf(o._e); if (i >= 0) o._list.splice(i, 1); }
  if (o._b) { const j = m.blockers.indexOf(o._b); if (j >= 0) m.blockers.splice(j, 1); }
}
function showObj(m, o) {
  if (o._shown) return; o._shown = true;
  if (o._e) { o._list.push(o._e); o._list.sort((a, b) => a.sortY - b.sortY); }
  if (o._b) m.blockers.push(o._b);
}
function setImage(o, file) {
  if (!o._e || o._file === file) return; o._file = file;
  kit.loadImage(kitBase[state.world] + file).then(im => { if (o._file === file) o._e.im = im; }).catch(() => {});
}
function applyState(m) {
  link(m);
  for (const o of m.data.objects) {
    const hide = (o.id && state.gone.has(objKey(o))) || (o.gate && state.flags.has(o.gate)) || (o.lock && state.flags.has(o.lock)) || (o.show && !state.flags.has(o.show));
    hide ? hideObj(m, o) : showObj(m, o);
    if (o.chest && o.openFile) setImage(o, state.flags.has(o.id) ? o.openFile : o.file);
    if (o.plate) setImage(o, state.flags.has(o.plate) ? 'objects/plate_down.png' : o.file);
    if (o.orb) setImage(o, state.flags.has(o.seq) || o.orb <= (m._orb || 0) ? o.onFile : o.file);
    if (o.swordwall) composeWall(o);
  }
}
// v0.17: the sword wall in the hero's cottage. Each sword he owns hangs on a plaque (upright, or flat for the Japanese blades), filling from the middle;
// the one he carries leaves its plaque empty; slots without a sword keep their plain decorations. Drawn from the save each time.
let wallStrip = null;
function composeWall(o) {
  const W = o.swordwall;
  if (!wallStrip) { wallStrip = 'loading'; kit.loadImage(kitBase.inside + W.file).then(im => { wallStrip = im; if (map) applyState(map); }).catch(() => { wallStrip = null; }); return; }
  if (wallStrip === 'loading' || !o._e) return;
  const ids = SWORDS.filter(s => (state.owned[s.id] || 0) > 0 && !s.locked).map(s => s.id), sig = ids.join(',') + '|' + state.equipped;
  if (o._wallSig === sig) return; o._wallSig = sig;
  const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const put = (k, px, py) => { const f = W.frames[k]; if (f) x.drawImage(wallStrip, f[0], 0, f[1], f[2], px, py, f[1], f[2]); };
  const fill = (slots, list) => slots.forEach((sl, i) => { if (i < list.length) put(list[i] + (list[i] === state.equipped ? '_c' : ''), sl[0], sl[1]); else if (sl[2]) put(sl[2], sl[0] + sl[3], sl[1] + sl[4]); });
  fill(W.up, ids.filter(id => !W.flat.includes(id))); fill(W.flatSlots, ids.filter(id => W.flat.includes(id)));
  o._e.im = c; o._wallIds = ids;
}
const loadImage=(src)=>{const img=new Image();img.src=src;return img;};
const sprite = name => loadImage(SPR + name + '.png');
const lsprite = name => loadImage(LOOP + 'sprites/' + name + '.png');
// v0.8.2: the three orcs, weak to armored. Each is one combined sheet (192px cells; rows of 4 = down,left,right,up).
const ORC_SHEET = { orc1: lsprite('orc1'), orc2: lsprite('orc2'), orc3: lsprite('orc3') }, OC = 192, OFOOT = 126, OCX = 96;
const OA = { idle: { row: 0, n: 4, fps: 6 }, walk: { row: 4, n: 6, fps: 10 }, run: { row: 8, n: 8, fps: 13 }, attack: { row: 12, n: 8 }, hurt: { row: 16, n: 6 }, death: { row: 20, n: 8 }, shadow: { row: 24 } };
const ORC = {   // provisional numbers
  orc1: { name: 'goblin', hp: 2, coins: 2, walk: 55, run: 120, dmg: 1, s: 0.8 },
  orc2: { name: 'orc raider', hp: 3, coins: 4, walk: 60, run: 135, dmg: 1, s: 0.8 },
  orc3: { name: 'armored orc', hp: 5, coins: 6, walk: 50, run: 110, dmg: 2, s: 0.86 } };
const IM = { block: sprite('block'), heart: sprite('heart_small'), key: sprite('key'), gloves: sprite('gloves'), grapple: loadImage(LOOP + 'sprites/icon_grapple.png'), raft: loadImage(LOOP + 'sprites/icon_raft.png'),
  dust: [0, 1, 2, 3].map(i => sprite('dust_' + i)), log: {} };
for (const d of ['down', 'right', 'up', 'left']) IM.log[d] = [0, 1, 2, 3].map(i => sprite(`log_${d}_${i}`));

// ---- v0.9: the whole sword roster, typed billets, battle experience (XP) and ranks. First-pass numbers, tuned for this build.
const PRICE = { sellLongsword: 30, sellArming: 40, tusk: 5, soldierCoins: 10, logCoins: 2, soldierHp: 4, dojoXp: 10, dojoCoins: 15, royalBroad: 120, royalBillet: 60, scimitar: 90, stormBillet: 70 };
const XP = { orc1: 2, orc2: 3, orc3: 5, soldier: 6, log: 1, rat: 1, boss: 25, sparFirst: 20, spar: 8 };
const ANIMALS_IM = loadImage(LOOP + 'sprites/animals.png');
// v0.18.3: the seven castle and kennel openings got a purpose
PRICE.tip = 20; PRICE.qmBillet = 150; PRICE.ratCoins = 1;
const RANKS = [['Novice', 0], ['Apprentice', 60], ['Adept', 180], ['Expert', 350], ['Master', 600]];
const BILLET = { forest: { name: 'forest billet', where: 'the Deep Woods' }, gale: { name: 'gale billet', where: 'the Mountains' },
  royal: { name: 'royal billet', where: 'Castle Town' }, field: { name: 'field billet', where: 'the Far Fields' },
  storm: { name: 'storm billet', where: 'South Beach' }, tide: { name: 'tide billet', where: 'the Sea and its island' } };
const FORGED = 'Forged by the village smith.';
const WIND = 'Wind Power: each swing sends a gust that staggers enemies and pushes them back.';
const SWORDS = [
  { id: 'soldier', name: "Soldier's Blade", how: 'Your first sword.', blade: '#e2e9ed' },
  { id: 'longsword', name: 'Standard Longsword', how: 'Dropped by shield soldiers. Keep one; sell spares to the village merchant.', blade: '#e9edf1', reach: 34, R: 40, sell: 30 },
  { id: 'arming', name: 'Standard Arming Sword', how: 'A rare drop from armored orcs. Keep one; sell spares to the village merchant.', blade: '#e4e6ea', dmg: 1.25, sell: 40 },
  { id: 'knight', name: "Knight's Blade", how: 'A gift from the old tree in the Deep Woods.', blade: '#f4f4f7', dmg: 1.5 },
  { id: 'ninjato', name: 'Ninjato', how: 'Hidden somewhere in the Far Fields.', blade: '#cfd4dc', dmg: 1.5, cd: 0.30, time: 0.26 },
  { id: 'royalguard', name: 'Royal Guard Sword', how: 'The castle captain’s reward for clearing the orc camp.', blade: '#eef1f6', dmg: 1.75 },
  { id: 'scimitar', name: 'Desert Scimitar', how: 'Sold by the trader on South Beach.', blade: '#f1ead8', dmg: 1.75, arc: 3.0 },
  { id: 'hanzo', name: 'Hanzo Special', how: 'The dojo master’s gift when you reach Expert rank.', blade: '#e6eaf2', dmg: 1.75, cd: 0.34 },
  { id: 'royalbroad', name: 'Royal Broadsword', how: 'Sold by the armorer in Castle Town.', blade: '#f0f2f7', dmg: 2, width: 7, reach: 34, R: 42, cd: 0.48 },
  { id: 'amenoma', name: 'Amenoma', how: 'In the great chest of the Ember Cave.', blade: '#dbe4f2', dmg: 2 },
  { id: 'ramirez', name: 'Ramírez’s Katana', how: 'In a sea cave on South Beach, guarded by armored orcs.', blade: '#eceef3', dmg: 2, cd: 0.36 },
  { id: 'athenian', name: 'Athenian Blade', how: 'The Orc Warlord’s weapon. Defeat him at the bottom of the Hollow to claim it.', blade: '#d9dee4',
    got: 'You claimed the Athenian Blade! Its Sweeping Strike hits everything in a wide arc. Equip it in the Armory.',
    ab: 'sweep', ability: 'Sweeping Strike: a powerful, wide arc that hits several enemies, dealing heavy damage.', dmg: 2, arc: 4.0, reach: 40, R: 58, cd: 0.62, time: 0.40, width: 8 },
  { id: 'kanshou', name: 'Kanshou and Bakuya', how: FORGED, blade: '#efeff3', dmg: 2, cd: 0.24, time: 0.22,
    ab: 'swift', ability: 'Swift Harmony: greatly increases attack speed.', forge: { billet: 'forest', xp: 40, coins: 60 } },
  { id: 'freedom', name: "Freedom's Song", how: FORGED, blade: '#d8f4e4', dmg: 2.25, ab: 'wind', ability: WIND, forge: { billet: 'gale', xp: 70, coins: 100 } },
  { id: 'kings', name: "King's Blade", how: FORGED, blade: '#eef2ff', dmg: 2.5, ab: 'wind', ability: WIND, forge: { billet: 'gale', xp: 90, coins: 130 } },
  { id: 'elucidator', name: 'Elucidator and Dark Repulser', how: FORGED, blade: '#bfeaf4', dmg: 2.5, cd: 0.28, time: 0.24,
    ab: 'dual', ability: 'Dual Acceleration: faster attacks and faster movement.', forge: { billet: 'field', xp: 80, coins: 120 } },
  { id: 'anduril', name: 'Anduril', how: FORGED, blade: '#fff4dc', dmg: 3, width: 7,
    ab: 'cleave', ability: 'Cleaving Might: hits harder when one swing strikes two or more enemies.', forge: { billet: 'royal', xp: 110, coins: 160 } },
  { id: 'mistsplitter', name: 'Mistsplitter Reforged', how: FORGED, blade: '#e2d2ff', dmg: 3,
    ab: 'storm', ability: 'Stormbind: strikes may stun enemies with lightning for a moment.', forge: { billet: 'storm', xp: 110, coins: 160 } },
  { id: 'aquatic', name: 'Aquatic Blade', how: 'Waits at the heart of the Tide Shrine.', blade: '#d2f2fb', dmg: 2.25 },
  { id: 'azure', name: 'Azure Blade', how: FORGED, blade: '#bcdcff', dmg: 3,
    ab: 'cryo', ability: 'Cryo Power: slows enemies, and the third hit freezes them in ice.', forge: { billet: 'tide', xp: 130, coins: 180 } },
  { id: 'sacrifice', name: 'Sword of Sacrifice', how: 'Carried by the Fallen Knight, the hardest fight off the main road.', blade: '#ffd0d4', dmg: 3, width: 7 },
  { id: 'legendary', name: 'Legendary Sword', how: 'Forged last of all, from one billet of every region, for an Expert-rank swordsman.', blade: '#d7e3ff', dmg: 4,
    ab: 'bane', ability: 'Banishes evil: double damage against bosses and the Orc King.', forge: { all: true, coins: 250, rank: 3 } },
];
const SW = Object.fromEntries(SWORDS.map(s => [s.id, { dmg: 1, arc: 2.6, reach: 30, R: 38, cd: 0.40, time: 0.32, width: 5, ...s }]));
function sw() { return SW[state.equipped] || SW.soldier; }
const billetCount = () => Object.values(state.billets).reduce((a, b) => a + b, 0);
function rankOf(l = state.lxp) { let r = 0; RANKS.forEach(([, n], i) => { if (l >= n) r = i; }); return r; }
let floats = [];
function gainXp(n, x, y) {
  const r0 = rankOf(); state.xp += n; state.lxp += n;
  if (x !== undefined) floats.push({ x, y: y - 70, t: 0, text: `+${n} XP`, c: '#bfe6ff' });
  const r1 = rankOf();
  if (r1 > r0) say(`You reached ${RANKS[r1][0]} rank!` + (r1 === 3 && !state.owned.hanzo ? ' The dojo master in the village wants to see you.' : ''), 4.5);
}
IM.coin = [0, 1, 2, 3].map(i => lsprite('coin_' + i)); IM.bang = lsprite('bang'); IM.spark = lsprite('spark');
IM.tusk = lsprite('icon_tusk'); IM.hc = lsprite('heart_container'); IM.billet = {};
for (const k in BILLET) IM.billet[k] = lsprite('billet_' + k);
IM.icon = {}; for (const s of SWORDS) IM.icon[s.id] = lsprite('icon_' + s.id);
// v0.18.3: one sheet for several frames (fewer files): each frame becomes a canvas once the sheet loads
const lgrid = (name, w, h, cols, rows) => { const im = lsprite(name), out = [];
  for (let i = 0; i < cols * rows; i++) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.complete = false; cv.naturalWidth = 0; out.push(cv); }
  const cut = () => out.forEach((cv, i) => { try { cv.getContext('2d').drawImage(im, (i % cols) * w, Math.floor(i / cols) * h, w, h, 0, 0, w, h); cv.complete = true; cv.naturalWidth = w; } catch (e) {} });
  if (im.complete && im.naturalWidth) cut(); else im.addEventListener('load', cut); return out; };
IM.soldier = {}; { const fr = lgrid('soldier', 48, 96, 4, 4); ['down', 'right', 'up', 'left'].forEach((d, r) => { IM.soldier[d] = fr.slice(r * 4, r * 4 + 4); }); }

// a save in the browser (versioned): swords, coins, billets, XP, hearts, chests and doors opened, the hedge cut. Reset it from the Armory.
const SAVE_KEY = 'links-adventure-save', SAVE_VERSION = 2;
let lastSave = '', saveT = 0;
function saveData() {
  return JSON.stringify({ v: SAVE_VERSION, owned: state.owned, equipped: state.equipped, coins: state.coins, billets: state.billets, xp: state.xp, lxp: state.lxp,
    tusks: state.tusks, maxHp: state.maxHp, flags: [...state.flags], gone: [...state.gone].filter(g => !/:pot/.test(g)), keys: state.keys, gloves: state.gloves, grapple: state.grapple, raft: state.raft, visited: [...state.visited] });
}
function saveGame() { try { const s = saveData(); if (s !== lastSave) { localStorage.setItem(SAVE_KEY, s); lastSave = s; } } catch (e) {} }
function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
    const d = JSON.parse(raw); if (!d || (d.v !== 1 && d.v !== 2)) return false;
    state.owned = Object.assign({ soldier: 1 }, d.owned); state.coins = d.coins | 0; state.keys = d.keys | 0; state.gloves = !!d.gloves; state.grapple = !!d.grapple; state.raft = !!d.raft;
    if (d.v === 1) { state.billets = d.billets ? { forest: d.billets | 0 } : {}; if (state.owned.athenian) { delete state.owned.athenian; state.billets.forest = (state.billets.forest || 0) + 1; state.coins += 50; } }   // v1 forged the Athenian Blade: give the billet back
    else { state.billets = d.billets || {}; state.xp = d.xp | 0; state.lxp = d.lxp | 0; state.tusks = d.tusks | 0; state.maxHp = Math.max(6, d.maxHp | 0); (d.visited || []).forEach(v => state.visited.add(v)); }
    state.hp = state.maxHp;
    state.equipped = SW[d.equipped] && state.owned[d.equipped] > 0 ? d.equipped : 'soldier';
    (d.flags || []).forEach(f => state.flags.add(f)); (d.gone || []).forEach(g => state.gone.add(g));
    lastSave = raw; return true;
  } catch (e) { return false; }
}
function resetSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) {} lastSave = 'reset'; location.reload(); }
addEventListener('pagehide', () => { if (lastSave !== 'reset') saveGame(); });

// coins and dropped swords on the ground; sparks when a blade meets a shield
let sparks = [];
function dropCoins(x, y, n) { pickups.push({ kind: 'coin', n, x: x + 12, y: y + 4, t: 0, draw(c) { if (this.t > 12 && Math.floor(this.t * 8) % 2) return; const im = IM.coin[Math.floor(this.t * 8) % 4]; if (im?.complete && im.naturalWidth) c.drawImage(im, Math.round(this.x - 24), Math.round(this.y - 44 - Math.abs(Math.sin(this.t * 4)) * 4)); } }); }
function dropSword(x, y, id) { pickups.push({ kind: 'sword', id, keep: true, x: x - 16, y: y + 8, t: 0, draw(c) { const im = IM.icon[this.id]; if (im?.complete && im.naturalWidth) c.drawImage(im, Math.round(this.x - 24), Math.round(this.y - 46 - Math.abs(Math.sin(this.t * 3)) * 3)); } }); }
function dropTusk(x, y) { pickups.push({ kind: 'tusk', x, y, t: 0, draw(c) { if (this.t > 12 && Math.floor(this.t * 8) % 2) return; const im = IM.tusk; if (im?.complete && im.naturalWidth) c.drawImage(im, Math.round(this.x - 24), Math.round(this.y - 40)); } }); }
function collect(p) {
  sfx(p.kind === 'coin' || p.kind === 'tusk' ? 'coin' : p.kind === 'sword' || p.kind === 'hc' ? 'item' : 'heart');
  if (p.kind === 'coin') state.coins += p.n;
  else if (p.kind === 'sword') giveSword(p.id, true);
  else if (p.kind === 'tusk') { state.tusks++; if (!state.flags.has('tusk1')) { state.flags.add('tusk1'); say('You picked up an orc tusk. The village merchant buys tusks for coins.', 4); } }
  else if (p.kind === 'hc') {
    const b = p.b; state.flags.add('got:' + b.hc); if (b.seal) state.flags.add(b.seal); state.maxHp += 2; state.hp = state.maxHp; holdItem = { im: IM.hc, t: 1.5 };
    if (!b.seal) { say('You got a Heart Container! You have one more heart, and your hearts are full.', 4.5); saveGame(); return; }
    const ns = ['seal1', 'seal2', 'seal3'].filter(f => state.flags.has(f)).length;
    say(`You got a Heart Container! You have one more heart, and your hearts are full. The ${b.name} also carried the ${b.sealName}. You have ${ns} of the 3 seals. They belong in the sockets around the Orc King's throne.`, 6); saveGame();
  }
  else state.hp = Math.min(state.maxHp, state.hp + 2);
}
function giveSword(id, show) {
  const first = !state.owned[id]; state.owned[id] = (state.owned[id] || 0) + 1;
  if (show) holdItem = { im: IM.icon[id], t: first ? 1.3 : 0.7 };
  if (first && SW[id].got) say(SW[id].got, 5);
  else if (id === 'longsword') say(first ? 'You got a Standard Longsword! It is in your Armory now. Extra copies can be sold to the village merchant.'
    : `Another Standard Longsword. You have ${state.owned[id] - 1} spare to sell to the village merchant.`, 4.5);
  else if (id === 'arming' && !first) say(`Another Standard Arming Sword. Spares sell to the village merchant.`, 4);
  else say(`You got the ${SW[id].name}! Open the Armory to see its card and equip it.`, 4.5);
  saveGame();
}

// ---- messages and the status line (hearts, small keys, gloves)
const msgBox = document.getElementById('msg'), statusBox = document.getElementById('status');
let msgT = 0, nagT = 0;
function say(text, secs = 3.5) { msgBox.textContent = text; msgBox.style.display = 'block'; msgT = secs; }
function nag(text) { if (nagT > 0) return; nagT = 2.5; say(text, 2.5); }
let statusSig = '';
function updateStatus(hint) {
  const sig = [state.hp, state.maxHp, state.keys, state.gloves, state.grapple, state.raft, hint, state.coins, billetCount(), state.equipped].join('|');
  if (sig === statusSig) return; statusSig = sig;
  const full = `url("${SPR}heart_full.png")`, empty = `url("${SPR}heart_empty.png")`;
  let h = '';
  for (let i = 0; i < state.maxHp / 2; i++) {
    const fill = Math.max(0, Math.min(2, state.hp - i * 2));
    h += `<span class="heart" style='background-image:${empty}'><i style='width:${fill * 50}%;background-image:${full}'></i></span>`;
  }
  h += `<span class="gap"></span><img src="${LOOP}sprites/icon_${state.equipped}.png" alt="${SW[state.equipped].name}" title="${SW[state.equipped].name}">`;
  h += `<span class="gap"></span><img src="${LOOP}sprites/coin_0.png" alt="Coins"><span id="coins">${state.coins}</span>`;
  const bn = billetCount(), bk = Object.keys(BILLET).find(k => state.billets[k] > 0);
  if (bn) h += `<span class="gap"></span><img src="${LOOP}sprites/billet_${bk}.png" alt="Billets"><span>×${bn}</span>`;
  if (state.keys) h += `<span class="gap"></span><img src="${SPR}key.png" alt="Small key"><span>×${state.keys}</span>`;
  if (state.gloves) h += `<span class="gap"></span><img src="${SPR}gloves.png" alt="Lift Gloves">`;
  if (state.grapple) h += `<span class="gap"></span><img src="${LOOP}sprites/icon_grapple.png" alt="Grapple Line">`;
  if (state.raft) h += `<span class="gap"></span><img src="${LOOP}sprites/icon_raft.png" alt="Raft">`;
  if (hint && !COARSE) h += `<span id="hint">Space: ${hint}</span>`;
  statusBox.innerHTML = h;
}

// Things the sword can cut, like the thorn hedge at the forest gate (map objects marked "cut"). A cut one stays cut until the page reloads.
function removeCut(m, o) { if (!o._shown) return; hideObj(m, o); }
function swordHits(cellName, m, a) {               // the blade sweeps a circle in front of the hero
  const s = sw(), hx = a.x + Math.cos(a.face) * 30, hy = a.y + Math.sin(a.face) * 26 - 4, R = s.R;
  for (const o of m.data.objects) {
    if (!o.cut || !o._shown || !o.feet) continue;
    const xs = o.feet.map(p => p[0]), ys = o.feet.map(p => p[1]);
    const nx = Math.max(Math.min(...xs), Math.min(hx, Math.max(...xs))), ny = Math.max(Math.min(...ys), Math.min(hy, Math.max(...ys)));
    if (Math.hypot(nx - hx, ny - hy) > R) continue;
    cutDone.add(state.world + ':' + cellName + ':' + o.id); state.gone.add(objKey(o)); removeCut(m, o);
    for (let i = 0; i < 12; i++) { const ang = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 110;
      leaves.push({ x: o.x + o.w / 2, y: o.y + o.h / 2, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60, t: 0.55, c: i % 3 ? '#2f5a34' : '#c9b98a' }); }
  }
  for (const o of m.data.objects) {               // v0.18: crystals that light when struck, in the right order
    if (!o.orb || !o._shown || !o.feet || o._hitId === swingId || state.flags.has(o.seq)) continue;
    const xs = o.feet.map(p => p[0]), ys = o.feet.map(p => p[1]);
    const nx = Math.max(Math.min(...xs), Math.min(hx, Math.max(...xs))), ny = Math.max(Math.min(...ys), Math.min(hy, Math.max(...ys)));
    if (Math.hypot(nx - hx, ny - hy) > R) continue;
    o._hitId = swingId; strikeOrb(m, o);
  }
  for (const o of shots) {
    if (o.kind === 'ring' || Math.hypot(o.x - hx, o.y - 24 - hy) >= R + 14) continue;
    if (o.kind === 'volley') { if (o.by === 'shadow') { const sh = duelShadow(); o.by = 'hero'; if (sh) aimVolley(o, sh.x, sh.y - 10, Math.min(480, (o.sp || 230) * 1.05)); else o.gone = true; sfx('block'); sparks.push({ x: o.x, y: o.y - 24, t: 0 }); } continue; }
    o.gone = true; puff(o.x, o.y);
  }
  if (throne && !state.flags.has('barrier') && Math.hypot((hx - throne.cx) / throne.R, (hy - throne.cy) / (throne.R * 0.8)) < 1.18 && throne.hitId !== swingId) {
    throne.hitId = swingId; breakBarrier(a);
  }
  for (const e of enemies) {                       // and it hits monsters, once per swing
    if (e.hit === swingId) continue;
    if (Math.hypot(e.x - hx, (e.y - (e.boss ? 30 : 14) - hy) * 1.2) < R + e.r) {
      e.hit = swingId; swingHits++;
      const n = s.dmg * (s.ab === 'bane' && e.boss ? 2 : 1) + (s.ab === 'cleave' && swingHits >= 2 ? 1.5 : 0);
      if (strikeEnemy(e, n, a.x, a.y)) onHitAbility(e, s);
    }
  }
}
function drawLeaves(c, cam, dt) {
  for (const l of leaves) { l.t -= dt; l.x += l.vx * dt; l.y += l.vy * dt; l.vy += 260 * dt; }
  for (let i = leaves.length - 1; i >= 0; i--) if (leaves[i].t <= 0) leaves.splice(i, 1);
  c.save(); c.translate(-Math.round(cam.x), -Math.round(cam.y));
  for (const l of leaves) { c.globalAlpha = Math.min(1, l.t * 2.5); c.fillStyle = l.c; c.fillRect(l.x - 3, l.y - 3, 6, 5); }
  c.restore();
}
// The Deep Woods are shadowed: a soft darkness that clears around the hero, fading in and out at the woods' screens. The Hollow is darker.
let gloom = 0, gloomMood = 'woods';
const MOODS = { woods: { a: 0.5, r: 110, c: '6,12,22' }, dungeon: { a: 0.58, r: 130, c: '8,6,12' } };
function drawGloom(c, m, cam, dt) {
  const mood = MOODS[m.data.mood]; if (mood) gloomMood = m.data.mood;
  gloom += ((mood ? 1 : 0) - gloom) * Math.min(1, dt * 2.5);
  if (gloom < 0.01) return;
  const md = MOODS[gloomMood], sx = hero.x - cam.x, sy = hero.y - 28 - cam.y, far = Math.max(view.width, view.height) * 0.7;
  const g = c.createRadialGradient(sx, sy, md.r, sx, sy, far);
  g.addColorStop(0, `rgba(${md.c},0)`); g.addColorStop(1, `rgba(${md.c},${(md.a * gloom).toFixed(3)})`);
  c.fillStyle = g; c.fillRect(0, 0, view.width, view.height);
}

// ---- dust puffs, hearts to pick up, thrown pots and rocks
let fx = [], pickups = [], thrown = [];
function puff(x, y) { fx.push({ x, y, t: 0 }); }
function drawFx(c, cam, dt) {
  c.save(); c.translate(-Math.round(cam.x), -Math.round(cam.y)); c.imageSmoothingEnabled = false;
  for (const f of fx) { f.t += dt; const im = IM.dust[Math.min(3, Math.floor(f.t / 0.08))]; if (im?.complete && im.naturalWidth) c.drawImage(im, f.x - 48, f.y - 60); }
  fx = fx.filter(f => f.t < 0.32);
  for (const p of sparks) { p.t += dt; const im = IM.spark; if (im?.complete && im.naturalWidth) { const k = 1 + p.t * 3; c.globalAlpha = Math.max(0, 1 - p.t / 0.3); c.drawImage(im, p.x - 24 * k, p.y - 24 * k, 48 * k, 48 * k); c.globalAlpha = 1; } }
  sparks = sparks.filter(p => p.t < 0.3);
  c.restore();
}
function maybeHeart(x, y, chance) { if (Math.random() < chance) pickups.push({ x, y, t: 0, draw(c) { if (this.t > 7 && Math.floor(this.t * 8) % 2) return; const im = IM.heart; if (im.complete && im.naturalWidth) c.drawImage(im, this.x - 18, this.y - 34 - Math.abs(Math.sin(this.t * 4)) * 4, 36, 36); } }); }
function shatter(p) { sfx('shatter'); puff(p.x, p.y - p.z * 0.5); if (p.pot) maybeHeart(p.x, p.y, state.hp < state.maxHp ? 0.55 : 0.25); }

// ---- lifting and throwing
let carried = null, holdItem = null;
function liftObj(o) { sfx('lift');
  hideObj(map, o); state.gone.add(objKey(o));
  carried = { im: o._e.im, w: o.w, h: o.h, heavy: o.lift === 'heavy', pot: /pot/.test(o.file) };
  puff(o.x + o.w / 2, o.y + o.h - 6);
}
function throwCarried() { sfx('throw');
  const c = carried; carried = null;
  const fx_ = Math.cos(hero.face), fy_ = Math.sin(hero.face);
  thrown.push({ ...c, x: hero.x + fx_ * 10, y: hero.y + fy_ * 6, z: 46, vx: fx_ * 380, vy: fy_ * 330, t: 0,
    draw(cx) { const s = this.heavy ? 0.62 : 0.85, w = this.w * s, h = this.h * s; cx.drawImage(this.im, this.x - w / 2, this.y - this.z - h, w, h); } });
}
function updateThrown(dt) {
  for (const p of thrown) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z = Math.max(0, 46 * (1 - p.t / 0.45) + 40 * Math.sin(Math.PI * Math.min(1, p.t / 0.45)) * 0.4);
    let hit = p.t >= 0.45 || p.x < 0 || p.y < 0 || p.x > map.size || p.y > map.size || kit.blocked(map, p.x, p.y, 6);
    for (const e of enemies) if (!hit && Math.hypot(e.x - p.x, e.y - p.y) < e.r + 22) { strikeEnemy(e, 2, hero.x, hero.y); hit = true; }
    if (hit) { p.dead = true; shatter(p); }
  }
  thrown = thrown.filter(p => !p.dead);
}

// ---- push blocks: lean on one for a moment and it slides one tile, if the floor beyond is clear
let blocks = [];
function blockRect(k) { return [k.px + 6, k.py + 14, k.px + 90, k.py + 86]; }
function setBlockCollision(m, k) {
  m.blockers = m.blockers.filter(b => b.blockOf !== k.id);
  const [x0, y0, x1, y1] = blockRect(k);
  m.blockers.push({ poly: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], box: [x0, y0, x1, y1], source: null, blockOf: k.id });
}
function setupBlocks(m) {
  m.blockers = m.blockers.filter(b => !b.blockOf);
  blocks = (m.data.blocks || []).map(b => {
    const solved = state.flags.has(b.flag), [tx, ty] = solved ? b.solved : [b.x, b.y];
    const k = { ...b, tx, ty, px: tx * 48, py: ty * 48, solved, pushT: 0, slide: null,
      get y() { return this.py + 86; }, draw(c) { const im = IM.block; if (im.complete && im.naturalWidth) c.drawImage(im, Math.round(this.px), Math.round(this.py)); } };
    setBlockCollision(m, k); return k;
  });
}
function blockFree(m, k, tx, ty) {             // a 2 x 2 tile block stays on the room's floor, off doorways and other things
  const g = m.data.grid; if (!g || tx < 4 || ty < 4 || tx > 20 || ty > 20) return false;
  for (const [x, y] of [[tx, ty], [tx + 1, ty], [tx, ty + 1], [tx + 1, ty + 1]]) if (g[y][x] !== '.') return false;
  const x0 = tx * 48 + 6, y0 = ty * 48 + 14, x1 = tx * 48 + 90, y1 = ty * 48 + 86;
  for (const b of m.blockers) if (b.blockOf !== k.id && b.box[0] < x1 && b.box[2] > x0 && b.box[1] < y1 && b.box[3] > y0) return false;
  for (const e of enemies) if (e.x > x0 - e.r && e.x < x1 + e.r && e.y > y0 - e.r && e.y < y1 + e.r) return false;
  return true;
}
function updateBlocks(dt, dx, dy) {
  for (const k of blocks) {
    if (k.slide) {
      const s = k.slide; s.t = Math.min(1, s.t + dt / 0.28);
      k.px = s.fx + (s.tx - s.fx) * s.t; k.py = s.fy + (s.ty - s.fy) * s.t; setBlockCollision(map, k);
      if (s.t >= 1) { k.slide = null; k.tx = Math.round(k.px / 48); k.ty = Math.round(k.py / 48); checkPlate(k); }
      continue;
    }
    const cardinal = (dx !== 0) !== (dy !== 0);
    const [x0, y0, x1, y1] = blockRect(k);
    const probeX = hero.x + dx * (hero.r + 6), probeY = hero.y + dy * (hero.r / 1.6 + 6);
    const aligned = dx ? hero.y > y0 + 4 && hero.y < y1 : hero.x > x0 + 6 && hero.x < x1 - 6;
    if (!k.solved && !carried && cardinal && aligned && probeX > x0 && probeX < x1 && probeY > y0 && probeY < y1) {
      k.pushT += dt;
      if (k.pushT > 0.32) { k.pushT = 0; if (blockFree(map, k, k.tx + dx, k.ty + dy)) k.slide = { fx: k.px, fy: k.py, tx: (k.tx + dx) * 48, ty: (k.ty + dy) * 48, t: 0 }; }
    } else k.pushT = 0;
  }
}
function checkPlate(k) {
  const [px, py] = k.plate;
  if (px < k.tx || px > k.tx + 1 || py < k.ty || py > k.ty + 1) return;
  k.solved = true; state.flags.add(k.flag); applyState(map); sfx('solved');
  for (const o of map.data.objects) if (o.show === k.flag) puff(o.x + o.w / 2, o.y + o.h - 4);
  for (const c of map.data.combos || []) if (!state.flags.has(c.set) && c.need.every(f => state.flags.has(f))) {
    state.flags.add(c.set); applyState(map); for (const o of map.data.objects) if (o.show === c.set || o.gate === c.set) puff(o.x + o.w / 2, o.y + o.h - 4);
    saveGame(); return say(c.text, 4);
  }
  say(k.text || 'Click! The block presses the switch, and a treasure chest appears.');
}

function strikeOrb(m, o) {
  const all = m.data.objects.filter(q => q.orb && q.seq === o.seq), done = m._orb || 0;
  if (o.orb <= done) return;
  if (o.orb === done + 1) {
    m._orb = done + 1; setImage(o, o.onFile); puff(o.x + o.w / 2, o.y + o.h / 2); sfx(m._orb === all.length ? 'solved' : 'crystal');
    if (m._orb === all.length) {
      state.flags.add(o.seq); applyState(m); shake = 0.3;
      for (const q of m.data.objects) if (q.show === o.seq) puff(q.x + q.w / 2, q.y + q.h - 4);
      say(m.data.seqText || 'The crystals ring together, and something opens.', 4); saveGame();
    }
    return;
  }
  m._orb = 0; for (const q of all) setImage(q, q.file); sfx('wrong');
  say('The crystals go dark. That was not the right order.');
}
// ---- monsters: walking tree stumps. They wander, chase when the hero comes near, and take two sword hits.
let enemies = [], corpses = [];
function setupEnemies(m) {
  corpses = []; spar = null;
  gusts = [];
  if (m.data.boss && state.flags.has(m.data.clearFlag)) { const be = (m.data.enemies || []).find(e => BOSS[e.kind]); if (be) bossRewards(BOSS[be.kind], m.size / 2, m.size / 2 + 60); }
  enemies = state.flags.has(m.data.clearFlag) ? [] : (m.data.enemies || []).map(e0 => { const [fx, fy] = BOSS[e0.kind] ? [e0.x, e0.y] : kit.freeNear(m, e0.x, e0.y, 16); return { ...e0, x: fx, y: fy }; }).map(e => BOSS[e.kind] ? makeBoss(e.kind, e.x, e.y) : e.kind === 'soldier' ? makeSoldier(e.x, e.y) : e.kind === 'rat' ? makeRat(e.x, e.y) : PLANT[e.kind] ? makePlant(e.kind, e.x, e.y) : e.kind === 'shadow' ? makeShadow(e.x, e.y) : e.kind === 'boar' ? makeBoar(e.x, e.y) : ORC[e.kind] ? makeOrc(e.kind, e.x, e.y) : ({ kind: e.kind, x: e.x, y: e.y, r: 15, hp: 2, dir: 'down', anim: Math.random(), turn: 0, vx: 0, vy: 0, hurt: 0, knock: null, hit: -1,
    draw(c) { if (this.hurt > 0 && Math.floor(this.hurt * 20) % 2) return; const im = IM.log[this.dir][Math.floor(this.anim * 7) % 4]; if (im?.complete && im.naturalWidth) c.drawImage(im, Math.round(this.x - 44), Math.round(this.y - 88)); } }));
}
let wardNagT = 0;
function warded(e, fx_, fy_) { sfx('ward');     // v0.18: a ward turns the blow aside (the Ancient One without the Legendary Sword; the Orc King before the seals wake him)
  const d = Math.hypot(e.x - fx_, e.y - fy_) || 1, ux = (e.x - fx_) / d, uy = (e.y - fy_) / d;
  sparks.push({ x: e.x - ux * 26, y: e.y - 40 - uy * 14, t: 0 }); hero.knock = { x: -ux * 260, y: -uy * 260, t: 0.12 };
  if (performance.now() < wardNagT) return; wardNagT = performance.now() + 3500;
  say(e.mode === 'dormant' ? 'The Orc King sleeps inside a ward of old power. Set the three seals in the sockets around his throne to wake him.'
    : 'Your blade passes through the Ancient One like smoke. Only the Legendary Sword can cut it.', 3.5);
}
function hurtEnemy(e, n, fx_, fy_) {
  if (e.hurt > 0 || e.dead || e.shadow) return;
  if (e.mode === 'dormant' || (e.boss?.only && state.equipped !== e.boss.only)) { warded(e, fx_, fy_); return false; }
  e.hp -= n; e.hurt = 0.35; sfx(e.hp <= 0 ? 'kill' : 'hit');
  const d = Math.hypot(e.x - fx_, e.y - fy_) || 1, kb = e.boss ? 80 : e.rooted ? 0 : 320; e.knock = { x: (e.x - fx_) / d * kb, y: (e.y - fy_) / d * kb, t: 0.16 };
  if (e.boss) { if (e.hp <= 0) bossDefeated(e); return; }
  if (e.kind === 'soldier' && !e.dead) { e.mode = 'guard'; e.t = 0; e.cool = 0.6; e.face = Math.atan2(fy_ - e.y, fx_ - e.x); }   // a hit spins him round to face you
  if (e.hp <= 0) {
    e.dead = true; if (!ORC[e.kind] && !PLANT[e.kind] && e.kind !== 'boar') puff(e.x, e.y);
    if (e.spar) { endSpar(true); return; }
    if (e.kind === 'rat') { gainXp(XP.rat, e.x, e.y); dropCoins(e.x, e.y, PRICE.ratCoins); maybeHeart(e.x, e.y, state.hp < state.maxHp ? 0.25 : 0); }
    else if (PLANT[e.kind]) { corpses.push(plantCorpse(e)); gainXp(XP[e.kind], e.x, e.y); dropCoins(e.x, e.y, PLANT[e.kind].coins); maybeHeart(e.x + 20, e.y, state.hp < state.maxHp ? 0.4 : 0.1); }
    else if (e.kind === 'soldier') { gainXp(XP.soldier, e.x, e.y); dropCoins(e.x, e.y, PRICE.soldierCoins); dropSword(e.x, e.y, 'longsword'); maybeHeart(e.x + 30, e.y, state.hp < state.maxHp ? 0.6 : 0); }
    else if (e.kind === 'boar') { corpses.push(boarCorpse(e)); gainXp(XP.boar, e.x, e.y); dropCoins(e.x, e.y, PRICE.boarCoins); maybeHeart(e.x + 20, e.y, state.hp < state.maxHp ? 0.5 : 0.15); }
    else if (ORC[e.kind]) {
      corpses.push(orcCorpse(e)); gainXp(XP[e.kind], e.x, e.y); maybeHeart(e.x + 20, e.y, state.hp < state.maxHp ? 0.5 : 0.2); dropCoins(e.x, e.y, ORC[e.kind].coins);
      if (Math.random() < 0.25) dropTusk(e.x - 26, e.y + 6);
      if (e.kind === 'orc3' && Math.random() < 0.12) dropSword(e.x + 20, e.y + 20, 'arming');
    }
    else { gainXp(XP.log, e.x, e.y); maybeHeart(e.x, e.y, state.hp < state.maxHp ? 0.5 : 0.2); dropCoins(e.x, e.y, PRICE.logCoins); }
  }
}
// The shield soldier (one enemy, built first): he keeps his shield toward you and turns to follow you, a little slower than you can circle.
// A blade or a thrown pot that meets the shield from the front is blocked (sparks, you are pushed back). Hit him from the side or behind.
// He raises his sword (a "!" shows), lunges and slashes, then stands for a moment: step aside and strike while he recovers.
const dirOf = a => ['right', 'down', 'left', 'up'][((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4];
const angleTo = (a, b) => { const k = b - a; return Math.atan2(Math.sin(k), Math.cos(k)); };
// v0.18.3: storeroom rats. One hit each, quicker than a stump; a bite costs one heart.
function makeRat(x, y) {
  return { kind: 'rat', x, y, r: 11, hp: 1, dir: 'right', anim: Math.random(), turn: 0, vx: 0, vy: 0, hurt: 0, knock: null, hit: -1, speed: 105, wander: 55, face: 1,
    draw(c) { if (this.hurt > 0 && Math.floor(this.hurt * 20) % 2) return; const im = ANIMALS_IM; if (!im.complete || !im.naturalWidth) return;
      if (Math.abs(this.vx) > 3) this.face = this.vx > 0 ? 1 : -1;
      const f = (this.vx || this.vy) ? Math.floor(this.anim * 12) % 2 : 0;
      c.save(); if (this.face < 0) { c.translate(Math.round(this.x) * 2, 0); c.scale(-1, 1); }
      c.drawImage(im, f * 48, 96, 48, 48, Math.round(this.x - 24), Math.round(this.y - 36), 48, 48); c.restore(); } };
}
// v0.18.3: predator plants in the woods (Jason's Predator Plant pack, one combined sheet). Rooted: they never move. The snapper and
// the biter open their jaws (a short wind-up) and lunge at you when you come close; the spitter shoots seeds from further off.
// A sword cuts a seed out of the air. Strike a plant during the pause after its bite.
const PLANT_IM = lsprite('plants'), PC = 64, PS = 2;
const PLANT = {
  plant1: { name: 'snapper', n: 0, hp: 3, reach: 105, sight: 150, coins: 3, xp: 3 },
  plant2: { name: 'spitter', n: 1, hp: 2, reach: 0, sight: 330, coins: 3, xp: 3, spit: true },
  plant3: { name: 'biter', n: 2, hp: 4, reach: 115, sight: 165, coins: 4, xp: 4 } };
XP.plant1 = 3; XP.plant2 = 3; XP.plant3 = 4;
const PA = { idle: [0, 4], attack: [1, 7], hurt: [2, 5], death: [3, 10] }, PDIR = { down: 0, up: 1, left: 2, right: 3 };
function drawPlantCell(c, e, anim, col) {
  const im = PLANT_IM; if (!im.complete || !im.naturalWidth) return;
  const row = ((PLANT[e.kind].n * 4 + PA[anim][0]) * 4 + PDIR[e.dir]) * PC;
  c.save(); c.imageSmoothingEnabled = false; c.globalAlpha = e.alpha ?? 1;
  c.drawImage(im, Math.min(col, PA[anim][1] - 1) * PC, row, PC, PC, Math.round(e.x - PC * PS / 2), Math.round(e.y - PC * PS * 0.66), PC * PS, PC * PS); c.restore();
}
function makePlant(kind, x, y) {
  const st = PLANT[kind];
  return { kind, x, y, r: 16, hp: st.hp, dir: 'down', anim: Math.random() * 4, mode: 'idle', t: 0, cool: 0.6 + Math.random() * 0.8, hurt: 0, knock: null, hit: -1, rooted: true,
    draw(c) {
      if (this.hurt > 0) return drawPlantCell(c, this, 'hurt', Math.floor((0.35 - this.hurt) / 0.35 * 5));
      if (this.mode === 'windup') return drawPlantCell(c, this, 'attack', Math.floor(this.t / 0.45 * 4));
      if (this.mode === 'strike') return drawPlantCell(c, this, 'attack', 4 + Math.floor(this.t / 0.27 * 3));
      drawPlantCell(c, this, 'idle', Math.floor(this.anim * 6) % 4);
    } };
}
function plantCorpse(e) {
  return { kind: e.kind, x: e.x, y: e.y, dir: e.dir, dead: true, t: 0, alpha: 1, draw(c) { drawPlantCell(c, this, 'death', Math.floor(this.t * 10)); } };
}
function updatePlant(e, dt) {
  const st = PLANT[e.kind];
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.anim += dt; e.knock = null;     // rooted: no knockback
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1;
  if (e.hurt > 0) { if (e.mode !== 'idle') { e.mode = 'idle'; e.t = 0; e.cool = Math.max(e.cool, 0.6); } return; }
  const face = () => { e.dir = Math.abs(ddx) > Math.abs(ddy) ? (ddx > 0 ? 'right' : 'left') : (ddy > 0 ? 'down' : 'up'); };
  if (e.mode === 'idle') {
    if (d < st.sight && !fade) { face(); if (e.cool <= 0) { e.mode = 'windup'; e.t = 0; } }
  } else if (e.mode === 'windup') {
    if (e.t >= 0.45) {
      e.mode = 'strike'; e.t = 0; e.struck = false;
      if (st.spit) { const a = Math.atan2(hero.y - (e.y - 10), hero.x - e.x); shoot(e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 18, a, 250, 'seed', 1); e.struck = true; }
    }
  } else if (e.mode === 'strike') {
    const v = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[e.dir];
    const tx = e.x + v[0] * st.reach * 0.6, ty = e.y + v[1] * st.reach * 0.45;
    if (!e.struck && st.reach && Math.hypot(hero.x - tx, (hero.y - ty) * 1.2) < st.reach * 0.55) { e.struck = true; hurtHero(1, e.x, e.y); }
    if (e.t >= 0.27) { e.mode = 'recover'; e.t = 0; }
  } else if (e.mode === 'recover') {
    if (e.t >= 0.8) { e.mode = 'idle'; e.t = 0; e.cool = st.spit ? 1.6 + Math.random() * 0.8 : 0.5 + Math.random() * 0.5; }
  }
  if (d < e.r + hero.r + 4) hurtHero(1, e.x, e.y);
}
// v0.18.3: the Skull Cave duel (Jason's "dead man's volley"). Your shadow waits across a pit and serves a ball of dark magic.
// Strike the ball with your sword to send it back. The shadow always returns your first hit; after that it misses half the
// time, and each miss costs it. Three misses and it fades, and the chest it guarded rises. A ball that reaches you costs half a
// heart; one that would knock you out throws you out of the cave instead, so you can come back and try again.
const SHADOW_HITS = 3;
function shadowSheet() { return tintSheet('hero_shadow', HERO_SHEET, 'rgba(20,8,36,0.84)'); }
function makeShadow(x, y) {
  return { kind: 'shadow', x, y, r: 16, hp: SHADOW_HITS, dir: 'down', anim: 0, mode: 'wait', t: 0, cool: 1.8, hurt: 0, knock: null, hit: -1, rooted: true, shadow: true, home: { x, y },
    swingT: 0, moving: false, serveT: 0,
    draw(c) {
      if (this.hurt > 0 && Math.floor(this.hurt * 16) % 2) return;
      const im = shadowSheet(); if (!im) return;
      const r = DROW[this.dir]; let col, row;
      if (this.hurt > 0) { col = Math.min(HA.hurt.n - 1, Math.floor((0.5 - this.hurt) / 0.5 * HA.hurt.n)); row = HA.hurt.row + r; }
      else if (this.swingT > 0) { col = Math.min(HA.attack.n - 1, Math.floor((1 - this.swingT / 0.32) * HA.attack.n)); row = HA.attack.row + r; }
      else { const a = this.moving ? HA.walk : HA.idle; col = Math.floor(this.anim * a.fps) % a.n; row = a.row + r; }
      const sz = HC * HS, ox = Math.round(this.x - HCX * HS), oy = Math.round(this.y + 3 - HFOOT * HS);
      c.save();
      const g = c.createRadialGradient(this.x, this.y - 6, 4, this.x, this.y - 6, 46); g.addColorStop(0, 'rgba(150,80,230,0.35)'); g.addColorStop(1, 'rgba(150,80,230,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(this.x, this.y - 6, 46, 22, 0, 0, Math.PI * 2); c.fill();
      c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.globalAlpha = 0.92;
      c.drawImage(im, col * HC, row * HC, HC, HC, ox, oy, sz, sz); c.restore();
    } };
}
const duelShadow = () => enemies.find(e => e.kind === 'shadow' && !e.dead);
function aimVolley(b, tx, ty, sp) { const a = Math.atan2(ty - b.y, tx - b.x); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.sp = sp; b.t = 0; }
function updateShadow(e, dt) {
  e.hurt = Math.max(0, e.hurt - dt); e.swingT = Math.max(0, e.swingT - dt); e.cool = Math.max(0, e.cool - dt); e.anim += dt; e.dir = 'down'; e.moving = false;
  const ball = shots.find(s => s.kind === 'volley');
  if (!ball || ball.by === 'hero') {     // drift along the far side to meet you (or the ball)
    const want = Math.max(e.home.x - 230, Math.min(e.home.x + 230, ball ? ball.x : hero.x)), dx = want - e.x;
    if (Math.abs(dx) > 6 && e.hurt <= 0) { e.x += Math.sign(dx) * Math.min(Math.abs(dx), (ball ? 150 : 80) * dt); e.moving = true; }
  }
  if (e.serveT > 0) { e.serveT -= dt; if (e.serveT <= 0) { const b = { kind: 'volley', x: e.x, y: e.y + 14, t: 0, dmg: 1, by: 'shadow', returns: 0, draw: drawShot }; aimVolley(b, hero.x, hero.y, 230); shots.push(b); sfx('shot'); } return; }
  if (!ball && e.cool <= 0 && e.hurt <= 0 && !fade) { e.swingT = 0.32; e.serveT = 0.22; }
}
function shadowReceives(e, b) {
  b.returns++;
  if (b.returns === 1 || Math.random() < 0.5) {      // the first return always comes back; then it is a coin toss
    e.swingT = 0.32; b.by = 'shadow'; aimVolley(b, hero.x, hero.y, Math.min(480, (b.sp || 230) * 1.08)); sfx('block');
    sparks.push({ x: b.x, y: b.y - 24, t: 0 }); return;
  }
  b.gone = true; puff(b.x, b.y); e.hp -= 1; e.hurt = 0.5; e.cool = 1.8; sfx(e.hp <= 0 ? 'kill' : 'hit');
  if (e.hp <= 0) { e.dead = true; puff(e.x, e.y); gainXp(15, e.x, e.y); }
  else say(e.hp === 1 ? 'The shadow staggers. One more!' : 'The shadow flickers. Keep the rally going.', 2.2);
}
function volleyHitsHero(b) {
  b.gone = true; puff(b.x, b.y);
  if (hero.inv > 0 || fade) return;
  if (state.hp - b.dmg <= 0) {     // never a knock-out: the cave throws you out to try again
    state.hp = Math.min(state.maxHp, 2); shots = [];
    const w = (map.data.warps || []).find(w => w.to && w.to.world === 'overworld');
    if (w) { startWarp(w.to, 'The shadow’s magic throws you out of the Skull Cave. Catch your breath and come back to try again.'); return; }
  }
  hurtHero(b.dmg, b.x - b.vx * 0.2, b.y - b.vy * 0.2);
}
function makeSoldier(x, y) {
  return { kind: 'soldier', x, y, r: 16, hp: PRICE.soldierHp, face: Math.PI / 2, dir: 'down', anim: 0, mode: 'guard', t: 0, cool: 1.2, hurt: 0, knock: null, hit: -1, blockT: 0, post: { x, y },
    draw(c) {
      if (this.hurt > 0 && Math.floor(this.hurt * 20) % 2) return;
      const fr = IM.soldier[this.dir][Math.floor(this.anim * 7) % 4];
      if (this.dir === 'up') soldierBlade(c, this);
      if (fr?.complete && fr.naturalWidth) c.drawImage(fr, Math.round(this.x - 24), Math.round(this.y - 79));
      if (this.dir !== 'up') soldierBlade(c, this);
      if (this.mode === 'windup' && IM.bang.complete && IM.bang.naturalWidth) c.drawImage(IM.bang, Math.round(this.x - 24), Math.round(this.y - 128 - Math.abs(Math.sin(this.t * 18)) * 3));
    } };
}
function soldierBlade(c, e) {
  const side = e.face - Math.PI / 2, hx = e.x + Math.cos(side) * 14, hy = e.y - 30 + Math.sin(side) * 7;
  let ang = e.face + 0.55, len = 28;
  if (e.mode === 'windup') { ang = -Math.PI / 2 + Math.cos(side) * 0.5; len = 30; }
  else if (e.mode === 'strike') { const p = Math.min(1, e.t / 0.22); ang = e.face - 1.3 + p * 2.6; len = 44; }
  else if (e.mode === 'recover') { ang = e.face + 1.25; len = 30; }
  const tx = hx + Math.cos(ang) * len, ty = hy + Math.sin(ang) * len * 0.75;
  c.save(); c.lineCap = 'round'; c.strokeStyle = '#1d222b'; c.lineWidth = 8; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
  c.strokeStyle = e.mode === 'strike' ? '#ffffff' : '#c3c9d3'; c.lineWidth = 4; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke(); c.restore();
}
function shieldBlocks(e, fx_, fy_) { return e.kind === 'soldier' && Math.abs(angleTo(e.face, Math.atan2(fy_ - e.y, fx_ - e.x))) < 1.15; }
let blockedHits = 0;
function strikeEnemy(e, n, fx_, fy_) {
  if (e.dead) return;
  if (!shieldBlocks(e, fx_, fy_)) { const h = !(e.hurt > 0); if (hurtEnemy(e, n, fx_, fy_) === false) return false; return h; }
  if (e.blockT > 0) return;
  e.blockT = 0.25; blockedHits++; sfx('block');
  const d = Math.hypot(e.x - fx_, e.y - fy_) || 1, ux = (e.x - fx_) / d, uy = (e.y - fy_) / d;
  sparks.push({ x: e.x - ux * 24, y: e.y - 30 - uy * 14, t: 0 });
  e.knock = { x: ux * 150, y: uy * 150, t: 0.10 };
  hero.knock = { x: -ux * 280, y: -uy * 280, t: 0.12 };
  if (e.mode === 'guard') e.cool = Math.min(e.cool, 0.35);     // a blocked hit invites his counter
}
function updateSoldier(e, dt) {
  e.hurt = Math.max(0, e.hurt - dt); e.blockT = Math.max(0, e.blockT - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1, want = Math.atan2(ddy, ddx);
  const turn = rate => { const k = angleTo(e.face, want); e.face += Math.max(-rate * dt, Math.min(rate * dt, k)); };
  if (e.mode === 'guard') {
    if (d < 340 && !fade) {
      turn(2.0);
      let vx = 0, vy = 0;
      if (d > 96) { vx = ddx / d * 60; vy = ddy / d * 60; } else if (d < 62) { vx = -ddx / d * 45; vy = -ddy / d * 45; }
      if (!e.knock && (vx || vy)) { kit.move(map, e, vx * dt, vy * dt); e.anim += dt; }
      if (d < 125 && e.cool <= 0 && !e.knock && Math.abs(angleTo(e.face, want)) < 0.6) { e.mode = 'windup'; e.t = 0; }
    } else {
      const px = e.post.x - e.x, py = e.post.y - e.y, pd = Math.hypot(px, py);
      if (pd > 10 && !e.knock) { kit.move(map, e, px / pd * 45 * dt, py / pd * 45 * dt); e.anim += dt; e.face = Math.atan2(py, px); }
    }
  } else if (e.mode === 'windup') {
    if (e.t >= 0.5) { e.mode = 'strike'; e.t = 0; e.struck = false; }
  } else if (e.mode === 'strike') {
    if (!e.knock) kit.move(map, e, Math.cos(e.face) * 250 * dt, Math.sin(e.face) * 250 * dt);
    const tx = e.x + Math.cos(e.face) * 34, ty = e.y + Math.sin(e.face) * 26;
    if (!e.struck && Math.hypot(hero.x - tx, (hero.y - ty) * 1.2) < 42) { e.struck = true; hurtHero(2, e.x, e.y); }
    if (e.t >= 0.22) { e.mode = 'recover'; e.t = 0; }
  } else if (e.mode === 'recover') {
    if (e.t >= 0.75) { e.mode = 'guard'; e.t = 0; e.cool = 0.9 + Math.random() * 0.6; }
  }
  if (e.mode !== 'strike' && d < e.r + hero.r + 6 && e.hurt <= 0) hurtHero(1, e.x, e.y);
  e.dir = dirOf(e.face);
}
// ---- orcs: wander, run at you when you come near, wind up (a short pause), swing, then stand for a moment.
// Hit them during the pause after a swing. They flinch (hurt frames) when struck and fall over when beaten.
function drawOrcCell(c, e, col, row) {
  const im = e.sheet ? e.sheet() : ORC_SHEET[e.kind], s = e.s || ORC[e.kind].s; if (!(im && (im.naturalWidth || im.width))) return;
  const w = OC * s, ox = Math.round(e.x - OCX * s), oy = Math.round(e.y + 3 - OFOOT * s);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  if (!e.dead || e.t < 0.9) { c.globalAlpha = 0.55 * (e.alpha ?? 1); c.drawImage(im, 0, OA.shadow.row * OC, OC, OC, ox, oy, w, w); }
  c.globalAlpha = e.alpha ?? 1; c.drawImage(im, col * OC, row * OC, OC, OC, ox, oy, w, w); c.restore();
}
const DROWO = { down: 0, left: 1, right: 2, up: 3 };
function makeOrc(kind, x, y) {
  const st = ORC[kind];
  return { kind, x, y, r: 14, hp: st.hp, face: Math.PI / 2, dir: 'down', anim: Math.random(), mode: 'wander', t: 0, cool: 0.8, turn: 0, vx: 0, vy: 0, hurt: 0, knock: null, hit: -1, running: false,
    frame() {
      const r = DROWO[this.dir];
      if (this.hurt > 0) return [Math.min(OA.hurt.n - 1, Math.floor((0.35 - this.hurt) / 0.35 * OA.hurt.n)), OA.hurt.row + r];
      if (this.mode === 'windup') return [Math.min(3, Math.floor(this.t / 0.4 * 4)), OA.attack.row + r];
      if (this.mode === 'strike') return [4 + Math.min(3, Math.floor(this.t / 0.26 * 4)), OA.attack.row + r];
      if (this.mode === 'recover') return [0, OA.idle.row + r];
      const a = this.moving ? (this.running ? OA.run : OA.walk) : OA.idle;
      return [Math.floor(this.anim * a.fps) % a.n, a.row + r];
    },
    draw(c) { const [col, row] = this.frame(); drawOrcCell(c, this, col, row); } };
}
function orcCorpse(e) {
  return { kind: e.kind, sheet: e.sheet, s: e.s, x: e.x, y: e.y, dir: e.dir, dead: true, t: 0, alpha: 1,
    draw(c) { drawOrcCell(c, this, Math.min(OA.death.n - 1, Math.floor(this.t * 12)), OA.death.row + DROWO[this.dir]); } };
}
function updateOrc(e, dt) {
  const st = ORC[e.kind];
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.moving = false;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1;
  if (e.hurt > 0) { if (e.mode !== 'wander') { e.mode = 'wander'; e.t = 0; e.cool = Math.max(e.cool, 0.5); } return; }   // a hit interrupts his swing
  if (e.mode === 'wander') {
    if (d < 250 && !fade) {
      e.face = Math.atan2(ddy, ddx); e.running = d > 90;
      if (d > 40 && !e.knock) { const v = e.running ? st.run : st.walk; kit.move(map, e, ddx / d * v * dt, ddy / d * v * dt); e.moving = true; e.anim += dt; }
      if (d < 62 && e.cool <= 0 && !e.knock) { e.mode = 'windup'; e.t = 0; }
    } else {
      e.running = false; e.turn -= dt;
      if (e.turn <= 0) { const k = Math.floor(Math.random() * 5); [e.vx, e.vy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][k]; e.turn = 0.8 + Math.random() * 1.4; }
      if ((e.vx || e.vy) && !e.knock) {
        const bx = e.x, by = e.y; kit.move(map, e, e.vx * st.walk * dt, e.vy * st.walk * dt); e.moving = true; e.anim += dt; e.face = Math.atan2(e.vy, e.vx);
        if (Math.hypot(e.x - bx, e.y - by) < 0.2 * st.walk * dt) e.turn = 0;
      }
    }
  } else if (e.mode === 'windup') {
    e.face = Math.atan2(ddy, ddx);
    if (e.t >= 0.4) { e.mode = 'strike'; e.t = 0; e.struck = false; }
  } else if (e.mode === 'strike') {
    if (!e.knock && d > 34) kit.move(map, e, Math.cos(e.face) * 160 * dt, Math.sin(e.face) * 160 * dt);   // a short lunge
    const tx = e.x + Math.cos(e.face) * 30, ty = e.y + Math.sin(e.face) * 24;
    if (!e.struck && e.t >= 0.08 && Math.hypot(hero.x - tx, (hero.y - ty) * 1.2) < 40) { e.struck = true; hurtHero(st.dmg, e.x, e.y); }
    if (e.t >= 0.26) { e.mode = 'recover'; e.t = 0; }
  } else if (e.mode === 'recover') {
    if (e.t >= 0.55) { e.mode = 'wander'; e.t = 0; e.cool = 0.7 + Math.random() * 0.6; }
  }
  if (e.mode === 'wander' && d < e.r + hero.r + 4) hurtHero(1, e.x, e.y);   // bumping into him still hurts
  e.dir = dirOf(e.face);
}
// ---- v0.18.4 (Jason): wild animals from the hunt-animals pack, one combined sheet (sprites/wildlife.png, 32 px frames; each animation
// is 4 rows facing down, up, left, right). Deer, fox and hare wander the fields and woods and run from the hero; the boar can be fought.
const WILD_IM = lsprite('wildlife'), WILD_DIR = { down: 0, up: 1, left: 2, right: 3 };
const WILD = {
  deer: { s: 2.3, foot: 30, idle: [0, 4], walk: [4, 6], run: [8, 6], hurt: [12, 4], death: [16, 7], walkV: 34, runV: 230, scare: 175 },
  fox: { s: 1.8, foot: 29, idle: [20, 4], walk: [24, 6], run: [28, 6], hurt: [32, 4], death: [36, 6], walkV: 30, runV: 215, scare: 150 },
  hare: { s: 1.5, foot: 30, idle: [40, 4], walk: [44, 5], run: [48, 6], hurt: [52, 4], death: [56, 6], walkV: 26, runV: 240, scare: 135 },
  boar: { s: 2.2, foot: 28, idle: [60, 4], walk: [64, 6], run: [68, 5], attack: [72, 5], hurt: [76, 4], death: [80, 6], walkV: 40, runV: 250 } };
XP.boar = 3; PRICE.boarCoins = 3;
function drawWild(c, kind, anim, col, dir, x, y, alpha) {
  const im = WILD_IM, W = WILD[kind], A = W[anim]; if (!im.complete || !im.naturalWidth || !A) return;
  const row = A[0] + WILD_DIR[dir], f = Math.max(0, Math.min(A[1] - 1, col)), sz = Math.round(32 * W.s);
  c.save(); c.imageSmoothingEnabled = false; if (alpha != null) c.globalAlpha = alpha;
  c.drawImage(im, f * 32, row * 32, 32, 32, Math.round(x - sz / 2), Math.round(y - W.foot * W.s), sz, sz); c.restore();
}
// The boar: it roots about, and when the hero comes near it lowers its head and paws the ground (a "!" shows), then charges in a
// straight line. Step aside and strike it while it stands winded after the charge. Three hits.
function makeBoar(x, y) {
  return { kind: 'boar', x, y, r: 14, hp: 3, face: Math.PI / 2, dir: 'down', anim: Math.random(), mode: 'wander', t: 0, cool: 1, turn: 0, vx: 0, vy: 0, hurt: 0, knock: null, hit: -1,
    draw(c) {
      let a = 'idle', col = Math.floor(this.anim * 6) % 4;
      if (this.hurt > 0) { a = 'hurt'; col = Math.floor((0.35 - this.hurt) / 0.35 * 4); }
      else if (this.mode === 'windup') { a = 'attack'; col = Math.min(2, Math.floor(this.t / 0.55 * 3)); }
      else if (this.mode === 'charge') { a = 'attack'; col = 3 + (Math.floor(this.t * 10) % 2); }
      else if (this.mode === 'recover') { a = 'idle'; col = Math.floor(this.t * 5) % 4; }
      else if (this.moving) { a = 'walk'; col = Math.floor(this.anim * 9) % 6; }
      drawWild(c, 'boar', a, col, this.dir, this.x, this.y);
      if (this.mode === 'windup') { c.save(); c.fillStyle = '#ffe14a'; c.strokeStyle = '#3a2208'; c.lineWidth = 3; c.font = 'bold 22px sans-serif'; c.textAlign = 'center';
        c.strokeText('!', Math.round(this.x), Math.round(this.y - 66)); c.fillText('!', Math.round(this.x), Math.round(this.y - 66)); c.restore(); } } };
}
function boarCorpse(e) {
  return { kind: 'boar', x: e.x, y: e.y, dir: e.dir, dead: true, t: 0, alpha: 1,
    draw(c) { drawWild(c, 'boar', 'death', Math.floor(this.t * 9), this.dir, this.x, this.y, this.alpha); } };
}
function updateBoar(e, dt) {
  const W = WILD.boar;
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.moving = false;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1;
  if (e.hurt > 0) { if (e.mode === 'windup' || e.mode === 'charge') { e.mode = 'recover'; e.t = 0; } return; }
  if (e.mode === 'wander') {
    e.turn -= dt;
    if (d < 210 && e.cool <= 0 && !fade) { e.mode = 'windup'; e.t = 0; e.face = Math.atan2(ddy, ddx); }
    else {
      if (e.turn <= 0) { const k = Math.floor(Math.random() * 6); [e.vx, e.vy] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0], [0, 0]][k]; e.turn = 0.9 + Math.random() * 1.6; }
      if ((e.vx || e.vy) && !e.knock) {
        const bx = e.x, by = e.y; kit.move(map, e, e.vx * W.walkV * dt, e.vy * W.walkV * dt); e.moving = true; e.anim += dt; e.face = Math.atan2(e.vy, e.vx);
        if (Math.hypot(e.x - bx, e.y - by) < 0.2 * W.walkV * dt) e.turn = 0;
      } else e.anim += dt;
    }
  } else if (e.mode === 'windup') {
    e.face = Math.atan2(ddy, ddx);
    if (e.t >= 0.55) { e.mode = 'charge'; e.t = 0; e.struck = false; }
  } else if (e.mode === 'charge') {
    const bx = e.x, by = e.y; kit.move(map, e, Math.cos(e.face) * W.runV * dt, Math.sin(e.face) * W.runV * dt);
    if (!e.struck && d < e.r + hero.r + 22) { e.struck = true; hurtHero(1, e.x, e.y); }
    if (e.t >= 0.75 || (e.t > 0.1 && Math.hypot(e.x - bx, e.y - by) < 0.3 * W.runV * dt)) { e.mode = 'recover'; e.t = 0; }
  } else if (e.mode === 'recover') {
    e.anim += dt;
    if (e.t >= 0.9) { e.mode = 'wander'; e.t = 0; e.cool = 0.8 + Math.random() * 0.8; }
  }
  e.dir = dirOf(e.face);
}
// ---- v0.9: bosses. Each is an orc sheet drawn bigger and tinted, with a health bar. The first, the Orc Warlord, swings the Athenian Blade:
// he winds up (a "!" shows and the blade rises), then sweeps a wide arc in front of him. Block it with the shield, or step behind him,
// and strike while he recovers. At half health he gets angry: shorter wind-ups and a second sweep straight after the first.
const BOSS = {
  boss_warlord: { name: 'Orc Warlord', sheet: 'orc3', tint: 'rgba(150,30,24,0.30)', s: 1.25, hp: 16, dmg: 2, walk: 70, rage: 96, coins: 40,
    sword: 'athenian', hc: 'hc1', seal: 'seal1', sealName: 'Woods Seal', blade: '#d9dee4' },
  boss_brute: { name: 'Ember Brute', cr: 'brute', hp: 22, dmg: 2, walk: 58, rage: 76, coins: 50, style: 'charge',
    hc: 'hc2', seal: 'seal2', sealName: 'Mountain Seal' },
  boss_warden: { name: 'Tide Warden', cr: 'warden', hp: 26, dmg: 2, walk: 70, rage: 92, coins: 60, style: 'warden',
    hc: 'hc3', seal: 'seal3', sealName: 'Tide Seal' },
  boss_knight: { name: 'Fallen Knight', sheet: 'orc3', tint: 'rgba(40,40,70,0.55)', s: 1.2, hp: 30, dmg: 3, walk: 92, rage: 120, coins: 80,
    sword: 'sacrifice', hc: 'hc4', blade: '#ffd0d4' },
  boss_king: { name: 'Orc King', sheet: 'orc3', tint: 'rgba(230,180,40,0.42)', s: 1.5, hp: 64, dmg: 2, walk: 72, rage: 88, coins: 120, style: 'king',
    hc: 'hc5', blade: '#ffe58a', final: true },
  boss_sentinel: { name: 'Stone Sentinel', sheet: 'orc3', tint: 'rgba(120,126,140,0.62)', s: 1.35, hp: 28, dmg: 2, walk: 64, rage: 104, coins: 70,
    hc: 'hc7', blade: '#e8eef4' },
  boss_ancient: { name: 'The Ancient One', cr: 'ancient', hp: 120, dmg: 3, walk: 66, rage: 92, coins: 300, style: 'ancient', only: 'legendary',
    hc: 'hc6', trueEnd: true },
};
// ---- v0.18: three bosses come from the Craftpix boss creatures pack (one combined sheet each, 4 directions × idle/walk/attack/hurt, then a death row).
const CRS = { brute: { cw: 86, ch: 72, ax: 44, foot: 54 }, warden: { cw: 75, ch: 63, ax: 39, foot: 47 }, ancient: { cw: 98, ch: 82, ax: 50, foot: 62 } },
  CRA = { idle: [0, 4], walk: [4, 8], attack: [8, 10], hurt: [12, 5], die: [16, 10] }, CRK = 3;
const CR_IM = {}; for (const n in CRS) CR_IM[n] = loadImage(LOOP + 'sprites/cr_' + n + '.png');
function drawCreature(c, e, col, row) {
  const n = e.boss.cr, m = CRS[n], im = CR_IM[n]; if (!(im?.complete && im.naturalWidth)) return;
  const a = e.alpha ?? 1;
  c.save(); c.imageSmoothingEnabled = false;
  if (!e.dead || e.t < 0.9) { c.globalAlpha = 0.3 * a; c.fillStyle = '#000'; c.beginPath(); c.ellipse(e.x, e.y + 2, m.cw * CRK * 0.26, m.cw * CRK * 0.09, 0, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = a; c.drawImage(im, col * m.cw, row * m.ch, m.cw, m.ch, Math.round(e.x - m.ax * CRK), Math.round(e.y + 3 - m.foot * CRK), m.cw * CRK, m.ch * CRK);
  c.restore();
}
function crFrame(e) {
  const r = DROWO[e.dir], at = CRA.attack[0] + r, T = performance.now() / 1000;
  if (e.mode === 'charge') return [Math.floor(e.t * 14) % 8, CRA.walk[0] + r];
  if (e.mode === 'windup' || e.mode === 'cast' || e.mode === 'burst') return [Math.min(4, Math.floor(e.t / (e.wind || 0.6) * 5)), at];
  if (e.mode === 'sweep' || e.mode === 'release') return [5 + Math.min(4, Math.floor(e.t / 0.3 * 5)), at];
  if (e.hurt > 0 && e.mode !== 'recover') return [Math.min(4, Math.floor((0.35 - e.hurt) / 0.35 * 5)), CRA.hurt[0] + r];
  if (e.moving) return [Math.floor(e.anim * (e.running ? 14 : 10)) % 8, CRA.walk[0] + r];
  return [Math.floor(T * 6) % 4, CRA.idle[0] + r];
}
function creatureCorpse(e) {
  return { kind: e.kind, boss: e.boss, x: e.x, y: e.y, dir: e.dir, dead: true, t: 0, alpha: 1,
    draw(c) { drawCreature(c, this, Math.min(9, Math.floor(this.t * 12)), CRA.die[0]); } };
}
// Shots: the Tide Warden's water orbs and tide ring, the Ancient One's fire. The shield blocks them from the front, and a sword swing pops an orb.
let shots = [];
function shoot(x, y, ang, sp, kind, dmg) { sfx('shot'); shots.push({ kind, x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, t: 0, dmg, draw: drawShot }); }
function drawShot(c) {
  if (this.kind === 'ring') {
    c.save(); c.globalAlpha = Math.max(0, 1 - this.r / 360) * 0.8 + 0.15;
    c.strokeStyle = '#bff2ff'; c.lineWidth = 12; c.beginPath(); c.ellipse(this.x, this.y, this.r, this.r * 0.6, 0, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#2aa6d8'; c.lineWidth = 5; c.beginPath(); c.ellipse(this.x, this.y, this.r, this.r * 0.6, 0, 0, Math.PI * 2); c.stroke(); c.restore(); return;
  }
  if (this.kind === 'volley') {
    const vy_ = this.y - 26 + Math.sin(this.t * 12) * 2, mine = this.by === 'hero';
    c.save(); c.globalAlpha = 0.28; c.fillStyle = '#000'; c.beginPath(); c.ellipse(this.x, this.y, 11, 4, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    const g = c.createRadialGradient(this.x - 3, vy_ - 3, 1, this.x, vy_, 18);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, mine ? '#c8ffb0' : '#c79bff'); g.addColorStop(1, mine ? 'rgba(60,200,90,0)' : 'rgba(90,30,180,0)');
    c.fillStyle = g; c.beginPath(); c.arc(this.x, vy_, 18, 0, Math.PI * 2); c.fill(); c.restore(); return;
  }
  if (this.kind === 'seed') {
    const sy = this.y - 22 + Math.sin(this.t * 16) * 2;
    c.save(); c.globalAlpha = 0.25; c.fillStyle = '#000'; c.beginPath(); c.ellipse(this.x, this.y, 8, 3, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    c.fillStyle = '#2f5a1c'; c.beginPath(); c.arc(this.x, sy, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#9ad04a'; c.beginPath(); c.arc(this.x - 1, sy - 1, 5.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#e6f7a8'; c.fillRect(Math.round(this.x - 3), Math.round(sy - 4), 2, 2); c.restore(); return;
  }
  const fire = this.kind === 'fire', hy = this.y - 26 + Math.sin(this.t * 14) * 2;
  c.save(); c.globalAlpha = 0.25; c.fillStyle = '#000'; c.beginPath(); c.ellipse(this.x, this.y, 10, 4, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  const g = c.createRadialGradient(this.x - 3, hy - 3, 1, this.x, hy, 14);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, fire ? '#ffd35a' : '#9fe8ff'); g.addColorStop(1, fire ? 'rgba(230,60,20,0)' : 'rgba(30,120,220,0)');
  c.fillStyle = g; c.beginPath(); c.arc(this.x, hy, 14, 0, Math.PI * 2); c.fill(); c.restore();
}
function updateShots(dt) {
  for (const s of shots) {
    s.t += dt;
    if (s.kind === 'ring') {
      s.r += 230 * dt; const q = Math.hypot(hero.x - s.x, (hero.y - s.y) / 0.6);
      if (!s.hit && Math.abs(q - s.r) < 20) { s.hit = true; hurtHero(s.dmg, s.x, s.y); }
      if (s.r > 380) s.gone = true; continue;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.kind === 'volley') {
      if (s.by === 'shadow' && Math.hypot(hero.x - s.x, hero.y - s.y) < 26) volleyHitsHero(s);
      else if (s.by === 'hero') { const sh = duelShadow(); if (!sh) s.gone = true; else if (Math.hypot(sh.x - s.x, sh.y - 10 - s.y) < 34) shadowReceives(sh, s); }
      if (s.t > 6 || s.x < 30 || s.y < 30 || s.x > map.size - 30 || s.y > map.size - 30) s.gone = true;
      continue;
    }
    if (Math.hypot(hero.x - s.x, hero.y - s.y) < 24) { s.gone = true; hurtHero(s.dmg, s.x - s.vx * 0.2, s.y - s.vy * 0.2); puff(s.x, s.y); }
    if (s.t > 3 || s.x < 40 || s.y < 40 || s.x > map.size - 40 || s.y > map.size - 40) s.gone = true;
  }
  shots = shots.filter(s => !s.gone);
}
const tinted = {};
function tintSheet(key, base, color) {
  if (tinted[key]) return tinted[key];
  if (!(base?.complete && base.naturalWidth)) return null;
  const cv = document.createElement('canvas'); cv.width = base.naturalWidth; cv.height = base.naturalHeight;
  const c = cv.getContext('2d'); c.drawImage(base, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = color; c.fillRect(0, 0, cv.width, cv.height);
  return (tinted[key] = cv);
}
function makeBoss(kind, x, y) {
  const b = BOSS[kind];
  const dormant = b.style === 'king' && !state.flags.has('king_awake');
  return { kind, boss: b, x, y, r: b.cr === 'ancient' ? 30 : 22, hp: b.hp, max: b.hp, s: b.s, face: Math.PI / 2, dir: 'down', anim: 0, mode: dormant ? 'dormant' : 'intro', t: 0, cool: 1.0, hurt: 0, knock: null, hit: -1,
    sheet() { return tintSheet(kind, ORC_SHEET[b.sheet], b.tint); },
    frame() {
      if (b.cr) return crFrame(this);
      const r = DROWO[this.dir];
      if (this.mode === 'charge') return [Math.floor(this.t * OA.run.fps * 1.4) % OA.run.n, OA.run.row + r];
      if (this.mode === 'windup') return [Math.min(3, Math.floor(this.t / this.wind * 4)), OA.attack.row + r];
      if (this.mode === 'sweep') return [4 + Math.min(3, Math.floor(this.t / 0.3 * 4)), OA.attack.row + r];
      if (this.hurt > 0 && this.mode !== 'recover') return [Math.min(OA.hurt.n - 1, Math.floor((0.35 - this.hurt) / 0.35 * OA.hurt.n)), OA.hurt.row + r];
      const a = this.moving ? (this.running ? OA.run : OA.walk) : OA.idle;
      return [Math.floor(this.anim * a.fps) % a.n, a.row + r];
    },
    draw(c) {
      if (this.hurt > 0 && Math.floor(this.hurt * 20) % 2) c.globalAlpha = 0.6;
      if (this.mode === 'dormant') c.globalAlpha = 0.75;
      if (this.dir === 'up' && b.blade) bossBlade(c, this);
      const [col, row] = this.frame(); if (b.cr) drawCreature(c, this, col, row); else drawOrcCell(c, this, col, row); c.globalAlpha = 1;
      if (this.mode === 'burst' || this.mode === 'cast') { c.save(); c.globalAlpha = 0.35 + 0.25 * Math.sin(this.t * 30); c.fillStyle = b.style === 'ancient' ? '#ff7a2a' : '#7fe0ff';
        c.beginPath(); c.ellipse(this.x, this.y - 2, 60, 22, 0, 0, Math.PI * 2); c.fill(); c.restore(); }
      if (this.dir !== 'up' && b.blade) bossBlade(c, this);
      if (this.mode === 'charge') { c.save(); c.globalAlpha = 0.5; c.fillStyle = '#ffb060'; for (let i = 1; i < 4; i++) { c.beginPath(); c.ellipse(this.x - Math.cos(this.face) * i * 22, this.y - 4 - Math.sin(this.face) * i * 14, 14 - i * 3, 6, 0, 0, Math.PI * 2); c.fill(); } c.restore(); }
      if ((this.mode === 'windup' || this.mode === 'cast' || this.mode === 'burst') && IM.bang.complete && IM.bang.naturalWidth) c.drawImage(IM.bang, Math.round(this.x - 24), Math.round(this.y - (b.cr ? CRS[b.cr].foot * CRK - 30 : 190) - Math.abs(Math.sin(this.t * 18)) * 3));
    } };
}
function bossBlade(c, e) {
  const side = e.face - Math.PI / 2, hx = e.x + Math.cos(side) * 20, hy = e.y - 44 + Math.sin(side) * 9;
  let ang = e.face + 0.7, len = 46;
  if (e.mode === 'windup') { ang = -Math.PI / 2 + Math.cos(side) * 0.4; len = 52; }
  else if (e.mode === 'sweep') { const p = Math.min(1, e.t / 0.3); ang = e.face - 1.6 + p * 3.2; len = 70; }
  else if (e.mode === 'recover') { ang = e.face + 1.4; len = 46; }
  const tx = hx + Math.cos(ang) * len, ty = hy + Math.sin(ang) * len * 0.75;
  c.save(); c.lineCap = 'round';
  if (e.mode === 'sweep') {                     // the Sweeping Strike's bright arc
    const p = Math.min(1, e.t / 0.3), a0 = e.face - 1.6, a1 = a0 + p * 3.2;
    c.globalAlpha = 0.45; c.strokeStyle = '#fff1c2'; c.lineWidth = 16; c.beginPath(); c.ellipse(e.x, e.y - 30, 96, 72, 0, a0, a1); c.stroke(); c.globalAlpha = 1;
  }
  c.strokeStyle = '#1d222b'; c.lineWidth = 11; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
  c.strokeStyle = e.mode === 'sweep' ? '#ffffff' : e.boss.blade; c.lineWidth = 6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(tx, ty); c.stroke();
  c.fillStyle = '#c9a03c'; c.beginPath(); c.arc(hx, hy, 5, 0, Math.PI * 2); c.fill();   // gold hilt
  c.restore();
}
function updateBrute(e, dt) {      // v0.10: the Ember Brute charges in a straight line; a wall stuns him, and he is open while dazed
  const b = e.boss, rage = e.hp <= e.max / 2;
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.moving = false; e.running = false;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  if (rage && !e.raged) { e.raged = true; say(`The ${b.name} roars. He charges faster now!`, 3); }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1, want = Math.atan2(ddy, ddx);
  e.wind = rage ? 0.5 : 0.75;
  if (e.mode === 'intro') { e.face = want; if (e.t > 1.0) { e.mode = 'chase'; e.t = 0; e.cool = 0.6; } }
  else if (e.mode === 'chase') {
    e.face = want;
    if (d > 70 && !e.knock && !fade) { const v = rage ? b.rage : b.walk; kit.move(map, e, ddx / d * v * dt, ddy / d * v * dt); e.moving = true; e.anim += dt; }
    if (e.cool <= 0 && d < 520) { e.mode = 'windup'; e.t = 0; }
    if (d < e.r + hero.r + 4) hurtHero(1, e.x, e.y);
  } else if (e.mode === 'windup') {
    const k = angleTo(e.face, want); e.face += Math.max(-4 * dt, Math.min(4 * dt, k));
    if (e.t >= e.wind) { e.mode = 'charge'; e.t = 0; e.struck = false; }
  } else if (e.mode === 'charge') {
    const v = rage ? 520 : 430, bx = e.x, by = e.y;
    kit.move(map, e, Math.cos(e.face) * v * dt, Math.sin(e.face) * v * dt); e.moving = e.running = true;
    const moved = Math.hypot(e.x - bx, e.y - by);
    if (!e.struck && Math.hypot(hero.x - e.x, hero.y - e.y) < e.r + hero.r + 16) { e.struck = true; hurtHero(b.dmg, e.x - Math.cos(e.face) * 30, e.y - Math.sin(e.face) * 30); }
    if (moved < v * dt * 0.35 || e.x <= 92 || e.x >= map.size - 92 || e.y <= 112 || e.y >= map.size - 92) {     // hit a wall: dazed
      e.mode = 'chase'; e.t = 0; e.cool = rage ? 0.9 : 1.3; e.stun = rage ? 1.3 : 1.8; shake = 0.35; puff(e.x + Math.cos(e.face) * 30, e.y);
    } else if (e.t > 1.4) { e.mode = 'chase'; e.t = 0; e.cool = 0.8; }
  }
  e.dir = dirOf(e.face);
}
function updateWarden(e, dt) {     // v0.18: the Tide Warden keeps his distance and throws water orbs; angry, every other cast is a tide ring
  const b = e.boss, rage = e.hp <= e.max / 2;
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.moving = false;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  if (rage && !e.raged) { e.raged = true; say('The Tide Warden calls up the sea. Block the tide ring with your shield!', 3.5); }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1, want = Math.atan2(ddy, ddx);
  e.wind = rage ? 0.5 : 0.7;
  if (e.mode === 'intro') { e.face = want; if (e.t > 1.0) { e.mode = 'chase'; e.t = 0; e.cool = 0.8; } }
  else if (e.mode === 'chase') {
    e.face = want; const v = rage ? b.rage : b.walk;
    if (!e.knock && !fade) {
      let mx = 0, my = 0;
      if (d > 270) { mx = ddx / d; my = ddy / d; } else if (d < 170) { mx = -ddx / d; my = -ddy / d; } else { e.side = e.side || 1; mx = -ddy / d * e.side * 0.6; my = ddx / d * e.side * 0.6; }
      const bx = e.x, by = e.y; kit.move(map, e, mx * v * dt, my * v * dt);
      if (Math.hypot(e.x - bx, e.y - by) < 0.2 * v * dt && d <= 270 && d >= 170) e.side = -(e.side || 1);
      if (mx || my) { e.moving = true; e.anim += dt; }
    }
    if (e.cool <= 0 && d < 560) { e.mode = 'cast'; e.t = 0; e.ring = rage && (e.casts || 0) % 2 === 1; }
    if (d < e.r + hero.r + 4) hurtHero(1, e.x, e.y);
  } else if (e.mode === 'cast') {
    e.face = want;
    if (e.t >= e.wind) {
      if (e.ring) shots.push({ kind: 'ring', x: e.x, y: e.y, r: 34, t: 0, dmg: b.dmg, draw: drawShot });
      else { const n = rage ? 5 : 3; for (let i = 0; i < n; i++) shoot(e.x + Math.cos(want) * 30, e.y + Math.sin(want) * 20, want + (i - (n - 1) / 2) * 0.26, rage ? 300 : 250, 'orb', 1); }
      e.casts = (e.casts || 0) + 1; e.mode = 'release'; e.t = 0;
    }
  } else if (e.mode === 'release') {
    if (e.t >= 0.35) { e.mode = 'chase'; e.t = 0; e.cool = rage ? 1.1 : 1.6; }
  }
  e.dir = dirOf(e.face);
}
function updateAncient(e, dt) {    // v0.18: the Ancient One sweeps its scythe up close and throws rings of fire. Only the Legendary Sword can hurt it.
  const b = e.boss, rage = e.hp <= e.max / 2;
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.moving = false;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  if (rage && !e.raged) { e.raged = true; say('The Ancient One burns brighter. Its fire comes thicker now!', 3); }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1, want = Math.atan2(ddy, ddx);
  e.wind = e.mode === 'burst' ? (rage ? 0.6 : 0.85) : (rage ? 0.45 : 0.62);
  if (e.mode === 'intro') {
    e.face = want;
    if (!e.spoke) { e.spoke = true; say(state.equipped === b.only ? 'The Ancient One rises from the cursed stones. The Legendary Sword hums in your hand.' : 'The Ancient One rises from the cursed stones. No common blade can touch it. Only the Legendary Sword could.', 5); }
    if (e.t > 1.2) { e.mode = 'chase'; e.t = 0; e.cool = 1.0; }
  } else if (e.mode === 'chase') {
    e.face = want; e.running = rage;
    if (d > 90 && !e.knock && !fade) { const v = rage ? b.rage : b.walk; kit.move(map, e, ddx / d * v * dt, ddy / d * v * dt); e.moving = true; e.anim += dt; }
    if (e.cool <= 0) {
      e.atk = (e.atk || 0) + 1;
      if (e.atk % 3 === 0 || d > 260) { e.mode = 'burst'; e.t = 0; } else if (d < 150) { e.mode = 'windup'; e.t = 0; }
    }
    if (d < e.r + hero.r + 4) hurtHero(1, e.x, e.y);
  } else if (e.mode === 'burst') {
    if (e.t >= e.wind) {
      const n = rage ? 12 : 8, o = Math.random();
      for (let i = 0; i < n; i++) shoot(e.x, e.y, (i + o) / n * Math.PI * 2, rage ? 240 : 200, 'fire', 2);
      if (rage) for (let i = -1; i <= 1; i++) shoot(e.x, e.y, want + i * 0.2, 320, 'fire', 2);
      e.mode = 'release'; e.t = 0;
    }
  } else if (e.mode === 'windup') {
    const k = angleTo(e.face, want); e.face += Math.max(-3 * dt, Math.min(3 * dt, k));
    if (e.t >= e.wind) { e.mode = 'sweep'; e.t = 0; e.struck = false; }
  } else if (e.mode === 'sweep') {
    if (!e.knock) kit.move(map, e, Math.cos(e.face) * 120 * dt, Math.sin(e.face) * 120 * dt);
    if (!e.struck && e.t > 0.08 && Math.hypot(ddx, ddy * 1.2) < 150 && Math.abs(angleTo(e.face, want)) < 1.8) { e.struck = true; hurtHero(b.dmg, e.x, e.y); }
    if (e.t >= 0.3) { e.mode = 'recover'; e.t = 0; }
  } else if (e.mode === 'release') { if (e.t >= 0.4) { e.mode = 'chase'; e.t = 0; e.cool = rage ? 0.8 : 1.2; } }
  else if (e.mode === 'recover') { if (e.t >= (rage ? 0.7 : 0.95)) { e.mode = 'chase'; e.t = 0; e.cool = 0.4 + Math.random() * 0.4; } }
  e.dir = dirOf(e.face);
}
function updateBoss(e, dt) {
  if (e.mode === 'dormant') {
    e.hurt = Math.max(0, e.hurt - dt); e.knock = null;
    if (!state.flags.has('king_awake')) { e.face = Math.PI / 2; e.dir = 'down'; return; }
    e.mode = 'intro'; e.t = 0;
  }
  if (e.boss.style === 'warden') return updateWarden(e, dt);
  if (e.boss.style === 'ancient') return updateAncient(e, dt);
  if (e.boss.style === 'charge') return updateBrute(e, dt);
  if (e.boss.style === 'king' && e.hp <= e.max / 2) {
    if (!e.phase2) { e.phase2 = e.raged = true; e.mode = 'chase'; e.t = 0; e.cool = 0.9; say('The Orc King roars and lowers his head. He charges now!', 3.5); }
    return updateBrute(e, dt);
  }
  const b = e.boss, rage = e.hp <= e.max / 2;
  e.hurt = Math.max(0, e.hurt - dt); e.cool = Math.max(0, e.cool - dt); e.t += dt; e.moving = false;
  if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; }
  if (rage && !e.raged) { e.raged = true; say(`The ${b.name} roars. His swings come faster now!`, 3); }
  const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1, want = Math.atan2(ddy, ddx);
  e.wind = rage ? 0.45 : 0.62;
  if (e.mode === 'intro') { e.face = want; if (e.t > 1.0) { e.mode = 'chase'; e.t = 0; } }
  else if (e.mode === 'chase') {
    e.face = want; e.running = rage;
    if (d > 80 && !e.knock && !fade) { const v = rage ? b.rage : b.walk; kit.move(map, e, ddx / d * v * dt, ddy / d * v * dt); e.moving = true; e.anim += dt; }
    if (d < 130 && e.cool <= 0) { e.mode = 'windup'; e.t = 0; }
    if (d < e.r + hero.r + 4) hurtHero(1, e.x, e.y);
  } else if (e.mode === 'windup') {
    const k = angleTo(e.face, want); e.face += Math.max(-3 * dt, Math.min(3 * dt, k));
    if (e.t >= e.wind) { e.mode = 'sweep'; e.t = 0; e.struck = false; }
  } else if (e.mode === 'sweep') {
    if (!e.knock) kit.move(map, e, Math.cos(e.face) * 110 * dt, Math.sin(e.face) * 110 * dt);
    const p = e.t / 0.3;
    if (!e.struck && p > 0.15 && Math.hypot(ddx, ddy * 1.2) < 118 && Math.abs(angleTo(e.face, want)) < 1.75) { e.struck = true; hurtHero(b.dmg, e.x, e.y); }
    if (e.t >= 0.3) {
      if (rage && !e.second) { e.second = true; e.mode = 'windup'; e.t = e.wind - 0.22; }
      else { e.second = false; e.mode = 'recover'; e.t = 0; }
    }
  } else if (e.mode === 'recover') {
    if (e.t >= (rage ? 0.75 : 1.0)) { e.mode = 'chase'; e.t = 0; e.cool = 0.5 + Math.random() * 0.5; }
  }
  e.dir = dirOf(e.face);
}
function bossRewards(b, x, y) {
  if (b.sword && !state.owned[b.sword]) dropSword(x - 40, y, b.sword);
  if (!state.flags.has('got:' + b.hc)) pickups.push({ kind: 'hc', b, keep: true, x: x + 40, y: y + 8, t: 0,
    draw(c) { const im = IM.hc; if (im?.complete && im.naturalWidth) c.drawImage(im, Math.round(this.x - 24), Math.round(this.y - 48 - Math.abs(Math.sin(this.t * 3)) * 3)); } });
}
function bossDefeated(e) {
  const b = e.boss; e.dead = true; sfx('fanfare'); corpses.push(b.cr ? creatureCorpse(e) : orcCorpse(e)); shots = [];
  gainXp(XP.boss, e.x, e.y); dropCoins(e.x, e.y + 30, b.coins); bossRewards(b, e.x, e.y);
  say(b.sword ? `You defeated the ${b.name}! He dropped his sword.` : `You defeated ${b.cr === 'ancient' ? '' : 'the '}${b.name}!`, 4);
  if (b.final) { const first = !state.flags.has('ending'); state.flags.add('ending'); saveGame(); if (first) setTimeout(state.flags.has('ancient') ? showTrueEnding : showEnding, 3500); }
  if (b.trueEnd) {
    const first = !state.flags.has('ancient'); state.flags.add('ancient'); saveGame();
    if (first && state.flags.has('ending')) setTimeout(showTrueEnding, 3500);
    else if (first) setTimeout(() => say('The Ancient One crumbles to ash. Its old power still feeds the barrier around the Orc King, in the castle keep.', 6), 4200);
  }
}
// ---- v0.18: sound. Everything is made in code with the Web Audio API (no sound files): five music themes written for this game
// (title, overworld, indoors, dungeon, boss) and the sound effects. Music and effects volumes live in the browser (la-audio).
const AUD = (() => {
  const prefs = { music: 0.55, sfx: 0.8 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem('la-audio') || '{}')); } catch (e) {}
  let ac = null, master = null, musicBus = null, sfxBus = null, duck = null, noiseBuf = null, track = null, want = null, step = 0, nextT = 0, timer = 0, ducked = 0;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  const N = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const hz = n => { const m = /^([A-G][#b]?)(\d)$/.exec(n); return m ? 440 * Math.pow(2, (N[m[1]] + (+m[2] + 1) * 12 - 69) / 12) : 0; };
  function init() {
    if (ac || !AC) return !!ac;
    try { ac = new AC(); } catch (e) { return false; }
    master = ac.createGain(); master.connect(ac.destination);
    duck = ac.createGain(); duck.connect(master);
    musicBus = ac.createGain(); musicBus.connect(duck); sfxBus = ac.createGain(); sfxBus.connect(master);
    musicBus.gain.value = prefs.music * 0.32; sfxBus.gain.value = prefs.sfx * 0.5;
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(pump, 25);
    return true;
  }
  // v0.18.1: iPhone. Safari only lets sound start from a tap's end (touchend, pointerup, click), not from touchstart or a
  // touch pointerdown, so we try on all of them until the sound is running. And the side silent switch mutes Web Audio unless the
  // page asks for "playback" (navigator.audioSession, iOS 17) or plays an <audio> element first (older iOS: a looping silent clip).
  let silentEl = null;
  function silentClip() {
    const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
    b.fill(128, 44); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    return 'data:audio/wav;base64,' + btoa(s);
  }
  function playbackSession() {
    let modern = false;
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; modern = true; } } catch (e) {}
    if (modern || silentEl || typeof Audio === 'undefined') return;
    try {
      silentEl = new Audio(silentClip()); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('x-webkit-airplay', 'deny');
      const p = silentEl.play(); if (p && p.catch) p.catch(() => { silentEl = null; });
    } catch (e) { silentEl = null; }
  }
  function unlock() {
    if (!init()) return;
    playbackSession();
    if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
    if (ac.state === 'running' && !unlocked) {             // a one-sample silent buffer, played inside the tap, finishes the unlock on old Safari
      unlocked = true; try { const s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0); } catch (e) {}
    }
    const LM = melee();
    if (LM) {
      try { const c = LM.audioContext; if (c && c.state !== 'running') { const p = c.resume(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
      if (want === 'title' && !LM.isPlaying && ac.currentTime >= meleeWait) try { LM.start(prefs.music); } catch (e) {}
    }
  }
  // v0.18.4 (Jason 2026-12-14): the title screen and menus play the title theme from his other game, Link's Melee, exactly as it is
  // (links-melee-title-music.js, unchanged, with its own audio). Our own title theme stays as the fallback if that file is missing.
  // It never plays together with our music: the other theme waits until the Melee theme has faded out.
  const melee = () => (typeof window !== 'undefined' && window.LinksMeleeTitleMusic) || null;
  let meleeWait = 0;
  let unlocked = false;
  ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click', 'keydown', 'keyup'].forEach(t => addEventListener(t, unlock, { passive: true, capture: true }));
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    const mc = melee() && melee().isPlaying ? melee().audioContext : null;   // the Link's Melee theme pauses with the page too
    if (mc) { const p = document.hidden ? mc.suspend() : mc.resume(); if (p && p.catch) p.catch(() => {}); }
    if (document.hidden) { if (silentEl) silentEl.pause(); }
    else { if (silentEl) { const p = silentEl.play(); if (p && p.catch) p.catch(() => {}); } if (ac.state !== 'running') { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); } }
  });
  // one note: an oscillator through a gain envelope
  function tone(bus, type, f, t, dur, vol, opt = {}) {
    if (!f) return;
    const o = ac.createOscillator(), g = ac.createGain();
    if (type === 'pulse25' || type === 'pulse12') { o.setPeriodicWave(pulse(type === 'pulse25' ? 0.25 : 0.125)); } else o.type = type;
    o.frequency.setValueAtTime(f, t); if (opt.to) o.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t + (opt.slide || dur));
    if (opt.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.012; l.connect(lg); lg.connect(o.frequency); l.start(t + 0.12); l.stop(t + dur + 0.05); }
    const a = opt.a ?? 0.008, r = opt.r ?? Math.min(0.12, dur * 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol * (opt.sus ?? 0.8), Math.max(t + a, t + dur - r)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
  }
  const waves = {};
  function pulse(duty) {
    if (waves[duty]) return waves[duty];
    const n = 32, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return (waves[duty] = ac.createPeriodicWave(re, im));
  }
  function noise(bus, t, dur, vol, fq = 3000, type = 'bandpass', to) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(fq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur); f.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  // ---- music. A theme is bars of chords plus a lead line; each token is one step (an eighth note): a note, '-' to hold, '.' for rest.
  const chordTones = { G: ['G', 'B', 'D'], C: ['C', 'E', 'G'], D: ['D', 'F#', 'A'], Em: ['E', 'G', 'B'], Am: ['A', 'C', 'E'], F: ['F', 'A', 'C'], E: ['E', 'G#', 'B'],
    Dm: ['D', 'F', 'A'], A: ['A', 'C#', 'E'], Bm: ['B', 'D', 'F#'], Bb: ['Bb', 'D', 'F'], B: ['B', 'D#', 'F#'] };
  const T = {
    title: { bpm: 80, chords: 'D A Bm G D A G A', drums: 'soft', bass: 'long', arp: 'up',
      lead: 'D5 - - - A4 - D5 - | E5 - - - C#5 - A4 - | F#5 - - - E5 D5 C#5 B4 | D5 - - - B4 - - - | A5 - - - F#5 - D5 - | E5 - - - A4 - C#5 E5 | D5 - B4 - G4 - B4 D5 | C#5 - - - A4 - - -' },
    overworld: { bpm: 128, chords: 'G G C D Em C D D', drums: 'march', bass: 'walk', arp: 'chord',
      lead: 'G4 - B4 D5 G5 - F#5 E5 | D5 - - B4 G4 - A4 B4 | C5 - E5 G5 E5 - C5 E5 | D5 - - - A4 - D5 F#5 | E5 - G5 B5 A5 G5 F#5 E5 | E5 - D5 C5 D5 - E5 C5 | D5 - A4 B4 C5 B4 A4 F#4 | A4 - - - F#4 - A4 - ' },
    indoors: { bpm: 92, chords: 'F Dm Bb C F Dm Bb C', drums: null, bass: 'long', arp: 'up',
      lead: 'A4 - C5 - F5 - E5 - | D5 - - - A4 - - - | Bb4 - D5 - F5 - D5 - | C5 - - - G4 - - - | A4 - C5 - F5 - G5 - | A5 - G5 - F5 - D5 - | Bb4 - A4 - G4 - Bb4 - | C5 - - - - - - -' },
    dungeon: { bpm: 96, chords: 'Am Am F E Am Dm E E', drums: 'sparse', bass: 'drone', arp: 'down',
      lead: 'A4 - - - C5 - B4 - | A4 - - - E4 - - - | F4 - A4 - C5 - B4 A4 | G#4 - - - - - - - | A4 - - - C5 - E5 - | D5 - - - F5 - E5 D5 | B4 - - - G#4 - B4 - | E5 - - - - - - -' },
    boss: { bpm: 156, chords: 'Em Em C D Em Em C B', drums: 'drive', bass: 'drive', arp: 'chord',
      lead: 'E5 . E5 . G5 - F#5 E5 | B4 - - - . . B4 C5 | C5 . C5 . E5 - D5 C5 | D5 - - - F#5 - A5 - | G5 - F#5 E5 D5 - E5 F#5 | G5 - B5 - A5 G5 F#5 G5 | E5 - C5 - G5 - E5 - | D#5 - - - F#5 - B4 - ' },
  };
  for (const k in T) { const t = T[k]; t.steps = t.lead.replace(/\|/g, ' ').trim().split(/\s+/); t.ch = t.chords.split(' '); t.dt = 60 / t.bpm / 2; }
  function playStep(t, i, at) {
    const bar = Math.floor(i / 8) % t.ch.length, s = i % 8, ct = chordTones[t.ch[bar]], tok = t.steps[i % t.steps.length];
    if (tok !== '-' && tok !== '.') { let len = 1; while (t.steps[(i + len) % t.steps.length] === '-' && len < 8) len++; tone(musicBus, 'pulse25', hz(tok), at, len * t.dt * 0.95, 0.16, { vib: len > 2, r: 0.06 }); }
    const r2 = ct[0] + 2, r3 = ct[0] + 3, f2 = ct[2] + (N[ct[2]] < N[ct[0]] ? 3 : 2);
    const B = { long: s === 0 ? [r2, 8] : s === 4 ? [f2, 4] : null, walk: [[r2, 1], null, [r3, 1], null, [f2, 1], null, [r3, 1], [ct[1] + 2, 1]][s],
      drone: s % 3 === 0 && s < 7 ? [r2, 2] : null, drive: [r2, 1] }[t.bass];
    if (B) tone(musicBus, 'triangle', hz(t.bass === 'drive' && (s === 2 || s === 6) ? r3 : B[0]), at, B[1] * t.dt * 0.9, 0.34, { r: 0.03 });
    const arpNote = t.arp === 'up' ? ct[s % 3] + 4 : t.arp === 'down' ? ct[2 - s % 3] + 3 : (s % 2 ? ct[1 + (s >> 1) % 2] + 4 : null);
    if (arpNote) tone(musicBus, 'pulse12', hz(arpNote), at, t.dt * 0.7, t.arp === 'chord' ? 0.05 : 0.045, { r: 0.04 });
    const dr = t.drums;
    if (dr === 'march') { if (s === 0 || s === 4) kick(at); if (s === 2 || s === 6) snare(at, 0.16); hat(at, 0.035); }
    else if (dr === 'drive') { if (s === 0 || s === 3 || s === 4) kick(at); if (s === 2 || s === 6) snare(at, 0.2); hat(at, s % 2 ? 0.03 : 0.05); }
    else if (dr === 'sparse') { if (s === 0) kick(at, 0.35); if (s === 6) hat(at, 0.03); }
    else if (dr === 'soft') { if (s === 0 && bar % 2 === 0) kick(at, 0.3); }
  }
  function kick(at, v = 0.5) { tone(musicBus, 'sine', 130, at, 0.14, v, { to: 45, slide: 0.12, a: 0.003 }); }
  function snare(at, v) { noise(musicBus, at, 0.12, v, 1800); }
  function hat(at, v) { noise(musicBus, at, 0.04, v, 8000, 'highpass'); }
  function pump() {
    if (!ac || ac.state !== 'running') return;
    const LM = melee();
    if (LM && want !== 'title' && LM.isPlaying) { try { LM.stop(0.8); } catch (e) {} meleeWait = ac.currentTime + 0.85; }
    if (want !== (track && track.name)) {   // a theme change: the next one starts on the next beat
      track = want && T[want] ? Object.assign({ name: want }, T[want]) : null; step = 0; nextT = Math.max(ac.currentTime + 0.12, meleeWait);
      if (LM && want === 'title') { track = Object.assign({ name: 'title', melee: true }, T.title); meleeWait = ac.currentTime + 0.2; }   // let our last notes ring out first
    }
    if (track && track.melee) {
      if (!LM.isPlaying && ac.currentTime >= meleeWait) { meleeWait = 0; try { LM.start(prefs.music); } catch (e) {} }
      return;
    }
    if (!track) return;
    while (nextT < ac.currentTime + 0.15) { if (ac.currentTime >= ducked) playStep(track, step, nextT); step = (step + 1) % (track.ch.length * 8); nextT += track.dt; }
  }
  // ---- sound effects
  const FX = {
    swing() { const t = ac.currentTime; noise(sfxBus, t, 0.13, 0.35, 5000, 'bandpass', 900); },
    hit() { const t = ac.currentTime; tone(sfxBus, 'square', 260, t, 0.09, 0.22, { to: 90 }); noise(sfxBus, t, 0.07, 0.3, 1500); },
    kill() { const t = ac.currentTime; noise(sfxBus, t, 0.3, 0.35, 1200, 'lowpass', 200); tone(sfxBus, 'square', 330, t, 0.22, 0.14, { to: 70 }); },
    hurt() { const t = ac.currentTime; tone(sfxBus, 'square', 440, t, 0.28, 0.2, { to: 140 }); tone(sfxBus, 'square', 330, t + 0.03, 0.25, 0.12, { to: 110 }); },
    block() { const t = ac.currentTime; tone(sfxBus, 'square', 1250, t, 0.12, 0.12, { r: 0.1, sus: 0.3 }); tone(sfxBus, 'square', 1870, t, 0.16, 0.08, { r: 0.14, sus: 0.3 }); },
    ward() { const t = ac.currentTime; tone(sfxBus, 'sine', 180, t, 0.3, 0.3, { to: 120 }); tone(sfxBus, 'square', 900, t, 0.08, 0.08); },
    coin() { const t = ac.currentTime; tone(sfxBus, 'pulse25', 988, t, 0.06, 0.18); tone(sfxBus, 'pulse25', 1319, t + 0.06, 0.2, 0.18); },
    heart() { const t = ac.currentTime; ['C6', 'E6', 'G6'].forEach((n, i) => tone(sfxBus, 'triangle', hz(n), t + i * 0.06, 0.12, 0.25)); },
    chest() { const t = ac.currentTime; noise(sfxBus, t, 0.18, 0.2, 600, 'lowpass'); ['G4', 'B4', 'D5', 'G5'].forEach((n, i) => tone(sfxBus, 'pulse25', hz(n), t + 0.12 + i * 0.07, 0.1, 0.13)); },
    item() { const t = ac.currentTime; duckMusic(1.25); [['G5', 0, 0.14], ['A5', 0.15, 0.14], ['B5', 0.3, 0.14], ['D6', 0.45, 0.7]].forEach(([n, d, l]) => { tone(sfxBus, 'pulse25', hz(n), t + d, l, 0.16, { vib: l > 0.3 }); tone(sfxBus, 'triangle', hz(n) / 2, t + d, l, 0.22); }); },
    fanfare() { const t = ac.currentTime; duckMusic(2.4); [['C5', 0, .15], ['C5', .16, .15], ['C5', .32, .15], ['C5', .48, .45], ['Ab4', .95, .4], ['Bb4', 1.37, .4], ['C5', 1.79, .15], ['Bb4', 1.95, .1], ['C5', 2.06, .9]]
      .forEach(([n, d, l]) => { tone(sfxBus, 'pulse25', hz(n) * 2, t + d, l, 0.14, { vib: l > 0.3 }); tone(sfxBus, 'triangle', hz(n) / 2, t + d, l, 0.2); }); },
    solved() { const t = ac.currentTime; ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => tone(sfxBus, 'sine', hz(n), t + i * 0.09, 0.5, 0.2, { r: 0.4, sus: 0.5 })); },
    crystal() { const t = ac.currentTime; tone(sfxBus, 'sine', 1568, t, 0.9, 0.22, { r: 0.8, sus: 0.6 }); tone(sfxBus, 'sine', 2349, t, 0.6, 0.08, { r: 0.5 }); },
    wrong() { const t = ac.currentTime; tone(sfxBus, 'square', 196, t, 0.18, 0.15); tone(sfxBus, 'square', 185, t + 0.2, 0.3, 0.15); },
    door() { const t = ac.currentTime; noise(sfxBus, t, 0.35, 0.18, 400, 'lowpass', 120); tone(sfxBus, 'triangle', 110, t, 0.3, 0.25, { to: 70 }); },
    warp() { const t = ac.currentTime; tone(sfxBus, 'triangle', 660, t, 0.32, 0.18, { to: 180 }); },
    lift() { const t = ac.currentTime; tone(sfxBus, 'triangle', 220, t, 0.12, 0.2, { to: 330 }); },
    throw() { const t = ac.currentTime; noise(sfxBus, t, 0.2, 0.25, 900, 'bandpass', 3000); },
    shatter() { const t = ac.currentTime; noise(sfxBus, t, 0.25, 0.35, 3000, 'highpass'); noise(sfxBus, t + 0.02, 0.18, 0.2, 700); },
    grapple() { const t = ac.currentTime; tone(sfxBus, 'square', 300, t, 0.35, 0.1, { to: 1400 }); },
    step() { const t = ac.currentTime; noise(sfxBus, t, 0.05, 0.08, 350, 'lowpass'); },
    run() { const t = ac.currentTime; noise(sfxBus, t, 0.05, 0.12, 550, 'lowpass'); },
    splash() { const t = ac.currentTime; noise(sfxBus, t, 0.35, 0.3, 1500, 'bandpass', 400); },
    boss() { const t = ac.currentTime; tone(sfxBus, 'sawtooth', 70, t, 0.9, 0.22, { to: 55 }); noise(sfxBus, t, 0.8, 0.2, 300, 'lowpass'); },
    shot() { const t = ac.currentTime; tone(sfxBus, 'sine', 500, t, 0.25, 0.15, { to: 260 }); },
    menu() { const t = ac.currentTime; tone(sfxBus, 'pulse25', 1046, t, 0.05, 0.12); },
    forge() { const t = ac.currentTime; [0, 0.28, 0.56].forEach(d => { tone(sfxBus, 'square', 1500, t + d, 0.15, 0.12, { r: 0.13, sus: 0.3 }); noise(sfxBus, t + d, 0.1, 0.2, 2500); }); },
    seal() { const t = ac.currentTime; ['E5', 'B5', 'E6'].forEach((n, i) => tone(sfxBus, 'sine', hz(n), t + i * 0.12, 0.8, 0.2, { r: 0.6 })); },
  };
  function duckMusic(s) { if (!ac) return; ducked = ac.currentTime + s; duck.gain.cancelScheduledValues(ac.currentTime); duck.gain.setValueAtTime(0.25, ac.currentTime); duck.gain.setValueAtTime(1, ducked); }
  const last = {};
  return {
    prefs, tracks: Object.keys(T), fx: Object.keys(FX),
    play(name) { if (!ac || ac.state !== 'running' || !FX[name]) return; const t = performance.now(); if (last[name] && t - last[name] < 40) return; last[name] = t; try { FX[name](); } catch (e) {} },
    music(name) { want = name || null; },
    get playing() { return want; },
    get melee() { const LM = melee(); return !!(LM && LM.isPlaying); },
    get state() { return ac ? ac.state : (AC ? 'waiting' : 'none'); },
    setVol(kind, v) { prefs[kind] = v; try { localStorage.setItem('la-audio', JSON.stringify(prefs)); } catch (e) {} if (ac) { musicBus.gain.value = prefs.music * 0.32; sfxBus.gain.value = prefs.sfx * 0.5; } if (kind === 'music' && melee()) try { melee().setVolume(v); } catch (e) {} },
  };
})();
const sfx = n => AUD.play(n);
// which theme fits where the hero is
function pickMusic() {
  if (screenOpen) return AUD.music(screenOpen.dataset.music || 'title');
  if (enemies.some(e => e.boss && !e.dead && e.mode !== 'dormant')) return AUD.music('boss');
  if (DUNGEONS[state.world]) return AUD.music('dungeon');
  if (state.world === 'inside') return AUD.music('indoors');
  return AUD.music(state.world === 'overworld' && /^[AB][67]$/.test(cell) ? 'dungeon' : 'overworld');   // the Cursed Land is grim
}

// ---- v0.15: the title screen and the ending. Both are a panel over the game; the game waits underneath (the village hens still walk).
const SCREEN_CSS = `#screen[hidden]{display:none!important}
#screen{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,#0b0d1299 0%,#05060ae6 75%);color:#f3ecd6;font:15px/1.4 system-ui,sans-serif;text-align:center;padding:calc(env(safe-area-inset-top) + 16px) 16px 16px;box-sizing:border-box}
#screen .box{max-width:520px;width:100%}
#screen h1{font:bold clamp(30px,7vw,54px)/1.05 Georgia,serif;color:#ffe08a;margin:0 0 4px;text-shadow:0 3px 0 #5a3a10,0 0 18px #ffbe4a66;letter-spacing:.5px}
#screen .sub{color:#d6e9c4;margin:0 0 18px;font-size:13px}
#screen p{margin:6px 0}
#screen .stats{display:grid;grid-template-columns:1fr 1fr;gap:4px 14px;margin:14px auto;max-width:360px;text-align:left;background:#0008;border:1px solid #f2e9c855;border-radius:6px;padding:10px 14px}
#screen .stats b{color:#ffe08a}
#screen .btns{display:flex;flex-direction:column;gap:10px;align-items:center;margin-top:16px}
#screen button{min-width:220px;padding:11px 18px;font:bold 16px system-ui,sans-serif;color:#1a1206;background:#f1d27a;border:2px solid #fff3c4;border-radius:8px;box-shadow:0 3px 0 #8a6420}
#screen button.quiet{background:#2a3040;color:#f3ecd6;border-color:#6c7898;box-shadow:0 3px 0 #11141c}
@media (orientation:landscape) and (max-height:500px){#screen h1{font-size:34px}#screen .sub{margin-bottom:8px}#screen .btns{flex-direction:row;justify-content:center}#screen button{min-width:160px}#screen .stats{margin:8px auto}}`;
(function () { const st = document.createElement('style'); st.textContent = SCREEN_CSS; document.head.appendChild(st); })();
function openScreen(html, onClick, cls = '') {
  let el = document.getElementById('screen'); if (!el) { el = document.createElement('div'); el.id = 'screen'; document.body.appendChild(el); }
  el.className = cls; el.innerHTML = cls === 'title' ? html : `<div class="box">${html}</div>`; el.hidden = false; screenOpen = el; keys.clear(); actionQueued = false;
  el.onclick = e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); sfx('menu'); onClick(b.dataset.act, b); } };
}
function closeScreen() { const el = document.getElementById('screen'); if (el) el.remove(); screenOpen = null; actionQueued = false; }   // removed, not hidden: its display:flex would beat [hidden] and leave a dark layer that takes every tap
function showEnding() {
  if (screenOpen) return;
  const got = SWORDS.filter(s => state.owned[s.id] > 0).length;
  const html = `<h1>The castle is free</h1><p class="sub">The Orc King is beaten</p>
    <p>The three seals hold the Orc King's power, and the people of Castle Town can go home. But something old still stirs in the Cursed Land to the southwest.</p>
    <div class="stats"><span>Rank</span><b>${RANKS[rankOf()][0]}</b><span>Lifetime XP</span><b>${state.lxp}</b><span>Hearts</span><b>${state.maxHp / 2}</b>
    <span>Swords found</span><b>${got} of ${SWORDS.length}</b><span>Coins</span><b>${state.coins}</b><span>Screens explored</span><b>${[...state.visited].filter(v => v.startsWith('overworld:')).length} of 64</b></div>
    <p>Your game is saved. The world is still open: there are swords left to find, forge and win.</p>
    <div class="btns"><button type="button" data-act="keep">Keep exploring</button><button type="button" class="quiet" data-act="title">Title screen</button></div>`;
  openScreen(html, act => { if (act === 'keep') closeScreen(); else showTitle(true); });
}
function showTrueEnding() {
  if (screenOpen) return;
  const got = SWORDS.filter(s => state.owned[s.id] > 0).length;
  const html = `<h1>The long night ends</h1><p class="sub">The Orc King and the Ancient One are beaten</p>
    <p>The power the Orc King stole came from the Ancient One, bound under the Cursed Land long ago. With both gone, the seals go quiet, the cursed stones crack, and grass grows there again.</p>
    <p>The Legendary Sword rests on your cottage wall, and the village will tell this story for a very long time.</p>
    <div class="stats"><span>Rank</span><b>${RANKS[rankOf()][0]}</b><span>Lifetime XP</span><b>${state.lxp}</b><span>Hearts</span><b>${state.maxHp / 2}</b>
    <span>Swords found</span><b>${got} of ${SWORDS.length}</b><span>Coins</span><b>${state.coins}</b><span>Screens explored</span><b>${[...state.visited].filter(v => v.startsWith('overworld:')).length} of 64</b></div>
    <p>This is the true ending. Your game is saved, and the world stays open.</p>
    <div class="btns"><button type="button" data-act="keep">Keep exploring</button><button type="button" class="quiet" data-act="title">Title screen</button></div>`;
  openScreen(html, act => { if (act === 'keep') closeScreen(); else showTitle(true); });
}
// ---- v0.18: the title screen. A stone arch with torches and red banners opens onto the land at dawn, the hero at the threshold.
// Start or Continue, New game, and Options (story, sound and sound test, the Armory, controls, erasing the save, credits).
const TITLE_CSS = `#screen.title{padding:0;background:#0a0d16;display:block;text-align:center;overflow:hidden;font-family:Georgia,'Times New Roman',serif}
#screen.title .bg{position:absolute;inset:-60px;background:url(${LOOP}sprites/title_bg.jpg) center/cover;filter:blur(18px) brightness(.34) saturate(.5)}
#screen.title .fr{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,calc(100vh*880/1787));width:min(100vw,calc(100dvh*880/1787));aspect-ratio:880/1787;container-type:inline-size;background:url(${LOOP}sprites/title_bg.jpg) center top/100% auto;box-shadow:0 0 48px #000d;z-index:1}
#screen.title .glow{position:absolute;width:34cqw;height:34cqw;top:101cqw;border-radius:50%;background:radial-gradient(circle,#ffc0604a 0,#ff8a2a22 40%,#0000 70%);pointer-events:none;mix-blend-mode:screen;animation:tglow 1.3s ease-in-out infinite alternate}
#screen.title .glow.l{left:-5.6cqw}#screen.title .glow.r{right:-5.6cqw;animation-delay:-.55s}
@keyframes tglow{0%{opacity:.55;transform:scale(.94)}45%{opacity:.9}70%{opacity:.7;transform:scale(1.03)}100%{opacity:1;transform:scale(1)}}
#screen.title .menu{position:absolute;inset:0;z-index:5}
#screen.title .menu button{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;font-family:Georgia,'Times New Roman',serif;font-weight:bold;color:#f4e6bf;-webkit-tap-highlight-color:transparent}
#screen.title .menu button.main{left:6.6cqw;top:155.9cqw;width:86.8cqw;height:15.4cqw;font-size:6.3cqw;letter-spacing:.55cqw;background:linear-gradient(#2b2418d9,#16110ce6);border:.55cqw solid #e0b858;box-shadow:inset 0 0 0 .35cqw #5e4718,inset 0 0 2.6cqw #000c,0 0 0 .3cqw #2a1d08,0 1cqw 3cqw #000c;text-shadow:0 .35cqw 0 #1a1004,0 0 1.4cqw #000;color:#f6e6b8}
#screen.title .menu button.sub{left:30cqw;width:40cqw;top:175.6cqw;height:8cqw;font-size:4.6cqw;letter-spacing:.2cqw;text-shadow:0 .35cqw 0 #120c04,0 0 1.6cqw #000,0 0 3cqw #000a}
#screen.title .menu button.main:hover,#screen.title .menu button.main:focus-visible{border-color:#ffd772;color:#fff3cf}#screen.title .menu button.sub:hover,#screen.title .menu button.sub:focus-visible{color:#ffe08a}
#screen.title .menu button:active{transform:translateY(.3cqw)}
@media (orientation:landscape){#screen.title .fr{left:41%;width:auto;height:100vh;height:100dvh;aspect-ratio:880/1330}
 #screen.title .menu{inset:auto;left:100%;top:50%;transform:translate(min(5vw,40px),-50%);display:flex;flex-direction:column;align-items:center;gap:2.4vh;width:min(36vw,calc(59vw - 33vh))}
 #screen.title .menu button{position:static}#screen.title .menu button.main{width:100%;height:auto;padding:2.6vh 2vw;font-size:clamp(14px,4.4vh,30px);letter-spacing:.12em;border-width:2px;box-shadow:inset 0 0 0 1px #5e4718,inset 0 0 18px #000c,0 0 0 2px #2a1d08,0 6px 18px #000c}
 #screen.title .menu button.sub{width:auto;height:auto;padding:1vh 4vw;font-size:clamp(13px,3.6vh,24px)}}
#screen.title .ver{position:absolute;right:8px;bottom:calc(env(safe-area-inset-bottom) + 6px);z-index:3;font:11px system-ui,sans-serif;color:#9aa6c4aa}
#screen.title .opt{position:absolute;inset:0;z-index:6;background:#070a12e8;display:flex;justify-content:center;overflow:auto;-webkit-overflow-scrolling:touch}
#screen.title .optbox{max-width:540px;width:100%;padding:calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 24px);text-align:left;color:#f0e6cb;font:15px/1.5 Georgia,serif}
#screen.title .optbox h2{font:bold 24px Georgia,serif;color:#ffd86e;margin:0 0 10px;text-align:center;text-shadow:0 2px 0 #3a2508}
#screen.title .optbox h3{font:bold 16px Georgia,serif;color:#ffd86e;margin:14px 0 4px}
#screen.title .optbox p{margin:6px 0}
#screen.title .optbox ul{margin:4px 0;padding-left:20px}
#screen.title .olist{display:flex;flex-direction:column;gap:8px;align-items:stretch;max-width:320px;margin:0 auto}
#screen.title .optbox button{all:unset;cursor:pointer;box-sizing:border-box;text-align:center;padding:9px 14px;border:1px solid #8a6e36;border-radius:6px;background:#1c1610;color:#f2e8cc;font:bold 15px Georgia,serif}
#screen.title .optbox button.on{border-color:#ffd86e;color:#ffd86e}
#screen.title .optbox button.back{display:block;margin:18px auto 0;min-width:160px;border-color:#d8b25a}
#screen.title .optbox .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:6px}
#screen.title .optbox .grid button{font-size:13px;padding:7px 6px}
#screen.title .optbox label{display:flex;align-items:center;gap:10px;margin:8px 0}#screen.title .optbox input[type=range]{flex:1;accent-color:#d8b25a}
#screen.title .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
#screen.title .cards button{padding:4px;font:12px/1.2 Georgia,serif}#screen.title .cards img{display:block;width:100%;border-radius:4px;margin-bottom:3px}
#screen.title .bigcard{position:fixed;inset:0;z-index:8;background:#000d;display:flex;align-items:center;justify-content:center;padding:16px}#screen.title .bigcard img{max-width:100%;max-height:100%;border-radius:8px}`;
(function () { const st = document.createElement('style'); st.textContent = TITLE_CSS; document.head.appendChild(st); })();
let titleHasSave = false, titlePage = null, armoryBack = false;
function titleScale() {
  const el = document.getElementById('screen'); if (!el || !el.classList.contains('title')) return;
  const W = innerWidth, H = innerHeight, land = W > H && H <= 620;
  const k = land ? Math.min(H * 0.84 / 260, W * 0.4 / 200) : Math.min(H * 0.5 / 260, W * 0.66 / 200);
  el.style.setProperty('--k', Math.max(0.75, Math.floor(k * 4) / 4));
}
addEventListener('resize', titleScale);
const STORY = `<p>Long ago, the first king of this land bound an ancient power under the stones of the west. He did it with a blade forged from the iron of every region, and peace held for generations.</p>
<p>Now an Orc King has taken the castle. He draws on that old power through three seals taken from the Woods, the Mountain and the Tide, and his orcs roam the roads.</p>
<p>You are a young swordsman from the village at the heart of the land. The smith can forge swords from the billets you find, and the dojo master can train you. Win back the three seals, forge the Legendary Sword from a billet of every region, and free the castle.</p>
<p>Some say the power under the Cursed Land in the southwest is not as asleep as it seems.</p>`;
const CONTROLS = `<h3>Phone</h3><ul><li>D-pad (bottom left): move. Push it to its edge to run.</li><li>Sword button (bottom right): swing, and also talk, open, lift, throw and grapple when something is in front of you.</li><li>Shield button: hold to block.</li><li>Map and Armory buttons at the top.</li></ul>
<h3>Keyboard</h3><ul><li>Move: WASD or the arrow keys. Run: hold Shift.</li><li>Sword and actions: Space or J. Block: hold K.</li><li>Map: M or P. Armory: I. Close a panel: Escape.</li></ul>`;
const PACKS = ['Swordsman (the hero, recolored and redrawn)', 'Top-down trees', 'Top-down bushes', 'Forest objects', 'Rocks and stones', 'Rocky area objects', 'Path and road tileset', 'Bridges', 'Village tileset',
  "Main character's home", 'Tropical medieval city', 'Medieval fortress kit', 'Stone tower', 'Archer towers', 'Ruins', 'Ruined temple', 'Cursed land tileset', 'Undead tileset', 'Poison swamp',
  '2D RPG desert tileset', 'Farm plants', 'Cave objects', 'Dungeon asset pack', 'Dungeon objects', 'Orc characters', 'Boss creatures', 'Monster sprites', 'Slime mobs', 'Hunt animals',
  'Elf warrior', 'Magic slash effects', 'RPG user interface', 'Level map assets', 'Summer tileset'];
const CREDITS = `<p><b>Link's Adventure</b> ${GAME_VERSION}. Game design and direction by Jason. Built with Claude.</p>
<h3>Art</h3><p>Pixel art from <b>Craftpix.net</b> packs, used under the Craftpix licence (free to use in games; the original files are not shared on their own): ${PACKS.join(', ')}.</p>
<p>The title screen, the hero's cap and ears, the crystals, tablets, stairway, seals and other small pieces were drawn for this game. The Armory sword cards were made for this game.</p>
<h3>Music and sound</h3><p>All music and sound effects are written in code and played with the browser's Web Audio. The title theme, "Hero's Oath", comes from Link's Melee. No recordings are used.</p>`;
function titleMenu() {   // v0.18.3: Jason's title art; two real buttons where his picture had them
  return `<button type="button" class="main" data-act="${titleHasSave ? 'continue' : 'start'}">ENTER ADVENTURE</button><button type="button" class="sub" data-act="options">OPTIONS</button>`;
}
function optionsHtml(page) {
  const back = `<button type="button" class="back" data-act="${page === 'options' ? 'closeopt' : 'options'}">Back</button>`;
  if (page === 'options') return `<h2>Options</h2><div class="olist">${[['story', 'Story'], ['sound', 'Sound and sound test'], ['armory', 'Armory'], ['controls', 'Controls'], ['erase', 'Erase save'], ['credits', 'Credits and licences']]
    .map(([a, t]) => `<button type="button" data-act="${a}">${t}</button>`).join('')}</div>${back}`;
  if (page === 'story') return `<h2>The Story</h2>${STORY}${back}`;
  if (page === 'controls') return `<h2>Controls</h2>${CONTROLS}${back}`;
  if (page === 'credits') return `<h2>Credits and licences</h2>${CREDITS}${back}`;
  if (page === 'erase') return `<h2>Erase save</h2><p>This erases your swords, coins, billets, hearts and everything you have opened and found, and starts a new game. It cannot be undone.</p>
    <div class="olist">${titleHasSave ? '<button type="button" data-act="erase1">Erase my save</button>' : '<p>There is no saved game yet.</p>'}</div>${back}`;
  if (page === 'sound') {
    const names = { title: 'Title', overworld: 'Overworld', indoors: 'Indoors', dungeon: 'Dungeon', boss: 'Boss' }, cur = document.getElementById('screen')?.dataset.music;
    const st = AUD.state, line = st === 'running' ? 'Sound is on.' : st === 'none' ? 'This browser cannot play the game’s sound.' : 'Sound starts after your next tap. If you still hear nothing, check the volume buttons.';
    return `<h2>Sound</h2><p class="sndst">${line}</p><label>Music <input type="range" min="0" max="1" step="0.05" value="${AUD.prefs.music}" data-vol="music"></label><label>Effects <input type="range" min="0" max="1" step="0.05" value="${AUD.prefs.sfx}" data-vol="sfx"></label>
      <h3>Music</h3><div class="grid">${AUD.tracks.map(t => `<button type="button" data-act="track" data-id="${t}" class="${cur === t ? 'on' : ''}">${names[t] || t}</button>`).join('')}</div>
      <h3>Sound effects</h3><div class="grid">${AUD.fx.map(f => `<button type="button" data-act="fx" data-id="${f}">${f}</button>`).join('')}</div>${back}`;
  }
  if (page === 'cards') return `<h2>Armory</h2><p>Every sword in the game. Tap a card to see it large.</p><div class="cards">${SWORDS.map(s => `<button type="button" data-act="card" data-id="${s.id}"><img src="${LOOP}cards/${s.id}_thumb.jpg" alt="">${s.name}</button>`).join('')}</div>${back}`;
  return '';
}
// v0.18.2: back to the title screen from play (the small home button, or Escape). Progress is saved first; Continue picks up
// exactly where the hero stood.
function goTitle() { if (screenOpen || fade || grap) return; if (armoryOpen) toggleArmory(false); if (panelOpen) closePanel(); lastSave = null; saveGame(); showTitle(true); }
document.getElementById('homeBtn')?.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); goTitle(); });
function showTitle(hasSave, page) {
  titleHasSave = hasSave; titlePage = page || null;
  const html = `<div class="bg"></div><div class="fr" role="img" aria-label="Link's Adventure: a stone hall with banners and torches, its arch opening onto a castle at sunrise"><div class="glow l"></div><div class="glow r"></div><div class="menu">${titleMenu()}</div></div>
    <div class="ver">${GAME_VERSION}</div>${titlePage ? `<div class="opt"><div class="optbox">${optionsHtml(titlePage)}</div></div>` : ''}`;
  openScreen(html, (act, b) => {
    if (act === 'continue' || act === 'start') return closeScreen();
    if (act === 'new') {
      if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Tap again to erase your save'; return; }
      try { sessionStorage.setItem('la-skip-title', '1'); } catch (e) {} return resetSave();
    }
    if (act === 'erase1') { b.dataset.act = 'erase2'; b.textContent = 'Tap again: erase everything'; return; }
    if (act === 'erase2') { try { sessionStorage.removeItem('la-skip-title'); } catch (e) {} return resetSave(); }
    if (act === 'closeopt') return showTitle(titleHasSave);
    if (act === 'armory') return setOpt('cards');
    if (['options', 'story', 'sound', 'controls', 'erase', 'credits'].includes(act)) return setOpt(act);
    if (act === 'track') { const el = document.getElementById('screen'); el.dataset.music = b.classList.contains('on') ? 'title' : b.dataset.id; return setOpt('sound'); }
    if (act === 'fx') return sfx(b.dataset.id);
    if (act === 'card') { const id = b.dataset.id; cardPic(id).ready.then(() => { if (!screenOpen || document.querySelector('#screen .bigcard')) return; const d = document.createElement('div'); d.className = 'bigcard'; d.innerHTML = `<img src="${LOOP}cards/${b.dataset.id}.jpg" alt="${SW[b.dataset.id].name}">`; d.onclick = ev => { ev.stopPropagation(); d.remove(); }; document.getElementById('screen').appendChild(d); }); }
  }, 'title');
  const el = document.getElementById('screen'); el.dataset.music = el.dataset.music || 'title';
  el.oninput = e => { const v = e.target.dataset.vol; if (v) AUD.setVol(v, +e.target.value); };
  titleScale();
}
function setOpt(page) {
  titlePage = page; const el = document.getElementById('screen'); if (!el) return;
  let o = el.querySelector('.opt'); if (!o) { o = document.createElement('div'); o.className = 'opt'; o.innerHTML = '<div class="optbox"></div>'; el.appendChild(o); }
  o.querySelector('.optbox').innerHTML = optionsHtml(page); o.scrollTop = 0;
}
function drawBossBar(c) {
  const e = enemies.find(e => e.boss && !e.dead); if (!e) return;
  const w = Math.min(420, view.width * 0.6), x = (view.width - w) / 2, y = view.height - 64;
  c.save(); c.fillStyle = 'rgba(8,8,12,.75)'; c.fillRect(x - 4, y - 22, w + 8, 38);
  c.fillStyle = '#f3e3b0'; c.font = 'bold 15px Georgia, serif'; c.textAlign = 'center'; c.fillText(e.boss.name, view.width / 2, y - 6);
  c.fillStyle = '#3a1416'; c.fillRect(x, y, w, 10); c.fillStyle = e.hp <= e.max / 2 ? '#ff6a3c' : '#d8323c'; c.fillRect(x, y, w * Math.max(0, e.hp) / e.max, 10);
  c.restore();
}
// ---- v0.9: sword abilities. Wind sends a gust; storm can stun; cryo slows, and the third hit freezes; cleave hits harder on a crowd.
let gusts = [], swingHits = 0;
function swingAbility(s) {
  swingHits = 0;
  if (s.ab !== 'wind') return;
  const fx_ = Math.cos(hero.face), fy_ = Math.sin(hero.face);
  gusts.push({ x: hero.x + fx_ * 24, y: hero.y + fy_ * 18, vx: fx_ * 430, vy: fy_ * 380, t: 0, hit: new Set(), dmg: s.dmg * 0.5 });
}
function updateGusts(dt) {
  for (const g of gusts) {
    g.t += dt; g.x += g.vx * dt; g.y += g.vy * dt;
    if (g.t > 0.45 || kit.blocked(map, g.x, g.y, 4)) g.dead = true;
    for (const e of enemies) if (!e.dead && !g.hit.has(e) && Math.hypot(e.x - g.x, (e.y - g.y) * 1.2) < e.r + 30) {
      g.hit.add(e); hurtEnemy(e, g.dmg, g.x - g.vx * 0.1, g.y - g.vy * 0.1);
      const sp = Math.hypot(g.vx, g.vy) || 1; e.knock = { x: g.vx / sp * (e.boss ? 120 : 460), y: g.vy / sp * (e.boss ? 120 : 460), t: 0.2 };
    }
  }
  gusts = gusts.filter(g => !g.dead);
}
function onHitAbility(e, s) {
  if (e.dead) return;
  const k = e.boss ? 0.5 : 1;
  if (s.ab === 'storm' && Math.random() < 0.35) { e.stun = Math.max(e.stun || 0, 1.2 * k); e.zap = 0.3; }
  if (s.ab === 'cryo') { e.slow = 2; e.cryo = (e.cryo || 0) + 1; if (e.cryo >= 3) { e.cryo = 0; e.stun = Math.max(e.stun || 0, 1.5 * k); e.frozen = 1.5 * k; } }
}
function drawStatus(c, cam, dt) {
  c.save(); c.translate(-Math.round(cam.x), -Math.round(cam.y));
  for (const g of gusts) {
    const a = Math.atan2(g.vy, g.vx); c.globalAlpha = Math.max(0, 0.8 - g.t * 1.4); c.strokeStyle = '#e9fff4'; c.lineWidth = 4; c.lineCap = 'round';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(g.x - Math.cos(a) * i * 12, g.y - 26 - Math.sin(a) * i * 9, 16 - i * 3, a - 1.4, a + 1.4); c.stroke(); }
  }
  c.globalAlpha = 1;
  for (const e of enemies) {
    const top = e.y - (e.boss ? 150 : 96);
    if (e.frozen > 0) { c.fillStyle = 'rgba(170,220,255,.38)'; c.strokeStyle = 'rgba(230,248,255,.9)'; c.lineWidth = 2; c.fillRect(e.x - 30, top + 10, 60, e.y - top - 4); c.strokeRect(e.x - 30, top + 10, 60, e.y - top - 4); }
    else if (e.stun > 0) { for (let i = 0; i < 3; i++) { const a = performance.now() / 180 + i * 2.1; c.fillStyle = e.zap > 0 ? '#d9c6ff' : '#ffe27a'; c.fillRect(e.x + Math.cos(a) * 20 - 3, top + Math.sin(a) * 6 - 3, 6, 6); } }
    if (e.slow > 0 && !(e.frozen > 0)) { c.fillStyle = 'rgba(150,210,255,.5)'; c.beginPath(); c.ellipse(e.x, e.y + 2, 26, 9, 0, 0, Math.PI * 2); c.fill(); }
  }
  for (const f of floats) { f.t += dt; c.globalAlpha = Math.max(0, 1 - f.t / 1.1); c.font = 'bold 15px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(f.text, f.x + 1, f.y - f.t * 30 + 1); c.fillStyle = f.c; c.fillText(f.text, f.x, f.y - f.t * 30); }
  floats = floats.filter(f => f.t < 1.1);
  c.restore();
}
let dt_ = 0, shake = 0;
function updateEnemies(dt) {
  for (const k of corpses) { k.t += dt; if (k.t > 1.1) k.alpha = Math.max(0, 1 - (k.t - 1.1) / 0.5); }
  corpses = corpses.filter(k => k.t < 1.6);
  for (const e of enemies) {
    e.zap = Math.max(0, (e.zap || 0) - dt); e.frozen = Math.max(0, (e.frozen || 0) - dt);
    if (e.stun > 0) { e.stun -= dt; e.hurt = Math.max(0, e.hurt - dt); if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); if ((e.knock.t -= dt) <= 0) e.knock = null; } continue; }
    if (e.slow > 0) { e.slow -= dt; dt_ = dt * 0.5; } else dt_ = dt;
    if (e.boss) { updateBoss(e, dt_); e.x = Math.max(90, Math.min(map.size - 90, e.x)); e.y = Math.max(110, Math.min(map.size - 90, e.y)); continue; }
    if (ORC[e.kind]) { updateOrc(e, dt_); e.x = Math.max(70, Math.min(map.size - 70, e.x)); e.y = Math.max(70, Math.min(map.size - 70, e.y)); continue; }
    if (e.kind === 'boar') { updateBoar(e, dt_); e.x = Math.max(60, Math.min(map.size - 60, e.x)); e.y = Math.max(60, Math.min(map.size - 60, e.y)); continue; }
    if (PLANT[e.kind]) { updatePlant(e, dt_); continue; }
    if (e.kind === 'shadow') { updateShadow(e, dt); continue; }
    if (e.kind === 'soldier') { updateSoldier(e, dt_); e.x = Math.max(70, Math.min(map.size - 70, e.x)); e.y = Math.max(70, Math.min(map.size - 70, e.y)); continue; }
    e.hurt = Math.max(0, e.hurt - dt);
    if (e.knock) { kit.move(map, e, e.knock.x * dt, e.knock.y * dt); e.knock.t -= dt; if (e.knock.t <= 0) e.knock = null; }
    else {
      const ddx = hero.x - e.x, ddy = hero.y - e.y, d = Math.hypot(ddx, ddy) || 1;
      if (d < 240 && !fade) { const sp = e.speed || 70; e.vx = ddx / d * sp; e.vy = ddy / d * sp; }
      else { e.turn -= dt; if (e.turn <= 0) { const k = Math.floor(Math.random() * 5); const w = e.wander || 60; [e.vx, e.vy] = [[w, 0], [-w, 0], [0, w], [0, -w], [0, 0]][k]; e.turn = 0.8 + Math.random() * 1.2; } }
      const bx = e.x, by = e.y; kit.move(map, e, e.vx * dt, e.vy * dt);
      if (Math.hypot(e.x - bx, e.y - by) < 0.2 * Math.hypot(e.vx, e.vy) * dt) e.turn = 0;
      if (e.vx || e.vy) { e.anim += dt; e.dir = Math.abs(e.vx) > Math.abs(e.vy) ? (e.vx > 0 ? 'right' : 'left') : (e.vy > 0 ? 'down' : 'up'); }
      if (d < e.r + hero.r + 8) hurtHero(1, e.x, e.y);
    }
    e.x = Math.max(70, Math.min(map.size - 70, e.x)); e.y = Math.max(70, Math.min(map.size - 70, e.y));
  }
  if (enemies.some(e => e.dead)) {
    enemies = enemies.filter(e => !e.dead);
    if (!enemies.length && map.data.clearFlag && !state.flags.has(map.data.clearFlag)) { const f = map.data.clearFlag; state.flags.add(f); applyState(map); sfx('solved'); for (const o of map.data.objects) if (o.show === f) puff(o.x + o.w / 2, o.y + o.h - 4); if (map.data.clearText) say(map.data.clearText); }
  }
}
function hurtHero(n, fx_, fy_) {
  if (hero.inv > 0 || fade || holdItem) return;
  if (hero.guarding && Math.abs(angleTo(hero.face, Math.atan2(fy_ - hero.y, fx_ - hero.x))) < 1.15) {   // blocked from the front: no damage
    if (hero.blockT > 0) return;
    const d = Math.hypot(hero.x - fx_, hero.y - fy_) || 1; hero.knock = { x: (hero.x - fx_) / d * 170, y: (hero.y - fy_) / d * 170, t: 0.12 };
    hero.blockT = 0.25; hero.flashT = 0.16; hero.blocks++; sfx('block');
    sparks.push({ x: hero.x + Math.cos(hero.face) * 18, y: hero.y - 28 + Math.sin(hero.face) * 8, t: 0 });
    return;
  }
  if (spar && state.hp - n <= 0) { state.hp = 1; hero.inv = 1.0; sfx('hurt'); return endSpar(false); }   // a spar never knocks you out
  state.hp = Math.max(0, state.hp - n); hero.inv = 1.0; hero.hurtT = HURT_T; sfx('hurt');
  const d = Math.hypot(hero.x - fx_, hero.y - fy_) || 1; hero.knock = { x: (hero.x - fx_) / d * 300, y: (hero.y - fy_) / d * 300, t: 0.16 };
  if (state.hp <= 0) {
    carried = null; state.hp = state.maxHp;
    const dn = DUNGEONS[state.world];
    if (dn) startWarp(dn.entry, `You fainted, and woke up at ${dn.wake}.`);
    else startWarp({ world: 'overworld', cell: Object.keys(worlds.overworld.data.cells)[0], face: 'S' }, 'You fainted, and woke up in the village.');
  }
}

// ---- what the action button would do right now, for the thing in front of the hero
function facingObject() {
  const px = hero.x + Math.cos(hero.face) * (hero.r + 10), py = hero.y + Math.sin(hero.face) * (hero.r / 1.6 + 10);
  let best = null;
  for (const o of map.data.objects) {
    if (!o._shown || !o.feet || !(o.chest || o.lift || o.lock || o.gate || o.read || o.rest)) continue;
    const xs = o.feet.map(p => p[0]), ys = o.feet.map(p => p[1]);
    if (px > Math.min(...xs) - 8 && px < Math.max(...xs) + 8 && py > Math.min(...ys) - 8 && py < Math.max(...ys) + 8) best = o;
  }
  return best;
}
// ---- v0.9: people. They come from the map: the smith, the dojo master and the merchant in the village keep shops;
// everyone else has a few lines, mostly hints about where to go next. The villagers are the Craftpix swordsman recoloured.
const PEOPLE_SHEET = lsprite('people'), PEOPLE = ['villager', 'dojo', 'merchant', 'guard', 'sailor', 'traveler', 'elder'], SMITH_SHEET = lsprite('smith');
function drawPerson(c, n) {
  const im = n.kind === 'smith' ? SMITH_SHEET : PEOPLE_SHEET; if (!(im?.complete && im.naturalWidth)) return;
  // v0.16: people stand facing their own way (n.face), and turn to look at the hero when he comes close
  let dir = n.face || 'down';
  const hx = hero.x - n.x, hy = hero.y - n.y;
  if (hx * hx + hy * hy < 110 * 110) dir = Math.abs(hx) > Math.abs(hy) ? (hx < 0 ? 'left' : 'right') : (hy < 0 ? 'up' : 'down');
  const pi = Math.max(0, PEOPLE.indexOf(n.look)), dI = { down: 0, right: 1, left: 2, up: 3 }[dir] || 0;   // the sheet's side rows: right, then left
  const row = n.kind === 'smith' ? 0 : dI ? PEOPLE.length + 1 + (dI - 1) * PEOPLE.length + pi : pi, shadow = n.kind === 'smith' ? 1 : PEOPLE.length;
  const s = HC * HS, ox = Math.round(n.x - HCX * HS), oy = Math.round(n.y + 3 - HFOOT * HS), f = Math.floor((performance.now() / 125 + n.phase) % 12);
  c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  if (n.flip) { c.translate(n.x * 2, 0); c.scale(-1, 1); }
  c.globalAlpha = 0.6; c.drawImage(im, 0, shadow * HC, HC, HC, ox, oy, s, s); c.globalAlpha = 1; c.drawImage(im, f * HC, row * HC, HC, HC, ox, oy, s, s); c.restore();
}
let npcs = [], offer = null, homeCell = null;
function setupNpcs(m) {
  m.blockers = m.blockers.filter(b => !b.npc);
  npcs = (m.data.npcs || []).filter(n => !n.need || state.flags.has(n.need)).map((n, i) => {
    if (n.kind === 'dog') return makeDog(n);
    if (n.kind === 'tree') return { ...n, i: 0, draw() {} };   // v0.18.3: the old tree in the Deep Woods clearing is drawn as map art
    const p = { ...n, look: n.look || (n.kind === 'person' ? 'villager' : n.kind), tx: n.x, ty: n.y + 40, phase: i * 3.7, i: 0, draw(c) { drawPerson(c, this); } };
    m.blockers.push({ poly: [[n.x - 16, n.y - 10], [n.x + 16, n.y - 10], [n.x + 16, n.y + 8], [n.x - 16, n.y + 8]], box: [n.x - 16, n.y - 10, n.x + 16, n.y + 8], source: null, npc: true });
    return p;
  });
}
// v0.18.3: the farm dog. Talk to it once and it trots off into the meadow and digs up a buried chest.
function makeDog(n) {
  return { ...n, i: 0, hx: n.x, hy: n.y, mode: 'idle', t: 0, anim: 0, flip: n.face === 'left',
    draw(c) { const im = ANIMALS_IM; if (!im.complete || !im.naturalWidth) return;
      const f = this.mode === 'dig' ? 4 + Math.floor(this.t * 8) % 2 : this.mode === 'trot' || this.mode === 'back' ? 2 + Math.floor(this.anim * 9) % 2 : Math.floor(performance.now() / 260) % 2;
      c.save(); if (this.flip) { c.translate(Math.round(this.x) * 2, 0); c.scale(-1, 1); }
      c.drawImage(im, f * 48, 48, 48, 48, Math.round(this.x - 24), Math.round(this.y - 40), 48, 48); c.restore();
      if (this.mode === 'dig' && Math.floor(this.t * 10) % 2) { c.fillStyle = '#7a5434'; c.fillRect(Math.round(this.x + (this.flip ? -20 : 14)), Math.round(this.y - 10 - (this.t * 40) % 12), 4, 4); } } };
}
function updateNpcs(dt) {
  for (const d of npcs) if (d.kind === 'dog' && d.mode !== 'idle') {
    const tx = d.mode === 'back' ? d.hx : d.dig.x, ty = d.mode === 'back' ? d.hy : d.dig.y + 8;
    if (d.mode === 'dig') {
      if ((d.t += dt) > 1.6) {
        state.flags.add(d.dig.flag); applyState(map); sfx('solved');
        for (const o of map.data.objects) if (o.show === d.dig.flag) puff(o.x + o.w / 2, o.y + o.h - 4);
        say('The dog dug up a buried chest!', 3.5); saveGame(); d.mode = 'back';
      }
      continue;
    }
    const dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy);
    if (Math.abs(dx) > 2) d.flip = dx < 0;
    if (dist < 6) { d.x = tx; d.y = ty; if (d.mode === 'trot') { d.mode = 'dig'; d.t = 0; } else { d.mode = 'idle'; d.flip = d.face === 'left'; } continue; }
    const sp = Math.min(dist, 150 * dt); d.x += dx / dist * sp; d.y += dy / dist * sp; d.anim += dt;
  }
}
function nearNpc() {
  for (const n of npcs) {
    const d = Math.hypot(hero.x - n.x, hero.y - n.y);
    if (d > 96) continue;
    if (d < 50 || Math.abs(angleTo(hero.face, Math.atan2(n.y - hero.y, n.x - hero.x))) < 1.3) return n;
  }
  return null;
}
function talk(n) {
  if (n.shop) return openPanel(n.shop, n);
  if (n.kind === 'dog') {
    if (n.mode !== 'idle') return;
    if (n.dig && !state.flags.has(n.dig.flag)) { n.mode = 'trot'; sfx('item'); return say('Woof! The dog bounds off into the meadow, nose to the ground.', 3); }
    const line = n.lines[1] || n.lines[0]; return say(line, 3.5);
  }
  if (n.spar) return startSpar(n);
  const lines = n.lines || ['Hello there.'], line = lines[n.i++ % lines.length];
  if (n.give && !state.flags.has(n.give.flag) && (!n.give.need || state.flags.has(n.give.need))) {
    state.flags.add(n.give.flag); const it = ITEMS[n.give.item];
    if (it) { it.give(); holdItem = { im: it.im(), t: 1.3 }; say(`${n.name}: "${n.give.text}"`, 5); saveGame(); return; }
  }
  say(`${n.name}: "${line}"`, Math.min(7, 3 + line.length / 40));
}
// v0.18.3: sparring with the drill sergeant in the barracks. One bout a visit; a win gives XP (more the first time), no coins and no sword,
// and when you would faint he calls the bout off instead.
let spar = null;
function startSpar(n) {
  if (spar) return say(`${n.name}: "Eyes on your opponent!"`, 2.5);
  if (n.sparred) return say(`${n.name}: "Enough for today. Come back another time and we go again."`, 3.5);
  n.sparred = true;
  const e = makeSoldier(n.spar.x, n.spar.y); e.spar = true; e.hp = PRICE.soldierHp; enemies.push(e); puff(e.x, e.y); spar = { n, e };
  say(`${n.name}: "${state.flags.has('spar_won') ? 'Again! Show me what you have learned.' : 'A practice bout. Get past his shield: hit him from the side or behind!'}"`, 4);
}
function endSpar(won) {
  if (!spar) return; const { n, e } = spar; spar = null;
  if (!e.dead) { e.dead = true; puff(e.x, e.y); }
  if (won) { const first = !state.flags.has('spar_won'); state.flags.add('spar_won'); gainXp(first ? XP.sparFirst : XP.spar, e.x, e.y); saveGame();
    say(`${n.name}: "${first ? 'Well fought! That is how a guard fights.' : 'Better every time. Good bout.'}"`, 4); }
  else say(`${n.name}: "Hold! That is enough. Catch your breath and try again another day."`, 4);
}
// ---- the shop panels (forge, dojo, merchant) and the pause map share one overlay. The game waits while it is open.
const panelEl = document.createElement('div'); panelEl.id = 'panel'; panelEl.setAttribute('role', 'dialog'); document.body.appendChild(panelEl);
let panelOpen = null, panelNpc = null, panelNote = '';
function openPanel(kind, n) {
  panelOpen = kind; panelNpc = n || null; panelNote = ''; keys.clear(); stopTouch(); actionQueued = false;
  if (kind === 'map') resetMapView();
  panelEl.setAttribute('aria-label', kind); renderPanel(); panelEl.classList.add('open');
}
function closePanel() { panelOpen = null; panelEl.classList.remove('open'); actionQueued = false; }
const ico = (src, alt) => `<img src="${src}" alt="${alt}" title="${alt}">`;
const L = LOOP + 'sprites/';
function purse() {
  let h = `${ico(L + 'coin_0.png', 'Coins')}${state.coins} &nbsp;<span class="xp">XP ${state.xp}</span>`;
  for (const k in BILLET) if (state.billets[k]) h += ` &nbsp;${ico(L + 'billet_' + k + '.png', BILLET[k].name)}×${state.billets[k]}`;
  return h;
}
function forgeNeeds(s) {
  const f = s.forge, out = [];
  if (f.all) { for (const k in BILLET) out.push({ ok: (state.billets[k] || 0) > 0, html: ico(L + 'billet_' + k + '.png', BILLET[k].name) }); out.push({ ok: rankOf() >= f.rank, html: RANKS[f.rank][0] + ' rank' }); }
  else { out.push({ ok: (state.billets[f.billet] || 0) > 0, html: `${ico(L + 'billet_' + f.billet + '.png', BILLET[f.billet].name)} 1 ${BILLET[f.billet].name}` }); out.push({ ok: state.xp >= f.xp, html: `${f.xp} XP` }); }
  out.push({ ok: state.coins >= f.coins, html: `${ico(L + 'coin_0.png', 'coins')}${f.coins}` });
  return out;
}
function renderPanel() {
  const k = panelOpen; let title = '', body = '';
  if (k === 'forge') {
    title = 'The Village Forge';
    body = `<p class="lead">The smith: "Bring me a billet, some battle experience and coins. Every region of the land has its own kind of billet."</p>` +
      SWORDS.filter(s => s.forge).map(s => {
        const own = state.owned[s.id] > 0, needs = forgeNeeds(s), can = !own && needs.every(n => n.ok);
        return `<div class="row${own ? ' done' : ''}">${ico(L + 'icon_' + s.id + '.png', s.name)}<div class="txt"><b>${s.name}</b><br><small>${s.ability}</small><br>` +
          needs.map(n => `<span class="need${n.ok ? ' ok' : ''}">${n.html}</span>`).join(' ') + `</div>` +
          `<button type="button" data-act="forge" data-id="${s.id}"${can ? '' : ' disabled'}>${own ? 'Forged' : 'Forge'}</button></div>`;
      }).join('');
  } else if (k === 'dojo') {
    const r = rankOf(), next = RANKS[r + 1];
    title = 'The Dojo';
    body = `<p class="lead">The dojo master: "Experience comes from real fights. If you are short of it, I'll train you, for a fee. Spending experience at the forge never lowers your rank."</p>` +
      `<div class="rank"><b>${RANKS[r][0]}</b> rank · lifetime experience ${state.lxp}${next ? ` · ${next[1] - state.lxp} more for ${next[0]}` : ' · the highest rank'}` +
      `<div class="bar"><i style="width:${next ? Math.round((state.lxp - RANKS[r][1]) / (next[1] - RANKS[r][1]) * 100) : 100}%"></i></div></div>` +
      [1, 5].map(m => `<div class="row"><div class="txt"><b>Train: ${PRICE.dojoXp * m} XP</b><br><small>${PRICE.dojoCoins * m} coins</small></div>` +
        `<button type="button" data-act="train" data-n="${m}"${state.coins >= PRICE.dojoCoins * m ? '' : ' disabled'}>Train</button></div>`).join('') +
      `<div class="row${state.owned.hanzo ? ' done' : ''}">${ico(L + 'icon_hanzo.png', 'Hanzo Special')}<div class="txt"><b>Hanzo Special</b><br><small>The master's gift at Expert rank.</small></div>` +
      `<button type="button" data-act="hanzo"${!state.owned.hanzo && r >= 3 ? '' : ' disabled'}>${state.owned.hanzo ? 'Received' : r >= 3 ? 'Accept' : 'Expert rank'}</button></div>`;
  } else if (k === 'merchant') {
    title = 'The Merchant';
    const spares = SWORDS.filter(s => s.sell && (state.owned[s.id] || 0) > 1);
    body = `<p class="lead">The merchant: "I buy spare swords and orc tusks. Your first of each sword stays yours."</p>` +
      spares.map(s => `<div class="row">${ico(L + 'icon_' + s.id + '.png', s.name)}<div class="txt"><b>Spare ${s.name}</b> ×${state.owned[s.id] - 1}<br><small>${s.sell} coins each</small></div>` +
        `<button type="button" data-act="sell" data-id="${s.id}">Sell one</button></div>`).join('') +
      `<div class="row">${ico(L + 'icon_tusk.png', 'Orc tusk')}<div class="txt"><b>Orc tusks</b> ×${state.tusks}<br><small>${PRICE.tusk} coins each</small></div>` +
      `<button type="button" data-act="tusks"${state.tusks ? '' : ' disabled'}>Sell all</button></div>` +
      (spares.length ? '' : '<p class="lead"><small>No spare swords right now. Shield soldiers drop Standard Longswords, and armored orcs sometimes drop an Arming Sword.</small></p>');
  } else if (k === 'armorer') {
    title = 'The Royal Armorer';
    const rb = state.owned.royalbroad > 0, bb = state.flags.has('bought:royalbillet');
    body = `<p class="lead">The armorer: "Steel fit for the royal guard. And if your smith needs a royal billet, I keep one in the back."</p>` +
      `<div class="row${rb ? ' done' : ''}">${ico(L + 'icon_royalbroad.png', 'Royal Broadsword')}<div class="txt"><b>Royal Broadsword</b><br><small>A wide, heavy blade with a long reach.</small><br>` +
      `<span class="need${state.coins >= PRICE.royalBroad ? ' ok' : ''}">${ico(L + 'coin_0.png', 'coins')}${PRICE.royalBroad}</span></div>` +
      `<button type="button" data-act="buybroad"${!rb && state.coins >= PRICE.royalBroad ? '' : ' disabled'}>${rb ? 'Bought' : 'Buy'}</button></div>` +
      `<div class="row${bb ? ' done' : ''}">${ico(L + 'billet_royal.png', 'Royal billet')}<div class="txt"><b>Royal billet</b><br><small>The smith forges Anduril from it.</small><br>` +
      `<span class="need${state.coins >= PRICE.royalBillet ? ' ok' : ''}">${ico(L + 'coin_0.png', 'coins')}${PRICE.royalBillet}</span></div>` +
      `<button type="button" data-act="buybillet"${!bb && state.coins >= PRICE.royalBillet ? '' : ' disabled'}>${bb ? 'Bought' : 'Buy'}</button></div>`;
  } else if (k === 'trader') {
    title = 'The Beach Trader';
    const sc = state.owned.scimitar > 0, sb = state.flags.has('bought:stormbillet');
    body = `<p class="lead">The trader: "Blades from across the sea! And a billet charged by the storms that hit this beach."</p>` +
      `<div class="row${sc ? ' done' : ''}">${ico(L + 'icon_scimitar.png', 'Desert Scimitar')}<div class="txt"><b>Desert Scimitar</b><br><small>A curved blade with a wide swing.</small><br>` +
      `<span class="need${state.coins >= PRICE.scimitar ? ' ok' : ''}">${ico(L + 'coin_0.png', 'coins')}${PRICE.scimitar}</span></div>` +
      `<button type="button" data-act="buyscimitar"${!sc && state.coins >= PRICE.scimitar ? '' : ' disabled'}>${sc ? 'Bought' : 'Buy'}</button></div>` +
      `<div class="row${sb ? ' done' : ''}">${ico(L + 'billet_storm.png', 'Storm billet')}<div class="txt"><b>Storm billet</b><br><small>The smith forges Mistsplitter Reforged from it.</small><br>` +
      `<span class="need${state.coins >= PRICE.stormBillet ? ' ok' : ''}">${ico(L + 'coin_0.png', 'coins')}${PRICE.stormBillet}</span></div>` +
      `<button type="button" data-act="buystorm"${!sb && state.coins >= PRICE.stormBillet ? '' : ' disabled'}>${sb ? 'Bought' : 'Buy'}</button></div>`;
  } else if (k === 'tip') {
    title = 'The Off-Duty Guard';
    const got = state.flags.has('tip_grove');
    body = `<p class="lead">The guard: "${got ? 'Remember: the big grove in the south. Look for the gap in the trees on its north side.' : 'I patrol the whole kingdom, you know. I could tell you where something is hidden... for a few coins.'}"</p>` +
      `<div class="row${got ? ' done' : ''}">${ico(L + 'icon_map.png', 'Map')}<div class="txt"><b>A guard's tip</b><br><small>He marks a hidden chest on your map.</small><br>` +
      `<span class="need${state.coins >= PRICE.tip ? ' ok' : ''}">${ico(L + 'coin_0.png', 'coins')}${PRICE.tip}</span></div>` +
      `<button type="button" data-act="buytip"${!got && state.coins >= PRICE.tip ? '' : ' disabled'}>${got ? 'Bought' : 'Buy'}</button></div>`;
  } else if (k === 'quarter') {
    title = 'The Quartermaster';
    const got = state.flags.has('bought:qmbillet');
    body = `<p class="lead">The quartermaster: "${got ? 'That was the only spare. The rest belong to the king.' : 'The stores keep one spare billet of every kind. I can let you have one. Just the one, mind.'}"</p>` +
      Object.keys(BILLET).map(b => `<div class="row${got ? ' done' : ''}">${ico(L + 'billet_' + b + '.png', BILLET[b].name)}<div class="txt"><b>${BILLET[b].name}</b><br>` +
        `<span class="need${state.coins >= PRICE.qmBillet ? ' ok' : ''}">${ico(L + 'coin_0.png', 'coins')}${PRICE.qmBillet}</span></div>` +
        `<button type="button" data-act="buyqm" data-id="${b}"${!got && state.coins >= PRICE.qmBillet ? '' : ' disabled'}>${got ? 'Sold out' : 'Buy'}</button></div>`).join('');
  } else if (k === 'map') return renderMap();
  panelEl.innerHTML = `<div class="top"><h2>${title}</h2><span class="purse">${purse()}</span><button type="button" data-act="close">Close</button></div>` +
    (panelNote ? `<p class="note">${panelNote}</p>` : '') + `<div class="list">${body}</div>`;
}
panelEl.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const act = b.dataset.act;
  if (act === 'close') return closePanel();
  if (act === 'forge') {
    const s = SW[b.dataset.id]; if (state.owned[s.id] || !forgeNeeds(s).every(n => n.ok)) return;
    if (s.forge.all) for (const k in BILLET) state.billets[k]--; else { state.billets[s.forge.billet]--; state.xp -= s.forge.xp; }
    state.coins -= s.forge.coins; state.owned[s.id] = 1; saveGame(); closePanel();
    holdItem = { im: IM.icon[s.id], t: 1.5 };
    if (panelNpc) for (let i = 0; i < 3; i++) sparks.push({ x: panelNpc.x - 20 + i * 20, y: panelNpc.y - 40 - i * 6, t: -i * 0.08 });
    sfx('forge'); setTimeout(() => sfx('item'), 900); return say(`The smith forged ${s.name}! Open the Armory to equip it.`, 4.5);
  }
  if (act === 'train') { const m = +b.dataset.n; if (state.coins < PRICE.dojoCoins * m) return; state.coins -= PRICE.dojoCoins * m; gainXp(PRICE.dojoXp * m); panelNote = `You trained and gained ${PRICE.dojoXp * m} XP.`; saveGame(); return renderPanel(); }
  if (act === 'hanzo') { if (state.owned.hanzo || rankOf() < 3) return; state.owned.hanzo = 1; saveGame(); closePanel(); holdItem = { im: IM.icon.hanzo, t: 1.5 }; return say('The dojo master gave you the Hanzo Special! "You have earned it."', 4.5); }
  if (act === 'sell') { const s = SW[b.dataset.id]; if ((state.owned[s.id] || 0) < 2) return; state.owned[s.id]--; state.coins += s.sell; panelNote = `Sold a spare ${s.name} for ${s.sell} coins.`; saveGame(); return renderPanel(); }
  if (act === 'buybroad') { if (state.owned.royalbroad || state.coins < PRICE.royalBroad) return; state.coins -= PRICE.royalBroad; state.owned.royalbroad = 1; saveGame(); closePanel(); holdItem = { im: IM.icon.royalbroad, t: 1.5 }; return say('You bought the Royal Broadsword! Open the Armory to equip it.', 4.5); }
  if (act === 'buybillet') { if (state.flags.has('bought:royalbillet') || state.coins < PRICE.royalBillet) return; state.coins -= PRICE.royalBillet; state.flags.add('bought:royalbillet'); state.billets.royal = (state.billets.royal || 0) + 1; panelNote = 'You bought a royal billet.'; saveGame(); return renderPanel(); }
  if (act === 'buyscimitar') { if (state.owned.scimitar || state.coins < PRICE.scimitar) return; state.coins -= PRICE.scimitar; state.owned.scimitar = 1; saveGame(); closePanel(); holdItem = { im: IM.icon.scimitar, t: 1.5 }; return say('You bought the Desert Scimitar! Open the Armory to equip it.', 4.5); }
  if (act === 'buystorm') { if (state.flags.has('bought:stormbillet') || state.coins < PRICE.stormBillet) return; state.coins -= PRICE.stormBillet; state.flags.add('bought:stormbillet'); state.billets.storm = (state.billets.storm || 0) + 1; panelNote = 'You bought a storm billet.'; saveGame(); return renderPanel(); }
  if (act === 'buytip') { if (state.flags.has('tip_grove') || state.coins < PRICE.tip) return; state.coins -= PRICE.tip; state.flags.add('tip_grove'); saveGame(); mapDirty = true;
    panelNote = 'He marks your map: a hidden clearing in the big grove in the south, reached by a gap in the trees on its north side.'; return renderPanel(); }
  if (act === 'buyqm') { const k = b.dataset.id; if (state.flags.has('bought:qmbillet') || state.coins < PRICE.qmBillet || !BILLET[k]) return; state.coins -= PRICE.qmBillet; state.flags.add('bought:qmbillet');
    state.billets[k] = (state.billets[k] || 0) + 1; panelNote = `You bought a ${BILLET[k].name}.`; saveGame(); return renderPanel(); }
  if (act === 'tusks') { const c = state.tusks * PRICE.tusk; state.coins += c; panelNote = `Sold ${state.tusks} tusk${state.tusks > 1 ? 's' : ''} for ${c} coins.`; state.tusks = 0; saveGame(); return renderPanel(); }
});
// ---- the pause map: the overworld with unvisited screens hidden, or the dungeon's rooms. M, P or the MAP button.
// v0.17.1: the map is drawn from a sharp 320 px-a-screen picture (a 128 px one when zoomed out), unvisited screens from a
// soft dimmed copy, and it zooms and pans: pinch and drag on a phone; wheel, drag, + / - and the arrow keys on a computer.
const OWD = BASE + 'Links_Adventure_Overworld/', MINIMAP = loadImage(OWD + 'minimap.jpg'), MINIMAP_S = loadImage(OWD + 'minimap_small.jpg'), MINIFOG = loadImage(OWD + 'minimap_fog.jpg');
const PLACES = { D5: 'Village', D4: 'Outpost', D2: 'The Hollow', C2: 'Deep Woods', B1: 'Ember Cave', A2: 'Mountains', A1: 'Summit', C1: 'Orc Camp', F1: 'Castle', F2: 'Castle Town', H2: 'Harbor',
  A5: 'Far Fields', B5: 'Farm', A7: 'Standing Stones', B8: 'Sea Cave', D8: 'South Beach', F8: 'Headland', H6: 'Tide Shrine' };
const MAP_ZMAX = 8;
let mapView = { z: 1, x: 256, y: 256 }, mapPtrs = new Map(), mapPinch = null, mapDirty = true, mapBlink = -1;
function resetMapView() { mapView = { z: 1, x: 256, y: 256 }; mapDirty = true; }
function clampMapView() {
  mapView.z = Math.max(1, Math.min(MAP_ZMAX, mapView.z)); const h = 256 / mapView.z;
  mapView.x = Math.max(h, Math.min(512 - h, mapView.x)); mapView.y = Math.max(h, Math.min(512 - h, mapView.y)); mapDirty = true;
}
function zoomMapAt(f, px, py) {          // px, py: the point on the canvas (0-512) that stays put
  const wx = mapView.x + (px - 256) / mapView.z, wy = mapView.y + (py - 256) / mapView.z;
  mapView.z = Math.max(1, Math.min(MAP_ZMAX, mapView.z * f)); mapView.x = wx - (px - 256) / mapView.z; mapView.y = wy - (py - 256) / mapView.z; clampMapView();
}
function heroMapPos() {                  // where the hero is on the 512 map, or null
  const nm = state.world === 'inside' ? outsideCell : state.world === 'overworld' ? cell : null, ce = nm && worlds.overworld?.data.cells[nm]; if (!ce) return null;
  if (state.world === 'overworld' && map) return [ce.col * 64 + Math.max(0, Math.min(1, hero.x / map.size)) * 64, ce.row * 64 + Math.max(0, Math.min(1, hero.y / map.size)) * 64];
  return [ce.col * 64 + 32, ce.row * 64 + 32];
}
function centreMapOnHero() { const p = DUNGEONS[state.world] ? null : heroMapPos(); mapView.z = Math.max(mapView.z, 3); if (p) { mapView.x = p[0]; mapView.y = p[1]; } clampMapView(); }
function mapKey(k) {
  const step = 48 / mapView.z;
  if (k === '+' || k === '=') zoomMapAt(1.4, 256, 256); else if (k === '-' || k === '_') zoomMapAt(1 / 1.4, 256, 256);
  else if (k === 'ArrowLeft') mapView.x -= step; else if (k === 'ArrowRight') mapView.x += step; else if (k === 'ArrowUp') mapView.y -= step; else if (k === 'ArrowDown') mapView.y += step;
  else if (k === '0') resetMapView(); else if (k === 'h' || k === 'H') centreMapOnHero(); else return false;
  clampMapView(); drawMapCanvas(); return true;
}
function hookMapCanvas(cv) {
  const scale = () => 512 / cv.getBoundingClientRect().width, at = e => { const r = cv.getBoundingClientRect(), s = 512 / r.width; return [(e.clientX - r.left) * s, (e.clientY - r.top) * s]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} mapPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); mapPinch = null; cv.classList.add('drag'); });
  cv.addEventListener('pointermove', e => {
    const p = mapPtrs.get(e.pointerId); if (!p) return; const s = scale();
    if (mapPtrs.size === 1) { mapView.x -= (e.clientX - p.x) * s / mapView.z; mapView.y -= (e.clientY - p.y) * s / mapView.z; p.x = e.clientX; p.y = e.clientY; clampMapView(); }
    else {
      p.x = e.clientX; p.y = e.clientY; const [a, b] = [...mapPtrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (mapPinch && mapPinch.d > 0) {
        const r = cv.getBoundingClientRect(); zoomMapAt(d / mapPinch.d, (mx - r.left) * s, (my - r.top) * s);
        mapView.x -= (mx - mapPinch.mx) * s / mapView.z; mapView.y -= (my - mapPinch.my) * s / mapView.z; clampMapView();
      }
      mapPinch = { d, mx, my };
    }
    drawMapCanvas();
  });
  const up = e => { mapPtrs.delete(e.pointerId); mapPinch = null; if (!mapPtrs.size) cv.classList.remove('drag'); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, up);
  cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = at(e); zoomMapAt(Math.exp(-Math.max(-300, Math.min(300, e.deltaY)) * 0.0025), x, y); drawMapCanvas(); }, { passive: false });
  cv.addEventListener('dblclick', e => { e.preventDefault(); const [x, y] = at(e); zoomMapAt(mapView.z >= MAP_ZMAX ? 1 / MAP_ZMAX : 2, x, y); drawMapCanvas(); });
}
function renderMap() {
  const dn = DUNGEONS[state.world], seals = ['seal1', 'seal2', 'seal3'];
  mapPtrs.clear(); mapPinch = null;
  panelEl.innerHTML = `<div class="top"><h2>${dn ? dn.title : 'Map'}</h2><span class="purse">${purse()}</span><button type="button" data-act="close">Close</button></div>` +
    `<div class="mapwrap"><div class="mapbox"><canvas id="mapcv" width="512" height="512"></canvas><div class="mapzoom">` +
    `<button type="button" data-mz="in" aria-label="Zoom in">+</button><button type="button" data-mz="out" aria-label="Zoom out">&minus;</button>` +
    `<button type="button" data-mz="me" aria-label="Show where you are">&#9673;</button></div></div><div class="side">` +
    `<p><b>${RANKS[rankOf()][0]}</b> rank · ${state.lxp} lifetime XP</p>` +
    `<p>Hearts: ${state.maxHp / 2} · Seals: ${seals.map(s => state.flags.has(s) ? ico(L + s + '.png', 'Seal') : '<span class="empty">○</span>').join(' ')}</p>` +
    `<p>${state.gloves ? ico(SPR + 'gloves.png', 'Lift Gloves') + ' Lift Gloves' : ''} ${state.grapple ? ico(L + 'icon_grapple.png', 'Grapple Line') + ' Grapple Line' : ''} ${state.raft ? ico(L + 'icon_raft.png', 'Raft') + ' Raft' : ''} ${state.keys ? ico(SPR + 'key.png', 'Small key') + '×' + state.keys : ''} ${state.tusks ? ico(L + 'icon_tusk.png', 'Orc tusks') + '×' + state.tusks : ''}</p>` +
    `<p class="hint">${mapHint()}</p><p class="mzhelp">${matchMedia('(pointer: coarse)').matches ? 'Pinch to zoom, drag to move the map.' : 'Wheel or + / − to zoom, drag or arrow keys to move, H to find yourself.'}</p></div></div>`;
  const cv = panelEl.querySelector('#mapcv'); if (!cv || !cv.getContext) return;
  hookMapCanvas(cv); mapDirty = true; drawMapCanvas();
}
panelEl.addEventListener('click', e => {
  const b = e.target.closest('[data-mz]'); if (!b) return; e.preventDefault();
  if (b.dataset.mz === 'in') zoomMapAt(1.6, 256, 256); else if (b.dataset.mz === 'out') zoomMapAt(1 / 1.6, 256, 256); else centreMapOnHero();
  drawMapCanvas();
});
const SPY_DOORS = [['hollow', 'D2', 552, 226], ['ember', 'B1', 552, 614], ['tide', 'H6', 504, 518], ['keep', 'F1', 936, 230], ['temple', 'A5', 453, 622]];
function drawMapCanvas() {
  const cv = panelOpen === 'map' && panelEl.querySelector('#mapcv'); if (!cv || !cv.getContext) return;
  const dpr = Math.min(3, window.devicePixelRatio || 1), W = Math.max(256, Math.min(1536, Math.round((cv.clientWidth || 512) * dpr)));
  const blink = Math.floor(performance.now() / 400) % 2;
  if (cv.width !== W) { cv.width = cv.height = W; mapDirty = true; }
  if (!mapDirty && blink === mapBlink) return;
  mapDirty = false; mapBlink = blink;
  const c = cv.getContext('2d'), k = W / 512, z = mapView.z, dn = DUNGEONS[state.world];
  const T = (x, y) => [(256 + (x - mapView.x) * z) * k, (256 + (y - mapView.y) * z) * k];   // 512 map -> canvas pixels
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#0b0d12'; c.fillRect(0, 0, W, W);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  c.setTransform(k * z, 0, 0, k * z, (256 - mapView.x * z) * k, (256 - mapView.y * z) * k);   // from here on, draw in the 512 map
  if (!dn) {
    const big = 64 * z * k > 150 && MINIMAP.complete && MINIMAP.naturalWidth, im = big ? MINIMAP : MINIMAP_S;
    if (im.complete && im.naturalWidth) c.drawImage(im, 0, 0, 512, 512);
    const cells = Object.entries(worlds.overworld.data.cells);
    for (const [nm, ce] of cells) if (!state.visited.has('overworld:' + nm)) {
      const x = ce.col * 64, y = ce.row * 64;
      if (MINIFOG.complete && MINIFOG.naturalWidth) c.drawImage(MINIFOG, ce.col * 64, ce.row * 64, 64, 64, x - 0.3, y - 0.3, 64.6, 64.6);
      else { c.fillStyle = '#151a22'; c.fillRect(x - 0.3, y - 0.3, 64.6, 64.6); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    const fs = Math.round(Math.min(17, 10.5 * Math.sqrt(z)) * dpr);
    c.font = `bold ${fs}px system-ui,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const [nm, ce] of cells) if (state.visited.has('overworld:' + nm) && PLACES[nm]) {
      const [x, y] = T(ce.col * 64 + 32, ce.row * 64 + 60); if (x < -80 || y < -20 || x > W + 80 || y > W + 40) continue;
      c.lineWidth = 3 * dpr; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(PLACES[nm], x, y); c.fillStyle = '#fff3c4'; c.fillText(PLACES[nm], x, y);
    }
    // v0.18.3: marks bought from the castle guard (the hidden grove chest) and given by the watchman's spyglass (dungeons not yet found)
    const mark = (mx, my, col) => { const [x, y] = T(mx, my), r = Math.max(5, Math.min(9, 4 + z)) * dpr; c.lineWidth = 3 * dpr; c.strokeStyle = '#10141c';
      c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke();
      c.lineWidth = 1.8 * dpr; c.strokeStyle = blink ? col : '#ffffff'; c.stroke(); };
    if (state.flags.has('tip_grove') && !state.flags.has('grovechest')) mark(142.5 / 26 * 64, 169 / 26 * 64, '#ff5a4c');
    if (state.flags.has('spyglass')) for (const [w, nm, px, py] of SPY_DOORS) {
      const ce2 = worlds.overworld.data.cells[nm]; if (!ce2 || [...state.visited].some(v => v.startsWith(w + ':'))) continue;
      mark(ce2.col * 64 + px / 1248 * 64, ce2.row * 64 + py / 1248 * 64, '#ffd84a');
    }
    const here = state.world === 'inside' ? outsideCell : cell, ce = here && worlds.overworld.data.cells[here];
    if (ce) { const [x0, y0] = T(ce.col * 64 + 1.5, ce.row * 64 + 1.5); c.strokeStyle = blink ? '#ffef7a' : '#ff9a3c'; c.lineWidth = 2.5 * dpr; c.strokeRect(x0, y0, 61 * z * k, 61 * z * k); }
    const hp = heroMapPos();
    if (hp) { const [x, y] = T(hp[0], hp[1]), r = Math.max(4.5, Math.min(8, 3 + z)) * dpr; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = blink ? '#ffef7a' : '#7dff8a'; c.fill(); c.lineWidth = 2 * dpr; c.strokeStyle = '#10141c'; c.stroke(); }
  } else {
    const cs = world.data.cells, cols = world.data.cols || 3, P = Math.floor(440 / cols), o = (512 - P * cols) / 2;
    for (const [nm, ce] of Object.entries(cs)) {
      const seen = state.visited.has(state.world + ':' + nm), x = o + ce.col * P, y = o + ce.row * P;
      c.fillStyle = seen ? '#3b4560' : '#1a1e29'; c.fillRect(x + 6, y + 6, P - 12, P - 12);
      c.strokeStyle = '#6c7898'; c.lineWidth = 2; c.strokeRect(x + 6, y + 6, P - 12, P - 12);
      for (const [d, nb] of Object.entries(ce.neighbours || {})) if (nb) { c.fillStyle = seen ? '#3b4560' : '#1a1e29'; if (d === 'E') c.fillRect(x + P - 8, y + P / 2 - 8, 10, 16); if (d === 'S') c.fillRect(x + P / 2 - 8, y + P - 8, 16, 10); }
      if (nm === dn.bossRoom && seen) { c.fillStyle = '#ff6a5c'; c.font = 'bold 13px system-ui'; c.textAlign = 'center'; c.fillText(state.flags.has(dn.bossFlag) ? 'boss beaten' : 'BOSS', x + P / 2, y + P - 16); }
      if (nm === cell) { c.fillStyle = blink ? '#ffef7a' : '#7dff8a'; c.beginPath(); c.arc(x + P / 2, y + P / 2, 9, 0, Math.PI * 2); c.fill(); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  }
}
function mapHint() {
  if (state.world === 'temple' && !state.flags.has('boss7')) {
    if (!state.flags.has('tporbs')) return 'Read the tablet in the stair hall. The crystals must be struck in the order it gives.';
    if (!state.flags.has('tpdoor')) return state.keys ? 'You have a small key. The locked door is at the north of the hall of pillars.' :
      'The west room’s two plates want two blocks at once; the key is in the chest they raise. East, across the water, is a chest of coins.';
    return 'The Stone Sentinel guards the sanctum to the north.';
  }
  if (!state.flags.has('boss1')) return state.gloves ? 'In the Hollow, the boulder in the gloves room hides the way east. Lift it.' : 'North of the village, past the outpost, the thorn hedge leads into the Deep Woods and the Hollow.';
  if (!state.flags.has('boss2')) {
    if (state.world === 'ember') return state.grapple ? 'Grapple posts cross the lava. Amenoma and the way to the Brute are past the moat.' : 'Somewhere in this cave is a grapple line. The orc room and the block room both hide something.';
    return 'West of the village, the road through the far fields climbs into the mountains. The Lift Gloves move the boulders on the first steps; the Ember Cave is at the top.';
  }
  if (!state.visited.has('overworld:F2')) return 'Two seals found. With the Lift Gloves, the boulders on the castle road east of the Deep Woods can be moved; Castle Town lies north-east.';
  if (!state.raft) return state.grapple ? 'In Castle Town, the harbor pier is broken. Grapple across to the old sailor at the end; he has a raft.' : 'The harbor pier is broken. A grapple line would get you across.';
  if (!state.flags.has('boss3')) {
    if (state.world === 'tide') return state.flags.has('tschest2') ? 'The Aquatic Blade is yours. Grapple over the moat in the north hall; the Tide Warden waits to the east.' : 'Clear the orc room for its key. The east room’s block and plate open the big chest.';
    return 'With the raft, sail from the harbor south along the east coast to the island in the sea. The third seal is in the Tide Shrine.' +
      (state.flags.has('orccamp') ? '' : ' The castle captain would also reward you for clearing the orc camp out by the edge of the desert.');
  }
  if (!state.owned.legendary) return 'All three seals are yours. A barrier guards the Orc King, and only the Legendary Sword can cut it. Bring billets of every kind, coins and rank to the village smith to forge it.';
  if (!state.flags.has('boss4')) {
    if (state.world === 'keep') {
      if (!state.flags.has('d4door')) return 'Clear the gatehouse to raise the bars. The armory east of the great hall hides the key to the throne room.';
      if (!state.flags.has('barrier')) return state.equipped === 'legendary' ? 'The Orc King sits behind his barrier, north of the great hall. Strike it with the Legendary Sword.' : 'Only the Legendary Sword cuts the barrier. Equip it from the Armory.';
      if (!state.flags.has('king_awake')) return 'Walk over each of the three sockets around the throne. The seals wake the Orc King.';
      return 'The Orc King is awake. Beat him.';
    }
    return 'The Orc King waits in the keep, through the dark door in the castle courtyard north of Castle Town.';
  }
  if (!state.flags.has('ancient')) return 'The Orc King is beaten, but something old stirs in the Cursed Land to the southwest. Only the Legendary Sword can hurt it.';
  const left = SWORDS.length - SWORDS.filter(s => state.owned[s.id] > 0).length;
  return `The Orc King and the Ancient One are beaten. ${left ? `There are ${left} swords you have not found yet.` : 'You have found every sword.'} Explore, forge and train.`;
}
document.getElementById('mapBtn').addEventListener('click', e => { e.preventDefault(); panelOpen === 'map' ? closePanel() : openPanel('map'); });
// ---- v0.10: the Grapple Line. Facing a grapple post across a gap (within about 8 tiles), the button pulls the hero over to it.
function grappleTarget() {
  if (!state.grapple || carried || !map) return null;
  let best = null, bd = 1e9;
  for (const o of map.data.objects) {
    if (!o.grapple || !o._shown) continue;
    const tx = o.x + o.w / 2, ty = o.feet ? o.feet[2][1] : o.y + o.h, d = Math.hypot(tx - hero.x, ty - hero.y);
    if (d < 70 || d > 420) continue;
    if (Math.abs(angleTo(hero.face, Math.atan2(ty - hero.y, tx - hero.x))) > 0.42) continue;
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
let grap = null;
// ---- v0.14: critters (the village hens) and glints on the water
const CHICK_IM = ANIMALS_IM;   // v0.18.3: the hens are row 0 of the animals sheet (the farm dog is row 1, the storeroom rats row 2)
let critters = [];
// v0.18.3: animated fires. A map object with anim {n, x, y, w, h} (the campfire's pit) gets an actor that draws the sprite strip
// sprites/campfire.png one frame at a time in that box, sorted by the pit's feet like any other actor.
let fires = [];
const FIRE_STRIP = lsprite('campfire');
function setupFires(m) {
  fires = [];
  for (const o of m.data.objects) {
    const A = o.anim; if (!A || !A.n) continue;
    fires.push({ x: A.x + A.w / 2, y: o.sortY, draw(c) {
      const im = FIRE_STRIP; if (!(im?.complete && im.naturalWidth)) return;
      const fw = im.naturalWidth / A.n, f = Math.floor(performance.now() / 120) % A.n;
      c.drawImage(im, f * fw, 0, fw, im.naturalHeight, A.x, A.y, A.w, A.h);
    } });
  }
}
// v0.18.4 (Jason): the hens are the pack's black grouse, whitened (sprites/hens.png: 32 px frames; rows idle, walk, flight, each
// facing down, up, left, right). They idle and peck, walk about, and flap off when the hero comes close. Drawn at 1.5x, the old hens' size.
const HEN_IM = lsprite('hens'), HEN_ROW = { idle: 0, walk: 4, fly: 8 }, HEN_N = { idle: 4, walk: 6, fly: 6 }, HEN_FPS = { idle: 6, walk: 10, fly: 14 };
function setupCritters(m) {
  critters = (m.data.critters || []).map((c, i) => WILD[c.kind] ? makeWildCritter(c, i, m) : ({ kind: c.kind, x: c.x, y: c.y, r: 7, vx: 0, vy: 0, t: 0.5 + i * 0.37, face: i % 2 ? -1 : 1, dir: i % 2 ? 2 : 3, peck: 0, fly: 0, at: i * 0.21,
    draw(cx) { const im = HEN_IM; if (!im.complete || !im.naturalWidth) return;
      const a = this.fly > 0 ? 'fly' : (this.vx || this.vy) ? 'walk' : 'idle';
      const f = Math.floor(this.at * HEN_FPS[a]) % HEN_N[a], row = HEN_ROW[a] + this.dir;
      cx.drawImage(im, f * 32, row * 32, 32, 32, Math.round(this.x - 24), Math.round(this.y - 41 - (a === 'fly' ? 6 : 0)), 48, 48); } }));
}
// v0.18.4: a deer, fox or hare. It grazes and ambles about, and when the hero comes close it runs off and keeps running a moment.
function makeWildCritter(c, i, m) {
  const fr = kit.freeNear ? kit.freeNear(m, c.x, c.y, 12) : [c.x, c.y];
  return { kind: c.kind, wild: true, x: fr[0], y: fr[1], r: c.kind === 'deer' ? 10 : 7, vx: 0, vy: 0, t: 0.4 + i * 0.53, dir: ['down', 'left', 'right', 'up'][i % 4], at: i * 0.29, flee: 0,
    draw(cx) { const W = WILD[this.kind], a = this.flee > 0 ? 'run' : (this.vx || this.vy) ? 'walk' : 'idle', fps = a === 'run' ? 14 : a === 'walk' ? 9 : 5;
      drawWild(cx, this.kind, a, Math.floor(this.at * fps) % W[a][1], this.dir, this.x, this.y); } };
}
// v0.18.3: anything alive in the swamp (map objects marked "hurt") stings on touch.
function updateThorns() {
  if (!map || !map.data || !map.data.objects) return;
  for (const o of map.data.objects) {
    if (!o.hurt || !o._shown || !o.feet) continue;
    const xs = o.feet.map(p => p[0]), ys = o.feet.map(p => p[1]), pad = (hero.r || 12) + 4;
    const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, y0 = Math.min(...ys) - pad, y1 = Math.max(...ys) + pad;
    if (hero.x < x0 || hero.x > x1 || hero.y < y0 || hero.y > y1) continue;
    hurtHero(1, (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2);
    return;
  }
}
function updateCritters(dt) {
  for (const c of critters) {
    if (c.wild) { updateWild(c, dt); continue; }
    const dx = c.x - hero.x, dy = c.y - hero.y, d = Math.hypot(dx, dy);
    c.at += dt; if (c.fly > 0) c.fly -= dt;
    if (d < 70) { if (c.fly <= 0) c.fly = 0.6; c.vx = dx / (d || 1) * 120; c.vy = dy / (d || 1) * 120; c.t = 0.6; c.peck = 0; }      // a hen flaps away from you
    else if ((c.t -= dt) <= 0) {
      if (Math.random() < 0.45) { c.vx = c.vy = 0; c.peck = 0.6 + Math.random() * 0.8; c.t = c.peck + 0.3; }
      else { const a = Math.random() * Math.PI * 2, sp = 26 + Math.random() * 18; c.vx = Math.cos(a) * sp; c.vy = Math.sin(a) * sp; c.t = 0.8 + Math.random() * 1.6; }
    }
    if (c.peck > 0) c.peck -= dt;
    if (c.vx || c.vy) { if (Math.abs(c.vx) > 3) c.face = c.vx > 0 ? 1 : -1; c.dir = Math.abs(c.vx) >= Math.abs(c.vy) ? (c.vx > 0 ? 3 : 2) : (c.vy > 0 ? 0 : 1); kit.move(map, c, c.vx * dt, c.vy * dt); c.x = Math.max(20, Math.min(map.size - 20, c.x)); c.y = Math.max(20, Math.min(map.size - 20, c.y)); }
  }
}
function updateWild(c, dt) {
  const W = WILD[c.kind], dx = c.x - hero.x, dy = c.y - hero.y, d = Math.hypot(dx, dy) || 1;
  c.at += dt; if (c.flee > 0) c.flee -= dt;
  if (d < W.scare && !fade) { c.flee = 0.9; c.vx = dx / d * W.runV; c.vy = dy / d * W.runV; c.t = 0.9; }
  else if (c.flee <= 0 && (c.t -= dt) <= 0) {
    if (Math.random() < 0.5) { c.vx = c.vy = 0; c.t = 1 + Math.random() * 2; }
    else { const a = Math.random() * Math.PI * 2; c.vx = Math.cos(a) * W.walkV; c.vy = Math.sin(a) * W.walkV; c.t = 1 + Math.random() * 1.8; }
  }
  if (c.vx || c.vy) {
    c.dir = Math.abs(c.vx) >= Math.abs(c.vy) ? (c.vx > 0 ? 'right' : 'left') : (c.vy > 0 ? 'down' : 'up');
    const bx = c.x, by = c.y; kit.move(map, c, c.vx * dt, c.vy * dt);
    c.x = Math.max(36, Math.min(map.size - 36, c.x)); c.y = Math.max(36, Math.min(map.size - 36, c.y));
    if (Math.hypot(c.x - bx, c.y - by) < 0.25 * Math.hypot(c.vx, c.vy) * dt) {   // blocked: turn aside along the wall
      if (c.flee > 0) { const s = (Math.round(c.at) % 2) ? 1 : -1; [c.vx, c.vy] = [-c.vy * s, c.vx * s]; } else { c.vx = c.vy = 0; c.t = 0.6; }
    }
  }
}
function drawGlints(cx, cam) {
  const t = performance.now() / 1000, vw = view.width, vh = view.height;
  cx.save(); cx.translate(-Math.round(cam.x), -Math.round(cam.y)); cx.fillStyle = '#ffffff';
  for (const b of map.water || []) {
    const [x0, y0, x1, y1] = b.box; if (x1 < cam.x || y1 < cam.y || x0 > cam.x + vw || y0 > cam.y + vh) continue;
    const n = Math.min(14, Math.floor((x1 - x0) * (y1 - y0) / 16000));
    for (let i = 0; i < n; i++) {
      const h1 = Math.sin(i * 12.9898 + x0 * 0.0078 + y0 * 0.0233) * 43758.5453, h2 = Math.sin(i * 78.233 + x0 * 0.0131 + y0 * 0.0057) * 24634.6345;
      const fx = h1 - Math.floor(h1), fy = h2 - Math.floor(h2), x = x0 + 6 + fx * (x1 - x0 - 12), y = y0 + 6 + fy * (y1 - y0 - 12);
      const a = Math.pow(Math.max(0, Math.sin(t * 1.6 + fx * 40)), 6); if (a < 0.05 || !inWater(map, x, y)) continue;
      cx.globalAlpha = a * 0.8; cx.fillRect(Math.round(x) - 3, Math.round(y), 9, 3); cx.fillRect(Math.round(x), Math.round(y) - 3, 3, 9);
    }
  }
  cx.restore();
}
// ---- v0.13: the raft. Facing open water from the shore, the button pushes off; he then moves only on water, between screens too,
// and sailing into a shore steps him onto it.
let sailing = false;
const RAFT_IM = loadImage(LOOP + 'sprites/raft_sail.png');
const raftActor = { x: 0, y: 0, draw(c) { const im = RAFT_IM; if (!im.complete || !im.naturalWidth) return; const b = Math.sin(performance.now() / 300) * 1.5;
  c.drawImage(im, Math.round(this.x - im.width / 2), Math.round(this.y - im.height + 22 + b)); } };
function inPolyPt(x, y, p) { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; }
function inWater(m, x, y) { for (const b of m.water || []) { const bx = b.box; if (x < bx[0] || x > bx[2] || y < bx[1] || y > bx[3]) continue; if (inPolyPt(x, y, b.poly)) return true; } return false; }
const seaMaps = new WeakMap();
function seaMap(m) { let s = seaMaps.get(m); if (!s) { s = { blockers: m.blockers.filter(b => !m.water.includes(b)), water: [], walls: m.walls, size: m.size }; seaMaps.set(m, s); } return s; }
function launchPoint() {
  if (!state.raft || sailing || state.world !== 'overworld' || carried || !map || inWater(map, hero.x, hero.y)) return null;
  const fx = Math.cos(hero.face), fy = Math.sin(hero.face);
  for (let d = 14; d <= 64; d += 6) { const x = hero.x + fx * d, y = hero.y + fy * d; if (x < 10 || y < 10 || x > map.size - 10 || y > map.size - 10) return null;
    if (inWater(map, x, y) && inWater(map, x + fx * 16, y + fy * 16) && !kit.blocked(seaMap(map), x, y, hero.r)) return [x, y]; }
  return null;
}
function startSail(p) { sailing = true; hero.x = p[0]; hero.y = p[1]; hero.knock = null; puff(hero.x, hero.y + 6); if (!state.flags.has('sailed')) { state.flags.add('sailed'); say('You push the raft out onto the water. Sail into a shore to land.', 4); } }
function sailMove(dx, dy) {
  const ox = hero.x, oy = hero.y;
  kit.move(seaMap(map), hero, dx, dy);
  const out = hero.x < 0 || hero.y < 0 || hero.x >= map.size || hero.y >= map.size;
  if (out || inWater(map, hero.x, hero.y)) return;
  hero.x = ox; hero.y = oy;                                        // the raft stays on the water; a shore ahead is where he lands
  const l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
  for (let d = 12; d <= 36; d += 6) { const x = ox + ux * d, y = oy + uy * d;
    if (!inWater(map, x, y) && !kit.blocked(map, x, y, hero.r)) { hero.x = x; hero.y = y; sailing = false; puff(ox, oy + 6); return; } }
}
async function sailTravel() {
  const S = world.data.cellSize, c = world.data.cells[cell];
  const side = hero.x < 0 ? 'W' : hero.x >= S ? 'E' : hero.y < 0 ? 'N' : hero.y >= S ? 'S' : null;
  if (!side) return null;
  const clamp = () => { hero.x = Math.max(hero.r, Math.min(S - hero.r, hero.x)); hero.y = Math.max(hero.r, Math.min(S - hero.r, hero.y)); return null; };
  const next = c.neighbours[side]; if (!next) return clamp();
  const m = await world.cell(next);
  const x = side === 'W' ? hero.x + S : side === 'E' ? hero.x - S : hero.x, y = side === 'N' ? hero.y + S : side === 'S' ? hero.y - S : hero.y;
  const tx = Math.max(2, Math.min(S - 2, x)), ty = Math.max(2, Math.min(S - 2, y));
  if (!inWater(m, tx, ty) || kit.blocked(seaMap(m), x, y, hero.r)) return clamp();
  hero.x = x; hero.y = y; return { cell: next, map: m };
}
function startGrapple(o) { sfx('grapple');
  const tx = o.land[0], ty = o.land[1];
  grap = { fx: hero.x, fy: hero.y, tx, ty, px: o.x + o.w / 2, py: o.y + 14, t: 0, d: Math.max(0.25, Math.hypot(tx - hero.x, ty - hero.y) / 640), shot: 0.14 };
  hero.knock = null;
}
function updateGrapple(dt) {
  if (!grap) return false;
  grap.t += dt;
  if (grap.t > grap.shot) {
    const p = Math.min(1, (grap.t - grap.shot) / grap.d), e = p * p * (3 - 2 * p);
    hero.x = grap.fx + (grap.tx - grap.fx) * e; hero.y = grap.fy + (grap.ty - grap.fy) * e;
    if (p >= 1) { [hero.x, hero.y] = kit.freeNear(map, grap.tx, grap.ty, hero.r); grap = null; }
  }
  return true;
}
function drawRope(c, cam) {
  if (!grap) return;
  const p = Math.min(1, grap.t / grap.shot), hx = hero.x, hy = hero.y - 34, ex = hx + (grap.px - hx) * p, ey = hy + (grap.py - hy) * p;
  c.save(); c.translate(-Math.round(cam.x), -Math.round(cam.y)); c.lineCap = 'round';
  c.strokeStyle = '#3a2614'; c.lineWidth = 5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(ex, ey); c.stroke();
  c.strokeStyle = '#d6a764'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(hx, hy); c.lineTo(ex, ey); c.stroke();
  c.fillStyle = '#c8ced8'; c.beginPath(); c.arc(ex, ey, 5, 0, Math.PI * 2); c.fill(); c.restore();
}
function actionFor(o, n = nearNpc()) {
  if (carried) return 'Throw';
  if (!o && n) return 'Talk';
  if (!o && grappleTarget()) return 'Grapple';
  if (sailing) return 'Sail';
  if (!o && launchPoint()) return 'Sail';
  if (!o) return 'Sword';
  if (o.chest && !state.flags.has(o.id)) return 'Open';
  if (o.lock && state.keys > 0) return 'Open';
  if (o.seals) return 'Open';
  if (o.read) return 'Read';
  if (o.rest) return 'Rest';
  if (o.lift === 'light' || (o.lift === 'heavy' && state.gloves)) return 'Lift';
  return 'Sword';
}
const ITEMS = {
  key: { im: () => IM.key, give() { state.keys++; }, text: 'You found a small key! It opens a locked door in this dungeon.' },
  grapple: { im: () => IM.grapple, give() { state.grapple = true; }, text: 'You got the Grapple Line! Face a grapple post across a gap and press the button: the line pulls you over.' },
  royalguard: { im: () => IM.icon.royalguard, give() { state.owned.royalguard = (state.owned.royalguard || 0) + 1; state.billets.royal = (state.billets.royal || 0) + 1; },
    text: 'You got the Royal Guard Sword and a royal billet! Equip the sword in the Armory; the smith can use the billet.' },
  raft: { im: () => IM.raft, give() { state.raft = true; if (map) applyState(map); }, text: 'You got the raft! At the water’s edge, face the open water and press the button to sail. Sail into a shore to land.' },
  aquatic: { im: () => IM.icon.aquatic, give() { state.owned.aquatic = (state.owned.aquatic || 0) + 1; }, text: 'You found the Aquatic Blade! Open the Armory to see its card and equip it.' },
  amenoma: { im: () => IM.icon.amenoma, give() { state.owned.amenoma = (state.owned.amenoma || 0) + 1; }, text: 'You found Amenoma, a light, quick katana. Open the Armory to see its card and equip it.' },
  billet: { im: () => IM.billet.forest, give() { state.billets.forest = (state.billets.forest || 0) + 1; }, text: 'You found a forest billet! The village smith forges it into Kanshou and Bakuya, with battle experience and coins.' },
  knight: { im: () => IM.icon.knight, give() { state.owned.knight = (state.owned.knight || 0) + 1; }, text: "You found the Knight's Blade! Open the Armory to see its card and equip it." },
  gloves: { im: () => IM.gloves, give() { state.gloves = true; }, text: 'You got the Lift Gloves! Now you can pick up heavy rocks. Try the boulders beside you.' },
};
for (const k in BILLET) ITEMS['billet_' + k] = { im: () => IM.billet[k], give() { state.billets[k] = (state.billets[k] || 0) + 1; },
  text: `You found a ${BILLET[k].name}! The village smith forges billets from ${BILLET[k].where} into blades, with battle experience and coins.` };
ITEMS.billet_forest.text = ITEMS.billet.text;
// v0.12: swords found in chests (the Ninjato in the standing stones, Ramirez's Katana in the sea cave)
for (const id of ['ninjato', 'ramirez']) ITEMS[id] = { im: () => IM.icon[id], give() { state.owned[id] = (state.owned[id] || 0) + 1; },
  text: `You found the ${SW[id].name}! Open the Armory to see its card and equip it.` };
// v0.16: small purses of coins in the chests indoors
ITEMS.heart = { im: () => IM.hc, give() { state.maxHp += 2; state.hp = state.maxHp; }, text: 'You found a Heart Container! Your life grows by one heart.' };
IM.spyglass = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 48; const g = cv.getContext('2d');
  g.translate(24, 24); g.rotate(-0.6); g.fillStyle = '#3a2614'; g.fillRect(-19, -6, 38, 12);
  g.fillStyle = '#d7a43a'; g.fillRect(-18, -5, 14, 10); g.fillStyle = '#b8862a'; g.fillRect(-4, -4, 12, 8); g.fillStyle = '#e8c260'; g.fillRect(8, -3, 10, 6);
  g.fillStyle = '#fff3c4'; g.fillRect(-18, -5, 14, 2); g.fillStyle = '#9fd8ff'; g.fillRect(-19, -3, 2, 6);
  cv.complete = true; cv.naturalWidth = 48; return cv; })();   // a canvas draws like an image
ITEMS.spyglass = { im: () => IM.spyglass, give() { mapDirty = true; }, text: 'The watchman marked every dungeon you have not found on your map.' };
for (const n of [20, 30, 50, 100, 200]) ITEMS['coins' + n] = { im: () => IM.coin[0], give() { state.coins += n; }, text: `You found ${n} coins!` };
function doAction(o, n = nearNpc()) {
  const act = actionFor(o, n);
  if (act === 'Throw') return throwCarried();
  if (act === 'Talk') return talk(n);
  if (act === 'Grapple') return startGrapple(grappleTarget());
  if (act === 'Sail') { if (sailing) return; const p = launchPoint(); if (p) startSail(p); return; }
  if (act === 'Open' && o.chest) {
    if (o.guard && !state.flags.has(o.guard)) return say('The orcs guard this chest. Beat the camp first.', 3);   // v0.18.4: the camp chests by the C1 fire
    state.flags.add(o.id); setImage(o, o.openFile); const it = ITEMS[o.chest]; sfx(it ? 'item' : 'chest');
    if (it) { it.give(); holdItem = { im: it.im(), t: 1.3 }; say(it.text, 4.5); saveGame(); }
    return;
  }
  if (act === 'Open' && o.seals) return sealGate(o, true);
  if (act === 'Read') return say(o.read, 7);
  if (act === 'Rest') {   // v0.18.3: the campfire by the desert: rest to fill your hearts and save, once the camp is safe
    if (enemies.length) return say('You can’t rest with orcs about. Clear the camp first.', 3);
    state.hp = state.maxHp; sfx('item'); saveGame(); return say('You rest by the fire. Your hearts are full, and your journey is saved.', 4);
  }
  if (act === 'Open' && o.lock) return unlock(o);
  if (act === 'Lift') return liftObj(o);
  if (o?.lift === 'heavy') nag('This rock is too heavy to lift with bare hands.');
  if (o?.lock) nag('The door is locked. A small key would open it.');
  swingSword();
}
// ---- v0.11: the castle gate opens only with all three seals (woods, mountain, tide)
const SEALS = ['seal1', 'seal2', 'seal3'], sealCount = () => SEALS.filter(f => state.flags.has(f)).length;
function sealGate(o, pressed) {
  const n = sealCount();
  if (n < o.seals) return pressed ? say(`Three empty sockets are set into the gate. You have ${n} of the ${o.seals} seals.`, 3.5) : nag(`The castle gate is sealed. You have ${n} of the ${o.seals} seals.`);
  state.flags.add(o.gate); hideObj(map, o); sfx('seal'); sfx('door'); for (let i = 0; i < 4; i++) puff(o.x + 20 + i * 40, o.y + o.h - 10); shake = 0.4; saveGame();
  say('The three seals blaze in their sockets, and the castle gate grinds open.', 5);
}
// ---- v0.18: the throne room. A barrier ring surrounds the sleeping Orc King; only the Legendary Sword breaks it.
// Inside it, three sockets take the Woods, Mountain and Tide seals. When all three are set, the king wakes and the fight starts.
let throne = null;
const SOCK = [['seal1', 'Woods Seal', -125, 60], ['seal2', 'Mountain Seal', 0, 118], ['seal3', 'Tide Seal', 125, 60]];
const SEAL_IM = { seal1: loadImage(LOOP + 'sprites/seal1.png'), seal2: loadImage(LOOP + 'sprites/seal2.png'), seal3: loadImage(LOOP + 'sprites/seal3.png') };
function setupThrone() {
  throne = null;
  const k = enemies.find(e => e.boss?.style === 'king'); if (!k) return;
  const cx = k.x, cy = k.y + 30;
  throne = { cx, cy, R: 180, socks: SOCK.map(([f, name, dx, dy], i) => ({ f, name, i, x: cx + dx, y: cy + dy,
    draw(c) {
      const set = state.flags.has('sock' + (this.i + 1));
      c.save(); c.fillStyle = '#3c3a44'; c.beginPath(); c.ellipse(this.x, this.y, 22, 10, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#6b6878'; c.fillRect(this.x - 14, this.y - 26, 28, 24); c.fillStyle = '#8d8a9c'; c.beginPath(); c.ellipse(this.x, this.y - 26, 16, 7, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#26242c'; c.beginPath(); c.ellipse(this.x, this.y - 26, 9, 4, 0, 0, Math.PI * 2); c.fill();
      const im = SEAL_IM[this.f];
      if (set && im.complete && im.naturalWidth) { c.globalAlpha = 0.5 + 0.2 * Math.sin(performance.now() / 200); c.fillStyle = '#fff3b0'; c.beginPath(); c.arc(this.x, this.y - 44, 22, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; c.drawImage(im, this.x - 18, this.y - 62, 36, 36); }
      c.restore();
    } })),
    dome: { y: cy + 180 * 0.8 + 1, draw(c) {
      if (state.flags.has('barrier')) return;
      const T = performance.now() / 1000, R = throne.R; c.save();
      const g = c.createRadialGradient(throne.cx, throne.cy - 60, 20, throne.cx, throne.cy - 40, R * 1.2);
      g.addColorStop(0, 'rgba(190,210,255,0.05)'); g.addColorStop(0.8, 'rgba(150,180,255,0.16)'); g.addColorStop(1, 'rgba(200,220,255,0.32)');
      c.fillStyle = g; c.beginPath(); c.ellipse(throne.cx, throne.cy, R, R * 1.15, 0, Math.PI, Math.PI * 2); c.ellipse(throne.cx, throne.cy, R, R * 0.8, 0, 0, Math.PI); c.fill();
      c.lineWidth = 3; c.strokeStyle = `rgba(210,225,255,${0.45 + 0.2 * Math.sin(T * 3)})`;
      c.beginPath(); c.ellipse(throne.cx, throne.cy, R, R * 0.8, 0, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.ellipse(throne.cx, throne.cy, R, R * 1.15, 0, Math.PI, Math.PI * 2); c.stroke();
      c.fillStyle = '#eef4ff'; for (let i = 0; i < 14; i++) { const a = T * 0.6 + i * 0.45, rr = R * (0.55 + 0.45 * ((i * 37) % 10) / 10);
        c.globalAlpha = 0.4 + 0.4 * Math.sin(T * 4 + i); c.fillRect(throne.cx + Math.cos(a) * rr, throne.cy - Math.abs(Math.sin(a)) * rr * 0.9, 3, 3); }
      c.restore();
    } } };
}
function breakBarrier(a) {
  if (state.equipped !== 'legendary') {
    const d = Math.hypot(a.x - throne.cx, a.y - throne.cy) || 1; hero.knock = { x: (a.x - throne.cx) / d * 280, y: (a.y - throne.cy) / d * 280, t: 0.14 };
    sparks.push({ x: a.x + Math.cos(a.face) * 36, y: a.y - 26 + Math.sin(a.face) * 20, t: 0 });
    return say('Your blade glances off the barrier. Only the Legendary Sword could cut through it.', 3);
  }
  state.flags.add('barrier'); shake = 0.6; saveGame(); sfx('shatter'); sfx('boss');
  for (let i = 0; i < 12; i++) { const ang = i / 12 * Math.PI * 2; puff(throne.cx + Math.cos(ang) * throne.R, throne.cy + Math.sin(ang) * throne.R * 0.8); }
  say('The Legendary Sword cuts the barrier, and it shatters like glass. Three empty sockets stand around the throne.', 5);
}
function updateThrone() {
  if (!throne || state.world !== 'keep') return;
  if (!state.flags.has('barrier')) {
    const dx = hero.x - throne.cx, dy = hero.y - throne.cy, q = Math.hypot(dx / throne.R, dy / (throne.R * 0.8));
    if (q < 1) { const k = 1.01 / Math.max(q, 0.05); hero.x = throne.cx + dx * k; hero.y = throne.cy + dy * k; nag('A shimmering barrier surrounds the throne. A strong enough blade might break it.'); }
    return;
  }
  if (state.flags.has('king_awake')) return;
  for (const s of throne.socks) {
    if (state.flags.has('sock' + (s.i + 1)) || Math.hypot(hero.x - s.x, hero.y - s.y) > 40) continue;
    if (!state.flags.has(s.f)) { nag(`An empty stone socket, shaped for the ${s.name}.`); continue; }
    state.flags.add('sock' + (s.i + 1)); puff(s.x, s.y - 30); sfx('seal');
    const n = [1, 2, 3].filter(i => state.flags.has('sock' + i)).length;
    if (n < 3) say(`You set the ${s.name} in its socket. ${n} of 3.`, 3);
    else { state.flags.add('king_awake'); shake = 0.6; say('The three seals blaze. The ward around the Orc King breaks, and he rises from his throne!', 4.5); }
    saveGame();
  }
}
function throneActors() { return throne && state.world === 'keep' ? [...throne.socks, throne.dome] : []; }
function unlock(o) { sfx('door'); state.keys--; state.flags.add(o.lock); hideObj(map, o); puff(o.x + o.w / 2, o.y + o.h - 10); say('You unlocked the door with the small key.'); }

// ---- doorways between worlds (the Deep Woods door and the Hollow's way out), with a quick fade to black
let fade = null;
function startWarp(to, text) { if (fade) return; sfx('door'); fade = { t: 0, to, text, switched: false, loaded: -1 }; }
async function enterWorld(to) {
  sailing = false;
  if (!worlds[to.world]) worlds[to.world] = await kit.loadWorld(to.world === 'overworld' ? WORLD : (DUNGEONS[to.world] ? DUNGEONS[to.world].kit : kitBase[to.world]) + (DUNGEONS[to.world]?.wfile || 'world.json'), kitBase[to.world]);
  state.world = to.world; world = worlds[to.world]; cell = to.cell; map = await world.cell(cell);
  enterRoom();
  if (to.x === undefined) [hero.x, hero.y] = kit.freeNear(map, map.size / 2, map.size / 2, hero.r);
  else [hero.x, hero.y] = kit.freeNear(map, to.x, to.y, hero.r);
  hero.face = to.face === 'N' ? -Math.PI / 2 : Math.PI / 2; hero.knock = null;
}
function updateFade(dt) {
  if (!fade) return 0;
  fade.t += dt;
  if (!fade.switched && fade.t >= 0.28) { fade.switched = true; enterWorld(fade.to).then(() => { fade.loaded = fade.t; if (fade.text) say(fade.text); }).catch(e => { fade = null; throw e; }); }
  if (fade.loaded >= 0) { const a = 1 - (fade.t - fade.loaded) / 0.28; if (a <= 0) { fade = null; return 0; } return a; }
  return Math.min(1, fade.t / 0.28);
}
function checkWarps(dx, dy) {
  for (const w of map.data.warps || []) {
    if (hero.x < w.x || hero.x > w.x + w.w || hero.y < w.y || hero.y > w.y + w.h) continue;
    if (w.need && !state.flags.has(w.need)) continue;
    if (w.dir === 'any' || (w.dir === 'N' && dy < 0) || (w.dir === 'S' && dy > 0)) {
      if (w.to.world === 'inside' && state.world === 'overworld') outsideCell = cell;
      const dn = DUNGEONS[w.to.world], first = dn && !state.flags.has('visited_' + w.to.world);
      if (first) state.flags.add('visited_' + w.to.world);
      startWarp(w.to, first ? dn.first : w.text || null);
    }
  }
}
// Every time the hero arrives on a screen: put opened, cut and lifted things right, reset blocks and monsters, clear dropped hearts.
function enterRoom() {
  if (map) map._orb = 0;
  pickups = []; shots = []; applyState(map); setupBlocks(map); setupEnemies(map); setupThrone(); setupNpcs(map); setupCritters(map); setupFires(map); thrown = []; offer = null; state.visited.add(state.world + ':' + cell);
  const sk = 'seen:' + (state.world === 'overworld' || state.world === 'hollow' ? '' : state.world + ':') + cell;
  if (map.data.title && !state.flags.has(sk)) { state.flags.add(sk); say(map.data.title + '.', 3); }
}
// Eight-direction touch D-pad, compatible with portrait and landscape. Slide without lifting to turn.
const touchpad = document.getElementById('touchpad');
const thumb = touchpad.querySelector('.thumb');
let touchVector = {x:0,y:0}, activePointer = null;
function moveTouch(e) {
  const rect = touchpad.getBoundingClientRect();
  const x = e.clientX-(rect.left+rect.width/2), y=e.clientY-(rect.top+rect.height/2);
  const radius = Math.min(rect.width,rect.height)*0.38;
  const dist = Math.hypot(x,y);
  if(dist<13){touchVector={x:0,y:0};touchRun=false;thumb.style.translate='0 0';return;}
  touchRun=radius>0&&dist>=radius*0.92;
  const angle = Math.atan2(y,x), octant = Math.round(angle/(Math.PI/4));
  touchVector={x:Math.round(Math.cos(octant*Math.PI/4)),y:Math.round(Math.sin(octant*Math.PI/4))};
  const scale = Math.min(dist,radius)/Math.max(dist,1);
  thumb.style.translate=(x*scale*0.55)+'px '+(y*scale*0.55)+'px';
}
function stopTouch(){activePointer=null;touchVector={x:0,y:0};touchRun=false;thumb.style.translate='0 0';}
touchpad.addEventListener('pointerdown',e=>{if(activePointer!==null)return;activePointer=e.pointerId;touchpad.setPointerCapture(e.pointerId);moveTouch(e);e.preventDefault();});
touchpad.addEventListener('pointermove',e=>{if(e.pointerId===activePointer){moveTouch(e);e.preventDefault();}});
for(const eventName of ['pointerup','pointercancel','lostpointercapture']) touchpad.addEventListener(eventName,e=>{if(e.pointerId===activePointer)stopTouch();});
addEventListener('blur',stopTouch);


// The actor: feet at (x, y), body radius r. draw() is called at the right depth by drawMap.
// v0.8.1: the hero is the green level-2 swordsman (Craftpix free pack, recoloured), packed into one combined sheet.
// Each cell is 144 px (a 48 px frame drawn 3x); drawn at 0.8 with smoothing he stands about 62 px tall.
const HERO_SHEET=lsprite('hero_swordsman'),HC=144,HS=0.8,HFOOT=105,HCX=72,HURT_T=0.4,GUARD_FRAME=1;
const HA={idle:{row:0,n:12,fps:8},walk:{row:4,n:6,fps:10},run:{row:8,n:8,fps:19},attack:{row:12,n:8},walkAttack:{row:16,n:6},runAttack:{row:20,n:8},hurt:{row:24,n:5},guardFlash:{row:28},shadow:{row:29}};
const DIR4=[['right',0],['down',Math.PI/2],['left',Math.PI],['up',-Math.PI/2]],DROW={down:0,left:1,right:2,up:3};
let guardHeld=false,touchRun=false;
const hero={x:627,y:627,r:8,face:Math.PI/2,speed:190,moving:false,running:false,guarding:false,animTime:0,inv:0,knock:null,hurtT:0,flashT:0,blockT:0,blocks:0,d4:'down',
 // four facings; on a diagonal he keeps the one he already had, so he does not flicker
 dir4(){
  const keep=DIR4.find(([n])=>n===this.d4);
  if(!keep||Math.abs(angleTo(this.face,keep[1]))>Math.PI/4+0.01){let best=DIR4[0];for(const d of DIR4)if(Math.abs(angleTo(this.face,d[1]))<Math.abs(angleTo(this.face,best[1])))best=d;this.d4=best[0];}
  return this.d4;
 },
 frame(){
  const r=DROW[this.dir4()];
  if(this.hurtT>0){const a=HA.hurt;return [Math.min(a.n-1,Math.floor((1-this.hurtT/HURT_T)*a.n)),a.row+r];}
  if(this.guarding)return this.flashT>0?[r,HA.guardFlash.row]:[GUARD_FRAME,HA.attack.row+r];
  if(attackTime>0){const a=HA[this.moving?(this.running?'runAttack':'walkAttack'):'attack'];return [Math.min(a.n-1,Math.floor((1-attackTime/attackLen)*a.n)),a.row+r];}
  const a=HA[this.moving?(this.running?'run':'walk'):'idle'];
  return [Math.floor(this.animTime*a.fps)%a.n,a.row+r];
 },
 draw(c){
  if(this.inv>0&&this.hurtT<=0&&Math.floor(this.inv*14)%2)return;      // blinks after the get-hit animation
  const im=HERO_SHEET;
  if(im?.complete&&im.naturalWidth){
   const s=HC*HS,ox=Math.round(this.x-HCX*HS),oy=Math.round(this.y+3-HFOOT*HS),[col,row]=this.frame();   // feet at y+3, as before
   c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.globalAlpha=.6;c.drawImage(im,0,HA.shadow.row*HC,HC,HC,ox,oy,s,s);c.globalAlpha=1;
   c.drawImage(im,col*HC,row*HC,HC,HC,ox,oy,s,s);
   c.restore();
   drawSword(c,this);
  }
  // a pot or rock held over the head, or a treasure just taken from a chest
  if(carried){const s=carried.heavy?0.62:0.85,w=carried.w*s,h=carried.h*s;c.drawImage(carried.im,Math.round(this.x-w/2),Math.round(this.y-54-h),w,h);}
  if(holdItem&&holdItem.im.complete&&holdItem.im.naturalWidth)c.drawImage(holdItem.im,Math.round(this.x-24),Math.round(this.y-112));
 }};
// SHIELD button (touch) or K: hold to guard
{const g=document.getElementById('guard');let gp=null;
 const off=()=>{gp=null;guardHeld=false;g.classList.remove('on');};
 g.addEventListener('pointerdown',e=>{e.preventDefault();gp=e.pointerId;try{g.setPointerCapture(e.pointerId);}catch(_){}guardHeld=true;g.classList.add('on');});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])g.addEventListener(n,e=>{if(e.pointerId===gp)off();});
 addEventListener('blur',off);}

// ---- v0.8: the Armory. Pick a sword to see its card; equip any sword you own. Opened with the ARMORY button or I.
const armoryEl = document.getElementById('armory');
let armoryOpen = false, armorySel = 'soldier', resetArm = false, armoryPop = false;
document.getElementById('armoryBtn').addEventListener('click', e => { e.preventDefault(); toggleArmory(); });
function toggleArmory(open = !armoryOpen) {
  if (panelOpen) return;
  armoryOpen = open; resetArm = false; armoryPop = false;
  if (open) { keys.clear(); stopTouch(); actionQueued = false; armorySel = state.equipped; renderArmory(); armoryEl.classList.add('open'); SWORDS.forEach(x => cardPic(x.id)); }
  else { armoryEl.classList.remove('open'); actionQueued = false; }
}
function slotTag(s) {
  const n = state.owned[s.id] || 0;
  if (s.locked) return 'Locked';
  if (!n) return 'Not found yet';
  if (state.equipped === s.id) return 'Equipped';
  return n > 1 ? `Owned · ${n - 1} spare` : 'Owned';
}
// v0.18.4: the big card opens only once its picture has loaded (before, the first tap showed the text box alone, then the card).
// All cards start loading when the Armory opens; a tap waits for its own card, at most 2.5 s.
const cardPics = {};
function cardPic(id) {
  if (!cardPics[id]) { const im = new Image(); im.src = `${LOOP}cards/${id}.jpg`;
    cardPics[id] = { im, ready: (im.decode ? im.decode() : new Promise((ok, no) => { im.onload = ok; im.onerror = no; })).then(() => im, () => im) }; }
  return cardPics[id];
}
function cardSize(id) { const im = cardPics[id]?.im; return im && im.naturalWidth ? ` width="${im.naturalWidth}" height="${im.naturalHeight}"` : ''; }
function openCard(id) {
  const c = cardPic(id); let done = false;
  const show = () => { if (done) return; done = true; if (!armoryOpen || armorySel !== id) return; armoryPop = true; renderArmory(); };
  if (c.im.complete && c.im.naturalWidth) return show();
  armoryEl.querySelectorAll('.slot').forEach(el => el.classList.toggle('sel', el.dataset.id === id));
  c.ready.then(show); setTimeout(show, 2500);
}
function renderArmory() {
  const s = SW[armorySel], n = state.owned[s.id] || 0, have = n > 0 && !s.locked;
  const slots = SWORDS.map(x => { const own = (state.owned[x.id] || 0) > 0 && !x.locked;
    return `<button class="slot${own ? '' : ' dim'}${x.id === armorySel ? ' sel' : ''}${state.equipped === x.id ? ' eq' : ''}" data-act="sel" data-id="${x.id}" type="button">` +
      `<img class="th" src="${LOOP}cards/${x.id}_thumb.jpg" alt="">${own ? '' : `<span class="q">${x.locked ? '🔒' : '?'}</span>`}` +
      `<div class="nm">${x.name}</div><div class="tag">${slotTag(x)}</div></button>`; }).join('');
  const st = armoryEl.scrollTop;
  armoryEl.innerHTML = `<div class="top"><h2>Armory</h2><span class="purse"><img src="${LOOP}sprites/coin_0.png" alt="Coins">${state.coins}` +
    ` &nbsp;XP ${state.xp}` + `</span><button data-act="close" type="button">Close</button></div>` +
    `<div class="wrap"><div class="grid">${slots}</div></div>` +
    (armoryPop ? `<div class="pop"><div class="popbox" role="dialog" aria-label="${s.name}"><button class="x" data-act="unpop" type="button" aria-label="Close card">✕</button><img class="card${have ? '' : ' dim'}" src="${LOOP}cards/${s.id}.jpg"${cardSize(s.id)} alt="${s.name} card">` +
    `<div class="info"><b>${s.name}</b> · ${slotTag(s)}<br>${s.how}${s.ability ? `<br><b>Special ability:</b> ${s.ability}` : ''}` +
    (have ? `<div class="row"><button data-act="equip" type="button"${state.equipped !== s.id ? '' : ' disabled'}>${state.equipped === s.id ? 'Equipped' : 'Equip'}</button></div>` : '') +
    `<div class="note">Damage ${s.dmg} · ${s.cd <= 0.3 ? 'fast' : s.cd >= 0.48 ? 'slow' : 'steady'} swings${s.forge ? ` · forged from ${s.forge.all ? 'one billet of every region' : 'a ' + BILLET[s.forge.billet].name}` : ''}</div></div></div></div>` : '') +
    `<div class="foot"><span>Your progress saves in this browser.</span><button data-act="reset" type="button">${resetArm ? 'Tap again to erase your save' : 'Reset save'}</button></div>`;
  armoryEl.scrollTop = st;
}
armoryEl.addEventListener('click', e => {
  if (e.target.classList.contains('pop')) { armoryPop = false; return renderArmory(); }   // a tap on the dark space around the card closes it
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act;
  if (act === 'close') return toggleArmory(false);
  if (act === 'unpop') { armoryPop = false; return renderArmory(); }
  if (act === 'sel') { armorySel = b.dataset.id; resetArm = false; return openCard(armorySel); }
  if (act === 'equip') { const s = SW[armorySel]; if ((state.owned[s.id] || 0) > 0 && !s.locked) { state.equipped = s.id; saveGame(); if (map) applyState(map); say(`You equipped the ${s.name}.`, 2.5); } return renderArmory(); }
  if (act === 'reset') { if (resetArm) return resetSave(); resetArm = true; return renderArmory(); }
});

(async () => {
  hud.textContent='Loading world definition…';
  const worldTimeout=setTimeout(()=>{hud.textContent='World loading is taking too long. Check network or refresh.\\n'+new URL(WORLD,location.href).href;},12000);
  worlds.overworld = world = await kit.loadWorld(WORLD, KIT);
  clearTimeout(worldTimeout);
  hud.textContent='Loading the first screen…';
  const home = Object.keys(world.data.cells)[0]; homeCell = home;
  const loaded = loadGame();
  cell = home; map = await world.cell(cell);
  // Warm all neighboring maps without blocking play. world.cell caches in-flight and completed loads.
  function preloadNeighbors(fromCell) {
    const neighbors = Object.values(world.data.cells[fromCell]?.neighbours || {}).filter(Boolean);
    for (const next of neighbors) world.cell(next).catch(err => console.warn('Neighbor preload failed:', next, err));
  }
  // Avoid concurrent map decoding on memory-constrained mobile devices.
  if(!matchMedia('(pointer:coarse)').matches) preloadNeighbors(cell);
  enterRoom();
  [hero.x, hero.y] = kit.freeNear(map, map.size / 2, map.size / 2, hero.r);
  if (loaded) say('Welcome back. Your swords, coins and progress were saved in this browser.', 4);
  else if (!state.flags.has('intro')) { state.flags.add('intro'); say('Welcome to the village. The smith, the dojo master and the merchant are here, and the elder by the fountain knows the way. Press MAP to see where you have been.', 6.5); }
  let last = performance.now(), busy = false;
  async function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (armoryOpen || panelOpen) { if (panelOpen === 'map') drawMapCanvas(); requestAnimationFrame(frame); return; }          // the game waits while the Armory is open
    if ((saveT += dt) >= 1) { saveT = 0; saveGame(); } pickMusic();
    attackTime=Math.max(0,attackTime-dt);attackCooldown=Math.max(0,attackCooldown-dt);
    hero.inv=Math.max(0,hero.inv-dt); nagT=Math.max(0,nagT-dt);
    hero.hurtT=Math.max(0,hero.hurtT-dt); hero.flashT=Math.max(0,hero.flashT-dt); hero.blockT=Math.max(0,hero.blockT-dt);
    if (msgT > 0 && (msgT -= dt) <= 0) msgBox.style.display = 'none';
    if (holdItem && (holdItem.t -= dt) <= 0) holdItem = null;
    const fadeA = updateFade(dt), flying = updateGrapple(dt), frozen = !!fade || !!holdItem || flying || !!screenOpen;
    if (attackTime > 0) swordHits(cell, map, hero);
    let dx = 0, dy = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) dx--; if (keys.has('ArrowRight') || keys.has('d')) dx++;
    if (keys.has('ArrowUp') || keys.has('w')) dy--; if (keys.has('ArrowDown') || keys.has('s')) dy++;
    dx += touchVector.x; dy += touchVector.y;
    dx=Math.max(-1,Math.min(1,dx)); dy=Math.max(-1,Math.min(1,dy));
    if (frozen) dx = dy = 0;
    const front = frozen ? null : facingObject(), npc = frozen || front ? null : nearNpc(), act = actionFor(front, npc);
    if (!npc) offer = null;
    if (actionQueued) { actionQueued = false; if (!frozen) doAction(front, npc); }
    hero.guarding=(keys.has('k')||guardHeld)&&!carried&&!frozen&&attackTime<=0;
    hero.running=(keys.has('Shift')||touchRun)&&!carried&&!hero.guarding;
    const wasMoving=hero.moving; hero.moving=!!(dx||dy)&&!hero.knock;
    if(hero.moving!==wasMoving)hero.animTime=0; hero.animTime+=dt;
    if (flying) { /* the Grapple Line carries him; posts never sit across a screen edge */ }
    else if (hero.knock && !busy) { kit.move(map, hero, hero.knock.x * dt, hero.knock.y * dt); if ((hero.knock.t -= dt) <= 0) hero.knock = null; }
    else if ((dx || dy) && !busy) {
      const len = Math.hypot(dx, dy);
      if (!hero.guarding) hero.face = Math.atan2(dy, dx);                     // guarding: he keeps facing the way he blocks
      const sp = hero.speed * (carried ? 0.8 : hero.guarding ? 0.45 : hero.running ? 2.175 : 1)   /* v0.17.1: running 50% faster (was 1.45) */ * (sw().ab === 'dual' ? 1.2 : 1);
      if (sailing) {
        sailMove(dx / len * hero.speed * 1.3 * dt, dy / len * hero.speed * 1.3 * dt);
        const t = sailing ? await (busy = true, sailTravel()) : await (busy = true, kit.travel(world, cell, hero)); busy = false;
        if (t) { cell = t.cell; map = t.map; enterRoom(); }
      } else {
      kit.move(map, hero, dx / len * sp * dt, dy / len * sp * dt);
      if ((hero.stepD = (hero.stepD || 0) + sp * dt) > (hero.running ? 62 : 40)) { hero.stepD = 0; sfx(hero.running ? 'run' : 'step'); }
      if (front?.lock && state.keys > 0) unlock(front);                      // walking into a locked door with a key opens it
      else if (front?.lock) nag('The door is locked. A small key would open it.');
      else if (front?.seals) sealGate(front, false);
      else if (front?.gate) nag('Iron bars block this doorway.');
      checkWarps(dx, dy);
      const t = await (busy = true, kit.travel(world, cell, hero)); busy = false;     // crossed an edge? then we are in the neighbour map now
      if (t) { cell = t.cell; map = t.map; enterRoom(); if(!matchMedia('(pointer:coarse)').matches) preloadNeighbors(cell); }
      }
    }
    if (!fade) { updateBlocks(dt, frozen ? 0 : dx, frozen ? 0 : dy); updateEnemies(dt); updateShots(dt); updateThrone(); updateGusts(dt); updateCritters(dt); updateNpcs(dt); updateThorns(); }
    updateThrown(dt);
    for (const p of pickups) { p.t += dt; if (!frozen && Math.hypot(p.x - hero.x, p.y - hero.y) < 30) { p.got = true; collect(p); } }
    pickups = pickups.filter(p => !p.got && (p.keep || p.t < (p.kind === 'coin' ? 14 : 10)));
    updateStatus(act === 'Sword' ? '' : act);
    setActIcon(document.getElementById('attack'), act);
    // camera: the hero in the middle, clamped to the map
    const viewportWidth = view.clientWidth || document.documentElement.clientWidth || innerWidth;
    const viewportHeight = view.clientHeight || document.documentElement.clientHeight || innerHeight;
    const zoom = zoomFor(viewportWidth, viewportHeight, map.size);
    const targetWidth = Math.min(map.size, Math.ceil(viewportWidth / zoom)), targetHeight = Math.min(map.size, Math.ceil(viewportHeight / zoom));
    if(view.width!==targetWidth || view.height!==targetHeight){view.width=targetWidth;view.height=targetHeight;}
    const cam = { x: Math.max(0, Math.min(map.size - view.width, hero.x - view.width / 2)), y: Math.max(0, Math.min(map.size - view.height, hero.y - view.height / 2)) };
    if (shake > 0) { shake = Math.max(0, shake - dt); cam.x += (Math.random() - 0.5) * 10 * shake / 0.35; cam.y += (Math.random() - 0.5) * 10 * shake / 0.35; }
    if (view.width >= map.size) cam.x = (map.size - view.width) / 2;
    if (view.height >= map.size) cam.y = (map.size - view.height) / 2;
    ctx.fillStyle = '#0d0e11'; ctx.fillRect(0, 0, view.width, view.height);
    if (sailing) { raftActor.x = hero.x; raftActor.y = hero.y - 0.5; }
    const actors = [hero, ...(sailing ? [raftActor] : []), ...blocks, ...corpses, ...enemies, ...pickups, ...thrown, ...npcs, ...critters, ...fires, ...shots, ...throneActors()];
    kit.drawMap(ctx, map, cam, actors);
    drawGlints(ctx, cam);
    drawLeaves(ctx, cam, dt);
    drawFx(ctx, cam, dt);
    drawRope(ctx, cam);
    drawStatus(ctx, cam, dt);
    drawGloom(ctx, map, cam, dt);
    if (showCol) kit.drawCollision(ctx, map, cam);
    drawBossBar(ctx);
    if (fadeA > 0) { ctx.fillStyle = `rgba(0,0,0,${fadeA.toFixed(3)})`; ctx.fillRect(0, 0, view.width, view.height); }
    hud.textContent = `LINK'S ADVENTURE | ${DUNGEONS[state.world]?.name || (state.world === 'inside' ? (map?.data.title || 'Indoors').toUpperCase() : 'OVERWORLD')}
cell ${cell}  (${Math.round(hero.x)}, ${Math.round(hero.y)})  world ${state.world}
Move: WASD / arrows / D-pad   |   Run: Shift or push the D-pad to its edge   |   Block: hold K / SHIELD   |   Sword, lift, open, talk, throw: Space / J / touch   |   I: Armory   |   T: touch controls
M or P: map   |   The village has the forge, the dojo and the merchant. North: the outpost, then the thorn hedge into the Deep Woods and the Hollow`;
    requestAnimationFrame(frame);
  }
  hud.hidden = true;   // playing: only the title strip shows (the box comes back for errors)
  let skipTitle = /[?&]v=test\b/.test(location.search); try { if (sessionStorage.getItem('la-skip-title')) { sessionStorage.removeItem('la-skip-title'); skipTitle = true; } } catch (e) {}
  if (!skipTitle) showTitle(loaded);
  requestAnimationFrame(frame);
})().catch(e => { hud.hidden = false; hud.textContent = 'Could not start: ' + e.message + '\\nRun START_WINDOWS.bat (or serve this folder over HTTP).'; console.error(e); });
