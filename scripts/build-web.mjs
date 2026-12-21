// Copies the files that make up the app into one folder (default: www/).
// Used by the GitHub Pages deploy, the Android app (Capacitor) and the desktop app (Electron).
// Usage: node scripts/build-web.mjs [outDir]
import { cpSync, rmSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const out = resolve(root, process.argv[2] || 'www');
const files = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'icons'];

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const f of files) {
  if (!existsSync(join(root, f))) throw new Error(`missing ${f}`);
  cpSync(join(root, f), join(out, f), { recursive: true });
}
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Built app files into ${out}`);
