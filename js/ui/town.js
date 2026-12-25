// 町の施設。
import * as G from '../core/game.js';
import { ITEMS, GEAR } from '../data/items.js';
import { COUNTRIES } from '../data/countries.js';

const back = { id: '', label: 'やめる', back: true, wide: true };
export async function visit(app, to) {
  app.hold(true); app.audio.sfx('ok'); await { inn, shop, gear, airport }[to](app); app.ui.close(); app.hold(false);
}
async function inn(a) {
  const { ui, audio } = a, n = G.innPrice(a.g);
  if (G.rested(a.g)) return ui.say('「お元気そうですね！\n休まなくても大丈夫ですよ。」');
  ui.note(`「一泊${n}Gです。お休みになりますか？」\n所持金 ${a.g.gold}G`);
  if (!await ui.choose([{ id: 1, label: '休む', main: true }, { id: '', label: 'やめる', back: true }])) return;
  const r = G.rest(a.g); if (!r) return ui.say('「あら、お金が足りないようです。\nまた来てくださいね。」');
  ui.close(); await a.fade(async () => { a.set(r); audio.sfx('heal'); }); await ui.say('「おはようございます。\nいってらっしゃい！」');
}
async function shop(a) {
  const { ui } = a; let text = '「いらっしゃい！ 旅の道具はいかが？」';
  for (;;) {
    ui.note(`${text}\n所持金 ${a.g.gold}G`); const mode = await ui.choose([{ id: 'buy', label: '買う', main: true }, { id: 'sell', label: '売る' }, back]); if (!mode) return;
    for (text = mode === 'buy' ? '「どれにする？」' : '「何を売ってくれる？」'; ;) {
      ui.note(`${text}\n所持金 ${a.g.gold}G`);
      const ids = mode === 'buy' ? G.itemStock(a.g) : Object.keys(ITEMS).filter(i => a.g.items[i] > 0);
      const id = await ui.choose([...ids.map(i => ({ id: i, wide: true, label: `${ITEMS[i].name} ${mode === 'buy' ? ITEMS[i].price : ITEMS[i].sell}G`, sub: `${ITEMS[i].note}（持ち ${a.g.items[i] ?? 0}）`, off: mode === 'buy' && !G.buyItem(a.g, i) })), { ...back, label: 'もどる' }], { keep: true });
      if (!id) { text = '「ほかにご用は？」'; break; }
      a.set((mode === 'buy' ? G.buyItem : G.sellItem)(a.g, id)); text = mode === 'buy' ? `${ITEMS[id].name}を買った。` : `${ITEMS[id].name}を売った。`;
    }
  }
}
// 着けている物との差。2人なら両方ぶんを出す
export function gearDiff(g, id, who) {
  const one = m => { const d = GEAR[id].power - (GEAR[m.gear[GEAR[id].slot]]?.power ?? 0); return `${d >= 0 ? '+' : ''}${d}`; }, k = GEAR[id].slot === 'weapon' ? '攻撃' : '守り', note = GEAR[id].note ? ' ' + GEAR[id].note : '';
  return (who !== undefined || g.party.length === 1 ? k + one(g.party[who ?? 0]) : `${k} ${g.party.map(m => m.name + one(m)).join(' ')}`) + note;
}
async function gear(a) {
  const { ui } = a; let text = '「丈夫なやつをそろえてるよ！」';
  for (;;) {
    ui.note(`${text}\n所持金 ${a.g.gold}G`); const all = a.g.party.length;
    const c = await ui.choose([...G.gearStock(a.g).map(i => ({ id: i, wide: true, label: `${GEAR[i].name} ${G.owned(a.g, i) >= all ? '（持っている）' : GEAR[i].price + 'G'}`, sub: gearDiff(a.g, i), off: !G.buyGear(a.g, i) })), ...[...new Set(a.g.bag)].filter(i => !GEAR[i].rare).map(i => ({ id: '-' + i, wide: true, label: `売る: ${GEAR[i].name} ${GEAR[i].sell}G` })), back], { keep: true });
    if (!c) return;
    if (c[0] === '-') { a.set(G.sellGear(a.g, c.slice(1))); text = `${GEAR[c.slice(1)].name}を売った。`; continue; }
    a.set(G.buyGear(a.g, c)); ui.note(`${GEAR[c].name}を買った。\nすぐに身につける？`);
    const who = await ui.choose([...a.g.party.map((m, i) => ({ id: i, wide: all > 1, main: true, label: all > 1 ? m.name : 'つける', sub: all > 1 ? gearDiff(a.g, c, i) : '', off: m.gear[GEAR[c].slot] === c })), { id: -1, label: 'あとで', back: true, wide: all > 1 }]);
    if (who >= 0) a.set(G.equip(a.g, c, who)); text = '「まいど！」';
  }
}
async function airport(a) {
  const { ui } = a, open = G.openCountries(a.g), rank = i => a.g.cleared.includes(i) ? 1 : open.includes(i) ? 0 : 2; ui.note('「どちらへ行かれますか？」');
  const id = await ui.choose([...G.knownCountries(a.g).sort((x, y) => rank(x) - rank(y)).map(i => ({ id: i, wide: true, main: true, label: COUNTRIES[i].name, sub: a.g.cleared.includes(i) ? '色が戻った国' : open.includes(i) ? COUNTRIES[i].place : '前の国に色が戻ると飛べる', off: !open.includes(i) })), back]);
  if (!id) return; ui.close();
  await a.fade(async () => { a.set(G.enterCountry(a.g, id)); a.music(); }, a.floorName(id, 0)); await a.chat();
}
