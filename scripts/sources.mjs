// キャラの提供元。ここを書き換えると、グループの追加や変更ができます。
//   fetch … 上から順に試す取得先（format: csv / gas-table / gas-characters / polaris）
//   stats … 元データのステータス列。六つの能力（体力 パワー ガード 学力 コミュ力 すばやさ）の順に並べる。配列なら平均
//   info  … プロフィールに出す項目 [見出し, 列名（複数可）, つなぎ文字]
const sheet = (id, q) => `https://docs.google.com/spreadsheets/d/${id}/${q}`;
export const RAW_STATS = ['体力', 'パワー', 'ガード', '学力', 'コミュ力', 'すばやさ'];
export const sources = [
  {
    id: 'lencie', name: '全界軌跡', color: '#f0932b', site: 'https://github.com/lencie040/oc_zukan',
    fetch: [
      { format: 'csv', url: sheet('1v2nMhZftw4EIEVcpOMluSK8nlz62roy7OMkh23AyvE4', 'export?format=csv&gid=0'), check: 'キャラ名' },
      { format: 'csv', url: sheet('1v2nMhZftw4EIEVcpOMluSK8nlz62roy7OMkh23AyvE4', 'gviz/tq?tqx=out:csv&gid=0'), check: 'キャラ名' },
    ],
    illust: { repo: 'lencie040/oc_zukan', branch: 'main', path: 'illust' },
    cols: { no: '全界番号', name: 'キャラ名', yomi: 'キャラ名読み', birthday: '誕生日', total: '合計種族値', kanji: '漢字', rank: '最大ランク(並び替え用)', color: 'カラー1' },
    stats: ['H', 'A', 'B', 'C', 'D', 'S'], raw: ['H', 'A', 'B', 'C', 'D', 'S'], totalLabel: '合計種族値',
    exclude: [/^EV/i, /\[覚醒\]/], shiny: '[CC]',
    rankStar: r => (r >= 10 ? 5 : r === 9 ? 4 : r >= 7 ? 3 : r >= 5 ? 2 : r >= 1 ? 1 : 0),
    rankLabel: ['', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'Z', 'ZZ', 'ZZZ'],
    tags: ['タイプ'], tagSplit: /[／/・,、]/,
    info: [['タイプ', 'タイプ'], ['族', '族'], ['勢力', '勢力'], ['世界団', '世界団'], ['世界線', ['世界線1', '世界線2', '世界線3'], '・'], ['誕生日', '誕生日'], ['初登場', '初登場'],
      ['特性', ['通常特性1', '通常特性2'], '\n'], ['夢特性', '夢特性'], ['専用技', ['専用技1', '専用技2', '専用技3'], ' / ']],
  },
  {
    id: 'fuujinki', name: '風神姫', color: '#e4573d', site: 'https://yumenyan.github.io/fuujinki/',
    fetch: [
      { format: 'gas-table', url: 'https://script.google.com/macros/s/AKfycbwbUREC8MZQpa3jHPXjopJknCl5gavFWtt1wAM3b9pIZQh-FoZCMwKWM_5CZAbNySza/exec', check: '体力' },
      { format: 'csv', url: sheet('15fVT-K3g7K1IDpASC_C2K1BPl1ilwPi69aRV5ZWJORA', 'gviz/tq?tqx=out:csv&sheet=%E3%83%A1%E3%83%B3%E3%83%90%E3%83%BC%E4%B8%80%E8%A6%A7'), check: '体力' },
    ],
    cols: { no: '出席番号', name: '名前', yomi: '読み', birthday: '誕生日', total: '総合評価', img: '画像URL' },
    stats: ['体力', 'パワー', 'ガード', '学力', 'コミュ力', 'IQ'], raw: ['体力', 'パワー', 'ガード', 'コミュ力', '学力', 'IQ'], totalLabel: '総合評価',
    tags: ['所属'],
    info: [['所属', '所属'], ['世界', '世界'], ['登場', '登場時期'], ['誕生日', '誕生日'], ['身長', '身長', '', 'cm'], ['ひとこと', 'ひとこと'], ['紹介', 'キャラ説明']],
  },
  {
    id: 'matsuden', name: '松電', color: '#2f8fd6', site: 'https://maho0207.github.io/matsuden_characters/',
    fetch: [{ format: 'gas-characters', url: 'https://script.google.com/macros/s/AKfycbwvtpoyiNdCUSyqyXbm3hGMj5KECri2NzqnrWJmNaYe5546KXWUCPDTg7p2BEB9y6uy6Q/exec', check: 'characters' }],
    cols: { no: '番号', name: '名前', yomi: '読み', birthday: '誕生日', total: '合計能力値', img: '画像URL' },
    stats: ['体力', 'パワー', 'ガード', '学力', 'コミュ力', 'IQ'], raw: ['体力', 'パワー', 'ガード', 'コミュ力', '学力', 'IQ'], totalLabel: '合計能力値',
    tags: ['所属'], leaderStar: 3, star: { '松本 友花': 5, '松本 舞咲': 5, '岩原 綾花': 3, '松本 春実': 4 },
    info: [['所属', '所属'], ['期', '期'], ['登場', '登場'], ['誕生日', '誕生日'], ['身長', '身長', '', 'cm'], ['ひとこと', 'ひとこと'], ['紹介', '説明']],
  },
  {
    id: 'shirotetsu', name: '白鉄', color: '#c44fb8', site: 'https://shirotetsu-shiojima.github.io/shirotetsu-girls/',
    fetch: [
      { format: 'csv', url: 'https://shirotetsu-shiojima.github.io/shirotetsu-girls/%E7%99%BD%E9%89%84%E3%82%AC%E3%83%BC%E3%83%AB%E3%82%BA%E3%83%87%E3%83%BC%E3%82%BF%20-%20%E3%83%A1%E3%83%B3%E3%83%90%E3%83%BC%E4%B8%80%E8%A6%A7.csv', check: '体力' },
      { format: 'csv', url: 'https://raw.githubusercontent.com/shirotetsu-shiojima/shirotetsu-girls/main/%E7%99%BD%E9%89%84%E3%82%AC%E3%83%BC%E3%83%AB%E3%82%BA%E3%83%87%E3%83%BC%E3%82%BF%20-%20%E3%83%A1%E3%83%B3%E3%83%90%E3%83%BC%E4%B8%80%E8%A6%A7.csv', check: '体力' },
    ],
    cols: { no: '番号', name: '名前', yomi: '読み', birthday: '誕生日', total: '評価値', img: '画像URL' },
    stats: ['体力', 'パワー', 'ガード', '学力', 'コミュ力', 'IQ'], raw: ['体力', 'パワー', 'ガード', 'コミュ力', '学力', 'IQ'], totalLabel: '評価値',
    tags: ['出所'],
    info: [['出所', '出所'], ['期', '期'], ['世界', '世界'], ['活動開始', '活動開始'], ['誕生日', '誕生日'], ['身長', ['身長', '新帳'], '', 'cm']],
  },
  {
    id: 'polaris', name: 'Polaris', color: '#6a5ff0', site: 'https://polaris.goyoota.workers.dev/#lineup',
    fetch: [{ format: 'polaris', url: 'https://polaris.goyoota.workers.dev/cast.js', check: 'PolarisRoster' }],
    cols: { no: '番号', name: '名前', yomi: '読み', birthday: '誕生日', img: '画像URL', color: '色' },
    stats: ['体力', 'パワー', ['体力', '行動力'], '頭脳', 'カリスマ', '行動力'], raw: ['体力', 'パワー', 'カリスマ', '行動力', '頭脳'], totalLabel: '5ステ合計', statMax: 100,
    info: [['誕生日', '誕生日'], ['ひとこと', 'ひとこと'], ['紹介', '説明'], ['テーマソング', 'テーマソング']],
  },
  {
    id: 'tenchokai', name: '天鳥界', color: '#25a878', site: '',
    fetch: [
      { format: 'csv', url: sheet('1jDMdhJKtdbUW_GXH8Ww3x46e2sl1Op1OxqmsD4X-dQQ', 'export?format=csv&gid=0'), check: 'キャラID' },
      { format: 'csv', url: sheet('1jDMdhJKtdbUW_GXH8Ww3x46e2sl1Op1OxqmsD4X-dQQ', 'gviz/tq?tqx=out:csv&gid=0'), check: 'キャラID' },
    ],
    illust: { repo: 'lencie040/oc_zukan', branch: 'main', path: '天鳥界' }, // 「キャラID.png」（1.png / 0001.png）で置く
    cols: { no: 'キャラID', name: 'キャラ名', yomi: 'キャラ読み', total: '合計', img: '画像URL', rank: 'ランク' },
    stats: ['体力', '攻撃力', '防御力', '知能', 'コミュ力', '素早さ'], raw: ['体力', '攻撃力', '防御力', 'コミュ力', '素早さ', '知能'], totalLabel: '合計', statMax: 150,
    rankStarName: { E: 1, D: 1, C: 2, B: 3, A: 4, S: 4, SS: 5, SSS: 5 },
    tags: ['属性1', '属性2'],
    info: [['属性', ['属性1', '属性2'], '・'], ['国', '国'], ['世界線', '世界線'], ['出身', ['惑星', '星系', '銀河'], ' / '], ['コスト', 'コスト'],
      ['アクティブスキル', 'アクティブスキル'], ['パッシブスキル', 'パッシブスキル'], ['スペシャルスキル', 'スペシャルスキル'], ['専用武器', '専用武器']],
  },
];
// 載せたくないキャラや絵：'グループid:番号' を書くと、次の更新でキャラごと消える。後ろに # を付けると絵だけ消える（例 'matsuden:12' 'matsuden:12#'）
export const HIDE = [];
// ランクが無いグループは、グループ内の順位で★を決める（上からの割合）
export const STAR_SHARE = [[5, .06], [4, .08], [3, .20], [2, .30], [1, .36]];
// 能力6つの合計。★が低くても、得意科目では★5に勝てるくらいの差にしてある
export const STAR_BUDGET = { 1: 270, 2: 300, 3: 336, 4: 384, 5: 438 };
