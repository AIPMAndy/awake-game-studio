// 构建：把 CSS / brand.config.js / js/game.js 内联进单个 dist/index.html，并复制静态资源。
// 用法：node build.mjs
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');

const [htmlIn, css, brand, game] = await Promise.all([
  readFile(path.join(root, 'index.html'), 'utf8'),
  readFile(path.join(root, 'styles.css'), 'utf8'),
  readFile(path.join(root, 'brand.config.js'), 'utf8'),
  readFile(path.join(root, 'js/game.js'), 'utf8')
]);

const safe = (s) => s.replace(/<\/script/gi, '<\\/script');
if (!htmlIn.includes('href="styles.css"')) throw new Error('index.html 缺少 styles.css 引用');

const html = htmlIn
  .replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}\n</style>`)
  .replace('<script src="brand.config.js"></script>', () => `<script>\n${safe(brand)}\n</script>`)
  .replace('<script src="js/game.js"></script>', () => `<script>\n${safe(game)}\n</script>`);

if (/\{\{[A-Z_]+\}\}/.test(html)) throw new Error('仍有未替换的 {{占位符}}，请先用 scripts/new-game.mjs 初始化或手改 index.html');

await mkdir(dist, { recursive: true });
await writeFile(path.join(dist, 'index.html'), html, 'utf8');

let copied = 0;
const assetsDir = path.join(root, 'assets');
if (existsSync(assetsDir)) {
  for (const f of await readdir(assetsDir)) {
    await copyFile(path.join(assetsDir, f), path.join(dist, f));
    copied++;
  }
}
console.log(`Built dist/index.html (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB), copied ${copied} assets`);