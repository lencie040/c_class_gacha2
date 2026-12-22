// 各グループのキャラデータと絵を集めて、サイトが読む形にまとめる（GitHub Actions が3時間ごとに実行）
//   npm install --no-save sharp && node scripts/update.mjs      （--images-all：絵を全部確認し直す）
//   手元で作り直すとき: RAW_DIR=保存先 node scripts/update.mjs --offline （前に取った元データを使う。RAW_DIR はリポジトリの外に置く）
// 出力: data/chars.json（一覧）, data/info.json（プロフィール）, data/ids.json（番号の台帳）, data/images.json（絵の台帳）, thumbs/*.webp
import fs from 'node:fs';
import sharp from 'sharp';
import { sources, HIDE, STAR_SHARE, STAR_BUDGET } from './sources.mjs';

const has = f => process.argv.includes(f), OFFLINE = has('--offline'), CACHE = process.env.RAW_DIR || '';
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
fs.mkdirSync('data', { recursive: true }); fs.mkdirSync('thumbs', { recursive: true });
const before = readJSON('data/chars.json', { groups: [], chars: [] }), beforeInfo = readJSON('data/info.json', {});
let failed = 0;

/* ---------- 取得 ---------- */
async function get(url, opt = {}) { return fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(60000), ...opt }); }
const enc = p => p.split('/').map(encodeURIComponent).join('/');
async function grab(s) { // 取れなければ null（前回まとめたデータをそのまま使う）。元データの中身はリポジトリに保存しない
  const file = CACHE && `${CACHE}/${s.id}.json`; if (OFFLINE) return file ? readJSON(file, null) : null; let got = null;
  for (const f of s.fetch) try {
    const r = await get(f.url), text = await r.text(); if (r.ok && text.includes(f.check)) { got = { format: f.format, text }; break; }
  } catch { /* 次の取得先へ */ }
  if (!got) { console.error(`${s.id}: 取得できず。前回のデータを使います`); return null; }
  if (s.illust) try {
    const r = await get(`https://api.github.com/repos/${s.illust.repo}/contents/${enc(s.illust.path)}?ref=${s.illust.branch}`, { headers: { Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN && { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) } });
    const j = r.status === 404 ? [] : await r.json(); if (!Array.isArray(j)) throw new Error('HTTP ' + r.status); got.illust = j.filter(x => x.type === 'file').map(x => x.name).sort();
  } catch (e) { console.error(`${s.id}: 絵の一覧が取れず（${e.message}）。前回のデータを使います`); return null; }
  if (file) fs.writeFileSync(file, JSON.stringify(got)); return got;
}

