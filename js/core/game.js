// 進行。状態は1つの素のJSONで、どの関数も書き換えずに新しい状態を返す。
import { COUNTRIES, COUNTRY_ORDER } from '../data/countries.js';
import { ITEMS, GEAR, SPELLS, MAX_ITEM } from '../data/items.js';
import { TOWN } from '../data/town.js';
import { makeRng } from './rng.js';
import { generateFloor, FLOW } from './dungeon.js';
import { heroStats, makeMember } from './hero.js';
import { startBattle } from './battle.js';

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const WALK = { town: new Set(['.', ',', ':']), dungeon: new Set(['.', ',', '>', 'u', 'd', 'l', 'r']) };

export function newGame(name, seed, mateName = 'あいぼう') {
  return { seed: seed >>> 0, party: [makeMember('hero', name)], mateName, gold: 40, items: { dates: 3, torch: 1 }, bag: [], cleared: [], stamps: {}, count: { steps: 0, battles: 0, lost: 0, trips: {} }, ended: false, place: { kind: 'town', ...TOWN.start }, battle: null };
}
// 版2（主人公1人だけ）のセーブを、今の形に直す
export function fromV2(g) {
  if (!g) return g;
  const { hero, ...rest } = g, p = g.place, m = { role: 'hero', ...hero };
  // HPとMPの最大が変わったので、はみ出さないようにする
  const s = heroStats(m), b = g.battle && { ...g.battle, st: [{ poison: !!g.battle.st.poison, sleep: g.battle.st.sleep || 0, blind: g.battle.st.blind || 0 }], buff: { atk: 0, def: 0 } };
  return { ...rest, party: [{ ...m, hp: Math.min(m.hp, s.maxHp), mp: Math.min(m.mp, s.maxMp) }], mateName: null, ended: false, battle: b, place: p.kind === 'dungeon' ? { ...p, rocks: [], back: null } : p };
}
export const mateWaiting = g => g.party.length === 1 && g.cleared.length > 0;
export function joinMate(g, name) {
  const n = name ?? g.mateName ?? 'あいぼう'; return { ...g, mateName: n, party: [...g.party, { ...makeMember('mate', n, Math.max(5, g.party[0].level - 1)), gear: { weapon: 'knife', armor: 'mantle', charm: null } }] };
}
const healed = party => party.map(m => { const s = heroStats(m); return { ...m, hp: s.maxHp, mp: s.maxMp }; });
export const rested = g => g.party.every(m => { const s = heroStats(m); return m.hp >= s.maxHp && m.mp >= s.maxMp; });

export const rowsOf = g => g.place.kind === 'town' ? TOWN.rows : g.place.rows;
// 着いた場所で、相棒が立つ隣のマス。空いていなければ、最初の1歩で現れる
function beside(p) {
  const objs = [...(p.chests ?? []), ...(p.rocks ?? []), ...(p.foes ?? []), ...(p.spring ? [p.spring] : [])], [dx, dy] = DIRS[p.dir];
  for (const [d, [x, y]] of Object.entries(DIRS).sort((a, b) => (b[1][0] === dx && b[1][1] === dy) - (a[1][0] === dx && a[1][1] === dy))) { const bx = p.x - x, by = p.y - y; if (p.rows[by]?.[bx] === '.' && !objs.some(o => o.x === bx && o.y === by)) return { ...p, back: { x: bx, y: by, dir: d } }; }
  return p;
}
const inTown = g => ({ ...g, place: { kind: 'town', ...TOWN.arrive }, battle: null });

export const openCountries = g => COUNTRY_ORDER.filter((id, i) => i === 0 || g.cleared.includes(COUNTRY_ORDER[i - 1]));

function look(p) {
  const c = COUNTRIES[p.country], r = !c.dark || p.boss || p.won ? 99 : p.light > 0 ? c.lit : c.sight, w = p.rows[0].length, seen = p.seen.split('');
  p.rows.forEach((row, y) => { for (let x = 0; x < w; x++) if (Math.hypot(x - p.x, y - p.y) <= r + .5) seen[y * w + x] = '1'; });
  return { ...p, seen: seen.join('') };
}
export const visible = (p, x, y) => { const c = COUNTRIES[p.country]; return !c.dark || p.boss || p.won || Math.hypot(x - p.x, y - p.y) <= (p.light > 0 ? c.lit : c.sight) + .5; };

