// GREEN PHONE EDIT: shared virtual file system and game store used by Explorer, Notepad and the DOS prompt.
import { useEffect, useState } from "react";

export const STAGE = { START: 0, HINT1: 1, HINT2: 2, TEMPLATES: 3, OLD_UNLOCKED: 4, HOTMAIL: 5, AOL: 6 };
export const OLD_STUFF_PW = "wandering";
export const AOL_PW = "sunshine99";
export const SECRET_PW = "lighthouse";

// ---- tiny store -------------------------------------------------------------
const listeners = new Set();
export const G = {
  stage: 0, online: false, wallpaper: "#008080", ssMinutes: 2,
  recycle: [
    ["homework_final_FINAL2.doc", "I did not do my homework. This file is a lie."],
    ["definitely_not_a_virus.exe", "MZ"],
    ["napster_setup.exe", "MZ"],
    ["tamagotchi_save.dat", "The tamagotchi did not make it."],
  ],
  found: {}, // easter eggs found
};
export const bump = () => listeners.forEach(f => f());
export function useG() {
  const [, set] = useState(0);
  useEffect(() => { const f = () => set(n => n + 1); listeners.add(f); return () => listeners.delete(f); }, []);
  return G;
}
export function setStage(n) { if (n > G.stage) { G.stage = n; bump(); } }
export function egg(name) { if (!G.found[name]) { G.found[name] = true; bump(); return true; } return false; }

// ---- file system ------------------------------------------------------------
const D = (kids = {}, extra = {}) => ({ t: "d", kids, ...extra });
const F = (c = "", extra = {}) => ({ t: "f", c, ...extra });

const LETTER =
`Dear Friend,

I've been meaning to write this for a while now.
Life out here has been quiet mostly. The dog got
out again last Tuesday, spent the afternoon just
wandering the neighborhood like he owned it.

I keep meaning to sort through that old box in the
hallway. You know the one. Always putting it off.

Anyway, hope things are well on your end. Write
back when you can.

    - J`;

const MANUAL = [
  "THE LITTLE BOOK OF DIAL TONES",
  "A Handbook for Patient Modem Owners",
  "",
  "[page 1]",
  "Chapter 1: The Sound of Connecting",
  "Every modem sings the same song, and every song means wait.",
  "You will hear tones, then a hiss, then a screech like a kettle.",
  "",
  "[page 41]",
  "Chapter 8: Busy Signals",
  "If the line is busy, do not pick up the phone.",
  "Your sister is probably talking to her friend again.",
  "",
  "[page 42]",
  "Chapter 9: Keeping the Signal Alive",
  "Every harbor town kept a record of passing ships.",
  "The keeper tended the lighthouse every single night.",
  "He wrote the weather in a book and the book in a drawer.",
  "",
  "[page 43]",
  "Chapter 10: Goodbye, Dial Tone",
  "One day the line will be quiet and nobody will notice.",
].join("\n");

function mohaveTree() {
  const root = {};
  // filled in lazily by setMohave()
  return root;
}