/* ---------- 読み取り ---------- */
function csv(text) {
  const rows = []; let row = [], f = '', q = false; text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const table = (head, rows) => rows.map(r => { const o = {}; head.forEach((h, i) => { h = String(h ?? '').trim(); if (h && !(h in o)) o[h] = String(r[i] ?? '').trim(); }); return o; });
const strs = o => { for (const k in o) o[k] = String(o[k] ?? '').trim(); return o; };
function rowsOf({ format, text }) {
  if (format === 'csv') { const r = csv(text); return table(r[0] || [], r.slice(1)); }
  if (format === 'polaris') return JSON.parse(text.slice(text.indexOf('['), text.lastIndexOf(']') + 1)).map(c => strs({
    番号: c.no, 名前: c.name, 読み: c.kana, 誕生日: c.birth, 画像URL: c.art ? new URL(c.art, 'https://polaris.goyoota.workers.dev/').href : '', ひとこと: c.quote, 説明: c.bio, 色: c.color, テーマソング: c.track,
    ...Object.fromEntries(['体力', 'パワー', 'カリスマ', '行動力', '頭脳'].map((k, i) => [k, c.stats?.[i]])) }));
  const j = JSON.parse(text);
  if (format === 'gas-table') { const t = j.data?.members || j.members || j; return table(t.cols || [], t.rows || []); }
  const lead = new Set((j.generations || []).filter(g => g.leader).map(g => g.ki + '|' + g.leader));
  return (j.characters || []).map(c => strs({
    番号: c.no, 期: c.ki ? c.ki + '期' : '', 所属: c.team, 名前: c.name, 読み: c.yomi, 登場: c.added, 誕生日: c.month ? `${c.month}月${c.day}日` : '', 身長: c.height,
    リーダー: lead.has(c.ki + '|' + c.name) ? '1' : '', IQ: c.iq, 合計能力値: c.total, 画像URL: c.image, ひとこと: c.hitokoto, 説明: c.description,
    ...Object.fromEntries(['体力', 'パワー', 'ガード', 'コミュ力', '学力'].map((k, i) => [k, c.stats?.[i]])) }));
}
const num = v => { const s = String(v ?? '').normalize('NFKC').replace(/,/g, '').trim(); return s === '' || s === '-' ? NaN : Number(s); };

/* ---------- 絵の場所 ---------- */
const EXT = { png: 0, webp: 1, jpg: 2, jpeg: 2, gif: 3 };
function illustMap(s, names) {
  const m = new Map();
  for (const n of names || []) { const x = n.match(/^(.+)\.(\w+)$/); if (!x || !(x[2].toLowerCase() in EXT) || /_\d+$/.test(x[1])) continue; const p = EXT[x[2].toLowerCase()]; if (!m.has(x[1]) || p < m.get(x[1]).p) m.set(x[1], { n, p }); }
  return keys => { for (const k of keys) if (m.has(k)) return `https://raw.githubusercontent.com/${s.illust.repo}/${s.illust.branch}/${enc(s.illust.path)}/${encodeURIComponent(m.get(k).n)}`; return ''; };
}
function imgUrl(u) {
  u = String(u || '').trim(); const h = u.match(/^=?\s*(?:HYPERLINK|IMAGE)\(\s*"([^"]+)"/i); if (h) u = h[1];
  let m = u.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/(?:blob|raw)\/(.+?)(?:\?.*)?$/i); if (m) return `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}`;
  m = u.match(/(?:drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=|thumbnail\?(?:.*&)?id=)|googleusercontent\.com\/d\/)([\w-]{10,})/i); if (m) return `https://lh3.googleusercontent.com/d/${m[1]}=w1000`;
  if (/^https?:\/\/(?:www\.)?dropbox\.com\//i.test(u)) return u.replace(/([?&])dl=0/, '$1raw=1');
  return /^https?:\/\//i.test(u) ? u : '';
}

