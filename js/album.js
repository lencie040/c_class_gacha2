// 図鑑：全キャラの一覧。だれを指名するかもここでえらぶ
import { $, $$, esc, card } from './ui.js';
import { kana } from './game.js';
export function mount(root, app) {
  const { G, sfx } = app, f = { g: -1, s: 0, own: 'all', sort: 'no', q: '' }; let list = [], shown = 0, wish = false;
  root.innerHTML = `<div class="al"><header class="al-h"><h1>図鑑</h1><p class="al-n"></p><span class="bar"><i></i></span></header><p class="al-w" hidden>会いたい子をえらんで「指名する」を押してください</p>
  <div class="al-f"><input class="inp" type="search" placeholder="名前・読みでさがす" aria-label="名前・読みでさがす"><div class="chips gr"><button class="chip" data-g="-1">ぜんぶ</button>${G.groups.map((g, i) => `<button class="chip" data-g="${i}" style="--c:${esc(g.color)}">${esc(g.name)}</button>`).join('')}</div>
  <div class="al-r"><div class="chips ss">${[5, 4, 3, 2, 1].map(s => `<button class="chip" data-s="${s}" aria-label="★${s}だけ">★${s}</button>`).join('')}</div><select data-k="own" aria-label="しぼりこみ"><option value="all">みんな</option><option value="own">会った子</option><option value="not">まだの子</option><option value="fresh">新着</option><option value="tight">きずなの証</option></select><select data-k="sort" aria-label="ならび順"><option value="no">番号順</option><option value="star">★が高い順</option><option value="kana">五十音順</option><option value="bond">なかよし順</option><option value="seq">来た順</option></select></div></div>
  <p class="al-c"></p><div class="al-g"></div><i class="al-e"></i></div>`;
  const grid = $('.al-g', root), key = new Map(G.chars.map(c => [c.n, kana(c.yomi || c.name)]));
  const SORT = { no: (a, b) => a.g - b.g || a.no.localeCompare(b.no, 'ja', { numeric: true }), star: (a, b) => b.s - a.s || a.g - b.g, kana: (a, b) => key.get(a.n).localeCompare(key.get(b.n), 'ja'), bond: (a, b) => G.bond(b.n) - G.bond(a.n) || G.has(b.n) - G.has(a.n), seq: (a, b) => (G.seatNo(a.n) || 1e6) - (G.seatNo(b.n) || 1e6) };
  const fresh = c => (c.d && Date.now() - Date.parse(c.d) < 21 * 864e5), cell = c => { const own = G.has(c.n), w = G.S.wish?.n === c.n; return card(c, { own, tight: G.tight(c.n), tag: w ? '指名中' : !own && fresh(c) ? '新着' : '', sub: own ? `<span class="lv" aria-label="なかよし度 ${G.bond(c.n)}"><i style="--v:${G.bond(c.n)}%"></i></span>` : '' }); };
  const more = () => { if (shown < list.length) { grid.insertAdjacentHTML('beforeend', list.slice(shown, shown + 48).map(cell).join('')); shown += 48; } };
  function draw() {
    const q = f.q, k = kana(q), test = { all: () => 1, own: c => G.has(c.n), not: c => !G.has(c.n), fresh, tight: c => G.tight(c.n) }[f.own];
    list = G.chars.filter(c => (f.g < 0 || c.g === f.g) && (!f.s || c.s === f.s) && test(c) && (!q || c.name.includes(q) || key.get(c.n).includes(k) || (c.t || []).some(t => t.includes(q)))).sort(SORT[f.sort]);
    shown = 0; grid.innerHTML = list.length ? '' : '<p class="none">あてはまる子がいません</p>'; more(); const base = G.chars.filter(c => f.g < 0 || c.g === f.g), n = base.filter(c => G.has(c.n)).length; $('.al-n', root).innerHTML = `${f.g < 0 ? '' : esc(G.groups[f.g].name) + ' '}<b>${n}</b> / ${base.length}人<small>きずなの証 <b>${base.filter(c => G.tight(c.n)).length}</b></small>`; $('.al-h .bar i', root).style.setProperty('--v', n / base.length * 100 + '%'); $('.al-c', root).textContent = `${list.length}人`;
    for (const b of $$('[data-g]', root)) b.setAttribute('aria-pressed', +b.dataset.g === f.g); for (const b of $$('[data-s]', root)) b.setAttribute('aria-pressed', +b.dataset.s === f.s); for (const s of $$('select', root)) s.value = f[s.dataset.k]; $('.al-w', root).hidden = !wish;
  }
  let t; root.addEventListener('input', e => { if (e.target.type === 'search') { clearTimeout(t); t = setTimeout(() => { f.q = e.target.value.trim(); draw(); }, 160); } });
  root.addEventListener('change', e => { if (e.target.dataset.k) { f[e.target.dataset.k] = e.target.value; draw(); } });
  root.addEventListener('click', e => { const g = e.target.closest('[data-g]'), s = e.target.closest('[data-s]'), p = e.target.closest('.pc'); if (g) { sfx.tap(); f.g = +g.dataset.g; draw(); } else if (s) { sfx.tap(); f.s = f.s === +s.dataset.s ? 0 : +s.dataset.s; draw(); } else if (p) { sfx.tap(); app.openStudent(+p.dataset.n, { list: list.map(c => c.n) }); } });
  new IntersectionObserver(l => { if (l[0].isIntersecting) more(); }, { rootMargin: '900px' }).observe($('.al-e', root));
  G.on(() => { if (app.tab === 'album') for (const el of $$('.pc', grid)) { const n = +el.dataset.n, h = cell(G.by.get(n)); if (el.outerHTML !== h && (el.classList.contains('un') === G.has(n) || !!$('.pc-t', el) !== (G.S.wish?.n === n) || G.tight(n))) el.outerHTML = h; } });
  return { show(a) { wish = !!a?.wish; if (a?.fresh) Object.assign(f, { own: 'fresh', g: -1, s: 0, q: '' }); else if (a?.wish) Object.assign(f, { own: 'not', sort: 'star' }); draw(); } };
}