export const FS = {
  root: D({
    "C:": D({
      "Windows": D({
        "Desktop": D({
          "OLD STUFF": F("", { app: "lnk", target: ["C:", "OLD STUFF"], needStage: 3 }),
          "sticky.txt": F("remember:\n  the little book of dial tones\n  page 42, line 3, word 5\n\n(for the second box. not the first one.)", { needStage: 4 }),
        }),
        "Help": D({ "manual.txt": F(MANUAL), "windows.hlp": F("Help is not available. Have you tried turning it off and on again?") }),
        "Fonts": D({ "arial.ttf": F("font"), "comic.ttf": F("You have discovered the forbidden font.") }),
        "Temp": D({ "~wrd0001.tmp": F("(empty)") }),
        "Command": D({ "mem.exe": F("MZ") }),
        "Start Menu": D({ "Programs": D() }),
        "system.ini": F("[boot]\nshell=Explorer.exe\n[386Enh]\nmouse=*vmd\n"),
        "win.ini": F("[windows]\nload=\nrun=\nNullPort=None\n[Desktop]\nWallpaper=(None)\n"),
        "notepad.exe": F("MZ", { app: "exe", run: "notepad" }),
        "calc.exe": F("MZ", { app: "exe", run: "calc" }),
        "winmine.exe": F("MZ", { app: "exe", run: "winmine" }),
        "mspaint.exe": F("MZ", { app: "exe", run: "paint" }),
        "explorer.exe": F("MZ", { app: "exe", run: "explorer" }),
        "regedit.exe": F("MZ", { app: "exe", run: "regedit" }),
        "winver.exe": F("MZ", { app: "exe", run: "winver" }),
        "command.com": F("MZ", { app: "exe", run: "dos" }),
        "scandisk.exe": F("MZ", { app: "exe", run: "scandisk" }),
        "defrag.exe": F("MZ", { app: "exe", run: "defrag" }),
        "pbrush.exe": F("MZ", { app: "exe", run: "paint" }),
      }),
      "Program Files": D({
        "Internet Explorer": D({ "iexplore.exe": F("MZ", { app: "exe", run: "ie" }) }),
        "Accessories": D({ "wordpad.exe": F("MZ", { app: "exe", run: "notepad" }) }),
        "Online Services": D({ "AOL": D({ "aol.exe": F("MZ", { app: "exe", run: "aol" }) }) }),
        "Mohave.wtf": D({}),
      }),
      "My Documents": D({
        "Templates": D({ "letter_draft.txt": F(LETTER, { isLetter: true }) }),
        "My Pictures": D({
          "sunset.bmp": F("", { app: "bmp", art: "sunset" }),
          "dog.bmp": F("", { app: "bmp", art: "dog" }),
        }),
        "My Music": D({ "dialup_remix.wav": F("(sound)", { app: "wav" }) }),
        "readme.txt": F("Welcome to this computer.\n\nIt came from a garage sale. Some parts were missing.\nSomebody put the rest together.\n\nPoke around. Type HELP at the DOS prompt.\nIf Clippy bothers you, he is only trying to help."),
      }),
      "Games": D({
        "winmine.exe": F("MZ", { app: "exe", run: "winmine" }),
        "doom.exe": F("MZ", { app: "exe", run: "doom" }),
      }),
      "OLD STUFF": D({
        "internet shortcut.lnk": F("", { app: "lnk", run: "ie" }),
        "scan001.bmp": F("", { app: "bmp", art: "scan" }),
        "todo_old.txt": F("todo:\n- hide the box\n- do not tell dad\n- finish the letter\n- feed the dog (he is outside, he is fine)"),
      }, { lock: { pw: OLD_STUFF_PW, id: "old" }, needStage: 3 }),
      "SECRET": D({
        "final.txt": F("You found the second cache.\n\nAnswer: 1998\n\nThe computer was assembled in 1998.\nThe box was never lost. It was just waiting."),
      }, { lock: { pw: SECRET_PW, id: "secret" } }),
      "AUTOEXEC.BAT": F("@ECHO OFF\nPROMPT $p$g\nPATH C:\\WINDOWS;C:\\WINDOWS\\COMMAND\nSET BLASTER=A220 I5 D1 T4"),
      "CONFIG.SYS": F("DEVICE=C:\\WINDOWS\\HIMEM.SYS\nDOS=HIGH,UMB\nFILES=40"),
      "COMMAND.COM": F("MZ", { app: "exe", run: "dos" }),
      "IO.SYS": F("MZ"), "MSDOS.SYS": F("[Paths]\nWinDir=C:\\WINDOWS\n[Options]\nBootGUI=1\n"),
    }, { label: "WIN98" }),
    "A:": D({}, { notReady: true }),
    "D:": D({ "AUTORUN.INF": F("[autorun]\nopen=setup.exe"), "setup.exe": F("MZ", { app: "exe", run: "cdsetup" }), "readme.txt": F("This disc has seen better days.") }, { label: "ABANDON_ALL" }),
  }),
};

export function installMohave(apps) {
  const base = FS.root.kids["C:"].kids["Program Files"].kids["Mohave.wtf"];
  base.kids = {};
  const cats = {};
  apps.forEach(a => {
    const cn = a.cat.replace(/[:\/]/g, "");
    if (!cats[cn]) { cats[cn] = D({}); base.kids[cn] = cats[cn]; }
    cats[cn].kids[a.slug + ".url"] = F(`[InternetShortcut]\nURL=${a.url}\n`, { app: "url", url: a.url, appRef: a });
  });
  base.kids["Mohave.wtf.url"] = F("[InternetShortcut]\nURL=https://mohave.wtf\n", { app: "url", url: "https://mohave.wtf" });
}

