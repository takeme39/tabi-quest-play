import * as G from './core/game.js';
import { heroStats } from './core/hero.js';
import { COUNTRIES } from './data/countries.js';
import { VERSION } from './data/version.js';
import { PadTracker, bindPad } from './input/pad.js';
import { createStore, localPlace, remotePlace } from './save/store.js';
import { createAudio } from './audio/synth.js';
import { createView } from './render/view.js';
import { createWindows } from './ui/windows.js';
import { runBattle } from './ui/battle.js';
import { visit } from './ui/town.js';
import { showRare } from './ui/rare.js';
import { openMenu, passport, backup, el } from './ui/menu.js';

const $ = id => document.getElementById(id);
const STEP_MS = 160; let stepMs = STEP_MS;
const audio = createAudio(), view = createView($('view'), $('screen')), pad = new PadTracker();
const ui = createWindows({ talk: $('talk'), panel: $('panel'), pad: $('pad'), sfx: audio.sfx });

// claude.ai の中で動いているときだけ、クラウドのセーブを使う
const db = window.claude?.use ? window.claude.use('db').catch(() => null) : null;
const storage = { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) };
const store = createStore({ local: localPlace(storage), remote: db && remotePlace(db) });

let held = 0, playing = false, moving = false, walkStart = -1e9, foesFrom = null, mateFrom = null, bumped = false;
// 場面どうしで分け合う入れ物。g が遊びの状態で、書き換えずに set で差し替える
const app = {
  g: null, settings: { sound: 'all', fast: false }, ui, audio, view, store, sheet: $('sheet'), show: {}, draw: null, stopAuto: false, turnOf: null,
  // 文章の窓の上端を、ゲーム画面のドット数で返す
  talkTop() { const c = $('view'), t = $('talk'); return t.hidden ? 1e9 : t.offsetTop * c.height / c.clientHeight; },
  set(g) { app.g = g; store.save({ game: g, settings: app.settings }); },
  setSettings(x) { app.settings = { ...app.settings, ...x }; audio.mode(app.settings.sound); store.save({ game: app.g, settings: app.settings }); },
  hold(on) { held += on ? 1 : -1; if (on) pad.cancel(); $('menuBtn').style.visibility = held ? 'hidden' : ''; },
  hint(t) { $('pad').querySelector('.hint').innerText = t || 'なぞって歩く\nタップで話す'; $('pad').classList.toggle('used', !t); },
  music() { audio.music(app.g.place.kind === 'town' ? 'field' : COUNTRIES[app.g.place.country].song); },
  // その階へ初めて来たときだけ、相棒のひとことや出来事がある
  async chat() { const { game, chat } = G.hear(app.g); if (game !== app.g) app.set(game); if (chat) await ui.say(Array.isArray(chat) ? chat : `${app.g.party[1].name}\n${chat}`); },
  floorName: (id, f) => `${COUNTRIES[id].place}\n${app.depth(id, f)}`,
  depth: (id, f) => `${COUNTRIES[id].outdoor ? '第' : '地下'}${f + 1}${COUNTRIES[id].outdoor ? '区' : '階'}`,
  // 暗転してから場面を変える
  async fade(change, text = '') { $('banner').textContent = text; $('banner').hidden = false; audio.sfx('stairs'); await ui.wait(260, false); await change(); await ui.wait(text ? 800 : 350); $('banner').hidden = true; },
  restore(data) { store.save(data); store.flush().finally(() => location.reload()); },
};

