// GREEN PHONE EDIT: Explorer, Notepad, MS-DOS prompt. All three read and write the same virtual file system.
import { useEffect, useRef, useState } from "react";
import { G, STAGE, useG, FS, getNode, resolvePath, listDir, lockedOn, tryUnlock, lockInfo, mkdir, writeFile, remove, iconFor, sizeOf, showPath, low, bump, egg } from "./fs.js";
import { APPS_ALL, APP_BY_SLUG, MOHAVE } from "./data.js";
import { MenuBar, useSys } from "./shell.jsx";
import { errorSound } from "./audio.js";

const crumb = parts => parts.length ? showPath(parts) : "My Computer";

// ---------------------------------------------------------------- Explorer
export function Explorer({ w }) {
  const sys = useSys(); useG();
  const [loc, setLoc] = useState(w.props.loc || { k: "fs", parts: ["C:"] });
  const [back, setBack] = useState([]);
  const [view, setView] = useState("large");
  const [sel, setSel] = useState(null);
  const [addr, setAddr] = useState("");
  const tap = useRef({ id: null, t: 0 });

  const go = (l, push = true) => { if (push) setBack(b => [...b, loc]); setLoc(l); setSel(null); };
  const enterFs = parts => {
    const lk = lockedOn(parts);
    if (lk) sys.password({ title: lk.at[lk.at.length - 1] + " - Enter Password", onOk: pw => { if (tryUnlock(parts, pw)) { go({ k: "fs", parts }); return true; } return false; } });
    else go({ k: "fs", parts });
  };

  let items = [], title = "My Computer";
  if (loc.k === "fs") {
    const parts = loc.parts;
    title = parts.length ? parts[parts.length - 1] : "My Computer";
    const n = getNode(parts);
    if (n && n.notReady) items = [];
    items = listDir(parts).map(([name, node]) => ({
      id: name, label: name, icon: iconFor(name, node), size: sizeOf(node), dir: node.t === "d",
      act: () => node.t === "d" ? enterFs([...parts, name]) : sys.openFile([...parts, name]),
    }));
  } else if (loc.k === "mycomputer") {
    items = [
      { id: "a", label: "3½ Floppy (A:)", icon: "💾", act: () => sys.alert({ title: "A:\\", icon: "⛔", text: "A:\\ is not accessible.\n\nThe device is not ready." }) },
      { id: "c", label: "WIN98 (C:)", icon: "🖴", act: () => go({ k: "fs", parts: ["C:"] }) },
      { id: "d", label: "ABANDON_ALL (D:)", icon: "💿", act: () => go({ k: "fs", parts: ["D:"] }) },
      { id: "cp", label: "Control Panel", icon: "🎛️", act: () => go({ k: "control" }) },
      { id: "dun", label: "Dial-Up Networking", icon: "📞", act: () => sys.open("dialup") },
      { id: "pr", label: "Printers", icon: "🖨️", act: () => sys.alert({ title: "Printers", icon: "🖨️", text: "PC LOAD LETTER" }) },
    ];
  } else if (loc.k === "control") {
    title = "Control Panel";
    items = [
      ["Display", "🖥️", () => sys.open("display")], ["System", "💻", () => sys.open("winver")],
      ["Date/Time", "🕒", () => sys.alert({ title: "Date/Time Properties", icon: "🕒", text: "It is " + new Date().toLocaleString() + ".\n\nThe clock was right once, in 1998." })],
      ["Modems", "📞", () => sys.open("dialup")], ["Sounds", "🔊", () => sys.alert({ title: "Sounds", icon: "🔊", text: "Startup sound: tada.wav\nShutdown sound: please-no.wav" })],
      ["Mouse", "🖱️", () => sys.alert({ title: "Mouse", icon: "🖱️", text: "Pointer speed: Fast.\nDouble-click speed: Whatever you can manage." })],
      ["Keyboard", "⌨️", () => sys.alert({ title: "Keyboard", icon: "⌨️", text: "Press any key to continue.\n(Where is the any key?)" })],
      ["Fonts", "🔤", () => go({ k: "fs", parts: ["C:", "Windows", "Fonts"] })],
      ["Add/Remove Programs", "📦", () => sys.alert({ title: "Add/Remove Programs", icon: "📦", text: "Installed:\n  Internet Explorer 5.5\n  AOL 5.0 (cannot be removed)\n  Minesweeper\n  Clippy (cannot be removed. he has tried.)" })],
      ["Network", "🌐", () => go({ k: "network" })],
    ].map(([label, icon, act]) => ({ id: label, label, icon, act }));
  } else if (loc.k === "network") {
    title = "Network Neighborhood";
    items = [
      { id: "ent", label: "Entire Network", icon: "🌐", act: () => sys.alert({ title: "Network", icon: "🌐", text: "The entire network is: a modem and a hope." }) },
      { id: "mom", label: "MOM-PC", icon: "🖥️", act: () => sys.alert({ title: "Network Neighborhood", icon: "⛔", text: "\\\\MOM-PC is not accessible.\n\nShe is on the phone again." }) },
      { id: "dad", label: "DADS-PC", icon: "🖥️", act: () => { egg("dad"); sys.alert({ title: "Network Neighborhood", icon: "⛔", text: "\\\\DADS-PC is not accessible.\n\nYou do not have permission to use this network resource. Contact the administrator of this server to find out if you have access permissions.\n\n(He took the computer away. It was never seen again.)" }); } },
      { id: "lr", label: "LIVING-ROOM", icon: "📺", act: () => sys.alert({ title: "Network Neighborhood", icon: "📺", text: "\\\\LIVING-ROOM is currently being used by someone else watching a movie." }) },
    ];
  } else if (loc.k === "recycle") {
    title = "Recycle Bin";
    items = G.recycle.map(([name, c], i) => ({
      id: name + i, label: name, icon: iconFor(name, { t: "f" }),
      act: () => {
        if (/virus/.test(name)) sys.open("virus");
        else sys.openText(name, c);
      },
    }));
  }

  useEffect(() => { sys.setTitle(w.id, title); }, [title]);
  useEffect(() => { setAddr(loc.k === "fs" ? showPath(loc.parts) : loc.k === "mycomputer" ? "My Computer" : title); }, [loc, title]);

  const up = () => {
    if (loc.k === "fs") { if (loc.parts.length > 1) go({ k: "fs", parts: loc.parts.slice(0, -1) }); else go({ k: "mycomputer" }); }
    else if (loc.k !== "mycomputer") go({ k: "mycomputer" });
  };
  const goBack = () => { setBack(b => { if (!b.length) return b; setLoc(b[b.length - 1]); setSel(null); return b.slice(0, -1); }); };
  const submitAddr = () => {
    const t = addr.trim().toLowerCase();
    if (t === "my computer" || t === "") return go({ k: "mycomputer" });
    if (t === "control panel") return go({ k: "control" });
    if (t === "recycle bin") return go({ k: "recycle" });
    const p = resolvePath(addr, loc.k === "fs" ? loc.parts : ["C:"]);
    const n = p && getNode(p);
    if (n && n.t === "d") enterFs(p);
    else if (n) sys.openFile(p);
    else { errorSound(); sys.alert({ title: "Explorer", icon: "⛔", text: `Cannot find '${addr}'. Make sure the path is correct.` }); }
  };
  const pick = it => {
    const now = Date.now();
    if (tap.current.id === it.id && now - tap.current.t < 550) { tap.current = { id: null, t: 0 }; it.act(); }
    else { tap.current = { id: it.id, t: now }; setSel(it.id); }
  };
  const newFolder = () => {
    if (loc.k !== "fs") return;
    let n = "New Folder", i = 2; while (!mkdir(loc.parts, n)) n = "New Folder (" + i++ + ")";
  };
  const menus = [
    { label: "File", items: [
      { label: "New Folder", action: loc.k === "fs" ? newFolder : null },
      { label: "Open", action: () => { const it = items.find(i => i.id === sel); it && it.act(); } },
      "---",
      loc.k === "recycle" ? { label: "Empty Recycle Bin", action: () => { G.recycle = []; bump(); } } : { label: "Delete", action: () => { if (loc.k === "fs" && sel) remove([...loc.parts, sel]); } },
      "---",
      { label: "Close", action: () => sys.close(w.id) },
    ]},
    { label: "Edit", items: [{ label: "Select All" }, { label: "Invert Selection" }] },
    { label: "View", items: [
      { label: "Large Icons", check: view === "large", action: () => setView("large") },
      { label: "List", check: view === "list", action: () => setView("list") },
      "---", { label: "Refresh", key: "F5", action: () => setLoc({ ...loc }) },
    ]},
    { label: "Go", items: [
      { label: "Back", action: goBack }, { label: "Up One Level", action: up }, "---",
      { label: "My Computer", action: () => go({ k: "mycomputer" }) },
      { label: "C:\\", action: () => go({ k: "fs", parts: ["C:"] }) },
      { label: "Recycle Bin", action: () => go({ k: "recycle" }) },
    ]},
    { label: "Help", items: [{ label: "About Windows 98", action: () => sys.open("winver") }] },
  ];
  return (
    <div className="explorer" style={{ minHeight: 0, flex: 1, display: "flex", flexDirection: "column" }}>
      <MenuBar menus={menus} />
      <div className="addr">
        <button className="b98" style={{ minWidth: 0, padding: "2px 8px" }} onClick={goBack} aria-label="Back">◀</button>
        <button className="b98" style={{ minWidth: 0, padding: "2px 8px" }} onClick={up} aria-label="Up">⬆</button>
        <input value={addr} onChange={e => setAddr(e.target.value)} onKeyDown={e => e.key === "Enter" && submitAddr()} aria-label="Address" />
      </div>
      <div className="wc" style={{ maxHeight: "none" }}>
        <div className={"files " + view} style={{ minHeight: 170 }}>
          {items.length === 0 && <span style={{ color: "#808080" }}>{loc.k === "fs" && getNode(loc.parts)?.notReady ? "" : "(empty)"}</span>}
          {items.map(it => (
            <div key={it.id} className={"fic" + (sel === it.id ? " sel" : "")} onClick={() => pick(it)}>
              <span className="em">{it.icon}</span><span>{it.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="status"><span>{items.length} object(s)</span>{loc.k === "fs" && <span>{crumb(loc.parts)}</span>}</div>
    </div>
  );
}

// ---------------------------------------------------------------- Notepad
export function Notepad({ w }) {
  const sys = useSys();
  const p = w.props;
  const [text, setText] = useState(p.text ?? "");
  const [parts] = useState(p.parts || null);
  const [dirty, setDirty] = useState(false);
  const save = () => {
    if (parts) { writeFile(parts.slice(0, -1), parts[parts.length - 1], text); }
    else { let n = "untitled.txt"; writeFile(["C:", "My Documents"], n, text); sys.alert({ title: "Notepad", icon: "💾", text: "Saved as C:\\My Documents\\untitled.txt" }); }
    setDirty(false);
  };
  const menus = [
    { label: "File", items: [
      { label: "New", action: () => { setText(""); setDirty(false); } },
      { label: "Open...", action: () => sys.open("explorer", { loc: { k: "fs", parts: ["C:", "My Documents"] } }) },
      { label: "Save", action: save },
      "---", { label: "Exit", action: () => sys.close(w.id) },
    ]},
    { label: "Edit", items: [
      { label: "Time/Date", key: "F5", action: () => setText(t => t + new Date().toLocaleString()) },
      { label: "Clear", action: () => setText("") },
    ]},
    { label: "Help", items: [{ label: "About Notepad", action: () => sys.alert({ title: "About Notepad", icon: "📝", text: "Notepad\nWindows 98\n\nIt does one thing and it does it." }) }] },
  ];
  return (
    <>
      <MenuBar menus={menus} />
      <div className="wc" style={{ maxHeight: "none", display: "flex", flexDirection: "column" }}>
        <textarea className="np" rows={12} value={text} readOnly={!!p.readOnly} onChange={e => { setText(e.target.value); setDirty(true); }} spellCheck={false} />
        {p.hint && <div className="hint" style={{ margin: 3 }}>💡 <em>{p.hint}</em></div>}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- MS-DOS prompt
const DATE = "12-26-98  6:01a";
const pad = (s, n) => (s + " ".repeat(n)).slice(0, n);
const PROMPT_COLORS = { 0: "#000", 1: "#0000aa", 2: "#00aa00", 3: "#00aaaa", 4: "#aa0000", 5: "#aa00aa", 6: "#aa5500", 7: "#c0c0c0", 8: "#555", 9: "#5555ff", A: "#55ff55", B: "#55ffff", C: "#ff5555", D: "#ff55ff", E: "#ffff55", F: "#fff" };

export function Terminal({ w }) {
  const sys = useSys(); useG();
  const [lines, setLines] = useState(["Microsoft(R) Windows 98", "   (C)Copyright Microsoft Corp 1981-1998.", "", "Type HELP for commands. Some of them even work.", ""]);
  const [cwd, setCwd] = useState(["C:", "Windows"]);
  const [val, setVal] = useState("");
  const [colors, setColors] = useState({ bg: "#000", fg: "#c0c0c0" });
  const hist = useRef([]), hi = useRef(0), timers = useRef([]), pending = useRef(null), box = useRef(null), inp = useRef(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [lines, busy]);
  const out = (...ls) => setLines(l => [...l, ...ls.flatMap(x => String(x).split("\n"))]);
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.current.push(t); };
  const seq = (arr, ms, done) => { setBusy(true); arr.forEach((l, i) => later(() => out(l), ms * (i + 1))); later(() => { setBusy(false); done && done(); }, ms * (arr.length + 1)); };
  const prompt = () => cwd.join("\\").toUpperCase() + (cwd.length === 1 ? "\\" : "") + ">";

  const target = (arg) => { const p = resolvePath(arg, cwd); return p; };
  const guard = (parts) => {
    const lk = lockedOn(parts);
    if (lk) { out("Access denied.", `"${lk.at[lk.at.length - 1]}" is password protected.`, "Type UNLOCK <password> to open it."); return true; }
    return false;
  };

  const dir = (arg, wide) => {
    const parts = arg ? target(arg) : cwd;
    if (!parts) return out("File not found");
    if (parts.length && getNode(parts)?.notReady) return out("Not ready reading drive A", "Abort, Retry, Fail?");
    if (guard(parts)) return;
    const n = getNode(parts);
    if (!n || n.t !== "d") return out("File not found");
    const lab = FS.root.kids[parts[0]]?.label || "";
    const ents = listDir(parts);
    const res = [` Volume in drive ${parts[0][0]} is ${lab || "(no label)"}`, " Volume Serial Number is 3F2A-91C7", ` Directory of ${showPath(parts).toUpperCase()}`, ""];
    if (wide) { res.push(ents.map(([k, c]) => c.t === "d" ? "[" + k.toUpperCase() + "]" : k.toUpperCase()).join("  ")); }
    else {
      if (parts.length > 1) { res.push(pad(".", 14) + "<DIR>        " + DATE, pad("..", 14) + "<DIR>        " + DATE); }
      ents.forEach(([k, c]) => {
        const nm = k.toUpperCase();
        res.push(pad(nm.length > 14 ? nm.slice(0, 12) + "~1" : nm, 14) + (c.t === "d" ? "<DIR>        " : pad("", 6) + pad(String(sizeOf(c)), 7)) + DATE);
      });
    }
    const files = ents.filter(([, c]) => c.t === "f"), dirs = ents.length - files.length;
    res.push(`      ${files.length} file(s)   ${files.reduce((a, [, c]) => a + sizeOf(c), 0).toLocaleString()} bytes`, `      ${dirs} dir(s)   1,412,096,000 bytes free`);
    out(...res);
  };

  const treeOf = (parts, prefix = "", depth = 0) => {
    const res = [];
    const ents = listDir(parts).filter(([, c]) => c.t === "d");
    ents.forEach(([k, c], i) => {
      res.push(prefix + (i === ents.length - 1 ? "└── " : "├── ") + k.toUpperCase());
      if (depth < 2 && !(c.lock && !c.lock.open)) res.push(...treeOf([...parts, k], prefix + (i === ents.length - 1 ? "    " : "│   "), depth + 1));
    });
    return res;
  };

  const openThing = (name) => {
    const slug = name.replace(/\.url$/i, "");
    if (APP_BY_SLUG[slug]) { sys.open("ie", { url: APP_BY_SLUG[slug].url }); return out("Starting " + slug + "..."); }
    const p = resolvePath(name, cwd); const n = p && getNode(p);
    if (n && n.t === "f") { sys.openFile(p); return out("Starting " + name.toUpperCase() + "..."); }
    return runProgram(name, true);
  };

  const PROGRAMS = { notepad: "notepad", edit: "notepad", calc: "calc", winmine: "winmine", mine: "winmine", minesweeper: "winmine", mspaint: "paint", paint: "paint", pbrush: "paint", iexplore: "ie", explorer: "explorer", aol: "aol", regedit: "regedit", winver: "winver", control: "display", dialer: "dialup", rasphone: "dialup", clippy: "clippy", scandisk: "scandisk", defrag: "defrag" };
  const runProgram = (cmd, quiet) => {
    const k = PROGRAMS[low(cmd.replace(/\.(exe|com)$/i, ""))];
    if (!k) return false;
    if (!quiet) out("Starting " + cmd.toUpperCase() + "...");
    sys.open(k); return true;
  };

  const COMMANDS = {
    help: () => out("Supported commands:", "  CD  CLS  COPY  DATE  DEL  DIR  ECHO  EXIT  MD  RD  TIME  TREE  TYPE  VER  VOL", "  START <file|program>   run something        UNLOCK <password>  open a locked folder", "  EDIT <file>  PING  IPCONFIG  MEM  CHKDSK  SCANDISK  DEFRAG  COLOR  FORMAT", "  MOHAVE  mohave.wtf apps (try MOHAVE, MOHAVE RANDOM, MOHAVE <word>)", "", "Everything else: guess. There are a lot of secrets in here."),
    ver: () => out("", "Windows 98 [Version 4.10.2222]"),
    cls: () => setLines([]),
    exit: () => sys.close(w.id),
    date: () => out("Current date is " + new Date().toDateString()),
    time: () => out("Current time is " + new Date().toLocaleTimeString()),
    vol: () => out(" Volume in drive C is WIN98", " Volume Serial Number is 3F2A-91C7"),
    echo: (a) => out(a || "ECHO is on"),
    dir: (a) => { const wide = /\/w/i.test(a); dir(a.replace(/\/\w+/g, "").trim(), wide); },
    ls: () => { out("Bad command or file name", "(this is DOS. try DIR. i will do it for you this once.)"); dir(""); },
    cat: () => out("Bad command or file name", "(try TYPE)"),
    cd: (a) => {
      if (!a) return out(cwd.join("\\").toUpperCase() + (cwd.length === 1 ? "\\" : ""));
      const p = target(a.replace(/^\/d\s*/i, ""));
      if (!p) return out("Invalid directory");
      if (getNode(p)?.notReady) return out("Not ready reading drive A", "Abort, Retry, Fail?");
      if (getNode(p)?.t !== "d") return out("Invalid directory");
      if (guard(p)) return;
      setCwd(p);
    },
    type: (a) => {
      if (!a) return out("Required parameter missing");
      const p = target(a); const n = p && getNode(p);
      if (!n) return out("File not found - " + a.toUpperCase());
      if (n.t === "d") return out("Access denied - " + a.toUpperCase());
      if (guard(p)) return;
      out(n.c || "");
      if (n.isLetter && G.stage < STAGE.TEMPLATES) sys.setStage(STAGE.TEMPLATES);
    },
    md: (a) => { if (!a) return out("Required parameter missing"); const p = resolvePath(a, cwd); if (p) return out("Directory already exists"); const parts = a.replace(/\//g, "\\").split("\\"); const nm = parts.pop(); const par = parts.length ? resolvePath(parts.join("\\"), cwd) : cwd; if (!par || !mkdir(par, nm)) out("Unable to create directory"); },
    rd: (a) => { const p = a && target(a); if (!p) return out("Invalid path, not directory,", "or directory not empty"); const n = getNode(p); if (n.t !== "d" || Object.keys(n.kids).length) return out("Invalid path, not directory,", "or directory not empty"); remove(p); },
    del: (a) => { if (!a) return out("Required parameter missing"); const p = target(a); const n = p && getNode(p); if (!n || n.t !== "f") return out("File not found"); if (/windows|command\.com|io\.sys/i.test(showPath(p))) { return out("Access denied. (Nice try.)"); } remove(p); out("Moved to the Recycle Bin. (Yes, DOS does that now. Don't ask.)"); },
    copy: (a) => { const [s, d] = a.split(/\s+/); const p = s && target(s); const n = p && getNode(p); if (!n || n.t !== "f") return out("File not found"); if (!d) return out("Required parameter missing"); const dp = target(d); const dn = dp && getNode(dp); if (dn && dn.t === "d") { writeFile(dp, p[p.length - 1], n.c); out("        1 file(s) copied"); } else { const nm = d.split("\\").pop(); const par = d.includes("\\") ? resolvePath(d.split("\\").slice(0, -1).join("\\") || "\\", cwd) : cwd; if (par && writeFile(par, nm, n.c)) out("        1 file(s) copied"); else out("Invalid destination"); } },
    tree: () => out(cwd.join("\\").toUpperCase(), ...treeOf(cwd)),
    mem: () => out("", "Memory Type        Total       Used       Free", "----------------  --------   --------   --------", "Conventional          640K        48K       592K", "Extended (XMS)     63,488K    12,120K    51,368K", "", "Largest executable program size      592K", "(Not enough for DOOM. Never was.)"),
    chkdsk: () => out("", "  1,987,654,400 bytes total disk space", "        512,000 bytes in 12 hidden files", "    574,611,456 bytes in 1,418 files", "  1,412,096,000 bytes available on disk", "", "No errors found. Probably."),
    scandisk: () => { out("Microsoft ScanDisk", ""); seq(["Checking directory structure...", "Checking file allocation table...", "Checking file system...", "Checking surface... [##########] 100%", "", "ScanDisk found no errors on drive C."], 450); },
    defrag: () => { out("Disk Defragmenter"); const bars = []; for (let i = 1; i <= 10; i++) bars.push("[" + "█".repeat(i) + "░".repeat(10 - i) + "] " + i * 10 + "%"); seq([...bars, "Defragmentation complete. It felt faster. It was not."], 260); },
    format: (a) => {
      if (!/^[a-z]:$/i.test(a.trim())) return out("Required parameter missing");
      if (/^a:/i.test(a.trim())) return out("Not ready reading drive A", "Abort, Retry, Fail?");
      out("", "WARNING, ALL DATA ON NON-REMOVABLE DISK", "DRIVE " + a.trim().toUpperCase() + " WILL BE LOST!", "Proceed with Format (Y/N)?");
      pending.current = (ans) => {
        pending.current = null;
        if (!/^y/i.test(ans)) return out("Format aborted. Good call.");
        const rows = []; for (let i = 10; i <= 100; i += 10) rows.push("Formatting 1,987.0M   " + i + " percent completed.");
        seq([...rows, "", "Format complete.", "", "...just kidding. Nothing was touched. This is a simulation, and your homework is still in the Recycle Bin."], 220, () => egg("format"));
      };
    },
    deltree: (a) => out("Delete directory " + (a || "?").toUpperCase() + " and all its subdirectories?", "[yn]? n", "(The answer is always no.)"),
    ping: (a) => {
      const h = (a || "").trim(); if (!h) return out("Bad IP address.");
      const app = APPS_ALL.find(x => x.host.startsWith(h.replace(/\.vercel\.app$/, "")) || x.slug === h);
      const ip = app ? "76.76.21." + (21 + (app.slug.length % 200)) : "192.168.0." + (h.length + 2);
      out("", "Pinging " + h + " [" + ip + "] with 32 bytes of data:", "");
      if (/dad|dads-pc/i.test(h)) return seq(Array(4).fill("Request timed out."), 700, () => out("", "Ping statistics: Sent = 4, Received = 0, Lost = 4 (100% loss)", "(He is not coming back online.)"));
      seq([1, 2, 3, 4].map(i => `Reply from ${ip}: bytes=32 time=${Math.floor(120 + Math.random() * 400)}ms TTL=52`), 700, () => out("", "Ping statistics for " + ip + ": Sent = 4, Received = 4, Lost = 0 (0% loss)", "Connection speed: 28.8 kbps (on a good day)"));
    },
    ipconfig: () => out("", "Windows 98 IP Configuration", "", "0 Ethernet adapter :", "   IP Address. . . . . . . . . : 192.168.0.4", "   Subnet Mask . . . . . . . . : 255.255.255.0", "   Default Gateway . . . . . . : 192.168.0.1", "   Modem . . . . . . . . . . . : " + (G.online ? "Connected at 53.3 kbps" : "Not connected")),
    winipcfg: () => COMMANDS.ipconfig(),
    tracert: (a) => seq(["Tracing route to " + (a || "somewhere") + " over a maximum of 30 hops:", "  1   180 ms   190 ms   175 ms  modem-pool.isp.net", "  2   210 ms   230 ms   205 ms  somewhere-in-ohio.net", "  3   Request timed out.", "  4   440 ms   450 ms   430 ms  " + (a || "somewhere"), "Trace complete."], 600),
    color: (a) => { const s = (a || "").trim().toUpperCase(); if (s.length === 2 && PROMPT_COLORS[s[0]] && PROMPT_COLORS[s[1]] && s[0] !== s[1]) setColors({ bg: PROMPT_COLORS[s[0]], fg: PROMPT_COLORS[s[1]] }); else if (!s) setColors({ bg: "#000", fg: "#c0c0c0" }); else out("Invalid color. Try COLOR 0A."); },
    start: (a) => { if (!a) return out("Required parameter missing"); openThing(a.replace(/^"|"$/g, "")); },
    win: () => out("Windows is already running. Please close the windows you are not using. Thank you."),
    edit: (a) => { const p = a && target(a); const n = p && getNode(p); if (p && n && n.t === "f") { if (guard(p)) return; sys.openFile(p, true); } else sys.open("notepad", { text: "" }); },
    unlock: (a) => {
      if (!a) return out("Usage: UNLOCK <password>", "Some folders will not open until you say the right word.");
      const n = lockInfo(a);
      if (n) { n.lock.open = true; if (n.lock.id === "old") sys.setStage(STAGE.OLD_UNLOCKED); bump(); out("Password accepted.", n.lock.id === "old" ? "OLD STUFF is now open." : "SECRET is now open."); }
      else out("Incorrect password. (No folder here uses that password.)");
    },
    mohave: (a) => {
      const q = (a || "").trim().toLowerCase();
      if (!q) return out("mohave.wtf: " + APPS_ALL.length + " apps in " + MOHAVE.length + " categories", "", ...MOHAVE.map(([c, l]) => "  " + pad(c, 32) + l.length), "", "MOHAVE <word> searches. MOHAVE RANDOM opens a surprise. START <slug> opens an app.");
      if (q === "random") { const x = APPS_ALL[Math.floor(Math.random() * APPS_ALL.length)]; out("Opening " + x.slug + " ..."); return sys.open("ie", { url: x.url }); }
      const hits = APPS_ALL.filter(x => x.slug.includes(q) || x.cat.toLowerCase().includes(q));
      if (!hits.length) return out("No apps match '" + q + "'.");
      out(hits.length + " match(es):", ...hits.slice(0, 40).map(x => "  " + pad(x.slug, 24) + x.host), hits.length > 40 ? "  ...and " + (hits.length - 40) + " more" : "");
    },
    pajamastan: () => out("", "PAJAMASTAN", "  Ministry of Applied Science and Vibes", "  Primary export : vibe code", "  Status         : lounging", "  Border control : honor system", ""),
    whoami: () => out("Guest. (Not an administrator. Not a hacker. Not yet.)"),
    hello: () => out("Hello, Guest."), hi: () => out("Hello, Guest."),
    sudo: () => out("This is DOS. There is no sudo.", "There is only Y/N and regret."),
    xyzzy: () => out("Nothing happens."), plugh: () => out("Nothing happens. Again."),
    "42": () => out("The answer to the ultimate question. Sadly, the question is not on this disk."),
    doom: () => out("DOOM requires 4 MB of RAM.", "You have 640K conventional. Press any key to be sad."),
    matrix: () => seq(["Wake up, Guest...", "The Matrix has you...", "Follow the white rabbit.", "Knock, knock, Guest."], 900),
    bsod: () => sys.bsod(),
    clippy: () => sys.clippyJoke(),
    dir_: () => {},
    fdisk: () => out("Your hard drive has one partition.", "It would like to keep it."),
    debug: () => out("-q"), mode: () => out("Device CON status: code page 437"),
    path: () => out("PATH=C:\\WINDOWS;C:\\WINDOWS\\COMMAND"), set: () => out("PATH=C:\\WINDOWS;C:\\WINDOWS\\COMMAND", "PROMPT=$p$g", "BLASTER=A220 I5 D1 T4", "COMSPEC=C:\\COMMAND.COM"),
    prompt: () => out("The prompt will stay as it is. It has seen things."), title: (a) => sys.setTitle(w.id, a || "MS-DOS Prompt"),
    format_: () => {}, telnet: () => out("Connecting to the BBS...", "Connect failed. The BBS was shut down in 1996."),
    nslookup: () => out("*** Can't find server name for address. Try asking Clippy."),
    reboot: () => sys.restart(), shutdown: () => sys.shutdown(), restart: () => sys.restart(),
    rem: () => {}, "::": () => {},
  };

  const run = (raw) => {
    const line = raw.trim();
    out(prompt() + raw);
    if (pending.current) return pending.current(line);
    if (!line) return;
    if (/^rm\s+-rf/i.test(line)) return out("Bad command or file name.", "Also, rude.");
    if (/^cd\.\.$/i.test(line)) return COMMANDS.cd("..");
    if (/^cd\\$/i.test(line)) return COMMANDS.cd("\\");
    if (/^[a-z]:$/i.test(line)) { const p = resolvePath(line.toUpperCase() + "\\", cwd); if (p && getNode(p)?.notReady) return out("Not ready reading drive A", "Abort, Retry, Fail?"); if (p) return setCwd(p.length === 1 ? p : p); return out("Invalid drive specification"); }
    const m = line.match(/^(\S+?)(?:\s+(.*))?$/); const cmd = low(m[1]); const arg = (m[2] || "").replace(/"/g, "").trim();
    const direct = cmd.replace(/\.(exe|com|bat)$/i, "");
    if (COMMANDS[cmd]) return COMMANDS[cmd](arg);
    if (COMMANDS[direct] && direct !== cmd) return COMMANDS[direct](arg);
    if (APP_BY_SLUG[direct]) return openThing(direct);
    if (runProgram(m[1])) return;
    const p = resolvePath(m[1], cwd); const n = p && getNode(p);
    if (n && n.t === "f" && n.app === "exe") return openThing(m[1]);
    out("Bad command or file name");
  };

  const submit = () => {
    const v = val; setVal(""); if (busy && !pending.current) { return; }
    if (v.trim()) { hist.current.push(v); hi.current = hist.current.length; }
    run(v);
  };
  const key = e => {
    if (e.key === "Enter") submit();
    else if (e.key === "ArrowUp") { e.preventDefault(); if (hi.current > 0) { hi.current--; setVal(hist.current[hi.current] || ""); } }
    else if (e.key === "ArrowDown") { e.preventDefault(); if (hi.current < hist.current.length - 1) { hi.current++; setVal(hist.current[hi.current]); } else { hi.current = hist.current.length; setVal(""); } }
    else if (e.key === "Tab") {
      e.preventDefault();
      const m = val.match(/^(.*?)(\S*)$/); const base = m[2].toLowerCase(); if (!base) return;
      const hit = listDir(cwd).map(([k]) => k).find(k => low(k).startsWith(base));
      if (hit) setVal(m[1] + (hit.includes(" ") ? '"' + hit + '"' : hit));
    }
  };
  return (
    <div className="dos" ref={box} style={{ background: colors.bg, color: colors.fg, width: "100%" }} onClick={() => { if (!window.getSelection().toString()) inp.current && inp.current.focus(); }}>
      {lines.map((l, i) => <div key={i} style={{ minHeight: "1.25em" }}>{l}</div>)}
      {!busy && <div className="row"><span>{pending.current ? "" : prompt()}</span><input ref={inp} autoFocus value={val} onChange={e => setVal(e.target.value)} onKeyDown={key} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} style={{ color: colors.fg, caretColor: colors.fg }} aria-label="DOS command line" /></div>}
    </div>
  );
}