// ---- path helpers -----------------------------------------------------------
export const low = s => s.toLowerCase();
export const showPath = parts => parts.length === 0 ? "" : parts.length === 1 ? parts[0] + "\\" : parts.join("\\");

export function getNode(parts) {
  let n = FS.root;
  for (const p of parts) {
    if (!n || n.t !== "d") return null;
    const k = Object.keys(n.kids).find(k => low(k) === low(p));
    if (!k) return null;
    n = n.kids[k];
  }
  return n;
}
// resolve a typed path against cwd (array). returns canonical parts or null.
export function resolvePath(input, cwd) {
  let s = input.replace(/\//g, "\\").trim();
  let parts;
  const m = s.match(/^([a-zA-Z]):(.*)$/);
  if (m) {
    const drive = m[1].toUpperCase() + ":";
    const rest = m[2];
    if (rest.startsWith("\\") || (cwd[0] !== drive)) parts = [drive]; else parts = [...cwd];
    s = rest;
  } else if (s.startsWith("\\")) parts = [cwd[0]];
  else parts = [...cwd];
  for (const seg of s.split("\\")) {
    if (seg === "" || seg === ".") continue;
    if (seg === "..") { if (parts.length > 1) parts.pop(); continue; }
    const n = getNode(parts);
    if (!n || n.t !== "d") return null;
    const k = Object.keys(n.kids).find(k => low(k) === low(seg));
    if (!k) return null;
    parts.push(k);
  }
  return parts;
}
export function visible(node) { return !node.needStage || G.stage >= node.needStage; }
export function listDir(parts) {
  const n = getNode(parts);
  if (!n || n.t !== "d") return [];
  return Object.entries(n.kids).filter(([, c]) => visible(c))
    .sort((a, b) => (a[1].t === b[1].t ? low(a[0]).localeCompare(low(b[0])) : a[1].t === "d" ? -1 : 1));
}
// first locked, not-yet-unlocked directory along this path
export function lockedOn(parts) {
  for (let i = 1; i <= parts.length; i++) {
    const n = getNode(parts.slice(0, i));
    if (n && n.lock && !n.lock.open) return { node: n, at: parts.slice(0, i) };
  }
  return null;
}
export function tryUnlock(parts, pw) {
  const l = lockedOn(parts);
  if (!l) return true;
  if (low(pw.trim()) === low(l.node.lock.pw)) {
    l.node.lock.open = true;
    if (l.node.lock.id === "old") setStage(STAGE.OLD_UNLOCKED);
    bump();
    return true;
  }
  return false;
}
export function lockInfo(pw) {
  for (const id of ["old", "secret"]) {
    const n = id === "old" ? getNode(["C:", "OLD STUFF"]) : getNode(["C:", "SECRET"]);
    if (n && !n.lock.open && low(pw.trim()) === low(n.lock.pw)) return n;
  }
  return null;
}
export function mkdir(parts, name) {
  const n = getNode(parts);
  if (!n || n.t !== "d" || Object.keys(n.kids).some(k => low(k) === low(name))) return false;
  n.kids[name] = D({}); bump(); return true;
}
export function writeFile(parts, name, content) {
  const n = getNode(parts);
  if (!n || n.t !== "d") return false;
  const k = Object.keys(n.kids).find(k => low(k) === low(name)) || name;
  n.kids[k] = { ...(n.kids[k] || {}), t: "f", c: content }; bump(); return true;
}
export function remove(parts) {
  if (parts.length < 2) return false;
  const parent = getNode(parts.slice(0, -1));
  const k = Object.keys(parent.kids).find(k => low(k) === low(parts[parts.length - 1]));
  if (!k) return false;
  const gone = parent.kids[k];
  if (gone.t === "f") G.recycle.push([k, gone.c]);
  delete parent.kids[k]; bump(); return true;
}
export const iconFor = (name, node) => {
  if (node.t === "d") return node.lock && !node.lock.open ? "🔒" : "📁";
  const ext = (name.split(".").pop() || "").toLowerCase();
  if (node.app === "url" || ext === "url") return "🌐";
  if (node.app === "lnk") return "🔗";
  if (node.app === "bmp" || ext === "bmp") return "🖼️";
  if (ext === "exe" || ext === "com") return "⚙️";
  if (ext === "wav") return "🔊";
  if (ext === "ini" || ext === "sys" || ext === "bat") return "🛠️";
  return "📄";
};
export const sizeOf = n => n.t === "f" ? Math.max(1, (n.c || "").length) : 0;
