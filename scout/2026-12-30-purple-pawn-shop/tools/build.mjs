// PURPLE PHONE EDIT
// Builds every recipe in js/models.js into stl/. Fails if a model is not one solid, sealed piece.
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadSolid, build, toSTL } from '../js/solid.js';
import { MODELS } from '../js/models.js';
await loadSolid(); mkdirSync(new URL('../stl/', import.meta.url), { recursive: true });
let bad = 0;
for (const m of MODELS) {
  const b = build(m.parts), ok = b.pieces === 1 && b.sealed && b.volume > 0; if (!ok) bad++;
  writeFileSync(new URL(`../stl/${m.id}.stl`, import.meta.url), Buffer.from(toSTL(b)));
  console.log(ok ? 'ok ' : 'BAD', m.id.padEnd(18), b.size.map(v => v.toFixed(0)).join('x').padEnd(12), 'mm', String(b.tris).padStart(6), 'tris', b.pieces, 'piece(s)');
}
console.log(MODELS.length, 'models,', bad, 'bad'); process.exit(bad ? 1 : 0);
