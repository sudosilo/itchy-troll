import React, { useEffect, useRef, useState, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { createGame, RULES, ROUND_SECONDS } from './game.js';
import { JOBS, jobById, extraText } from './jobs.js';
import { createAudio } from './audio.js';
import { fetchBoard, submitScore, cleanTag, errorText } from './scores.js';

const store = {
  get(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v ? Object.assign({}, fallback, JSON.parse(v)) : fallback;
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked */ }
  }
};

const DEFAULT_SETTINGS = {
  trim: { slew: 0.5, trolley: 4, hoist: 5 },
  view: 'follow',
  sound: true,
  gauges: true,
  freeWind: 8,
  tag: ''
};
const VERSION = '3.0';
const DEFAULT_BEST = { score: 0, heightFt: 0, freeHeightFt: 0 };
const VIEWS = [['follow', 'Follow'], ['cab', 'Cab'], ['orbit', 'Orbit'], ['spotter', 'Spotter']];
const KEYS = {
  KeyA: 'slewL', ArrowLeft: 'slewL', KeyD: 'slewR', ArrowRight: 'slewR',
  KeyW: 'trolleyOut', KeyS: 'trolleyIn', ArrowUp: 'hoistUp', ArrowDown: 'hoistDn'
};

const num = (n) => Math.round(n).toLocaleString('en-US');
function clock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

// The demo gate for the paid copy. It only acts when the page loads the unlock
// kit, so the open copy of this same source plays in full.
const DEMO = { rounds: 3, drops: 12, jobs: 3 };
let gateBought = false;
const fullVersion = () => gateBought || !window.ItchyUnlock || window.ItchyUnlock.isUnlocked();
const demoGet = (k) => { try { return parseInt(window.localStorage.getItem('skyflow.' + k) || '0', 10) || 0; } catch (e) { return 0; } };
const demoAdd = (k) => { try { window.localStorage.setItem('skyflow.' + k, String(demoGet(k) + 1)); } catch (e) { /* storage blocked */ } };
const roundsLeft = () => Math.max(0, DEMO.rounds - demoGet('demoRounds'));
const dropsLeft = () => Math.max(0, DEMO.drops - demoGet('demoDrops'));
const jobFree = (id) => JOBS.findIndex((j) => j.id === id) < DEMO.jobs;
async function askUnlock() {
  try { if (await window.ItchyUnlock.offer()) gateBought = true; } catch (e) { /* kit failed */ }
  return gateBought;
}
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

