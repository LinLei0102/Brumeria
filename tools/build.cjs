
const fs = require('fs');
const path = require('path');
const ROOT = process.cwd();
const SRC = path.join(ROOT, 'site');
const OUT = path.join(ROOT, 'game');

function must(src, needle, replacement, label, count) {
  const n = src.split(needle).length - 1;
  const want = count === undefined ? 1 : count;
  if (n !== want) throw new Error('[' + label + '] expected ' + want + ' hit(s), found ' + n);
  return src.split(needle).join(replacement);
}

// ---------- translations ----------
const zh = {};
for (const n of [1, 2, 3, 4, 5]) Object.assign(zh, JSON.parse(fs.readFileSync('tools/i18n/part' + n + '.zh.json', 'utf8')));
Object.assign(zh, JSON.parse(fs.readFileSync('tools/i18n/extra.zh.json', 'utf8')));
Object.assign(zh, JSON.parse(fs.readFileSync('tools/i18n/supplement.zh.json', 'utf8')));

// DOM 层统一使用中文游戏名（品牌名在图片 logo / manifest 里保留 Brumeria）
const GAME_CN = '迷雾之境';
for (const k in zh) if (typeof zh[k] === 'string') zh[k] = zh[k].split('Brumeria').join(GAME_CN);
for (const k in zh) if (typeof zh[k] === 'string') zh[k] = zh[k].split('Brumeria').join(GAME_CN);

let html = fs.readFileSync(path.join(SRC, 'brumeria.html'), 'utf8');

function extractLiteral(src, marker, open) {
  const i = src.indexOf(marker); if (i < 0) throw new Error('marker missing: ' + marker);
  const start = src.indexOf(open, i); let d = 0, inS = null, esc = false;
  const close = open === '{' ? '}' : ']';
  for (let j = start; j < src.length; j++) {
    const c = src[j];
    if (inS) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === inS) inS = null; continue; }
    if (c === '"' || c === "'" || c === '\x60') { inS = c; continue; }
    if (c === open) d++; else if (c === close) { d--; if (d === 0) return { text: src.slice(start, j + 1), start, end: j + 1 }; }
  }
  throw new Error('unbalanced: ' + marker);
}

const EN = new Function('return ' + extractLiteral(html, 'const I18N_EN', '{').text)();
const enKeys = Object.keys(EN);
const missing = enKeys.filter(k => !(k in zh));
console.log('EN keys:', enKeys.length, '| zh entries:', Object.keys(zh).length, '| missing:', missing.length);
if (missing.length) throw new Error('missing keys: ' + missing.slice(0, 5).join(' | '));

// ---------- NEWS_ZH ----------
const newsSeg = extractLiteral(html, 'const NEWS = ', '[');
const newsMap = Object.assign({},
  JSON.parse(fs.readFileSync('tools/i18n/news1.zh.json', 'utf8')),
  JSON.parse(fs.readFileSync('tools/i18n/news2.zh.json', 'utf8')),
  JSON.parse(fs.readFileSync('tools/i18n/other.zh.json', 'utf8')));
