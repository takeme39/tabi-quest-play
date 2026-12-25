import { GEAR, SPELLS } from '../data/items.js';

export const MAX_LEVEL = 70;
// レベルLになるのに要る累計の経験値
export const xpFor = level => Math.round(7 * (level - 1) ** 1.95);

// [レベル1の値, 1レベルごとの伸び]。主人公は打たれ強く、相棒は呪文が得意で少し早い
const GROW = {
  hero: { hp: [26, 7], mp: [2, 3], atk: [7, 2.3], def: [3, 1.3], spd: [6, 1.6] },
  mate: { hp: [21, 5.4], mp: [10, 3.6], atk: [5, 1.6], def: [2, 1.2], spd: [8, 1.8] },
};
export function makeMember(role, name, level = 1) {
  const m = { role, name, level, xp: xpFor(level), hp: 0, mp: 0, gear: { weapon: 'stick', armor: 'shirt', charm: null } }, s = heroStats(m);
  return { ...m, hp: s.maxHp, mp: s.maxMp };
}
export function heroStats(m) {
  const n = m.level - 1, G = GROW[m.role], v = k => Math.round(G[k][0] + n * G[k][1]), g = s => GEAR[m.gear[s]]?.power ?? 0;
  return { maxHp: v('hp'), maxMp: m.role === 'hero' && m.level < 3 ? 0 : v('mp'), atk: v('atk') + g('weapon'), def: v('def') + g('armor') + g('charm'), spd: v('spd'), guard: GEAR[m.gear.charm]?.guard ?? null, fx: GEAR[m.gear.charm]?.fx ?? {} };
}
// 呪文に要るMP。お守りで減ることがある
export const costOf = (m, id) => Math.ceil(SPELLS[id].mp * (GEAR[m.gear.charm]?.fx?.thrift ?? 1));
export const spellsOf = m => Object.keys(SPELLS).filter(id => SPELLS[id].learn[m.role] <= m.level);

export function gainXp(member, xp) {
  let h = { ...member, xp: member.xp + xp }; const ups = [];
  while (h.level < MAX_LEVEL && h.xp >= xpFor(h.level + 1)) {
    const before = heroStats(h); h = { ...h, level: h.level + 1 }; const after = heroStats(h);
    // 上がった分だけ今のHPとMPも増やす
    h.hp += after.maxHp - before.maxHp; h.mp += after.maxMp - before.maxMp;
    ups.push({ level: h.level, before, after, spells: Object.values(SPELLS).filter(s => s.learn[h.role] === h.level).map(s => s.name) });
  }
  return { hero: h, ups };
}