// ---- 操作 ----
function act() {
  if (!playing) return;
  if (ui.busy()) { app.stopAuto = true; return ui.tap(); }
  if (held || moving) return;
  if (onStairs()) return SCENE.stairs(); // 「まだ探す」のあとでも、その場で選び直せる
  const t = G.inspect(app.g); if (!t) return;
  audio.sfx(t.sprite === 'cat' ? 'meow' : 'ok'); script(() => ui.say(t.lines));
}
const onStairs = () => app.g.place.kind === 'dungeon' && app.g.place.rows[app.g.place.y][app.g.place.x] === '>';
async function script(run) { app.hold(true); try { await run(); } finally { app.hold(false); } }
pad.onTap = act;
bindPad($('pad'), pad, { onTouch: () => { audio.unlock(); $('pad').classList.add('used'); } });
$('screen').addEventListener('click', e => { if (!e.target.closest('#cover')) act(); });
$('panel').addEventListener('pointerdown', () => { if ($('panel').classList.contains('wait')) ui.tap(); else if ($('panel').classList.contains('careful')) ui.still(); });
$('menuBtn').onclick = () => { if (playing && !held && !moving) openMenu(app); };
for (const ev of ['pointerdown', 'pointerup', 'click', 'keydown']) window.addEventListener(ev, () => audio.unlock(), { capture: true });
// iPhoneで画面ごと動く・拡大されるのを止める
document.addEventListener('touchmove', e => { if (!e.target.closest?.('#sheet, #panel')) e.preventDefault(); }, { passive: false });
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, e => { if (!e.target.closest?.('textarea, input')) e.preventDefault(); });
const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
let keyDir = null, keyFlick = null;
window.addEventListener('keydown', e => {
  if (e.target.matches?.('textarea, input')) return; const d = KEYS[e.key];
  if (d) { e.preventDefault(); if (ui.choosing()) return ui.focusMove(d === 'up' || d === 'left' ? -1 : 1); keyDir = d; if (!e.repeat) keyFlick = d; }
  else if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !e.target.matches?.('button')) { act(); e.preventDefault(); }
  else if (e.key === 'Escape') ui.choosing() ? ui.back() : $('menuBtn').click();
});
window.addEventListener('keyup', e => { if (KEYS[e.key] === keyDir) keyDir = null; });
const readDir = () => { const k = keyDir ?? keyFlick; keyFlick = null; return pad.readDir() ?? k; };

// ---- 歩いた結果 ----
const SCENE = {
  door: ev => visit(app, ev.to),
  chest: ev => { if (ev.rare) return script(() => showRare(app, ev.rare, time => view.field(app.g, { time, color: app.g.cleared.includes(app.g.place.country) }))); audio.sfx('chest'); return script(() => ui.say(ev.text)); },
  dark: () => script(() => ui.say('たいまつが消えた……')),
  stairs: () => script(async () => {
    ui.note(COUNTRIES[app.g.place.country].outdoor ? '奥へ続く道がある。' : '下へ続く階段がある。'); const last = app.g.place.floor === COUNTRIES[app.g.place.country].floors.length - 1;
    const go = await ui.choose([{ id: 1, label: 'すすむ', main: true, sub: last ? '奥に何かいる……' : '' }, { id: '', label: 'まだ探す', back: true }]); ui.close();
    if (go) await app.fade(async () => app.set(G.descend(app.g)), app.floorName(app.g.place.country, app.g.place.floor + 1)); if (go) await app.chat();
  }),
  spring: ev => { if (ev.used) audio.sfx('heal'); return script(() => ui.say(ev.used ? 'つめたい泉の水を飲んだ。\nみんなのHPとMPが全部回復した！' : ev.dry ? '泉はもう枯れている。' : 'きれいな水がわいている。\nつかれたときに飲もう。')); },
  gate: () => script(() => ui.say('太い木の根が、道をふさいでいる。\nどこかに、しかけがあるはずだ。')),
  switch: ev => { audio.sfx('push'); return script(() => ui.say(ev.more ? 'ゴゴゴ……。\nどこかで、木の根がひとつほどけた！' : 'ゴゴゴ……。\n道をふさぐ木の根がほどけた！')); },
  ghost: async ev => { audio.sfx('meow'); await script(() => ui.say([`${ev.kind === 'chest' ? '宝箱' : '道'}が、ゆらりと消えた。\nまぼろしだ！`, ...(app.g.heard.ghost ? [] : ['本物なら、足もとの水面に\n影が映っているはずだ。'])])); app.set(G.fightGhost({ ...app.g, heard: { ...app.g.heard, ghost: 1 } })); await fight(); },
  battle: () => fight(),
  boss: () => script(async () => { const b = COUNTRIES[app.g.place.country].boss; await ui.say(app.g.cleared.includes(app.g.place.country) ? b.again : b.before); app.set(G.fightBoss(app.g)); await fight(); }),
};
async function fight() {
  const over = await runBattle(app);
  if (over === 'lost') await script(() => app.fade(async () => app.music(), '気がつくと、町のベッドの上だった。\n持ち金が半分になった……'));
  else if (app.g.place.won) await script(victory);
  else { app.music(); if (onStairs() && !held) await SCENE.stairs(); } // 階段の上で戦いになったとき、続きを聞く
}
const animate = (ms, f) => new Promise(done => { const t0 = performance.now(); app.draw = time => { const k = Math.min(1, (performance.now() - t0) / ms); f(k, time); if (k === 1) done(); }; });
const ease = k => k * k * (3 - 2 * k);

