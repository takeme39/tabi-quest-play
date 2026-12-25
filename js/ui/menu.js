// メニュー。
import * as G from '../core/game.js';
import { ITEMS, GEAR, SPELLS, SLOTS } from '../data/items.js';
import { COUNTRIES } from '../data/countries.js';
import { heroStats, spellsOf, costOf, xpFor, MAX_LEVEL } from '../core/hero.js';
import { VERSION } from '../data/version.js';
import { importText } from '../save/codec.js';
import { gearDiff } from './town.js';
import { fillUp } from '../core/heal.js';
import { collection, rareCount } from './rare.js';

const back = { id: '', label: 'もどる', back: true, wide: true };
export async function openMenu(a) {
  const { ui } = a; a.hold(true); a.audio.sfx('ok');
  for (let go = true, said = ''; go;) {
    ui.note(said || status(a.g)); said = '';
    const c = await ui.choose([{ id: 'fill', label: 'まんたん', sub: '全員のHPを、少ないMPで回復', wide: true, off: !fillUp(a.g, true) }, { id: 'item', label: '持ち物' }, { id: 'spell', label: 'じゅもん', off: !a.g.party.some(m => spellsOf(m).length) }, { id: 'gear', label: 'そうび' }, { id: 'pass', label: 'パスポート' }, { id: 'set', label: '設定' }, { id: '', label: 'とじる', back: true }]);
    if (c === 'fill') { said = await fill(a); continue; }
    go = c ? await { item: () => use(a, 'item'), spell: () => use(a, 'spell'), gear: () => gear(a), pass: () => passport(a), set: () => settings(a) }[c]() : false;
  }
  ui.close(); a.hold(false);
}
// 全員のHPをまとめて回復する。MPで足りないときだけ、食べ物を使うか聞く
async function fill(a) {
  const mp = fillUp(a.g), all = mp?.full ? mp : fillUp(a.g, true), eats = Object.entries(all.foods), names = eats.map(([id, n]) => `${ITEMS[id].name}×${n}`).join(' '); let r = all;
  if (eats.length) { a.ui.note(`${mp ? 'MPだけでは足りない。' : '呪文では回復できない。'}\n食べ物も使う？\n${names}`); const c = await a.ui.choose([{ id: 'eat', label: '使う', main: true }, { id: 'mp', label: 'MPの分だけ', off: !mp }, back]); if (!c) return ''; if (c === 'mp') r = mp; }
  a.set(r.game); a.audio.sfx('heal'); const ate = r === all && names;
  return `${r.full ? 'みんなのHPが満タンになった！' : 'できるだけ回復した。'}\n${[r.mp && `MPを${r.mp}使った。`, ate].filter(Boolean).join('\n')}`;
}
export const sheetOf = m => { const s = heroStats(m); return `攻撃${s.atk} 守り${s.def} 早さ${s.spd}`; }, toNext = m => m.level >= MAX_LEVEL ? '最高' : `次まで${xpFor(m.level + 1) - m.xp}`;
export function status(g) {
  const [h, m] = g.party; if (!m) return `${h.name} レベル${h.level} ${g.gold}G\n${sheetOf(h)}\n${h.level >= MAX_LEVEL ? '最高レベル' : `次のレベルまで ${xpFor(h.level + 1) - h.xp}`}`;
  return `所持金 ${g.gold}G\n${g.party.map(x => `${x.name} Lv${x.level} ${toNext(x)}`).join('\n')}`; // 攻撃や守りは「そうび」で見える
}
const who = async (a, text, off = () => false, sub = m => { const s = heroStats(m); return `HP ${m.hp}/${s.maxHp} MP ${m.mp}/${s.maxMp}`; }) => {
  if (a.g.party.length === 1) return 0; a.ui.note(text); return a.ui.choose([...a.g.party.map((m, i) => ({ id: i, wide: true, label: m.name, sub: sub(m), off: off(m, i) })), { ...back, id: -1 }]);
};
async function use(a, kind) {
  const { ui } = a, T = kind === 'item' ? ITEMS : SPELLS; let text = kind === 'item' ? 'どれを使う？' : 'どの呪文？', by = 0;
  if (kind === 'spell') { by = await who(a, 'だれがとなえる？', m => !spellsOf(m).length); if (by < 0) return true; }
  for (;;) {
    const ids = kind === 'item' ? Object.keys(ITEMS).filter(i => a.g.items[i] > 0) : spellsOf(a.g.party[by]);
    ui.note(`${ids.length ? text : '何も持っていない。'}\n${a.g.party.map(m => { const s = heroStats(m), hp = `HP${m.hp}/${s.maxHp}`, mp = `MP${m.mp}/${s.maxMp}`; return a.g.party.length === 1 ? `${hp} ${mp}` : `${m.name} ${kind === 'item' ? hp : mp}`; }).join('\n')}`);
    const id = await ui.choose([...ids.map(i => ({ id: i, wide: true, label: kind === 'item' ? `${T[i].name} ×${a.g.items[i]}` : T[i].name, sub: (kind === 'spell' ? `MP${costOf(a.g.party[by], i)} ` : '') + T[i].note + (T[i].battle ? '（戦闘用）' : ''), off: !a.g.party.some((_, k) => G.useInField(a.g, kind, i, k, by)) })), back], { keep: true });
    if (!id) return true;
    const e = T[id].effect, ally = e.heal || e.mp ? await who(a, 'だれに？', (_, k) => !G.useInField(a.g, kind, id, k, by)) : 0; if (ally < 0) continue;
    const r = G.useInField(a.g, kind, id, ally, by); if (!r) continue;
    if (r.home) { ui.close(); await a.fade(async () => { a.set(r.game); a.music(); }, r.text); return false; }
    a.set(r.game); a.audio.sfx('heal'); text = r.text; if (e.light) { ui.close(); await ui.say(r.text); return false; }
  }
}
async function gear(a) {
  const i = await who(a, 'だれのそうび？', () => false, sheetOf); if (i < 0) return true;
  for (;;) {
    const w = a.g.party[i].gear; a.ui.note(Object.entries(SLOTS).map(([k, n]) => `${n}: ${GEAR[w[k]]?.name ?? 'なし'}`).join('\n'));
    const id = await a.ui.choose([...[...new Set(a.g.bag)].map(x => ({ id: x, wide: true, label: GEAR[x].name, sub: `${SLOTS[GEAR[x].slot]} ${gearDiff(a.g, x, i)}` })), back], { keep: true }); if (!id) return true; a.set(G.equip(a.g, id, i));
  }
}
export const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
export function passport(a, fresh) {
  return new Promise(done => {
    const s = a.sheet; s.replaceChildren(el('h2', 'パスポート')); const list = el('div', '', 'stamps');
    const known = G.knownCountries(a.g); if (known.length > 3) list.classList.add('many');
    for (const id of known) { const v = a.g.stamps[id], d = el('div', '', 'stamp' + (v ? ' got' : '') + (id === fresh ? ' new' : '')); d.append(el('strong', COUNTRIES[id].name), el('span', v ? `${COUNTRIES[id].stamp}\n` : 'まだスタンプがない'), ...(v ? [el('span', `${v.date} レベル${v.level} ${v.trips}回目の旅`)] : [])); list.append(d); }
    const b = el('button', 'とじる'); b.onclick = () => { s.hidden = true; a.audio.sfx('move'); done(true); }; if (!fresh) { const m = el('button', `めずらしい物 ${rareCount(a.g)}`, 'sub'); m.onclick = async () => { a.audio.sfx('ok'); await collection(a); await passport(a); done(true); }; s.append(list, m, b); } else s.append(list, b); s.hidden = false;
  });
}
async function settings(a) {
  const S = { all: 'あり', sfx: '効果音だけ', off: 'なし' }, next = { all: 'sfx', sfx: 'off', off: 'all' }, P = { ok: 'できている', ng: 'できない', wait: '確認中', off: 'なし', conflict: '別の続きがある' };
  for (;;) {
    const st = a.store.status(); a.ui.note(`セーブ 端末: ${P[st.local]}\nセーブ クラウド: ${P[st.cloud]}\n歩いた数 ${a.g.count.steps}歩\n${VERSION}`);
    const c = await a.ui.choose([{ id: 'sound', label: `音: ${S[a.settings.sound]}`, wide: true }, { id: 'fast', label: `戦闘の速さ: ${a.settings.fast ? '速い' : 'ふつう'}`, wide: true }, { id: 'backup', label: 'セーブの控え', wide: true }, back]);
    if (!c) return true;
    if (c === 'sound') a.setSettings({ sound: next[a.settings.sound] }); if (c === 'fast') a.setSettings({ fast: !a.settings.fast }); if (c === 'backup') await backup(a);
  }
}
// first: まだ遊び始めていない画面から、控えの文字を貼って続きを始める
export function backup(a, first = false) {
  return new Promise(done => {
    const s = a.sheet, t = el('textarea'), msg = el('p'), row = el('div', '', 'row'), btn = (n, f) => { const b = el('button', n); b.onclick = f; row.append(b); };
    t.value = first ? '' : a.store.exportText() ?? ''; t.spellcheck = false; t.setAttribute('autocapitalize', 'off'); t.setAttribute('aria-label', 'セーブの控え'); msg.setAttribute('role', 'status');
    if (!first) btn('コピー', async () => { try { await navigator.clipboard.writeText(t.value); msg.textContent = 'コピーしました。'; } catch { t.focus(); t.select(); msg.textContent = '文字を選びました。長押しでコピーしてください。'; } });
    btn(first ? 'この文字から続ける' : 'この文字から戻す', () => { const r = importText(t.value); if (!r.ok || !r.data?.game?.party) { msg.textContent = 'この文字からは戻せません。最初から最後まであるか確かめてください。'; return; } a.restore(r.data); });
    btn('とじる', () => { s.hidden = true; done(); });
    s.replaceChildren(el('h2', first ? '控えから続ける' : 'セーブの控え'), el('p', first ? 'もう一方の旅クエストで「メニュー → 設定 → セーブの控え → コピー」を押し、その文字を下に貼ってください。' : '下の文字をメモなどに残しておくと、いつでもここから戻せます。'), t, msg, row); s.hidden = false;
  });
}
