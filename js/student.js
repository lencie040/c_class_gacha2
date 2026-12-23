// 冒険者カード：キャラのくわしい画面
import { $, esc, face, stars, sheet, toast, src, confirmSheet } from './ui.js';
import { STATS, RULES as R } from './rules.js';
import { ADV, level } from './adv/rules.js';
const mark5 = v => (v >= 95 ? 5 : v >= 75 ? 4 : v >= 50 ? 3 : v >= 30 ? 2 : 1);
export function openStudent(app, n, { list } = {}) {
  const { G, sfx } = app, s = sheet('', { cls: 'stu', label: '冒険者カード' }); let inf = null;
  const draw = () => {
    const c = G.by.get(n), own = G.has(n), g = G.groups[c.g], b = G.bond(n), max = G.tight(n), w = G.S.wish?.n === n, st = c.p, d = inf?.[n], quote = d?.f.find(x => x[0] === 'ひとこと')?.[1], rows = (d?.f || []).filter(x => x[0] !== 'ひとこと'), i = list ? list.indexOf(n) : -1;
    s.body.innerHTML = `<div class="idc" style="--g:${esc(g.color)}"><div class="idc-h"><b>冒険者カード</b><span>${esc(g.name)}</span><small>No.${esc(c.no)}</small></div><div class="idc-b"><button class="idc-p${own ? '' : ' un'}${max ? ' tight' : ''}" data-a="zoom" aria-label="絵を大きく見る">${face(c, { big: true, lazy: false })}</button>
      <div class="idc-t"><h2>${esc(c.name)}</h2>${c.yomi ? `<p class="y">${esc(c.yomi)}</p>` : ''}<p>${stars(c.s)}</p>${own ? `<p class="k">団員番号 <b>${G.seatNo(n)}</b>番</p>` : '<p class="k">まだ会っていません</p>'}${(c.t || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div></div></div>
    ${own ? `<div class="bond${max ? ' max' : ''}"><span>なかよし度 <b>${b}</b></span><span class="bar"><i style="--v:${b}%"></i></span><small>${max ? `きずなの証　冒険のみんなの力 +${R.bond.power * 100}%` : `あと${R.bond.max - b}で、きずなの証`}</small></div>` : ''}
    <div class="acts"><button class="btn s ${w ? 'w' : ''}" data-a="wish">${w ? '指名をやめる' : own ? 'もう一度指名する' : '指名する'}</button></div>${own ? `<div class="adv-l"><span>冒険</span><span>Lv<b>${level(G.S.adv?.xp?.[n] || 0).lv}</b></span><span><b>${Math.min(ADV.plus, G.S.own[n][0] - 1)}</b>凸</span>${app.tab === 'adv' ? '' : '<button class="btn s w" data-a="adv">育成の書</button>'}</div>` : ''}
    ${w ? `<p class="note">指名中：あと<b>${G.price() - G.S.wish.pt}</b>でかならず来ます（まわす+${R.wish.pull}、迷宮や依頼でさらに増えます）</p>` : !own ? `<p class="note">指名すると、最大<b>${G.price(n) - G.carry(n)}回</b>でかならず来ます${G.carry(n) ? `（いまのゲージから${G.carry(n)}を引きつぎます）` : ''}</p>` : ''}
    ${quote ? `<p class="say">${esc(quote)}</p>` : ''}<h3>能力</h3><dl class="rep">${st.map((v, k) => `<div><dt>${STATS[k]}</dt><dd><span class="bar"><i style="--v:${Math.min(100, v)}%"></i></span><b>${v}</b><em class="g${mark5(v)}">${' DCBAS'[mark5(v)]}</em></dd></div>`).join('')}</dl>
    ${rows.length ? `<h3>プロフィール</h3><dl class="inf">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}${d ? `<details class="raw"><summary>元のステータス</summary><p>${d.r.filter(x => x[1] != null).map(([k, v]) => `<span>${esc(k)} <b>${v}</b></span>`).join('')}<span>${esc(d.l)} <b>${Number(d.v).toLocaleString()}</b></span></p></details>` : ''}
    ${i >= 0 && list.length > 1 ? `<div class="pn"><button data-a="prev"${i ? '' : ' disabled'}>‹ 前の子</button><button data-a="next"${i < list.length - 1 ? '' : ' disabled'}>次の子 ›</button></div>` : ''}`;
  };
  draw(); app.info().then(x => { inf = x; if (s.isConnected) draw(); });
  s.body.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a, c = G.by.get(n); if (!a) return; sfx.tap();
    if (a === 'zoom') { const u = src(c, true); if (u) { const z = sheet(`<img src="${esc(u)}" alt="${esc(c.name)}">`, { cls: 'zoom', label: c.name }); z.body.onclick = () => z.shut(); } return; }
    if (a === 'prev' || a === 'next') { n = list[list.indexOf(n) + (a === 'next' ? 1 : -1)]; draw(); s.body.scrollTop = 0; return; }
    if (a === 'wish') { const w = G.S.wish, on = w?.n !== n; if (w?.pt >= 5 && !await confirmSheet(on ? '指名する子を変える' : '指名をやめる', on ? `<b>${esc(G.by.get(w.n).name)}</b>から<b>${esc(c.name)}</b>に変えます。ゲージは<b>${w.pt}</b>から<b>${G.carry(n)}</b>にへります。` : `たまったゲージ<b>${w.pt}</b>は0にもどります。`, on ? '変える' : '指名をやめる')) return; G.setWish(on ? n : null); toast(on ? `<b>${esc(c.name)}</b>を指名しました` : '指名をやめました'); if (on) sfx.seal(); }
    if (a === 'adv') { s.shut(); app.go('adv', { n }); return; }
    draw(); app.refresh();
  });
}
