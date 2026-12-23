// 設定・あそびかた・引き継ぎ
import { $, esc, sheet, toast, confirmSheet } from './ui.js';
import { RULES as R } from './rules.js';
import { ADV } from './adv/rules.js';
import { TOWER } from './adv/trial.js';
export function openMenu(app) {
  const { G, sfx } = app, sw = (k, l, d) => `<label class="sw"><span><b>${l}</b><small>${d}</small></span><input type="checkbox" role="switch" data-k="${k}"${G.S.opt[k] ? ' checked' : ''}><i></i></label>`;
  const s = sheet(`<h2>メニュー</h2>${sw('sound', '音', '効果音を鳴らす')}${sw('bgm', '冒険の音楽', '冒険のロビーと戦いで流れる曲')}${sw('vib', 'ふるえ', '対応しているスマホだけ')}${sw('fast', '演出をみじかく', '★4以上と指名だけ見せる')}
  <h3>あそびかた</h3><ol class="how"><li><b>まわす</b>コイン1枚で1回。空の神殿に、仲間が召喚されます。</li><li><b>指名する</b>図鑑で会いたい子をえらぶと、まわすたびにゲージがたまり、満タンになるとかならず来ます。</li><li><b>冒険</b>推しと仲間の4人で、空の島々をめぐってモンスターとたたかいます。たたかうとレベルが上がり、ガチャで同じ子がまた来ると<b>凸</b>（最大${ADV.plus}）が進んで全ステータスが${ADV.plusRate * 100}%ずつ上がります。</li><li><b>毎日やること</b>左上の札を押すと、今日の依頼が6つ。<b>今日の迷宮</b>は1日1回ボーナスつき（休んでも3回ぶんたまります）。<b>遠征</b>には、るすばんの仲間を送りだせます。</li><li><b>どこまでも</b><b>天空の塔</b>は終わりのない塔。${TOWER.fast}秒より早く勝つと2階ぶん進み、負けても同じ階の敵は少しずつ弱くなります。<b>今週の魔王</b>は、2分間のダメージでごほうびが決まります。</li><li><b>育てる</b>Lv${ADV.cap}からは、<b>覚醒の星</b>で上限を${ADV.max}までのばせます。装備は<b>鍛冶</b>できたえ、効果も打ち直せます。古代メダルなら、好きな虹の装備をつくれます。</li><li><b>なかよし度</b>いっしょに冒険する・遠征に出す・同じ子がまた来ると上がります。${R.bond.max}になるとカードが金のわくになり、冒険のみんなの力が${R.bond.power * 100}%ずつ上がります。</li></ol>
  <h3>引き継ぎ</h3><p class="lead">別のスマホやブラウザで続けるときは、コードをコピーして、移った先で読みこんでください。</p><div class="row"><button class="btn s b" data-a="out">コードをコピー</button><button class="btn s w" data-a="in">コードを読みこむ</button></div>
  <h3>キャラの提供</h3><p class="cr">${G.groups.map(g => (g.site ? `<a href="${esc(g.site)}" target="_blank" rel="noopener">${esc(g.name)}</a>` : `<span>${esc(g.name)}</span>`)).join('')}</p><p class="cr"><a href="https://lencie040.github.io/c_class_gacha/" target="_blank" rel="noopener">前のC組ガチャ</a><button data-a="reset">はじめからやり直す</button></p>`, { label: 'メニュー' });
  s.body.addEventListener('change', e => { const k = e.target.dataset.k; if (!k) return; G.S.opt[k] = e.target.checked ? 1 : 0; G.commit(); sfx.on = !!G.S.opt.sound; sfx.vib = !!G.S.opt.vib; sfx.tap(); });
  s.body.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; sfx.tap();
    if (a === 'out') { const t = G.exportSave(); try { await navigator.clipboard.writeText(t); toast('引き継ぎコードをコピーしました'); } catch { const z = sheet(`<h2>引き継ぎコード</h2><p class="lead">全部えらんでコピーしてください。</p><textarea class="inp ta" readonly>${esc(t)}</textarea>`, { cls: 'small', label: '引き継ぎコード' }); $('textarea', z.body).select(); } }
    if (a === 'in') { const z = sheet('<h2>コードを読みこむ</h2><p class="lead">いまのデータは、読みこんだデータに置きかわります。</p><textarea class="inp ta" placeholder="C2. ではじまるコード" aria-label="引き継ぎコード"></textarea><div class="row"><button class="btn">読みこむ</button></div>', { cls: 'small', label: 'コードを読みこむ' }); $('.btn', z.body).onclick = () => { if (G.importSave($('textarea', z.body).value)) { toast(`読みこみました（${G.count()}人）`); z.shut(); app.refresh(); } else { sfx.ng(); toast('コードが正しくないようです'); } }; }
    if (a === 'reset' && await confirmSheet('はじめからやり直す', `会った<b>${G.count()}人</b>、コイン、冒険とギルドの記録がすべて消えます。元にはもどせません。`, 'すべて消す')) { G.reset(); toast('はじめからになりました'); app.refresh(); }
  });
}