function toFloor(g, country, floor, light) {
  const c = COUNTRIES[country], rng = makeRng(g.seed);
  if (floor === c.floors.length) {
    const b = c.boss, rows = b.rows;
    return { ...g, place: look({ kind: 'dungeon', country, floor, rows, ...b.start, dir: 'up', light: 0, seen: '0'.repeat(rows.length * rows[0].length), chests: [], foes: [], rocks: [], back: null, boss: { ...b.at } }) };
  }
  const def = c.floors[floor], f = generateFloor(rng, def);
  const foes = f.spots.map(s => ({ ...s, ids: rng.weighted(def.groups), awake: false, dazed: 0 }));
  const place = { kind: 'dungeon', country, floor, rows: f.rows, ...f.start, dir: 'down', light, seen: '0'.repeat(f.rows.length * f.rows[0].length), chests: f.chests, foes, rocks: f.rocks, spring: f.spring, back: null, boss: null };
  return { ...g, seed: rng.state(), place: look(beside(place)) };
}
export function enterCountry(g, country) {
  return toFloor({ ...g, count: { ...g.count, trips: { ...g.count.trips, [country]: (g.count.trips[country] ?? 0) + 1 } } }, country, 0, 0);
}
export const descend = g => toFloor(g, g.place.country, g.place.floor + 1, g.place.light);

function give(g, prize) {
  if (prize.gold) return { g: { ...g, gold: g.gold + prize.gold }, text: `${prize.gold}Gを見つけた！` };
  if (prize.item) {
    const n = g.items[prize.item] ?? 0, it = ITEMS[prize.item];
    if (n >= MAX_ITEM) return { g: { ...g, gold: g.gold + it.sell }, text: `${it.name}があったが、もう持てない。\n${it.sell}Gにかえた。` };
    return { g: { ...g, items: { ...g.items, [prize.item]: n + 1 } }, text: `${it.name}を手に入れた！` };
  }
  const gear = GEAR[prize.gear];
  if (full(g, prize.gear)) return { g: { ...g, gold: g.gold + gear.sell }, text: `${gear.name}があったが、もう持っている。\n${gear.sell}Gにかえた。` };
  return { g: { ...g, bag: [...g.bag, prize.gear] }, text: `${gear.name}を手に入れた！\nメニューの「そうび」で身につけられる。` };
}

