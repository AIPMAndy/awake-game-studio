// 从模板开一款新游戏：复制 starter/ 与文档模板，并替换游戏名 / 英文名 / slug。
// 用法：node scripts/new-game.mjs ../my-game --name "我的游戏" --name-en "My Game" --slug my-game
import { cp, mkdir, readFile, writeFile, readdir, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
if (!target) {
  console.log('用法: node scripts/new-game.mjs <目标目录> --name "星灯守夜" --name-en "Star Lantern" --slug star-lantern [--channel web] [--wechat AIPMAndy] [--personal URL] [--company URL]');
  process.exit(1);
}
const name = opt('name', '星灯守夜'), nameEn = opt('name-en', 'Star Lantern'), slug = opt('slug', 'star-lantern');
const dest = path.resolve(process.cwd(), target);
if (existsSync(path.join(dest, 'index.html')) || existsSync(path.join(dest, 'package.json'))) {
  console.error('目标目录已有项目文件，为防覆盖已停止：' + dest); process.exit(1);
}

await mkdir(dest, { recursive: true });
await cp(path.join(repo, 'starter'), dest, { recursive: true, filter: (src) => !src.includes(path.sep + 'dist') && !src.includes(path.sep + 'node_modules') });
for (const f of await readdir(path.join(repo, 'templates'))) await cp(path.join(repo, 'templates', f), path.join(dest, f));

const textFiles = ['index.html', 'brand.config.js', 'styles.css', 'js/game.js', 'build.mjs', 'tests/smoke.mjs', 'assets/site.webmanifest'];
for (const rel of textFiles) {
  const p = path.join(dest, rel);
  if (!existsSync(p)) continue;
  let s = await readFile(p, 'utf8');
  s = s.split('星灯守夜').join(name).split('Star Lantern').join(nameEn).split('star-lantern').join(slug);
  await writeFile(p, s, 'utf8');
}
const cfgPath = path.join(dest, 'brand.config.js');
let cfg = await readFile(cfgPath, 'utf8');
cfg = cfg.replace("channel: 'web',", "channel: '" + opt('channel', 'web') + "',")
  .replace("wechat: 'AIPMAndy'", "wechat: '" + opt('wechat', 'AIPMAndy') + "'")
  .replace("personal: 'https://metaver.vip/'", "personal: '" + opt('personal', 'https://metaver.vip/') + "'")
  .replace("company: 'https://www.a6no1.cn/'", "company: '" + opt('company', 'https://www.a6no1.cn/') + "'");
await writeFile(cfgPath, cfg, 'utf8');

console.log(`已创建 ${name} (${nameEn}) → ${dest}`);
console.log('下一步：');
console.log('  1. cd ' + path.relative(process.cwd(), dest));
console.log('  2. node build.mjs && node tests/smoke.mjs');
console.log('  3. 改 js/game.js 的玩法与 brand.config.js 的品牌信息，填 PLAN.md / RESEARCH.md');
console.log('  4. 推到 GitHub 后在仓库 Settings → Pages 选择 main 分支根目录即可上线');