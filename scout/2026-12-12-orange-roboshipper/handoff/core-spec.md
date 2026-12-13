CORE SPEC v1. The contract every game core must meet so the scores agent and the design agent can pick up without guessing.

File. One self contained index.html. Inline CSS and JS. No build step. No external requests except optional fonts or a CDN library loaded from cdnjs.cloudflare.com or cdn.jsdelivr.net.

Mobile first. Viewport meta set. Fills the screen. Works in Firefox on Android. Touch input is primary, keyboard and mouse also work.

Light theme. All colors live as CSS custom properties in :root (for example --bg, --fg, --accent, --danger, --muted). Canvas drawing reads colors from GAME.theme, which is built from those variables. No dark backgrounds.

Loop. requestAnimationFrame with delta time in seconds, clamped so a background tab does not explode physics. Update and render are separate functions.

States. title, playing, paused, gameover. Title screen has a start button. Pause button visible while playing. Game over shows score and a restart button. Game pauses on document visibilitychange.

Global contract. A single object window.GAME with these members.
GAME.state: one of title, playing, paused, gameover.
GAME.stats: { score, best, level, lives, elapsed, mode }.
GAME.config: tunable numbers (speeds, spawn rates, sizes) in one place.
GAME.theme: color values read from CSS variables.
GAME.on(event, fn) and GAME.emit(event, data): tiny event bus.
GAME.modes: object of mode definitions. GAME.registerMode(name, def) adds one. def has label, description, setup(game), and optional update(game, dt) and isOver(game). The core ships exactly one mode named classic.
GAME.start(modeName), GAME.pause(), GAME.resume(), GAME.over(reason), GAME.addScore(n, reason).
GAME.sfx(name): sound hook. The core ships it as a no op lookup table so the design agent can fill it.

Events the core must emit. start, score, levelup, lifelost, pause, resume, gameover. Payloads carry the relevant GAME.stats fields.

Persistence. Best score per mode in localStorage under key game:<repo name>:best:<mode>, every access wrapped in try/catch.

Section markers. These exact comment lines exist so later agents can find and edit sections.
// CORE:CONFIG
// CORE:THEME
// CORE:STATE
// CORE:MODES
// CORE:INPUT
// CORE:UPDATE
// CORE:RENDER
// CORE:AUDIO
// CORE:STORY (empty placeholder for the design agent)
// CORE:SCORES (empty placeholder for the scores agent)

Playable. The classic mode must be a real, fun, complete loop of the idea with rising difficulty, not a placeholder.

Out of scope for the core. Extra modes, campaign, NPC systems, leaderboards, remote scores, story, sound design, art polish. Those belong to later agents. Leave clean seams, do not build them.
