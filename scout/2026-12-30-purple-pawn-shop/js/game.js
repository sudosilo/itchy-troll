// PURPLE PHONE EDIT
import * as V from './scene.js';
import { fromSTL, toSTL, loadSolid, build } from './solid.js';
import { MODELS, CATS } from './models.js';
import * as G from './rules.js';
import { bench } from './bench.js';

const VERSION = 'v1', KEY = 'pawnshop-save-1';
const $ = id => document.getElementById(id), P = $('panel');
export const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');
const pick = a => a[Math.random() * a.length | 0];

let S = G.newGame(), files = new Map(), tab = 'shop', cur = null, who = '', busy = false, sound = true;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && o.v === 1) S = { ...S, ...o }; } catch { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } };
// The one rule: a model is in the game only when its solid file is loaded.
export const models = () => [...MODELS, ...S.custom].filter(m => files.has(m.id));
const M = id => models().find(m => m.id === id);
const geo = id => { const m = M(id); return m && { g: files.get(id).g, up: m.up }; };

/* sound */
let ac; const beep = (f, t = 0, d = .12, type = 'triangle', v = .12) => {
  if (!sound) return; try { ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d); } catch { }
};
const sfx = { bell: () => { beep(1320, 0, .4, 'sine'); beep(1050, .12, .5, 'sine'); }, cash: () => { beep(880); beep(1320, .07); beep(1760, .14, .25); }, no: () => { beep(200, 0, .18, 'square', .05); beep(150, .13, .25, 'square', .05); }, tick: () => beep(600, 0, .04, 'triangle', .05) };
$('mute').onclick = () => { sound = !sound; $('mute').textContent = sound ? 'Sound on' : 'Sound off'; };

let tt; export function toast(t) { const e = $('toast'); e.textContent = t; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 2600); }
function tags(...a) { $('tag').innerHTML = a.filter(Boolean).map(t => `<span>${esc(t)}</span>`).join(''); }
function hud() {
  $('cash').textContent = money(S.cash); $('day').textContent = 'Day ' + S.day; $('count').textContent = models().length;
  $('left').textContent = S.open ? S.left + (cur ? 1 : 0) + ' to go' : 'closed';
}
const shelves = () => V.setShelves(S.slots, S.stock, geo);
const stockCol = () => S.stock.length + ' of ' + S.slots;

