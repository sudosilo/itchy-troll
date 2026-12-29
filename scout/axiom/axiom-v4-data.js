/* axiom-v4-data.js
   PURPLE PHONE EDIT: v4 data. Sounds, scales, drum grooves and the 50 song templates.
   The first seven sounds and all 50 templates are carried over from v3 unchanged. */
'use strict';

const SEQ_ROWS = 8;
const SEQ_STEPS = 16;
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function noteName(midi) { return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1); }

/* Every sound starts from these values, so an older sound that lacks a newer control still plays the way it did. */
const SOUND_DEFAULTS = {
  wave: 'sawtooth', attack: 0.01, decay: 0.3, sustain: 0.5, release: 0.5,
  cutoff: 4000, resonance: 1, reverb: 0.2, delay: 0, volume: 0.75,
  wave2: 'sawtooth', mix2: 0, semi2: 0, detune: 8, sub: 0, noise: 0,
  fenv: 0, fattack: 0.005, fdecay: 0.3,
  lfoRate: 5, lfoAmt: 0, lfoDest: 'filter',
  drive: 0, chorus: 0, glide: 0, mono: false
};
const PARAM_KEYS = Object.keys(SOUND_DEFAULTS);

const PRESETS = [
  { name: '303 Acid',   wave: 'sawtooth', attack: 0.005, decay: 0.2, sustain: 0.3, release: 0.1, cutoff: 800,  resonance: 18, reverb: 0.05, delay: 0.0,  volume: 0.8 },
  { name: 'Juno Pad',   wave: 'sawtooth', attack: 0.4,   decay: 0.5, sustain: 0.7, release: 1.2, cutoff: 2200, resonance: 3,  reverb: 0.6,  delay: 0.2,  volume: 0.7 },
  { name: '808 Sub',    wave: 'sine',     attack: 0.001, decay: 0.8, sustain: 0.0, release: 0.3, cutoff: 300,  resonance: 1,  reverb: 0.1,  delay: 0.0,  volume: 0.9 },
  { name: 'Lead Synth', wave: 'square',   attack: 0.01,  decay: 0.1, sustain: 0.8, release: 0.2, cutoff: 5000, resonance: 4,  reverb: 0.2,  delay: 0.3,  volume: 0.75 },
  { name: 'Strings',    wave: 'sawtooth', attack: 0.6,   decay: 0.8, sustain: 0.9, release: 2.0, cutoff: 3500, resonance: 2,  reverb: 0.8,  delay: 0.1,  volume: 0.65 },
  { name: 'Pluck',      wave: 'triangle', attack: 0.001, decay: 0.15, sustain: 0.0, release: 0.4, cutoff: 6000, resonance: 8, reverb: 0.3,  delay: 0.15, volume: 0.8 },
  { name: 'Choir',      wave: 'sine',     attack: 0.3,   decay: 0.4, sustain: 0.8, release: 1.5, cutoff: 4000, resonance: 1,  reverb: 0.9,  delay: 0.0,  volume: 0.6 },
  { name: 'Brass Stab',  wave: 'sawtooth', wave2: 'sawtooth', mix2: 0.8, detune: 11, attack: 0.02, decay: 0.35, sustain: 0.55, release: 0.25, cutoff: 700, resonance: 2, fenv: 0.55, fattack: 0.03, fdecay: 0.4, chorus: 0.25, reverb: 0.25, volume: 0.75 },
  { name: 'Super Saw',   wave: 'sawtooth', wave2: 'sawtooth', mix2: 1, detune: 18, sub: 0.25, attack: 0.01, decay: 0.4, sustain: 0.8, release: 0.45, cutoff: 6500, resonance: 1.5, chorus: 0.6, reverb: 0.35, delay: 0.15, volume: 0.65 },
  { name: 'Glass Bell',  wave: 'sine', wave2: 'sine', mix2: 0.55, semi2: 19, detune: 4, attack: 0.001, decay: 1.4, sustain: 0, release: 1.6, cutoff: 12000, resonance: 0.5, chorus: 0.15, reverb: 0.55, delay: 0.2, volume: 0.75 },
  { name: 'Electric Piano', wave: 'sine', wave2: 'triangle', mix2: 0.35, semi2: 12, detune: 3, attack: 0.002, decay: 1.1, sustain: 0.18, release: 0.35, cutoff: 2600, resonance: 0.8, fenv: 0.3, fdecay: 0.35, chorus: 0.45, reverb: 0.2, drive: 0.15, volume: 0.85 },
  { name: 'Drawbar Organ', wave: 'sine', wave2: 'sine', mix2: 0.7, semi2: 12, detune: 1, sub: 0.35, attack: 0.004, decay: 0.05, sustain: 1, release: 0.06, cutoff: 7000, resonance: 0.5, lfoRate: 6.4, lfoAmt: 0.1, lfoDest: 'pitch', chorus: 0.5, drive: 0.2, reverb: 0.2, volume: 0.65 },
  { name: 'Rubber Bass', wave: 'square', wave2: 'sawtooth', mix2: 0.5, detune: 6, sub: 0.6, attack: 0.003, decay: 0.25, sustain: 0.35, release: 0.12, cutoff: 260, resonance: 7, fenv: 0.5, fdecay: 0.22, glide: 0.05, mono: true, reverb: 0.03, volume: 0.85 },
  { name: 'Growl Bass',  wave: 'sawtooth', wave2: 'square', mix2: 0.8, detune: 14, sub: 0.5, attack: 0.005, decay: 0.3, sustain: 0.8, release: 0.15, cutoff: 420, resonance: 9, lfoRate: 4, lfoAmt: 0.55, lfoDest: 'filter', drive: 0.45, glide: 0.06, mono: true, reverb: 0.05, volume: 0.7 },
  { name: 'Solo Glide',  wave: 'sawtooth', wave2: 'square', mix2: 0.45, detune: 9, attack: 0.01, decay: 0.2, sustain: 0.85, release: 0.25, cutoff: 3200, resonance: 4, fenv: 0.2, lfoRate: 5.5, lfoAmt: 0.08, lfoDest: 'pitch', glide: 0.11, mono: true, delay: 0.3, reverb: 0.25, volume: 0.7 },
  { name: 'Hollow Flute', wave: 'triangle', wave2: 'sine', mix2: 0.3, semi2: 12, detune: 3, noise: 0.07, attack: 0.07, decay: 0.2, sustain: 0.85, release: 0.3, cutoff: 3000, resonance: 0.7, lfoRate: 5, lfoAmt: 0.06, lfoDest: 'pitch', reverb: 0.5, volume: 0.85 },
  { name: 'Slow Tide',   wave: 'sawtooth', wave2: 'triangle', mix2: 0.9, semi2: 7, detune: 7, noise: 0.05, attack: 1.2, decay: 1, sustain: 0.85, release: 2.8, cutoff: 900, resonance: 4, lfoRate: 0.18, lfoAmt: 0.45, lfoDest: 'filter', chorus: 0.6, reverb: 0.8, delay: 0.25, volume: 0.65 },
  { name: 'Tremolo Keys', wave: 'triangle', wave2: 'square', mix2: 0.2, detune: 5, attack: 0.003, decay: 0.8, sustain: 0.45, release: 0.4, cutoff: 3400, resonance: 1, lfoRate: 5.2, lfoAmt: 0.6, lfoDest: 'volume', chorus: 0.2, reverb: 0.3, volume: 0.8 },
  { name: 'Chip Hero',   wave: 'square', wave2: 'square', mix2: 0.4, semi2: 12, detune: 0, attack: 0.001, decay: 0.12, sustain: 0.5, release: 0.05, cutoff: 14000, resonance: 0.5, lfoRate: 7, lfoAmt: 0.05, lfoDest: 'pitch', delay: 0.12, reverb: 0, volume: 0.6 },
  { name: 'Wind Tunnel', wave: 'sine', wave2: 'sine', mix2: 0, noise: 0.9, attack: 0.5, decay: 0.5, sustain: 0.7, release: 1.5, cutoff: 700, resonance: 12, lfoRate: 0.3, lfoAmt: 0.5, lfoDest: 'filter', reverb: 0.7, volume: 0.7 }
];

