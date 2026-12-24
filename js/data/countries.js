// 国の定義。国を足すときは、ここと絵（data/sprites.js）と町の台詞だけを足す。
// acts: [行動, 重み]。行動の中身は core/battle.js の ACTS
// 敵の絵は id と同じ名前。違うときだけ sprite で指定する
export const ENEMIES = {
  mouse:   { name: '砂ネズミ', hp: 8, atk: 9, def: 2, spd: 7, xp: 3, gold: 3, acts: [['attack', 1]] },
  scarab:  { name: 'ころがしスカラベ', hp: 10, atk: 11, def: 8, spd: 4, xp: 4, gold: 5, acts: [['attack', 4], ['roll', 1]] },
  bat:     { name: '寝かしコウモリ', hp: 11, atk: 13, def: 4, spd: 12, xp: 6, gold: 5, acts: [['attack', 3], ['sleep', 1]] },
  mummy:   { name: 'ほどけミイラ', hp: 21, atk: 17, def: 6, spd: 5, xp: 9, gold: 9, acts: [['attack', 4], ['tangle', 1]] },
  cobra:   { name: 'つぼコブラ', hp: 18, atk: 19, def: 7, spd: 11, xp: 10, gold: 9, acts: [['attack', 2], ['poison', 2]] },
  dust:    { name: '目つぶし砂けむり', hp: 16, atk: 18, def: 12, spd: 14, xp: 11, gold: 8, acts: [['attack', 2], ['blind', 2]] },
  cat:     { name: '番人ネコ', sprite: 'guardcat', hp: 26, atk: 25, def: 10, spd: 18, xp: 16, gold: 14, acts: [['attack', 3], ['double', 1], ['groom', 1]] },
  block:   { name: 'はぐれ石材', hp: 28, atk: 28, def: 24, spd: 2, xp: 19, gold: 20, acts: [['attack', 2], ['roll', 1], ['idle', 1]] },
  // ---- ナミビア ----
  scorpion:{ name: 'せっかちサソリ', hp: 27, atk: 36, def: 18, spd: 15, xp: 9, gold: 16, acts: [['attack', 2], ['poison', 2]] },
  meerkat: { name: '見はりミーアキャット', hp: 24, atk: 35, def: 12, spd: 20, xp: 8, gold: 15, acts: [['attack', 3], ['look', 1]] },
  gecko:   { name: '砂すべりヤモリ', hp: 30, atk: 37, def: 16, spd: 22, xp: 10, gold: 17, acts: [['attack', 3], ['blind', 1]] },
  ostrich: { name: 'はや足ダチョウ', hp: 39, atk: 42, def: 16, spd: 26, xp: 13, gold: 21, acts: [['attack', 2], ['double', 2]] },
  deadtree:{ name: '枯れ木おばけ', hp: 48, atk: 41, def: 22, spd: 6, xp: 14, gold: 22, acts: [['attack', 3], ['sleep', 1], ['drink', 1]] },
  warthog: { name: '突っこみイボイノシシ', hp: 50, atk: 45, def: 24, spd: 17, xp: 16, gold: 25, acts: [['attack', 2], ['ram', 2], ['idle', 1]] },
  vulture: { name: 'はらぺこハゲワシ', hp: 42, atk: 48, def: 18, spd: 28, xp: 17, gold: 26, acts: [['attack', 2], ['dive', 1], ['look', 1]] },
  oryx:    { name: '槍つのオリックス', hp: 60, atk: 50, def: 28, spd: 21, xp: 21, gold: 32, acts: [['attack', 3], ['ram', 1]] },
  giant:   { name: '砂あらしの巨人', hp: 265, atk: 93, def: 34, spd: 19, xp: 160, gold: 500, boss: true, script: ['attack', 'breath', 'blind', 'charge', 'blast', 'double', 'attack', 'charge', 'blast', 'idle'] },
  // ---- ペルー ----
  cuy:     { name: '群れるクイ', hp: 44, atk: 62, def: 30, spd: 24, xp: 13, gold: 30, acts: [['attack', 3], ['double', 1]] },
  potato:  { name: '目ざめたジャガイモ', hp: 60, atk: 64, def: 44, spd: 10, xp: 15, gold: 32, acts: [['attack', 2], ['roll', 1], ['drink', 1]] },
  humming: { name: 'せわしいハチドリ', hp: 42, atk: 66, def: 26, spd: 44, xp: 16, gold: 34, acts: [['attack', 1], ['double', 2], ['sleep', 1]] },
  llama:   { name: '怒ったリャマ', hp: 72, atk: 70, def: 38, spd: 25, xp: 19, gold: 40, acts: [['attack', 2], ['spit', 2], ['chew', 1]] },
  pot:     { name: '踊る土器', hp: 68, atk: 69, def: 50, spd: 22, xp: 20, gold: 44, acts: [['attack', 2], ['sleep', 1], ['roll', 1]] },
  puma:    { name: 'しのびピューマ', hp: 80, atk: 77, def: 40, spd: 38, xp: 24, gold: 48, acts: [['attack', 2], ['double', 1], ['groom', 1]] },
  condor:  { name: '見おろしコンドル', hp: 76, atk: 80, def: 36, spd: 36, xp: 25, gold: 50, acts: [['attack', 2], ['dive', 2], ['look', 1]] },
  mason:   { name: '石がきのぬし', hp: 98, atk: 84, def: 66, spd: 9, xp: 30, gold: 60, acts: [['attack', 2], ['roll', 1], ['idle', 1]] },
  sunidol: { name: '黄金の太陽像', hp: 420, atk: 160, def: 60, spd: 28, xp: 300, gold: 1200, boss: true, script: ['attack', 'flash', 'attack', 'gather', 'ray', 'double', 'shine', 'sleep', 'gather', 'ray'] },
  sphinx:  { name: 'スフィンクス', hp: 122, atk: 39, def: 16, spd: 13, xp: 70, gold: 150, boss: true, script: ['attack', 'blind', 'charge', 'blast', 'attack', 'double', 'charge', 'blast'] },
};

