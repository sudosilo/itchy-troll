// GREEN PHONE EDIT: Internet Explorer (dial-up, MSN, Hotmail, AOL puzzle pages, mohave.wtf catalog, easter-egg sites), Dial-Up dialog, Clippy.
import { useEffect, useRef, useState } from "react";
import { G, STAGE, AOL_PW, useG, setStage, bump, egg } from "./fs.js";
import { MOHAVE, MOHAVE_STORES, APPS_ALL, APP_BY_SLUG, findApp } from "./data.js";
import { MenuBar, useSys } from "./shell.jsx";
import { dialup, ding, errorSound, tada } from "./audio.js";

// ---------------------------------------------------------------- Dial-Up Networking
export function DialUp({ w }) {
  const sys = useSys(); useG();
  const [phase, setPhase] = useState(G.online ? "on" : "idle");
  const [msg, setMsg] = useState("");
  const [pct, setPct] = useState(0);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const connect = () => {
    setPhase("busy"); const total = dialup();
    const steps = [[0, "Dialing..."], [1800, "Dialing 555-1987..."], [3400, "Verifying user name and password..."], [4600, "Negotiating..."], [6400, "Handshaking... (this is the noise)"], [total - 400, "Logging on to network..."]];
    steps.forEach(([t, m]) => timers.current.push(setTimeout(() => setMsg(m), t)));
    for (let i = 1; i <= 20; i++) timers.current.push(setTimeout(() => setPct(i * 5), (total / 20) * i));
    timers.current.push(setTimeout(() => { G.online = true; bump(); setPhase("on"); ding(); w.props.onDone && w.props.onDone(); }, total));
  };
  const disconnect = () => { G.online = false; bump(); setPhase("idle"); setPct(0); setMsg(""); };
  return (
    <div style={{ padding: 12, minWidth: 270 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 30 }}>📞</span>
        <div><b>My Connection</b><div>User name: Guest</div><div>Phone number: 555-1987</div></div>
      </div>
      {phase === "busy" && <><div style={{ marginBottom: 4 }}>{msg}</div><div className="pbar"><i style={{ width: pct + "%" }} /></div></>}
      {phase === "on" && <div style={{ marginBottom: 6 }}>✅ Connected at 53,333 bps.<br />(You are tying up the phone line.)</div>}
      {phase === "idle" && <div style={{ marginBottom: 6 }}>Not connected. Turn your volume up first.</div>}
      <div className="bbtn" style={{ padding: "8px 0 0" }}>
        {phase === "idle" && <button className="b98" onClick={connect} autoFocus>Connect</button>}
        {phase === "on" && <button className="b98" onClick={disconnect}>Disconnect</button>}
        {phase === "busy" && <button className="b98" onClick={() => { timers.current.forEach(clearTimeout); disconnect(); }}>Cancel</button>}
        <button className="b98" onClick={() => sys.close(w.id)}>{phase === "on" ? "Close" : "Work Offline"}</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pages
const Mail = ({ rows, onOpen, header, color }) => (
  <div className="pg">
    <div className="hd" style={{ background: color }}>{header}</div>
    {rows.map((e, i) => (
      <div key={i} className={"erow" + (e.unread ? " un" : "")} onClick={() => onOpen(i)}>
        <span className="f">{e.from}</span><span className="s">{e.subject}</span><span className="d">{e.date}</span>
      </div>
    ))}
  </div>
);

const HOT_ROWS = [
  { from: "hotdeals@offers.net", subject: "You won a FREE vacation!!!", date: "Jan 14" },
  { from: "mike_d_99@aol.com", subject: "hey dude", date: "Jan 13", unread: true },
  { from: "mom@familynet.com", subject: "Call me when you get this", date: "Jan 11" },
];
const AOL_ROWS = [
  { from: "jsmith_1987@hotmail.com", subject: "Re: hey dude", date: "Jan 14", unread: true },
  { from: "aol-news@aol.com", subject: "Your AOL Daily Digest", date: "Jan 13" },
];

function SlugDot({ t }) { const c = { orange: "#e87f1a", blue: "#1a5fe8", red: "#d02020", green: "#1ca13a" }[t]; return <span className="dot" style={{ background: c }} title={t + " phone"} />; }

function MohaveCard({ app, nav }) {
  const [live, setLive] = useState(false);
  return (
    <div className="pg" style={{ padding: 12 }}>
      <h1>{app.title}</h1>
      <div style={{ color: "#555", margin: "2px 0 8px" }}>{app.cat} · {app.tags.map(t => <span key={t}><SlugDot t={t} />{t} </span>)}</div>
      <div className="sunk" style={{ padding: 8, marginBottom: 8 }}>
        <div>Address: <b>{app.url.replace("https://", "")}</b></div>
        {app.date && <div style={{ color: "#555" }}>Released {app.date}{app.ver ? " · v" + app.ver : ""}</div>}
        {app.eng && <div style={{ color: "#555" }}>Needs: {app.eng}{app.aud && app.aud !== "None" ? " · " + app.aud : ""}</div>}
        {!app.date && <div style={{ color: "#555" }}>Last seen on mohave.wtf</div>}
      </div>
      {app.tag && <p style={{ marginBottom: 6 }}><b>{app.tag}</b></p>}
      {app.blurb && <p style={{ marginBottom: 8 }}>{app.blurb}</p>}
      <p style={{ marginBottom: 8 }}>This app lives on the modern web. Your computer lives in 1998. Pick one:</p>
      <p><a href={app.url} target="_blank" rel="noopener noreferrer"><b>Open {app.slug} in a new tab</b></a></p>
      <p style={{ margin: "8px 0" }}><button className="b98" onClick={() => setLive(l => !l)}>{live ? "Hide live view" : "Try live view (may be blocked)"}</button></p>
      {live && <iframe title={app.slug} src={app.url} style={{ width: "100%", height: 260, border: "2px inset #808080", background: "#fff" }} />}
      <p style={{ marginTop: 8 }}><a onClick={() => nav("https://mohave.wtf")}>← Back to mohave.wtf</a></p>
    </div>
  );
}

function MohavePortal({ nav }) {
  const [q, setQ] = useState(""); const [openCat, setOpenCat] = useState(null);
  const hits = q.trim() ? APPS_ALL.filter(a => (a.slug + a.cat).toLowerCase().includes(q.trim().toLowerCase())) : null;
  return (
    <div className="pg" style={{ padding: 10 }}>
      <h1>mohave.wtf</h1>
      <p style={{ color: "#555" }}>{APPS_ALL.length} apps. Mostly made on a phone.</p>
      <p style={{ margin: "6px 0" }}>Stores: {MOHAVE_STORES.map(([l, u], i) => <span key={u}>{i ? " · " : ""}<a href={u} target="_blank" rel="noopener noreferrer">{l}</a></span>)}</p>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search apps..." className="sunk" style={{ width: "100%", padding: "3px 6px", margin: "4px 0 8px", fontSize: 12 }} aria-label="Search apps" />
      {hits ? (
        <div>{hits.length} result(s)<div>{hits.slice(0, 80).map(a => <div key={a.slug}><a onClick={() => nav(a.url)}>{a.slug}</a></div>)}</div></div>
      ) : MOHAVE.map(([c, l]) => (
        <div key={c}>
          <h2 style={{ cursor: "pointer" }} onClick={() => setOpenCat(openCat === c ? null : c)}>{openCat === c ? "▾" : "▸"} {c} ({l.length})</h2>
          {openCat === c && <div style={{ columns: "2 140px", paddingLeft: 12 }}>{l.map(([slug, host]) => { const a = APP_BY_SLUG[slug]; return <div key={slug}><a onClick={() => nav(a.url)}>{slug}</a></div>; })}</div>}
        </div>
      ))}
    </div>
  );
}

export function IE({ w }) {
  const sys = useSys(); useG();
  const start = w.props.url || "http://www.msn.com";
  const [hist, setHist] = useState([start]); const [hp, setHp] = useState(0);
  const url = hist[hp];
  const [input, setInput] = useState(start); const [ac, setAc] = useState(false);
  const [eo, setEo] = useState(null); const [pw, setPw] = useState(""); const [pwBad, setPwBad] = useState(false);
  const [busy, setBusy] = useState(false);
  const [counter] = useState(() => 1000 + Math.floor(Math.random() * 8999));
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    if (!G.online && !asked) { setAsked(true); sys.open("dialup", { onDone: () => {} }); }
  }, []);
  useEffect(() => { sys.setTitle(w.id, pageTitle(url) + " - Microsoft Internet Explorer"); }, [url]);

  const canon = raw => {
    let u = raw.trim(); const l = u.toLowerCase();
    if (!u) return "about:blank";
    const bare = l.replace(/^(https?:\/\/)?(www\.)?/, "");
    if (l.includes("hotmail") || (bare.length >= 3 && "hotmail.com".startsWith(bare)) || bare === "mail") return "http://www.hotmail.com";
    if (l.startsWith("aol://") ) return l.includes("inbox") ? "aol://inbox" : "aol://login";
    if (l.includes("aol")) return "aol://login";
    if (/^about:/.test(l)) return l;
    if (!/^[a-z]+:\/\//.test(l)) u = "http://" + u;
    return u.replace(/^http:\/\/(.*\.vercel\.app)/i, "https://$1");
  };
  const go = (raw, push = true) => {
    const u = canon(raw); setInput(u); setAc(false); setEo(null); setPw(""); setPwBad(false);
    setBusy(true); setTimeout(() => setBusy(false), 350);
    if (u.includes("hotmail")) setStage(STAGE.HOTMAIL);
    if (push) { const h = [...hist.slice(0, hp + 1), u]; setHist(h); setHp(h.length - 1); }
  };
  useEffect(() => { if (url.includes("hotmail")) setStage(STAGE.HOTMAIL); }, []);
  const step = d => { const n = hp + d; if (n >= 0 && n < hist.length) { setHp(n); setInput(hist[n]); setEo(null); } };

  const host = (() => { try { return new URL(url).host.toLowerCase(); } catch (e) { return ""; } })();
  const lower = url.toLowerCase();
  const offlineOk = lower.startsWith("about:") || lower.includes("msn.com") || host === "mohave.wtf" || findApp(url);

  const menus = [
    { label: "File", items: [{ label: "New Window", action: () => sys.open("ie") }, { label: "Dial-Up Connection...", action: () => sys.open("dialup") }, { label: G.online ? "Work Offline" : "Working Offline", check: !G.online, action: () => { G.online = false; bump(); } }, "---", { label: "Close", action: () => sys.close(w.id) }] },
    { label: "Edit", items: [{ label: "Cut" }, { label: "Copy" }, { label: "Paste" }, "---", { label: "Find (on This Page)..." }] },
    { label: "View", items: [{ label: "Refresh", key: "F5", action: () => go(url, false) }, { label: "Stop" }, "---", { label: "Source", action: () => sys.openText("Source of " + url, "<html>\n<!-- nothing to see here, Guest -->\n<body>" + pageTitle(url) + "</body>\n</html>") }] },
    { label: "Favorites", items: [
      { label: "MSN.com", action: () => go("http://www.msn.com") }, { label: "Hotmail", action: () => go("hotmail") },
      "---", { label: "mohave.wtf", action: () => go("https://mohave.wtf") }, { label: "Geocities Homepage", action: () => go("http://www.geocities.com/Area51/Vault/1337/") },
      { label: "AltaVista", action: () => go("http://www.altavista.com") }, { label: "Napster", action: () => go("http://www.napster.com") }, { label: "Yahoo!", action: () => go("http://www.yahoo.com") },
    ]},
    { label: "Help", items: [{ label: "About Internet Explorer", action: () => sys.alert({ title: "About Internet Explorer", icon: "🌐", text: "Microsoft Internet Explorer 5.5\n© 1995-2000 Microsoft Corp.\n\nBest viewed at 800x600." }) }] },
  ];

  const Back = ({ to }) => <button className="b98" style={{ margin: 8 }} onClick={() => setEo(null)}>← Back</button>;

  const Hotmail = () => eo === null ? <Mail rows={HOT_ROWS} onOpen={setEo} header="📧 Hotmail - Inbox (jsmith_1987@hotmail.com)" color="#003366" /> : (
    <div className="pg"><div className="hd" style={{ background: "#003366" }}>📧 Hotmail</div><Back />
      {eo === 1 ? <div style={{ padding: "0 12px 12px" }}>
        <p><b>From:</b> mike_d_99@aol.com &nbsp; <b>Date:</b> January 13, 2003</p><hr style={{ margin: "8px 0" }} />
        <p>dude whats up</p><br />
        <p>anyway i finally got an aol account like you said. you were right its way better than using the school computers lol</p><br />
        <p>my username is <b>mike_danvers</b> and i set my password to <b>sunshine99</b> (dont tell anyone lol) so you can log on if you need to use it when im not around</p><br />
        <p>talk later - mike</p>
        <div className="hint">💡 <em>Found credentials: AOL: mike_danvers / sunshine99</em></div></div>
        : <div style={{ padding: 12 }}><em>(Nothing useful here.)</em></div>}
    </div>);

  const tryAol = () => { if (pw === AOL_PW) { setStage(STAGE.AOL); tada(); go("aol://inbox"); } else { setPwBad(true); errorSound(); } };
  const AolLogin = () => (
    <div className="pg"><div className="hd" style={{ background: "#003399" }}>🔵 AOL Mail - Sign In</div>
      <div style={{ padding: 16 }}>
        <p>Screen Name: <b>mike_danvers</b></p><p style={{ margin: "6px 0 3px" }}>Password:</p>
        <input type="password" value={pw} onChange={e => { setPw(e.target.value); setPwBad(false); }} onKeyDown={e => e.key === "Enter" && tryAol()} aria-label="AOL password" className="sunk" style={{ width: 200, padding: "3px 6px", display: "block", marginBottom: 8 }} />
        {pwBad && <p style={{ color: "#c00", marginBottom: 6 }}>Incorrect password.</p>}
        <button className="b98" onClick={tryAol}>Sign In</button>
        <p style={{ marginTop: 14, color: "#666" }}>You've got mail! (soon)</p>
      </div></div>);
  const AolInbox = () => eo === null ? <Mail rows={AOL_ROWS} onOpen={setEo} header="🔵 AOL Mail - Inbox (mike_danvers)" color="#003399" /> : (
    <div className="pg"><div className="hd" style={{ background: "#003399" }}>🔵 AOL Mail</div><Back />
      {eo === 0 ? <div style={{ padding: "0 12px 12px" }}>
        <p><b>From:</b> jsmith_1987@hotmail.com</p><hr style={{ margin: "8px 0" }} />
        <p>nice. yeah aol is way better. btw did you find that thing i hid for you?</p><br />
        <p>its in the OLD STUFF folder back on the desktop. the number is <b>7734</b></p><br />
        <p>dont lose it - J</p>
        <div className="hint" style={{ background: "#d4edda", borderColor: "#28a745" }}>🏆 <b>You found it. The answer is 7734.</b><br />(Hint: there is a second box. A sticky note on the desktop knows where.)</div></div>
        : <div style={{ padding: 12 }}><em>(Just newsletter spam.)</em></div>}
    </div>);

  const Msn = () => (
    <div className="pg">
      <div className="hd">MSN.com - Your Internet Home</div>
      <div style={{ padding: 12, lineHeight: 1.9 }}>
        <b>Today's Headlines:</b>
        <div>• Dow Jones closes up 43 points on tech rebound</div>
        <div>• Winter storm warning for the northeast this weekend</div>
        <div>• Local teen wins state science fair with robotics project</div>
        <div>• New broadband packages starting at $29.99/mo</div>
        <div>• Study: 9 in 10 people still reuse the same password everywhere</div>
        <div className="hint">💡 Try typing <b>hotmail</b> in the address bar...</div>
        <div style={{ marginTop: 8 }}>Also: <a onClick={() => go("https://mohave.wtf")}>mohave.wtf</a> · <a onClick={() => go("http://www.altavista.com")}>AltaVista</a> · <a onClick={() => go("http://www.geocities.com/Area51/Vault/1337/")}>Geocities</a> · <a onClick={() => go("http://www.yahoo.com")}>Yahoo!</a></div>
      </div>
    </div>);

  const Alta = () => { const [q, setQ] = useState(""); const [r, setR] = useState(null);
    const ask = () => { const t = q.toLowerCase(); setR(t.includes("clippy") ? "Clippy: 1 result. He is behind you." : t.includes("meaning of life") ? "42 results. All of them are 42." : t.includes("dad") ? "No documents match your query. (Try the Network Neighborhood.)" : "Found 0 documents. Have you tried Yahoo?"); };
    return <div className="pg" style={{ padding: 14, textAlign: "center" }}><h1 style={{ color: "#c00" }}>AltaVista</h1><p>Ask me anything. I know about 14 pages.</p>
      <p style={{ margin: "8px 0" }}><input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === "Enter" && ask()} className="sunk" style={{ width: 200, padding: 3 }} aria-label="Search" /> <button className="b98" onClick={ask}>Search</button></p>{r && <p><b>{r}</b></p>}</div>; };

  const pageBody = () => {
    if (!offlineOk && !G.online) return <div className="pg" style={{ padding: 16 }}><h1>This page is not available offline</h1><p style={{ margin: "8px 0" }}>You are working offline. To view this page, click Connect.</p><button className="b98" onClick={() => sys.open("dialup")}>Connect...</button></div>;
    if (lower === "about:blank") return <div className="pg" style={{ padding: 12 }}>about:blank<p style={{ color: "#888" }}>(just like my mind)</p></div>;
    if (lower === "about:clippy") return <div className="pg" style={{ padding: 16 }}><h1>📎 Clippy's Homepage</h1><p>He is not sorry.</p></div>;
    if (lower === "about:mozilla" || lower === "about:netscape") return <div className="pg" style={{ padding: 16 }}><h1>The Book of Mozilla, 11:14</h1><p>"Mammon slept. And the beast reborn spread over the earth and its numbers grew legion."</p></div>;
    if (lower.startsWith("about:")) return <div className="pg" style={{ padding: 12 }}>Internet Explorer 5.5. <a onClick={() => go("about:blank")}>about:blank</a></div>;
    if (lower.includes("aol") && lower.includes("inbox")) return AolInbox();
    if (lower.includes("aol")) return AolLogin();
    if (lower.includes("hotmail")) return Hotmail();
    if (lower.includes("msn.com")) return Msn();
    if (host === "mohave.wtf") return <MohavePortal nav={go} />;
    if (findApp(url)) return <MohaveCard app={findApp(url)} nav={go} />;
    if (host.includes("geocities")) return <div className="pg" style={{ padding: 12, background: "#000080", color: "#ffff00", textAlign: "center" }}>
      <div className="marq"><span>*** WELCOME TO MY HOMEPAGE *** SIGN MY GUESTBOOK ***</span></div>
      <h1 className="blink" style={{ color: "#ff00ff", margin: 8 }}>🚧 UNDER CONSTRUCTION 🚧</h1>
      <p>You are visitor number</p><p style={{ fontFamily: "monospace", fontSize: 22, color: "#0f0", background: "#000", display: "inline-block", padding: "2px 8px" }}>{String(counter).padStart(7, "0")}</p>
      <p style={{ marginTop: 10 }}>Best viewed in Netscape Navigator at 800x600</p><p>Links: <a style={{ color: "#0ff" }} onClick={() => go("http://www.napster.com")}>cool mp3s</a> · <a style={{ color: "#0ff" }} onClick={() => go("https://mohave.wtf")}>the future</a></p></div>;
    if (host.includes("altavista")) return <Alta />;
    if (host.includes("napster")) return <div className="pg" style={{ padding: 16 }}><h1>Napster</h1><p style={{ margin: "8px 0" }}>This service has been discontinued.</p><p>Your 4,000 songs of "Blink 182 - All The Small Things (live).mp3" will not be missed.</p></div>;
    if (host.includes("yahoo")) return <div className="pg" style={{ padding: 14 }}><h1 style={{ color: "#609" }}>Yahoo!</h1><p>Search the web, or browse the directory:</p><p style={{ margin: "6px 0", lineHeight: 1.8 }}><a>Arts</a> · <a>Business</a> · <a>Computers</a> · <a onClick={() => go("https://mohave.wtf")}>Apps made on a phone</a></p></div>;
    return <div className="pg" style={{ padding: 16 }}><h1>The page cannot be displayed</h1><p style={{ margin: "8px 0" }}>The page you are looking for is currently unavailable. The Web site might be experiencing technical difficulties.</p><p><b>Please try the following:</b></p><p>• Click the Refresh button, or try again later.</p><p>• Check that "{host || input}" is spelled right.</p><p>• Ask Clippy.</p><p style={{ color: "#888", marginTop: 10 }}>Cannot find server or DNS Error<br />Internet Explorer</p></div>;
  };

  return (
    <>
      <MenuBar menus={menus} />
      <div className="addr" style={{ flexWrap: "wrap" }}>
        <button className="b98" style={{ minWidth: 0, padding: "2px 8px" }} onClick={() => step(-1)} aria-label="Back">◀</button>
        <button className="b98" style={{ minWidth: 0, padding: "2px 8px" }} onClick={() => step(1)} aria-label="Forward">▶</button>
        <button className="b98" style={{ minWidth: 0, padding: "2px 8px" }} onClick={() => go(url, false)} aria-label="Refresh">🔄</button>
        <button className="b98" style={{ minWidth: 0, padding: "2px 8px" }} onClick={() => go("http://www.msn.com")} aria-label="Home">🏠</button>
        <div style={{ position: "relative", flex: "1 1 160px", display: "flex", minWidth: 0 }}>
          <input value={input} onChange={e => { setInput(e.target.value); const t = e.target.value.toLowerCase(); setAc(t.includes("hot") || t.includes("mail") || t.length > 2 && !!APPS_ALL.find(a => a.slug.startsWith(t.replace(/^https?:\/\//, "")))); }}
            onKeyDown={e => e.key === "Enter" && go(input)} aria-label="Web address" autoCapitalize="off" autoCorrect="off" />
          {ac && (
            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "#fff", border: "1px solid #666", zIndex: 9100, fontSize: 11 }}>
              {(input.toLowerCase().includes("hot") || input.toLowerCase().includes("mail")) &&
                <div style={{ padding: "4px 8px", cursor: "pointer", background: "#e8f0ff" }} onPointerDown={() => go("hotmail")}>🌐 http://www.hotmail.com - <em>jsmith_1987@hotmail.com (cached)</em></div>}
              {APPS_ALL.filter(a => a.slug.startsWith(input.toLowerCase().replace(/^https?:\/\//, ""))).slice(0, 5).map(a =>
                <div key={a.slug} style={{ padding: "4px 8px", cursor: "pointer" }} onPointerDown={() => go(a.url)}>🌐 {a.host}</div>)}
            </div>)}
        </div>
        <button className="b98" style={{ minWidth: 0 }} onClick={() => go(input)}>Go</button>
      </div>
      <div className="ie-body wc" style={{ maxHeight: "none" }}>{busy ? <div className="pg" style={{ padding: 20 }}>Opening page {input}...</div> : pageBody()}</div>
      <div className="status"><span>{busy ? "⌛ Opening..." : "Done"}</span><span style={{ marginLeft: "auto" }}>{G.online ? "🔌 Online" : "📴 Offline"}</span></div>
    </>
  );
}

function pageTitle(u) {
  const l = u.toLowerCase();
  if (l.includes("hotmail")) return "MSN Hotmail"; if (l.includes("aol")) return "AOL Mail"; if (l.includes("msn.com")) return "MSN.com";
  if (l.includes("mohave.wtf")) return "mohave.wtf";
  try { const f = findApp(u); return f ? f.slug : new URL(u).host; } catch (e) { return "Page"; }
}

// ---------------------------------------------------------------- Clippy
const JOKES = [
  "It looks like you're trying to look busy. Would you like help with that?",
  "It looks like you're writing a letter. Would you like me to ignore you?",
  "Did you know? Every file you delete goes to the Recycle Bin, where it lives forever.",
  "Tip of the day: you can double-click the clock. Nothing happens, but it feels right.",
  "I see you're using Windows 98. Have you tried restarting?",
  "I have been here since 1997. I have seen things.",
  "It looks like you're trying to hack the planet. Would you like to use Notepad instead?",
  "Fun fact: 7734 looks like a greeting when you turn the calculator upside down.",
  "Psst. The DOS prompt knows more commands than HELP admits.",
  "Try clicking the Start button ten times. I dare you.",
  "Your password is probably in a file somewhere. It usually is.",
  "Some folders are locked. Some words don't belong. Just saying.",
  "I am not a paperclip. I am a lifestyle.",
  "Type 'matrix' at the DOS prompt. Trust me. Actually, don't.",
  "Right-click the desktop. It has opinions.",
  "Have you tried the Konami Code? Up, up, down, down, left, right, left, right, B, A.",
];
const STAGE_MSG = {
  0: ["It looks like you're trying to find something! Have you checked your Templates folder?", "Thanks!", "Go away"],
  1: ["The Templates folder is inside My Documents. There might be an unfinished letter in there...", "Show me", "Not now"],
  2: ["Read the letter carefully. One word doesn't quite belong. That word is your key. 🗝️", "Got it", "Dismiss"],
};
export function Clippy({ stage, joke, onAdvance, onDismiss, onJoke }) {
  const sm = STAGE_MSG[stage];
  const text = joke || (sm && sm[0]);
  if (!text) return <div className="clip"><div className="cc" onClick={onJoke} title="Clippy" role="button" aria-label="Clippy">📎</div></div>;
  return (
    <div className="clip">
      <div className="bub">{text}
        <div className="cb">
          {joke ? <button className="b98" onClick={onDismiss}>Thanks, I guess</button> : <><button className="b98" onClick={onAdvance}>{sm[1]}</button><button className="b98" onClick={onDismiss}>{sm[2]}</button></>}
        </div>
      </div>
      <div className="cc" onClick={onJoke} role="button" aria-label="Clippy">📎</div>
    </div>
  );
}
export const randomJoke = () => JOKES[Math.floor(Math.random() * JOKES.length)];
