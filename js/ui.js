// 画面の共通部品：絵のマス・人物カード・お知らせ・シート（下から出る紙）
export const $ = (q, p = document) => p.querySelector(q);
export const $$ = (q, p = document) => [...p.querySelectorAll(q)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const src = (c, big, shiny) => { const x = shiny && (c.x?.i || c.x?.u) ? c.x : c; return x.i ? `thumbs/${x.i}${big ? '-l' : ''}.webp` : x.u || ''; };
export const preload = (c, big, shiny) => { const u = src(c, big, shiny); if (!u) return Promise.resolve(); const i = new Image(); i.src = u; return Promise.race([i.decode?.().catch(() => {}) ?? Promise.resolve(), new Promise(r => setTimeout(r, 3000))]); };
/* 絵のマス。絵がない子は、魔法陣にうかぶ漢字 */
export function face(c, { big = false, shiny = false, lazy = true, cls = '' } = {}) {
  const u = src(c, big, shiny), holo = shiny ? ` holo${c.x?.i || c.x?.u ? ' own' : ''}` : '';
  return `<span class="ph${u ? '' : ' no'}${c.c && u ? ' cut' : ''}${holo} ${cls}" style="--a:${esc(c.a)}">${u ? `<img src="${esc(u)}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async" draggable="false" data-k="${esc(c.k)}">` : `<b>${esc(c.k)}</b>`}</span>`;
}
document.addEventListener('error', e => { const i = e.target; if (i.matches?.('.ph img')) { const p = i.parentNode; p.classList.add('no'); p.classList.remove('cut'); i.replaceWith(node(`<b>${esc(i.dataset.k)}</b>`)); } }, true);
export const stars = s => `<span class="st s${s}" aria-label="★${s}">${'★'.repeat(s)}</span>`;
export function card(c, { own = true, shiny = false, tag = '', sub = '', lazy = true } = {}) {
  return `<button class="pc s${c.s}${own ? '' : ' un'}" data-n="${c.n}">${face(c, { shiny, lazy })}<span class="pc-n">${esc(c.name)}</span>${stars(c.s)}${tag ? `<i class="pc-t">${tag}</i>` : ''}${sub}</button>`;
}
export const coin = n => `<i class="cn" aria-hidden="true"></i>${n}`;
export const icon = { // 線の絵文字がわりの小さな図
  gacha: '<svg viewBox="0 0 28 28"><circle class="f" cx="14" cy="11.500" r="8"/><path d="M14 3.500a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8 24.500h12M9.500 21l-1.500 3.500M18.500 21l1.500 3.500M14 7.500l1.200 2.800 2.800 1.200-2.800 1.200-1.200 2.800-1.200-2.800-2.800-1.200 2.800-1.200z"/></svg>',
  class: '<svg viewBox="0 0 28 28"><path class="f" d="M5 24V11h3.500v3h3.700v-3h3.600v3h3.700v-3H23v13z"/><path d="M5 24V11h3.500v3h3.700v-3h3.600v3h3.700v-3H23v13zM11.500 24v-4a2.500 2.500 0 0 1 5 0v4M14 11V3.500l5 2-5 2"/></svg>',
  match: '<svg viewBox="0 0 28 28"><path d="M4.500 4.500l14 14M23.500 4.500l-14 14M14.500 21.500l6.500-6.500M7 15l6.500 6.500M19 19l4.500 4.500M9 19l-4.500 4.500M4.500 4.500l4 .8M23.500 4.500l-4 .8"/></svg>',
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
