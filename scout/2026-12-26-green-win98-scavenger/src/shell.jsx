// GREEN PHONE EDIT: window frame (pointer-event drag, works with touch), menu bar, message box, shared context.
import { createContext, useContext, useEffect, useRef, useState } from "react";

export const Sys = createContext(null);
export const useSys = () => useContext(Sys);

export const CSS = `
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body,#root{height:100%;overflow:hidden;background:#ececec}
body{font-family:Tahoma,'MS Sans Serif',Arial,sans-serif;font-size:11px;color:#000;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.app{height:100%;display:flex;flex-direction:column}
.screen{flex:1;position:relative;overflow:hidden;cursor:default;min-height:0}
.footer-space{height:56px;flex:none;background:#ececec}
.icons{position:absolute;top:0;left:0;right:0;bottom:30px;display:grid;grid-auto-flow:column;grid-template-rows:repeat(auto-fill,78px);grid-auto-columns:76px;padding:4px;align-content:start;justify-content:start}
.dicon{display:flex;flex-direction:column;align-items:center;gap:3px;padding:3px;height:76px;cursor:pointer;border:1px dotted transparent}
.dicon .em{font-size:30px;line-height:34px}
.dicon .lb{color:#fff;font-size:11px;text-align:center;text-shadow:1px 1px 0 #000;word-break:break-word;line-height:1.1;padding:1px 2px}
.dicon.sel .lb{background:#000080;text-shadow:none;border:1px dotted #ff0}
.dicon.sel .em{filter:sepia(1) hue-rotate(190deg) saturate(3)}
.win{position:absolute;background:#c0c0c0;border:2px solid;border-color:#dfdfdf #404040 #404040 #dfdfdf;box-shadow:1px 1px 0 #000,inset 1px 1px 0 #fff;padding:2px;max-width:100vw;display:flex;flex-direction:column}
.win.max{left:0!important;top:0!important;width:100%!important;height:calc(100% - 30px)!important;max-width:none}
.tb{background:linear-gradient(to right,#808080,#b0b0b0);color:#d4d0c8;padding:2px 3px;display:flex;align-items:center;justify-content:space-between;font-weight:bold;font-size:11px;touch-action:none;height:20px;flex:none}
.win.active .tb{background:linear-gradient(to right,#000080,#1084d0);color:#fff}
.tb .tt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0;padding-right:4px}
.tbb{display:flex;gap:2px}
.b98{background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;font-family:inherit;font-size:11px;color:#000;cursor:pointer;padding:3px 12px;min-width:64px;box-shadow:inset -1px -1px 0 #808080}
.b98:active,.b98.on{border-color:#404040 #fff #fff #404040;box-shadow:inset 1px 1px 0 #808080}
.b98:focus-visible{outline:1px dotted #000;outline-offset:-5px}
.b98:disabled{color:#808080;text-shadow:1px 1px 0 #fff}
.tbb .b98{min-width:0;width:16px;height:14px;padding:0;font-size:9px;line-height:1;font-weight:bold;display:flex;align-items:center;justify-content:center}
.wc{flex:1;min-height:0;overflow:auto;max-height:calc(100vh - 150px)}
.win.max .wc{max-height:none}
.sunk{border:2px solid;border-color:#808080 #fff #fff #808080;background:#fff}
.mbar{display:flex;background:#c0c0c0;border-bottom:1px solid #808080;position:relative;flex:none}
.mt{padding:3px 7px;cursor:pointer;position:relative}
.mt.open,.mt:hover{background:#000080;color:#fff}
.dd{position:absolute;top:100%;left:0;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:1px 1px 0 #000;z-index:9200;min-width:170px;padding:2px;color:#000}
.di{padding:4px 22px 4px 18px;display:flex;justify-content:space-between;gap:16px;white-space:nowrap;cursor:pointer}
.di:hover{background:#000080;color:#fff}
.di.dis{color:#808080;text-shadow:1px 1px 0 #fff}.di.dis:hover{background:transparent;color:#808080}
.ds{height:2px;border-top:1px solid #808080;border-bottom:1px solid #fff;margin:3px 2px}
.tbar{position:absolute;left:0;right:0;bottom:0;height:30px;background:#c0c0c0;border-top:2px solid #fff;display:flex;align-items:center;gap:3px;padding:2px 3px;z-index:8000}
.start{font-weight:bold;display:flex;align-items:center;gap:4px;padding:2px 6px;min-width:0;height:24px;font-size:12px}
.tsep{width:2px;height:22px;border-left:1px solid #808080;border-right:1px solid #fff}
.tw{height:24px;max-width:140px;min-width:0;flex:0 1 140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left;padding:2px 6px}
.tray{margin-left:auto;display:flex;align-items:center;gap:6px;border:1px solid;border-color:#808080 #fff #fff #808080;padding:3px 8px;height:24px;flex:none}
.sm{position:absolute;left:2px;bottom:30px;z-index:8500;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:1px 1px 0 #000;display:flex;min-width:190px}
.sm .stripe{width:24px;background:linear-gradient(to top,#000080,#1084d0);color:#c0c0c0;font-weight:bold;font-size:15px;writing-mode:vertical-rl;transform:rotate(180deg);padding:6px 3px;letter-spacing:1px;flex:none}
.sm .stripe b{color:#fff}
.smi{flex:1;padding:2px 0}
.smr{display:flex;align-items:center;gap:8px;padding:6px 10px 6px 6px;font-size:12px;cursor:pointer;position:relative;white-space:nowrap}
.smr .em{font-size:20px;width:26px;text-align:center}
.smr:hover,.smr.open{background:#000080;color:#fff}
.smr .ar{margin-left:auto;padding-left:14px}
.sub{position:absolute;left:100%;bottom:-2px;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:1px 1px 0 #000;min-width:170px;max-height:70vh;overflow:auto;z-index:8600;color:#000;padding:2px}
.sub.left{left:auto;right:100%}
.sub .smr{font-size:11px;padding:5px 12px 5px 8px}.sub .smr .em{font-size:16px;width:20px}
.sub .smr:hover{color:#fff}
.explorer{display:flex;flex-direction:column}
.addr{display:flex;gap:4px;align-items:center;padding:3px 4px;border-bottom:1px solid #808080;flex:none}
.addr input,.runbox input{flex:1;min-width:0;font-family:Tahoma,Arial,sans-serif;font-size:11px;padding:2px 4px;border:2px solid;border-color:#808080 #fff #fff #808080;outline:none;background:#fff}
.files{background:#fff;border:2px solid;border-color:#808080 #fff #fff #808080;margin:2px;display:flex;flex-wrap:wrap;gap:2px;align-content:flex-start;padding:6px;min-height:150px;overflow:auto}
.fic{width:76px;display:flex;flex-direction:column;align-items:center;text-align:center;padding:3px;cursor:pointer;gap:2px;border:1px dotted transparent;word-break:break-word}
.fic .em{font-size:26px;line-height:30px}
.fic.sel span:last-child{background:#000080;color:#fff}
.files.list{flex-direction:column;flex-wrap:nowrap}.files.list .fic{width:auto;flex-direction:row;text-align:left;gap:6px}.files.list .fic .em{font-size:15px;line-height:18px}
.status{border-top:1px solid #808080;padding:2px 6px;display:flex;gap:10px;flex:none;background:#c0c0c0}
.ovl{position:absolute;inset:0;z-index:9400;background:rgba(0,0,0,.12);display:flex;align-items:center;justify-content:center;padding:8px}
.box{background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:2px 2px 0 #000;padding:2px;max-width:100%;min-width:230px}
.box .tb{background:linear-gradient(to right,#000080,#1084d0);color:#fff}
.bb{padding:12px;display:flex;gap:12px;align-items:flex-start;max-width:340px;line-height:1.4;white-space:pre-wrap}
.bb .em{font-size:28px;line-height:1}
.bbtn{display:flex;gap:8px;justify-content:center;padding:0 12px 12px}
.pw input{width:100%;margin:6px 0;font-size:12px;padding:3px 5px;border:2px solid;border-color:#808080 #fff #fff #808080;outline:none}
.shake{animation:shake .3s}@keyframes shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.np{width:100%;height:100%;min-height:180px;border:0;outline:none;resize:none;font-family:'Courier New',monospace;font-size:12px;padding:4px;background:#fff;color:#000;display:block;-webkit-user-select:text;user-select:text}
.dos{background:#000;color:#c0c0c0;font-family:'Courier New',monospace;font-size:12px;line-height:1.25;padding:4px 6px;height:300px;overflow:auto;white-space:pre-wrap;word-break:break-all;-webkit-user-select:text;user-select:text}
.dos .row{display:flex}.dos input{flex:1;min-width:0;background:transparent;border:0;outline:none;color:#c0c0c0;font:inherit;caret-color:#c0c0c0}
.ie-body{background:#fff;overflow:auto;height:300px;-webkit-user-select:text;user-select:text}
.pg{font-family:Arial,sans-serif;font-size:12px;line-height:1.5}
.pg h1{font-size:18px}.pg h2{font-size:14px;margin:8px 0 3px}.pg a{color:#0000ee;cursor:pointer;text-decoration:underline}
.hd{background:#003399;color:#fff;padding:7px 12px;font-weight:bold;font-size:15px}
.erow{border-bottom:1px solid #ccc;padding:5px 8px;cursor:pointer;display:flex;gap:10px}
.erow:hover{background:#e8f0ff}.erow.un{font-weight:bold}
.erow .f{width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:none}.erow .s{flex:1;min-width:0}.erow .d{color:#666;font-size:10px}
.hint{margin:10px;padding:6px 8px;background:#ffffc0;border:1px solid #bbb;font-size:11px}
.dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:3px}
.clip{position:absolute;right:10px;bottom:38px;z-index:7000;display:flex;flex-direction:column;align-items:flex-end;gap:2px;pointer-events:none}
.bub{pointer-events:auto;background:#ffffe1;border:1px solid #000;border-radius:6px;padding:8px 10px;max-width:230px;font-size:11px;line-height:1.4;box-shadow:2px 2px 0 rgba(0,0,0,.35);position:relative}
.bub:after{content:"";position:absolute;bottom:-9px;right:22px;border:5px solid transparent;border-top-color:#000}
.cc{font-size:44px;line-height:1;cursor:pointer;pointer-events:auto;transition:transform .2s}.cc:active{transform:rotate(-12deg) scale(1.1)}
.cb{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap}.cb .b98{min-width:0;padding:1px 8px;font-size:10px}
.ctx{position:absolute;z-index:9300;background:#c0c0c0;border:2px solid;border-color:#fff #404040 #404040 #fff;box-shadow:1px 1px 0 #000;padding:2px;min-width:150px}
.ms{display:inline-block;padding:6px;background:#c0c0c0;border:3px solid;border-color:#fff #808080 #808080 #fff}
.msh{display:flex;justify-content:space-between;align-items:center;border:2px solid;border-color:#808080 #fff #fff #808080;padding:4px;margin-bottom:6px}
.lcd{background:#000;color:#f00;font-family:'Courier New',monospace;font-weight:bold;font-size:20px;padding:0 3px;min-width:46px;text-align:right;letter-spacing:1px}
.mg{display:grid;border:3px solid;border-color:#808080 #fff #fff #808080;touch-action:manipulation}
.mc{width:22px;height:22px;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:13px;border:2px solid;border-color:#fff #808080 #808080 #fff;background:#c0c0c0;cursor:pointer;padding:0;font-family:inherit}
.mc.o{border:1px solid #808080;border-width:0 0 0 0;outline:1px solid #808080;outline-offset:-1px;cursor:default}
.calc{padding:6px;width:210px}
.calc .scr{background:#fff;border:2px solid;border-color:#808080 #fff #fff #808080;text-align:right;padding:4px 6px;font-size:18px;font-family:'Courier New',monospace;margin-bottom:6px;height:30px;overflow:hidden}
.calc .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}.calc .b98{min-width:0;padding:6px 0;font-size:13px}
.tabs{display:flex;gap:1px;padding:0 4px}.tab{padding:3px 10px;border:2px solid;border-color:#fff #404040 transparent #fff;background:#c0c0c0;cursor:pointer;margin-bottom:-2px}
.tab.on{padding-bottom:5px}
.panel{border:2px solid;border-color:#fff #404040 #404040 #fff;padding:10px;margin:0 4px 4px;background:#c0c0c0}
.pbar{height:16px;border:2px solid;border-color:#808080 #fff #fff #808080;background:#fff;padding:1px}.pbar i{display:block;height:100%;background:repeating-linear-gradient(90deg,#000080 0 8px,#fff 8px 10px)}
.fs-full{position:fixed;inset:0;z-index:99500;display:flex;align-items:center;justify-content:center;text-align:center;flex-direction:column;gap:14px}
.bsod{background:#0000aa;color:#fff;font-family:'Courier New',monospace;font-size:13px;text-align:left;padding:20px;line-height:1.5;justify-content:flex-start;align-items:flex-start}
.splash{background:linear-gradient(#5aa2e8,#a8d0f5 60%,#e8f3ff);color:#fff;font-family:'Times New Roman',serif;text-shadow:1px 1px 3px #003}
.rain{position:absolute;inset:0;z-index:9990;pointer-events:none;overflow:hidden}
.rain i{position:absolute;top:-30px;font-style:normal;font-size:22px;animation:fall linear forwards}
@keyframes fall{to{transform:translateY(110vh) rotate(360deg)}}
@keyframes blink{50%{opacity:0}}.blink{animation:blink 1s steps(2) infinite}
.marq{overflow:hidden;white-space:nowrap}.marq span{display:inline-block;animation:mq 9s linear infinite}@keyframes mq{from{transform:translateX(100%)}to{transform:translateX(-100%)}}
@media (prefers-reduced-motion:reduce){.rain i,.marq span,.blink{animation:none}}
`;

