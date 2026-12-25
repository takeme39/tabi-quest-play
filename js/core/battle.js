// コマンド戦闘。全員ぶんの命令で1巡を計算し、起きたことを順番どおりの events で返す。
import { ENEMIES } from '../data/countries.js';
import { ITEMS, SPELLS, GEAR, RARE, RARES } from '../data/items.js';
import { heroStats, gainXp, spellsOf, costOf } from './hero.js';
import { makeRng } from './rng.js';

const LETTER = ['A', 'B', 'C'];
export const damage = (rng, atk, def) => Math.max(1, Math.round((atk - def / 2) / 2 * (0.85 + rng.next() * 0.3)));
export const noAil = () => ({ poison: false, sleep: 0, blind: 0 });

export function startBattle(game, ids, from) {
  const same = {}, seen = {}; for (const id of ids) same[id] = (same[id] ?? 0) + 1;
  const enemies = ids.map(id => { const n = seen[id] = (seen[id] ?? -1) + 1; return { id, name: ENEMIES[id].name + (same[id] > 1 ? LETTER[n] : ''), hp: ENEMIES[id].hp }; });
  return { ...game, battle: { enemies, from, turn: 0, runs: 0, boss: ids.some(id => ENEMIES[id].boss), st: game.party.map(noAil), buff: { atk: 0, def: 0 } } };
}
// 次にボスが取る行動。大わざの予告を画面に出すため
// 弱ると技が変わるボスは、巡の終わりに phase が進む。since はその時の巡
const scriptOf = b => { const d = ENEMIES[b.enemies[0].id]; return b.phase ? d.angry : d.script; };
export const bossNext = b => { const s = b.boss && scriptOf(b); return s ? s[(b.turn - (b.since ?? 0)) % s.length] : null; };
export const canAct = (g, i) => g.party[i].hp > 0 && !g.battle.st[i].sleep;

