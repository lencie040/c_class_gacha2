// 画面の共通部品：絵のマス・写真カード・お知らせ・シート（下から出る紙）
export const $ = (q, p = document) => p.querySelector(q);
export const $$ = (q, p = document) => [...p.querySelectorAll(q)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const node = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const src = (c, big, shiny) => { const x = shiny && (c.x?.i || c.x?.u) ? c.x : c; return x.i ? `thumbs/${x.i}${big ? '-l' : ''}.webp` : x.u || ''; };
export const preload = (c, big, shiny) => { const u = src(c, big, shiny); if (!u) return Promise.resolve(); const i = new Image(); i.src = u; return Promise.race([i.decode?.().catch(() => {}) ?? Promise.resolve(), new Promise(r => setTimeout(r, 3000))]); };
/* 絵のマス。絵がない子は、黒板に書いた漢字 */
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
  gacha: '<svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="10.5"/><path d="M3.6 13.2c3 1.6 6.6 2.3 10.4 2.3s7.400-.7 10.400-2.300"/><path class="f" d="M3.700 15.300A10.500 10.500 0 0 0 24.300 15.300c-3 1.500-6.600 2.200-10.300 2.200s-7.300-.7-10.300-2.200z"/></svg>',
  class: '<svg viewBox="0 0 28 28"><path class="f" d="M4 5h20v5H4z"/><path d="M4 5h20v5H4zM4 15h5v4H4zM11.500 15h5v4h-5zM19 15h5v4h-5zM5.500 22.500h2M13 22.500h2M20.500 22.500h2"/></svg>',
  match: '<svg viewBox="0 0 28 28"><path class="f" d="M7 4.500l15 5.500-15 5.500z"/><path d="M7 3v22M7 4.500l15 5.500-15 5.500"/></svg>',
  adv: '<svg viewBox="0 0 28 28"><path class="f" d="M14 3.500l9 3v7c0 5.500-3.700 9-9 11-5.300-2-9-5.500-9-11v-7z"/><path d="M14 3.500l9 3v7c0 5.500-3.700 9-9 11-5.300-2-9-5.500-9-11v-7zM10 18l7.500-8.500M9.500 13.500l5 4.500"/></svg>',
  album: '<svg viewBox="0 0 28 28"><path class="f" d="M5 4h4v20H5z"/><path d="M5 4h18v20H5zM9 4v20M13 9h6v6h-6zM13 18.500h6"/></svg>',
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
