// ギルドの掲示板：今日の依頼・旅のスタンプ・ギルドのランク・称号
import { $, $$, esc, sheet, toast, gifts, addUp, GI } from './ui.js';
import { STAMPS, ALLDONE, TASKS, RANK, TITLES, titleGift, rankName, rankFull, RULES as R } from './rules.js';
const CAT = { pull: 'gacha', kill: 'go', zone: 'go', role: 'go', elem: 'go', boss: 'go', maze: 'maze', tower: 'tower', raid: 'raid', expd: 'expd', ult: 'go', forge: 'bag', level: 'go' };
export const guildName = G => rankName(G.rank().r) + 'のC組';
export function openGuild(app, { tab = 0, day = null } = {}) {
  const { G, sfx } = app, s = sheet('', { cls: 'gu', label: 'ギルドの掲示板' });
  const draw = () => {
    const S = G.S, k = G.rank(), T = G.titles(), n = S.dq?.l.filter(t => t.c).length || 0, on = (S.days - 1) % 10, page = Math.floor((S.days - 1) / 10) + 1, top = s.body.scrollTop, tr = T.filter(t => t.ready).length, name = G.titleName();
    s.body.innerHTML = `<div class="gu-h"><div class="gu-r r${Math.min(4, Math.ceil(k.r / 5))}"><small>ギルドランク</small><b>${rankFull(k.r)}</b></div><div><h2>${guildName(G)}</h2><button class="gu-n" data-a="name">${name ? `<em>${esc(name)}</em>` : ''}${S.name ? `団長 ${esc(S.name)}` : '団長の名前を決める'}</button><span class="bar"><i style="--v:${k.now / k.need * 100}%"></i></span><small>つぎのランクまで ${k.need - k.now}</small></div></div>
    <div class="tabs"><button data-t="0" aria-pressed="${!tab}">今日の依頼${S.dq && n < S.dq.l.length ? ` ${n}/${S.dq.l.length}` : ''}</button><button data-t="1" aria-pressed="${!!tab}">称号${tr ? `<i class="dot">${tr}</i>` : ''}</button></div>
    ${tab ? `<p class="note">長く遊ぶほど、称号がふえていきます。手に入れた称号は、えらんで名のれます。</p>${tr > 1 ? '<div class="ti-a"><button class="btn" data-a="tall">まとめてうけとる</button></div>' : ''}<div class="ti">${T.map(t => { const c = t.next, last = t.l[t.c - 1]; return `<div class="${t.ready ? 'rdy' : ''}"><p><small>${t.t}　${t.v.toLocaleString()}${t.u}</small><b>${c ? esc(c[0]) : `${esc(last[0])}<i>達成</i>`}</b></p><span class="bar"><i style="--v:${c ? Math.min(100, t.v / c[1] * 100) : 100}%"></i></span>${c ? `<small class="nx">${t.ready ? '' : `あと${(c[1] - t.v).toLocaleString()}${t.u}`}</small>` : '<small class="nx"></small>'}${t.ready ? `<button class="btn s" data-ti="${t.k}">うけとる</button>` : c ? gifts(titleGift(t.c), { no: ['exp'] }) : ''}</div>`; }).join('')}</div>${T.some(t => t.c) ? `<h3>名のる称号</h3><div class="chips ti-c">${T.flatMap(t => t.l.slice(0, t.c).map((x, i) => `<button class="chip" data-use="${t.k}:${i}" aria-pressed="${S.title === t.k + ':' + i}">${esc(x[0])}</button>`)).join('')}</div>` : ''}`
      : `<section class="sp"><h3>旅のスタンプ<small>旅をした日 <b>${S.days}</b>日目${page > 1 ? `・${page}枚目` : ''}</small></h3><ol>${STAMPS.map((x, i) => `<li class="${i < on ? 'ok' : i === on ? 'ok now' : ''}"><span>${i + 1}</span>${gifts(x)}</li>`).join('')}</ol><p class="note">休んだ日があっても、つづきから押せます。</p></section>
      ${S.dq ? `<ul class="tk">${S.dq.l.map((t, i) => { const T = TASKS[t.k], ok = G.taskDone(t); return `<li class="${t.c ? 'ok' : ok ? 'rdy' : ''}">${app.icon[CAT[t.k]] || ''}<div><b>${esc(G.taskText(t))}</b><span class="bar"><i style="--v:${t.p / T.n * 100}%"></i></span><small>${t.p} / ${T.n}</small>${gifts(T.r)}</div>${t.c ? '<em class="stamp">完了</em>' : ok ? `<button class="btn s" data-cl="${i}">うけとる</button>` : CAT[t.k] ? `<button class="btn s w" data-go="${t.k}">行く</button>` : ''}</li>`; }).join('')}</ul>
      <div class="tk-a${S.dq.all ? ' ok' : S.dq.l.every(t => t.c) ? ' rdy' : ''}"><span><b>${S.dq.all ? '今日の依頼はすべて完了' : '6つぜんぶやると'}</b>${gifts(ALLDONE)}</span>${S.dq.all ? '<em class="stamp">完了</em>' : S.dq.l.every(t => t.c) ? '<button class="btn s" data-cl="all">うけとる</button>' : ''}</div>` : ''}`}`; s.body.scrollTop = top;
  };
  draw(); if (day) setTimeout(() => { $('.sp .now', s.body)?.classList.add('press'); sfx.seal(); }, 380);
  const got = (r, t) => { sfx.coin(); toast(`${t} ${gifts(r)}`, { ms: 2600 }); draw(); G.commit(); app.refresh(); };
  s.body.addEventListener('click', e => {
    const b = q => e.target.closest(q); if (b('button')) sfx.tap(); if (b('[data-t]')) { tab = +b('[data-t]').dataset.t; draw(); s.body.scrollTop = 0; } if (b('[data-use]')) { G.S.title = b('[data-use]').dataset.use; G.commit(); draw(); }
    if (b('[data-a=tall]')) { const l = []; for (const t of G.titles()) for (let x; (x = G.claimTitle(t.k));) l.push(x); if (l.length) { sfx.win(); got(addUp(l.map(x => x.r)), `称号<b>${l.length}こ</b>`); } }
    if (b('[data-ti]')) { const x = G.claimTitle(b('[data-ti]').dataset.ti); if (x) { sfx.win(); got(x.r, `称号<b>「${esc(x.name)}」</b>`); } }
    if (b('[data-cl]')) { const c = b('[data-cl]').dataset.cl, r = c === 'all' ? G.claimAll() : G.claim(+c); if (r) got(r, c === 'all' ? '<b class="stamp">すべて完了</b>' : ''); }
    if (b('[data-go]')) { const k = b('[data-go]').dataset.go; s.shut(); setTimeout(() => (k === 'pull' ? app.go('gacha') : app.go('adv', { open: CAT[k] })), 60); }
    if (b('[data-a=name]')) { const z = sheet(`<h2>団長の名前</h2><p class="lead">ギルドの掲示板にのります（12文字まで）</p><form><input class="inp" maxlength="12" value="${esc(G.S.name)}" aria-label="団長の名前"><div class="row"><button class="btn">きめる</button></div></form>`, { cls: 'small', label: '団長の名前' }); $('form', z.body).onsubmit = ev => { ev.preventDefault(); G.S.name = $('input', z.body).value.trim(); G.commit(); z.shut(); draw(); }; $('input', z.body).focus(); }
  }); return s;
}
