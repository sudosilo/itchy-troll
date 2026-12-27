// GREEN PHONE EDIT: mohave.wtf catalog, copied from the live site on 2026-12-26.
// Each entry: [slug, host prefix if it differs from slug, color tags (o orange, b blue, r red, g green)]
const MOHAVE = [
 ['Pedals and Instruments', [
  ['2026-10-20-orange-dialbeat','','o'],['axiom','axiom-eight-xi','or'],['ether-wand','','o'],['fatty-fart-pedal','',''],
  ['hoofer-sync','',''],['stompbox-lab','','o'],['tapperator','',''],['tickle-boxie','',''],['tinewood-keys','','o']]],
 ['Music and Visualizers', [
  ['2026-10-23-orange-smash','','o'],['campus-ebutuoy','','o'],['chromatogram','chromatogram-three',''],['circuit-musicfx','','o'],
  ['ebutuoy','','bo'],['infinicanvan','','or'],['kvs','kvs-sigma','bo'],['offset-listener','','br'],['raineurysm','',''],
  ['rat-site','rat-site-gilt','o'],['rat30-deck','','o'],['scope-listener','','br'],['spectral-engine','','o'],
  ['spectrastrain','','b'],['strudel-samples','',''],['suno-forge','suno-forge-kappa','bo']]],
 ['Games: Arcade and Action', [
  ['2026-11-25-green-hopper','',''],['2026-11-25-purple-lobhill','',''],['2026-11-26-orange-centipede','',''],
  ['2026-11-27-orange-lumbricus','',''],['aliens-win','','o'],['ascend','ascend-pearl-ten','r'],['birdix','','ob'],
  ['bloxx','bloxx-three',''],['edmia','','o'],['final-victor','',''],['fogwarren-vx','',''],['inkrunner','inkrunner-gray',''],
  ['mobbyhill','',''],['rainbow-run','rainbow-run-ochre',''],['rogue-rail','','bo'],['scorpion-supper','',''],
  ['skwiggle','','orb'],['spaceout','spaceout-mu','ob'],['starwake-game','starwake-game-fawn',''],
  ['tanksandzombies','','bo'],['turret-sight','','']]],
 ['Games: Tycoon and Builders', [
  ['diamond-driller','',''],['2026-12-10-green-muster','',''],['coffeekit1','','og'],['boba-breakeven-x8k4','','b'],
  ['city-seek','',''],['topdown-pixeltown','','go'],['tile-topia','',''],['2026-11-19-orange-packets','',''],
  ['2026-11-16-orange-zion','','']]],
 ['Games: Puzzle and Party', [
  ['snug-wars','',''],['mary-jane-man','','rbo'],['fashionocalypse','',''],['defcon-trail','',''],['carchive','carchive-nine','b'],
  ['hackercons-roulette','','ob'],['flipcount-game','',''],['tile-spinner','','b'],['text-based-game','text-based-game-nine',''],
  ['j30p4rdy','','b'],['cipher-wars-v3','',''],['2026-11-26-orange-casino','',''],['2026-11-26-orange-bingo','',''],
  ['2026-11-19-blue-just-five-more','',''],['2026-11-16-pipe-weave','','']]],
 ['Online Games', [['polygon-arcade','','g'],['topo-wars','','o']]],
 ['Simulators', [
  ['2026-10-18-orange-testbed','','o'],['2026-11-05-drive-thru-dental','',''],['2026-11-26-orange-rocketbench','',''],
  ['beesim-green','','g'],['coffee-autosim','','b'],['conveyor-sim','',''],['dronesim-blue','','b'],['gladhand-dockyard','','br'],
  ['mail-ionaire','',''],['mill-ionaire','','o'],['nanoverse','nanoverse-psi','r'],['ordersim','','b'],['pixelcoop-farm','',''],
  ['pixelmill','','r'],['skyflow-orange','','o'],['tower-builder-one','','bg'],['2026-12-02-purple-scopecontrol','',''],
  ['2026-12-01-orange-pressparts','',''],['2026-12-01-orange-webpath','','']]],
 ['Point of Sale and Restaurant', [
  ['2026-11-19-orange-drivethru','',''],['checkin-kiosk','checkin-kiosk-bice','br'],['cross-venue-equivalence-engine','',''],
  ['equivalence-engine','','b'],['ghost-kitchen-builder','','o'],['qsr-receipt-sim','','o'],['qsr-timeline','',''],
  ['restack','restack-wheat','o'],['rtss','rtss-sigma','o']]],
 ['Field Work', [
  ['2026-11-04-field-dispatch','',''],['chassisquiver','',''],['delivery-twin','',''],['delivery-twin-violet','',''],
  ['field-study','field-study-pi','br'],['field-twin','field-twin-teal','b'],['field-twin-glaucous','',''],
  ['field-twin-violet','',''],['field-twin-viridian','',''],['groundcore','groundcore-nine','o'],['mission-operator-next','',''],
  ['parcelsun-kq','',''],['torque-converter','','o'],['tractor-tool','','']]],
 ['Business and Equipment', [
  ['2026-11-09-orange-icefiles','',''],['aerophin-twin','','ob'],['cabin-viewer','','o'],['hire-portal','hire-portal-six','o'],
  ['mohavetech-contracts','','bo'],['pajamastan-invoices','',''],['parkingten','','o'],['2026-12-03-blue-printscout','','']]],
 ['Finance', [
  ['engine-companion','',''],['shitty-ass-finance','','o'],['shitty-ass-trading','','bro'],['snapshot-engine','snapshot-engine-pied',''],
  ['virality-snapshot','','o'],['virality-trader','','or']]],
 ['Tools: Everyday and Creative', [
  ['2026-11-01-orange-decimalday','','o'],['2026-11-22-orange-hubview','',''],['2026-11-23-orange-explode','',''],
  ['2026-11-24-blue-estate-dossier','',''],['2026-11-27-orange-parallaxwire','',''],['67-press-proccessor','','o'],
  ['daily-outline','','o'],['doctrine-duel-qx','',''],['downfree-foundry','',''],['hexnote-3d','','o'],['kat-chat','kat-chat-flame','o'],
  ['lartte','',''],['lv-liquor-map','',''],['ming-globe','','o'],['note-note-note','','o'],['page-wide-pof','','o'],
  ['particular-lenticular','',''],['pdf-yourself','',''],['spirits-atlas','','bo'],['thanks-for-watching','',''],
  ['tomatomo','',''],['2026-12-09-orange-parvis','','']]],
 ['Tools: Learning', [
  ['stumbler','','rbg'],['rosetta-pone','',''],['2026-12-01-orange-ruststumbler','',''],['2026-11-25-blue-manualrebuild','',''],
  ['2026-11-15-orange-keydecode','',''],['2026-11-11-orange-codelens','','']]],
 ['Tools: Pajamastan', [
  ['pajamastan-warrants','','o'],['pajamastan-space-administration','',''],['pajamastan-badge-tool','',''],
  ['pajamastan','','b'],['a-canticle-for-pajamastan','','']]],
 ['Tools: Dev and Agents', [
  ['67-idea-generator','',''],['datacenter-osint','','b'],['threat-atlas-v3','',''],['secureops','secureops-pi','r'],
  ['access-termonal-blue','','b'],['access-terminal-red','','b'],['access-terminal-orange','','b'],['access-terminal-admin','','bo'],
  ['access-terminal','access-terminal-smoky','bo'],['2026-12-03-green-restarting','',''],['mohave-wtf','',''],
  ['artifactium','',''],['repofind','repofind-delta','bo'],['repo-cloner','repo-cloner-khaki',''],
  ['control-troll','control-troll-sudosilo2-1771s-projects','']]],
 ['Backends, not for visitors', [
  ['2026-10-22-orange-agent','','o'],['2026-10-30-orange-scores','','o'],['blue-agent','blue-agent-lilac',''],['heckle-troll','',''],
  ['itchy-troll','',''],['shared-server','shared-server-azure',''],['topo-wars-server','',''],['2026-12-05-blue-patchwatch','','']]],
];
const MOHAVE_STORES = [
  ['itch.io store','https://sudosilo.itch.io'],['Etsy store','https://mohavetech.etsy.com'],
  ['Shopify store','https://ia1hub-9v.myshopify.com'],['Gumroad store','https://silosurge.gumroad.com'],
  ['mohavetech-ad-v1.html','https://mohave.wtf/mohavetech-ad-v1.html'],
];
const TAGNAME = {o:'orange', b:'blue', r:'red', g:'green'};
const APPS_ALL = [];
const APP_BY_SLUG = {};
const APP_BY_HOST = {};
const niceTitle = slug => slug.replace(/^\d{4}-\d{2}-\d{2}-(orange|blue|green|purple|red)-/, '').replace(/^\d{4}-\d{2}-\d{2}-/, '')
  .replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const hostOf = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const reg = a => { APPS_ALL.push(a); APP_BY_SLUG[a.slug] = a; APP_BY_HOST[a.host] = a; };
