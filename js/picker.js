// メンバーをえらぶ一覧（円卓・闘技場で使う）
import { $, esc, face, stars, sheet } from './ui.js';
export function pick(app, { title, sub = '', head = '', items, onpick, onhead }) {
  const { G, sfx } = app, gs = [...new Set(items.map(x => G.by.get(x.n).g))].sort((a, b) => a - b); let q = '', g = -1, shown = 0, list = [];
  const s = sheet(`<h2>${esc(title)}</h2>${sub ? `<p class="pk-sub">${sub}</p>` : ''}${head}${items.length > 14 ? `<div class="pk-f"><input class="inp" type="search" placeholder="名前でさがす" aria-label="名前でさがす"><div class="chips"><button class="chip" data-g="-1" aria-pressed="true">ぜんぶ</button>${gs.map(i => `<button class="chip" data-g="${i}" aria-pressed="false">${esc(G.groups[i].name)}</button>`).join('')}</div></div>` : ''}<div class="pk"></div>`, { cls: 'pick', label: title }), box = $('.pk', s.body);
  const more = () => { box.insertAdjacentHTML('beforeend', list.slice(shown, shown + 40).map(x => { const c = G.by.get(x.n); return `<button class="pk-i${x.dim ? ' dim' : ''}" data-n="${x.n}">${face(c, { shiny: G.showShiny(x.n), cls: 'sq' })}<span class="m"><b>${esc(c.name)}</b><small>${stars(c.s)}${x.sub || ''}</small></span><span class="r">${x.right || ''}</span></button>`; }).join('')); shown += 40; };
  const draw = () => { list = items.filter(x => { const c = G.by.get(x.n); return (g < 0 || c.g === g) && (!q || (c.name + c.yomi).includes(q)); }); shown = 0; box.innerHTML = list.length ? '' : '<p class="none">あてはまる子がいません</p>'; more(); };
  draw(); s.body.addEventListener('scroll', () => { if (shown < list.length && s.body.scrollTop + s.body.clientHeight > s.body.scrollHeight - 500) more(); });
  s.body.addEventListener('input', e => { q = e.target.value.trim(); draw(); });
  s.body.addEventListener('click', e => { const c = e.target.closest('.chip'), i = e.target.closest('.pk-i'), h = e.target.closest('[data-h]'); if (c) { g = +c.dataset.g; for (const b of s.body.querySelectorAll('.chip')) b.setAttribute('aria-pressed', b === c); draw(); } if (i) { sfx.tap(); s.shut(); onpick(+i.dataset.n); } if (h) { sfx.tap(); onhead?.(h.dataset.h, s); } });
  return s;
}
