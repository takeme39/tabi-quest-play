// 道具・装備・呪文。effect の種類だけを core が知っていて、名前や数値は全部ここで決める。
// from: 何か国クリアしたら町に並ぶか
export const ITEMS = {
  dates:   { name: 'なつめやし', price: 8, sell: 4, from: 0, effect: { heal: 30 }, note: 'HPを30くらい回復' },
  koshari: { name: 'コシャリ', price: 26, sell: 13, from: 0, effect: { heal: 80 }, note: 'HPを80くらい回復' },
  biltong: { name: 'ビルトン', price: 60, sell: 30, from: 1, effect: { heal: 160 }, note: 'HPを160くらい回復' },
  mint:    { name: 'ミントティー', price: 30, sell: 15, from: 0, effect: { mp: 12 }, note: 'MPを12回復' },
  mate:    { name: 'マテ茶', price: 90, sell: 45, from: 2, effect: { mp: 35 }, note: 'MPを35回復' },
  soup:    { name: '激辛スープ', price: 80, sell: 40, from: 1, effect: { revive: .5 }, note: '倒れた仲間を起こす', battle: true },
  herb:    { name: '旅の薬草', price: 6, sell: 3, from: 0, effect: { cure: true, heal: 5 }, note: '毒・眠り・目つぶしを治す', battle: true },
  torch:   { name: 'たいまつ', price: 10, sell: 5, from: 0, effect: { light: 120 }, note: '120歩、暗い所が明るい', field: true },
  spice:   { name: 'とうがらし玉', price: 18, sell: 9, from: 0, effect: { damageAll: 22 }, note: '敵ぜんたいに22くらい', battle: true },
  ticket:  { name: '帰りの航空券', price: 20, sell: 10, from: 0, effect: { home: true }, note: 'ダンジョンから町へ帰る', field: true },
};
export const MAX_ITEM = 9;

export const GEAR = {
  stick:    { name: '旅のつえ', slot: 'weapon', power: 4, price: 0, sell: 2, from: 9 },
  knife:    { name: '銅のナイフ', slot: 'weapon', power: 10, price: 70, sell: 35, from: 0 },
  scimitar: { name: '三日月の剣', slot: 'weapon', power: 18, price: 210, sell: 105, from: 0 },
  bow:      { name: '狩人の弓', slot: 'weapon', power: 27, price: 420, sell: 210, from: 1 },
  spear:    { name: '赤砂のやり', slot: 'weapon', power: 36, price: 760, sell: 380, from: 1 },
  axe:      { name: '青銅のおの', slot: 'weapon', power: 46, price: 1250, sell: 625, from: 2 },
  staff:    { name: '太陽のつえ', slot: 'weapon', power: 57, price: 2000, sell: 1000, from: 2 },
  shirt:    { name: '旅の服', slot: 'armor', power: 3, price: 0, sell: 1, from: 9 },
  mantle:   { name: '砂よけマント', slot: 'armor', power: 9, price: 60, sell: 30, from: 0 },
  vest:     { name: 'らくだ皮の胴着', slot: 'armor', power: 17, price: 190, sell: 95, from: 0 },
  safari:   { name: '探検家の上着', slot: 'armor', power: 26, price: 390, sell: 195, from: 1 },
  scale:    { name: 'うろこの胴着', slot: 'armor', power: 35, price: 700, sell: 350, from: 1 },
  poncho:   { name: 'アルパカのポンチョ', slot: 'armor', power: 45, price: 1150, sell: 575, from: 2 },
  goldmail: { name: '黄金の胸当て', slot: 'armor', power: 56, price: 1850, sell: 925, from: 2 },
  scarab:   { name: 'スカラベのお守り', slot: 'charm', power: 3, price: 90, sell: 45, from: 0, guard: 'poison', note: '毒を防ぐ' },
  sunglass: { name: '黒いサングラス', slot: 'charm', power: 2, price: 110, sell: 55, from: 0, guard: 'blind', note: '目つぶしを防ぐ' },
  coffee:   { name: '目覚ましの豆', slot: 'charm', power: 6, price: 320, sell: 160, from: 1, guard: 'sleep', note: '眠りを防ぐ' },
  tooth:    { name: 'きばの首かざり', slot: 'charm', power: 10, price: 380, sell: 190, from: 1 },
  bell:     { name: 'リャマの鈴', slot: 'charm', power: 14, price: 900, sell: 450, from: 2, guard: 'sleep', note: '眠りを防ぐ' },
  feather:  { name: 'コンドルの羽', slot: 'charm', power: 18, price: 1100, sell: 550, from: 2 },
};
export const SLOTS = { weapon: '武器', armor: '防具', charm: 'お守り' };

// learn: おぼえるレベル。hero 主人公 / mate 相棒
export const SPELLS = {
  oasis:  { name: 'オアシス', mp: 4, learn: { hero: 3, mate: 1 }, effect: { heal: 40 }, note: 'HPを40くらい回復' },
  clear:  { name: 'すっきり', mp: 3, learn: { mate: 1 }, effect: { cure: true }, note: '毒・眠り・目つぶしを治す', battle: true },
  sun:    { name: 'カンカン照り', mp: 5, learn: { hero: 5, mate: 1 }, effect: { damageAll: 20 }, note: '敵ぜんたいに20くらい', battle: true },
  wind:   { name: 'おいかぜ', mp: 6, learn: { mate: 8 }, effect: { buff: 'atk' }, note: '4巡のあいだ攻撃が上がる', battle: true },
  squall: { name: 'スコール', mp: 8, learn: { mate: 9 }, effect: { damage: 62 }, note: '敵ひとりに62くらい', battle: true },
  shade:  { name: 'ひかげ', mp: 7, learn: { mate: 11 }, effect: { buff: 'def' }, note: '4巡のあいだ受ける傷が減る', battle: true },
  lake:   { name: 'みずうみ', mp: 12, learn: { mate: 13 }, effect: { healAll: 80 }, note: '全員のHPを80くらい回復' },
  aurora: { name: 'オーロラ', mp: 14, learn: { mate: 14 }, effect: { damageAll: 58 }, note: '敵ぜんたいに58くらい', battle: true },
};
