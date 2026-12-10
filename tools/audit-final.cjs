
const { chromium } = require('playwright-core');
const fs = require('fs');
const CHROME = 'C:/Users/Administrator/AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe';
const LATIN = /[A-Za-zÀ-ÿ]{3,}/;
const WHITE = /^(Brumeria|PeerJS|Noxryn|XP|BOSS|MAX|FR|EN|Wi-?Fi|Discord|Katana|Arc|Taps?|Combo|Rage|Endurance|Novice|BUG|bug|logo|v[0-9.]+|DPS|HP|AFK|PvP|ID|XP)$/;

async function crawlZh(browser) {
  const page = await browser.newPage({ viewport: { width: 520, height: 900 } });
  await page.addInitScript(() => {
    window.__CANVAS_TEXT = [];
    const orig = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) {
      try { const s = String(t); if (s && s.length < 90) window.__CANVAS_TEXT.push(s); } catch (e) {}
      return orig.call(this, t, ...r);
    };
  });
  await page.goto('http://127.0.0.1:8124/brumeria.html?lang=zh', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);
  const acc = { dom: [], canvas: [], shots: [] };
  const grab = async (label) => {
    const d = await page.evaluate(() => {
      const vis = el => { const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
      const out = [];
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n; while ((n = w.nextNode())) { const t = (n.nodeValue || '').trim(); if (t.length < 3) continue; const p = n.parentElement; if (!p || !vis(p)) continue; out.push(t.replace(/\s+/g, ' ')); }
      return { dom: out, canvas: (window.__CANVAS_TEXT || []).slice(-600) };
    });
    acc.dom.push(...d.dom); acc.canvas.push(...d.canvas);
    await page.screenshot({ path: 'shots/zh-' + label + '.png' });
  };
  await grab('title');
  await page.click('#playBtn').catch(() => {});
  await page.waitForTimeout(2500);
  await grab('main');
  const tabCount = await page.evaluate(() => document.querySelectorAll('.tab').length);
  for (let i = 0; i < tabCount; i++) {
    await page.evaluate(idx => { const b = document.querySelectorAll('.tab')[idx]; if (b) b.click(); }, i);
    await page.waitForTimeout(1000);
    await grab('tab' + i);
    const subCount = await page.evaluate(() => document.querySelectorAll('.subTab').length);
    for (let s = 0; s < subCount; s++) {
      await page.evaluate(idx => { const b = document.querySelectorAll('.subTab')[idx]; if (b) b.click(); }, s);
      await page.waitForTimeout(600);
      await grab('tab' + i + 's' + s);
    }
  }
  await page.click('#gearBtn').catch(() => {});
  await page.waitForTimeout(1200);
  await grab('options');
  await page.evaluate(() => { const b = document.getElementById('homeBtn'); if (b) b.click(); });
  await page.waitForTimeout(1000);
  await page.click('#newsBtn').catch(() => {});
  await page.waitForTimeout(1500);
  await grab('news');
  await page.evaluate(() => { const b = document.getElementById('newsClose'); if (b) b.click(); });
  await page.waitForTimeout(500);
  for (const sel of ['#custBtn', '#clanBtn', '#arenaBtn', '#rankBtn']) {
    await page.click(sel).catch(() => {});
    await page.waitForTimeout(1000);
    await grab('tile-' + sel.slice(1));
    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(400);
  }
  await page.close();
  return { dom: [...new Set(acc.dom)], canvas: [...new Set(acc.canvas)] };
}

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
  const zh = await crawlZh(browser);
  await browser.close();
  fs.writeFileSync('tools/build/audit-zh-final.json', JSON.stringify(zh, null, 1));
  const bad = zh.dom.filter(t => { const ws = (t.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).filter(w => !WHITE.test(w)); return ws.length; });
  const badCanvas = zh.canvas.filter(t => (t.match(/[A-Za-zÀ-ÿ]{3,}/g) || []).filter(w => !WHITE.test(w)).length);
  console.log('zh dom strings', zh.dom.length, '| with latin residue', bad.length, '| canvas residue', badCanvas.length);
  const totalCjk = zh.dom.reduce((a, t) => a + (t.match(/[\u4e00-\u9fff]/g) || []).length, 0);
  console.log('total CJK chars in UI:', totalCjk);
  console.log('--- residue sample (30) ---');
  bad.slice(0, 30).forEach(t => console.log('*', t.slice(0, 130)));
  console.log('--- canvas residue ---');
  badCanvas.slice(0, 15).forEach(t => console.log('~', t));
  fs.writeFileSync('tools/build/residue-final.json', JSON.stringify(bad, null, 1));
})();