/* ---------- キャラにまとめる ---------- */
const cell = (row, c, sep = '') => [].concat(c || []).map(k => row[k] || '').filter(x => x && x !== '-').join(sep);
const COLOR = { 赤: '#e5483a', 橙: '#f08a2c', 黄: '#f2c230', 緑: '#4aa860', 青: '#3b8fd0', 水: '#5cc3e8', 紫: '#8f6be0', 桃: '#f083ac', 茶: '#a8703e', 白: '#d9dce2', 黒: '#4b4a55', 灰: '#9a9ca6', 金: '#d8a52a', 銀: '#aab4c0' };
const wordColor = w => { if (/^#[0-9a-f]{6}$/i.test(w)) return w.toLowerCase(); for (const ch of [...String(w || '')].reverse()) if (COLOR[ch]) return COLOR[ch]; return ''; };
function build(s, raw) {
  const find = s.illust ? illustMap(s, raw.illust) : () => '', C = s.cols, seen = new Set(), list = [], shiny = new Map();
  let i = 0;
  for (const row of rowsOf(raw)) {
    const name = row[C.name]?.replace(/　/g, ' ').trim(); if (!name) continue; i++;
    let no = row[C.no] || String(i);
    if (s.exclude?.some(re => re.test(no))) continue;
    const st = s.stats.map(k => { const v = [].concat(k).map(x => num(row[x])); return v.reduce((a, b) => a + b, 0) / v.length; });
    const pad = /^\d+$/.test(no) ? [2, 3, 4].map(w => no.padStart(w, '0')) : [];
    const img = imgUrl(row[C.img]) || find([no, name, ...pad]);
    if (s.shiny && no.endsWith(s.shiny)) { shiny.set(no.slice(0, -s.shiny.length), { name: name.split(s.shiny).join('').trim(), img }); continue; }
    if (!st.every(Number.isFinite) || !st.some(v => v > 0)) continue;
    while (seen.has(no)) no += '_'; seen.add(no);
    const rank = s.rankStar ? parseInt(row[C.rank]?.normalize('NFKC').match(/\d+/)?.[0] || 0, 10) : 0;
    let star = s.rankStar ? s.rankStar(rank) : s.rankStarName ? s.rankStarName[row[C.rank]?.normalize('NFKC').toUpperCase()] || 0 : 0;
    if (s.rankStar && !star) continue;
    let total = num(row[C.total]); const rawSt = s.raw.map(k => num(row[k]));
    if (!Number.isFinite(total)) total = rawSt.reduce((a, b) => a + b, 0);
    const parts = name.split(/\s+/), info = s.info.map(([l, c, sep, unit]) => [l, cell(row, c, sep)]).filter(x => x[1]).map(([l, v]) => [l, l === '身長' && /^[\d.]+$/.test(v) ? v + 'cm' : v]);
    if (s.rankLabel && s.rankLabel[rank]) info.unshift(['ランク', s.rankLabel[rank]]); else if (s.rankStarName && row[C.rank]) info.unshift(['ランク', row[C.rank]]);
    list.push({ id: s.id + ':' + no, no, name, yomi: (row[C.yomi] || '').replace(/　/g, ' ').trim(), star, lead: row['リーダー'] === '1', st, total, kanji: (C.kanji && row[C.kanji]) || (parts[1] || parts[0]).charAt(0),
      color: wordColor(row[C.color]), img, tags: [...new Set((s.tags || []).flatMap(k => (row[k] || '').split(s.tagSplit || /\n/)).map(x => x.trim()).filter(x => x && x !== '-'))].slice(0, 3),
      month: parseInt((row[C.birthday] || '').normalize('NFKC').match(/(\d+)\s*[月/]/)?.[1] || 0, 10), info, rawSt: s.raw.map((k, j) => [k, rawSt[j]]), totalLabel: s.totalLabel });
  }
  // ★：ランクが無いグループは順位で決める
  const sorted = [...list].sort((a, b) => b.total - a.total);
  sorted.forEach((c, r) => {
    if (!c.star) { let acc = 0; for (const [k, w] of STAR_SHARE) { acc += w; c.star = k; if ((r + .5) / list.length <= acc) break; } }
    if (c.lead && s.leaderStar) c.star = Math.max(c.star, s.leaderStar);
    if (s.star?.[c.name]) c.star = s.star[c.name];
  });
  // 能力：グループの平均と比べた「得意・不得意の形」を、★ごとの合計に配る
  const mean = s.stats.map((_, k) => (list.length >= 20 ? list.reduce((a, c) => a + c.st[k], 0) / list.length : (s.statMax || 100) * .6));
  for (const c of list) {
    const same = sorted.filter(x => x.star === c.star), pos = same.length > 1 ? 1 - same.indexOf(c) / (same.length - 1) : .5;
    const w = c.st.map((v, k) => Math.max(.12, v / (mean[k] || 1)) ** .85); let left = STAR_BUDGET[c.star] * (1 + pos * .06), free = w.map((_, k) => k); c.p = Array(6).fill(0);
    for (let t = 0; t < 4 && free.length; t++) { const sum = free.reduce((a, k) => a + w[k], 0), over = free.filter(k => left * w[k] / sum > 125 || left * w[k] / sum < 10); if (!over.length || t === 3) { free.forEach(k => { c.p[k] = left * w[k] / sum; }); break; }
      for (const k of over) { c.p[k] = left * w[k] / sum > 125 ? 125 : 10; } left -= over.reduce((a, k) => a + c.p[k], 0); free = free.filter(k => !over.includes(k)); }
    c.p = c.p.map(v => Math.round(Math.min(125, Math.max(10, v))));
    const sh = shiny.get(c.no); if (sh) c.shiny = sh;
  }
  for (const c of list) if (HIDE.includes(c.id + '#')) { c.img = ''; if (c.shiny) c.shiny.img = ''; }
  return list.filter(c => !HIDE.includes(c.id));
}

/* ---------- 絵：余白を切って、大小2つの webp にする ---------- */
export function urlKey(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const hex = c => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
async function analyze(buf) { // 切り抜き絵か／目立つ色
  const { data, info } = await sharp(buf).ensureAlpha().resize(48, 48, { fit: 'fill' }).raw().toBuffer({ resolveWithObject: true }); const W = info.width, px = (x, y) => data.subarray((y * W + x) * 4, (y * W + x) * 4 + 4);
  let clear = 0, edge = 0; for (let i = 0; i < W; i++) for (const [x, y] of [[i, 0], [0, i], [W - 1, i]]) { edge++; if (px(x, y)[3] < 40) clear++; }
  const bins = Array.from({ length: 18 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < W * W; i++) { const [r, g, b, a] = data.subarray(i * 4, i * 4 + 4); if (a < 128) continue; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 36 || mx < 60) continue; let h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; const skin = h < 1 && d / mx < .45 ? .15 : 1, w = d / 255 * (mx / 255) * skin, B = bins[Math.floor(h * 3) % 18]; B[0] += r * w; B[1] += g * w; B[2] += b * w; B[3] += w; }
  const best = bins.reduce((a, b) => (b[3] > a[3] ? b : a)); return { cut: clear / edge > .6, color: best[3] > 2 ? hex(best.slice(0, 3).map(v => v / best[3])) : '' };
}
async function images(urls, kept) {
  const book = readJSON('data/images.json', {}), slot = Math.floor(Date.now() / 36e5 / 3) % 8; let made = 0, ng = 0;
  const files = k => [`thumbs/${k}-${book[k].v}.webp`, `thumbs/${k}-${book[k].v}-l.webp`], rm = k => { if (book[k]) for (const f of files(k)) fs.rmSync(f, { force: true }); };
  const q = [...urls].filter(u => { const k = urlKey(u); return !OFFLINE && (has('--images-all') || !book[k] || files(k).some(f => !fs.existsSync(f)) || parseInt(k.slice(-4), 36) % 8 === slot); }), n = q.length;
  await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) {
    const u = q.shift(), k = urlKey(u), slow = u.includes('googleusercontent');
    for (let t = 0; t < 3; t++) try {
      if (slow) await new Promise(r => setTimeout(r, 300 + t * 4000));
      if (book[k] && t === 0 && files(k).every(f => fs.existsSync(f))) { const h = await get(u, { method: 'HEAD', headers: { 'accept-encoding': 'identity' } }), len = Number(h.headers.get('content-length')); if (h.ok && len && len.toString(36) === book[k].v) break; }
      const r = await get(u, { headers: { 'accept-encoding': 'identity' } }); if (!r.ok) throw new Error('HTTP ' + r.status);
      const src = Buffer.from(await r.arrayBuffer()), v = src.length.toString(36); if (book[k]?.v === v && files(k).every(f => fs.existsSync(f))) break;
      let img = await sharp(src).rotate().toBuffer(); const a = await analyze(img); if (a.cut) img = await sharp(img).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 }).toBuffer().catch(() => img);
      const m = await sharp(img).metadata(); rm(k); book[k] = { v, r: +(m.width / m.height).toFixed(3), ...(a.cut && { c: 1 }), ...(a.color && { a: a.color }) };
      await sharp(img).resize({ width: 360, height: 480, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 88, effort: 5 }).toFile(files(k)[0]);
      await sharp(img).resize({ width: 900, height: 1100, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 88, effort: 5 }).toFile(files(k)[1]); made++; break;
    } catch (e) { if (t === 2) { ng++; console.error(`絵の失敗: ${u.slice(0, 90)} ${e.message}`); } else await new Promise(r => setTimeout(r, 1500)); }
  } }));
  { const keep = new Set([...[...urls].map(urlKey), ...kept]); for (const k of Object.keys(book)) if (!keep.has(k)) { rm(k); delete book[k]; } }
  fs.writeFileSync('data/images.json', '{\n' + Object.keys(book).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(book[k])).join(',\n') + '\n}\n');
  console.log(`絵 ${urls.size}枚（確認 ${n}・作成 ${made}・失敗 ${ng}）`); return book;
}

