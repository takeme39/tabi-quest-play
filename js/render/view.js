import { SPRITES, BIG, GRAY, COLORS, TOWN_COLORS, THEMES } from '../data/sprites.js';
import { TOWN } from '../data/town.js';
import { ENEMIES, COUNTRIES } from '../data/countries.js';
import { DIRS, rowsOf, visible, peopleOf } from '../core/game.js';
import { drawVista } from './vista.js';

export const TILE = 16;

// ドットが端末の画素の整数倍になる大きさを選ぶ。端は少しはみ出させ、余白を作らない
export function computeLayout(w, h, dpr) {
  const scale = Math.max(1, Math.floor(w * dpr / 160));
  return { scale, lw: Math.ceil(w * dpr / scale), lh: Math.ceil(h * dpr / scale) };
}
const TOWN_TILE = { '#': 'tree', '~': 'water', '.': 'grass', ',': 'flower', ':': 'path', r: 'roof', w: 'wall', I: 'doorI', S: 'doorS', G: 'doorG', A: 'doorA', i: 'emblemI', s: 'emblemS', g: 'emblemG', a: 'emblemA' };
const OVER = { g: 'root', h: 'root', s: 'plate', t: 'plate', p: 'plateDown' }; // 床に重ねる物
const family = name => COLORS[name] ? name : name.replace(/-.*/, '').replace(/^(door|emblem).$/, '$1').replace('chestOpen', 'chest').replace(/2$/, '');
export const foeSprite = id => ENEMIES[id].sprite ?? id;

