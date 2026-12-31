// PURPLE PHONE EDIT
// All the money rules, with no drawing, so they can be tested on their own.
export const GRADES = ['Rough', 'Fair', 'Good', 'Mint'], MULT = [.45, .7, 1, 1.3];
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
export const newGame = () => ({ v: 1, cash: 400, day: 1, left: 0, uid: 1, slots: 10, sign: 0, stock: [], loans: [], got: {}, hot: '', cold: '', custom: [], fresh: {}, tally: { sold: 0, spent: 0, lent: 0, deals: 0 }, best: 0, open: false });
export const rent = s => 30 + Math.min(150, s.day * 6);
export const crowd = (s, models) => 6 + Math.floor(models / 5) + s.sign * 2;
export function price(s, m, cond) {
  let v = m.value * MULT[cond]; if (m.cat === s.hot) v *= 1.4; if (m.cat === s.cold) v *= .75;
  if (s.fresh[m.id] && s.day - s.fresh[m.id] < 4) v *= 1.25; return Math.max(2, Math.round(v));
}
export function startDay(s, models, cats) {
  const have = cats.filter(c => models.some(m => m.cat === c)); s.hot = pick(have); s.cold = pick(have.filter(c => c !== s.hot)) || '';
  s.left = crowd(s, models.length); s.tally = { sold: 0, spent: 0, lent: 0, deals: 0 }; s.open = true;
}
// Who walks in next. Models without a file are never in `models`, so nobody can bring one or ask for one.
export function nextVisit(s, models) {
  const find = id => models.find(m => m.id === id), due = s.loans.findIndex(l => l.due <= s.day);
  if (due >= 0) { const loan = s.loans.splice(due, 1)[0]; return { kind: Math.random() < loan.back ? 'redeem' : 'forfeit', loan, m: find(loan.id) }; }
  s.left--;
  const shelf = s.stock.filter(i => find(i.id)), room = s.stock.length < s.slots;
  if (shelf.length && (!room || Math.random() < .28 + .4 * s.stock.length / s.slots)) {
    const item = pick(shelf), m = find(item.id), v = price(s, m, item.cond), max = Math.round(v * rnd(.88, 1.3));
    return { kind: 'buyer', item, m, v, max, bid: Math.max(1, Math.round(max * rnd(.55, .8))), pat: 2 + (Math.random() * 3 | 0) };
  }
  const cond = pick([0, 1, 1, 2, 2, 2, 3]), budget = Math.max(12, s.cash);
  let pool = models.filter(m => price(s, m, cond) * .5 <= budget); if (!pool.length) pool = [...models].sort((a, b) => a.value - b.value).slice(0, 3);
  const news = pool.filter(m => s.fresh[m.id] && s.day - s.fresh[m.id] < 4), m = news.length && Math.random() < .35 ? pick(news) : pick(pool), v = price(s, m, cond);
  if (Math.random() < .27) return { kind: 'pawn', m, cond, v, loan: Math.max(2, Math.round(v * rnd(.3, .5))) };
  const min = Math.max(1, Math.round(v * rnd(.3, .62)));
  return { kind: 'seller', m, cond, v, min, ask: Math.max(min + 1, Math.round(v * rnd(.7, 1.05))), pat: 2 + (Math.random() * 3 | 0) };
}
// Your offer to a seller, or your price to a buyer. Returns deal, counter or walk.
export function haggle(c, n) {
  if (c.kind === 'seller') {
    if (n >= c.min) return 'deal'; c.pat -= n < c.min * .55 ? 2 : 1; if (c.pat <= 0) return 'walk';
    c.ask = Math.max(c.min, Math.round(c.ask - (c.ask - c.min) * rnd(.3, .6))); return 'counter';
  }
  if (n <= c.max) return 'deal'; c.pat -= n > c.max * 1.5 ? 2 : 1; if (c.pat <= 0) return 'walk';
  c.bid = Math.min(c.max, Math.round(c.bid + (c.max - c.bid) * rnd(.3, .6))); return 'counter';
}
export const addStock = (s, id, cond, paid) => { s.stock.push({ uid: s.uid++, id, cond, paid }); s.got[id] = 1; };
export function lend(s, c, high) {
  s.cash -= c.loan; s.tally.lent += c.loan; s.tally.deals++;
  s.loans.push({ id: c.m.id, cond: c.cond, amt: c.loan, owe: Math.round(c.loan * (high ? 1.4 : 1.2)) || 1, due: s.day + 2 + (Math.random() * 2 | 0), back: high ? .45 : .75 });
}
export const cleanCost = m => Math.max(2, Math.round(m.value * .12));
export const shelfCost = s => 250 + (s.slots - 10) * 80, signCost = s => 300 + s.sign * 350;
