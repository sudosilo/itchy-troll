// Bundles the game into one self contained index.html at the repo root.
// Run from this folder: npm install, then npm run build
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const out = await build({
  entryPoints: [join(root, 'src/main.jsx')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2019'],
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  nodePaths: [join(here, 'node_modules')],
  write: false,
  legalComments: 'none'
});

const js = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync(join(root, 'src/style.css'), 'utf8');

// Only the game's own style and script are replaced. Everything else in the page,
// such as the footer and the visit counter, is left exactly as it is.
// node build.mjs [page], where page defaults to index.html at the repo root.
const page = process.argv[2] || join(root, 'index.html');
const old = readFileSync(page, 'utf8');
const swap = (text, open, close, body) => {
  const a = text.indexOf(open), b = text.indexOf(close, a);
  if (a === -1 || b === -1) throw new Error('Could not find ' + open + ' in ' + page);
  return text.slice(0, a + open.length) + body + text.slice(b);
};
const html = swap(swap(old, '<style>', '</style>', css), '<script>', '</script>', js);
writeFileSync(page, html);
console.log(page + ' written, ' + Math.round(html.length / 1024) + ' KB');