// 色が戻る場面。このゲームでいちばんの見せ場
const WARM = { egypt: 'warm', namibia: 'red', peru: 'green', cambodia: 'violet', alaska: 'aurora', bolivia: 'sky' };
// 操作盤の色。ぜんぶの色が戻ったら、ずっと色つきになる
const shellColor = (c = app.g?.cleared.length >= G.PART1 ? 'warm' : '') => { $('game').className = c; };
const show = (kind, on = true) => { app.draw = t => view.vista(kind, t, on); };
async function victory() {
  const id = app.g.place.country, c = COUNTRIES[id], first = !app.g.cleared.includes(id), g = app.g; $('hud').hidden = true;
  audio.music(null); await ui.say(first ? c.boss.after : c.boss.afterAgain ?? c.boss.after.slice(0, 1));
  if (first) {
    audio.sfx('color'); await animate(2400, (k, t) => view.spread(ease(k), on => view.field(g, { time: t, color: on })));
    await ui.wait(500, false); $('banner').textContent = ''; $('banner').hidden = false; await ui.wait(400, false); $('banner').hidden = true;
    await animate(1500, (k, t) => view.vista(c.vista, t, false)); audio.sfx('color');
    shellColor(WARM[id]); await animate(4200, (k, t) => view.spread(ease(k), on => view.vista(c.vista, t, on)));
    show(c.vista); await ui.wait(900, false); await ui.say([`${c.name}に、色がもどった！`, ...c.wow]);
  }
  const d = new Date(); app.set(G.clearCountry(app.g, `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`));
  if (first) await passport(app, id);
  shellColor(); app.draw = null; await app.fade(async () => app.music(), '町へ帰ろう。');
  if (first) {
    const n = app.g.cleared.length; audio.sfx('color'); await animate(2200, (k, t) => view.spread(ease(k), on => view.field(app.g, { time: t, color: on ? n : n - 1 }))); app.draw = null;
    await ui.say(['', '町にも、少しだけ色がもどった。', '町の屋根が、赤くなった！', '木も、草も、池の水も。\n町に、ぜんぶの色がもどった！', '花だんに、紫の花が咲いた。\n町の朝が、むらさきにそまる！', '夜の町に、光のカーテンがゆれた。\nみんなが、わあ、と声をあげた！', '池の水が、空をまるごと映している。\n世界に、ほんとうにぜんぶの色がもどった！'][n]);
  }
  await afterTown();
}
// 町に着いたときに起きること。途中で閉じても、開き直せばここから続く
async function afterTown() {
  if (app.g.place.kind !== 'town') return;
  if (G.mateWaiting(app.g)) await meetMate();
  if (app.g.cleared.length >= G.PART1 && !app.g.ended) await ending();
  if (app.g.ended && !app.g.news) await postcard();
  if (app.g.cleared.length === Object.keys(COUNTRIES).length && !app.g.ended2) await ending2();
}
async function meetMate() {
  await ui.say(['「あの、すみません！」', '「あなたが、色を取り戻した人ですよね？」', '「わたしも旅をしているんです。\n呪文なら、少し使えます。」', '「いっしょに行っても、いいですか？」']);
  const name = app.g.mateName ?? await askName(); audio.sfx('up'); app.set(G.joinMate(app.g, name)); await ui.say([`${name}が仲間になった！`, '戦うときは、2人ぶんの命令を選ぼう。\n相棒は、回復と呪文が得意だ。', '装備は町でそろえて、\nメニューの「そうび」で着けられる。']);
}
function askName() {
  return new Promise(done => { const s = $('sheet'), input = nameInput('ハル', '相棒の名前'), b = el('button', '決める'); b.onclick = () => { input.blur(); s.hidden = true; done(input.value.trim() || 'ハル'); }; s.replaceChildren(el('h2', '相棒の名前は？'), input, el('p', '6文字まで'), b); s.hidden = false; });
}
async function ending() {
  await ui.say('そのとき、空から声がした。'); audio.music('ending'); show('night');
  await ui.wait(3500, false); await ui.say(['「ちぇっ。ぜんぶ返しちゃったのか。」', '「せっかく、ひとりじめできると思ったのに。」', '「……でも、色つきの世界も、\nわるくないな。」', '「まあいい。世界には、\nまだまだ見たことのない色がある。」', '「つかまえられるものなら、来てごらん！」']);
  const [h, m] = app.g.party;
  for (const [id, text] of [['egypt', '夕日の黄色。'], ['namibia', '砂丘の赤。'], ['peru', '山の緑と、空の青。']]) { show(COUNTRIES[id].vista); shellColor(WARM[id]); await ui.wait(700, false); await ui.say(text); }
  show('pyramids'); shellColor('warm'); await ui.say([`${h.name}と${m.name}の旅は、\nひとまず、ここでおしまい。`]);
  await credits('遊んでくれて、ありがとう。', '色どろぼうは、まだ逃げている。\n……つづく？');
  shellColor(); app.set({ ...app.g, ended: true }); app.draw = null; app.music();
  await ui.say('クリアした国には、いつでも行ける。\n色のもどった景色を、見に行こう。');
}
async function credits(thanks, last) {
  const [h, m] = app.g.party;
  await new Promise(done => {
    const s = $('sheet'), g = app.g, l = el('dl'), row = (a, b) => l.append(el('dt', a), el('dd', String(b))), b = el('button', '町へもどる');
    row(h.name, `レベル${h.level}`); row(m.name, `レベル${m.level}`); row('歩いた数', `${g.count.steps}歩`); row('戦った数', `${g.count.battles}回`); row('旅に出た数', `${Object.values(g.count.trips).reduce((x, y) => x + y, 0)}回`); row('力つきた数', `${g.count.lost}回`);
    b.onclick = () => { s.hidden = true; done(); }; s.replaceChildren(el('h1', '旅クエスト'), el('p', thanks), l, el('p', last), b); s.classList.add('end'); s.hidden = false;
  });
  $('sheet').classList.remove('end');
}
// 第2部のはじまり
async function postcard() {
  const m = app.g.party[1].name; await app.fade(async () => {}, '……三日後。');
  await ui.say(['長老のところに、\n絵はがきが1枚とどいた。', '『町のみなさんへ。\nぼくはいま、密林の遺跡にいます。』', '『ここの夜明けは、むらさき色だと聞きました。\nだから、もらっていきます。』', '『オーロラと、空をうつす湖の色も。\n　　　　　　　　　色どろぼう』', `${m}\n「……なんだか、ていねいな人だね。」`, `${m}\n「行こう。こんどこそ、\n会って話を聞かなくちゃ。」`]);
  audio.sfx('up'); app.set({ ...app.g, news: true }); await ui.say('空港から、新しい国へ行けるようになった！');
}
async function ending2() {
  const [h, m] = app.g.party; await ui.say(['町の入口に、色どろぼうが立っている。', '「ぼく……\nこの町にいても、いいかな。」', `${m.name}\n「もちろん！」`, '「見たい景色が、まだたくさんあるんだ。」', '「でも、ひとりじゃなくて……\nいっしょに、見に行ってくれる？」']);
  audio.music('ending');
  for (const [id, text] of [['cambodia', '夜明けの紫。\n早起きをして、3人で見た。'], ['alaska', 'オーロラの緑。\n3人いっしょに、わあ、と言った。']]) { show(COUNTRIES[id].vista); shellColor(WARM[id]); await ui.wait(1200, false); await ui.say(text); }
  show('together'); shellColor('warm'); await ui.wait(1600, false); await ui.say(['そして、空をうつす湖の夕焼け。', '「きれいだね。」', '「うん。……きれいだ。」', '色は、だれかと見ると、\nもっときれいに見える。', `${h.name}と${m.name}と、色どろぼうの旅は、\nこれからも、つづいていく。`]);
  await credits('さいごまで遊んでくれて、\nほんとうに、ありがとう。', 'おしまい'); shellColor(); app.set({ ...app.g, ended2: true }); app.draw = null; app.music();
  await ui.say('町に、絵かきがひとり増えた。\n池のそばで、青い絵をかいている。');
}

