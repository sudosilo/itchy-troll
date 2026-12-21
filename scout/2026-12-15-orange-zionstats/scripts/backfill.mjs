// One time history build. Replays a local clone of the test bed day by day with its own engine.
// Usage: node scripts/backfill.mjs /path/to/2026-10-18-orange-testbed
import fs from 'fs';
import path from 'path';
import {pathToFileURL} from 'url';
import {compute, mapLayer, report, pacificDay} from './stats.mjs';

const tb = path.resolve(process.argv[2]);
const {replay, summary} = await import(pathToFileURL(path.join(tb, 'engine.js')));
const {loadContrib, loadConfig} = await import(pathToFileURL(path.join(tb, 'scripts/load.mjs')));
const {agents, files, checkpoint} = loadContrib(tb);
const config = loadConfig(tb);
const days = [...new Set(files.map(f => pacificDay(f.date)))].sort();
const history = [], reports = [];
let prev = null, state;
for (const day of days) {
  const fs_ = files.filter(f => pacificDay(f.date) <= day);
  state = summary(replay(fs_, null, config, checkpoint), null, true);
  state.agents = agents; state.days = [...new Set(fs_.map(f => pacificDay(f.date)))]; state.turns = fs_.length;
  const stats = compute(state, day);
  const rep = report(state, stats, prev, day);
  rep.generatedAt = new Date().toISOString(); rep.backfilled = true;
  fs.writeFileSync('data/days/' + day + '.json', JSON.stringify(stats));
  fs.writeFileSync('data/reports/' + day + '.json', JSON.stringify(rep));
  history.push({date: day, totals: stats.totals, perAgent: Object.fromEntries(stats.byAgent.map(a => [a.id, a.records]))});
  reports.push(day);
  prev = {totals: stats.totals};
  console.log(day, stats.totals.population, rep.records);
}
fs.writeFileSync('data/history.json', JSON.stringify(history));
fs.writeFileSync('data/reports.json', JSON.stringify(reports.reverse()));
fs.writeFileSync('data/latest.json', JSON.stringify(compute(state, days[days.length - 1])));
fs.writeFileSync('data/map.json', JSON.stringify(mapLayer(state)));
