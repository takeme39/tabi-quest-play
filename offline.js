const CACHE = "tabi-quest-cd5825de6efc", FILES = ["./","fonts/OFL.txt","fonts/fonts.css","icons/180.png","icons/192.png","icons/512.png","js/audio/notes.js","js/audio/sfx.js","js/audio/synth.js","js/core/battle.js","js/core/dungeon.js","js/core/game.js","js/core/heal.js","js/core/hero.js","js/core/rng.js","js/data/countries.js","js/data/items.js","js/data/sprites.js","js/data/town.js","js/data/version.js","js/input/pad.js","js/main.js","js/render/view.js","js/render/vista.js","js/save/codec.js","js/save/store.js","js/ui/battle.js","js/ui/menu.js","js/ui/rare.js","js/ui/town.js","js/ui/windows.js","js/ui/wrap.js","manifest.webmanifest","offline.css","offline.js","style.css"];
// 機内用の入れ物だけで動く部品。端末に全部入ったかを確かめて、最初の画面に出す。
// CACHE と FILES は tools/offline.mjs が先頭に書き足す
const note = document.createElement('p'); note.id = 'offline'; note.setAttribute('role', 'status');
const say = t => { note.textContent = t; };
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

// ホーム画面から開いたときと、Safariで開いたときは、セーブの置き場が別になる。Safariでは遊ばせず、追加の仕方だけを出す
// 準備の様子は、始める前だけ操作盤の上に出す（題名の画面は狭いので）
document.getElementById(installed ? 'deck' : 'cover').append(note);
if (!installed) { document.getElementById('cover').classList.add('setup'); say('Safariの「共有」から\n「ホーム画面に追加」を選び、\nできたアイコンから\n開いてください。'); }
else prepare();

async function prepare() {
  say('端末に入れています…');
  try {
    navigator.storage?.persist?.().catch(() => {});
    const reg = await limit(navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }), 60000); // まれに、返事が来ないまま止まる
    const waiting = () => say('新しい版が入りました。\n一度閉じて開き直すと切り替わります。');
    reg.addEventListener('updatefound', () => { const w = reg.installing, old = !!reg.active; w.addEventListener('statechange', () => { if (w.state === 'installed' && old) waiting(); }); });
    const first = reg.active ? null : reg.installing, failed = new Promise((_, no) => first?.addEventListener('statechange', () => { if (first.state === 'redundant') no(new Error('install')); }));
    if (!reg.active && !reg.waiting && (!first || first.state === 'redundant')) throw new Error('install'); // 見張る前に、もう失敗していた
    await limit(Promise.race([navigator.serviceWorker.ready, failed]), 60000);
    // 「入ったはず」で終わらせず、1つずつ有るかを見る。欠けていれば入れ直す
    const c = await caches.open(CACHE), has = async () => (await Promise.all(FILES.map(f => c.match(f, { ignoreVary: true })))).every(Boolean);
    if (!await has()) { await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))); if (!await has()) throw new Error('missing'); }
    if (reg.waiting) waiting(); else say('準備できました。\n通信なしでも遊べます。');
  // 準備の途中で閉じると、開き直すだけでは止まったままのことがある（WebKit）。アプリごと終了すれば最初からやり直せる
  } catch { say('まだ通信なしでは遊べません。\nつながる所でアプリを終了し、\nもう一度開いてください。'); }
}
function limit(p, ms) { return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]); }