/* print files */
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`; };
export async function giveFile(name, buf) {
  const filename = `pawnshop-${VERSION}-${name}-${stamp()}.stl`, data = new Blob([buf], { type: 'model/stl' });
  if (window.claude?.use) {
    const d = await window.claude.use('downloads'); if (!d) return toast('This preview cannot save files.');
    try { await d.save({ filename, data }); toast('Print file saved.'); } catch { toast('The file was not saved.'); } return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('Print file saved.');
}

/* loading */
async function loadModel(m) {
  try {
    if (S.custom.includes(m)) throw 0; // bench models live in the save, not in the stl folder
    const r = await fetch(`./stl/${m.id}.stl`); if (!r.ok) throw 0; const buf = await r.arrayBuffer(), b = fromSTL(buf);
    files.set(m.id, { g: V.geometry(b), buf, size: b.size, tris: b.tris });
  } catch { if (m.parts) try { await loadSolid(); addSolid(m, build(m.parts)); } catch { } }
}
export function addSolid(m, b) { files.set(m.id, { g: V.geometry(b), buf: toSTL(b), size: b.size, tris: b.tris }); V.dropThumb(m.id); }
export function addCustom(m, b) {
  const old = S.custom.findIndex(c => c.id === m.id); addSolid(m, b);
  if (old >= 0) S.custom[old] = m; else { S.custom.push(m); S.fresh[m.id] = S.day; } S.got[m.id] = 1; save(); hud(); shelves(); return old < 0;
}

/* counter */
const face = c => `<span class="pat" role="img" aria-label="patience ${c.pat}">${Array.from({ length: 4 }, (_, i) => `<i class="${i < c.pat ? '' : 'off'}"></i>`).join('')}</span>`;
const facts = (m, cond, v, extra = '') => `<div class="facts"><span><b>${esc(m.name)}</b></span><span>${G.GRADES[cond]}</span><span>${esc(m.cat)}</span><span>Goes for about <b>${money(v)}</b></span>${extra}</div>`;
const SELL = ['My cousin says this is rare. My cousin sells mattresses.', 'It fell out of a storage unit. Legally.', 'I need the space. And the money. Mostly the money.', 'It was like this when I inherited it.', 'It has never been dropped more than twice.', 'My wife said it or me.'];
const BUY = ['I have been looking at that thing through the window.', 'I need it for a wedding. Long story.', 'My old one was eaten by a goat.', 'That would look great in the van.', 'I collect these. I have none so far.', 'Is that thing haunted? I will pay extra. No I will not.'];
const PAWN = ['I just need gas money until Friday.', 'Hold this for me. Do not get attached.', 'I will be back for it. I always say that.', 'Rent is due and so is my luck.'];
const LOWBALL = ['Come on. Closer to', 'I have bills. How about', 'You are killing me. Say'], HIGH = ['Too rich for me. I could do', 'I have eyes and a wallet. Try', 'The best I have is'];

function drawShop() {
  V.showShop(); hud();
  if (!S.open) return drawClosed();
  tags(S.hot && 'Hot today: ' + S.hot, S.cold && 'Slow today: ' + S.cold, 'Shelf ' + stockCol());
  if (busy || !cur) { P.innerHTML = '<h2>Next in line</h2><p>The door is swinging open.</p>'; return; }
  drawVisit();
}
function drawVisit(line) {
  const c = cur; let h = `<p class="say">${esc(line || c.line)}</p>`;
  if (c.kind === 'seller' || c.kind === 'buyer') {
    const s = c.kind === 'seller', full = s && S.stock.length >= S.slots; c.max2 = s ? Math.max(c.ask, c.v) : Math.round(c.v * 1.8); c.n ??= s ? Math.round(c.ask * .6) : c.v; c.n = Math.min(c.n, c.max2);
    h = `<h2>${esc(who)} ${s ? 'is selling' : 'is buying'}</h2>` + h + facts(c.m, s ? c.cond : c.item.cond, c.v, s ? '' : `<span>You paid <b>${money(c.item.paid)}</b></span>`)
      + `<div class="facts"><span>${s ? 'Asking' : 'Offering'} <b>${money(s ? c.ask : c.bid)}</b></span><span>Patience ${face(c)}</span></div>`
      + `<div class="row"><button class="nudge" data-n="-1" aria-label="lower">−</button><span class="offer" id="num">${money(c.n)}</span><button class="nudge" data-n="1" aria-label="higher">+</button></div>`
      + `<input type="range" id="rng" min="1" max="${c.max2}" value="${c.n}" aria-label="your price">`
      + `<div class="row"><button class="go" id="try" ${full ? 'disabled' : ''}>${s ? 'Offer this' : 'Ask for this'}</button><button class="yes" id="take" ${full || (s && c.ask > S.cash) ? 'disabled' : ''}>${s ? 'Pay ' + money(c.ask) : 'Take ' + money(c.bid)}</button><button class="no" id="bye">Pass</button></div>`
      + (full ? '<p class="note">The shelf is full. Sell something or add a shelf in the Office.</p>' : '');
  } else if (c.kind === 'pawn') {
    const ok = c.loan <= S.cash;
    h = `<h2>${esc(who)} wants a loan</h2>` + h + facts(c.m, c.cond, c.v) + `<p>They want <b>${money(c.loan)}</b> today and will leave this with you. If they never come back, you keep it.</p>`
      + `<div class="row"><button class="yes" id="low" ${ok ? '' : 'disabled'}>Lend, get back ${money(Math.round(c.loan * 1.2))}</button><button class="go" id="high" ${ok ? '' : 'disabled'}>Lend, get back ${money(Math.round(c.loan * 1.4))}</button></div><p class="note">The higher rate scares more people off, so you end up keeping more stuff.</p><div class="row"><button class="no" id="bye">Pass</button></div>`;
  } else if (c.kind === 'redeem') h = `<h2>${esc(who)} is back</h2>` + h + `<p>They pay you <b>${money(c.loan.owe)}</b> and take the ${esc(c.m.name.toLowerCase())} home.</p><div class="row"><button class="yes" id="ok">Take ${money(c.loan.owe)}</button></div>`;
  else h = `<h2>Nobody came back</h2><p>The loan on the ${esc(c.m.name.toLowerCase())} ran out, so it belongs to the shop now.</p>` + facts(c.m, c.loan.cond, G.price(S, c.m, c.loan.cond)) + (S.stock.length < S.slots ? '<div class="row"><button class="yes" id="ok">Put it on the shelf</button></div>' : `<p>The shelf is full, so it goes to the scrap man.</p><div class="row"><button class="yes" id="ok">Take ${money(G.price(S, c.m, c.loan.cond) * .4)}</button></div>`);
  P.innerHTML = h; P.scrollTop = 0;
  const on = (id, f) => { const e = $(id); if (e) e.onclick = f; }, set = n => { c.n = Math.max(1, Math.min(c.max2, n)); $('num').textContent = money(c.n); $('rng').value = c.n; };
  if ($('rng')) { $('rng').oninput = e => set(+e.target.value); P.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { set(c.n + b.dataset.n * Math.max(1, Math.round(c.max2 / 50))); sfx.tick(); }); }
  on('try', () => {
    if (c.kind === 'seller' && c.n > S.cash) return toast('You do not have that much cash.');
    const r = G.haggle(c, c.n); if (r === 'deal') return deal(c.n);
    sfx.no(); V.mood(false); if (r === 'walk') { return leave('They walked out.'); }
    drawVisit(`${pick(c.kind === 'seller' ? LOWBALL : HIGH)} ${money(c.kind === 'seller' ? c.ask : c.bid)}.`);
  });
  on('take', () => deal(c.kind === 'seller' ? c.ask : c.bid)); on('bye', () => leave());
  on('low', () => { G.lend(S, c, false); sfx.cash(); leave('Loan written up.'); }); on('high', () => { G.lend(S, c, true); sfx.cash(); leave('Loan written up.'); });
  on('ok', () => {
    if (c.kind === 'redeem') { S.cash += c.loan.owe; S.tally.sold += c.loan.owe; } else if (S.stock.length < S.slots) G.addStock(S, c.m.id, c.loan.cond, c.loan.amt); else S.cash += Math.round(G.price(S, c.m, c.loan.cond) * .4);
    sfx.cash(); shelves(); leave();
  });
}
function deal(n) {
  const c = cur; S.tally.deals++; V.mood(true); sfx.cash();
  if (c.kind === 'seller') { S.cash -= n; S.tally.spent += n; const first = !S.got[c.m.id]; G.addStock(S, c.m.id, c.cond, n); shelves(); leave(first ? `${c.m.name} print file unlocked.` : `Bought for ${money(n)}.`); }
  else { S.cash += n; S.tally.sold += n; S.stock = S.stock.filter(i => i.uid !== c.item.uid); shelves(); leave(`Sold for ${money(n)}. That is ${money(n - c.item.paid)} on the deal.`); }
}
async function leave(msg) {
  if (msg) toast(msg); const ghost = cur.kind === 'forfeit'; cur = null; busy = true; S.best = Math.max(S.best, S.cash); save(); V.setCounter(null); if (tab === 'shop') drawShop(); hud();
  if (!ghost) await V.guestOut(); next();
}
async function next() {
  if (!S.open) return;
  if (S.left <= 0 && !S.loans.some(l => l.due <= S.day)) { busy = false; S.open = false; closeDay(); return; }
  busy = true; const c = G.nextVisit(S, models()); if (!c.m) return next();
  c.line = pick(c.kind === 'seller' ? SELL : c.kind === 'buyer' ? BUY : c.kind === 'pawn' ? PAWN : ['Told you I would be back.', 'I missed that thing.']); hud();
  if (c.kind !== 'forfeit') { who = V.makeGuest(); if (tab === 'shop') sfx.bell(); await V.guestIn(); }
  cur = c; busy = false; V.setCounter(geo(c.m.id)); hud(); if (tab === 'shop') drawShop();
}
let report = null;
function closeDay() {
  const r = G.rent(S), t = S.tally; S.cash -= r; report = { r, t, day: S.day }; S.day++; if (S.cash < -200) report.broke = true; save(); if (tab === 'shop') drawShop(); hud();
}
function drawClosed() {
  tags('Closed', 'Shelf ' + stockCol()); const n = models().length;
  if (report?.broke) {
    P.innerHTML = `<h2>The bank took the keys</h2><p>You ran ${money(-S.cash)} in the hole on day ${report.day}. Your best cash was ${money(S.best)}. The models you made and the print files you unlocked are still yours.</p><div class="row"><button class="go" id="again">Open a new shop</button></div>`;
    $('again').onclick = restart; return;
  }
  const line = (a, b) => `<div class="line"><span>${a}</span><b>${b}</b></div>`;
  P.innerHTML = (report ? `<h2>Day ${report.day} is done</h2>` + line('Money in', money(report.t.sold)) + line('Spent on stock', money(-report.t.spent)) + line('Lent out', money(-report.t.lent)) + line('Rent', money(-report.r)) + line('Cash now', money(S.cash)) + '<p class="gap"></p>' : `<h2>Run the pawn shop</h2><p>Buy low, clean it up, sell high, and lend to people who may or may not come back. Every item here is a real model. Buy one and its print file is yours.</p>`)
    + `<div class="row"><button class="go" id="open">Open day ${S.day}</button></div><p class="note">${n} models brings ${G.crowd(S, n)} customers a day. The next one arrives at ${(Math.floor(n / 5) + 1) * 5} models, so go make something on the Bench.</p>`;
  $('open').onclick = () => { report = null; G.startDay(S, models(), CATS); save(); cur = null; busy = true; drawShop(); next(); };
}
function restart() { const { custom, got, fresh } = S; S = { ...G.newGame(), custom, got, fresh: Object.fromEntries(Object.keys(fresh).map(k => [k, 1])) }; report = null; cur = null; save(); shelves(); V.setCounter(null); tab === 'shop' ? drawShop() : go('shop'); }

/* one model up close */
function sheet(id, item, back) {
  const m = M(id), f = files.get(id); V.view(f.g, m.up); const v = item ? G.price(S, m, item.cond) : m.value, mine = S.got[id];
  tags(f.size.map(n => Math.round(n)).join(' x ') + ' mm');
  P.innerHTML = `<h2>${esc(m.name)}</h2>` + (item ? facts(m, item.cond, v, `<span>You paid <b>${money(item.paid)}</b></span>`) : `<div class="facts"><span>${esc(m.cat)}</span><span>Good one goes for about <b>${money(v)}</b></span><span>${f.tris.toLocaleString('en-US')} triangles</span></div>`)
    + `<div class="row"><button class="go" id="pr" ${mine ? '' : 'disabled'}>${mine ? 'Print it' : 'Buy one to unlock the print file'}</button>${item && item.cond < 3 ? `<button id="cl" ${G.cleanCost(m) > S.cash ? 'disabled' : ''}>Clean to ${G.GRADES[item.cond + 1]}, ${money(G.cleanCost(m))}</button>` : ''}</div>`
    + `<div class="row">${m.parts ? '<button id="rx">Open on the Bench</button>' : ''}<button class="no" id="bk">Back</button></div><p class="note">Drag to turn it. Pinch to zoom.</p>`;
  P.scrollTop = 0; $('pr').onclick = () => giveFile(id, f.buf); $('bk').onclick = back; if ($('rx')) $('rx').onclick = () => go('bench', m);
  if ($('cl')) $('cl').onclick = () => { S.cash -= G.cleanCost(m); item.cond++; save(); hud(); sfx.cash(); sheet(id, item, back); };
}
V.picked(uid => { if (tab !== 'shop') return; const i = S.stock.find(x => x.uid === uid); if (i && !(cur?.kind === 'buyer' && cur.item.uid === uid)) sheet(i.id, i, drawShop); });

function drawModels() {
  const all = models(); V.view(files.get(all[0].id).g, all[0].up); tags(all.length + ' models', Object.keys(S.got).filter(M).length + ' print files unlocked');
  P.innerHTML = `<h2>Everything the shop can trade</h2><p>If it has no model, nobody can sell it to you.</p><div class="grid">${all.map(m => `<button class="card ${S.got[m.id] ? 'got' : ''}" data-m="${esc(m.id)}"><img alt="" src="${V.thumb(m.id, files.get(m.id).g, m.up)}">${esc(m.name)}<small>${S.got[m.id] ? 'Print file ready' : 'Not bought yet'}</small></button>`).join('')}</div>`;
  P.querySelectorAll('[data-m]').forEach(b => b.onclick = () => sheet(b.dataset.m, null, drawModels));
}
function drawOffice() {
  V.showShop(); tags('Shelf ' + stockCol()); const sc = G.shelfCost(S), gc = G.signCost(S);
  P.innerHTML = `<h2>Office</h2><div class="line"><span>Rent tonight</span><b>${money(G.rent(S))}</b></div><div class="line"><span>Stock at today's prices</span><b>${money(S.stock.reduce((a, i) => a + (M(i.id) ? G.price(S, M(i.id), i.cond) : 0), 0))}</b></div>`
    + S.loans.map(l => `<div class="line"><span>Loan on ${esc((M(l.id)?.name || 'item').toLowerCase())}, due day ${l.due}</span><b>${money(l.owe)}</b></div>`).join('')
    + `<p></p><div class="row"><button class="go" id="sh" ${S.slots >= 20 || sc > S.cash ? 'disabled' : ''}>${S.slots >= 20 ? 'Wall is full of shelves' : 'Add a shelf, ' + money(sc)}</button><button class="go" id="sg" ${S.sign >= 3 || gc > S.cash ? 'disabled' : ''}>${S.sign >= 3 ? 'Sign is as big as it gets' : 'Bigger sign, ' + money(gc)}</button></div><p class="note">A shelf holds 5 more items. A bigger sign brings 2 more customers a day.</p><div class="row"><button class="no" id="rs">Start over</button></div>`;
  $('sh').onclick = () => { S.cash -= sc; S.slots += 5; save(); shelves(); hud(); sfx.cash(); drawOffice(); }; $('sg').onclick = () => { S.cash -= gc; S.sign++; save(); hud(); sfx.cash(); drawOffice(); };
  let sure = false; $('rs').onclick = e => { if (busy) return toast('Wait for the customer to finish walking.'); if (!sure) { sure = true; e.target.textContent = 'Tap again to wipe the shop. Models stay.'; return; } restart(); };
}

function go(t, arg) {
  tab = t; document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === t)); P.scrollTop = 0; hud();
  ({ shop: drawShop, models: drawModels, office: drawOffice, bench: () => bench(P, arg, { V, tags, toast, addCustom, giveFile, esc, CATS, taken: id => MODELS.some(m => m.id === id), list: () => S.custom, show: id => { go('models'); sheet(id, null, drawModels); }, active: () => tab === 'bench' }) })[t]();
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => files.size && go(b.dataset.tab));

let done = 0; const all = [...MODELS, ...S.custom];
await Promise.all(all.map(m => loadModel(m).then(() => { P.innerHTML = `<h2>Unpacking the stock</h2><p>${++done} of ${all.length} models on the shelf.</p>`; })));
if (!files.size) P.innerHTML = '<h2>No models loaded</h2><p>The connection dropped before any model arrived. Reload the page to try again.</p>';
else { S.stock = S.stock.filter(i => M(i.id)); shelves(); drawShop(); if (S.open) next(); window.addEventListener('pagehide', save); }
