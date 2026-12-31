// PURPLE PHONE EDIT
// The Bench: stack simple shapes into a solid, check that it prints, then put it in the shop.
import { loadSolid, build, toSTL } from './solid.js';
const DKEY = 'pawnshop-bench-1', COLORS = ['#fbfaf6', '#fff1d0', '#f0b429', '#f07f2e', '#d8412f', '#f58fa8', '#8a55cf', '#3a78c9', '#1f9e92', '#4c9a4a', '#a8663a', '#b9c2cc', '#575064', '#3b2b45'];
const KINDS = { box: 'Box', cyl: 'Cylinder', cone: 'Cone', ball: 'Ball', ring: 'Ring', lathe: 'Spun shape', poly: 'Flat outline' };
const clone = o => JSON.parse(JSON.stringify(o));
const START = { name: '', cat: 'Oddities', value: 40, parts: [{ t: 'box', s: [40, 40, 20], p: [0, 0, 10], c: '#8a55cf', k: 4 }, { t: 'ball', s: [30, 30, 30], p: [0, 0, 30], c: '#f0b429' }] };
let D = null, sel = 0, undo = [], last = null, sizeKey = '';
try { const d = JSON.parse(localStorage.getItem(DKEY)); if (d?.parts?.length) D = d; } catch { }
D ||= clone(START);
const keep = () => { try { localStorage.setItem(DKEY, JSON.stringify(D)); } catch { } };