export function MenuBar({ menus }) {
  const [open, setOpen] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(null); };
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, []);
  return (
    <div className="mbar" ref={ref}>
      {menus.map(m => (
        <div key={m.label} className={"mt" + (open === m.label ? " open" : "")}
          onPointerDown={e => { e.stopPropagation(); setOpen(open === m.label ? null : m.label); }}>
          {m.label}
          {open === m.label && (
            <div className="dd" onPointerDown={e => e.stopPropagation()}>
              {m.items.map((it, i) => it === "---" ? <div key={i} className="ds" /> : (
                <div key={i} className={"di" + (it.disabled || !it.action ? " dis" : "")}
                  onClick={e => { e.stopPropagation(); if (!it.disabled && it.action) { setOpen(null); it.action(); } }}>
                  <span>{it.check ? "✓ " : ""}{it.label}</span>
                  {it.key && <span style={{ color: "#808080" }}>{it.key}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// Window frame. Dragging uses pointer events on the title bar and listeners on window,
// so nothing depends on React state captured earlier (touch and mouse both work).
export function Win({ w, active, children }) {
  const sys = useSys();
  const down = e => {
    if (e.target.closest(".tbb") || w.max) return;
    sys.focus(w.id);
    const sx = e.clientX, sy = e.clientY, ox = w.x, oy = w.y, id = w.id;
    const vw = window.innerWidth, vh = window.innerHeight;
    const mv = ev => sys.moveWin(id, Math.max(-w.w + 80, Math.min(vw - 60, ox + ev.clientX - sx)), Math.max(0, Math.min(vh - 140, oy + ev.clientY - sy)));
    const up = () => { window.removeEventListener("pointermove", mv); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
    window.addEventListener("pointermove", mv); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    e.preventDefault();
  };
  return (
    <div className={"win" + (active ? " active" : "") + (w.max ? " max" : "")} data-win={w.id}
      style={{ left: w.x, top: w.y, width: w.w, zIndex: 50 + w.z, display: w.min ? "none" : "flex" }}
      onPointerDown={() => sys.focus(w.id)}>
      <div className="tb" onPointerDown={down} onDoubleClick={() => sys.toggleMax(w.id)}>
        <span className="tt">{w.icon} {w.title}</span>
        <div className="tbb">
          <button className="b98" aria-label="Minimize" onClick={() => sys.minimize(w.id)}>_</button>
          <button className="b98" aria-label="Maximize" onClick={() => sys.toggleMax(w.id)}>{w.max ? "❐" : "□"}</button>
          <button className="b98" aria-label="Close" onClick={() => sys.close(w.id)}>✕</button>
        </div>
      </div>
      {children}
    </div>
  );
}

export function MessageBox({ d, onClose }) {
  const [shake] = useState(false);
  const btns = d.buttons || ["OK"];
  const first = useRef(null);
  useEffect(() => { const t = setTimeout(() => first.current && first.current.focus(), 150); return () => clearTimeout(t); }, []);
  return (
    <div className="ovl" onPointerDown={e => e.stopPropagation()}>
      <div className={"box" + (shake ? " shake" : "")}>
        <div className="tb"><span className="tt">{d.title || "Windows"}</span></div>
        <div className="bb"><span className="em">{d.icon || "ℹ️"}</span><span>{d.text}</span></div>
        <div className="bbtn">{btns.map((b, i) => <button key={b} className="b98" ref={i === 0 ? first : null} onClick={() => onClose(b)}>{b}</button>)}</div>
      </div>
    </div>
  );
}

export function PasswordBox({ title, hintText, onOk, onCancel }) {
  const [v, setV] = useState(""); const [bad, setBad] = useState(0); const [sh, setSh] = useState(false);
  const go = () => { if (!onOk(v)) { setBad(b => b + 1); setSh(true); setTimeout(() => setSh(false), 320); setV(""); } };
  return (
    <div className="ovl" onPointerDown={e => e.stopPropagation()}>
      <div className={"box pw" + (sh ? " shake" : "")} style={{ width: 280 }}>
        <div className="tb"><span className="tt">🔒 {title}</span></div>
        <div style={{ padding: 12 }}>
          <p>{hintText || "This folder is password protected."}</p>
          <input type="password" autoFocus value={v} onChange={e => setV(e.target.value)} onKeyDown={e => e.key === "Enter" && go()} placeholder="Password" />
          {bad > 0 && <p style={{ color: "#b00000", marginBottom: 4 }}>Incorrect password. ({bad} attempt{bad > 1 ? "s" : ""})</p>}
        </div>
        <div className="bbtn"><button className="b98" onClick={go}>OK</button><button className="b98" onClick={onCancel}>Cancel</button></div>
      </div>
    </div>
  );
}