let zhSeg = '', last = 0, hit = 0, miss = 0;
for (const m of newsSeg.text.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
  zhSeg += newsSeg.text.slice(last, m.index);
  const raw = m[1];
  const val = newsMap[raw];
  if (val) { hit++; zhSeg += '"' + val.replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"'; }
  else { miss++; zhSeg += '"' + raw + '"'; }
  last = m.index + m[0].length;
}
zhSeg += newsSeg.text.slice(last);
for (const k in newsMap) if (typeof newsMap[k] === 'string') newsMap[k] = newsMap[k].split('Brumeria').join(GAME_CN);
console.log('NEWS literals translated:', hit, '| untranslated:', miss);
if (miss) throw new Error('untranslated NEWS literals: ' + miss);

html = must(html, newsSeg.text + ';', newsSeg.text + ';\nconst NEWS_ZH = ' + zhSeg + ';', 'NEWS_ZH insert');

// ---------- language plumbing ----------
html = must(html,
  'if (v === "fr" || v === "en") return v; } catch (e) {} return /^fr/i.test(navigator.language || "fr") ? "fr" : "en"; })();',
  'if (v === "fr" || v === "en" || v === "zh") return v; } catch (e) {} const _m = (location.search || "").match(/[?&]lang=(fr|en|zh)/); if (_m) { try { localStorage.setItem(LANG_KEY, _m[1]); } catch (e) {} return _m[1]; } const _nl = navigator.language || "fr"; if (/^zh/i.test(_nl)) return "zh"; return /^fr/i.test(_nl) ? "fr" : "en"; })();',
  'LANG init');

html = must(html,
  'const TR = LANG === "en" ? new Map(Object.entries(I18N_EN)) : null;',
  'const I18N_ZH = ' + JSON.stringify(zh).replace(/<\//g, '<\\/') + ';\n' +
  'const TR = LANG === "en" ? new Map(Object.entries(I18N_EN)) : LANG === "zh" ? new Map(Object.entries(I18N_ZH)) : null;',
  'TR build');

html = must(html, 'document.documentElement.lang = "en";', 'document.documentElement.lang = LANG === "zh" ? "zh-CN" : "en";', 'html lang');

// let short connectors such as "et" participate in substring translation
html = must(html,
  '.filter(k => k.length >= 3 || /^[A-ZÀ-Ý]/.test(k))',
  '.filter(k => k.length >= 3 || /^[A-ZÀ-Ý]/.test(k) || k === "et" || k === "or")',
  'short connector whitelist');

html = must(html,
  '$("langBtn").textContent = LANG === "en" ? "🇬🇧 EN" : "🇫🇷 FR";',
  '$("langBtn").textContent = LANG === "zh" ? "🇨🇳 中文" : LANG === "en" ? "🇬🇧 EN" : "🇫🇷 FR";',
  'langBtn label');

html = must(html,
  '$("langBtn").onclick = e => { e.stopPropagation(); setLang(LANG === "en" ? "fr" : "en"); };',
  '$("langBtn").onclick = e => { e.stopPropagation(); setLang(LANG === "zh" ? "fr" : LANG === "en" ? "zh" : "en"); };',
  'langBtn click');

// news renderer uses the localized array in Chinese
html = must(html,
  '$("newsBody").innerHTML = NEWS.filter(n => LANG !== "en" || n.v >= 78).map((n, i) =>',
  'const NEWS_SRC = LANG === "zh" ? NEWS_ZH : NEWS;\n  $("newsBody").innerHTML = NEWS_SRC.filter(n => LANG !== "en" || n.v >= 78).map((n, i) =>',
  'news render');
html = must(html, 'S.seenVer = NEWS[0].v;', 'S.seenVer = NEWS_SRC[0].v;', 'news seenVer');

// ---------- Chinese post-processing inside tr() ----------
const ADJ = ['wild', 'baleful', 'voracious', 'sinister', 'fierce', 'feral', 'gloomy', 'fearsome', 'insatiable', 'dark', 'rapacious', 'terrible'];
const adjFr = Object.keys(EN).filter(k => ADJ.includes(String(EN[k]).toLowerCase()));
const adjZh = [...new Set(adjFr.map(k => zh[k]).filter(v => v && /^[\u4e00-\u9fff]{2,4}$/.test(v)))];
console.log('adjective reorder pool:', adjZh.join(','));
const zhHook = 'if (LANG === "zh") { out = out.replace(/(\\d+)\\s*h\\s*(\\d{1,2})\\s*(?:min(?:ute)?s?|分钟)?(?!\\d)/g, (m, a, b) => a + " 小时 " + b + " 分"); out = out.replace(/«\\s*([^»]{1,60}?)\\s*»/g, "「$1」"); out = out.replace(/(\\d+)\\s*s(?!\\w)/g, (m, a) => a + " 秒");' +
  (adjZh.length ? ' out = out.replace(/^(\\S+) (' + adjZh.join('|') + ')$/, (m, n, a) => a + " " + n);' : '') + ' }\n  ';
html = must(html,
  'out = out.replace(/^(\\S+) (wild|baleful|voracious|sinister|fierce|feral|gloomy|fearsome|insatiable|dark|rapacious|terrible)$/, (m, n, j) => j[0].toUpperCase() + j.slice(1) + " " + n);',
  zhHook + 'out = out.replace(/^(\\S+) (wild|baleful|voracious|sinister|fierce|feral|gloomy|fearsome|insatiable|dark|rapacious|terrible)$/, (m, n, j) => j[0].toUpperCase() + j.slice(1) + " " + n);',
  'tr zh hook');

// ---------- settings language row ----------
const langRow = '<div class="optSec">🌐 Langue / Language</div>\n' +
  '      <div class="opt"><span>🌐 Langue du jeu</span><span class="qualChips" id="langChips">' +
  '<button class="smallBtn" data-lang="fr">🇫🇷 FR</button> ' +
  '<button class="smallBtn" data-lang="en">🇬🇧 EN</button> ' +
  '<button class="smallBtn" data-lang="zh">🇨🇳 中文</button></span></div>\n      ';
html = must(html, '<div class="optSec">⚙️ Autre</div>', langRow + '<div class="optSec">⚙️ Autre</div>', 'settings lang row');
html = must(html,
  '$("langBtn").onclick = e => { e.stopPropagation(); setLang(LANG === "zh" ? "fr" : LANG === "en" ? "zh" : "en"); };',
  '$("langBtn").onclick = e => { e.stopPropagation(); setLang(LANG === "zh" ? "fr" : LANG === "en" ? "zh" : "en"); };\n' +
  '(function () { const chips = document.getElementById("langChips"); if (!chips) return; [...chips.querySelectorAll("[data-lang]")].forEach(b => { if (b.dataset.lang === LANG) b.style.boxShadow = "0 0 0 2px #8affc0 inset"; b.onclick = e => { e.stopPropagation(); if (b.dataset.lang !== LANG) setLang(b.dataset.lang); }; }); })();',
  'settings lang chips');

// ---------- CJK fonts ----------
html = must(html,
  'font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  'font-family: system-ui, -apple-system, "Segoe UI", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", Roboto, sans-serif',
  'body font');
const fontHits = html.split('px system-ui').length - 1;
html = html.split('px system-ui').join("px 'Microsoft YaHei', 'PingFang SC', system-ui");
console.log('canvas font patched:', fontHits);

// ---------- disable SW in localized build ----------
html = must(html,
  'if ("serviceWorker" in navigator && ONLINE) navigator.serviceWorker.register("sw.js")',
  'if (false && "serviceWorker" in navigator && ONLINE) navigator.serviceWorker.register("sw.js")',
  'sw register');


// ---------- deploy mode: community notices (online features) ----------
const DEPLOY = process.argv.includes('--deploy');
if (DEPLOY) {
  const OFFICIAL = 'https://brumeria.noxrynstudio.com/brumeria.html';
  const noticeHtml =
    '<div class="optSec">🌐 关于本汉化</div>' +
    '<div class="optCard" style="font-size:12px;line-height:1.75;color:#c9c2e0">' +
    '本页是<b>社区简体中文汉化版</b>，不是官方发行版。<br>' +
    '⚔️ 竞技场联机、🛡️ 公会、🏆 全球排行榜、☁️ 线上存档都要连作者的服务器，<b>汉化版不提供也不保证</b>这些功能。<br>' +
    '需要联机或官方存档，请到官方站游玩：' +
    '<a href="' + OFFICIAL + '" target="_blank" rel="noopener" style="color:#8affc0;font-weight:700">官方站 ↗</a><br>' +
    '汉化版的进度只存在本机浏览器里，和官方站的存档<b>互不相通</b>。<br>' +
    '翻译错漏欢迎反馈。' +
    '</div>';
  html = must(html, '<div class="page" id="pOpt">', '<div class="page" id="pOpt">' + noticeHtml, 'deploy notice in options');

  const bannerHtml = '<div id="zhNotice" style="margin:2px 12px 6px;padding:6px 10px;border-radius:10px;background:rgba(138,255,192,.10);border:1px solid rgba(138,255,192,.35);font-size:11px;line-height:1.5;color:#c8f7dd;text-align:center">' +
    '社区简体中文汉化版 · 联机 / 线上存档请到 <a href="' + OFFICIAL + '" target="_blank" rel="noopener" style="color:#8affc0">官方站</a></div>';
  html = must(html, '<div id="tsMenu">', bannerHtml + '<div id="tsMenu">', 'deploy banner');

  const warnJs = '/* deploy: online features are out of scope */\n' +
    'try { const OFF = "' + OFFICIAL + '";' +
    ' const warn = () => toast("🌐 汉化版不提供联机 / 线上存档，请到官方站游玩");' +
    ' ["clanBtn", "arenaBtn", "rankBtn"].forEach(id => { const b = document.getElementById(id); if (b) b.addEventListener("click", warn, true); });' +
    ' } catch (e) {}\n';
  html = must(html, 'setTimeout(() => checkUpdate(false), 4000);', warnJs + 'setTimeout(() => checkUpdate(false), 4000);', 'deploy warn js');
  console.log('deploy mode: notices injected');
}

// ---------- output ----------
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'brumeria.html'), html);
for (const f of fs.readdirSync(SRC)) {
  if (f === 'brumeria.html') continue;
  fs.copyFileSync(path.join(SRC, f), path.join(OUT, f));
}
console.log('wrote', path.join(OUT, 'brumeria.html'), fs.statSync(path.join(OUT, 'brumeria.html')).size, 'bytes');
console.log('zh entries:', Object.keys(zh).length, '| news literals:', hit);
