// Builds the itch.io copy of Ore Hauler from the game's own source.
// Run it again after every game update: node gates/ore-hauler.js path/to/source/index.html
// Free demo: the first six challenges, Rush Easy, and career up to five upgrades. The purchase opens the rest.
// It stops with a message if an update changed a spot it hooks into, so a broken gate never ships.
const fs = require('fs');
const src = process.argv[2];
if (!src) { console.error('Give the path to the game index.html'); process.exit(1); }
let s = fs.readFileSync(src, 'utf8');
const swap = (what, a, b) => {
  const n = s.split(a).length - 1;
  if (n !== 1) { console.error(`Gate stopped at ${what}: found ${n} matches, need 1`); process.exit(1); }
  s = s.split(a).join(b);
};
swap('visit counter', '<script src="https://2026-10-30-orange-scores.vercel.app/visit.js" defer></script>',
  '<script src="https://itchy-troll.vercel.app/unlock-kit.js" data-itch-page="sudosilo/ore-hauler"></script>');
swap('strict line', '"use strict";\nconst CHALLENGES=[', `"use strict";
// itch.io demo gate. If the unlock kit failed to load there is no gate.
const FREE_LEVELS=6,FREE_RUNS=["ore-hauler-rush-easy"],FREE_UPGRADES=5;
let gateBought=false,gateBusy=false;
function fullVersion(){if(gateBought||!window.ItchyUnlock)return true;try{return !!window.ItchyUnlock.isUnlocked();}catch(e){return false;}}
function gated(i){const lv=CHALLENGES[i];return !fullVersion()&&(lv.run?!FREE_RUNS.includes(lv.board):i>=FREE_LEVELS);}
function gateThen(fn){if(fullVersion()){fn();return;}if(gateBusy)return;gateBusy=true;const U=window.ItchyUnlock;
 Promise.resolve().then(()=>(U.offer||U.require).call(U)).then(ok=>{gateBusy=false;if(ok){gateBought=true;buildMenu();fn();}},()=>{gateBusy=false;});}
function careerFull(){const c=save.career;return !fullVersion()&&c.up.reduce((a,b)=>a+b,0)+c.pup.reduce((a,b)=>a+b,0)+(c.out.skids?1:0)+(c.out.rcs?1:0)>=FREE_UPGRADES;}
const CHALLENGES=[`);
swap('challenge loader', 'function loadChallenge(i){\n', 'function loadChallenge(i){\n if(gated(i)){gateThen(()=>loadChallenge(i));return;}\n');
swap('run buttons', 'b.onclick=()=>{initAudio();loadChallenge(i);};rg.appendChild(b);',
  'if(gated(i))b.querySelector("small").textContent="Full version";b.onclick=()=>{initAudio();loadChallenge(i);};rg.appendChild(b);');
swap('level buttons', 'b.onclick=()=>{if(!open)return;initAudio();loadChallenge(i);};g.appendChild(b);',
  'if(gated(i))b.querySelector("small").textContent="Full version";b.onclick=()=>{if(gated(i)){gateThen(()=>{});return;}if(!open)return;initAudio();loadChallenge(i);};g.appendChild(b);');
swap('ship upgrade', 'if(b)b.onclick=()=>{const cost=upCost(k,n);', 'if(b)b.onclick=()=>{if(careerFull()){gateThen(openHangar);return;}const cost=upCost(k,n);');
swap('pilot training', 'if(pb)pb.onclick=()=>{const cost=pupCost(pn);', 'if(pb)pb.onclick=()=>{if(careerFull()){gateThen(openHangar);return;}const cost=pupCost(pn);');
swap('outfitting', 'if(c.out[o.k]||c.bank<o.cost)return;', 'if(c.out[o.k]||c.bank<o.cost)return;if(careerFull()){gateThen(openHangar);return;}');
swap('career line', '"/60"+(total>=60?". Everything maxed.":"")+"</p>";', '"/60"+(total>=60?". Everything maxed.":"")+(fullVersion()?"":". The free demo includes "+FREE_UPGRADES+" upgrades.")+"</p>";');
swap('menu text', '<p>Grab the shiny gems for short power boosts.</p>', '<p>Grab the shiny gems for short power boosts.</p>\n<p id="demoP"></p>');
swap('menu builder', 'function buildMenu(){\n', 'function buildMenu(){\n $("demoP").textContent=fullVersion()?"":"Free demo: six challenges, Rush Easy, and career with five upgrades. Anything marked Full version opens with the purchase.";\n');
fs.mkdirSync('builds/ore-hauler', { recursive: true });
fs.writeFileSync('builds/ore-hauler/index.html', s);
console.log('Built builds/ore-hauler/index.html');