export async function bench(P, open, A) {
  if (open) { undo.push(clone(D)); const mine = A.list().some(m => m.id === open.id); D = clone({ id: mine ? open.id : undefined, name: mine ? open.name : open.name + ' remix', cat: open.cat, value: open.value, up: open.up, parts: open.parts }); sel = 0; keep(); }
  P.innerHTML = '<h2>Bench</h2><p>Warming up the tools.</p>'; A.V.view(null);
  try { await loadSolid(); } catch { if (A.active()) P.innerHTML = '<h2>Bench is closed</h2><p>This browser blocked the solid modeling engine. The shop still works.</p>'; return; }
  if (A.active()) { draw(true); }

  function remember() { undo.push(clone(D)); if (undo.length > 40) undo.shift(); }
  function shape(first) {
    try { last = build(D.parts); } catch { last = null; }
    keep(); if (!last) { A.V.view(null, 0, { keep: true }); A.tags('Nothing left to print'); return; }
    A.V.view(A.V.geometry(last), D.up, { keep: !first, still: true });
    A.tags(last.size.map(n => n.toFixed(0)).join(' x ') + ' mm', last.pieces > 1 ? last.pieces + ' loose pieces' : last.sealed ? 'One solid piece' : 'Has a gap', last.overhang > 60 ? 'Needs supports' : 'No supports needed');
  }
  let queued = false; const soon = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; if (A.active()) shape(); }); };

  function draw(first) {
    sel = Math.max(0, Math.min(sel, D.parts.length - 1)); const q = D.parts[sel], top = P.scrollTop;
    const sl = (label, path, v, lo, hi, step = 1) => `<div class="sl"><span>${label}</span><input type="range" aria-label="${label}" data-p="${path}" min="${lo}" max="${hi}" step="${step}" value="${v}"><input type="number" inputmode="decimal" aria-label="${label} number" data-p="${path}" step="any" value="${+(+v).toFixed(2)}"></div>`;
    P.innerHTML = `<h2>Bench</h2><p>Tap a shape to add it, then drag the sliders.</p><div class="parts">${D.parts.map((p, i) => `<button data-i="${i}" aria-pressed="${i === sel}"><i style="background:${A.esc(p.c)}"></i>${p.cut ? 'Cut ' : ''}${KINDS[p.t]}</button>`).join('')}</div>`
      + `<div class="row add">${['box', 'cyl', 'cone', 'ball', 'ring'].map(t => `<button data-add="${t}">${KINDS[t]}</button>`).join('')}</div>`
      + (q ? `<div class="row"><button id="cut">${q.cut ? 'Make it solid' : 'Make it a cut'}</button><button id="dup">Copy</button><button id="del" class="no" ${D.parts.length < 2 ? 'disabled' : ''}>Remove</button><button id="un" ${undo.length ? '' : 'disabled'}>Undo</button></div>`
        + `<div class="sws">${COLORS.map(c => `<button data-c="${c}" style="background:${c}" aria-label="colour ${c}" aria-pressed="${c === q.c}"></button>`).join('')}</div>`
        + ['Width', 'Depth', 'Height'].map((l, i) => sl(l, 's.' + i, q.s[i], 1, 120)).join('') + (q.t === 'box' ? sl('Round', 'k', q.k || 0, 0, 30) : q.t === 'ring' ? sl('Tube', 'k', q.k || q.s[0] * .15, 1, 30) : q.t === 'cyl' ? sl('Top size', 'k', q.k ?? 1, 0, 2, .05) : '')
        + ['Left right', 'Back front', 'Up down'].map((l, i) => sl(l, 'p.' + i, i === 1 ? -q.p[1] : q.p[i], i === 2 ? -20 : -70, i === 2 ? 120 : 70)).join('') + ['Tip', 'Lean', 'Turn'].map((l, i) => sl(l, 'r.' + i, q.r?.[i] || 0, -180, 180, 5)).join('') : '')
      + `<p></p><label class="f">Name<input type="text" id="nm" maxlength="40" value="${A.esc(D.name)}"></label><div class="row"><label class="f" style="flex:1">Kind<select id="ct">${A.CATS.map(c => `<option ${c === D.cat ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label class="f" style="flex:1">Price<input type="text" inputmode="numeric" id="vl" value="${D.value}"></label></div>`
      + `<div class="row"><button class="go" id="sv">Put it in the shop</button><button id="st">Print it</button></div><div class="row"><button id="cp">Copy recipe</button><button id="nw">New model</button></div><div id="rec"></div><p class="note">A new model sells for a quarter more for its first few days. Copy recipe gives the text that makes it permanent in the app.</p>`;
    P.scrollTop = first ? 0 : top; const strip = P.querySelector('.parts'), b = strip.children[sel]; if (b) strip.scrollLeft = b.offsetLeft - strip.offsetLeft - 60;
    shape(first);
    const all = (s, f) => P.querySelectorAll(s).forEach(f), id = i => P.querySelector('#' + i), on = (i, f) => { const e = id(i); if (e) e.onclick = f; };
    const act = f => () => { remember(); f(); draw(); };
    all('[data-i]', e => e.onclick = () => { sel = +e.dataset.i; sizeKey = ''; draw(); });
    all('[data-add]', e => e.onclick = act(() => { const t = e.dataset.add, z = last ? last.size[2] : 0; const lift = Math.min(...D.parts.map(p => p.p[2] - p.s[2] / 2)); D.parts.push({ t: t === 'cone' ? 'cyl' : t, s: t === 'ring' ? [30, 30, 6] : [20, 20, 20], p: [0, 0, Math.round(lift + z + (t === 'ring' ? 2 : 9))], c: COLORS[(D.parts.length * 3 + 2) % COLORS.length], ...(t === 'cone' ? { k: 0 } : t === 'ring' ? { k: 6 } : {}) }); sel = D.parts.length - 1;
      // settle it down until it touches, so a new shape never starts out floating
      const was = last ? last.pieces : 0, n = D.parts[sel]; for (let i = 0; i < 25 && was; i++) { if ((build(D.parts)?.pieces || 0) <= was) break; n.p[2] -= 2; } }));
    all('[data-c]', e => e.onclick = act(() => q.c = e.dataset.c));
    all('[data-p]', e => {
      e.oninput = () => {
        const v = parseFloat(e.value); if (!isFinite(v)) return; const [a, i] = e.dataset.p.split('.'); if (a === 's' && v <= 0) return;
        if (sizeKey !== sel + e.dataset.p) { remember(); sizeKey = sel + e.dataset.p; id('un').disabled = false; }
        if (i === undefined) q[a] = Math.max(0, v); else { q[a] ||= [0, 0, 0]; q[a][i] = a === 'p' && i === '1' ? -v : v; } all(`[data-p="${e.dataset.p}"]`, o => { if (o !== e) o.value = v; }); soon();
      }; e.onchange = () => sizeKey = '';
    });
    on('cut', act(() => { q.cut ? delete q.cut : q.cut = 1; if (sel === 0 && q.cut && D.parts[1]) { D.parts.push(D.parts.shift()); sel = D.parts.length - 1; } }));
    on('dup', act(() => { const c = clone(q); c.p[0] += 8; D.parts.splice(++sel, 0, c); })); on('del', act(() => { D.parts.splice(sel, 1); sel--; }));
    on('un', () => { if (undo.length) { D = undo.pop(); sizeKey = ''; draw(); } }); on('nw', act(() => { D = clone(START); sel = 0; }));
    id('nm').oninput = e => { D.name = e.target.value; keep(); }; id('ct').onchange = e => { D.cat = e.target.value; keep(); }; id('vl').oninput = e => { D.value = Math.max(1, Math.min(9999, parseInt(e.target.value.replace(/\D/g, '')) || 1)); keep(); };
    const slug = () => D.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled';
    const recipe = () => { let i = D.id || slug(); if (!D.id) { let n = 2; const b = i; while (A.taken(i) || A.list().some(m => m.id === i)) i = b + '-' + n++; } return { id: i, name: D.name.trim(), cat: D.cat, value: D.value, ...(D.up ? { up: 1 } : {}), parts: clone(D.parts) }; };
    const ready = () => { if (!last) { A.toast('There is nothing solid here yet.'); return 0; } if (last.pieces > 1) { A.toast(`It is in ${last.pieces} pieces. Make the shapes touch first.`); return 0; } if (!last.sealed) { A.toast('Two shapes only meet at an edge. Nudge one so they overlap.'); return 0; } return 1; };
    on('sv', () => { if (!ready()) return; if (!D.name.trim()) { A.toast('Give it a name first.'); id('nm').focus(); return; } const m = recipe(), fresh = A.addCustom(m, last); D.id = m.id; keep(); A.show(m.id); A.toast(fresh ? `${m.name} is in the shop. Customers will bring one in.` : `${m.name} updated.`); });
    on('st', () => ready() && A.giveFile(slug(), toSTL(last)));
    on('cp', async () => { const t = JSON.stringify(recipe()); try { await navigator.clipboard.writeText(t); A.toast('Recipe copied.'); } catch { id('rec').innerHTML = `<textarea readonly>${A.esc(t)}</textarea>`; id('rec').firstChild.select(); } });
  }
}