const DRUMS = ['Kick', 'Snare', 'Clap', 'Hat', 'Open hat', 'Tom', 'Rim', 'Cowbell'];
const KITS = {
  Deep:  { tune: 0.85, len: 1.5,  bright: 0.85 },
  Tight: { tune: 1.1,  len: 0.7,  bright: 1.1 },
  Dusty: { tune: 0.95, len: 0.95, bright: 0.55 }
};
/* Each line is one drum, x is a hit. Lines follow the DRUMS order. */
const GROOVES = {
  'Four on the floor': ['x...x...x...x...', '', '....x.......x...', '..x...x...x...x.', '..............x.'],
  'Boom bap':          ['x.....x...x.....', '....x.......x...', '', 'x.x.x.x.x.x.x.x.'],
  'Trap':              ['x......x..x.....', '', '........x.......', 'x.x.x.xxx.x.xxxx', '..............x.'],
  'Breakbeat':         ['x.x.......xx....', '....x..x.x..x..x', '', 'x.x.x.x.x.x.x.x.'],
  'Electro':           ['x.....x...x..x..', '....x.......x...', '', 'x.xxx.xxx.xxx.xx', '', '', '', '..x...x....x....'],
  'Dembow':            ['x...x...x...x...', '...x..x....x..x.', '', 'x.x.x.x.x.x.x.x.'],
  'Half time':         ['x.........x.....', '........x.......', '', 'x...x...x...x...', '......x.........'],
  'Disco':             ['x...x...x...x...', '....x.......x...', '', 'x...x...x...x...', '..x...x...x...x.'],
  'Dub':               ['........x.......', '', '', '..x...x...x...x.', '', '', '........x.......'],
  'Island':            ['x..x..x...x...x.', '', '', 'x.x.x.x.x.x.x.x.', '', '....x.....x.....', 'x..x..x...x.x...']
};
/* Which groove a song template gets. An empty name leaves the drums out. */
const STYLE_GROOVE = {
  sparse_bass: 'Dub', floating: '', trap_hi: 'Trap', melodic: 'Half time', four_on_floor: 'Four on the floor',
  breakbeat: 'Breakbeat', arpeggiated: 'Disco', call_response: 'Four on the floor', syncopated: 'Electro', random: 'Boom bap'
};