// 1歩。events: moved / bump / door / person / chest / stairs / boss / battle / dark
export function stepField(g, dir) {
  const [dx, dy] = DIRS[dir], p = { ...g.place, dir }, x = p.x + dx, y = p.y + dy, tile = rowsOf(g)[y]?.[x] ?? '#';
  const stay = ev => ({ game: { ...g, place: p }, events: [ev] });
  if (p.kind === 'town') {
    if (TOWN.doors[tile]) return stay({ k: 'door', to: TOWN.doors[tile] });
    if (TOWN.people.some(t => t.x === x && t.y === y) || !WALK.town.has(tile)) return stay({ k: 'bump' });
    return { game: { ...g, place: { ...p, x, y, back: { x: p.x, y: p.y, dir } }, count: { ...g.count, steps: g.count.steps + 1 } }, events: [{ k: 'moved' }] };
  }
  const chest = p.chests.find(c => c.x === x && c.y === y);
  if (chest) {
    if (chest.open) return stay({ k: 'bump' });
    const rng = makeRng(g.seed), got = give({ ...g, seed: 0 }, rng.weighted(chest.nook ? COUNTRIES[p.country].nook : COUNTRIES[p.country].loot[p.floor]));
    return { game: { ...got.g, seed: rng.state(), place: { ...p, chests: p.chests.map(c => c === chest ? { ...c, open: true } : c) } }, events: [{ k: 'chest', text: got.text }] };
  }
  // 回復の泉。1回だけ使え、使うと枯れる
  if (p.spring && p.spring.x === x && p.spring.y === y) return p.spring.dry || rested(g) ? stay({ k: 'spring', used: false, dry: !!p.spring.dry }) : { game: { ...g, party: healed(g.party), place: { ...p, spring: { ...p.spring, dry: true } } }, events: [{ k: 'spring', used: true }] };
  if (p.boss && p.boss.x === x && p.boss.y === y) return stay({ k: 'boss' });
  const into = p.foes.findIndex(f => f.x === x && f.y === y);
  if (into >= 0) return meet({ ...g, place: p }, into);
  if (!WALK.dungeon.has(tile)) return stay({ k: 'bump' });
  // 石は、奥が空いていれば押して進める
  let rocks = p.rocks; const rock = rocks.find(r => r.x === x && r.y === y);
  if (rock) {
    const rx = x + dx, ry = y + dy;
    if (p.rows[ry]?.[rx] !== '.' || rocks.some(r => r.x === rx && r.y === ry) || p.chests.some(c => c.x === rx && c.y === ry) || (p.spring?.x === rx && p.spring.y === ry) || p.foes.some(f => f.x === rx && f.y === ry)) return stay({ k: 'bump' });
    rocks = rocks.map(r => r === rock ? { x: rx, y: ry } : r);
  }

  const rng = makeRng(g.seed), events = [{ k: 'moved', push: !!rock }], light = Math.max(0, p.light - 1);
  if (p.light === 1) events.push({ k: 'dark' });
  const foes = p.foes.map(f => ({ ...f }));
  let hit = -1;
  foes.forEach((f, i) => {
    if (f.dazed > 0) { f.dazed--; return; }
    const d = Math.abs(f.x - x) + Math.abs(f.y - y);
    if (!f.awake && d <= 5 && rng.chance(.5)) f.awake = true; else if (f.awake && d > 9) f.awake = false;
    let moves = [];
    if (f.awake) { if (rng.chance(.72)) { const ax = Math.sign(x - f.x), ay = Math.sign(y - f.y); moves = Math.abs(x - f.x) >= Math.abs(y - f.y) ? [[ax, 0], [0, ay]] : [[0, ay], [ax, 0]]; } }
    else if (rng.chance(.3)) moves = [rng.pick(Object.values(DIRS))];
    for (const [mx, my] of moves) {
      if (!mx && !my) continue;
      const nx = f.x + mx, ny = f.y + my;
      if (nx === x && ny === y) { if (hit < 0) hit = i; break; }
      if (p.rows[ny][nx] !== '.' || rocks.some(r => r.x === nx && r.y === ny) || (p.spring?.x === nx && p.spring.y === ny) || p.chests.some(c => c.x === nx && c.y === ny) || foes.some(o => o !== f && o.x === nx && o.y === ny)) continue;
      f.x = nx; f.y = ny; break;
    }
  });
  const game = { ...g, seed: rng.state(), count: { ...g.count, steps: g.count.steps + 1 }, place: look({ ...p, x, y, light, foes, rocks, back: { x: p.x, y: p.y, dir } }) };
  if (hit >= 0) { const m = meet(game, hit); return { game: m.game, events: [...events, ...m.events] }; }
  if (tile === '>') events.push({ k: 'stairs' });
  return { game, events };
}
// 流砂の上にいて、先が空いていれば、流される向き。流されないときは null
export function flowDir(g) {
  const p = g.place, f = p.kind === 'dungeon' && FLOW[p.rows[p.y][p.x]]; if (!f) return null;
  const x = p.x + f[0], y = p.y + f[1], at = o => o.x === x && o.y === y;
  return !WALK.dungeon.has(p.rows[y][x]) || p.chests.some(at) || p.rocks.some(at) || (p.spring && at(p.spring)) ? null : Object.keys(DIRS).find(d => DIRS[d][0] === f[0] && DIRS[d][1] === f[1]);
}
function meet(g, i) {
  const foe = g.place.foes[i];
  return { game: startBattle({ ...g, count: { ...g.count, battles: g.count.battles + 1 } }, foe.ids, i), events: [{ k: 'battle' }] };
}
export const fightBoss = g => startBattle({ ...g, count: { ...g.count, battles: g.count.battles + 1 } }, [COUNTRIES[g.place.country].boss.id], 'boss');

// 戦闘のあとしまつ
export function endBattle(g, over) {
  if (over === 'lost') {
    return inTown({ ...g, party: healed(g.party), gold: Math.floor(g.gold / 2), count: { ...g.count, lost: g.count.lost + 1 } });
  }
  const { from } = g.battle, p = g.place;
  if (from === 'boss') return { ...g, battle: null, place: look({ ...p, boss: null, won: true }) };
  return { ...g, battle: null, place: { ...p, foes: over === 'won' ? p.foes.filter((_, i) => i !== from) : p.foes.map((f, i) => i === from ? { ...f, dazed: 6, awake: true } : f) } };
}
export function clearCountry(g, date) {
  const id = g.place.country, first = !g.cleared.includes(id);
  return inTown({ ...g, party: healed(g.party), cleared: first ? [...g.cleared, id] : g.cleared, stamps: first ? { ...g.stamps, [id]: { date, level: g.party[0].level, trips: g.count.trips[id] } } : g.stamps });
}

