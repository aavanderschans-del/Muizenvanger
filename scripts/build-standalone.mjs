import { readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = resolve(root, 'dist');
const cache = new Map();
const mimeTypes = {
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

async function inlineAssets(source) {
  const paths = [...new Set(source.match(/\/assets\/[a-zA-Z0-9._/-]+|\/favicon\.svg/g) || [])];
  for (const path of paths) {
    if (!cache.has(path)) {
      const bytes = await readFile(resolve(dist, `.${path}`));
      const mime = mimeTypes[extname(path)];
      if (!mime) throw new Error(`Onbekend zelfstandig assettype: ${path}`);
      cache.set(path, `data:${mime};base64,${bytes.toString('base64')}`);
    }
    source = source.replaceAll(path, cache.get(path));
  }
  return source;
}

let html = await readFile(resolve(dist, 'index.html'), 'utf8');
const script = html.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/);
const stylesheet = html.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
if (!script || !stylesheet) throw new Error('De Vite-build mist zijn script of stylesheet.');
const javascript = await inlineAssets(await readFile(resolve(dist, `.${script[1]}`), 'utf8'));
const css = await inlineAssets(await readFile(resolve(dist, `.${stylesheet[1]}`), 'utf8'));
html = html
  .replace(
    script[0],
    () => `<script type="module">${javascript.replaceAll('</script', '<\\/script')}</script>`,
  )
  .replace(stylesheet[0], () => `<style>${css}</style>`);
html = await inlineAssets(html);

const licenses = {};
for (const path of [
  'node_modules/phaser/LICENSE.md',
  'public/assets/fonts/DM-Sans-OFL.txt',
  'public/assets/fonts/Fraunces-OFL.txt',
])
  licenses[path] = await readFile(resolve(root, path), 'utf8');
html = html.replace(
  /<\/body>\s*<\/html>\s*$/i,
  () =>
    `<script type="application/json" id="third-party-licenses">${JSON.stringify(licenses).replaceAll('<', '\\u003c')}</script></body></html>`,
);

const output = resolve(dist, 'Sander-Kat.html');
await writeFile(output, html);
console.log(
  `Zelfstandige game gemaakt: ${output} (${(Buffer.byteLength(html) / 1024 / 1024).toFixed(1)} MiB, ${cache.size} ingebedde assets).`,
);