// 敵の行動。c は1巡のあいだだけ使う作業用の入れ物
const hit = (text, k) => (c, e) => { const t = c.aim(); c.say(text.replace('E', e.name), { act: e.i }); c.hurt(e, t, k); return t; };
const lazy = text => (c, e) => { c.say(text.replace('E', e.name), { act: e.i }); };
const ailing = (text, kind, p) => (c, e) => { const t = c.aim(); c.say(text.replace('E', e.name), { act: e.i }); c.ail(t, kind, p); };
export const ACTS = {
  attack: hit('Eのこうげき！', 1),
  roll: hit('Eは勢いよくころがってきた！', 1.35),
  ram: hit('Eは頭から突っこんできた！', 1.4),
  dive: hit('Eは空から急降下してきた！', 1.4),
  spit: (c, e) => { const t = hit('Eはつばをはいた！', .7)(c, e); if (c.up(t)) c.ail(t, 'blind', .4); },
  double: (c, e) => { const t = hit('Eはすばやく2回とびかかった！', .7)(c, e); if (c.up(t)) c.hurt(e, t, .7); },
  poison: (c, e) => { const t = hit('Eの毒のひとさし！', .8)(c, e); if (c.up(t)) c.ail(t, 'poison', .55); },
  sleep: ailing('Eは子もり歌をうたった。', 'sleep', .5),
  blind: ailing('Eは砂をまきあげた！', 'blind', .6),
  flash: (c, e) => { c.say(`${e.name}はまぶしく光った！`, { act: e.i }); for (const t of c.living()) c.ail(t, 'blind', .45); },
  // ---- 第2部 ----
  whip: (c, e) => { c.say(`${e.name}は長い腕をふりまわした！`, { act: e.i }); for (const t of c.living()) c.hurt(e, t, .6); },
  stomp: (c, e) => { c.say(`${e.name}は地面をふみならした！`, { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, .65); },
  spore: (c, e) => { c.say(`${e.name}は花粉をまきちらした！`, { act: e.i }); for (const t of c.living()) c.ail(t, 'poison', .4); },
  cold: ailing('Eは眠くなるような冷気をはいた。', 'sleep', .45),
  steam: (c, e) => { c.say(`${e.name}は白いけむりをはいた！`, { act: e.i }); for (const t of c.living()) c.ail(t, 'blind', .4); },
  dazzle: ailing('Eはきらりと光った！', 'blind', .55),
  mimic: (c, e) => { const t = c.aim(); c.say(`${e.name}は${c.nameOf(t)}のまねをした！`, { act: e.i }); c.hurt(e, t, 1.25); },
  sing: ailing('Eは波の歌をうたった。', 'sleep', .5),
  nap: lazy('Eはうとうとしている。'), pose: lazy('Eは片足で立っている。'), howl: lazy('Eは空にむかって遠ぼえをした。'),
  root: (c, e) => { c.say('地面の下で、大きな根が動いている！', { act: e.i, warn: true }); },
  uproot: (c, e) => { c.say('地面をわって、根がとびだした！', { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, 1.4); },
  sap: (c, e) => c.mend(e, .06, `${e.name}は雨のしずくを飲んだ。`),
  rise: (c, e) => { c.say(`${e.name}は後ろ足で立ちあがった！`, { act: e.i, warn: true }); },
  slam: (c, e) => { c.say(`${e.name}が氷をたたきわった！`, { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, 1.4); },
  yellow: (c, e) => { c.say(`${e.name}は夕日の黄色をなげた！`, { act: e.i }); const t = c.aim(); c.hurt(e, t, .8); if (c.up(t)) c.ail(t, 'blind', .5); },
  red: (c, e) => { c.say(`${e.name}は砂丘の赤をなげた！`, { act: e.i }); c.hurt(e, c.aim(), 1.25); },
  green: (c, e) => { c.say(`${e.name}は山の緑をひろげた。`, { act: e.i }); for (const t of c.living()) c.ail(t, 'sleep', .35); },
  bag: (c, e) => { c.say(`${e.name}は、大きな袋の口をひらいた！`, { act: e.i, warn: true }); },
  spill: (c, e) => { c.say('ぬすまれた色が、いちどにふきだした！', { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, 1.45); },
  tears: (c, e) => c.mend(e, .04, `${e.name}は目をこすった。`),
  tangle: lazy('Eは包帯がからまって動けない。'), groom: lazy('Eは毛づくろいをしている。'), idle: lazy('Eはじっとしている。'), look: lazy('Eは遠くを見はっている。'), chew: lazy('Eは草をもぐもぐしている。'),
  drink: (c, e) => c.mend(e, .25, `${e.name}は地面から水を吸いあげた。`),
  shine: (c, e) => c.mend(e, .07, `${e.name}は太陽の光をあびた。`),
  breath: (c, e) => { c.say(`${e.name}は熱い風をふきつけた！`, { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, .7); },
  charge: (c, e) => { c.say(`${e.name}は息を大きく吸いこんだ！`, { act: e.i, warn: true }); },
  blast: (c, e) => { c.say(`${e.name}の砂あらし！`, { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, c.living().length > 1 ? 1.3 : 1.75); },
  gather: (c, e) => { c.say(`${e.name}に光が集まっていく！`, { act: e.i, warn: true }); },
  ray: (c, e) => { c.say(`${e.name}の太陽光線！`, { act: e.i, shake: true }); for (const t of c.living()) c.hurt(e, t, 1.4); },
};
export const WARNS = new Set(['charge', 'gather', 'root', 'rise', 'bag']), BLASTS = new Set(['blast', 'ray', 'uproot', 'slam', 'spill']);

export function battleTurn(game, cmds) {
  const rng = makeRng(game.seed), b = structuredClone(game.battle), party = game.party.map(m => ({ ...m })), items = { ...game.items }, S = party.map(heroStats), events = [];
  let over = null;
  // party と foes は、その時点の見た目を再現するために毎回つける
  const say = (text, x = {}) => events.push({ text, party: party.map(m => ({ hp: m.hp, mp: m.mp })), foes: b.enemies.map(e => e.hp), ...x });
  const alive = () => b.enemies.map((e, i) => ({ ...e, i })).filter(e => e.hp > 0), living = () => party.map((_, i) => i).filter(i => party[i].hp > 0);
  const strike = (i, n, crit) => { const e = b.enemies[i]; e.hp = Math.max(0, e.hp - n); say(`${e.name}に${n}のダメージ！`, { hit: i, n, crit }); if (!e.hp) say(`${e.name}をやっつけた！`, { down: i }); };
  const wound = (i, n, text) => { const m = party[i], keep = S[i].fx.last && n >= m.hp && m.hp > 1 && !b.held?.includes(i); m.hp = keep ? 1 : Math.max(0, m.hp - n); say(text, { hurt: n, who: i }); if (keep) { b.held = [...(b.held ?? []), i]; return say(`${m.name}はふみとどまった！`, { heal: 1, who: i }); } if (!m.hp) { b.st[i] = noAil(); say(`${m.name}は倒れた……`, { fell: i }); } };
  const c = {
    say, living, up: i => party[i].hp > 0, nameOf: i => party[i].name,
    aim: () => { const l = living(); return l.length > 1 ? rng.weighted(l.map(i => [i, party[i].role === 'hero' ? 3 : 2])) : l[0]; },
    hurt(e, i, k) {
      if (S[i].fx.dodge && !b.st[i].sleep && rng.chance(S[i].fx.dodge)) return say(`${party[i].name}はひらりとかわした！`);
      const n = Math.max(1, Math.round(damage(rng, ENEMIES[e.id].atk, S[i].def) * k * (b.buff.def ? .65 : 1) * (S[i].fx.tough ?? 1) * (cmds[i]?.type === 'guard' && !b.st[i].sleep ? .45 : 1)));
      if (b.st[i].sleep && rng.chance(.5)) b.st[i].sleep = 0;
      wound(i, n, `${party[i].name}は${n}のダメージを受けた。`);
    },
    ail(i, kind, p) {
      const m = party[i];
      if (S[i].guard === kind || S[i].guard === 'all') return say(`お守りが${m.name}を守った！`);
      if (b.st[i][kind] || !rng.chance(p)) return say(`${m.name}には効かなかった。`);
      b.st[i][kind] = { poison: true, sleep: 2, blind: 4 }[kind];
      say({ poison: `${m.name}は毒を受けた！`, sleep: `${m.name}は眠ってしまった！`, blind: `${m.name}は目が見えにくくなった！` }[kind], { ail: kind, who: i });
    },
    mend(e, k, text) { const f = b.enemies[e.i], full = ENEMIES[e.id].hp, n = Math.min(full - f.hp, Math.round(full * k)); say(text, { act: e.i }); f.hp += n; say(n ? `${e.name}は${n}回復した。` : 'しかし何も起きなかった。'); },
  };
  const near = n => Math.round(n * (.9 + rng.next() * .2));
  const healOne = (i, amount) => { const n = Math.min(S[i].maxHp - party[i].hp, near(amount)); party[i].hp += n; say(`${party[i].name}のHPが${n}回復した。`, { heal: n, who: i }); };
  function effect(x, i, cmd) {
    const ally = party[cmd.ally] ? cmd.ally : i;
    if (x.revive) { if (party[ally].hp > 0) return say('しかし何も起きなかった。'); party[ally].hp = Math.round(S[ally].maxHp * x.revive); return say(`${party[ally].name}は起き上がった！`, { heal: party[ally].hp, who: ally }); }
    if ((x.heal || x.mp || (x.cure && !x.heal)) && party[ally].hp <= 0) return say('しかし何も起きなかった。');
    if (x.heal) healOne(ally, x.heal);
    if (x.healAll) for (const t of living()) healOne(t, x.healAll);
    if (x.mp) { const n = Math.min(S[ally].maxMp - party[ally].mp, x.mp); party[ally].mp += n; say(`${party[ally].name}のMPが${n}回復した。`, { heal: n, who: ally }); }
    if (x.cure) { b.st[ally] = noAil(); say(`${party[ally].name}の調子がもどった。`); }
    if (x.buff) { b.buff[x.buff] = 4; say(x.buff === 'atk' ? '追い風が吹いた！ 攻撃が上がった！' : 'ひんやりした影が守ってくれる！', { heal: 1 }); }
    if (x.strike) { const t = target(cmd); return strike(t, Math.round(damage(rng, S[i].atk, ENEMIES[b.enemies[t].id].def) * x.strike * (b.buff.atk ? 1.35 : 1))); }
    if (x.damageAll) for (const e of alive()) strike(e.i, Math.max(1, Math.round(x.damageAll * (.85 + rng.next() * .3))));
    if (x.damage) strike(target(cmd), Math.max(1, Math.round(x.damage * (.85 + rng.next() * .3))));
  }
  const target = cmd => b.enemies[cmd.target]?.hp > 0 ? cmd.target : alive()[0].i;
  function memberActs(i) {
    const m = party[i], st = b.st[i], cmd = cmds[i] ?? { type: 'attack' };
    if (st.sleep) { st.sleep--; return say(st.sleep ? `${m.name}は眠っている……` : `${m.name}は目をさました！`); }
    if (cmd.type === 'spell' && m.mp >= costOf(m, cmd.id)) { const s = SPELLS[cmd.id]; m.mp -= costOf(m, cmd.id); say(`${m.name}は${s.name}をとなえた！`, { cast: true }); return effect(s.effect, i, cmd); }
    if (cmd.type === 'item' && items[cmd.id] > 0) { items[cmd.id]--; say(`${m.name}は${ITEMS[cmd.id].name}を使った。`); return effect(ITEMS[cmd.id].effect, i, cmd); }
    if (cmd.type === 'guard') return;
    swing(i, cmd); // 道具が先に無くなっていたら、代わりに攻撃する
    if (S[i].fx.twice && alive().length && rng.chance(S[i].fx.twice)) swing(i, cmd, 'もう1度こうげき！');
  }
  function swing(i, cmd, text = `${party[i].name}のこうげき！`) {
    const t = target(cmd), st = b.st[i]; say(text, { swing: t });
    if (rng.chance(st.blind ? .5 : .04)) return say('こうげきは外れた。', { miss: t });
    const crit = rng.chance(S[i].fx.crit ?? 1 / 16); if (crit) say('すごい手ごたえ！');
    strike(t, Math.round((crit ? S[i].atk * .9 : damage(rng, S[i].atk, ENEMIES[b.enemies[t].id].def)) * (b.buff.atk ? 1.35 : 1)), crit);
  }
  const foeActs = i => { const e = { ...b.enemies[i], i }, d = ENEMIES[e.id]; ACTS[!d.script ? rng.weighted(d.acts) : i ? d.script[b.turn % d.script.length] : now](c, e); };

  const now = bossNext(b), roll = v => v * (.7 + rng.next() * .6), fleeing = cmds.some(x => x?.type === 'run');
  const line = alive().map(e => ({ foe: e.i, v: roll(ENEMIES[e.id].spd) }));
  if (fleeing) {
    const top = Math.max(...alive().map(e => ENEMIES[e.id].spd)), mine = Math.max(...living().map(i => S[i].spd));
    say(`${party[living()[0]].name}${living().length > 1 ? 'たち' : ''}はにげだした！`);
    if (!b.boss && rng.chance(Math.min(.95, .6 + (mine - top) * .02 + b.runs * .2))) over = 'fled'; else { b.runs++; say('しかし回りこまれてしまった！'); }
  } else for (const i of living()) { if (cmds[i]?.type === 'guard' && !b.st[i].sleep) say(`${party[i].name}は身をまもっている。`, { guard: i }); line.push({ me: i, v: cmds[i]?.type === 'item' ? 1e3 : S[i].fx.first ? 900 + S[i].spd : roll(S[i].spd) }); } // 道具は先に使える
  for (const { foe, me } of line.sort((a, z) => z.v - a.v)) {
    if (over || !living().length || !alive().length) break;
    if (foe !== undefined) { if (b.enemies[foe].hp > 0) foeActs(foe); } else if (party[me].hp > 0) memberActs(me);
  }
  if (!over && alive().length) for (const i of living()) {
    if (b.st[i].poison) { const n = Math.max(1, Math.round(S[i].maxHp * .05)); wound(i, n, `${party[i].name}は毒で${n}のダメージ。`); }
    if (S[i].fx.regen && party[i].hp > 0 && party[i].hp < S[i].maxHp) { const n = Math.min(S[i].maxHp - party[i].hp, Math.round(S[i].maxHp * S[i].fx.regen)); party[i].hp += n; say(`${party[i].name}のHPが${n}戻った。`, { heal: n, who: i, quick: true }); }
    if (b.st[i].blind && --b.st[i].blind === 0) say(`${party[i].name}の目が見えるようになった。`);
  }
  for (const k of ['atk', 'def']) if (b.buff[k] && --b.buff[k] === 0 && alive().length && living().length) say(k === 'atk' ? '追い風がやんだ。' : '影が消えた。');
  b.turn++;
  if (b.boss && !over) { const e = b.enemies[0], d = ENEMIES[e.id]; if (d.angry && !b.phase && e.hp > 0 && e.hp < d.hp * .5 && living().length) { b.phase = 1; b.since = b.turn; say(d.angryText, { act: 0, warn: true }); } }

  let next = { ...game, party, items, battle: b, seed: rng.state() };
  if (!living().length) { say(party.length > 1 ? 'みんな力つきてしまった……' : `${party[0].name}は力つきた……`, { dead: true }); over = 'lost'; } else if (!alive().length) over = 'won';
  if (over === 'won') {
    const sum = k => b.enemies.reduce((n, e) => n + ENEMIES[e.id][k], 0) * Math.max(...S.map(s => s.fx[k] ?? 1)), xp = Math.round(sum('xp')), gold = Math.round(sum('gold'));
    for (const m of party) if (!m.hp) m.hp = 1; // 倒れた仲間も、勝てば起き上がる
    say(`勝った！ 経験値${xp}と${gold}Gを手に入れた。`, { win: true });
    party.forEach((m, i) => {
      const g = gainXp(m, xp); party[i] = g.hero;
      for (const u of g.ups) {
        say(`${m.name}はレベル${u.level}になった！\nHP+${u.after.maxHp - u.before.maxHp} 攻撃+${u.after.atk - u.before.atk} 守り+${u.after.def - u.before.def} 早さ+${u.after.spd - u.before.spd}`, { up: true });
        for (const s of u.spells) say(`${m.name}は呪文『${s}』をおぼえた！`, { up: true });
      }
    });
    next = { ...next, party: [...party], gold: game.gold + gold };
    // 決まった敵が、まれに落とす
    const rare = RARES.find(id => GEAR[id].by && b.enemies.some(e => e.id === GEAR[id].by) && !game.found.includes(id));
    if (rare && rng.chance(RARE.drop)) { next = { ...next, seed: rng.state(), bag: [...next.bag, rare], found: [...next.found, rare] }; say(`${b.enemies.find(e => e.id === GEAR[rare].by).name}が、何か落とした……`, { rare }); }
  }
  return { game: next, events, over };
}

// オート: 弱った仲間がいれば回復、敵が多ければ範囲の呪文、ふだんは弱った敵から攻撃。大わざに備える判断はしない
export function autoCommands(g, low = .38) {
  const b = g.battle, S = g.party.map(heroStats), foes = b.enemies.map((e, i) => ({ i, hp: e.hp })).filter(e => e.hp > 0).sort((a, z) => a.hp - z.hp), plan = g.party.map(m => m.hp), items = { ...g.items };
  const cmds = g.party.map(() => null), order = g.party.map((_, i) => i).sort((a, z) => (g.party[a].role === 'mate' ? 0 : 1) - (g.party[z].role === 'mate' ? 0 : 1));
  for (const i of order) {
    if (!canAct(g, i)) continue;
    const m = g.party[i], know = spellsOf(m).filter(id => costOf(m, id) <= m.mp), hurt = g.party.map((_, k) => k).filter(k => g.party[k].hp > 0 && plan[k] < S[k].maxHp * low).sort((x, y) => plan[x] / S[x].maxHp - plan[y] / S[y].maxHp);
    const fallen = g.party.findIndex(x => x.hp <= 0); if (fallen >= 0 && know.includes('wake')) { cmds[i] = { type: 'spell', id: 'wake', ally: fallen }; continue; } if (fallen >= 0 && b.boss && items.soup > 0) { cmds[i] = { type: 'item', id: 'soup', ally: fallen }; items.soup--; continue; }
    if (hurt.length > 1 && (know.includes('dawn') || know.includes('lake'))) { const id = know.includes('dawn') ? 'dawn' : 'lake'; cmds[i] = { type: 'spell', id }; plan.forEach((_, k) => { plan[k] += SPELLS[id].effect.healAll; }); continue; }
    if (hurt.length) {
      const k = hurt[0], gap = S[k].maxHp - plan[k], big = know.includes('river'), food = ['amok', 'biltong', 'koshari', 'dates'].filter(id => items[id] > 0).sort((x, y) => Math.abs(ITEMS[x].effect.heal - gap) - Math.abs(ITEMS[y].effect.heal - gap))[0];
      if (food && (gap > (big ? 190 : 75) || !know.includes('oasis'))) { cmds[i] = { type: 'item', id: food, ally: k }; items[food]--; plan[k] += ITEMS[food].effect.heal; continue; }
      if (big && gap > 60) { cmds[i] = { type: 'spell', id: 'river', ally: k }; plan[k] += 140; continue; }
      if (know.includes('oasis')) { cmds[i] = { type: 'spell', id: 'oasis', ally: k }; plan[k] += 40; continue; }
    }
    const wide = ['snow', 'aurora', 'sun'].find(id => know.includes(id));
    if (m.role === 'mate' && foes.length > 1 && wide && m.mp > S[i].maxMp * .45) { cmds[i] = { type: 'spell', id: wide }; continue; }
    const bolt = ['thunder', 'squall'].find(id => know.includes(id)); if (m.role === 'mate' && b.boss && bolt && m.mp > S[i].maxMp * .4) { cmds[i] = { type: 'spell', id: bolt, target: foes[0].i }; continue; }
    if (m.role === 'hero' && b.boss && know.includes('gale') && m.mp > S[i].maxMp * .35) { cmds[i] = { type: 'spell', id: 'gale', target: foes[0].i }; continue; }
    cmds[i] = { type: 'attack', target: foes[0].i };
  }
  return cmds;
}
