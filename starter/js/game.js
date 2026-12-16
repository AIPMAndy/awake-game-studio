/* 星灯守夜 · Star Lantern — 星觉游戏开源模板（零依赖 Canvas 2D）
 * 改 brand.config.js 即完成品牌配置；玩法逻辑集中在下方 GAME 常量与 update()。
 */
(() => {
  'use strict';

  const CFG = Object.assign({
    channel: 'web',
    game: { name: '星灯守夜', nameEn: 'Star Lantern', slug: 'star-lantern' },
    author: { name: 'AI酋长Andy', nameEn: 'AI酋长Andy' },
    links: { wechat: 'AIPMAndy', personal: 'https://metaver.vip/', company: 'https://www.a6no1.cn/', hub: 'https://game.a6no1.cn/', github: 'https://github.com/AIPMAndy' }
  }, window.BRAND_CONFIG || {});

  const RUN_SECONDS = 60;
  const STORAGE_KEY = 'awake.' + (CFG.game.slug || 'game') + '.v1';
  const IS_WEB = CFG.channel === 'web';
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

  /* ---------- i18n ---------- */
  const I18N = {
    zh: {
      brand: CFG.game.name, brandSub: '星觉游戏开源模板',
      eyebrow: '60 秒一局 · 打开即玩',
      title: CFG.game.name,
      lead: '你是夜色里最后一盏星灯。移动、收星火、躲雾灵，撑过 60 秒。',
      how1: '拖动或 WASD 移动星灯', how2: '碰到金色星火自动收集，连击越高分越高', how3: '别碰紫色雾灵，三颗心用完就结束',
      start: '开始游戏', daily: '今日挑战', best: '最佳成绩：0',
      hudTime: '时间', hudScore: '得分', hudCombo: '连击', hudHearts: '生命',
      hint: '手机：按住屏幕任意处拖动 · 电脑：WASD / 方向键 · P 暂停',
      win: '守夜成功', lose: '灯灭了', again: '再来一局', share: '复制挑战文案', home: '返回大厅',
      paused: '已暂停', resume: '继续', quit: '结束本局',
      footNote: '进度只保存在本机浏览器，不收集个人信息。',
      who: '作者', wechat: '微信', copy: '复制', copied: '已复制微信号 ' + CFG.links.wechat,
      wechatBtnAria: '复制微信号 ' + CFG.links.wechat,
      personal: '个人网站', company: '星觉科技官网', hub: '更多星觉游戏',
      shareCopied: '挑战文案已复制，去发给朋友吧', shareFail: '复制失败，请手动复制地址栏链接',
      newRecord: '新纪录！', bestLine: '最佳成绩：{n}', survive: '撑过 {s} 秒',
      bSparks: '星火', bCombo: '最高连击', bHearts: '剩余生命', bDaily: '今日挑战加成',
      winBadge: '守夜成功 · 60 秒', loseBadge: '坚持了 {s} 秒', levelUp: '升级！+50', dailyTag: '今日挑战 ×1.15',
      shareText: '我在《{name}》拿到 {score} 分（星火 {sparks}，最高连击 ×{combo}），来挑战我：',
      metaTitle: CFG.game.name + ' · ' + CFG.game.nameEn,
      metaDesc: CFG.game.name + '：60 秒一局，拖动收星火、躲雾灵。打开即玩，无需要注册。'
    },
    en: {
      brand: CFG.game.nameEn, brandSub: 'Awake Games Starter',
      eyebrow: '60-second runs · Instant play',
      title: CFG.game.nameEn,
      lead: 'You are the last lantern in the dark. Move, gather sparks, dodge wisps, survive 60 seconds.',
      how1: 'Drag or use WASD to move the lantern', how2: 'Collect golden sparks automatically — higher combo, higher score', how3: 'Avoid purple wisps. Three hearts and you are out',
      start: 'Play', daily: 'Daily challenge', best: 'Best: 0',
      hudTime: 'Time', hudScore: 'Score', hudCombo: 'Combo', hudHearts: 'Hearts',
      hint: 'Mobile: hold and drag anywhere · Desktop: WASD / arrows · P to pause',
      win: 'Night survived', lose: 'The lantern went out', again: 'Play again', share: 'Copy challenge text', home: 'Main menu',
      paused: 'Paused', resume: 'Resume', quit: 'End run',
      footNote: 'Progress stays in this browser. No personal data is collected.',
      who: 'By', wechat: 'WeChat', copy: 'Copy', copied: 'WeChat ID copied: ' + CFG.links.wechat,
      wechatBtnAria: 'Copy WeChat ID ' + CFG.links.wechat,
      personal: 'Personal site', company: 'Xingjue Tech', hub: 'More Awake Games',
      shareCopied: 'Challenge text copied — send it to a friend', shareFail: 'Copy failed. Please copy the address bar link.',
      newRecord: 'New record!', bestLine: 'Best: {n}', survive: 'Lasted {s}s',
      bSparks: 'Sparks', bCombo: 'Max combo', bHearts: 'Hearts left', bDaily: 'Daily bonus',
      winBadge: 'Survived · 60s', loseBadge: 'Lasted {s}s', levelUp: 'Level up! +50', dailyTag: 'Daily ×1.15',
      shareText: 'I scored {score} in ' + CFG.game.nameEn + ' ({sparks} sparks, max combo ×{combo}). Beat me: ',
      metaTitle: CFG.game.nameEn + ' · ' + CFG.game.name,
      metaDesc: CFG.game.nameEn + ': a 60-second arcade run. Gather sparks, dodge wisps, play instantly in your browser.'
    }
  };

  const store = {
    data: { best: 0, lang: '', muted: false },
    load() { try { Object.assign(this.data, JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')); } catch (e) {} },
    save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data)); } catch (e) {} }
  };
  store.load();

  let lang = store.data.lang || ((navigator.language || 'zh').toLowerCase().startsWith('zh') ? 'zh' : 'en');
  const t = (k, vars) => {
    let s = (I18N[lang] && I18N[lang][k]) || I18N.zh[k] || k;
    if (vars) for (const key in vars) s = s.replace('{' + key + '}', vars[key]);
    return s;
  };

  /* ---------- sound ---------- */
  let audioCtx = null;
  function beep(freq, dur, type, gain) {
    if (store.data.muted) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.05, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) {}
  }

  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { el.hidden = true; }, 2000);
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e) { return false; }
  }

  /* ---------- brand strip (web only) ---------- */
  function renderBrandStrip() {
    const el = $('#brandStrip'); if (!el) return;
    if (!IS_WEB) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML =
      '<span class="who">' + t('who') + ' · ' + (lang === 'zh' ? CFG.author.name : CFG.author.nameEn) + '</span>' +
      '<button type="button" class="wechat-btn" id="btnWechat" aria-label="' + t('wechatBtnAria') + '">' +
        '<span>' + t('wechat') + ' <b>' + CFG.links.wechat + '</b></span><span class="copy">' + t('copy') + '</span></button>' +
      '<a class="pill-link" href="' + CFG.links.personal + '" target="_blank" rel="noopener noreferrer" data-brand="personal">' + t('personal') + '</a>' +
      '<a class="pill-link" href="' + CFG.links.company + '" target="_blank" rel="noopener noreferrer" data-brand="company">' + t('company') + '</a>' +
      (CFG.links.hub ? '<a class="pill-link" href="' + CFG.links.hub + '" target="_blank" rel="noopener noreferrer" data-brand="hub">' + t('hub') + '</a>' : '');
    const wb = $('#btnWechat');
    if (wb) wb.addEventListener('click', async () => {
      const ok = await copyText(CFG.links.wechat);
      toast(ok ? t('copied') : CFG.links.wechat);
      track('copy_wechat', { ok: !!ok });
    });
  }

  function track(name, props) {
    try {
      window.dispatchEvent(new CustomEvent('game:metric', { detail: { name, props: props || {} } }));
      if (typeof window.track === 'function') window.track(name, props || {});
    } catch (e) {}
  }

  function applyLang() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = t('metaTitle');
    const md = $('#metaDesc'); if (md) md.setAttribute('content', t('metaDesc'));
    $('#btnLang').textContent = lang === 'zh' ? 'EN' : '中';
    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    $('#bestLine').textContent = t('bestLine', { n: store.data.best });
    renderBrandStrip();
    if (G.mode === 'result') renderResultStatic();
  }

  /* ---------- game state ---------- */
  const G = {
    mode: 'menu', t: 0, score: 0, combo: 1, comboTimer: 0, maxCombo: 1, sparksCollected: 0, hearts: 3,
    invuln: 0, level: 1, levelProgress: 0, daily: false, extra: 1, seed: 0, rng: Math.random,
    player: { x: 0, y: 0, r: 13 }, sparks: [], wisps: [], particles: [], floaters: [],
    sparkTimer: 0, wispTimer: 0, shake: 0, keys: {}, pointer: { active: false, x: 0, y: 0 },
    raf: 0, lastTs: 0, startedAt: 0
  };
  const W = { w: 360, h: 480, dpr: 1 };
  const canvas = $('#game'); const ctx = canvas.getContext('2d');

  function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function todayKey() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, rect.width || 360), h = Math.max(240, rect.height || 480);
    W.dpr = Math.min(window.devicePixelRatio || 1, 2);
    W.w = w; W.h = h;
    canvas.width = Math.round(w * W.dpr); canvas.height = Math.round(h * W.dpr);
    if (G.mode === 'menu') { G.player.x = w / 2; G.player.y = h / 2; }
    G.player.x = clamp(G.player.x, 20, w - 20); G.player.y = clamp(G.player.y, 20, h - 20);
    draw();
  }

  function resetRun(daily) {
    G.t = 0; G.score = 0; G.combo = 1; G.comboTimer = 0; G.maxCombo = 1; G.sparksCollected = 0; G.hearts = 3;
    G.invuln = 0; G.level = 1; G.levelProgress = 0; G.daily = !!daily; G.extra = daily ? 1.15 : 1;
    G.seed = daily ? hashStr(todayKey()) : (Math.random() * 0xffffffff) >>> 0;
    G.rng = mulberry32(G.seed);
    G.sparks = []; G.wisps = []; G.particles = []; G.floaters = [];
    G.sparkTimer = 0.15; G.wispTimer = 1.2; G.shake = 0; G.keys = {}; G.pointer.active = false;
    G.player.x = W.w / 2; G.player.y = W.h / 2;
    for (let i = 0; i < 3; i++) spawnSpark();
  }

  function spawnSpark() {
    const m = 26; let x = 0, y = 0, tries = 0;
    do { x = m + G.rng() * (W.w - m * 2); y = m + G.rng() * (W.h - m * 2); tries++; }
    while (tries < 12 && dist(x, y, G.player.x, G.player.y) < 96);
    G.sparks.push({ x, y, r: 11, phase: G.rng() * 6.28 });
  }

  function spawnWisp() {
    const side = Math.floor(G.rng() * 4); let x = 0, y = 0;
    if (side === 0) { x = -20; y = G.rng() * W.h; }
    else if (side === 1) { x = W.w + 20; y = G.rng() * W.h; }
    else if (side === 2) { y = -20; x = G.rng() * W.w; }
    else { y = W.h + 20; x = G.rng() * W.w; }
    G.wisps.push({ x, y, r: 16, vx: 0, vy: 0, phase: G.rng() * 6.28 });
  }

  function burst(x, y, color, n, speed) {
    const count = reducedMotion ? Math.ceil(n / 3) : n;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.283, s = rand(40, speed || 150);
      G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(.3, .7), max: .7, color, size: rand(1.5, 3.5) });
    }
  }

  function addFloater(x, y, text, color) { G.floaters.push({ x, y, text, color: color || '#ffc857', life: 1.1, max: 1.1 }); }

  function collectSpark(i) {
    const s = G.sparks[i]; G.sparks.splice(i, 1);
    G.comboTimer = 2.6; G.combo = Math.min(9, G.combo + 1); G.maxCombo = Math.max(G.maxCombo, G.combo);
    const pts = 10 * G.combo; G.score += pts; G.sparksCollected++;
    G.levelProgress++;
    burst(s.x, s.y, '#ffc857', 10, 130);
    addFloater(s.x, s.y - 16, '+' + pts, G.combo > 2 ? '#ffe9a8' : '#ffc857');
    beep(520 + G.combo * 55, 0.07, 'triangle', 0.05);
    if (G.levelProgress >= 12) {
      G.levelProgress = 0; G.level++; G.score += 50;
      addFloater(G.player.x, G.player.y - 30, t('levelUp'), '#3fd9a6');
      burst(G.player.x, G.player.y, '#3fd9a6', 26, 240);
      beep(780, 0.16, 'sine', 0.07);
      G.wisps.forEach((w) => {
        const d = dist(w.x, w.y, G.player.x, G.player.y);
        if (d < 165 && d > 1) { const k = (1 - d / 165) * 420; w.vx += ((w.x - G.player.x) / d) * k; w.vy += ((w.y - G.player.y) / d) * k; }
      });
      if (!reducedMotion) G.shake = 5;
      track('level_up', { level: G.level });
    }
    spawnSpark();
  }

  function hitPlayer(w) {
    G.hearts--; G.combo = 1; G.comboTimer = 0; G.invuln = 1.3;
    G.player.x = clamp(G.player.x - (w.x - G.player.x) * 0.3, 16, W.w - 16);
    G.player.y = clamp(G.player.y - (w.y - G.player.y) * 0.3, 16, W.h - 16);
    const d = dist(w.x, w.y, G.player.x, G.player.y) || 1;
    w.vx += ((w.x - G.player.x) / d) * 360; w.vy += ((w.y - G.player.y) / d) * 360;
    burst(G.player.x, G.player.y, '#ff6b6b', 18, 200);
    if (!reducedMotion) G.shake = 9;
    beep(170, 0.2, 'sawtooth', 0.06);
    track('player_hit', { hearts: G.hearts });
    if (G.hearts <= 0) endRun(false);
  }

  function update(dt) {
    G.t += dt;
    const timeLeft = RUN_SECONDS - G.t;
    if (timeLeft <= 0) { endRun(true); return; }
    if (G.invuln > 0) G.invuln -= dt;
    if (G.comboTimer > 0) { G.comboTimer -= dt; if (G.comboTimer <= 0) G.combo = 1; }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);

    // player movement
    const p = G.player, speed = 252;
    let ix = 0, iy = 0;
    if (G.keys['a'] || G.keys['arrowleft']) ix -= 1;
    if (G.keys['d'] || G.keys['arrowright']) ix += 1;
    if (G.keys['w'] || G.keys['arrowup']) iy -= 1;
    if (G.keys['s'] || G.keys['arrowdown']) iy += 1;
    if (ix || iy) {
      const len = Math.hypot(ix, iy); p.x += (ix / len) * speed * dt; p.y += (iy / len) * speed * dt;
    } else if (G.pointer.active) {
      const dx = G.pointer.x - p.x, dy = G.pointer.y - p.y, d = Math.hypot(dx, dy);
      if (d > 2) { const step = Math.min(d, speed * 1.18 * dt); p.x += (dx / d) * step; p.y += (dy / d) * step; }
    }
    p.x = clamp(p.x, 16, W.w - 16); p.y = clamp(p.y, 16, W.h - 16);

    // spawns
    G.sparkTimer -= dt;
    while (G.sparkTimer <= 0) { if (G.sparks.length < 9) spawnSpark(); G.sparkTimer += Math.max(0.34, 0.62 - G.t * 0.004); }
    G.wispTimer -= dt;
    while (G.wispTimer <= 0) { if (G.wisps.length < 20) spawnWisp(); G.wispTimer += Math.max(0.62, 1.65 - G.t * 0.016); }

    // sparks
    for (let i = G.sparks.length - 1; i >= 0; i--) {
      const s = G.sparks[i]; s.phase += dt * 3;
      if (dist(s.x, s.y, p.x, p.y) < p.r + s.r + 4) collectSpark(i);
    }
    // wisps
    const wspeed = 42 + G.t * 0.85;
    for (const w of G.wisps) {
      const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy) || 1;
      w.x += ((dx / d) * wspeed + w.vx) * dt; w.y += ((dy / d) * wspeed + w.vy) * dt;
      w.vx *= Math.pow(0.02, dt); w.vy *= Math.pow(0.02, dt);
      w.phase += dt * 4;
      if (G.invuln <= 0 && dist(w.x, w.y, p.x, p.y) < p.r + w.r - 5) hitPlayer(w);
    }
    // particles & floaters
    for (let i = G.particles.length - 1; i >= 0; i--) { const q = G.particles[i]; q.life -= dt; if (q.life <= 0) { G.particles.splice(i, 1); continue; } q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= Math.pow(.08, dt); q.vy *= Math.pow(.08, dt); }
    for (let i = G.floaters.length - 1; i >= 0; i--) { const f = G.floaters[i]; f.life -= dt; f.y -= 26 * dt; if (f.life <= 0) G.floaters.splice(i, 1); }
  }

  /* ---------- rendering ---------- */
  const stars = Array.from({ length: 42 }, () => ({ x: Math.random(), y: Math.random(), r: rand(.5, 1.5), a: rand(.15, .5) }));

  function draw() {
    if (!ctx) return;
    ctx.setTransform(W.dpr, 0, 0, W.dpr, 0, 0);
    const w = W.w, h = W.h;
    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w * .5, h * .42, 20, w * .5, h * .5, Math.max(w, h) * .75);
    bg.addColorStop(0, '#122820'); bg.addColorStop(.55, '#0a1814'); bg.addColorStop(1, '#050c0a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (G.shake > 0) ctx.translate(rand(-G.shake, G.shake) * .5, rand(-G.shake, G.shake) * .5);

    // background stars
    ctx.fillStyle = '#ffffff';
    for (const st of stars) { ctx.globalAlpha = st.a * (0.7 + 0.3 * Math.sin(G.t * 1.5 + st.x * 40)); ctx.beginPath(); ctx.arc(st.x * w, st.y * h, st.r, 0, 6.283); ctx.fill(); }
    ctx.globalAlpha = 1;

    // ground ring
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) * .36, 0, 6.283); ctx.stroke();

    // sparks (4-point stars)
    for (const s of G.sparks) {
      const pulse = 1 + Math.sin(s.phase) * .12;
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(pulse, pulse);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
      g.addColorStop(0, 'rgba(255,214,120,.65)'); g.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#ffd36e';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 4.2 : 12; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // wisps
    for (const wb of G.wisps) {
      const wob = Math.sin(wb.phase) * 2;
      const g = ctx.createRadialGradient(wb.x, wb.y, 2, wb.x, wb.y, wb.r + 14);
      g.addColorStop(0, 'rgba(139,108,255,.95)'); g.addColorStop(.5, 'rgba(94,58,190,.55)'); g.addColorStop(1, 'rgba(94,58,190,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(wb.x, wb.y, wb.r + 14, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#221244'; ctx.beginPath(); ctx.arc(wb.x, wb.y, wb.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(190,165,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#ff8fa8';
      ctx.beginPath(); ctx.arc(wb.x - 5 + wob, wb.y - 2, 2.2, 0, 6.283); ctx.arc(wb.x + 5 + wob, wb.y - 2, 2.2, 0, 6.283); ctx.fill();
    }

    // player lantern
    const p = G.player;
    const blink = G.invuln > 0 && Math.floor(G.t * 14) % 2 === 0;
    if (!blink) {
      const pg = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 62);
      pg.addColorStop(0, 'rgba(255,236,170,.62)'); pg.addColorStop(.42, 'rgba(255,200,87,.22)'); pg.addColorStop(1, 'rgba(255,200,87,0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(p.x, p.y, 62, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 3, 0, 6.283); ctx.stroke();
      ctx.fillStyle = '#fff6da';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, r = i % 2 ? 3.2 : 8.5; ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill();
    }

    // particles
    for (const q of G.particles) {
      ctx.globalAlpha = clamp(q.life / q.max, 0, 1);
      ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // floaters
    ctx.textAlign = 'center'; ctx.font = '700 14px -apple-system, "PingFang SC", sans-serif';
    for (const f of G.floaters) {
      ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function syncHud() {
    const tl = Math.max(0, RUN_SECONDS - G.t);
    const ht = $('#hudTime'); if (ht) ht.textContent = tl.toFixed(1);
    const hs = $('#hudScore'); if (hs) hs.textContent = String(Math.floor(G.score * G.extra));
    const hc = $('#hudCombo'); if (hc) hc.textContent = '×' + G.combo;
    const hh = $('#hudHearts'); if (hh) { hh.textContent = '♥'.repeat(Math.max(0, G.hearts)) + '♡'.repeat(Math.max(0, 3 - G.hearts)); hh.classList.add('hearts'); }
  }

  function frame(ts) {
    if (!G.lastTs) G.lastTs = ts;
    const dt = Math.min(0.05, (ts - G.lastTs) / 1000); G.lastTs = ts;
    if (G.mode === 'playing') { update(dt); if (G.mode !== 'playing') { draw(); return; } syncHud(); }
    draw();
    if (G.mode === 'playing' || G.mode === 'paused') G.raf = requestAnimationFrame(frame);
  }

  /* ---------- screens & flow ---------- */
  function show(screen) {
    ['#screenMenu', '#screenGame', '#screenResult'].forEach((s) => { $(s).hidden = s !== screen; });
  }

  function startRun(daily) {
    show('#screenGame');
    G.mode = 'playing'; G.lastTs = 0;
    resize();
    resetRun(daily);
    G.startedAt = Date.now();
    syncHud();
    cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
    track('game_start', { mode: daily ? 'daily' : 'standard' });
  }

  function endRun(win) {
    if (G.mode === 'result') return;
    G.mode = 'result';
    let finalScore = Math.floor(G.score * G.extra);
    if (win) finalScore += 300 + G.hearts * 100;
    G.finalScore = finalScore;
    const best = store.data.best || 0;
    G.isRecord = finalScore > best;
    if (G.isRecord) { store.data.best = finalScore; store.save(); }
    renderResultStatic(win);
    show('#screenResult');
    syncHud();
    track('game_end', { win: !!win, score: finalScore, daily: G.daily, duration: Math.round(G.t) });
  }

  function renderResultStatic(win) {
    const w = win === undefined ? G.win : win;
    if (w !== undefined) G.win = w;
    const winFlag = G.win !== false;
    $('#resultBadge').textContent = winFlag ? t('winBadge') : t('loseBadge', { s: Math.round(G.t) });
    $('#resultTitle').textContent = winFlag ? t('win') : t('lose');
    $('#resultScore').textContent = String(G.finalScore || 0);
    $('#resultBest').textContent = t('bestLine', { n: store.data.best }) + (G.isRecord ? ' · ' + t('newRecord') : '');
    const dl = $('#resultBreakdown');
    const rows = [[t('bSparks'), String(G.sparksCollected)], [t('bCombo'), '×' + G.maxCombo], [t('bHearts'), String(Math.max(0, G.hearts))]];
    if (G.daily) rows.push([t('bDaily'), '×1.15']);
    dl.innerHTML = rows.map((r) => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join('');
  }

  function pause() {
    if (G.mode !== 'playing') return;
    G.mode = 'paused'; $('#overlayPause').hidden = false;
    track('game_pause', {});
  }
  function resume() {
    if (G.mode !== 'paused') return;
    G.mode = 'playing'; G.lastTs = 0; $('#overlayPause').hidden = true;
    cancelAnimationFrame(G.raf); G.raf = requestAnimationFrame(frame);
  }
  function quitToMenu() {
    G.mode = 'menu'; $('#overlayPause').hidden = true; cancelAnimationFrame(G.raf);
    show('#screenMenu'); $('#bestLine').textContent = t('bestLine', { n: store.data.best });
  }

  async function shareRun() {
    const url = location.origin + location.pathname + (G.daily ? '?daily=1' : '');
    const text = t('shareText', { name: CFG.game.name, score: G.finalScore || 0, sparks: G.sparksCollected, combo: G.maxCombo }) + url;
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (coarse && typeof navigator.share === 'function') {
      try { await navigator.share({ title: t('metaTitle'), text }); track('share_native', {}); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const ok = await copyText(text);
    toast(ok ? t('shareCopied') : t('shareFail'));
    track('share_copy', { ok: !!ok, daily: G.daily });
  }

  /* ---------- input ---------- */
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) { if (G.mode === 'playing') e.preventDefault(); }
    G.keys[k] = true;
    if (k === 'p' || k === 'escape') { if (G.mode === 'playing') pause(); else if (G.mode === 'paused') resume(); }
    if (k === 'enter' && G.mode === 'menu') startRun(false);
  });
  window.addEventListener('keyup', (e) => { G.keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { G.keys = {}; if (G.mode === 'playing') pause(); });

  function pointerPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W.w / r.width), y: (e.clientY - r.top) * (W.h / r.height) };
  }
  canvas.addEventListener('pointerdown', (e) => { if (G.mode !== 'playing') return; G.pointer.active = true; const p = pointerPos(e); G.pointer.x = p.x; G.pointer.y = p.y; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
  canvas.addEventListener('pointermove', (e) => { if (!G.pointer.active) return; const p = pointerPos(e); G.pointer.x = p.x; G.pointer.y = p.y; });
  const endPtr = () => { G.pointer.active = false; };
  canvas.addEventListener('pointerup', endPtr); canvas.addEventListener('pointercancel', endPtr);

  /* ---------- wiring ---------- */
  $('#btnStart').addEventListener('click', () => startRun(false));
  $('#btnDaily').addEventListener('click', () => startRun(true));
  $('#btnPause').addEventListener('click', pause);
  $('#btnResume').addEventListener('click', resume);
  $('#btnQuit').addEventListener('click', quitToMenu);
  $('#btnAgain').addEventListener('click', () => startRun(G.daily));
  $('#btnShare').addEventListener('click', shareRun);
  $('#btnHome').addEventListener('click', quitToMenu);
  $('#btnLang').addEventListener('click', () => { lang = lang === 'zh' ? 'en' : 'zh'; store.data.lang = lang; store.save(); applyLang(); });
  function syncSoundBtn() { $('#btnSound').textContent = store.data.muted ? '×' : '♪'; $('#btnSound').setAttribute('aria-pressed', String(!store.data.muted)); }
  $('#btnSound').addEventListener('click', () => { store.data.muted = !store.data.muted; store.save(); syncSoundBtn(); });
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);

  const params = new URLSearchParams(location.search);
  store.load(); syncSoundBtn(); applyLang();
  if (params.get('daily') === '1') { startRun(true); } else { G.mode = 'menu'; show('#screenMenu'); resize(); }
  track('page_view', { daily: params.get('daily') === '1' });

  window.StarLantern = {
    version: '1.0.0',
    start: startRun,
    pause, resume,
    finish: () => endRun(true),
    snapshot: () => ({ mode: G.mode, t: G.t, score: G.score, finalScore: G.finalScore || 0, hearts: G.hearts, sparks: G.sparksCollected, maxCombo: G.maxCombo, daily: G.daily, lang, best: store.data.best }),
    brand: CFG
  };
})();