// ---- 毎コマ ----
function hud() {
  const h = $('hud'), on = playing && $('cover').hidden && $('banner').hidden && !(app.draw && !app.show.party && !app.g.battle); h.hidden = !on; if (!on) return;
  const p = app.g.place, where = p.kind === 'town' ? `${app.g.gold}G` : app.depth(p.country, p.floor) + (p.light ? ` 灯${p.light}` : ''), now = app.show.party ?? app.g.party, two = app.g.party.length > 1;
  const key = JSON.stringify([now.map(m => [m.hp, m.mp]), app.g.party.map(m => m.level), where, app.turnOf, app.show.who]); if (h.dataset.key === key) return; h.dataset.key = key;
  h.style.setProperty('--n', Math.max(2, ...app.g.party.map(m => [...m.name].length)));
  h.replaceChildren(...app.g.party.map((m, i) => {
    const s = heroStats(m), { hp, mp } = now[i], r = el('div', '', `row${hp < s.maxHp * .3 ? ' low' : ''}${app.turnOf === i ? ' turn' : ''}${app.show.who === i ? ' hit' : ''}`), bar = el('i'), fill = el('u'); fill.style.width = hp / s.maxHp * 100 + '%'; bar.append(fill);
    r.append(el('span', two ? m.name : `Lv${m.level}`, 'name'), el('b', `HP${hp}`), bar, el('span', s.maxMp ? `MP${mp}` : '', 'mp'), el('span', i ? `Lv${m.level}` : where, 'where')); return r;
  }));
}
function frame(time) {
  requestAnimationFrame(frame); if (!app.g) return; hud();
  let walk = moving ? Math.min(1, (time - walkStart) / stepMs) : 1;
  if (walk === 1) {
    const chained = moving; moving = false; const events = app.after; app.after = null;
    if (events) (async () => { for (const ev of events) if (SCENE[ev.k]) await SCENE[ev.k](ev); })(); // 同じ1歩で2つ起きても、順に全部見せる
    if (playing && !held) {
      const flow = G.flowDir(app.g), d = flow ?? readDir(); stepMs = flow ? 95 : STEP_MS; if (!d) bumped = false; // 流砂の上では、流れる向きが優先
      if (d) {
        const before = app.g.place, r = G.stepField(app.g, d), turned = d !== before.dir, k = r.events[0].k;
        if (k === 'bump') { if (turned) app.set(r.game); if (turned || !bumped) audio.sfx('bump'); bumped = true; }
        else if (k === 'moved') {
          foesFrom = before.foes?.length === r.game.place.foes?.length ? before.foes : null; mateFrom = before.back; if (r.events[0].push) audio.sfx('push'); app.set(r.game); app.after = r.events.slice(1); bumped = false;
          // 歩き続けるときは前の1歩の終わりから数え、歩みを一定にする
          walkStart = chained && time - walkStart < stepMs * 2 ? walkStart + stepMs : time; moving = true; walk = Math.min(1, (time - walkStart) / stepMs);
        } else if (k === 'gate') { app.set(r.game); if (!bumped) SCENE.gate(); bumped = true; } // 押し続けても、何度も言わない
        else { app.set(r.game); SCENE[k](r.events[0]); }
      }
    }
  }
  if (app.draw) app.draw(time);
  else view.field(app.g, { walk, time, foesFrom: walk < 1 ? foesFrom : null, mateFrom: walk < 1 ? mateFrom : null, color: app.g.place.kind === 'town' ? app.g.cleared.length : app.g.cleared.includes(app.g.place.country) });
}
setInterval(() => {
  if (!playing) return; const s = store.status();
  $('saved').textContent = s.cloud === 'conflict' ? '別の続きがあります。開き直してください' : s.local === 'ng' && s.cloud !== 'ok' ? 'セーブできていません' : s.cloud === 'ng' ? 'セーブ: この端末だけ' : '自動セーブ中';
}, 500);