/* ---------- 全体 ---------- */
const all = [], kept = [];
for (const [g, s] of sources.entries()) {
  const raw = await grab(s), l = raw ? build(s, raw) : [], old = before.chars.filter(c => before.groups[c.g]?.id === s.id);
  if (!l.length || l.length < old.length * .7) { if (old.length || raw) { console.error(`${s.id}: ${l.length}人。前回の${old.length}人をそのまま使います`); failed++; } kept.push(...old.map(c => ({ ...c, g }))); continue; } // 急に減ったときは取りこぼしとみなす
  l.forEach(c => { c.g = g; }); all.push(...l); console.log(`${s.id}: ${l.length}人`);
}
if (all.length + kept.length < 500) throw new Error('キャラが少なすぎるので中止（取得先の形式が変わった可能性）');
const book = await images(new Set(all.flatMap(c => [c.img, c.shiny?.img]).filter(Boolean)), kept.flatMap(c => [c.i, c.x?.i]).filter(Boolean).map(i => i.split('-')[0]));
// 番号の台帳：一度つけた番号は変えない（セーブデータがこの番号で覚えているため）
const ids = readJSON('data/ids.json', { ids: [], added: {} }), at = new Map(ids.ids.map((x, i) => [x, i])), first = !ids.ids.length;
for (const c of all) { if (!at.has(c.id)) { at.set(c.id, ids.ids.length); ids.ids.push(c.id); if (!first) ids.added[c.id] = today; } c.n = at.get(c.id); }
fs.writeFileSync('data/ids.json', JSON.stringify(ids).replace(/","/g, '",\n"') + '\n');
const pic = u => { const b = u && book[urlKey(u)]; return b ? { i: `${urlKey(u)}-${b.v}`, r: b.r, ...(b.c && { c: 1 }) } : u ? { u } : {}; };
const chars = all.map(c => { const b = c.img && book[urlKey(c.img)]; return { n: c.n, g: c.g, no: c.no, name: c.name, yomi: c.yomi, s: c.star, k: c.kanji, a: b?.a || c.color || sources[c.g].color, p: c.p, ...pic(c.img), ...(c.tags.length && { t: c.tags }), ...(c.month && { m: c.month }), ...(ids.added[c.id] && { d: ids.added[c.id] }),
  ...(c.shiny && { x: { name: c.shiny.name, ...pic(c.shiny.img) } }) }; });
const out = (f, v) => { if (JSON.stringify(readJSON(f, null)) !== JSON.stringify(v)) fs.writeFileSync(f, JSON.stringify(v).replace(/\},\{/g, '},\n{') + '\n'); };
chars.push(...kept); chars.sort((a, b) => a.g - b.g);
out('data/chars.json', { groups: sources.map(({ id, name, color, site }) => ({ id, name, color, site })), chars });
out('data/info.json', Object.fromEntries([...all.map(c => [c.n, { f: c.info, r: c.rawSt, l: c.totalLabel, v: c.total }]), ...kept.map(c => [c.n, beforeInfo[c.n]]).filter(x => x[1])]));
console.log(`合計 ${chars.length}人 / ★5〜1: ${[5, 4, 3, 2, 1].map(s => chars.filter(c => c.s === s).length).join(' ')} / 絵あり ${chars.filter(c => c.i || c.u).length} / 切り抜き ${chars.filter(c => c.c).length}`);
if (failed) console.error(`取得に失敗した所が ${failed} か所ありました`);