const CHORDS = {
  off: null, scale: 'scale', major: [0, 4, 7], minor: [0, 3, 7], seventh: [0, 4, 7, 10], 'minor 7': [0, 3, 7, 10],
  'major 7': [0, 4, 7, 11], sus4: [0, 5, 7], power: [0, 7, 12], octave: [0, 12]
};

const SCALES = {
  minor:      [0, 2, 3, 5, 7, 8, 10],
  major:      [0, 2, 4, 5, 7, 9, 11],
  pentatonic: [0, 2, 4, 7, 9],
  blues:      [0, 3, 5, 6, 7, 10],
  dorian:     [0, 2, 3, 5, 7, 9, 10],
  phrygian:   [0, 1, 3, 5, 7, 8, 10],
  lydian:     [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  diminished: [0, 2, 3, 5, 6, 8, 9, 11],
  chromatic:  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  wholetone:  [0, 2, 4, 6, 8, 10],
  arabic:     [0, 1, 4, 5, 7, 8, 11]
};

const DEMO_TEMPLATES = [
  { name: "ACID RAIN",        genre: "Acid Techno",     bpmRange: [130, 145], preset: "303 Acid",   scale: "minor",      density: 0.55, rowFocus: [0, 1, 2],                 rhythmStyle: "sparse_bass" },
  { name: "DEEP SPACE",       genre: "Ambient",         bpmRange: [70, 90],   preset: "Juno Pad",   scale: "minor",      density: 0.25, rowFocus: [4, 5, 6, 7],              rhythmStyle: "floating" },
  { name: "808 BOUNCE",       genre: "Trap",            bpmRange: [140, 160], preset: "808 Sub",    scale: "pentatonic", density: 0.4,  rowFocus: [0, 1],                    rhythmStyle: "trap_hi" },
  { name: "JUNO SUNRISE",     genre: "Synthwave",       bpmRange: [100, 118], preset: "Juno Pad",   scale: "major",      density: 0.45, rowFocus: [3, 4, 5, 6],              rhythmStyle: "melodic" },
  { name: "DETROIT IRON",     genre: "Detroit Techno",  bpmRange: [128, 138], preset: "Lead Synth", scale: "minor",      density: 0.6,  rowFocus: [0, 1, 2, 3],              rhythmStyle: "four_on_floor" },
  { name: "JUNGLE FEVER",     genre: "Jungle/DnB",      bpmRange: [170, 180], preset: "Lead Synth", scale: "minor",      density: 0.65, rowFocus: [0, 1, 2],                 rhythmStyle: "breakbeat" },
  { name: "SYNTHWAVE NIGHT",  genre: "Retrowave",       bpmRange: [95, 110],  preset: "Strings",    scale: "minor",      density: 0.35, rowFocus: [2, 3, 4, 5],              rhythmStyle: "melodic" },
  { name: "CHILL PLUCK",      genre: "Lo-Fi",           bpmRange: [75, 90],   preset: "Pluck",      scale: "pentatonic", density: 0.3,  rowFocus: [3, 4, 5],                 rhythmStyle: "floating" },
  { name: "TRANCE STATE",     genre: "Trance",          bpmRange: [138, 142], preset: "Lead Synth", scale: "minor",      density: 0.7,  rowFocus: [1, 2, 3, 4],              rhythmStyle: "arpeggiated" },
  { name: "GOSPEL MACHINE",   genre: "Gospel House",    bpmRange: [120, 128], preset: "Choir",      scale: "major",      density: 0.5,  rowFocus: [4, 5, 6, 7],              rhythmStyle: "call_response" },
  { name: "BLADE RUNNER",     genre: "Cinematic",       bpmRange: [60, 80],   preset: "Strings",    scale: "minor",      density: 0.2,  rowFocus: [5, 6, 7],                 rhythmStyle: "floating" },
  { name: "BERLIN WALL",      genre: "Industrial",      bpmRange: [125, 135], preset: "303 Acid",   scale: "phrygian",   density: 0.7,  rowFocus: [0, 1, 2, 3],              rhythmStyle: "four_on_floor" },
  { name: "SUNRISE PROTOCOL", genre: "Progressive",     bpmRange: [128, 132], preset: "Juno Pad",   scale: "dorian",     density: 0.45, rowFocus: [2, 3, 4, 5, 6],           rhythmStyle: "arpeggiated" },
  { name: "NEON DESERT",      genre: "Electro",         bpmRange: [115, 125], preset: "Lead Synth", scale: "phrygian",   density: 0.5,  rowFocus: [1, 2, 3, 4],              rhythmStyle: "melodic" },
  { name: "SUB ZERO",         genre: "Dub Techno",      bpmRange: [130, 140], preset: "808 Sub",    scale: "minor",      density: 0.35, rowFocus: [0, 1],                    rhythmStyle: "sparse_bass" },
  { name: "CHROMATIC DRIFT",  genre: "Experimental",    bpmRange: [90, 130],  preset: "Pluck",      scale: "chromatic",  density: 0.4,  rowFocus: [0, 1, 2, 3, 4, 5, 6, 7],  rhythmStyle: "random" },
  { name: "CATHEDRAL",        genre: "Dark Ambient",    bpmRange: [50, 70],   preset: "Choir",      scale: "minor",      density: 0.15, rowFocus: [6, 7],                    rhythmStyle: "floating" },
  { name: "FUNK MATRIX",      genre: "Electrofunk",     bpmRange: [105, 118], preset: "Lead Synth", scale: "pentatonic", density: 0.6,  rowFocus: [0, 1, 2, 3, 4],           rhythmStyle: "syncopated" },
  { name: "ACID JAZZ",        genre: "Acid Jazz",       bpmRange: [95, 115],  preset: "303 Acid",   scale: "blues",      density: 0.5,  rowFocus: [1, 2, 3, 4, 5],           rhythmStyle: "syncopated" },
  { name: "HYPERDRIVE",       genre: "Hardtechno",      bpmRange: [148, 160], preset: "Lead Synth", scale: "minor",      density: 0.8,  rowFocus: [0, 1, 2, 3],              rhythmStyle: "four_on_floor" },
  { name: "TOKYO DRIFT",      genre: "City Pop",        bpmRange: [100, 115], preset: "Juno Pad",   scale: "major",      density: 0.4,  rowFocus: [3, 4, 5, 6, 7],           rhythmStyle: "melodic" },
  { name: "GHOST PROTOCOL",   genre: "IDM",             bpmRange: [85, 140],  preset: "Pluck",      scale: "diminished", density: 0.55, rowFocus: [0, 2, 4, 6],              rhythmStyle: "random" },
  { name: "LUNAR MODULE",     genre: "Space Disco",     bpmRange: [118, 126], preset: "Strings",    scale: "major",      density: 0.5,  rowFocus: [2, 3, 4, 5, 6],           rhythmStyle: "arpeggiated" },
  { name: "DEEP SEA",         genre: "Deep House",      bpmRange: [120, 125], preset: "808 Sub",    scale: "minor",      density: 0.4,  rowFocus: [0, 1, 2, 3],              rhythmStyle: "four_on_floor" },
  { name: "SOLAR WINDS",      genre: "New Age",         bpmRange: [60, 85],   preset: "Strings",    scale: "lydian",     density: 0.2,  rowFocus: [4, 5, 6, 7],              rhythmStyle: "floating" },
  { name: "IRON CURTAIN",     genre: "EBM",             bpmRange: [128, 140], preset: "Lead Synth", scale: "phrygian",   density: 0.65, rowFocus: [0, 1, 2, 3, 4],           rhythmStyle: "four_on_floor" },
  { name: "VAPORWAVE 2049",   genre: "Vaporwave",       bpmRange: [80, 95],   preset: "Juno Pad",   scale: "major",      density: 0.3,  rowFocus: [3, 4, 5, 6, 7],           rhythmStyle: "floating" },
  { name: "RAVE CAVE",        genre: "Gabber",          bpmRange: [160, 180], preset: "Lead Synth", scale: "minor",      density: 0.85, rowFocus: [0, 1, 2, 3],              rhythmStyle: "four_on_floor" },
  { name: "RESONANT DECAY",   genre: "Glitch",          bpmRange: [95, 160],  preset: "303 Acid",   scale: "chromatic",  density: 0.45, rowFocus: [0, 1, 2, 3, 4, 5],        rhythmStyle: "random" },
  { name: "MIDNIGHT EXPRESS", genre: "Nu Disco",        bpmRange: [118, 126], preset: "Pluck",      scale: "major",      density: 0.55, rowFocus: [2, 3, 4, 5, 6],           rhythmStyle: "syncopated" },
  { name: "VOID WALKER",      genre: "Dark Techno",     bpmRange: [132, 142], preset: "808 Sub",    scale: "phrygian",   density: 0.5,  rowFocus: [0, 1, 2],                 rhythmStyle: "sparse_bass" },
  { name: "POLARIS",          genre: "Ambient Techno",  bpmRange: [128, 135], preset: "Juno Pad",   scale: "dorian",     density: 0.35, rowFocus: [3, 4, 5, 6],              rhythmStyle: "melodic" },
  { name: "SERAPHIM",         genre: "Ethereal",        bpmRange: [55, 75],   preset: "Choir",      scale: "lydian",     density: 0.2,  rowFocus: [5, 6, 7],                 rhythmStyle: "floating" },
  { name: "VOLTAGE SPIKE",    genre: "Electro",         bpmRange: [120, 135], preset: "Lead Synth", scale: "mixolydian", density: 0.6,  rowFocus: [0, 1, 2, 3, 4],           rhythmStyle: "arpeggiated" },
  { name: "CARBON FIBER",     genre: "Minimal Techno",  bpmRange: [130, 138], preset: "303 Acid",   scale: "minor",      density: 0.3,  rowFocus: [0, 1],                    rhythmStyle: "sparse_bass" },
  { name: "NEON GENESIS",     genre: "Anime Synth",     bpmRange: [128, 145], preset: "Lead Synth", scale: "major",      density: 0.65, rowFocus: [1, 2, 3, 4, 5],           rhythmStyle: "arpeggiated" },
  { name: "MIDNIGHT GOSPEL",  genre: "Psych House",     bpmRange: [122, 130], preset: "Choir",      scale: "dorian",     density: 0.5,  rowFocus: [3, 4, 5, 6, 7],           rhythmStyle: "call_response" },
  { name: "WARP FACTOR 9",    genre: "Sci-Fi Techno",   bpmRange: [135, 148], preset: "Pluck",      scale: "wholetone",  density: 0.6,  rowFocus: [0, 1, 2, 3, 4],           rhythmStyle: "arpeggiated" },
  { name: "COPPER RAIN",      genre: "Post-Punk Synth", bpmRange: [100, 120], preset: "Lead Synth", scale: "minor",      density: 0.55, rowFocus: [1, 2, 3, 4],              rhythmStyle: "syncopated" },
  { name: "DESERT STORM",     genre: "Industrial Dub",  bpmRange: [90, 110],  preset: "808 Sub",    scale: "arabic",     density: 0.4,  rowFocus: [0, 1, 2, 3],              rhythmStyle: "sparse_bass" },
  { name: "SILICON DREAMS",   genre: "Chillwave",       bpmRange: [85, 100],  preset: "Juno Pad",   scale: "major",      density: 0.35, rowFocus: [3, 4, 5, 6, 7],           rhythmStyle: "melodic" },
  { name: "ENTROPY ENGINE",   genre: "Noise Techno",    bpmRange: [140, 160], preset: "303 Acid",   scale: "chromatic",  density: 0.75, rowFocus: [0, 1, 2, 3, 4, 5, 6, 7],  rhythmStyle: "random" },
  { name: "GOLDEN RATIO",     genre: "Math Rock Synth", bpmRange: [110, 130], preset: "Pluck",      scale: "mixolydian", density: 0.5,  rowFocus: [0, 1, 2, 3, 4, 5],        rhythmStyle: "syncopated" },
  { name: "PLASMA FIELD",     genre: "Modular Drone",   bpmRange: [60, 90],   preset: "Strings",    scale: "wholetone",  density: 0.2,  rowFocus: [5, 6, 7],                 rhythmStyle: "floating" },
  { name: "CIRCUIT BREAKER",  genre: "Breakcore",       bpmRange: [160, 200], preset: "Lead Synth", scale: "minor",      density: 0.8,  rowFocus: [0, 1, 2, 3, 4],           rhythmStyle: "breakbeat" },
  { name: "ECHO CHAMBER",     genre: "Dub",             bpmRange: [80, 100],  preset: "Pluck",      scale: "minor",      density: 0.3,  rowFocus: [1, 2, 3, 4],              rhythmStyle: "call_response" },
  { name: "ASTRAL PLANE",     genre: "Psychedelic",     bpmRange: [90, 120],  preset: "Choir",      scale: "lydian",     density: 0.45, rowFocus: [2, 3, 4, 5, 6, 7],        rhythmStyle: "arpeggiated" },
  { name: "IRON GALAXY",      genre: "Space Techno",    bpmRange: [130, 145], preset: "808 Sub",    scale: "dorian",     density: 0.55, rowFocus: [0, 1, 2, 3],              rhythmStyle: "four_on_floor" },
  { name: "PHANTOM SIGNAL",   genre: "Post-Industrial", bpmRange: [115, 130], preset: "303 Acid",   scale: "phrygian",   density: 0.6,  rowFocus: [0, 1, 2, 3, 4],           rhythmStyle: "syncopated" },
  { name: "ZERO GRAVITY",     genre: "Ambient House",   bpmRange: [120, 128], preset: "Juno Pad",   scale: "major",      density: 0.35, rowFocus: [3, 4, 5, 6, 7],           rhythmStyle: "floating" }
];

// RED PHONE: v2 arpeggiated, call_response and melodic now run once per pattern (v1 repeated them per row and stacked chords)
function genPattern(style, rows, density) {
  const g = Array.from({ length: SEQ_ROWS }, () => Array(SEQ_STEPS).fill(false));
  const r = Math.random;
  const pick = a => a[Math.floor(r() * a.length)];
  const sorted = rows.slice().sort((a, b) => a - b);

  if (style === 'arpeggiated') {
    const order = r() > 0.5 ? sorted : sorted.slice().reverse();
    const rate = pick([1, 1, 2]);
    for (let s = 0; s < SEQ_STEPS; s++) {
      if (s % rate === 0 && r() < Math.min(0.95, density + 0.25)) g[order[Math.floor(s / rate) % order.length]][s] = true;
    }
    return g;
  }

  if (style === 'call_response') {
    const half = Math.ceil(sorted.length / 2);
    const callRows = sorted.slice(0, half);
    const respRows = sorted.length > half ? sorted.slice(half) : sorted;
    for (let s = 0; s < 8; s++) if (r() < density + 0.1) g[pick(callRows)][s] = true;
    for (let s = 8; s < 16; s++) if (r() < density + 0.1) g[pick(respRows)][s] = true;
    return g;
  }

  if (style === 'melodic') {
    let idx = Math.floor(r() * sorted.length);
    for (let s = 0; s < SEQ_STEPS; s++) {
      if (r() < density + 0.15) {
        g[sorted[idx]][s] = true;
        idx = Math.min(sorted.length - 1, Math.max(0, idx + pick([-1, 0, 1, 1, -1, 2, -2])));
        if (r() > 0.6) s++; // leave room so the note rings
      }
    }
    return g;
  }

  const mid = sorted[Math.floor(sorted.length / 2)];
  sorted.forEach(row => {
    switch (style) {
      case 'four_on_floor':
        for (let s = 0; s < SEQ_STEPS; s++) {
          if (row === sorted[0] && s % 4 === 0) { g[row][s] = true; continue; }
          if (r() < density * 0.35) g[row][s] = true;
        }
        break;
      case 'sparse_bass':
        [0, pick([2, 3]), pick([6, 7]), pick([9, 10, 11])].forEach(s => { if (r() < 0.8) g[row][s] = true; });
        for (let s = 0; s < SEQ_STEPS; s++) if (r() < 0.06) g[row][s] = true;
        break;
      case 'syncopated':
        for (let s = 0; s < SEQ_STEPS; s++) {
          const prob = s % 4 === 0 ? density * 0.15 : density * 0.5;
          if (r() < prob) g[row][s] = true;
        }
        break;
      case 'floating': {
        const c1 = Math.floor(r() * 8), c2 = Math.floor(r() * 8) + 8;
        for (let s = 0; s < SEQ_STEPS; s++) {
          const near = Math.abs(s - c1) <= 1 || Math.abs(s - c2) <= 1;
          if (r() < (near ? density + 0.3 : density * 0.1)) g[row][s] = true;
        }
        break;
      }
      case 'breakbeat': {
        const isHi = row > mid;
        for (let s = 0; s < SEQ_STEPS; s++) {
          if (isHi) { if (r() < 0.55) g[row][s] = true; continue; }
          if ([0, 3, 6, 7, 10, 11, 14].includes(s) && r() < density + 0.1) g[row][s] = true;
          else if (r() < density * 0.15) g[row][s] = true;
        }
        break;
      }
      case 'trap_hi':
        if (row === sorted[0]) {
          g[row][0] = true;
          g[row][8] = true;
          if (r() < 0.5) g[row][pick([3, 4, 12, 13])] = true;
        } else {
          for (let s = 0; s < SEQ_STEPS; s++) if (r() < (s % 2 === 0 ? 0.7 : 0.4)) g[row][s] = true;
        }
        break;
      case 'random':
      default: {
        // RED PHONE: v2 density spread across rows so 8 row patterns stay listenable
        const prob = density * Math.min(1, 3 / sorted.length);
        for (let s = 0; s < SEQ_STEPS; s++) if (r() < prob) g[row][s] = true;
        break;
      }
    }
  });
  return g;
}