export function createView(canvas, frame) {
  const ctx = canvas.getContext('2d'), cache = new Map();
  let size = { lw: 160, lh: 160, scale: 1 };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    size = computeLayout(frame.clientWidth, frame.clientHeight, dpr);
    canvas.width = size.lw; canvas.height = size.lh; ctx.imageSmoothingEnabled = false;
    canvas.style.width = size.lw * size.scale / dpr + 'px'; canvas.style.height = size.lh * size.scale / dpr + 'px';
  }
  function sprite(name, pal = GRAY) {
    const key = name + pal.join();
    if (!cache.has(key)) {
      const rows = SPRITES[name] ?? BIG[name], c = document.createElement('canvas'); c.width = c.height = rows.length;
      const g = c.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== ' ') { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
      cache.set(key, c);
    }
    return cache.get(key);
  }

  // color: false 白黒 / true 全部の色 / 数 町に戻った色の数
  const palette = (name, color) => {
    const f = family(name);
    if (color === true) return COLORS[f] ?? GRAY;
    if (color) for (let i = color - 1; i >= 0; i--) if (TOWN_COLORS[i]?.[f]) return TOWN_COLORS[i][f];
    return GRAY;
  };

  // walk: 0〜1。前のマスから今のマスへ動いている途中の割合。foesFrom と mateFrom は、敵と相棒の1歩前の位置
  function field(g, { walk = 1, time = 0, color = false, foesFrom = null, mateFrom = null } = {}) {
    const p = g.place, rows = rowsOf(g), [dx, dy] = DIRS[p.dir], still = p.back && (p.back.x !== p.x - dx || p.back.y !== p.y - dy) ? 1 : walk;
    const px = Math.round((p.x - dx * (1 - still)) * TILE), py = Math.round((p.y - dy * (1 - still)) * TILE);
    const cx = px + 8 - (size.lw >> 1), cy = py + 8 - (size.lh >> 1), slow = Math.floor(time / 500) % 2, town = p.kind === 'town', w = rows[0].length, theme = town ? null : THEMES[COUNTRIES[p.country].theme], mist = theme?.veil === 0;
    const put = (n, x, y) => ctx.drawImage(sprite(n, palette(n, color)), x - cx, y - cy);
    ctx.fillStyle = town ? GRAY[2] : GRAY[theme.veil]; ctx.fillRect(0, 0, size.lw, size.lh);
    for (let ty = Math.floor(cy / TILE); ty * TILE < cy + size.lh; ty++) for (let tx = Math.floor(cx / TILE); tx * TILE < cx + size.lw; tx++) {
      if (town) { const n = TOWN_TILE[rows[ty]?.[tx] ?? '#']; put(n === 'water' && slow ? 'water2' : n, tx * TILE, ty * TILE); continue; }
      const ch = rows[ty]?.[tx], X = tx * TILE, Y = ty * TILE, here = o => o && o.x === tx && o.y === ty;
      if (ch === undefined) { if (!COUNTRIES[p.country].dark) put(theme.top, X, Y); continue; } if (p.seen[ty * w + tx] !== '1') continue;
      put(ch === '>' ? 'stairs' : 'udlr'.includes(ch) ? `flow-${ch}${Math.floor(time / 130) % 4}` : ch === 'i' ? 'ice' : ch !== '#' ? theme.floor : rows[ty + 1]?.[tx] && rows[ty + 1][tx] !== '#' ? theme.face : theme.top, X, Y);
      if (OVER[ch]) put(OVER[ch], X, Y);
      const c = p.chests.find(here), gh = p.ghosts.find(here); if (gh) put(gh.kind, X, Y); if (c) put(c.open ? 'chestOpen' : 'chest', X, Y);
      if (here(p.spring)) put(p.spring.dry ? 'springDry' : 'spring', X, Y - (p.spring.dry ? 0 : slow));
      if (p.rocks.some(here)) put('boulder', X, Y);
      if (!visible(p, tx, ty)) { ctx.fillStyle = mist ? 'rgba(244,244,238,.66)' : 'rgba(28,28,30,.72)'; ctx.fillRect(X - cx, Y - cy, TILE, TILE); } // 見たことがある場所は薄く残す
    }
    if (!town && theme.scene === 'mirror') reflections();
    if (town) { for (const t of peopleOf(g)) put(t.sprite === 'cat' && slow ? 'cat2' : t.sprite, t.x * TILE, t.y * TILE); if (g.party.length === 1 && g.cleared.length) put('mate-up-0', TOWN.mate.x * TILE, TOWN.mate.y * TILE); }
    else {
      p.foes.forEach((f, i) => {
        const o = foesFrom?.[i] ?? f, x = Math.round((o.x + (f.x - o.x) * walk) * TILE), y = Math.round((o.y + (f.y - o.y) * walk) * TILE);
        if (visible(p, f.x, f.y)) { ctx.globalAlpha = f.dazed ? .55 : 1; put(foeSprite(f.ids[0]), x, y - (f.awake && slow ? 1 : 0)); ctx.globalAlpha = 1; }
        // 暗がりや霧の中の敵は、近くにいれば目だけが見える。見えない敵に理不尽にぶつからないように
        else if (Math.hypot(f.x - p.x, f.y - p.y) < 7 && Math.floor(time / 180 + i * 7) % 17) { ctx.fillStyle = GRAY[mist ? 3 : 0]; ctx.fillRect(x + 4 - cx, y + 7 - cy, 2, 2); ctx.fillRect(x + 10 - cx, y + 7 - cy, 2, 2); }
      });
      if (p.boss) ctx.drawImage(sprite(foeSprite(COUNTRIES[p.country].boss.id), palette(foeSprite(COUNTRIES[p.country].boss.id), color)), p.boss.x * TILE - 8 - cx, p.boss.y * TILE - 16 - cy);
    }
    // 水面に映った影。まぼろしは映らない。これが見分ける手がかり
    function reflections() {
      const flip = (n, x, y, a = .42) => { if (rows[Math.floor((y + 8) / TILE)]?.[Math.floor((x + 8) / TILE)] === '#') return; ctx.save(); ctx.globalAlpha = a; ctx.translate(0, y - cy + TILE); ctx.scale(1, -1); ctx.drawImage(sprite(n, palette(n, color)), x - cx, 0); ctx.restore(); }, wob = Math.floor(time / 400) % 2;
      const sy = rows.findIndex(r => r.includes('>')); if (sy >= 0) flip('stairs', rows[sy].indexOf('>') * TILE, (sy + 1) * TILE + wob, .5);
      for (const c of p.chests) flip(c.open ? 'chestOpen' : 'chest', c.x * TILE, (c.y + 1) * TILE - 2 + wob, .5); if (p.spring) flip(p.spring.dry ? 'springDry' : 'spring', p.spring.x * TILE, (p.spring.y + 1) * TILE - 2 + wob, .5);
      p.foes.forEach((f, i) => { const o = foesFrom?.[i] ?? f; flip(foeSprite(f.ids[0]), Math.round((o.x + (f.x - o.x) * walk) * TILE), Math.round((o.y + (f.y - o.y) * walk) * TILE) + 14 + wob, .3); }); flip('hero-down-0', px, py + 13 + wob, .3);
    }
    const foot = walk < .5 ? 1 + (g.count.steps % 2) : 0, me = () => put(`hero-${p.dir}-${foot}`, px, py - 2);
    const mate = () => { if (g.party.length < 2 || !p.back) return; const o = mateFrom ?? p.back; put(`mate-${p.back.dir}-${foot}`, Math.round((o.x + (p.back.x - o.x) * walk) * TILE), Math.round((o.y + (p.back.y - o.y) * walk) * TILE) - 2); };
    if (p.back && p.back.y > p.y) { me(); mate(); } else { mate(); me(); }
  }

  // 第2部の戦闘の背景
  function scene(kind, W, hz, color, T) {
    const fill = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, pick = (c, n) => color ? c : GRAY[n];
    if (kind === 'jungle') {
      fill(pick('#f4dcc8', 0), -4, 0, W + 8, hz); for (const [x, h] of [[.5, .72], [.28, .5], [.72, .5]]) for (let y = 0; y < hz * h; y++) { const q = 3 + Math.floor(y / 6) * 2.2; fill(pick(y % 6 === 5 ? '#b08a9a' : '#d0a8b0', 1), W * x - q, hz - hz * h + y, q * 2, 1); }
      for (let x = -4; x < W + 4; x += 1) { const h = hz * (.2 + .07 * Math.sin(x / 7) + .05 * Math.sin(x / 3)); fill(T[2], x, hz - h, 1, h); }
      for (const x of [.04, .94]) { fill(T[3], W * x - 5, 0, 10, hz); fill(T[2], W * x - 3, 0, 4, hz); } for (let x = -4; x < W + 4; x += 1) fill(T[(x + 40) % 7 ? 2 : 1], x, 0, 1, hz * (.1 + .05 * Math.sin(x / 5) + .03 * Math.sin(x / 2)));
    } else if (kind === 'snow') {
      fill(pick('#14305c', 2), -4, 0, W + 8, hz); if (color) for (let x = -4; x < W + 4; x++) { const y = hz * (.2 + .1 * Math.sin(x / 19) + .04 * Math.sin(x / 7)); ctx.globalAlpha = .55; fill('#58e0a8', x, y, 1, hz * .22); ctx.globalAlpha = .3; fill('#a878e8', x, y - hz * .12, 1, hz * .12); ctx.globalAlpha = 1; }
      for (const [x, h, s] of [[.18, .5, 1.1], [.8, .62, 1], [.5, .38, 1.3]]) for (let y = 0; y < hz * h; y++) { const q = y * s; fill(y < hz * h * .45 + (y % 3) * 2 ? GRAY[0] : T[1], W * x - q, hz - hz * h + y, q, 1); fill(pick('#7ab0d8', 1), W * x, hz - hz * h + y, q, 1); }
      for (let x = 2; x < W; x += 13) for (let y = 0; y < 15; y++) fill(pick('#1c4a54', 3), x - y * .32, hz - 15 + y - (x % 3), y * .64 + 1, 1);
    } else {
      for (let y = 0; y < hz; y++) fill(color ? (y < hz * .4 ? '#6ab4f4' : y < hz * .75 ? '#a4d6fc' : '#dcf2ff') : GRAY[y < hz * .5 ? 1 : 0], -4, y, W + 8, 1);
      for (const [x, y, s] of [[.2, .35, 20], [.75, .22, 26], [.55, .6, 16]]) for (let j = -4; j < 4; j++) { const q = s * Math.sqrt(1 - (j / 5) ** 2); fill(GRAY[0], W * x - q, hz * y + j, q * 2, 1); }
      for (let x = -4; x < W + 4; x++) { const h = 4 + 3 * Math.sin(x / 13) + 2 * Math.sin(x / 5); fill(pick('#8a9cd0', 2), x, hz - h, 1, h); }
    }
  }
  // 戦闘の背景。国の見た目に合わせる
  function backdrop(theme, W, H, hz, color) {
    const F = palette(theme.floor, color), T = palette(theme.top, color);
    if (theme.scene) scene(theme.scene, W, hz, color, T);
    else if (theme.veil === 3) { ctx.fillStyle = GRAY[3]; ctx.fillRect(-4, 0, W + 8, H); for (let y = 0; y < hz; y += 16) for (let x = -(y / 16 % 2) * 8 - 8; x < W + 8; x += 16) { ctx.globalAlpha = .18 + .3 * y / hz; ctx.drawImage(sprite(theme.top, T), x, y); } ctx.globalAlpha = 1; }
    else if (theme.veil === 2) { // 砂丘
      ctx.fillStyle = color ? '#6fc0f0' : GRAY[0]; ctx.fillRect(-4, 0, W + 8, hz);
      for (const [k, h, c] of [[0, .5, 1], [1, .3, 2]]) for (let x = -4; x < W + 4; x++) { const y = Math.round(hz - hz * h * (.55 + .45 * Math.sin(x / (34 - k * 9) + k * 2.4))); ctx.fillStyle = T[c]; ctx.fillRect(x, y, 1, hz - y); ctx.fillStyle = T[3]; ctx.fillRect(x, y, 1, 1); }
    } else { // 山と霧
      ctx.fillStyle = color ? '#bfe6f4' : GRAY[0]; ctx.fillRect(-4, 0, W + 8, hz);
      for (const [cx, h] of [[.2, .7], [.82, .85], [.52, .5]]) for (let y = 0; y < hz * h; y++) { const q = Math.round(y * .62 + Math.sin(y / 3) * 2); ctx.fillStyle = T[1]; ctx.fillRect(Math.round(W * cx) - q, Math.round(hz - hz * h + y), q * 2, 1); ctx.fillStyle = T[2]; ctx.fillRect(Math.round(W * cx) + Math.round(q * .2), Math.round(hz - hz * h + y), Math.round(q * .8), 1); }
      ctx.fillStyle = 'rgba(244,244,238,.6)'; for (let i = 0; i < 3; i++) ctx.fillRect(-4, Math.round(hz * (.45 + i * .2)), W + 8, 7);
    }
    ctx.fillStyle = F[1]; ctx.fillRect(-4, hz, W + 8, H); ctx.fillStyle = F[2]; for (let y = hz, k = 1; y < H; y += k++) ctx.fillRect(-4, y, W + 8, 1);
  }

  // fx: { swing, hit, at, shake, warn } 戦闘の演出。foes は表示中の敵のHP。bottom は文章の窓の上端（ここより下は隠れる）
  function battle(g, { time = 0, foes, fx = {}, now = 0, color = false, bottom = 1e9 }) {
    const W = size.lw, H = size.lh, b = g.battle, age = now - (fx.at ?? -1e9), jolt = fx.shake && age < 400 ? (Math.floor(age / 40) % 2 ? 3 : -3) : 0, hz = Math.round(Math.min(H * .56, bottom - 31)), theme = THEMES[COUNTRIES[g.place.country].theme], F = palette(theme.floor, color);
    ctx.save(); ctx.translate(jolt, 0); backdrop(theme, W, H, hz, color);
    const n = b.enemies.length, k = b.boss ? (hz > 78 ? 3 : 2) : n > 2 ? 3 : 4, w = b.boss ? 32 * k : 16 * k, gap = Math.min(10, (W - n * w) / (n + 1)), left = (W - n * w - (n - 1) * gap) / 2;
    b.enemies.forEach((e, i) => {
      const hp = foes[i], struck = fx.hit === i && age < 320, dying = fx.down === i && age < 380; if (hp <= 0 && !dying && !struck) return;
      if (struck && Math.floor(age / 55) % 2) return;
      const s = foeSprite(e.id), hop = fx.act === i && age < 220 ? Math.round(Math.sin(age / 220 * Math.PI) * 7) : 0, bob = fx.warn && b.boss && age < 2000 ? Math.round(Math.sin(time / 60)) : Math.floor(time / 600 + i) % 2;
      const x = Math.round(left + i * (w + gap)), y = Math.round(hz + 21 - w + bob + hop);
      ctx.fillStyle = F[2]; ctx.fillRect(x + 6, hz + 18, w - 12, 4);
      if (dying) ctx.globalAlpha = 1 - age / 380;
      ctx.drawImage(sprite(s, palette(s, color)), x, y, w, w); ctx.globalAlpha = 1;
      const full = ENEMIES[e.id].hp, bw = Math.min(48, w - 8), bx = Math.round(x + (w - bw) / 2);
      ctx.fillStyle = GRAY[3]; ctx.fillRect(bx - 1, hz + 24, bw + 2, 5); ctx.fillStyle = GRAY[0]; ctx.fillRect(bx, hz + 25, Math.ceil(bw * Math.max(0, hp) / full), 3);
    });
    ctx.restore();
    if (fx.hurt && age < 140) { ctx.fillStyle = 'rgba(244,244,238,.5)'; ctx.fillRect(0, 0, W, H); }
  }

  // めずらしい物。後ろを暗くして、光のすじと、色つきの絵を出す
  function treasure(name, age) {
    const W = size.lw, H = size.lh, k = Math.min(1, age / 500), X = W >> 1, Y = Math.round(H * .35), w = Math.round(64 * (age < 250 ? age / 250 * 1.2 : age < 400 ? 1.2 - (age - 250) / 150 * .2 : 1) / 16) * 16;
    ctx.fillStyle = `rgba(28,28,30,${.78 * k})`; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2 + age / 2600; ctx.fillStyle = i % 2 ? '#ffd23f' : '#fff6c8'; for (let r = 30; r < 30 + 46 * k; r += 5) if ((r / 5 + i) % 3 | 0) ctx.fillRect(Math.round(X + Math.cos(t) * r), Math.round(Y + Math.sin(t) * r), 2, 2); }
    if (w) ctx.drawImage(sprite(name, COLORS[name]), X - (w >> 1), Y - (w >> 1) + (age > 500 ? Math.round(Math.sin(age / 420) * 2) : 0), w, w);
  }
  // 一覧に出す絵。まだの物は影だけ
  function icon(name, got) { const s = sprite(name, got ? COLORS[name] : Array(4).fill(GRAY[1])), c = document.createElement('canvas'); c.width = c.height = 16; c.getContext('2d').drawImage(s, 0, 0); return c; }

  // 色が中央から広がる。draw(color) を白黒と色の2回呼び、円の内側だけ色の絵にする
  function spread(k, draw) {
    draw(false); if (k <= 0) return;
    const r = k * Math.hypot(size.lw, size.lh) / 2 * 1.1, X = size.lw >> 1, Y = size.lh >> 1;
    ctx.save(); ctx.beginPath(); // ドットの粗さに合わせて、円のふちを段々にする
    for (let y = -Math.ceil(r); y <= r; y += 4) { const half = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) / 4) * 4; if (half) ctx.rect(X - half, Y + y, half * 2, 4); }
    ctx.clip(); draw(true); ctx.restore();
    if (k < 1) { ctx.fillStyle = '#fff'; for (let a = 0; a < 40; a++) { const t = a / 40 * Math.PI * 2 + k * 5, rr = r + (a % 5) * 3; ctx.fillRect(Math.round(X + Math.cos(t) * rr), Math.round(Y + Math.sin(t) * rr), 2, 2); } }
  }
  // 時刻は場面の始まりから数える。らくだが必ず画面の中から歩き出すように
  let from = 0, seen = -1e9;
  const vista = (kind, time, color) => { if (time - seen > 1000) from = time; seen = time; drawVista(ctx, size.lw, size.lh, kind, time - from, color, sprite); };
  return { resize, field, battle, treasure, icon, spread, vista, size: () => size };
}