// ---- 裏に回る・戻る・大きさ ----
document.addEventListener('visibilitychange', () => { if (document.hidden) { pad.cancel(); keyDir = null; audio.pause(); store.flush(); } else audio.resume(); });
window.addEventListener('pagehide', () => { store.flush(); });
function fit() {
  view.resize(); const dpr = devicePixelRatio || 1, w = $('screen').clientWidth, r = document.documentElement.style;
  // 16ドットの字を、画素の整数倍で出す。小さい字は1段下げる
  const big = Math.max(1, Math.round(w / 17.5 * dpr / 16)); r.setProperty('--fs', big * 16 / dpr + 'px'); r.setProperty('--fs-s', Math.max(1, big - 1, Math.ceil(13 * dpr / 16)) * 16 / dpr + 'px');
}
new ResizeObserver(fit).observe($('screen')); fit();

// ---- 起動 ----
$('ver').textContent = VERSION;
const make = (tag, text, cls, click) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; if (click) e.onclick = () => { audio.unlock(); click(e); }; return e; };
function cover(text, ...body) { $('coverText').textContent = text; $('coverBody').replaceChildren(...body); }
const SOUND = { all: '音: あり', sfx: '音: 効果音だけ', off: '音: なし' };
const soundButton = () => make('button', SOUND[app.settings.sound], 'sub', b => { app.settings = { ...app.settings, sound: { all: 'sfx', sfx: 'off', off: 'all' }[app.settings.sound] }; b.textContent = SOUND[app.settings.sound]; });
async function play(from, isNew) {
  audio.mode(app.settings.sound); app.music(); audio.sfx('wake'); $('cover').hidden = true; pad.cancel(); playing = true; shellColor(); app.set(app.g); logBoot(from);
  if (isNew) await script(() => ui.say(['ある朝、世界の絶景から色が消えた。', '空も、海も、夕焼けも、\nぜんぶ白と黒になってしまった。', '旅の好きなあなたは、\n色を取り戻す旅に出ることにした。', 'まずは町の人に話を聞いてみよう。\n下の面をなぞると歩ける。']));
  else if (app.g.battle) await fight(); else if (app.g.place.won) await script(victory); else { await script(afterTown); if (onStairs()) await SCENE.stairs(); }
}
const pair = (...b) => { const d = make('div', '', 'pair'); d.append(...b); return d; };
function nameInput(value, label) { const i = make('input'); i.maxLength = 6; i.value = value; i.setAttribute('aria-label', label); i.enterKeyHint = 'done'; return i; }
function nameEntry(from) {
  const me = nameInput('たびびと', 'あなたの名前'), mate = nameInput('ハル', '相棒の名前'), field = (t, i) => { const l = make('label', t); l.append(i); return l; };
  cover('世界から色が消えた。', field('あなたの名前（6文字まで）', me), field('旅の途中で出会う相棒の名前', mate), make('button', 'はじめる', '', () => { const n = me.value.trim() || 'たびびと', m = mate.value.trim() || 'ハル'; me.blur(); mate.blur(); app.g = G.newGame(n, crypto.getRandomValues(new Uint32Array(1))[0], m); play(from, true); }), pair(make('button', '控えから続ける', 'sub', () => backup(app, true)), soundButton()));
}
async function boot() {
  cover('読みこみ中…'); const r = await store.load(); await document.fonts?.ready;
  if (r.data?.settings) app.settings = { ...app.settings, ...r.data.settings };
  if (r.kind === 'ok' && r.data?.game?.party) {
    app.g = r.data.game; const p = app.g.place;
    cover(`${app.g.party.map(m => `${m.name} レベル${m.level}`).join('\n')}\n${p.kind === 'town' ? '町' : app.floorName(p.country, p.floor)}`, make('button', 'つづきから', '', () => play(r.from)), soundButton());
  } else if (r.kind === 'ok' || r.kind === 'empty') nameEntry('new');
  else if (r.kind === 'unknown') cover('クラウドのセーブを\n確かめられません。', make('button', 'もういちど', '', boot), make('button', 'この端末だけではじめる', 'sub', () => nameEntry('new-offline')));
  else cover('新しい版のセーブがあります。\n開き直してください。', make('button', 'もういちど', '', () => location.reload()));
}
// どこから復帰できたかの記録。セーブの不具合を後から調べるため
async function logBoot(from) {
  const entry = { at: new Date().toISOString(), from, w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent };
  const write = async () => { const d = await db; if (!d) return; const doc = d.doc('diag/boots'), snap = await doc.get(); await doc.set({ list: [...(snap.exists ? snap.data().list : []).filter(e => e.at !== entry.at), entry].slice(-20) }); };
  try { await write(); setTimeout(() => { Object.assign(entry, { audio: audio.state(), sound: app.settings.sound, local: store.status().local }); write().catch(() => {}); }, 15000); } catch { /* 記録に失敗しても遊べる */ }
}
requestAnimationFrame(frame);
boot();