export function inspect(g) {
  if (g.place.kind !== 'town') return null;
  const [dx, dy] = DIRS[g.place.dir], t = TOWN.people.find(q => q.x === g.place.x + dx && q.y === g.place.y + dy);
  return t ? { lines: t.lines[Math.min(g.cleared.length, t.lines.length - 1)], sprite: t.sprite } : null;
}

// 町と持ち物。できないときは null を返す
export const innPrice = g => TOWN.inn[Math.min(g.cleared.length, TOWN.inn.length - 1)];
export const rest = g => g.gold < innPrice(g) ? null : { ...g, gold: g.gold - innPrice(g), party: healed(g.party) };
// 町の品ぞろえ。国をクリアすると増え、2つ前の国の装備は並ばなくなる
export const itemStock = g => Object.keys(ITEMS).filter(id => ITEMS[id].from <= g.cleared.length);
export const gearStock = g => Object.keys(GEAR).filter(id => GEAR[id].from <= g.cleared.length && GEAR[id].from >= Math.min(g.cleared.length, 2) - 1);
export function buyItem(g, id) { const n = g.items[id] ?? 0; return g.gold < ITEMS[id].price || n >= MAX_ITEM ? null : { ...g, gold: g.gold - ITEMS[id].price, items: { ...g.items, [id]: n + 1 } }; }
export function sellItem(g, id) { return !(g.items[id] > 0) ? null : { ...g, gold: g.gold + ITEMS[id].sell, items: { ...g.items, [id]: g.items[id] - 1 } }; }
export const owned = (g, id) => g.bag.filter(b => b === id).length + g.party.filter(m => Object.values(m.gear).includes(id)).length;
// 同じ装備は人数ぶんまで。相棒がまだいなければ1つ
function full(g, id) { return owned(g, id) >= g.party.length; }
export function buyGear(g, id) { return g.gold < GEAR[id].price || full(g, id) ? null : { ...g, gold: g.gold - GEAR[id].price, bag: [...g.bag, id] }; }
const without = (bag, id) => { const i = bag.indexOf(id); return [...bag.slice(0, i), ...bag.slice(i + 1)]; };
export function sellGear(g, id) { return !g.bag.includes(id) ? null : { ...g, gold: g.gold + GEAR[id].sell, bag: without(g.bag, id) }; }
export function equip(g, id, who = 0) {
  if (!g.bag.includes(id)) return null;
  const slot = GEAR[id].slot, old = g.party[who].gear[slot];
  return { ...g, party: g.party.map((m, i) => i === who ? { ...m, gear: { ...m.gear, [slot]: id } } : m), bag: [...without(g.bag, id), ...(old ? [old] : [])] };
}
// 移動中に使う道具と呪文。caster 呪文を使う人 / ally 相手
export function useInField(g, kind, id, ally = 0, caster = 0) {
  const it = (kind === 'item' ? ITEMS : SPELLS)[id], e = it.effect, S = g.party.map(heroStats), party = g.party.map(m => ({ ...m }));
  if (it.battle || (kind === 'item' ? !(g.items[id] > 0) : party[caster].mp < it.mp)) return null;
  if (kind === 'spell') party[caster].mp -= it.mp;
  const paid = { ...g, party, items: kind === 'item' ? { ...g.items, [id]: g.items[id] - 1 } : g.items }, m = party[ally], who = g.party.length > 1 ? `${m?.name}の` : '';
  const heal = (i, n) => { const v = Math.min(S[i].maxHp - party[i].hp, n); party[i].hp += v; return v; };
  if (e.healAll) return party.every((x, i) => x.hp >= S[i].maxHp) ? null : (party.forEach((_, i) => heal(i, e.healAll)), { game: paid, text: '全員のHPが回復した。' });
  if (e.heal) { const n = heal(ally, e.heal); return n ? { game: paid, text: `${who}HPが${n}回復した。` } : null; }
  if (e.mp) { const n = Math.min(S[ally].maxMp - m.mp, e.mp); if (!n) return null; m.mp += n; return { game: paid, text: `${who}MPが${n}回復した。` }; }
  if (g.place.kind !== 'dungeon') return null;
  if (e.light) return COUNTRIES[g.place.country].torch ? { game: { ...paid, place: look({ ...g.place, light: e.light }) }, text: 'まわりが明るくなった！' } : null;
  if (e.home) return { game: inTown(paid), text: '飛行機で町へ帰った。', home: true };
  return null;
}
