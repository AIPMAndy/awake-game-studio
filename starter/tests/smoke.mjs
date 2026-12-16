// 冒烟测试：构建 → 静态检查 → （可选）浏览器全流程。
// 用法：node tests/smoke.mjs
// 浏览器流程需要 playwright-core；找不到时自动跳过，只跑静态检查。
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; console.log('PASS', name); } else { fail++; console.log('FAIL', name, extra || ''); } };

execFileSync(process.execPath, [path.join(root, 'build.mjs')], { stdio: 'inherit' });

const html = await readFile(path.join(dist, 'index.html'), 'utf8');
ok('构建产物无未替换占位符', !/\{\{[A-Z_]+\}\}/.test(html));
ok('含作者 AI酋长Andy', html.includes('AI酋长Andy'));
ok('含微信 AIPMAndy', html.includes('AIPMAndy'));
ok('含个人网站', html.includes('https://metaver.vip/'));
ok('含公司网站', html.includes('https://www.a6no1.cn/'));
ok('含渠道开关 channel', html.includes("channel: 'web'"));
for (const f of ['icon.svg', 'site.webmanifest', 'robots.txt']) {
  let exists = true; try { await access(path.join(dist, f), constants.R_OK); } catch (e) { exists = false; }
  ok('资源存在 ' + f, exists);
}

// static server
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const file = url.pathname === '/' ? 'index.html' : url.pathname.replace(/^\/+/, '');
  try {
    const buf = await readFile(path.join(dist, file));
    const type = file.endsWith('.html') ? 'text/html; charset=utf-8' : file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.webmanifest') ? 'application/manifest+json' : 'text/plain; charset=utf-8';
    res.writeHead(200, { 'content-type': type }); res.end(buf);
  } catch (e) { res.writeHead(404); res.end('not found'); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// optional browser flow
const require = createRequire(import.meta.url);
let chromium = null;
for (const p of [process.env.PW_MODULE, 'playwright-core', path.join(os.homedir(), '.local/node_modules/playwright-core')].filter(Boolean)) {
  try { chromium = require(p).chromium; break; } catch (e) {}
}
const chromePaths = [
  process.env.CHROME_PATH,
  '/Users/andy/Library/Caches/ms-playwright/chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);
let exe = null;
for (const p of chromePaths) { try { await access(p, constants.R_OK); exe = p; break; } catch (e) {} }

if (!chromium || !exe) {
  console.log('SKIP browser flow: playwright-core or Chromium not found (set PW_MODULE / CHROME_PATH).');
} else {
  const browser = await chromium.launch({ executablePath: exe, headless: true });
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForTimeout(500);
  ok('页面标题', (await page.title()).includes('星灯守夜'));
  await page.locator('#btnStart').click();
  await page.waitForTimeout(1300);
  const snap = await page.evaluate(() => window.StarLantern.snapshot());
  ok('开始游戏后进入 playing', snap.mode === 'playing', JSON.stringify(snap));
  ok('计时在走', snap.t > 0.6, JSON.stringify(snap));
  ok('画布有尺寸', await page.evaluate(() => { const c = document.querySelector('#game'); return c.width > 100 && c.height > 100; }));
  await page.evaluate(() => window.StarLantern.finish());
  await page.locator('#screenResult').waitFor({ state: 'visible' });
  ok('结算显示分数', /^\d+$/.test((await page.locator('#resultScore').innerText()).trim()));
  await page.locator('#btnShare').click();
  await page.waitForTimeout(200);
  const shared = await page.evaluate(() => navigator.clipboard.readText());
  ok('分享文案含游戏名和分数', shared.includes('星灯守夜') && /\d+/.test(shared), shared);
  await page.locator('#btnLang').click();
  ok('切换英文标题', (await page.title()).includes('Star Lantern'), await page.title());
  for (const w of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(120);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    ok(`视口 ${w} 无横向溢出`, overflow <= 0, 'overflow=' + overflow);
  }
  ok('无 JS 报错', errors.length === 0, errors.join(' | '));

  // serve the same build with channel forced to 'web' and 'minigame'
  const withChannel = (ch) => html.replace(/channel: '(?:web|minigame)',/, `channel: '${ch}',`);
  const startVariant = async (ch) => {
    const srv = createServer(async (req, res) => {
      const url = new URL(req.url, 'http://x');
      try {
        if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(withChannel(ch)); }
        else { const buf = await readFile(path.join(dist, url.pathname.replace(/^\/+/, ''))); res.writeHead(200); res.end(buf); }
      } catch (e) { res.writeHead(404); res.end('not found'); }
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    return { srv, url: `http://127.0.0.1:${srv.address().port}/` };
  };

  const webV = await startVariant('web');
  const wp = await context.newPage();
  await wp.goto(webV.url, { waitUntil: 'load' });
  await wp.waitForTimeout(300);
  const strip = await wp.locator('#brandStrip').innerText();
  ok('独立站品牌条含微信', strip.includes('AIPMAndy'));
  ok('独立站品牌条含个人官网', await wp.locator('#brandStrip a[data-brand="personal"]').getAttribute('href') === 'https://metaver.vip/');
  ok('独立站品牌条含公司官网', await wp.locator('#brandStrip a[data-brand="company"]').getAttribute('href') === 'https://www.a6no1.cn/');
  await wp.locator('#btnWechat').click();
  const clip = await wp.evaluate(() => navigator.clipboard.readText());
  ok('点击微信复制 AIPMAndy', clip === 'AIPMAndy', clip);
  await wp.locator('#btnLang').click();
  ok('英文品牌条', (await wp.locator('#brandStrip').innerText()).includes('Personal site'));
  await wp.close(); webV.srv.close();

  const miniV = await startVariant('minigame');
  const mp = await context.newPage();
  await mp.goto(miniV.url, { waitUntil: 'load' });
  await mp.waitForTimeout(300);
  ok('小游戏渠道隐藏品牌条', await mp.locator('#brandStrip').isHidden());
  ok('小游戏渠道 DOM 无站外链接', (await mp.locator('#brandStrip').innerHTML()) === '');
  await mp.close(); miniV.srv.close();
  await browser.close();
}

server.close();
console.log(`\n===== ${pass} passed, ${fail} failed =====`);
process.exit(fail ? 1 : 0);