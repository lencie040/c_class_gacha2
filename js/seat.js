// C組：座席表。20人の席＝対抗戦に出るメンバー
import { $, $$, esc, face, sheet, toast, calm } from './ui.js';
import { STATS, THEMES, RULES as R } from './rules.js';
import { pick } from './picker.js';
export function mount(root, app) {
  const { G, sfx } = app; let put = null;
  root.innerHTML = `<div class="cl"><section class="bb"><div class="bb-t"></div><div class="bb-p"></div><div class="bb-d"></div></section><p class="cl-m" hidden></p><div class="fl"><div class="tc" aria-hidden="true">教卓</div><div class="ds"></div></div><div class="cl-a"><button class="btn y" data-a="auto"></button><button class="btn w" data-a="mix">席替え</button><button class="btn w" data-a="photo">学級写真</button></div></div>`;
  const ds = $('.ds', root), top = n => { const s = G.stats(n), k = s.indexOf(Math.max(...s)); return `${STATS[k]} ${s[k]}`; };
  function draw() {
    const S = G.S, m = S.seats.filter(n => n != null), th = THEMES[G.nextTheme()], avg = STATS.map((_, k) => (m.length ? m.reduce((a, n) => a + G.stats(n)[k], 0) / m.length : 0)), cl = (S.grade > 3 ? '全国' : S.grade + '年') + 'C組';
    $('.bb-t', root).innerHTML = `<h1 class="chalk">${cl}</h1><button class="chalk nm" data-a="name">${S.name ? `担任　${esc(S.name)}` : '担任の名前をかく'}</button>`;
    $('.bb-p', root).innerHTML = STATS.map((s, k) => `<div${avg[k] === Math.max(...avg) && m.length ? ' class="hi"' : ''}><b>${Math.round(avg[k])}</b><i style="--v:${Math.min(100, avg[k] / 1.1)}%"></i><span>${s}</span></div>`).join('');
    $('.bb-d', root).innerHTML = `<span class="chalk">今日の日直</span>${G.duty().map(c => `<button data-n="${c.n}" aria-label="${esc(c.name)}">${face(c, { cls: 'sq' })}</button>`).join('')}<small>助っ人として対抗戦に出られます</small>`;
    ds.innerHTML = S.seats.map((n, i) => { const c = n == null ? null : G.by.get(n); return `<button class="desk${c ? '' : ' empty'}" data-i="${i}" data-n="${n ?? ''}" aria-label="${c ? esc(c.name) + 'の席' : '空いている席'}">${c ? `${face(c, { shiny: G.showShiny(n), cls: 'sq' })}<b>${esc(c.name)}</b><small>${top(n)}</small>` : '<span class="pl">＋</span><b>空席</b><small></small>'}</button>`; }).join('');
    $('[data-a=auto]', root).innerHTML = `おまかせ<small>${th.name}むき</small>`; const msg = $('.cl-m', root); msg.hidden = put == null; if (put != null) msg.innerHTML = `<b>${esc(G.by.get(put).name)}</b>と交代する席をえらんでください <button data-a="cancel">やめる</button>`;
  }
  function flip(change) { // 並べ替えを動きで見せる
    const at = new Map($$('.desk', ds).filter(d => d.dataset.n).map(d => [d.dataset.n, d.getBoundingClientRect()])); change(); G.commit(); draw(); if (calm()) return;
    for (const d of $$('.desk', ds)) { const a = at.get(d.dataset.n), b = d.getBoundingClientRect(); if (!d.dataset.n) continue; d.animate(a ? [{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)`, zIndex: 2 }, { transform: `translate(${(a.left - b.left) * .3}px,${(a.top - b.top) * .3 - 18}px) rotate(${Math.random() * 8 - 4}deg)`, zIndex: 2, offset: .6 }, { transform: 'none', zIndex: 2 }] : [{ transform: 'scale(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480 + Math.random() * 260, easing: 'cubic-bezier(.3,.8,.3,1)' }); }
  }
  function choose(i) {
    const cur = G.S.seats[i], c = cur != null && G.by.get(cur), th = THEMES[G.nextTheme()], own = G.owned(), v = n => Math.max(...th.ev.map(e => G.fit(n, e)));
    if (!own.length) { toast('まだだれもいません。ガチャをまわしてみよう', { act: 'ガチャへ', on: () => app.go('gacha') }); return; }
    pick(app, { title: c ? c.name + 'の席' : '席につく子をえらぶ', sub: `次の行事は<b>${th.name}</b>。数字はその種目での最高の力です`, head: c ? '<div class="acts"><button class="btn s w" data-h="info">学生証を見る</button><button class="btn s w" data-h="off">席からはずす</button></div>' : '',
      items: own.filter(n => n !== cur).map(n => ({ n, x: v(n), seat: G.S.seats.includes(n) })).sort((a, b) => a.seat - b.seat || b.x - a.x).map(o => ({ n: o.n, right: `<b>${Math.round(o.x)}</b>`, sub: ` ${top(o.n)}${o.seat ? '・着席中' : ''}`, dim: o.seat })),
      onhead(h, s) { s.shut(); if (h === 'info') app.openStudent(cur); else flip(() => { G.S.seats[i] = null; }); },
      onpick(n) { flip(() => { const j = G.S.seats.indexOf(n); if (j >= 0) G.S.seats[j] = cur; G.S.seats[i] = n; }); sfx.clack(.6); } });
  }
  root.addEventListener('click', async e => {
    const d = e.target.closest('.desk'), a = e.target.closest('[data-a]')?.dataset.a, p = e.target.closest('.bb-d [data-n]');
    if (p) { sfx.tap(); app.openStudent(+p.dataset.n); } else if (d) { sfx.tap(); const i = +d.dataset.i; if (put != null) { const n = put; put = null; flip(() => { G.S.seats[i] = n; }); toast(`<b>${esc(G.by.get(n).name)}</b>が席につきました`); } else choose(i); }
    if (!a) return; sfx.tap(); if (a === 'cancel') { put = null; draw(); }
    if (a === 'auto') { if (!G.count()) return choose(0); const b = G.bestSeats(THEMES[G.nextTheme()]); flip(() => { G.S.seats = G.S.seats.map((_, i) => b[i] ?? null); }); sfx.slide(); toast(`<b>${THEMES[G.nextTheme()].name}</b>に強い${b.length}人をえらびました`); }
    if (a === 'mix') { flip(() => { const s = G.S.seats; for (let i = s.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [s[i], s[j]] = [s[j], s[i]]; } }); sfx.slide(); for (let i = 0; i < 6; i++) setTimeout(() => sfx.clack(.4), 260 + i * 60); }
    if (a === 'photo') (await import('./share.js')).classPhoto(app);
    if (a === 'name') { const s = sheet(`<h2>担任の名前</h2><p class="lead">学級写真と挑戦状にのります（12文字まで）</p><form><input class="inp" maxlength="12" value="${esc(G.S.name)}" aria-label="担任の名前"><div class="row"><button class="btn">きめる</button></div></form>`, { cls: 'small', label: '担任の名前' }); $('form', s.body).onsubmit = ev => { ev.preventDefault(); G.S.name = $('input', s.body).value.trim(); G.commit(); s.shut(); draw(); }; $('input', s.body).focus(); }
  });
  G.on(() => { if (app.tab === 'class') draw(); });
  return { show(a) { put = a?.put ?? null; draw(); } };
}