function Stars({ won }) {
  const n = (won || []).filter(Boolean).length;
  return (
    <span className="stars" role="img" aria-label={n + ' of 3 stars'}>
      {[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 24" className={i < n ? 'is-won' : ''}><path d="M12 2l3 6.6 7.1.8-5.3 4.8 1.5 7L12 17.6 5.7 21.2l1.5-7L1.9 9.4 9 8.6z" /></svg>)}
    </span>
  );
}

function HoldButton({ k, engineRef, children, label, lit }) {
  const [down, setDown] = useState(false);
  const set = (on) => (e) => {
    e.preventDefault();
    if (on) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
    setDown(on);
    if (engineRef.current) engineRef.current.setInput(k, on);
  };
  return (
    <button
      type="button"
      className={'ctl' + (down ? ' is-down' : '') + (lit ? ' is-lit' : '')}
      aria-label={label}
      onPointerDown={set(true)}
      onPointerUp={set(false)}
      onPointerCancel={set(false)}
      onLostPointerCapture={set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}

function Board({ rows, highlightId }) {
  if (!rows || !rows.length) return null;
  return (
    <ol className="board">
      {rows.map((r) => (
        <li key={r.id} className={r.id === highlightId ? 'is-you' : ''}>
          <span className="board-rank">{r.rank}</span>
          <span className="board-tag">{r.tag}</span>
          <span className="board-score">{num(r.score)}</span>
        </li>
      ))}
    </ol>
  );
}

function App() {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const audioRef = useRef(null);
  if (!audioRef.current) audioRef.current = createAudio();

  const [screen, setScreen] = useState('menu');
  const [mode, setMode] = useState('timed');
  const [runId, setRunId] = useState(0);
  const [settings, setSettings] = useState(() => {
    const s = store.get('skyflow.settings', DEFAULT_SETTINGS);
    s.trim = Object.assign({}, DEFAULT_SETTINGS.trim, s.trim);
    return s;
  });
  const [best, setBest] = useState(() => store.get('skyflow.best', DEFAULT_BEST));
  const [hud, setHud] = useState(null);
  const [popups, setPopups] = useState([]);
  const [count, setCount] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [howOpen, setHowOpen] = useState(false);
  const [jobsOpen, setJobsOpen] = useState(false);
  const [jobId, setJobId] = useState(JOBS[0].id);
  const [jobWins, setJobWins] = useState(() => store.get('skyflow.jobs', {}));
  const [jobResult, setJobResult] = useState(null);
  const [learned, setLearned] = useState(() => !!store.get('skyflow.tutorial', {}).done);
  const [lessonsOver, setLessonsOver] = useState(false);
  const [demoDrops, setDemoDrops] = useState(-1);
  const toMenuRef = useRef(() => {});
  const [result, setResult] = useState(null);
  const [board, setBoard] = useState({ state: 'idle', rows: [] });
  const [post, setPost] = useState({ state: 'idle', rank: null, id: null, error: '' });
  const [tag, setTag] = useState(settings.tag || '');

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const bestRef = useRef(best);
  bestRef.current = best;
  const popId = useRef(0);

  const saveSettings = useCallback((patch) => {
    setSettings((s) => {
      const next = Object.assign({}, s, patch);
      store.set('skyflow.settings', next);
      return next;
    });
  }, []);

  const popup = useCallback((text, kind) => {
    const id = ++popId.current;
    setPopups((p) => p.concat({ id, text, kind }).slice(-4));
    setTimeout(() => setPopups((p) => p.filter((x) => x.id !== id)), 1400);
  }, []);

  const loadBoard = useCallback(() => {
    setBoard((b) => ({ state: 'loading', rows: b.rows }));
    fetchBoard(10).then((r) => {
      if (r && r.ok) setBoard({ state: 'ready', rows: r.board || [] });
      else setBoard({ state: 'off', rows: [] });
    });
  }, []);

  useEffect(() => { loadBoard(); }, [loadBoard]);

  // engine lifecycle
  useEffect(() => {
    const audio = audioRef.current;
    const engineMode = screen === 'menu' ? 'attract' : mode;
    const s = settingsRef.current;
    setHud(null);
    setCount(null);
    setPopups([]);
    const engine = createGame({
      mount: mountRef.current,
      mode: engineMode,
      trim: s.trim,
      view: s.view,
      freeWind: s.freeWind,
      job: jobById(jobId),
      onHud: (h) => {
        setHud(h);
        if (engineMode !== 'attract') audio.ambient(h.moving, h.windMph, engine.isPaused() || h.phase === 'done');
        if (engineMode === 'free' && h.heightFt > bestRef.current.freeHeightFt + 0.05) {
          const nb = Object.assign({}, bestRef.current, { freeHeightFt: h.heightFt });
          bestRef.current = nb;
          setBest(nb);
          store.set('skyflow.best', nb);
        }
      },
      onEvent: (e) => {
        if (engineMode === 'attract') return;
        switch (e.type) {
          case 'grab': audio.grab(); break;
          case 'drop':
            audio.drop();
            if (engineMode === 'free' && !fullVersion()) {
              demoAdd('demoDrops');
              setDemoDrops(dropsLeft());
              if (dropsLeft() <= 0) {
                setTimeout(async () => { if (await askUnlock()) setDemoDrops(-1); else toMenuRef.current(); }, 1800);
              }
            }
            break;
          case 'lesson': audio.great(); break;
          case 'lessonsDone':
            audio.quiet(); audio.fanfare();
            store.set('skyflow.tutorial', { done: true });
            setLearned(true);
            setLessonsOver(true);
            break;
          case 'jobEnd': {
            audio.quiet(); audio.fanfare();
            const r = e.result;
            setJobWins((w) => {
              const old = w[r.id] || { stars: [], time: Infinity };
              const next = Object.assign({}, w, { [r.id]: { stars: r.stars.map((x, i) => x || !!old.stars[i]), time: Math.min(old.time, r.time) } });
              store.set('skyflow.jobs', next);
              return next;
            });
            setJobResult(r);
            break;
          }
          case 'nograb': audio.nograb(); break;
          case 'land': audio.land(e.impact); break;
          case 'bump': audio.bump(); break;
          case 'spawn': audio.spawn(); break;
          case 'smash': audio.smash(); popup(e.points ? 'Smashed ' + e.points : 'Smashed', 'bad'); break;
          case 'fall': popup('Fell ' + e.points, 'bad'); break;
          case 'collapse': audio.collapse(); popup('Tower leaned too far', 'bad'); break;
          case 'miss': audio.miss(); popup('Slid off', 'bad'); break;
          case 'base': audio.ok(); popup('Base crate set', 'plain'); break;
          case 'weld': audio.weld(); popup(e.count > 2 ? 'Welded, ' + e.count + ' pieces' : 'Welded', 'good'); break;
          case 'tumble': audio.tumble(); popup('Went over', 'bad'); break;
          case 'turn': case 'flip': audio.turn(); break;
          case 'place':
            if (e.quality === 'perfect') { audio.perfect(e.combo); popup((e.combo > 1 ? 'Perfect x' + e.combo : 'Perfect') + ' +' + e.points, 'perfect'); }
            else if (e.quality === 'great') { audio.great(); popup('Great +' + e.points, 'good'); }
            else { audio.ok(); popup('Placed +' + e.points, 'plain'); }
            break;
          case 'count': audio.count(); setCount(String(e.n)); break;
          case 'go': audio.go(); setCount('Go'); setTimeout(() => setCount(null), 700); break;
          case 'tick': audio.tick(); break;
          case 'buzzer': audio.buzzer(); setCount('Time'); break;
          case 'roundEnd': {
            audio.quiet();
            setCount(null);
            const r = e.result;
            const prev = bestRef.current;
            r.isBest = r.score > prev.score;
            if (r.isBest) audio.fanfare();
            const nb = Object.assign({}, prev, {
              score: Math.max(prev.score, r.score),
              heightFt: Math.max(prev.heightFt, r.heightFt)
            });
            bestRef.current = nb;
            setBest(nb);
            store.set('skyflow.best', nb);
            setPost({ state: 'idle', rank: null, id: null, error: '' });
            setResult(r);
            loadBoard();
            break;
          }
          default: break;
        }
      }
    });
    engineRef.current = engine;
    if (window.location.hash.indexOf('debug') !== -1) window.__sky = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.quiet();
    };
  }, [screen, mode, runId, jobId, popup, loadBoard]);

  // push live settings into the engine
  useEffect(() => { if (engineRef.current) engineRef.current.setTrim(settings.trim); }, [settings.trim]);
  useEffect(() => { if (engineRef.current) engineRef.current.setView(settings.view); }, [settings.view]);
  useEffect(() => { if (engineRef.current) engineRef.current.setFreeWind(settings.freeWind); }, [settings.freeWind]);
  useEffect(() => { audioRef.current.setEnabled(settings.sound); }, [settings.sound]);

  const ended = !!(result || jobResult || lessonsOver);

  // the side menu pauses the game
  useEffect(() => {
    if (engineRef.current && screen === 'play') {
      engineRef.current.setPaused(menuOpen);
      if (menuOpen) engineRef.current.clearInput();
    }
  }, [menuOpen, screen, runId]);

  useEffect(() => {
    const onHide = () => {
      if (document.hidden && screen === 'play' && !ended) setMenuOpen(true);
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [screen, ended]);

  // keyboard
  useEffect(() => {
    if (screen !== 'play') return undefined;
    const typing = (e) => e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
    const down = (e) => {
      if (typing(e)) return;
      const eng = engineRef.current;
      if (!eng) return;
      if (KEYS[e.code]) { eng.setInput(KEYS[e.code], true); e.preventDefault(); return; }
      if (e.repeat) return;
      if (e.code === 'Space') { eng.grab(); e.preventDefault(); }
      else if (e.code === 'KeyR') eng.turn();
      else if (e.code === 'KeyF') eng.flip();
      else if (e.code === 'KeyC') {
        const i = VIEWS.findIndex((v) => v[0] === settingsRef.current.view);
        saveSettings({ view: VIEWS[(i + 1) % VIEWS.length][0] });
      } else if (e.code === 'KeyM') saveSettings({ sound: !settingsRef.current.sound });
      else if (e.code === 'Escape' || e.code === 'KeyP') setMenuOpen((o) => !o);
    };
    const up = (e) => {
      const eng = engineRef.current;
      if (eng && KEYS[e.code]) eng.setInput(KEYS[e.code], false);
    };
    const blur = () => { if (engineRef.current) engineRef.current.clearInput(); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [screen, saveSettings]);

  const startGame = async (m, id) => {
    audioRef.current.start();
    const job = id || jobId;
    if (!fullVersion()) {
      const spent = (m === 'free' && dropsLeft() <= 0) || (m === 'timed' && roundsLeft() <= 0) || (m === 'job' && !jobFree(job));
      if (spent && !(await askUnlock())) return;
      if (m === 'timed' && !fullVersion()) demoAdd('demoRounds');
    }
    setDemoDrops(fullVersion() ? -1 : dropsLeft());
    setJobId(job);
    setMode(m);
    setResult(null);
    setJobResult(null);
    setLessonsOver(false);
    setMenuOpen(false);
    setScreen('play');
    setRunId((n) => n + 1);
  };
  const toMenu = (openJobs) => {
    setResult(null);
    setJobResult(null);
    setLessonsOver(false);
    setMenuOpen(false);
    setJobsOpen(openJobs === true);
    setScreen('menu');
    loadBoard();
  };
  toMenuRef.current = toMenu;

  const sendScore = () => {
    const t = cleanTag(tag);
    if (!t.trim() || !result || post.state === 'sending') return;
    saveSettings({ tag: t });
    setPost({ state: 'sending', rank: null, id: null, error: '' });
    submitScore(t, result.score, result.durationMs).then((r) => {
      if (r && r.ok) {
        setPost({ state: 'sent', rank: r.rank, id: r.entry && r.entry.id, error: '' });
        loadBoard();
      } else {
        setPost({ state: 'failed', rank: null, id: null, error: errorText(r && r.error) });
      }
    });
  };

  const playing = screen === 'play';
  const timed = mode === 'timed';
  const job = mode === 'job' ? jobById(jobId) : null;
  const lesson = mode === 'tutorial' && hud ? hud.lesson : null;
  const lit = (k) => !!(lesson && lesson.light.indexOf(k) !== -1);
  const nextJob = job ? JOBS[JOBS.indexOf(job) + 1] : null;
  const starCount = JOBS.reduce((n, j) => n + ((jobWins[j.id] || { stars: [] }).stars.filter(Boolean).length), 0);
  const lowTime = playing && timed && hud && hud.phase === 'playing' && hud.timeLeft <= 10;

  return (
    <div className="app">
      <div ref={mountRef} className="stage" />

      {screen === 'menu' && (
        <div className="menu">
          <header className="menu-head">
            <h1 className="title">Sky Flow</h1>
            <div className="hazard" aria-hidden="true" />
            <p className="tagline">Run the tower crane. Stack, weld, bridge and wreck.</p>
          </header>

          <div className="menu-foot">
            {jobsOpen ? (
              <section className="sheet jobs">
                <div className="jobs-head">
                  <h2>Jobs</h2>
                  <span className="jobs-total">{starCount} of {JOBS.length * 3} stars</span>
                </div>
                <div className="jobs-list">
                  {JOBS.map((j) => (
                    <button key={j.id} type="button" className="job" onClick={() => startGame('job', j.id)}>
                      <span className="job-top">
                        <span className="job-name">{j.name}</span>
                        {fullVersion() || jobFree(j.id) ? <Stars won={(jobWins[j.id] || {}).stars} /> : <span className="job-lock">Full version</span>}
                      </span>
                      <span className="job-brief">{j.brief}</span>
                    </button>
                  ))}
                </div>
                <button type="button" className="btn btn-small" onClick={() => setJobsOpen(false)}>Back</button>
              </section>
            ) : howOpen ? (
              <section className="sheet how">
                <h2>How to play</h2>
                <p>Lower the hook onto the crate on the truck and press Grab. Carry it to open ground, set it down, and press Drop. The truck brings a new crate three seconds later.</p>
                <p>Stack crates on top of each other. The outline under a carried crate turns green when it is lined up. Wind pushes the load and grows through the round.</p>
                <p>You score {RULES.perFoot} points for each foot of tower still standing when time runs out, plus a bonus for every well centered crate. Crates that hit the truck or fall off the tower cost points.</p>
                <p>Free build has no clock and three trucks: one brings crates, one brings containers, one brings weld joints. Each truck brings a new piece after you take one. Turn and Flip swing the load a quarter turn, so a container can lie either way or stand on end. Any piece set flush against a joint is welded to it, and a welded shape lifts, turns and falls as one. Tall pieces go over when you knock them.</p>
                <p>Jobs give you a goal. Fill the outlines, cover the paint, build to a height or bring everything down. Each job has three stars: one for the goal, one for speed and one for doing it neatly.</p>
                <p className="keys">Keyboard: A and D slew, W and S move the trolley, up and down arrows hoist, Space grabs and drops, R turns the load, F flips it, C changes the camera, P pauses. Drag the scene to turn the camera. Pinch or scroll to zoom.</p>
                <button type="button" className="btn" onClick={() => setHowOpen(false)}>Back</button>
              </section>
            ) : (
              <section className="sheet">
                {!learned && (
                  <button type="button" className="btn btn-primary" onClick={() => startGame('tutorial')}>
                    <span className="btn-main">Tutorial</span>
                    <span className="btn-sub">Learn the crane by driving it</span>
                  </button>
                )}
                <button type="button" className={'btn' + (learned ? ' btn-primary' : '')} onClick={() => setJobsOpen(true)}>
                  <span className="btn-main">Jobs</span>
                  <span className="btn-sub">{starCount ? starCount + ' of ' + JOBS.length * 3 + ' stars' : 'Deliveries, bridges, welding, wrecking'}</span>
                </button>
                <button type="button" className="btn" onClick={() => startGame('timed')}>
                  <span className="btn-main">Timed build</span>
                  <span className="btn-sub">{clock(ROUND_SECONDS)} on the clock, scored{fullVersion() ? '' : ', ' + plural(roundsLeft(), 'free round') + ' left'}</span>
                </button>
                <button type="button" className="btn" onClick={() => startGame('free')}>
                  <span className="btn-main">Free build</span>
                  <span className="btn-sub">{fullVersion() ? 'Crates, containers and weld joints' : 'Three trucks, ' + plural(dropsLeft(), 'free placement') + ' left'}</span>
                </button>
                <div className="menu-row">
                  {learned && <button type="button" className="btn btn-small" onClick={() => startGame('tutorial')}>Tutorial</button>}
                  <button type="button" className="btn btn-small" onClick={() => setHowOpen(true)}>How to play</button>
                  <button type="button" className="btn btn-small" onClick={() => saveSettings({ sound: !settings.sound })}>
                    {settings.sound ? 'Sound on' : 'Sound off'}
                  </button>
                </div>
                {(best.score > 0 || best.freeHeightFt > 0) && (
                  <p className="best-line">
                    {best.score > 0 && <span>Your best score {num(best.score)}</span>}
                    {best.score > 0 && best.heightFt > 0 && <span>Tallest timed tower {best.heightFt.toFixed(0)} ft</span>}
                    {best.freeHeightFt > 0 && <span>Tallest free tower {best.freeHeightFt.toFixed(0)} ft</span>}
                  </p>
                )}
                <p className="version">Version {VERSION}</p>
                {board.state === 'ready' && (
                  <div className="menu-board">
                    <h2>Top scores</h2>
                    {board.rows.length ? <Board rows={board.rows.slice(0, 5)} /> : <p className="muted">No scores posted yet. Yours could be the first.</p>}
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}

      {playing && (
        <div className="hud">
          <div className="top">
            <button type="button" className={'burger' + (menuOpen ? ' is-open' : '')} aria-label="Menu" onClick={() => setMenuOpen((o) => !o)}>
              <span /><span /><span />
            </button>
            <div className="plate">
              <div className="plate-cell">
                <span className="plate-label">Height</span>
                <span className="plate-value">{hud ? hud.heightFt.toFixed(1) : '0.0'} ft</span>
              </div>
              {timed ? (
                <div className="plate-cell">
                  <span className="plate-label">Score</span>
                  <span className="plate-value">{hud ? num(hud.score) : 0}</span>
                </div>
              ) : job ? (
                <div className="plate-cell">
                  <span className="plate-label">Time</span>
                  <span className="plate-value">{Math.floor((hud && hud.job ? hud.job.time : 0) / 60)}:{String(Math.floor(hud && hud.job ? hud.job.time : 0) % 60).padStart(2, '0')}</span>
                </div>
              ) : mode === 'free' && (
                <div className="plate-cell">
                  <span className="plate-label">Best</span>
                  <span className="plate-value">{best.freeHeightFt.toFixed(1)} ft</span>
                </div>
              )}
              {timed && (
                <div className={'plate-cell plate-time' + (lowTime ? ' is-low' : '')}>
                  <span className="plate-label">Time</span>
                  <span className="plate-value">{clock(hud ? hud.timeLeft : ROUND_SECONDS)}</span>
                </div>
              )}
            </div>
            <div className="wind" aria-label="Wind">
              <div className="wind-dial">
                <div className="wind-arrow" style={{ transform: 'rotate(' + (hud ? hud.windDeg : 0) + 'deg)' }} />
              </div>
              <div className="wind-text">
                <span className="plate-label">Wind</span>
                <span className="plate-value">{hud ? hud.windMph.toFixed(0) : 0} mph</span>
              </div>
            </div>
          </div>

          {settings.gauges && hud && !menuOpen && mode !== 'tutorial' && (
            <dl className="gauges">
              <div><dt>Slew</dt><dd>{hud.slew}&deg;</dd></div>
              <div><dt>Trolley</dt><dd>{hud.trolley.toFixed(1)} ft</dd></div>
              <div><dt>Hook</dt><dd>{hud.hookFt.toFixed(1)} ft</dd></div>
              <div><dt>Swing</dt><dd>{hud.swing.toFixed(1)} ft</dd></div>
              <div><dt>Load</dt><dd>{num(hud.load)} lb</dd></div>
            </dl>
          )}

          {job && hud && hud.job && !menuOpen && !ended && (
            <div className="card card-job">
              <div className="card-head"><span>{job.name}</span><span className={'card-count' + (hud.job.ok ? ' is-ok' : '')}>{hud.job.text}</span></div>
              <p>{job.brief}</p>
            </div>
          )}
          {lesson && !menuOpen && !ended && (
            <div className="card card-lesson" aria-live="polite">
              <div className="meter" aria-hidden="true"><div style={{ width: lesson.part * 100 + '%' }} /></div>
              <p key={lesson.id}>{lesson.text}</p>
            </div>
          )}
          {mode === 'free' && !menuOpen && demoDrops >= 0 && (
            <div className="supply"><span className="supply-label">Demo: {plural(demoDrops, 'placement')} left</span></div>
          )}

          <div className={'popups' + (mode === 'tutorial' || job ? ' popups-low' : '')} aria-live="polite">
            {popups.map((p) => <div key={p.id} className={'popup popup-' + p.kind}>{p.text}</div>)}
          </div>
          {count && <div className="count" key={count}>{count}</div>}

          {menuOpen && (
            <div className="panel-wrap" onPointerDown={(e) => { if (e.target === e.currentTarget) setMenuOpen(false); }}>
              <aside className="panel">
                <h2>Paused</h2>
                {job && <p className="panel-note">{job.brief}</p>}
                <h3>Trim</h3>
                {[['slew', 'Slew', 0.05, 1.5, 0.05, 2], ['trolley', 'Trolley', 0.5, 10, 0.5, 1], ['hoist', 'Hoist', 0.5, 12, 0.5, 1]].map(([k, name, min, max, stepV, digits]) => (
                  <label key={k} className="slider">
                    <span>{name} {settings.trim[k].toFixed(digits)}</span>
                    <input
                      type="range" min={min} max={max} step={stepV} value={settings.trim[k]}
                      onChange={(e) => saveSettings({ trim: Object.assign({}, settings.trim, { [k]: parseFloat(e.target.value) }) })}
                    />
                  </label>
                ))}
                {mode === 'free' && (
                  <label className="slider">
                    <span>Wind {settings.freeWind.toFixed(0)} mph</span>
                    <input
                      type="range" min="0" max="25" step="1" value={settings.freeWind}
                      onChange={(e) => saveSettings({ freeWind: parseFloat(e.target.value) })}
                    />
                  </label>
                )}
                <h3>View</h3>
                <div className="seg">
                  {VIEWS.map(([v, name]) => (
                    <button key={v} type="button" className={settings.view === v ? 'is-on' : ''} onClick={() => saveSettings({ view: v })}>{name}</button>
                  ))}
                </div>
                <div className="seg seg-2">
                  <button type="button" className={settings.sound ? 'is-on' : ''} onClick={() => saveSettings({ sound: !settings.sound })}>{settings.sound ? 'Sound on' : 'Sound off'}</button>
                  <button type="button" className={settings.gauges ? 'is-on' : ''} onClick={() => saveSettings({ gauges: !settings.gauges })}>{settings.gauges ? 'Gauges on' : 'Gauges off'}</button>
                </div>
                <button type="button" className="btn btn-primary btn-small" onClick={() => setMenuOpen(false)}>Resume</button>
                <button type="button" className="btn btn-small" onClick={() => startGame(mode)}>Restart</button>
                {job && <button type="button" className="btn btn-small" onClick={() => toMenu(true)}>All jobs</button>}
                <button type="button" className="btn btn-small" onClick={() => toMenu()}>Main menu</button>
              </aside>
            </div>
          )}

          {!ended && (
            <div className="controls">
              <div className="pad pad-left">
                {!timed && (
                  <button
                    type="button" aria-label="Turn the load"
                    className={'ctl act' + (hud && hud.carrying ? '' : ' is-off') + (lit('turn') ? ' is-lit' : '')}
                    onPointerDown={(e) => { e.preventDefault(); if (engineRef.current) engineRef.current.turn(); }}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    Turn
                  </button>
                )}
                {!timed && (
                  <button
                    type="button" aria-label="Flip the load"
                    className={'ctl act' + (hud && hud.carrying ? '' : ' is-off') + (lit('flip') ? ' is-lit' : '')}
                    onPointerDown={(e) => { e.preventDefault(); if (engineRef.current) engineRef.current.flip(); }}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    Flip
                  </button>
                )}
                <HoldButton k="slewL" lit={lit('slewL')} engineRef={engineRef} label="Slew left"><span className="glyph">&#8630;</span></HoldButton>
                <HoldButton k="slewR" lit={lit('slewR')} engineRef={engineRef} label="Slew right"><span className="glyph">&#8631;</span></HoldButton>
                <HoldButton k="trolleyIn" lit={lit('trolleyIn')} engineRef={engineRef} label="Trolley in">&larr; In</HoldButton>
                <HoldButton k="trolleyOut" lit={lit('trolleyOut')} engineRef={engineRef} label="Trolley out">Out &rarr;</HoldButton>
              </div>
              <div className="pad pad-right">
                <HoldButton k="hoistUp" lit={lit('hoistUp')} engineRef={engineRef} label="Hoist up">&uarr; Up</HoldButton>
                <HoldButton k="hoistDn" lit={lit('hoistDn')} engineRef={engineRef} label="Hoist down">&darr; Dn</HoldButton>
                <button
                  type="button"
                  className={'ctl grab' + (hud && hud.carrying ? ' is-carrying' : (hud && hud.canGrab ? ' is-ready' : '')) + (lit('grab') ? ' is-lit' : '')}
                  onPointerDown={(e) => { e.preventDefault(); if (engineRef.current) engineRef.current.grab(); }}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {hud && hud.carrying ? 'Drop' : 'Grab'}
                </button>
              </div>
            </div>
          )}

          {jobResult && job && (
            <div className="panel-wrap panel-center">
              <section className="sheet result">
                <h2>{job.name} done</h2>
                <Stars won={jobResult.stars} />
                <ul className="wins">
                  {[['Goal met in ' + clock(jobResult.time), 0], ['Under ' + clock(job.par), 1], [extraText(job), 2]].map(([t, i]) => (
                    <li key={i} className={jobResult.stars[i] ? 'is-won' : ''}><span>{t}</span><span>{jobResult.stars[i] ? 'Star' : 'Missed'}</span></li>
                  ))}
                </ul>
                {nextJob && <button type="button" className="btn btn-primary btn-small" onClick={() => startGame('job', nextJob.id)}>Next job: {nextJob.name}</button>}
                <div className="menu-row">
                  <button type="button" className="btn btn-small" onClick={() => startGame('job')}>Play again</button>
                  <button type="button" className="btn btn-small" onClick={() => toMenu(true)}>All jobs</button>
                </div>
              </section>
            </div>
          )}
          {lessonsOver && (
            <div className="panel-wrap panel-center">
              <section className="sheet result">
                <h2>You can run the crane</h2>
                <p>That covers every control. The jobs put them to work, starting with one crate and ending with a whole building.</p>
                <button type="button" className="btn btn-primary btn-small" onClick={() => startGame('job', JOBS[0].id)}>Start the first job</button>
                <button type="button" className="btn btn-small" onClick={() => toMenu()}>Main menu</button>
              </section>
            </div>
          )}

          {result && (
            <div className="panel-wrap panel-center">
              <section className="sheet result">
                <h2>{result.isBest ? 'New best' : 'Time'}</h2>
                <div className="result-score">{num(result.score)}</div>
                <table className="tally">
                  <tbody>
                    <tr><th>Tower {result.heightFt.toFixed(1)} ft</th><td>{num(result.heightPts)}</td></tr>
                    <tr>
                      <th>Placement bonus<small>{result.perfects} perfect, {result.greats} great, {result.placed} stacked</small></th>
                      <td>+{num(result.bonus)}</td>
                    </tr>
                    <tr>
                      <th>Penalties<small>{result.smashed} smashed, {result.fallen} fallen</small></th>
                      <td>{result.penalty ? '-' + num(result.penalty) : '0'}</td>
                    </tr>
                  </tbody>
                </table>
                {result.score > 0 && post.state !== 'sent' && (
                  <div className="post">
                    <label htmlFor="tag">Your tag, 3 letters</label>
                    <div className="post-row">
                      <input
                        id="tag" type="text" inputMode="text" autoComplete="off" autoCapitalize="characters" maxLength={3}
                        value={tag} placeholder="AAA"
                        onChange={(e) => setTag(cleanTag(e.target.value))}
                        onKeyDown={(e) => { if (e.key === 'Enter') sendScore(); }}
                      />
                      <button type="button" className="btn btn-primary btn-small" disabled={!tag.trim() || post.state === 'sending'} onClick={sendScore}>
                        {post.state === 'sending' ? 'Posting' : 'Post score'}
                      </button>
                    </div>
                    {post.state === 'failed' && <p className="post-note">{post.error}</p>}
                  </div>
                )}
                {result.score === 0 && <p className="muted">Stack one crate on another to put a score on the board.</p>}
                {post.state === 'sent' && <p className="post-ok">Score posted{post.rank ? ', rank ' + post.rank : ''}.</p>}
                {board.state === 'ready' && board.rows.length > 0 && <Board rows={board.rows} highlightId={post.id} />}
                <div className="menu-row">
                  <button type="button" className="btn btn-primary btn-small" onClick={() => startGame('timed')}>Play again</button>
                  <button type="button" className="btn btn-small" onClick={() => toMenu()}>Main menu</button>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
