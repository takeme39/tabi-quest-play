// 戦闘の場面。計算は core/battle.js に任せ、起きたことを順に見せるだけ。
import { battleTurn, autoCommands, bossNext, canAct, BLASTS } from '../core/battle.js';
import { endBattle } from '../core/game.js';
import { ITEMS, SPELLS } from '../data/items.js';
import { showRare } from './rare.js';
import { COUNTRIES } from '../data/countries.js';
import { spellsOf, heroStats, costOf } from '../core/hero.js';

const back = { id: '', label: 'もどる', back: true, wide: true };
// 相手に仲間を選ぶ必要がある効き目か
export const forAlly = e => !!(e.heal || e.mp || e.cure || e.revive);

export async function runBattle(app) {
  const { ui, audio } = app, fast = () => app.settings.fast ? .5 : 1;
  let rounds = 0; const choose = o => ui.choose(o, { quick: rounds > 0 }); // 台詞のすぐあとの1ターン目だけは、全部のボタンを連打から守る
  let auto = false, fx = {}, foes = app.g.battle.enemies.map(e => e.hp), scene = app.g;
  app.hold(true); audio.sfx('battle'); audio.music(app.g.battle.boss ? COUNTRIES[app.g.place.country].bossSong ?? 'boss' : 'battle'); app.show = {};
  app.draw = time => app.view.battle(scene, { time, now: performance.now(), foes, fx, color: scene.cleared.includes(scene.place.country), bottom: app.talkTop() });
  if (!app.g.battle.turn) { ui.note(`${app.g.battle.enemies.map(e => e.name).join('と\n')}があらわれた！`); await ui.wait(800 * fast()); }

  // 1人ぶんの命令。'back' なら前の人に戻る
  async function ask(i, picked) {
    const g = app.g, b = g.battle, m = g.party[i], alive = b.enemies.map((e, k) => ({ ...e, i: k })).filter(e => e.hp > 0), pair = g.party.length > 1, st = b.st[i];
    const left = id => (g.items[id] ?? 0) - picked.filter(c => c?.type === 'item' && c.id === id).length; // 先に選んだ人の分を引く
    const foe = async () => { if (alive.length === 1) return alive[0].i; ui.note('どの敵に？'); const t = await choose([...alive.map(e => ({ id: e.i, label: e.name, wide: true })), { ...back, id: -1 }]); return t < 0 ? null : t; };
    const ally = async e => { if (!pair) return 0; ui.note('だれに？'); const t = await choose([...g.party.map((x, k) => { const s = heroStats(x); return { id: k, label: x.name, sub: x.hp ? `HP ${x.hp}/${s.maxHp} MP ${x.mp}/${s.maxMp}` : '倒れている', wide: true, off: e.revive ? x.hp > 0 : x.hp <= 0 }; }), { ...back, id: -1 }]); return t < 0 ? null : t; };
    const aim = async (cmd, e) => { if (forAlly(e)) { const t = await ally(e); return t === null ? null : { ...cmd, ally: t }; } if (e.damage || e.strike) { const t = await foe(); return t === null ? null : { ...cmd, target: t }; } return cmd; };
    for (;;) {
      const next = bossNext(b), ail = [st.poison && '毒', st.blind && '目つぶし'].filter(Boolean).join('・');
      ui.note(`${ail ? `【${ail}】` : ''}${pair ? `${m.name}は` : ''}どうする？${BLASTS.has(next) ? '\n大わざが来る！' : ''}`);
      const spells = spellsOf(m), items = Object.keys(ITEMS).filter(id => left(id) > 0 && !ITEMS[id].field), first = !picked.some(Boolean);
      const c = await choose([{ id: 'attack', label: 'たたかう', main: true }, { id: 'spell', label: 'じゅもん', off: !spells.length }, { id: 'item', label: 'どうぐ', off: !items.length }, { id: 'guard', label: 'まもる' }, first ? { id: 'run', label: 'にげる', off: b.boss, careful: true } : { id: 'back', label: 'もどる', back: true }, { id: 'auto', label: 'オート', careful: true }]);
      if (c === 'run' || c === 'guard' || c === 'auto' || c === 'back') return c === 'auto' || c === 'back' ? c : { type: c };
      if (c === 'attack') { const t = await foe(); if (t !== null) return { type: 'attack', target: t }; }
      if (c === 'spell') { ui.note('どの呪文？'); const id = await choose([...spells.map(x => ({ id: x, label: SPELLS[x].name, sub: `MP${costOf(m, x)} ${SPELLS[x].note}`, wide: true, off: costOf(m, x) > m.mp })), back]), cmd = id && await aim({ type: 'spell', id }, SPELLS[id].effect); if (cmd) return cmd; }
      if (c === 'item') { ui.note('どの道具？'); const id = await choose([...items.map(x => ({ id: x, label: `${ITEMS[x].name} ×${left(x)}`, sub: ITEMS[x].note, wide: true })), back]), cmd = id && await aim({ type: 'item', id }, ITEMS[id].effect); if (cmd) return cmd; }
    }
  }
  async function commands() {
    const g = app.g, turn = g.party.map((_, i) => i).filter(i => canAct(g, i)), out = g.party.map(() => null);
    if (auto) return autoCommands(g);
    for (let k = 0; k < turn.length; k++) {
      app.turnOf = g.party.length > 1 ? turn[k] : null; const c = await ask(turn[k], out);
      if (c === 'auto') { auto = true; app.turnOf = null; return autoCommands(g); }
      if (c === 'back') { out[turn[k - 1]] = null; k -= 2; continue; }
      if (c.type === 'run') { app.turnOf = null; return [c]; }
      out[turn[k]] = c;
    }
    app.turnOf = null; return out;
  }

  let over = null;
  while (!over) {
    const cmds = await commands(); rounds++; ui.hold();
    if (auto) { ui.close(); app.stopAuto = false; app.hint('オート中\n触れると止まる'); }
    const r = battleTurn(app.g, cmds); over = r.over;
    scene = r.game; app.set(over ? endBattle(r.game, over) : r.game); // 先にセーブしてから見せる
    let log = [];
    for (const e of r.events) {
      app.show = { party: e.party, who: e.hurt || e.fell !== undefined || e.ail ? e.who ?? e.fell : null }; foes = e.foes; fx = { ...e, at: performance.now() }; if (e.dead || e.win || e.swing !== undefined || e.act !== undefined || e.cast) log = [];
      log.push(e.text); while (log.join('\n').split('\n').length > 3 && log.length > 1) log.shift(); ui.note(log.join('\n'), { tail: true });
      const s = e.hit !== undefined ? 'hit' : e.hurt ? 'hurt' : e.heal ? 'heal' : e.cast ? 'cast' : e.up ? 'up' : e.guard !== undefined ? 'guard' : e.win ? 'win' : e.dead ? 'lost' : null; if (e.win || e.dead) audio.music(null); if (s) audio.sfx(s);
      if (e.up || e.dead) { log = []; await ui.say(e.text); } else await ui.wait((e.win || e.warn ? 1100 : e.act !== undefined || e.swing !== undefined || e.cast ? 400 : e.guard !== undefined ? 300 : e.quick ? 250 : 600) * fast());
      if (e.rare) { log = []; await showRare(app, e.rare, app.draw); }
    }
    if (over === 'fled') { ui.note('うまくにげきれた！'); await ui.wait(700 * fast()); }
    if (auto && app.stopAuto) { auto = false; app.hint(''); }
  }
  app.hint(''); ui.close(); app.show = {}; app.draw = null; app.hold(false);
  return over;
}