export const COUNTRIES = {
  egypt: {
    name: 'エジプト', place: '大ピラミッド', order: 1, dark: true, sight: 2, lit: 5, torch: true,
    floors: [
      { grids: [[2, 3], [3, 2]], enemies: 5, chests: 2, groups: [[['mouse'], 3], [['mouse', 'mouse'], 2], [['scarab'], 3]] },
      { grids: [[3, 3], [2, 4]], enemies: 6, chests: 3, groups: [[['scarab', 'mouse'], 2], [['bat'], 3], [['scarab', 'scarab'], 2], [['mummy'], 2]] },
      { grids: [[3, 3], [2, 4]], enemies: 6, spring: true, chests: 3, groups: [[['mummy'], 2], [['cobra'], 3], [['bat', 'bat'], 2], [['dust'], 2]] },
      { grids: [[3, 3], [3, 4]], enemies: 7, chests: 3, groups: [[['cobra', 'dust'], 2], [['cat'], 3], [['mummy', 'mummy'], 2], [['block'], 2]] },
    ],
    // 宝箱の中身: [中身, 重み]。深いほど良い物が出る
    loot: [
      [[{ item: 'dates' }, 5], [{ item: 'torch' }, 3], [{ item: 'herb' }, 2], [{ gold: 18 }, 3]],
      [[{ item: 'dates' }, 4], [{ item: 'torch' }, 2], [{ item: 'spice' }, 2], [{ item: 'ticket' }, 2], [{ gold: 30 }, 3], [{ gear: 'mantle' }, 1]],
      [[{ item: 'koshari' }, 3], [{ item: 'mint' }, 2], [{ item: 'spice' }, 2], [{ item: 'ticket' }, 1], [{ gold: 50 }, 3], [{ gear: 'scarab' }, 1]],
      [[{ item: 'koshari' }, 4], [{ item: 'mint' }, 2], [{ gold: 80 }, 3], [{ gear: 'sunglass' }, 1], [{ gear: 'scimitar' }, 1]],
    ],
    boss: {
      id: 'sphinx',
      rows: ['###########', '####...####', '###.....###', '##..,.,..##', '##.......##', '##..,.,..##', '##.......##', '##..,.,..##', '###.....###', '####...####', '#####.#####', '###########'],
      start: { x: 5, y: 10 }, at: { x: 5, y: 2 },
      before: ['「……だれだ。わたしの昼寝を4500年ぶりにじゃまするのは。」', '「この国の色なら、あずかっている。\nとり返したければ、力を見せよ。」'],
      after: ['「見事だ、旅人よ。\n約束どおり、色を返そう。」'],
    },
    stamp: '夕日の黄色', wow: ['こんなにきれいな夕焼けだったんだ。'],
    vista: 'pyramids', theme: 'pyramid', song: 'dungeon',
    chat: ['', '「まっ暗だね。\nたいまつ、持ってきた？」'],
  },
  namibia: {
    name: 'ナミビア', place: '赤い砂丘の谷', order: 2, dark: false, outdoor: true,
    floors: [
      { grids: [[2, 3], [3, 2]], enemies: 5, chests: 2, streams: 3, groups: [[['meerkat'], 2], [['scorpion'], 3], [['meerkat', 'meerkat'], 2]] },
      { grids: [[3, 3], [2, 4]], enemies: 6, chests: 3, streams: 4, groups: [[['gecko', 'scorpion'], 3], [['ostrich'], 3], [['meerkat', 'meerkat', 'scorpion'], 1]] },
      { grids: [[3, 3], [2, 4]], enemies: 6, spring: true, chests: 3, streams: 5, groups: [[['deadtree'], 2], [['ostrich', 'gecko'], 2], [['warthog'], 3], [['vulture'], 2]] },
      { grids: [[3, 3], [3, 4]], enemies: 7, chests: 3, streams: 6, groups: [[['vulture', 'vulture'], 2], [['warthog', 'gecko'], 2], [['oryx'], 3], [['deadtree', 'ostrich'], 2]] },
    ],
    loot: [
      [[{ item: 'dates' }, 3], [{ item: 'koshari' }, 4], [{ item: 'herb' }, 2], [{ gold: 60 }, 3]],
      [[{ item: 'koshari' }, 4], [{ item: 'mint' }, 3], [{ item: 'ticket' }, 1], [{ item: 'soup' }, 1], [{ gold: 100 }, 3], [{ gear: 'safari' }, 1]],
      [[{ item: 'biltong' }, 3], [{ item: 'mint' }, 3], [{ item: 'soup' }, 2], [{ gold: 150 }, 3], [{ gear: 'coffee' }, 1], [{ gear: 'bow' }, 1]],
      [[{ item: 'biltong' }, 4], [{ item: 'soup' }, 2], [{ gold: 220 }, 3], [{ gear: 'tooth' }, 1], [{ gear: 'scale' }, 1]],
    ],
    boss: {
      id: 'giant',
      rows: ['#############', '####.....####', '##.........##', '##....,....##', '#...........#', '#..,.....,..#', '#...........#', '##....,....##', '##.........##', '####.....####', '######.######', '#############'],
      start: { x: 6, y: 10 }, at: { x: 6, y: 3 },
      before: ['「ゴオオオオ……\nおれの砂丘から、出ていけ。」', '「この赤は、おれのものだ。\nどろぼうが、くれると言ったのだ！」'],
      after: ['「ゴオ……負けた。\n赤は、風にのせて返してやる。」', '「どろぼうは、高い山へ飛んでいったぞ。\n雲の上の、石の都だ。」'],
    },
    stamp: '砂丘の赤', wow: ['朝の光で、砂丘がまっ赤に燃えている。', '枯れ木の影が、白い地面に長くのびた。'], vista: 'dunes', theme: 'desert', song: 'desert',
    chat: ['「砂がまっ赤……のはずだよね。\n流れる砂に気をつけて。乗ると運ばれちゃう。」', '', '「見て、枯れ木がならんでる。\n……いま、動いた？」'],
  },
  peru: {
    name: 'ペルー', place: '雲の上の石の都', order: 3, dark: true, outdoor: true, sight: 4, lit: 4, veil: 'mist',
    floors: [
      { grids: [[2, 3], [3, 2]], enemies: 5, chests: 2, nooks: 1, groups: [[['cuy', 'cuy'], 3], [['potato'], 3], [['cuy', 'cuy', 'cuy'], 1]] },
      { grids: [[3, 3], [2, 4]], enemies: 6, chests: 2, nooks: 1, groups: [[['humming', 'cuy'], 2], [['llama'], 3], [['potato', 'potato'], 2]] },
      { grids: [[3, 3], [2, 4]], enemies: 6, spring: true, chests: 2, nooks: 2, groups: [[['llama', 'humming'], 2], [['pot', 'pot'], 2], [['puma'], 3]] },
      { grids: [[3, 3], [3, 4]], enemies: 7, chests: 2, nooks: 2, groups: [[['condor', 'humming'], 2], [['puma', 'llama'], 2], [['mason'], 2], [['condor', 'pot'], 2]] },
    ],
    loot: [
      [[{ item: 'koshari' }, 3], [{ item: 'biltong' }, 3], [{ item: 'mint' }, 2], [{ gold: 150 }, 3]],
      [[{ item: 'biltong' }, 4], [{ item: 'mate' }, 2], [{ item: 'soup' }, 2], [{ gold: 240 }, 3], [{ gear: 'poncho' }, 1]],
      [[{ item: 'biltong' }, 3], [{ item: 'mate' }, 3], [{ item: 'soup' }, 2], [{ gold: 340 }, 3], [{ gear: 'bell' }, 1], [{ gear: 'axe' }, 1]],
      [[{ item: 'biltong' }, 4], [{ item: 'mate' }, 3], [{ gold: 480 }, 3], [{ gear: 'feather' }, 1], [{ gear: 'goldmail' }, 1]],
    ],
    // 石の小部屋の宝。ふつうの宝箱より良い物が出る
    nook: [[{ gold: 500 }, 2], [{ gear: 'axe' }, 2], [{ gear: 'poncho' }, 2], [{ gear: 'bell' }, 1], [{ gear: 'feather' }, 1], [{ item: 'mate' }, 3], [{ item: 'biltong' }, 2]],
    boss: {
      id: 'sunidol',
      rows: ['#############', '#...........#', '#..#.....#..#', '#...........#', '#....,.,....#', '#..#.....#..#', '#....,.,....#', '#...........#', '#..#.....#..#', '#...........#', '######.######', '#############'],
      start: { x: 6, y: 10 }, at: { x: 6, y: 3 },
      before: ['太陽の像が、しずかに目をひらいた。', '「旅人よ。色は、だれのものか。」', '「……見る者みんなのもの、か。\nよい答えだ。ならば、力でも示してみよ。」'],
      after: ['「緑も、青も、朝の光も。\nすべて、もとの場所へ返そう。」'],
    },
    stamp: '山の緑と空の青', wow: ['雲が晴れて、石の都があらわれた。', '山の緑と、空の青。\n世界の色が、ぜんぶもどった。'], vista: 'andes', theme: 'inca', song: 'andes',
    chat: ['「わあ、雲の中だ。先がよく見えないね。\n大きな石は、押せば動きそう。」', '', '「石がぴったり組んである。\nむかしの人って、すごいなあ。」'],
  },
};
export const COUNTRY_ORDER = ['egypt', 'namibia', 'peru'];
