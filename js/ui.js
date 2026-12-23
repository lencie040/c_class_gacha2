// 画面の共通部品：絵のマス・人物カード・お知らせ・シート（下から出る紙）
export const $ = (q, p = document) => p.querySelector(q);
export const $$ = (q, p = document) => [...p.querySelectorAll(q)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const src = (c, big) => (c.i ? `thumbs/${c.i}${big ? '-l' : ''}.webp` : c.u || '');
export const preload = (c, big) => { const u = src(c, big); if (!u) return Promise.resolve(); const i = new Image(); i.src = u; return Promise.race([i.decode?.().catch(() => {}) ?? Promise.resolve(), new Promise(r => setTimeout(r, 3000))]); };
/* 絵のマス。絵がない子は、魔法陣にうかぶ漢字 */
export function face(c, { big = false, lazy = true, cls = '' } = {}) {
  const u = src(c, big);
  return `<span class="ph${u ? '' : ' no'}${c.c && u ? ' cut' : ''} ${cls}" style="--a:${esc(c.a)}">${u ? `<img src="${esc(u)}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async" draggable="false" data-k="${esc(c.k)}">` : `<b>${esc(c.k)}</b>`}</span>`;
}
document.addEventListener('error', e => { const i = e.target; if (i.matches?.('.ph img')) { const p = i.parentNode; p.classList.add('no'); p.classList.remove('cut'); i.replaceWith(node(`<b>${esc(i.dataset.k)}</b>`)); } }, true);
export const stars = s => `<span class="st s${s}" aria-label="★${s}">${'★'.repeat(s)}</span>`;
export function card(c, { own = true, tight = false, tag = '', sub = '', lazy = true } = {}) {
  return `<button class="pc s${c.s}${own ? '' : ' un'}${tight ? ' tight' : ''}" data-n="${c.n}">${face(c, { lazy })}<span class="pc-n">${esc(c.name)}</span>${stars(c.s)}${tag ? `<i class="pc-t">${tag}</i>` : ''}${sub}</button>`;
}
export const coin = n => `<i class="cn" aria-hidden="true"></i>${n}`;
/* ごほうびの小さな絵：コイン・覚醒の星・魔石・古代メダル・指名ゲージ・ギルドの経験値 */
export const GI = {
  coin: ['コイン', '<i class="cn" aria-hidden="true"></i>'], star: ['覚醒の星', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3 7 7.500.6-5.700 4.900 1.800 7.400L12 17.400l-6.600 4 1.800-7.400L1.500 9.100 9 8.500z" fill="#ff8fc0" stroke="#a53a78" stroke-width="1.300"/><path d="M12 5l1.700 4.400 4 .4-6.200 2.700z" fill="#fff" opacity=".7"/></svg>'],
  dust: ['魔石', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l6 6-1.500 12L12 22.500 7.500 19.500 6 7.500z" fill="#59b8ff" stroke="#1f5fa8" stroke-width="1.300"/><path d="M12 1.500l-1.500 7L12 22.500l1.500-14z" fill="#d6f0ff" opacity=".85"/></svg>'], medal: ['古代メダル', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d99a4e" stroke="#7a4515" stroke-width="1.300"/><circle cx="12" cy="12" r="7" fill="none" stroke="#ffe0a8" stroke-width="1.300"/><path d="M12 6.500l1.600 3.800 4 .3-3.100 2.600 1 4L12 15l-3.500 2.200 1-4-3.100-2.600 4-.3z" fill="#fff0c8"/></svg>'],
  wish: ['指名ゲージ', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.500C-2 12 4.500 2.500 12 7.500 19.500 2.500 26 12 12 21.500z" fill="#ff6a7e" stroke="#9c2340" stroke-width="1.300"/></svg>'], exp: ['ギルドの経験値', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l9 3v7q0 7.500-9 11-9-3.500-9-11v-7z" fill="#3f7fd0" stroke="#1b3f78" stroke-width="1.300"/><path d="M12 6v11M7.500 11.500h9" stroke="#ffe39a" stroke-width="2.200"/></svg>'],
};
export const gifts = (r, { name = false, no = [] } = {}) => `<span class="gifts">${Object.keys(GI).filter(k => r?.[k] && !no.includes(k)).map(k => `<span class="gv-${k}" title="${GI[k][0]}">${GI[k][1]}${name ? `<small>${GI[k][0]}</small>` : ''}<b>${name ? '+' : ''}${r[k]}</b></span>`).join('')}</span>`;
export const addUp = l => l.reduce((a, r) => { for (const k in r) if (typeof r[k] === 'number') a[k] = (a[k] || 0) + r[k]; return a; }, {});
export const icon = { // 線の絵文字がわりの小さな図
  gacha: '<svg viewBox="0 0 28 28"><circle class="f" cx="14" cy="11.500" r="8"/><path d="M14 3.500a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8 24.500h12M9.500 21l-1.500 3.500M18.500 21l1.500 3.500M14 7.500l1.200 2.800 2.800 1.200-2.800 1.200-1.200 2.800-1.200-2.800-2.800-1.200 2.800-1.200z"/></svg>',
  go: '<svg viewBox="0 0 28 28"><path d="M4.500 4.500l14 14M23.500 4.500l-14 14M14.500 21.500l6.500-6.500M7 15l6.500 6.500M19 19l4.500 4.500M9 19l-4.500 4.500M4.500 4.500l4 .8M23.500 4.500l-4 .8"/></svg>',
  task: '<svg viewBox="0 0 28 28"><path class="f" d="M6 5h16v19H6z"/><path d="M6 5h16v19H6zM10.500 3v4M17.500 3v4M10 12.500l1.500 1.500 2.500-3M10 18.500l1.500 1.500 2.500-3M16.500 12.500h2.500M16.500 18.500h2.500"/></svg>',
  maze: '<svg viewBox="0 0 28 28"><path class="f" d="M4 24V12a10 10 0 0 1 20 0v12z"/><path d="M4 24V12a10 10 0 0 1 20 0v12M8.500 24V12.500a5.500 5.500 0 0 1 11 0V24M3 24h22M12.500 24v-8a1.500 1.500 0 0 1 3 0v8"/></svg>',
  tower: '<svg viewBox="0 0 28 28"><path class="f" d="M9 24l1.500-14h7L19 24z"/><path d="M9 24l1.500-14h7L19 24M8.500 10h11M10 10V6.500h2V8h1.200V6.500h1.600V8H16V6.500h2V10M9.900 15h8.200M9.500 19.500h9M12.500 24v-2.500h3V24M4 21q3-2 4 0M20 20q3-2 5 0M14 6V2.500l3 1.200-3 1.200"/></svg>',
  raid: '<svg viewBox="0 0 28 28"><path class="f" d="M6 13q0-7 8-7t8 7v5l-3 1.500V23H9v-3.500L6 18z"/><path d="M6 13q0-7 8-7t8 7v5l-3 1.500V23H9v-3.500L6 18zM7 9Q2.500 8 3 2.500q2.500 3.500 6.500 4M21 9q4.500-1 4-6.500-2.500 3.500-6.500 4M10 13.500l3 1.500M18 13.500l-3 1.500M12 23v-2.500M16 23v-2.500"/></svg>',
  expd: '<svg viewBox="0 0 28 28"><path class="f" d="M4 17h20l-3 6H7z"/><path d="M4 17h20l-3 6H7zM14 17V3.500M14 5q8 1.500 7 9h-7M14 6.500q-6 1-7 7.500h7"/></svg>',
  bag: '<svg viewBox="0 0 28 28"><path class="f" d="M4 9.500h13q1 4 7 4-1 4-7 4.500l1.500 5h-9l1.500-5Q5 17 4 9.500z"/><path d="M4 9.500h13q1 4 7 4-1 4-7 4.500l1.500 5h-9l1.500-5Q5 17 4 9.500zM19 9l4-5M21 3l3 2.500"/></svg>',
  adv: '<svg viewBox="0 0 28 28"><path class="f" d="M3.500 7l7-2.500 7 2.500 7-2.500v17l-7 2.500-7-2.500-7 2.500z"/><path d="M3.500 7l7-2.500 7 2.500 7-2.500v17l-7 2.500-7-2.500-7 2.500zM10.500 4.500v4M10.500 13v8.500M17.500 7v5M17.500 17v7M6.500 13.500q4-4 7.500 0t7.500-1"/></svg>',
  album: '<svg viewBox="0 0 28 28"><path class="f" d="M5 4h4v20H5z"/><path d="M5 4h18v20H5zM9 4v20M16 7.500l1.500 3.500 3.500 1.500-3.500 1.500-1.500 3.500-1.500-3.500-3.500-1.500 3.500-1.500zM13 20.500h6"/></svg>',
  menu: '<svg viewBox="0 0 28 28"><path d="M6 8h16M6 14h16M6 20h16"/></svg>',
};
/* お知らせ */
export function toast(html, { ms = 2800, act, on } = {}) {
  const box = $('#toasts'), t = node(`<div class="toast" role="status"><span>${html}</span>${act ? `<button>${esc(act)}</button>` : ''}</div>`); while (box.children.length > 2) box.firstChild.remove(); box.append(t);
  const end = () => { t.classList.add('out'); setTimeout(() => t.remove(), 260); }; const k = setTimeout(end, ms); $('button', t)?.addEventListener('click', () => { clearTimeout(k); end(); on?.(); });
}
/* シート：重ねて開ける。戻るボタンでも閉じる */
const stack = [], later = []; let backs = 0;
function drop(s) { s.classList.add('out'); s.inert = true; s._close?.(); setTimeout(() => s.remove(), calm() ? 0 : 240); s._from?.focus?.({ preventScroll: true }); if (!stack.length) document.documentElement.classList.remove('lock'); }
export function sheet(html, { cls = '', label = '', onclose } = {}) {
  const s = node(`<div class="sheet ${cls}"><div class="sheet-bg"></div><div class="sheet-box" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1"><button class="x" aria-label="閉じる"><svg viewBox="0 0 20 20"><path d="M4 4l12 12M16 4L4 16"/></svg></button><div class="sheet-in">${html}</div></div></div>`);
  s._from = document.activeElement; s._close = onclose; stack.push(s); document.body.append(s); document.documentElement.classList.add('lock'); const push = () => history.pushState({ sheet: stack.length }, ''); if (backs) later.push(push); else push();
  s.addEventListener('click', e => { if (e.target.closest('.x') || e.target.classList.contains('sheet-bg')) shut(s); }); $('.sheet-box', s).focus({ preventScroll: true }); s.shut = () => shut(s); s.body = $('.sheet-in', s); return s;
}
export function shut(s) { const i = s ? stack.indexOf(s) : 0; if (i < 0 || !stack.length) return; const n = stack.length - i; for (const x of stack.splice(i).reverse()) drop(x); backs++; history.go(-n); }
addEventListener('popstate', e => { if (backs) { backs--; if (!backs) later.splice(0).forEach(f => f()); return; } const want = e.state?.sheet || 0; while (stack.length > want) drop(stack.pop()); });
addEventListener('keydown', e => {
  if (!stack.length) return; const s = stack.at(-1); if (e.key === 'Escape') { e.preventDefault(); shut(s); }
  if (e.key === 'Tab') { const f = $$('button:not([disabled]),input,select,textarea,a[href]', s).filter(x => x.offsetParent), a = document.activeElement; if (!f.length) return; if (e.shiftKey && (a === f[0] || !s.contains(a))) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
});
export const sheetOpen = () => stack.length > 0;
export function confirmSheet(title, text, yes, cls = '') { return new Promise(r => { let ok = false; const s = sheet(`<h2>${esc(title)}</h2><p class="lead">${text}</p><div class="row"><button class="btn w" data-x="0">もどる</button><button class="btn ${cls}" data-x="1">${esc(yes)}</button></div>`, { cls: 'small', label: title, onclose: () => r(ok) }); s.body.addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (b) { ok = b.dataset.x === '1'; s.shut(); } }); }); }
