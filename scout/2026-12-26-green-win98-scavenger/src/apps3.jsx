// GREEN PHONE EDIT: Minesweeper, Calculator, Paint, Display Properties, About Windows, fake virus, disk tools.
import { useEffect, useRef, useState } from "react";
import { G, bump, egg, useG } from "./fs.js";
import { MenuBar, useSys } from "./shell.jsx";
import { tada, errorSound, tone, click } from "./audio.js";

// ---------------------------------------------------------------- Minesweeper
const R = 9, C = 9, MINES = 10;
const NC = ["", "#0000ff", "#008000", "#ff0000", "#000080", "#800000", "#008080", "#000", "#808080"];
function newBoard(safe) {
  const cells = Array.from({ length: R * C }, () => ({ m: false, o: false, f: false, n: 0 }));
  let placed = 0;
  while (placed < MINES) {
    const i = Math.floor(Math.random() * R * C);
    if (cells[i].m || i === safe) continue;
    cells[i].m = true; placed++;
  }
  for (let i = 0; i < R * C; i++) {
    const r = Math.floor(i / C), c = i % C; let n = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < R && cc >= 0 && cc < C && cells[rr * C + cc].m) n++; }
    cells[i].n = n;
  }
  return cells;
}
export function Minesweeper() {
  const [cells, setCells] = useState(() => Array.from({ length: R * C }, () => ({ m: false, o: false, f: false, n: 0 })));
  const [state, setState] = useState("ready"); // ready, play, won, lost
  const [flagMode, setFlagMode] = useState(false);
  const [secs, setSecs] = useState(0);
  const press = useRef(null);
  useEffect(() => { if (state !== "play") return; const id = setInterval(() => setSecs(s => Math.min(999, s + 1)), 1000); return () => clearInterval(id); }, [state]);
  const reset = () => { setCells(Array.from({ length: R * C }, () => ({ m: false, o: false, f: false, n: 0 }))); setState("ready"); setSecs(0); };
  const flagsLeft = MINES - cells.filter(c => c.f).length;
  const reveal = (cs, i) => {
    const stack = [i];
    while (stack.length) {
      const k = stack.pop(); const c = cs[k];
      if (c.o || c.f) continue; c.o = true;
      if (c.n === 0 && !c.m) { const r = Math.floor(k / C), cc = k % C; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, c2 = cc + dc; if (rr >= 0 && rr < R && c2 >= 0 && c2 < C) stack.push(rr * C + c2); } }
    }
  };
  const open = i => {
    if (state === "won" || state === "lost") return;
    let cs = state === "ready" ? newBoard(i) : cells.map(c => ({ ...c }));
    if (state === "ready") setState("play");
    if (cs[i].f || cs[i].o) { setCells(cs); return; }
    if (cs[i].m) { cs.forEach(c => { if (c.m) c.o = true; }); cs[i].boom = true; setCells(cs); setState("lost"); errorSound(); return; }
    reveal(cs, i); setCells(cs);
    if (cs.every(c => c.m || c.o)) { setState("won"); tada(); egg("mines"); }
  };
  const flag = i => {
    if (state === "won" || state === "lost" || state === "ready") return;
    setCells(cs => cs.map((c, k) => k === i && !c.o ? { ...c, f: !c.f } : c));
  };
  const tap = i => { click(); flagMode ? flag(i) : open(i); };
  return (
    <div style={{ padding: 6 }}>
      <MenuBar menus={[{ label: "Game", items: [{ label: "New", key: "F2", action: reset }, "---", { label: "Beginner", check: true }, { label: "Intermediate" }, { label: "Expert" }] }, { label: "Help", items: [{ label: "About Minesweeper", action: () => {} }] }]} />
      <div className="ms">
        <div className="msh">
          <span className="lcd">{String(Math.max(0, flagsLeft)).padStart(3, "0")}</span>
          <button className="b98" style={{ minWidth: 0, fontSize: 18, padding: "0 6px" }} onClick={reset} aria-label="New game">{state === "won" ? "😎" : state === "lost" ? "😵" : "🙂"}</button>
          <span className="lcd">{String(secs).padStart(3, "0")}</span>
        </div>
        <div className="mg" style={{ gridTemplateColumns: `repeat(${C},22px)` }}>
          {cells.map((c, i) => (
            <button key={i} className={"mc" + (c.o ? " o" : "")} aria-label={"cell " + i}
              style={{ color: NC[c.n], background: c.boom ? "#f00" : c.o ? "#c0c0c0" : undefined }}
              onClick={() => { if (press.current === "long") { press.current = null; return; } tap(i); }} onContextMenu={e => { e.preventDefault(); flag(i); }}
              onPointerDown={() => { press.current = setTimeout(() => { press.current = "long"; flag(i); }, 450); }}
              onPointerUp={e => { if (press.current === "long") { e.preventDefault(); } else clearTimeout(press.current); }}
              onPointerLeave={() => { if (press.current && press.current !== "long") clearTimeout(press.current); }}>
              {c.o ? (c.m ? "💣" : c.n || "") : c.f ? "🚩" : ""}
            </button>
          ))}
        </div>
      </div>
      <div style={{ marginTop: 6, display: "flex", gap: 8, alignItems: "center" }}>
        <button className={"b98" + (flagMode ? " on" : "")} style={{ minWidth: 0 }} onClick={() => setFlagMode(f => !f)}>🚩 Flag mode {flagMode ? "ON" : "off"}</button>
        <span style={{ color: "#444" }}>{state === "won" ? "You win. Quietly." : state === "lost" ? "Boom." : "Long-press also flags."}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Calculator
export function Calc() {
  const [disp, setDisp] = useState("0"); const acc = useRef(null); const op = useRef(null); const fresh = useRef(true); const mem = useRef(0);
  const num = d => { click(); setDisp(v => (fresh.current || v === "0") ? (fresh.current = false, d === "." ? "0." : d) : (d === "." && v.includes(".") ? v : v + d).slice(0, 14)); };
  const calc = (a, b, o) => o === "+" ? a + b : o === "-" ? a - b : o === "*" ? a * b : o === "/" ? (b === 0 ? NaN : a / b) : b;
  const press = o => {
    click();
    const cur = parseFloat(disp);
    if (op.current && !fresh.current) { const r = calc(acc.current, cur, op.current); acc.current = r; setDisp(isNaN(r) ? "Cannot divide by zero" : String(+r.toPrecision(12))); }
    else acc.current = cur;
    op.current = o === "=" ? null : o; fresh.current = true;
  };
  const clear = () => { setDisp("0"); acc.current = null; op.current = null; fresh.current = true; };
  const keys = [["MC", () => { mem.current = 0; }], ["MR", () => { setDisp(String(mem.current)); fresh.current = true; }], ["MS", () => { mem.current = parseFloat(disp) || 0; }], ["C", clear],
    ["7"], ["8"], ["9"], ["/", "op"], ["4"], ["5"], ["6"], ["*", "op"], ["1"], ["2"], ["3"], ["-", "op"], ["0"], ["."], ["=", "eq"], ["+", "op"]];
  const flipped = { 0: "0", 1: "I", 3: "E", 4: "h", 5: "S", 7: "L", 8: "B" };
  const upside = /^\d+$/.test(disp) ? disp.split("").reverse().map(c => flipped[c] || "?").join("") : null;
  return (
    <div className="calc">
      <div className="scr" aria-live="polite">{disp}</div>
      {disp === "7734" && <div style={{ textAlign: "right", color: "#00c", marginBottom: 4 }}>(turn your phone upside down) → {upside}</div>}
      {disp === "5318008" && <div style={{ textAlign: "right", color: "#00c", marginBottom: 4 }}>grow up.</div>}
      {disp === "58008" && <div style={{ textAlign: "right", color: "#00c", marginBottom: 4 }}>...we all did this.</div>}
      <div className="grid">{keys.map(([k, t]) => <button key={k} className="b98" onClick={() => t === "op" || t === "eq" ? press(k) : typeof t === "function" ? t() : num(k)}>{k}</button>)}</div>
    </div>
  );
}

// ---------------------------------------------------------------- Paint
const PAL = ["#000000", "#808080", "#800000", "#808000", "#008000", "#008080", "#000080", "#800080", "#ffffff", "#c0c0c0", "#ff0000", "#ffff00", "#00ff00", "#00ffff", "#0000ff", "#ff00ff"];
function drawArt(ctx, art, W, H) {
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
  if (art === "sunset") {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#ff9966"); g.addColorStop(0.6, "#ffcc66"); g.addColorStop(1, "#6a4a8a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#ffee88"; ctx.beginPath(); ctx.arc(W / 2, H * 0.62, 36, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a2a4a"; ctx.fillRect(0, H * 0.72, W, H); ctx.font = "11px Courier New"; ctx.fillStyle = "#fff"; ctx.fillText("sunset.bmp  (1998, from a disposable camera)", 6, H - 6);
  } else if (art === "dog") {
    ctx.fillStyle = "#9bd"; ctx.fillRect(0, 0, W, H * 0.6); ctx.fillStyle = "#8c8"; ctx.fillRect(0, H * 0.6, W, H); ctx.font = "64px serif"; ctx.fillText("🐕", W / 2 - 34, H * 0.62);
    ctx.font = "11px Courier New"; ctx.fillStyle = "#000"; ctx.fillText("dog.bmp: out again. wandering.", 6, H - 6);
  } else if (art === "scan") {
    ctx.fillStyle = "#f4efdc"; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = "#d8cfae"; for (let y = 24; y < H; y += 18) { ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke(); }
    ctx.fillStyle = "#334"; ctx.font = "13px Courier New";
    ["(scan001, a bit crooked)", "", "second box is on the desktop.", "the sticky note knows where.", "the word is in the little book.", "", "                  - J"].forEach((t, i) => ctx.fillText(t, 12, 26 + i * 18));
  }
}
export function Paint({ w }) {
  const ref = useRef(null); const [color, setColor] = useState("#000000"); const [size, setSize] = useState(3); const [eraser, setEraser] = useState(false);
  const W = 300, H = 190; const last = useRef(null);
  useEffect(() => { const c = ref.current, ctx = c.getContext("2d"); drawArt(ctx, w.props.art, W, H); }, []);
  const pt = e => { const r = ref.current.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const down = e => { e.preventDefault(); ref.current.setPointerCapture(e.pointerId); last.current = pt(e); dot(last.current); };
  const dot = ([x, y]) => { const ctx = ref.current.getContext("2d"); ctx.fillStyle = eraser ? "#fff" : color; ctx.beginPath(); ctx.arc(x, y, size / 2 + (eraser ? 3 : 0), 0, 7); ctx.fill(); };
  const move = e => { if (!last.current) return; const p = pt(e); const ctx = ref.current.getContext("2d"); ctx.strokeStyle = eraser ? "#fff" : color; ctx.lineWidth = size + (eraser ? 6 : 0); ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(...last.current); ctx.lineTo(...p); ctx.stroke(); last.current = p; };
  const up = () => { last.current = null; };
  const clear = () => { const ctx = ref.current.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H); };
  return (
    <div>
      <MenuBar menus={[{ label: "File", items: [{ label: "New", action: clear }] }, { label: "Image", items: [{ label: "Clear Image", action: clear }] }]} />
      <div style={{ padding: 4, display: "flex", gap: 4, flexWrap: "wrap", alignItems: "center" }}>
        {PAL.map(c => <button key={c} aria-label={c} onClick={() => { setColor(c); setEraser(false); }} style={{ width: 18, height: 18, background: c, border: color === c && !eraser ? "2px solid #fff" : "2px solid #404040", outline: color === c && !eraser ? "1px solid #000" : "none", cursor: "pointer" }} />)}
        <button className={"b98" + (eraser ? " on" : "")} style={{ minWidth: 0, padding: "1px 6px" }} onClick={() => setEraser(e => !e)}>Eraser</button>
        <button className="b98" style={{ minWidth: 0, padding: "1px 6px" }} onClick={() => setSize(s => s >= 12 ? 2 : s + 3)}>Size {size}</button>
      </div>
      <div style={{ padding: 4 }}><canvas ref={ref} width={W} height={H} className="sunk" style={{ width: "100%", maxWidth: W * 1.3, touchAction: "none", display: "block", cursor: "crosshair" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} /></div>
    </div>
  );
}

// ---------------------------------------------------------------- Display properties
const WALLS = [["Teal", "#008080"], ["Sky", "#4f86c6"], ["Sage", "#7aa57a"], ["Lavender", "#9a8fc8"], ["Rose", "#c88a9a"], ["Sand", "#c8b27a"], ["Aqua", "#40b0b0"], ["Leaf", "#5aa05a"]];
export function Display({ w }) {
  const sys = useSys(); useG();
  const [tab, setTab] = useState("bg"); const [mins, setMins] = useState(G.ssMinutes);
  return (
    <div style={{ padding: 4, minWidth: 290 }}>
      <div className="tabs">{[["bg", "Background"], ["ss", "Screen Saver"], ["set", "Settings"]].map(([k, l]) => <div key={k} className={"tab" + (tab === k ? " on" : "")} onClick={() => setTab(k)}>{l}</div>)}</div>
      <div className="panel">
        {tab === "bg" && <>
          <div style={{ height: 70, background: G.wallpaper, border: "2px solid #404040", marginBottom: 8 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6 }}>{WALLS.map(([n, c]) => <button key={n} className="b98" style={{ minWidth: 0, padding: "2px 0" }} onClick={() => { G.wallpaper = c; bump(); }}><span style={{ display: "inline-block", width: 10, height: 10, background: c, border: "1px solid #000", marginRight: 4 }} />{n}</button>)}</div>
        </>}
        {tab === "ss" && <>
          <p style={{ marginBottom: 6 }}>Screen Saver: <b>Mystify Your Mind</b> (7 modes)</p>
          <p>Wait: <select value={mins} onChange={e => { setMins(+e.target.value); G.ssMinutes = +e.target.value; bump(); }} aria-label="Wait minutes">{[1, 2, 5, 10].map(m => <option key={m} value={m}>{m}</option>)}</select> minutes</p>
          <p style={{ marginTop: 8 }}><button className="b98" onClick={() => sys.screensaver()}>Preview</button></p>
        </>}
        {tab === "set" && <>
          <p>Colors: High Color (16 bit)</p><p>Screen area: 800 by 600 pixels</p><p style={{ marginTop: 6, color: "#555" }}>Your phone does not have this many pixels in the right shape. It tries.</p>
        </>}
      </div>
      <div className="bbtn" style={{ padding: "4px 8px 8px" }}><button className="b98" onClick={() => sys.close(w.id)}>OK</button><button className="b98" onClick={() => sys.close(w.id)}>Cancel</button></div>
    </div>
  );
}

// ---------------------------------------------------------------- About Windows
export function WinVer({ w }) {
  const sys = useSys(); useG();
  const n = Object.keys(G.found).length;
  return (
    <div style={{ padding: 12, minWidth: 280, lineHeight: 1.5 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}><span style={{ fontSize: 34 }}>🪟</span><div><b>Microsoft Windows 98</b><br />Second Edition 4.10.2222 A</div></div>
      <p>Copyright © 1981-1999 Microsoft Corp.</p><p>This product is licensed to: <b>Guest</b></p>
      <hr style={{ margin: "8px 0" }} /><p>Physical memory available to Windows: 64,512 KB</p><p>System resources: 81% free</p>
      <p style={{ marginTop: 6 }}>Secrets found: <b>{n}</b></p>
      <div className="bbtn" style={{ padding: "10px 0 0" }}><button className="b98" onClick={() => sys.close(w.id)}>OK</button></div>
    </div>
  );
}

// ---------------------------------------------------------------- Fake virus
export function Virus({ w }) {
  const sys = useSys(); const [i, setI] = useState(0);
  const msgs = ["Scanning for problems...", "Found 1 problem: you double-clicked it.", "Deleting System32... (there is no System32 in Windows 98)", "Contacting the Mothership...", "ERROR: The mothership is on hold.", "Just kidding. It was a joke. Nothing happened."];
  useEffect(() => { if (i >= msgs.length - 1) { egg("virus"); return; } const t = setTimeout(() => { setI(x => x + 1); tone(300 + i * 90, 0.1, "square", 0.03); }, 900); return () => clearTimeout(t); }, [i]);
  return (
    <div style={{ padding: 12, minWidth: 280 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center" }}><span style={{ fontSize: 30 }}>☠️</span><b>{msgs[i]}</b></div>
      <div className="pbar" style={{ margin: "10px 0" }}><i style={{ width: ((i + 1) / msgs.length) * 100 + "%" }} /></div>
      {i >= msgs.length - 1 && <div className="bbtn"><button className="b98" onClick={() => sys.close(w.id)}>Phew</button></div>}
    </div>
  );
}

// ---------------------------------------------------------------- ScanDisk / Defrag
export function DiskTool({ w }) {
  const sys = useSys(); const [p, setP] = useState(0);
  const defrag = w.props.kind === "defrag";
  useEffect(() => { if (p >= 100) return; const t = setTimeout(() => setP(x => Math.min(100, x + 5)), 180); return () => clearTimeout(t); }, [p]);
  return (
    <div style={{ padding: 12, minWidth: 290 }}>
      <p style={{ marginBottom: 6 }}>{defrag ? "Defragmenting drive C..." : "Scanning drive C for errors..."}</p>
      <div className="pbar"><i style={{ width: p + "%" }} /></div>
      {defrag && <div style={{ display: "grid", gridTemplateColumns: "repeat(24,1fr)", gap: 1, margin: "8px 0" }}>{Array.from({ length: 96 }, (_, i) => <span key={i} style={{ height: 8, background: i < p * .96 ? "#0000ff" : (i * 7) % 5 === 0 ? "#f00" : "#fff", border: "1px solid #808080" }} />)}</div>}
      <p style={{ marginTop: 8 }}>{p < 100 ? p + "% complete" : defrag ? "Done. It felt faster. It was not." : "No errors found. Probably."}</p>
      <div className="bbtn" style={{ padding: "8px 0 0" }}><button className="b98" onClick={() => sys.close(w.id)}>{p < 100 ? "Stop" : "Close"}</button></div>
    </div>
  );
}
