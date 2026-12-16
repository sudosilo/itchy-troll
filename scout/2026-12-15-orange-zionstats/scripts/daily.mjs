// Daily run. Reads the live orange test bed API, writes the day's statistics, map layer and report into data/.
// Run by .github/workflows/daily.yml every afternoon. Plain code, no agent, no language model.
import fs from 'fs';
import {compute, mapLayer, report} from './stats.mjs';

const API = process.env.TESTBED_API || 'https://2026-10-18-orange-testbed.vercel.app';
const day = process.env.DAY || new Date().toISOString().slice(0, 10);

const r = await fetch(API + '/api/state?all=1');
if (!r.ok) { console.error('state request failed ' + r.status); process.exit(1); }
const state = await r.json();
writeDay(state, day);

export function writeDay(state, day) {
  const read = (p, d) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return d; } };
  const history = read('data/history.json', []).filter(h => h.date !== day);
  const prev = history.filter(h => h.date < day).slice(-1)[0] || null;
  const stats = compute(state, day);
  const rep = report(state, stats, prev, day);
  rep.generatedAt = new Date().toISOString();
  rep.commit = state.commit || null;
  history.push({date: day, totals: stats.totals, perAgent: Object.fromEntries(stats.byAgent.map(a => [a.id, a.records]))});
  history.sort((a, b) => a.date < b.date ? -1 : 1);
  fs.writeFileSync('data/days/' + day + '.json', JSON.stringify(stats));
  fs.writeFileSync('data/reports/' + day + '.json', JSON.stringify(rep));
  fs.writeFileSync('data/history.json', JSON.stringify(history));
  fs.writeFileSync('data/latest.json', JSON.stringify(stats));
  fs.writeFileSync('data/map.json', JSON.stringify(mapLayer(state)));
  const reports = read('data/reports.json', []).filter(x => x !== day);
  reports.push(day); reports.sort().reverse();
  fs.writeFileSync('data/reports.json', JSON.stringify(reports));
  console.log(day + ': ' + rep.turns + ' turns, ' + rep.records + ' records');
}
