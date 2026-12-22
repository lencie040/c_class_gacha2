// 育成の書（1人ずつの成長）と、冒険に出る子をえらぶ一覧
import { $, $$, esc, face, stars, sheet, toast } from '../ui.js';
import { ADV, POWERS, ROLES, TIERS, tierOf, moves } from './rules.js';
import { state, growOf, suggest, lvTag, pips } from './save.js';
const nf = n => Math.round(n).toLocaleString('ja-JP');
export function openNote(app, n, { party, change, list } = {}) {
  const { G, sfx } = app, s = sheet('', { cls: 'note-g', label: '育成の書' }); let inf = null;
  const draw = () => {
    const g = growOf(G, n), { c, R, E, P } = g, A = state(G), at = A.p.indexOf(n), mv = moves(c, inf || undefined), i = list ? list.indexOf(n) : -1;
    s.body.innerHTML = `<div class="gn-h" style="--c:${R.c}"><span class="gn-f${g.plus >= ADV.plus ? ' max' : ''}">${face(c, { big: true, shiny: G.showShiny(n), lazy: false })}</span><div><h2>${esc(c.name)}</h2><p>${stars(c.s)}</p><p class="gn-t"><span class="mag" style="--c:${R.c}">${R.k}</span><span class="mag" style="--c:${E.c}">${E.k}</span>${at === 0 ? '<span class="mag" style="--c:#e83e6b">推し</span>' : ''}</p><p class="gn-x">${esc(R.txt)}</p></div></div>
    <div class="gn-lv t${tierOf(g.lv)}"><b>Lv<em>${g.lv}</em></b><span class="bar"><i style="--v:${g.k * 100}%"></i></span><small>${g.lv >= ADV.cap ? '最大レベルです' : `つぎまで ${nf(g.need - g.now)}　・　Lv${[10, 20, 30, 40, 50][tierOf(g.lv)]}で台座が${TIERS[tierOf(g.lv) + 1][0]}に`}</small></div>
    <div class="gn-pl"><b>${g.plus}<i>凸</i></b>${pips(g.plus)}<small>${g.plus >= ADV.plus ? `最大です。全ステータス <b>+${Math.round(ADV.plusRate * ADV.plus * 100)}%</b>` : `ガチャで同じ子が来ると1つ上がり、全ステータスが${ADV.plusRate * 100}%ずつ上がります${g.plus ? `（いま <b>+${Math.round(g.plus * ADV.plusRate * 100)}%</b>）` : ''}`}</small></div>
    <dl class="gn-p">${P.map((v, k) => `<div><dt>${POWERS[k]}</dt><dd>${nf(v)}</dd></div>`).join('')}</dl>
    <ul class="gn-s">${mv.map((m, k) => `<li class="${g.lv >= m.lv ? '' : 'no'}"><i style="--c:${k === 2 ? '#e83e6b' : R.c}">${k === 2 ? '必殺' : '技' + (k + 1)}</i><div><b>${esc(m.name)}<em>${g.lv >= m.lv ? (k < 2 ? `${m.cd}秒ごと` : 'ゲージ満タンで') : `Lv${m.lv}でおぼえる`}</em></b><small>${esc(m.d)}</small></div></li>`).join('')}</ul>
    <p class="gn-r">いっしょにたおした数 <b>${nf(g.rec[0])}</b>　いちばん大きいダメージ <b>${nf(g.rec[1])}</b></p>
    <div class="acts">${at === 0 ? '' : `<button class="btn s" data-a="oshi">推しにする</button>`}${at < 0 ? (A.p.length < 4 ? '<button class="btn s g" data-a="join">パーティに入れる</button>' : '') : '<button class="btn s b" data-a="swap">別の子とかえる</button>'}${at >= 0 && A.p.length > 1 ? '<button class="btn s w" data-a="out">はずす</button>' : ''}<button class="btn s w" data-a="stu">冒険者カード</button></div><p class="note">推し（先頭の子）は、もらえる経験値が${ADV.oshi}倍です。少ない人数で行くと、1人ずつの力と経験値が上がります。レベルと凸の強さは、冒険の中だけで使われます。ガチャ・C組・対抗戦には影響しません。</p>
    ${i >= 0 && list.length > 1 ? `<div class="pn"><button data-a="prev"${i ? '' : ' disabled'}>‹ 前の子</button><button data-a="next"${i < list.length - 1 ? '' : ' disabled'}>次の子 ›</button></div>` : ''}`;
  };
  draw(); app.info().then(x => { inf = x; if (s.isConnected) draw(); });
  s.body.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a, A = state(G), i = A.p.indexOf(n); if (!a) return; sfx.tap(); if (a === 'prev' || a === 'next') { n = list[list.indexOf(n) + (a === 'next' ? 1 : -1)]; draw(); s.body.scrollTop = 0; return; } if (a === 'stu') { app.openStudent(n); return; }
    if (a === 'swap') { openPick(app, { title: '別の子とかえる', sub: `<b>${esc(G.by.get(n).name)}</b>と入れかわる子をえらんでください`, not: A.p, onpick: m => { const q = [...state(G).p]; q[q.indexOf(n)] = m; change(q); n = m; draw(); } }); return; }
    const q = A.p.filter(x => x !== n); if (a === 'oshi') { q.unshift(n); if (q.length > 4) q.splice(i < 0 ? 3 : 4, 9); toast(`<b>${esc(G.by.get(n).name)}</b>を推しにしました`); sfx.stamp(); } if (a === 'join') { q.push(n); toast(`<b>${esc(G.by.get(n).name)}</b>がパーティに入りました`); } if (a === 'out') toast('パーティからはずしました'); change(a === 'oshi' && !A.p.length ? suggest(G, n) : q); draw();
  }); return s;
}
export function openPick(app, { title, sub = '', not = [], onpick }) {
  const { G, sfx } = app, own = G.owned().filter(n => !not.includes(n)).map(n => growOf(G, n)); let role = -1, sort = own.some(x => x.lv > 1) ? 'lv' : 's', q = '', shown = 0, list = [];
  const s = sheet(`<h2>${esc(title)}</h2>${sub ? `<p class="pk-sub">${sub}</p>` : ''}<div class="pk-f">${own.length > 14 ? '<input class="inp" type="search" placeholder="名前でさがす" aria-label="名前でさがす">' : ''}<div class="chips"><button class="chip" data-r="-1" aria-pressed="true">ぜんぶ</button>${ROLES.map((r, i) => (own.some(x => x.role === i) ? `<button class="chip" data-r="${i}" aria-pressed="false">${r.k}</button>` : '')).join('')}</div>${own.length > 8 ? '<div class="chips so"><button class="chip" data-s="lv">レベル順</button><button class="chip" data-s="s">★順</button><button class="chip" data-s="plus">凸順</button><button class="chip" data-s="bond">なかよし順</button></div>' : ''}</div><div class="gp"></div>`, { cls: 'pick', label: title }), box = $('.gp', s.body);
  const more = () => { box.insertAdjacentHTML('beforeend', list.slice(shown, shown + 48).map(g => `<button class="gp-i" data-n="${g.c.n}" style="--c:${g.R.c}">${face(g.c, { shiny: G.showShiny(g.c.n), cls: 'sq' })}${lvTag(g.lv)}${g.plus ? `<u${g.plus >= ADV.plus ? ' class="max"' : ''}>${g.plus}凸</u>` : ''}<b>${esc(g.c.name)}</b><small>${stars(g.c.s)}<i>${g.R.k}</i></small></button>`).join('')); shown += 48; };
  const draw = () => { const key = { lv: g => g.lv * 1e6 + g.now, s: g => g.c.s * 1e3 + g.lv, plus: g => g.plus * 1e3 + g.lv, bond: g => G.bond(g.c.n) }[sort]; list = own.filter(g => (role < 0 || g.role === role) && (!q || (g.c.name + g.c.yomi).includes(q))).sort((a, b) => key(b) - key(a)); shown = 0; box.innerHTML = list.length ? '' : '<p class="none">あてはまる子がいません</p>'; more(); for (const b of $$('.so .chip', s.body)) b.setAttribute('aria-pressed', b.dataset.s === sort); };
  draw(); s.body.addEventListener('scroll', () => { if (shown < list.length && s.body.scrollTop + s.body.clientHeight > s.body.scrollHeight - 600) more(); }); s.body.addEventListener('input', e => { q = e.target.value.trim(); draw(); });
  s.body.addEventListener('click', e => { const c = e.target.closest('.chip'), i = e.target.closest('.gp-i'); if (c) { sfx.tap(); if (c.dataset.s) sort = c.dataset.s; else { role = +c.dataset.r; for (const b of $$('[data-r]', s.body)) b.setAttribute('aria-pressed', b === c); } draw(); } if (i) { sfx.tap(); s.shut(); onpick(+i.dataset.n); } }); return s;
}
