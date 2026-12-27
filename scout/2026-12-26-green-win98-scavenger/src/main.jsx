// GREEN PHONE EDIT: the desktop. Boot, windows, taskbar, Start menu, Run, context menu, shutdown, screensaver, easter eggs.
import { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { G, STAGE, useG, setStage, bump, egg, FS, getNode, lockedOn, tryUnlock, listDir, installMohave, mkdir, resolvePath, showPath } from "./fs.js";
import { APPS_ALL, APP_BY_SLUG, MOHAVE } from "./data.js";
import { Sys, CSS, Win, MessageBox, PasswordBox } from "./shell.jsx";
import { Explorer, Notepad, Terminal } from "./apps1.jsx";
import { IE, DialUp, Clippy, randomJoke } from "./apps2.jsx";
import { Minesweeper, Calc, Paint, Display, WinVer, Virus, DiskTool } from "./apps3.jsx";
import Screensaver from "./screensaver.jsx";
import { chime, shutdownChime, errorSound, ding, setMuted, muted, tada, ac, dialup } from "./audio.js";

installMohave(APPS_ALL);

const APP = {
  explorer: { title: "My Computer", icon: "🖥️", w: 440, C: Explorer },
  notepad: { title: "Untitled - Notepad", icon: "📝", w: 380, C: Notepad },
  dos: { title: "MS-DOS Prompt", icon: "⌨️", w: 500, C: Terminal },
  ie: { title: "Microsoft Internet Explorer", icon: "🌐", w: 540, C: IE },
  dialup: { title: "Dial-Up Networking", icon: "📞", w: 330, C: DialUp },
  winmine: { title: "Minesweeper", icon: "💣", w: 232, C: Minesweeper },
  calc: { title: "Calculator", icon: "🧮", w: 232, C: Calc },
  paint: { title: "untitled - Paint", icon: "🎨", w: 340, C: Paint },
  display: { title: "Display Properties", icon: "🖥️", w: 330, C: Display },
  winver: { title: "About Windows", icon: "🪟", w: 320, C: WinVer },
  virus: { title: "Windows", icon: "☠️", w: 320, C: Virus },
  scandisk: { title: "ScanDisk", icon: "🔍", w: 320, C: DiskTool, props: { kind: "scandisk" } },
  defrag: { title: "Disk Defragmenter", icon: "🧩", w: 330, C: DiskTool, props: { kind: "defrag" } },
};

const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
const MOHAVE_ROOT = ["C:", "Program Files", "Mohave.wtf"];

function App() {
  useG();
  const [phase, setPhase] = useState("boot"); // boot, desktop, safe, bsod, login
  const [bootPct, setBootPct] = useState(0); const [bootGo, setBootGo] = useState(false);
  const [wins, setWins] = useState([]); const zTop = useRef(1); const idc = useRef(1); const [active, setActive] = useState(null);
  const [dialogs, setDialogs] = useState([]); const [pwReq, setPwReq] = useState(null);
  const [startOpen, setStartOpen] = useState(false); const [menuPath, setMenuPath] = useState([]);
  const [ctx, setCtx] = useState(null); const [sel, setSel] = useState(null);
  const [ss, setSs] = useState(false); const [rain, setRain] = useState(false);
  const [runOpen, setRunOpen] = useState(false); const [runVal, setRunVal] = useState("");
  const [downOpen, setDownOpen] = useState(false); const [downMode, setDownMode] = useState("shut");
  const [clipShow, setClipShow] = useState(false); const [clipDismiss, setClipDismiss] = useState(false); const [joke, setJoke] = useState(null);
  const [soundOn, setSoundOn] = useState(true);
  const [tick, setTick] = useState(0);
  const idle = useRef(null); const kseq = useRef(0); const tapRef = useRef({ id: null, t: 0 }); const pokes = useRef({ start: 0, clock: 0, clip: 0, t: 0 });
  const cad = useRef(0); const hold = useRef(null);

  // ---------- boot
  useEffect(() => {
    if (phase !== "boot" || !bootGo) return;
    chime(); let p = 0;
    const id = setInterval(() => { p += 6; setBootPct(Math.min(100, p)); if (p >= 100) { clearInterval(id); setTimeout(() => { setPhase("desktop"); setTick(t => t + 1); }, 350); } }, 180);
    return () => clearInterval(id);
  }, [phase, bootGo]);
  useEffect(() => { if (phase === "desktop") { const t = setTimeout(() => setClipShow(true), 2500); return () => clearTimeout(t); } }, [phase, tick]);

  // ---------- idle screensaver
  const resetIdle = useCallback(() => { clearTimeout(idle.current); idle.current = setTimeout(() => setSs(true), G.ssMinutes * 60 * 1000); }, []);
  useEffect(() => { resetIdle(); return () => clearTimeout(idle.current); }, [resetIdle, G.ssMinutes]);

  // ---------- windows
  const focus = id => { setWins(ws => ws.map(w => w.id === id ? { ...w, z: ++zTop.current, min: false } : w)); setActive(id); setStartOpen(false); };
  const moveWin = (id, x, y) => setWins(ws => ws.map(w => w.id === id ? { ...w, x, y } : w));
  const close = id => { setWins(ws => ws.filter(w => w.id !== id)); setActive(a => a === id ? null : a); };
  const minimize = id => { setWins(ws => ws.map(w => w.id === id ? { ...w, min: true } : w)); setActive(null); };
  const toggleMax = id => setWins(ws => ws.map(w => w.id === id ? { ...w, max: !w.max } : w));
  const setTitle = useCallback((id, title) => setWins(ws => ws.map(w => w.id === id && w.title !== title ? { ...w, title } : w)), []);
  const alertBox = (d, cb) => { errorSound(); setDialogs(ds => [...ds, { ...d, cb }]); };

  const open = (key, props = {}) => {
    setStartOpen(false); setCtx(null);
    const special = {
      regedit: () => alertBox({ title: "Registry Editor", icon: "⛔", text: "Registry editing has been disabled by your administrator." }),
      doom: () => alertBox({ title: "DOOM", icon: "👹", text: "Not enough memory to run DOOM.\n\n(You need 4 MB. You have 640 KB of hope.)" }),
      cdsetup: () => alertBox({ title: "Setup", icon: "💿", text: "Please insert the disc labeled 'Disc 2'.\n\nThere is no disc 2. There was never a disc 2." }),
      aol: () => open("ie", { url: "aol://login" }),
      clippy: () => { setClipShow(true); setClipDismiss(false); setJoke(randomJoke()); },
    };
    if (special[key]) return special[key]();
    const a = APP[key]; if (!a) return;
    if (key === "dialup" && wins.some(w => w.app === "dialup")) return focus(wins.find(w => w.app === "dialup").id);
    const id = idc.current++; const vw = window.innerWidth; const ww = Math.min(a.w, vw - 6);
    const n = wins.length % 6;
    const x = vw < 520 ? Math.max(2, Math.floor((vw - ww) / 2)) : 24 + n * 26 + (id % 3) * 10;
    const y = 10 + n * 24;
    setWins(ws => [...ws, { id, app: key, title: props.title || a.title, icon: a.icon, x, y, w: ww, z: ++zTop.current, min: false, max: false, props: { ...(a.props || {}), ...props } }]);
    setActive(id);
  };
  const openText = (name, text) => open("notepad", { title: name + " - Notepad", text, readOnly: true });
  const openFile = (parts, edit) => {
    const n = getNode(parts); if (!n) return;
    const name = parts[parts.length - 1];
    if (lockedOn(parts)) return;
    if (n.t === "d") return open("explorer", { loc: { k: "fs", parts } });
    if (n.app === "exe") return open(n.run);
    if (n.app === "url") return open("ie", { url: n.url });
    if (n.app === "lnk") {
      if (n.target) return openFolder(n.target);
      return open(n.run);
    }
    if (n.app === "bmp") return open("paint", { art: n.art, title: name + " - Paint" });
    if (n.app === "wav") { dialup(); return alertBox({ title: "Media Player", icon: "🔊", text: "Playing dialup_remix.wav...\n\n(Yes, that is the real noise.)" }); }
    if (n.isLetter) setStage(STAGE.TEMPLATES);
    open("notepad", { title: name + " - Notepad", text: n.c, parts, hint: n.isLetter ? "One word in this letter doesn't quite belong. Find it." : null });
  };
  const openFolder = parts => {
    const lk = lockedOn(parts);
    if (lk) return password({ title: lk.at[lk.at.length - 1] + " - Enter Password", onOk: pw => { if (tryUnlock(parts, pw)) { open("explorer", { loc: { k: "fs", parts } }); return true; } return false; } });
    open("explorer", { loc: { k: "fs", parts } });
  };
  const password = req => setPwReq(req);

  // ---------- system actions
  const shutdown = () => { shutdownChime(); setDownOpen(false); setPhase("shut"); setWins([]); };
  const restart = () => { setDownOpen(false); setWins([]); setBootPct(0); setBootGo(false); setPhase("boot"); setClipShow(false); setClipDismiss(false); setJoke(null); };
  const bsod = () => { errorSound(); setPhase("bsod"); };
  const run = (raw) => {
    const t = raw.trim(); const l = t.toLowerCase().replace(/\.(exe|com)$/, "");
    setRunOpen(false); setRunVal("");
    const map = { cmd: "dos", command: "dos", notepad: "notepad", calc: "calc", winmine: "winmine", mspaint: "paint", paint: "paint", wordpad: "notepad", pbrush: "paint", iexplore: "ie", explorer: "explorer", regedit: "regedit", winver: "winver", scandisk: "scandisk", defrag: "defrag", rasphone: "dialup", clippy: "clippy", control: "display", desk: "display", aol: "aol" };
    if (map[l]) return open(map[l]);
    if (l === "msconfig") return alertBox({ title: "System Configuration", icon: "🛠️", text: "Selective startup: Please don't." });
    if (l === "dxdiag") return alertBox({ title: "DirectX Diagnostic Tool", icon: "🎮", text: "DirectX 6.1\nSound: yes\nGraphics: yes\nFun: unconfirmed" });
    if (l === "sol") return alertBox({ title: "Solitaire", icon: "🃏", text: "Solitaire was lost in the move. Try Minesweeper." });
    if (l === "bsod") return bsod();
    if (l === "shutdown") return shutdown();
    if (l === "restart" || l === "reboot") return restart();
    if (/^format\s+c:?$/.test(l)) return alertBox({ title: "Run", icon: "😬", text: "Nice try." });
    if (l === "xyzzy") return alertBox({ title: "Run", icon: "✨", text: "Nothing happens." });
    if (l === "matrix") return setRain(true);
    if (APP_BY_SLUG[l]) return open("ie", { url: APP_BY_SLUG[l].url });
    if ((/[.:]/.test(t) && !/^[a-z]:\\?/i.test(t) && !/\.(exe|bat|txt|ini|sys|dll|lnk|bmp|wav)$/i.test(t)) || /^https?:/.test(l)) return open("ie", { url: t });
    const p = resolvePath(t, ["C:"]); const n = p && getNode(p);
    if (n) return n.t === "d" ? openFolder(p) : openFile(p);
    alertBox({ title: t, icon: "⛔", text: `Cannot find the file '${t}' (or one of its components). Make sure the path and filename are correct and that all required libraries are available.` });
  };

  const sys = { open, openFile, openText, openFolder, close, focus, minimize, toggleMax, moveWin, setTitle, alert: alertBox, password, bsod, shutdown, restart, setStage,
    screensaver: () => setSs(true), clippyJoke: () => { setClipShow(true); setClipDismiss(false); setJoke(randomJoke()); } };

  // ---------- key handling: Konami, Ctrl+Alt+Del, idle
  useEffect(() => {
    const kd = e => {
      resetIdle();
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
        kseq.current = k === KONAMI[kseq.current] ? kseq.current + 1 : (k === KONAMI[0] ? 1 : 0);
        if (kseq.current === KONAMI.length) { kseq.current = 0; egg("konami"); setRain(true); tada(); setClipShow(true); setJoke("Up, up, down, down... you found it. Have a parade."); setTimeout(() => setRain(false), 6000); }
      }
      if (e.ctrlKey && e.altKey && (e.key === "Delete" || e.key === "Backspace")) {
        e.preventDefault(); if (Date.now() - cad.current < 3000) return restart(); cad.current = Date.now();
        alertBox({ title: "Close Program", icon: "🖥️", text: "Explorer\nSystray\n" + wins.map(w => w.title).join("\n") + "\n\nPress Ctrl+Alt+Del again to restart your computer. You will lose unsaved information in all programs that are running." });
      }
    };
    window.addEventListener("keydown", kd); return () => window.removeEventListener("keydown", kd);
  });

  // ---------- desktop icons
  const sysIcons = [
    ["My Computer", "🖥️", () => open("explorer", { loc: { k: "mycomputer" } })],
    ["My Documents", "📁", () => openFolder(["C:", "My Documents"])],
    ["Network Neighborhood", "🖧", () => open("explorer", { loc: { k: "network" } })],
    ["Recycle Bin", G.recycle.length ? "🗑️" : "🗑️", () => open("explorer", { loc: { k: "recycle" } })],
    ["Internet Explorer", "🌐", () => open("ie")],
    ["MS-DOS Prompt", "⌨️", () => open("dos")],
    ["mohave.wtf", "📂", () => openFolder(MOHAVE_ROOT)],
  ];
  const deskParts = ["C:", "Windows", "Desktop"];
  const deskKids = listDir(deskParts).map(([name, n]) => [name.replace(/\.(txt|lnk)$/i, ""), n.t === "d" ? "📁" : n.app === "lnk" ? "📁" : "📄", () => openFile([...deskParts, name]), name]);
  const icons = [...sysIcons.map(([l, e, a]) => ({ id: l, l, e, a })), ...deskKids.map(([l, e, a, id]) => ({ id: "d:" + id, l, e, a }))];
  const tapIcon = ic => {
    const now = Date.now();
    if (tapRef.current.id === ic.id && now - tapRef.current.t < 550) { tapRef.current = { id: null, t: 0 }; ic.a(); }
    else { tapRef.current = { id: ic.id, t: now }; setSel(ic.id); }
  };

  // ---------- start menu tree
  const mohaveMenu = MOHAVE.map(([c, l]) => ({ label: c, icon: "📂", items: l.map(([slug, host]) => ({ label: slug, icon: "🌐", action: () => open("ie", { url: APP_BY_SLUG[slug].url }) })) }));
  const START = [
    { label: "Programs", icon: "📚", items: [
      { label: "Accessories", icon: "🧰", items: [
        { label: "Calculator", icon: "🧮", action: () => open("calc") }, { label: "Notepad", icon: "📝", action: () => open("notepad") }, { label: "Paint", icon: "🎨", action: () => open("paint") },
        { label: "Dial-Up Networking", icon: "📞", action: () => open("dialup") },
        { label: "System Tools", icon: "🛠️", items: [{ label: "ScanDisk", icon: "🔍", action: () => open("scandisk") }, { label: "Disk Defragmenter", icon: "🧩", action: () => open("defrag") }] },
      ]},
      { label: "Games", icon: "🎮", items: [{ label: "Minesweeper", icon: "💣", action: () => open("winmine") }, { label: "Solitaire", icon: "🃏", action: () => run("sol") }, { label: "DOOM", icon: "👹", action: () => open("doom") }] },
      { label: "Mohave.wtf", icon: "🏜️", items: [{ label: "Open mohave.wtf", icon: "🌐", action: () => open("ie", { url: "https://mohave.wtf" }) }, ...mohaveMenu] },
      { label: "MS-DOS Prompt", icon: "⌨️", action: () => open("dos") },
      { label: "Internet Explorer", icon: "🌐", action: () => open("ie") },
      { label: "AOL", icon: "🔵", action: () => open("aol") },
      { label: "Windows Explorer", icon: "🖥️", action: () => open("explorer", { loc: { k: "fs", parts: ["C:"] } }) },
    ]},
    { label: "Favorites", icon: "⭐", items: [{ label: "MSN.com", icon: "🌐", action: () => open("ie") }, { label: "mohave.wtf", icon: "🏜️", action: () => open("ie", { url: "https://mohave.wtf" }) }, { label: "Napster", icon: "🎵", action: () => open("ie", { url: "http://www.napster.com" }) }] },
    { label: "Documents", icon: "📄", action: () => openFolder(["C:", "My Documents"]) },
    { label: "Settings", icon: "⚙️", items: [{ label: "Control Panel", icon: "🎛️", action: () => open("explorer", { loc: { k: "control" } }) }, { label: "Display", icon: "🖥️", action: () => open("display") }, { label: "Printers", icon: "🖨️", action: () => alertBox({ title: "Printers", icon: "🖨️", text: "PC LOAD LETTER" }) }] },
    { label: "Find", icon: "🔍", action: () => alertBox({ title: "Find: All Files", icon: "🔍", text: "Searching for: your keys, the dog, 1998...\n\n0 files found." }) },
    { label: "Help", icon: "❓", action: () => alertBox({ title: "Windows Help", icon: "❓", text: "Help is not available.\n\nHave you asked Clippy?" }) },
    { label: "Run...", icon: "🏃", action: () => { setRunOpen(true); setStartOpen(false); } },
    "---",
    { label: "Log Off Guest...", icon: "🔑", action: () => { setStartOpen(false); setPhase("login"); } },
    { label: "Shut Down...", icon: "⏻", action: () => { setStartOpen(false); setDownOpen(true); } },
  ];
  const levelItems = menuPath.reduce((items, lab) => (items.find(i => i.label === lab) || { items: [] }).items, START);

  const poke = (what) => {
    const p = pokes.current; const now = Date.now(); if (now - p.t > 4000) { p.start = 0; p.clock = 0; p.clip = 0; } p.t = now; p[what]++;
    if (what === "start" && p.start === 10) { p.start = 0; alertBox({ title: "Start", icon: "😠", text: "Stop poking me." }); egg("poke"); }
    if (what === "clock" && p.clock === 5) { p.clock = 0; egg("clock"); alertBox({ title: "Date/Time", icon: "🕒", text: "It is always 1998 somewhere." }); }
    if (what === "clip" && p.clip === 6) { p.clip = 0; egg("clippy"); setJoke("Ow. That is my eye."); setClipDismiss(false); }
  };

  const onDesktopCtx = e => {
    if (e.target.closest(".dicon,.win,.tbar,.sm,.ctx,.clip")) return;
    e.preventDefault(); setCtx({ x: Math.min(e.clientX, window.innerWidth - 160), y: Math.min(e.clientY, window.innerHeight - 160) });
  };

  // ---------- phases
  if (phase === "boot") return (
    <div className="app" onClick={() => !bootGo && setBootGo(true)} onKeyDown={() => !bootGo && setBootGo(true)} tabIndex={0}>
      <style>{CSS}</style>
      <div className="fs-full splash" style={{ position: "relative", flex: 1 }}>
        <div style={{ fontSize: 44, fontWeight: "bold", letterSpacing: 1 }}>Microsoft<span style={{ fontSize: 14 }}>®</span><br />Windows <span style={{ fontStyle: "italic" }}>98</span></div>
        {!bootGo ? <div className="blink" style={{ fontFamily: "Tahoma,Arial", fontSize: 14, marginTop: 20 }}>Tap anywhere or press any key to start</div>
          : <div className="pbar" style={{ width: 220, marginTop: 24 }}><i style={{ width: bootPct + "%" }} /></div>}
        <div style={{ fontFamily: "Tahoma,Arial", fontSize: 11, position: "absolute", bottom: 12 }}>Starting up... a garage-sale computer, 1998</div>
      </div>
      <div className="footer-space" />
    </div>);
  if (phase === "shut") return (
    <div className="app"><style>{CSS}</style>
      <div className="fs-full" style={{ position: "relative", flex: 1, background: "#000", color: "#ff8a00", fontFamily: "Tahoma,Arial", fontSize: 20 }} onClick={restart}>
        <div>It's now safe to turn off<br />your computer.</div><div style={{ fontSize: 11, color: "#a85c00" }}>(tap to turn it back on)</div>
      </div><div className="footer-space" /></div>);
  if (phase === "bsod") return (
    <div className="app" tabIndex={0} onKeyDown={() => setPhase("desktop")} onClick={() => setPhase("desktop")}><style>{CSS}</style>
      <div className="fs-full bsod" style={{ position: "relative", flex: 1, overflow: "auto" }}>
        <div style={{ background: "#aaa", color: "#00a", padding: "0 8px", alignSelf: "center" }}>Windows</div>
        <div>A fatal exception 0E has occurred at 0028:C0034B23 in VXD VMM(01) + 00014B23. The current application will be terminated.<br /><br />*  Press any key to terminate the current application.<br />*  Press CTRL+ALT+DEL again to restart your computer. You will lose any unsaved information in all applications.<br /><br />(Cause: Clippy. It is always Clippy.)<br /><br />Press any key to continue _</div>
      </div><div className="footer-space" /></div>);
  if (phase === "login") return (
    <div className="app"><style>{CSS}</style>
      <div className="fs-full splash" style={{ position: "relative", flex: 1 }}>
        <div className="box" style={{ color: "#000", textShadow: "none", textAlign: "left" }}>
          <div className="tb"><span className="tt">Enter Windows Password</span></div>
          <div style={{ padding: 12 }}><p>Type a user name and password to log on to Windows.</p><p style={{ margin: "8px 0 2px" }}>User name:</p><input defaultValue="Guest" className="sunk" style={{ width: "100%", padding: 3 }} aria-label="User name" /><p style={{ margin: "6px 0 2px" }}>Password:</p><input type="password" className="sunk" style={{ width: "100%", padding: 3 }} aria-label="Password" placeholder="(leave blank. nobody checks.)" /></div>
          <div className="bbtn"><button className="b98" onClick={() => { chime(); setPhase("desktop"); }}>OK</button><button className="b98" onClick={() => setPhase("desktop")}>Cancel</button></div>
        </div>
      </div><div className="footer-space" /></div>);

  const activeWin = wins.filter(w => !w.min).sort((a, b) => b.z - a.z)[0];
  const topDialog = dialogs[dialogs.length - 1];
  const clipVisible = clipShow && phase === "desktop";
  const showStageBubble = G.stage <= 2 && !clipDismiss;

  return (
    <Sys.Provider value={sys}>
      <div className="app" onPointerDown={resetIdle} onPointerMove={resetIdle}>
        <style>{CSS}</style>
        <div className="screen" style={{ background: G.wallpaper }} onContextMenu={onDesktopCtx}
          onPointerDown={e => {
            if (!e.target.closest(".dicon,.win,.tbar,.sm,.ctx,.clip")) { setSel(null); setStartOpen(false); setCtx(null); hold.current = setTimeout(() => setCtx({ x: Math.min(e.clientX, window.innerWidth - 160), y: Math.min(e.clientY, window.innerHeight - 160) }), 650); }
          }} onPointerUp={() => clearTimeout(hold.current)} onPointerMove={() => clearTimeout(hold.current)}>
          <div className="icons">
            {icons.map(ic => (
              <div key={ic.id} className={"dicon" + (sel === ic.id ? " sel" : "")} onClick={() => tapIcon(ic)} role="button" aria-label={ic.l}>
                <span className="em">{ic.e}</span><span className="lb">{ic.l}</span>
              </div>))}
          </div>

          {wins.map(w => { const A = APP[w.app]; return <Win key={w.id} w={w} active={activeWin && activeWin.id === w.id}><A.C w={w} /></Win>; })}

          {clipVisible && <Clippy stage={showStageBubble ? G.stage : 99} joke={joke}
            onAdvance={() => { if (G.stage < 2) setStage(G.stage + 1); else setClipDismiss(true); }}
            onDismiss={() => { setJoke(null); setClipDismiss(true); }}
            onJoke={() => { poke("clip"); if (G.stage <= 2 && clipDismiss && !joke) { setClipDismiss(false); } else { setJoke(randomJoke()); } }} />}

          {ctx && (
            <div className="ctx" style={{ left: ctx.x, top: ctx.y }}>
              {[["Arrange Icons", null], ["Refresh", () => { setTick(t => t + 1); setSel(null); }], "---",
                ["New Folder", () => { let n = "New Folder", i = 2; while (!mkdir(deskParts, n)) n = "New Folder (" + i++ + ")"; }],
                "---", ["Properties", () => open("display")]].map((it, i) => it === "---" ? <div key={i} className="ds" /> :
                <div key={i} className={"di" + (it[1] ? "" : " dis")} onClick={() => { setCtx(null); it[1] && it[1](); }}><span>{it[0]}</span></div>)}
            </div>)}

          {startOpen && (
            <div className="sm" onPointerDown={e => e.stopPropagation()}>
              <div className="stripe">Windows<b>98</b></div>
              <div className="smi" style={{ maxHeight: "calc(100vh - 140px)", overflow: "auto" }}>
                {menuPath.length > 0 && <div className="smr" onClick={() => setMenuPath(p => p.slice(0, -1))}><span className="em">◀</span><span><b>Back</b> · {menuPath[menuPath.length - 1]}</span></div>}
                {levelItems.map((it, i) => it === "---" ? <div key={i} className="ds" /> : (
                  <div key={it.label + i} className="smr" onClick={() => { if (it.items) setMenuPath(p => [...p, it.label]); else { setStartOpen(false); setMenuPath([]); it.action && it.action(); } }}>
                    <span className="em">{it.icon}</span><span>{it.label}</span>{it.items && <span className="ar">▶</span>}
                  </div>))}
              </div>
            </div>)}

          <div className="tbar" onPointerDown={e => e.stopPropagation()}>
            <button className={"b98 start" + (startOpen ? " on" : "")} onClick={() => { poke("start"); setStartOpen(s => !s); setMenuPath([]); setCtx(null); }}>🪟 Start</button>
            <div className="tsep" />
            <div style={{ display: "flex", gap: 3, flex: 1, minWidth: 0, overflow: "hidden" }}>
              {wins.map(w => (
                <button key={w.id} className={"b98 tw" + (activeWin && activeWin.id === w.id ? " on" : "")} onClick={() => (activeWin && activeWin.id === w.id) ? minimize(w.id) : focus(w.id)}>{w.icon} {w.title}</button>))}
            </div>
            <div className="tray">
              {G.online && <span title="Connected" onClick={() => open("dialup")} style={{ cursor: "pointer" }}>📞</span>}
              <span title={soundOn ? "Volume" : "Muted"} style={{ cursor: "pointer" }} onClick={() => { setSoundOn(s => { setMuted(s); return !s; }); }}>{soundOn ? "🔊" : "🔇"}</span>
              <Clock onPoke={() => poke("clock")} />
            </div>
          </div>
        </div>
        <div className="footer-space" />

        {runOpen && (
          <div className="ovl" onPointerDown={e => e.stopPropagation()}>
            <div className="box" style={{ width: 320 }}>
              <div className="tb"><span className="tt">Run</span></div>
              <div style={{ padding: 12 }}><div style={{ display: "flex", gap: 8, alignItems: "center" }}><span style={{ fontSize: 28 }}>🏃</span><span>Type the name of a program, folder, document, or Internet resource, and Windows will open it for you.</span></div>
                <div className="runbox" style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 10 }}>Open: <input autoFocus value={runVal} onChange={e => setRunVal(e.target.value)} onKeyDown={e => e.key === "Enter" && run(runVal)} aria-label="Run command" autoCapitalize="off" autoCorrect="off" /></div></div>
              <div className="bbtn"><button className="b98" onClick={() => run(runVal)}>OK</button><button className="b98" onClick={() => { setRunOpen(false); setRunVal(""); }}>Cancel</button></div>
            </div>
          </div>)}

        {downOpen && (
          <div className="ovl" onPointerDown={e => e.stopPropagation()}>
            <div className="box" style={{ width: 300 }}>
              <div className="tb"><span className="tt">Shut Down Windows</span></div>
              <div style={{ padding: 12 }}><div style={{ display: "flex", gap: 10, alignItems: "center" }}><span style={{ fontSize: 30 }}>💻</span><b>What do you want the computer to do?</b></div>
                {[["shut", "Shut down"], ["restart", "Restart"], ["dos", "Restart in MS-DOS mode"]].map(([v, l]) => <label key={v} style={{ display: "block", margin: "6px 0 0 40px" }}><input type="radio" name="dm" checked={downMode === v} onChange={() => setDownMode(v)} /> {l}</label>)}</div>
              <div className="bbtn"><button className="b98" onClick={() => { if (downMode === "shut") shutdown(); else if (downMode === "restart") restart(); else { setDownOpen(false); open("dos"); setWins(ws => ws.map(w => w.app === "dos" ? { ...w, max: true } : w)); } }}>OK</button><button className="b98" onClick={() => setDownOpen(false)}>Cancel</button></div>
            </div>
          </div>)}

        {pwReq && <PasswordBox title={pwReq.title} hintText={pwReq.hint} onOk={pw => { const ok = pwReq.onOk(pw); if (ok) { setPwReq(null); ding(); } return ok; }} onCancel={() => setPwReq(null)} />}
        {topDialog && <MessageBox d={topDialog} onClose={b => { setDialogs(ds => ds.slice(0, -1)); topDialog.cb && topDialog.cb(b); }} />}

        {rain && <div className="rain" onClick={() => setRain(false)}>{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ left: (i * 37) % 100 + "%", animationDuration: 3 + (i % 5) + "s", animationDelay: (i % 10) * 0.2 + "s" }}>{["📎", "💾", "🌵", "☎️", "🪟"][i % 5]}</i>)}</div>}
        {ss && <Screensaver onDismiss={() => { setSs(false); resetIdle(); }} />}
      </div>
    </Sys.Provider>
  );
}

function Clock({ onPoke }) {
  const f = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const [t, setT] = useState(f);
  useEffect(() => { const id = setInterval(() => setT(f()), 10000); return () => clearInterval(id); }, []);
  return <span onClick={onPoke} style={{ cursor: "default" }}>{t}</span>;
}

createRoot(document.getElementById("root")).render(<App />);