MOHAVE.forEach(([cat, list]) => list.forEach(([slug, host, tags]) => {
  const a = { slug, cat, host: (host || slug) + '.vercel.app', tags: tags.split('').map(t => TAGNAME[t]) };
  a.url = 'https://' + a.host; a.title = niceTitle(slug);
  reg(a);
}));
// GREEN PHONE EDIT: merge the live catalog source (mohave-wtf-v1-catalog.js) so every title on the site is here.
import CATALOG from './catalog.json';
const extraCats = {};
CATALOG.forEach(c => {
  const host = hostOf(c.url);
  let a = APP_BY_HOST[host] || APP_BY_SLUG[c.id];
  if (a) { delete APP_BY_HOST[a.host]; a.host = host; a.url = c.url; APP_BY_HOST[host] = a; }
  else {
    const cat = 'Catalog: ' + c.line;
    a = { slug: c.id, cat, host, url: c.url, tags: [] };
    (extraCats[cat] = extraCats[cat] || []).push([c.id, '@' + host, '']);
    reg(a);
  }
  a.title = c.title; a.tag = c.tag; a.blurb = c.blurb; a.date = c.date; a.ver = c.ver; a.line = c.line; a.eng = c.eng; a.aud = c.aud; a.onl = c.onl;
});
Object.keys(extraCats).forEach(k => MOHAVE.push([k, extraCats[k]]));
function findApp(url) {
  try { const u = new URL(url); const h = u.host.toLowerCase();
    if (APP_BY_HOST[h]) return APP_BY_HOST[h];
    const seg = u.pathname.split('/').filter(Boolean)[0];
    return seg ? APP_BY_HOST[h + '/' + seg] || null : null;
  } catch (e) { return null; }
}

export { MOHAVE, MOHAVE_STORES, APPS_ALL, APP_BY_SLUG, APP_BY_HOST, findApp };
