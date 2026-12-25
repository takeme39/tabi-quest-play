// まんたん。全員のHPを、いちばん少ないMPで満タンにする組み合わせを総当たりで探す。足りない分は食べ物で補える。
import { heroStats, spellsOf, costOf } from './hero.js';
import { ITEMS, SPELLS } from '../data/items.js';

const HP = id => (ITEMS[id] ?? SPELLS[id]).effect, one = id => HP(id).heal, all = id => HP(id).healAll;
const FOODS = Object.keys(ITEMS).filter(id => one(id) && !ITEMS[id].battle).sort((a, b) => one(b) - one(a)), FEAST = Object.keys(ITEMS).find(id => all(id));
const need = (gap, n) => Math.max(0, Math.ceil(gap / n));

// 1人の残り gap に対して、むだな1つが無い組み合わせを全部出す（足りないままの物も含む）
function covers(gap, ids, limit) {
  let out = [{ n: ids.map(() => 0), hp: 0 }];
  ids.forEach((id, k) => { out = out.flatMap(c => Array.from({ length: Math.min(limit[k], need(gap - c.hp, one(id))) + 1 }, (_, j) => ({ n: c.n.map((v, i) => i === k ? j : v), hp: c.hp + j * one(id) }))); });
  return out.map(c => ({ n: c.n, got: Math.min(gap, c.hp) }));
}
const pairs = (gaps, ids, limit) => gaps.reduce((list, gap) => { const L = covers(gap, ids, limit); return list.flatMap(a => L.map(b => ({ n: a.n.map((v, i) => v + b.n[i]), got: [...a.got, b.got] })).filter(c => c.n.every((v, i) => v <= limit[i]))); }, [{ n: ids.map(() => 0), got: [] }]);
const sum = a => a.reduce((x, y) => x + y, 0);

function bySpell(g, gaps) {
  const top = Math.max(...gaps), P = g.party, who = id => P.map((_, i) => i).filter(i => spellsOf(P[i]).includes(id)), max = P.map(m => heroStats(m).maxMp);
  const D = who('dawn')[0], L = who('lake')[0], singles = ['river', 'oasis'], cost = singles.map(id => P.map(m => costOf(m, id))), can = singles.map(who); let best = { hp: 0, mp: 0, even: 0, got: gaps.map(() => 0), pay: P.map(() => 0) };
  for (let d = 0; d <= (D === undefined ? 0 : need(top, all('dawn'))); d++) for (let l = 0; l <= (L === undefined ? 0 : need(top - d * all('dawn'), all('lake'))); l++) {
    const base = P.map((m, i) => (i === D ? d * costOf(m, 'dawn') : 0) + (i === L ? l * costOf(m, 'lake') : 0)); if (base.some((v, i) => v > P[i].mp)) continue;
    const wide = d * all('dawn') + l * all('lake'), rest = gaps.map(x => Math.max(0, x - wide));
    for (const c of pairs(rest, singles, can.map(w => w.length ? 99 : 0))) {
      const hp = sum(gaps) - sum(rest) + sum(c.got); if (hp < best.hp) continue;
      // 1人用の呪文を、だれが何回となえるか
      const split = k => can[k].length < 2 ? [P.map((_, i) => i === can[k][0] ? c.n[k] : 0)] : Array.from({ length: c.n[k] + 1 }, (_, j) => [j, c.n[k] - j]);
      for (const r of split(0)) for (const o of split(1)) {
        const pay = P.map((_, i) => base[i] + r[i] * cost[0][i] + o[i] * cost[1][i]); if (pay.some((v, i) => v > P[i].mp)) continue;
        const mp = sum(pay), even = Math.min(...P.map((m, i) => max[i] ? (m.mp - pay[i]) / max[i] : 1));
        if (hp > best.hp || mp < best.mp || (mp === best.mp && even > best.even)) best = { hp, mp, even, pay, got: gaps.map((x, i) => x - rest[i] + c.got[i]) };
      }
    }
  }
  return best;
}
function byFood(g, gaps) {
  const left = FOODS.map(id => g.items[id] ?? 0), feast = g.items[FEAST] ?? 0; let best = { hp: 0, price: 0, got: gaps.map(() => 0), foods: {} };
  for (let f = 0; f <= Math.min(feast, need(Math.max(...gaps), all(FEAST))); f++) {
    const rest = gaps.map(x => Math.max(0, x - f * all(FEAST)));
    for (const c of pairs(rest, FOODS, left)) {
      const hp = sum(gaps) - sum(rest) + sum(c.got), price = f * ITEMS[FEAST].price + sum(c.n.map((v, i) => v * ITEMS[FOODS[i]].price));
      if (hp > best.hp || (hp === best.hp && price < best.price)) best = { hp, price, got: gaps.map((x, i) => x - rest[i] + c.got[i]), foods: Object.fromEntries([[FEAST, f], ...FOODS.map((id, i) => [id, c.n[i]])].filter(x => x[1])) };
    }
  }
  return best;
}
// food: 呪文で足りない分に、食べ物も使うか。何も回復できなければ null
export function fillUp(g, food = false) {
  const gaps = g.party.map(m => heroStats(m).maxHp - m.hp); if (!sum(gaps)) return null;
  const s = bySpell(g, gaps), rest = gaps.map((x, i) => x - s.got[i]), f = food && sum(rest) ? byFood(g, rest) : null, got = s.got.map((v, i) => v + (f?.got[i] ?? 0)); if (!sum(got)) return null;
  const items = { ...g.items }; for (const [id, n] of Object.entries(f?.foods ?? {})) items[id] -= n;
  return { game: { ...g, items, party: g.party.map((m, i) => ({ ...m, hp: m.hp + got[i], mp: m.mp - s.pay[i] })) }, mp: s.mp, foods: f?.foods ?? {}, full: sum(got) === sum(gaps) };
}
