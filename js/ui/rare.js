// めずらしい物を見つけた場面と、集めた物の一覧
import * as G from '../core/game.js';
import { GEAR, RARES } from '../data/items.js';
import { COUNTRIES, ENEMIES } from '../data/countries.js';
import { el } from './menu.js';

// 白黒の世界の中で、これだけは色つきで光る。base は後ろの絵
export async function showRare(a, id, base) {
  const before = a.draw, t0 = performance.now(); a.audio.sfx('rare');
  a.draw = time => { base(time); a.view.treasure('rare-' + id, performance.now() - t0); };
  await a.ui.wait(900, false); await a.ui.say([`めずらしい物だ！\n『${GEAR[id].name}』を手に入れた！`, `${GEAR[id].note}。\nメニューの「そうび」で付けられる。`]); a.draw = before;
}
// 今わかっている国のぶんだけ数える。第2部の国は、知らせが届くまで伏せる
export const raresOf = g => { const k = G.knownCountries(g); return RARES.filter(id => k.includes(GEAR[id].rare)); };
export const rareCount = g => `${g.found.length}/${raresOf(g).length}`;
export const whereFound = (g, id) => { const { rare, by } = GEAR[id], c = COUNTRIES[rare].name; return !G.openCountries(g).includes(rare) ? `${c}のどこか` : by ? `${c} ${ENEMIES[by].name}が落とす` : `${c}の宝箱`; };
export function collection(a) {
  return new Promise(done => {
    const s = a.sheet, list = el('div', '', 'rares'), b = el('button', 'とじる'); b.onclick = () => { s.hidden = true; a.audio.sfx('move'); done(true); };
    for (const id of raresOf(a.g)) { const got = a.g.found.includes(id), d = el('div', '', 'rare' + (got ? ' got' : '')), t = el('div'); t.append(el('strong', got ? GEAR[id].name : '？？？'), ...(got ? [el('span', GEAR[id].note)] : []), el('span', whereFound(a.g, id), 'where')); d.append(a.view.icon('rare-' + id, got), t); list.append(d); }
    s.replaceChildren(el('h2', `めずらしい物 ${rareCount(a.g)}`), list, b); s.hidden = false; s.scrollTop = 0;
  });
}
