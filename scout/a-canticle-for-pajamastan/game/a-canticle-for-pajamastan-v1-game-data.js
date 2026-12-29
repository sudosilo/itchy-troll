// BLUE PHONE EDIT 2026-12-28
// A Canticle for Pajamastan, the dungeon game, story and content data, version one.
(function (root) {
  var D = {};
  D.areas = [
    { id: 'well', name: 'The Dry Well', blurb: 'Hounds nest where the water used to be.', sky: '#f6e3bd', floor: '#ecd3a0', floor2: '#e2c48b', wall: '#c98d55', wallTop: '#f2dcae', accent: '#1f6feb', prop: '#b06a3b',
      spawn: { pack: 60, flyer: 25, splitter: 15 }, boss: 'The Well Digger', bossStyle: 'digger',
      bossIntro: ['Something under the stone has been digging for a very long time.', 'It has reached you.'] },
    { id: 'scrap', name: 'The Scrapyard Vaults', blurb: 'Machines still guard a store that closed ages ago.', sky: '#d9ebe6', floor: '#cfdcd6', floor2: '#bccfc8', wall: '#5f9a93', wallTop: '#dceee9', accent: '#e4572e', prop: '#c96f3b',
      spawn: { gunner: 40, splitter: 25, pack: 20, flyer: 15 }, boss: 'The Baler', bossStyle: 'baler',
      bossIntro: ['A press the size of a chapel wakes up.', 'It has you listed as scrap.'] },
    { id: 'archive', name: 'The Drowned Archive', blurb: 'Shelves underwater, and something still reading.', sky: '#d5e6f7', floor: '#c6daee', floor2: '#b2cbe4', wall: '#5b86b8', wallTop: '#e3eefa', accent: '#7b3fa0', prop: '#4e6f97',
      spawn: { phantom: 35, nest: 20, flyer: 20, gunner: 15, splitter: 10 }, boss: 'The Moth Librarian', bossStyle: 'moth',
      bossIntro: ['She has eaten every book but one.', 'You are carrying pages from it.'] },
    { id: 'abbey', name: 'The Lantern Abbey', blurb: 'The first abbey. The lamps never went out.', sky: '#fbf1de', floor: '#f5ecdb', floor2: '#e8d9ba', wall: '#d9a441', wallTop: '#fffaf0', accent: '#1f6feb', prop: '#a87722',
      spawn: { phantom: 25, pack: 25, gunner: 20, nest: 10, flyer: 10, splitter: 10 }, boss: 'The Last Abbot', bossStyle: 'abbot',
      bossIntro: ['He copied the whole Canticle by hand, then hid it so nobody could misuse it.', 'He is not going to give it back.'] }
  ];
  D.floorsPerArea = 3;
  D.pages = [
    { title: 'On Water', text: 'Dig where the ants go in the evening. Boil what you find. Share the first cup.' },
    { title: 'On Hounds', text: 'The leader howls and the rest obey. Take the leader last, or carry the curse of the ones who grieve.' },
    { title: 'On Wells', text: 'A well is a promise made downward. We broke ours, and the thing below kept digging toward it.' },
    { title: 'On Levers', text: 'Give me a long pipe and a short argument.' },
    { title: 'On Rust', text: 'Rust is only iron remembering it was dirt. Oil is how we ask it to forget.' },
    { title: 'On Machines', text: 'They were told to guard the store until relieved. Nobody told us we were the relief.' },
    { title: 'On Paper', text: 'Copy it twice. Keep the copies in different towns. Trust neither.' },
    { title: 'On Moths', text: 'They do not hate the lamp or the book. They are simply very hungry and very certain.' },
    { title: 'On Forgetting', text: 'A fact is lost when the last person who needs it stops asking.' },
    { title: 'On Lamps', text: 'One lamp lights another and loses nothing. This is the whole of our theology.' },
    { title: 'On Pajamas', text: 'Citizens may govern, trade and defend the realm in whatever they slept in. Dignity is not a trouser.' },
    { title: 'The Canticle', text: 'Water, lever, paper, lamp. Rest when the sun is cruel. Wake each other gently. Begin again.' }
  ];
  D.quests = [
    { id: 'q_well', title: 'The Thing in the Well', category: 'story', minLevel: 1, needsFlags: [], tiers: [0, 3], description: 'Defeat the Well Digger at the bottom of the Dry Well.', objective: { type: 'boss', area: 0, count: 1 }, reward: { coin: 400, items: ['Big Cactus Salve', 'Big Cactus Salve'], exp: 0 }, setsFlags: ['wellCleared'], repeatable: false },
    { id: 'q_moth', title: 'Moths at the Lantern', category: 'hunting', minLevel: 1, needsFlags: [], tiers: [0, 3], description: 'Swat ten glass moths before they put the camp lamps out.', objective: { type: 'kill', kind: 'flyer', count: 10 }, reward: { coin: 250, items: ['Canteen Tonic', 'Canteen Tonic'], exp: 0 }, setsFlags: [], repeatable: true },
    { id: 'q_trap', title: 'Tidy Floors', category: 'hunting', minLevel: 4, needsFlags: [], tiers: [0, 3], description: 'Smash five floor traps before somebody loses a sandal.', objective: { type: 'trap', count: 5 }, reward: { coin: 350, items: ['Refining Grit'], exp: 0 }, setsFlags: [], repeatable: true },
    { id: 'q_copper', title: 'Copper Run', category: 'retrieval', minLevel: 6, needsFlags: ['wellCleared'], tiers: [0, 3], description: 'Bring back three copper spools from the Scrapyard Vaults.', objective: { type: 'collect', item: 'Copper Spool', area: 1, count: 3 }, reward: { coin: 700, items: ['Refining Grit', 'Refining Grit'], exp: 0 }, setsFlags: ['copperDone'], repeatable: true },
    { id: 'q_baler', title: 'Listed as Scrap', category: 'story', minLevel: 6, needsFlags: ['wellCleared'], tiers: [0, 3], description: 'Shut down the Baler under the Scrapyard Vaults.', objective: { type: 'boss', area: 1, count: 1 }, reward: { coin: 900, items: ['Moonlight Revive'], exp: 0 }, setsFlags: ['balerDown'], repeatable: false },
    { id: 'q_monk', title: 'The Monk\'s Walk', category: 'escort', minLevel: 12, needsFlags: ['balerDown'], tiers: [0, 3], description: 'Walk the Quiet Monk to the end of any Drowned Archive floor, alive.', objective: { type: 'escort', area: 2, count: 1 }, reward: { coin: 1200, items: ['Moonlight Revive'], exp: 0 }, setsFlags: ['monkHome'], repeatable: false },
    { id: 'q_moth2', title: 'The Last Reader', category: 'story', minLevel: 12, needsFlags: ['balerDown'], tiers: [0, 3], description: 'Defeat the Moth Librarian in the Drowned Archive.', objective: { type: 'boss', area: 2, count: 1 }, reward: { coin: 1500, items: ['Moonlight Revive', 'Refining Grit'], exp: 0 }, setsFlags: ['readerDown'], repeatable: false },
    { id: 'q_sprint', title: 'Salt Flat Sprint', category: 'challenge', minLevel: 10, needsFlags: [], tiers: [0, 3], description: 'Clear any one floor in under three minutes.', objective: { type: 'sprint', seconds: 180, count: 1 }, reward: { coin: 800, items: ['Refining Grit'], exp: 0 }, setsFlags: [], repeatable: true },
    { id: 'q_abbot', title: 'The Canticle', category: 'story', minLevel: 20, needsFlags: ['readerDown'], tiers: [0, 3], description: 'Take the Canticle back from the Last Abbot.', objective: { type: 'boss', area: 3, count: 1 }, reward: { coin: 4000, items: ['Moonlight Revive', 'Moonlight Revive'], exp: 0 }, setsFlags: ['canticleDone'], repeatable: false }
  ];
  D.weaponNames = {
    blade: ['Rebar Blade', 'Fence Post Saber', 'Leaf Spring Cutlass', 'Sawyer\'s Edge', 'Glassback Sword', 'Windmill Blade', 'Sunday Sword'],
    pike: ['Tent Pole Pike', 'Survey Stake', 'Antenna Lance', 'Harrow Tine', 'Derrick Pike', 'Pylon Spear', 'Steeple'],
    twinKnives: ['Butter Knives', 'Tin Snips', 'Box Cutters', 'Hoof Trimmers', 'Glass Shears', 'Rotor Pair', 'Vespers'],
    rifle: ['Varmint Rifle', 'Pipe Rifle', 'Surveyor\'s Rifle', 'Relay Rifle', 'Heliograph', 'Long Antenna', 'Far Amen'],
    scattergun: ['Coffee Can', 'Exhaust Gun', 'Gravel Thrower', 'Muffler', 'Hopper Gun', 'Silo', 'Loud Psalm'],
    staff: ['Mop Handle', 'Dowsing Rod', 'Copper Crook', 'Lamp Staff', 'Storm Rod', 'Abbey Crook', 'First Light']
  };
  D.armorNames = ['Flannel Pajamas', 'Quilted Robe', 'Canvas Pajamas', 'Tire Tread Vest', 'Plate Pajamas', 'Abbey Mail', 'Dream Plate'];
  D.shieldNames = ['Pot Lid', 'Stop Sign', 'Hubcap', 'Car Door', 'Dish Antenna', 'Vault Lid', 'Rose Window'];
  D.rares = {
    'Howling Fang': { category: 'weapon', family: 'blade', plus: 1, special: 'Draining' },
    'Scrap Saint Plate': { category: 'armor', plus: 1, sockets: 4 },
    'Lantern of Kept Words': { category: 'charm', stars: 4 },
    'Abbot\'s Last Ward': { category: 'shield', plus: 2 },
    'Saint\'s Blueprint': { category: 'weapon', family: null, plus: 1, special: 'Splitting' }
  };
  D.monsters = {
    pack:     { name: 'Dune Hound',    hits: 2.8, share: 0.055, xp: 1.0, family: 'beast',   loot: 'duneHound',  weak: 'ember', drop: 1 },
    flyer:    { name: 'Glass Moth',    hits: 2.0, share: 0.06,  xp: 1.0, family: 'wild',    loot: 'glassMoth',  weak: 'spark', drop: 1 },
    gunner:   { name: 'Rust Sentry',   hits: 3.0, share: 0.045, xp: 1.2, family: 'machine', loot: 'rustCrawler', weak: 'spark', drop: 1.3 },
    phantom:  { name: 'Shade Monk',    hits: 3.6, share: 0.085, xp: 1.6, family: 'shade',   loot: 'shadeMonk',  weak: 'ember', drop: 1.5 },
    splitter: { name: 'Slag',          hits: 3.4, share: 0.05,  xp: 0.6, family: 'wild',    loot: 'glassMoth',  weak: 'frost', drop: 0.7 },
    nest:     { name: 'Beetle Nest',   hits: 5.0, share: 0,     xp: 2.0, family: 'beast',   loot: 'rustCrawler', weak: 'ember', drop: 2 },
    swarm:    { name: 'Beetle',        hits: 0.6, share: 0.022, xp: 0.1, family: 'beast',   loot: null,         weak: 'ember', drop: 0 },
    boss:     { name: 'Boss',          hits: 42,  share: 0.13,  xp: 9.0, family: 'shade',   loot: 'shadeMonk',  weak: 'spark', drop: 9 }
  };
  D.classes = {
    dustwalker: { name: 'Dustwalker', line: 'Blade and a little magic. Good at everything, best at stubborn.', weapon: 'blade', spells: ['Mend', 'Ember Bolt'] },
    ironback:   { name: 'Ironback',   line: 'Tough and loud. No spells, but plants charges and heals on its own.', weapon: 'pike', spells: [] },
    sightline:  { name: 'Sightline',  line: 'Never misses twice. Shoots first, mends later.', weapon: 'rifle', spells: ['Mend', 'Frost Bolt'] },
    starcaller: { name: 'Starcaller', line: 'Fragile, brilliant, and usually on fire.', weapon: 'staff', spells: ['Ember Bolt', 'Mend'] }
  };
  D.spellNotes = {
    'Ember Bolt': 'Fire, one target', 'Ember Ring': 'Fire, all around you', 'Ember Rain': 'Fire, lands on target',
    'Frost Bolt': 'Ice, may freeze', 'Frost Ring': 'Ice ring, may freeze', 'Frost Rain': 'Ice, lands on target',
    'Spark Bolt': 'Lightning, goes through', 'Spark Ring': 'Lightning ring', 'Spark Rain': 'Lightning, lands on target',
    'Hush': 'May end a foe outright', 'Numb': 'Paralyzes an area', 'Daze': 'Confuses an area', 'Mend': 'Heals you', 'Purge': 'Cures what ails you',
    'Rekindle': 'Raises a fallen friend', 'Steel Hymn': 'Hit harder', 'Stone Hymn': 'Take less', 'Wilt': 'Foes hit softer', 'Brittle': 'Foes take more',
    'Blast Charge': 'Plant it, stand back', 'Frost Charge': 'Plant it, freezes the crowd'
  };
  D.tierNames = ['Dusk', 'Night', 'Midnight', 'Eclipse'];
  root.CanticleData = D;
  if (typeof module === 'object' && module.exports) module.exports = D;
})(typeof globalThis !== 'undefined' ? globalThis : this);
