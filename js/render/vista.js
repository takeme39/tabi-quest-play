// 色が戻る場面の絶景。画面の大きさに合わせてその場で描く。
import { GRAY, COLORS } from '../data/sprites.js';
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// 上から下へ、色の並びを網点でなめらかにつなぐ
function dither(g, x0, y0, w, h, colors) {
  for (let y = 0; y < h; y++) { const t = y / h * (colors.length - 1), i = Math.min(colors.length - 2, Math.floor(t)), f = (t - i) * 16; g.fillStyle = colors[i]; g.fillRect(x0, y0 + y, w, 1); g.fillStyle = colors[i + 1]; for (let x = 0; x < w; x++) if (BAYER[(y % 4) * 4 + (x % 4)] < f) g.fillRect(x0 + x, y0 + y, 1, 1); }
}
const SCENES = {
  pyramids(g, W, H, time, c, sprite) {
    const [w, l, d, k] = GRAY, C = c ? { sky: ['#2b2a6b', '#7a3f9d', '#e0567a', '#ff9a4a', '#ffd86a'], sun: '#fff3b0', halo: '#ffc85a', lit: ['#ffe08a', '#f0a94a'], dark: ['#a85a3a', '#7a3a34'], sand: ['#ffcf6a', '#e08a3a', '#a8502a'], line: '#5a2420' } : { sky: [d, d, l, l, w], sun: w, halo: w, lit: [w, l], dark: [d, d], sand: [w, l, d], line: k };
    const hz = Math.round(H * .6), sx = Math.round(W * .5), sy = Math.round(hz - H * .2);
    dither(g, 0, 0, W, hz, C.sky);
    if (c) { g.fillStyle = '#fff'; for (let i = 0; i < 22; i++) if ((i * 7 + Math.floor(time / 300)) % 9) g.fillRect((i * 53 + 11) % W, (i * 29) % Math.round(H * .2), 1, 1); }
    const disc = (r, f) => { g.fillStyle = f; for (let y = -r; y <= r; y++) { const q = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(sx - q, sy + y, q * 2, 1); } };
    g.globalAlpha = .35; disc(Math.round(W * .17), C.halo); g.globalAlpha = 1; disc(Math.round(W * .115), C.sun);
    const pyramid = (px, h) => { for (let y = 0; y < h; y++) { const q = Math.round(y * .8), step = y % 4 === 3, sh = Math.round(q * .35); g.fillStyle = C.lit[step ? 1 : 0]; g.fillRect(px - q, hz - h + y, q + sh, 1); g.fillStyle = C.dark[step ? 1 : 0]; g.fillRect(px + sh, hz - h + y, q - sh + 1, 1); } };
    pyramid(Math.round(W * .84), Math.round(H * .15)); pyramid(Math.round(W * .2), Math.round(H * .23)); pyramid(Math.round(W * .56), Math.round(H * .31));
    dither(g, 0, hz, W, H - hz, C.sand);
    g.fillStyle = C.line; for (let j = 0; j < 5; j++) for (let x = 0; x < W; x++) { const y = hz + 10 + j * j * 5 + Math.round(Math.sin(x / (14 + j * 6) + j * 2) * (2 + j)); if ((x + j) % 3 && y < H) g.fillRect(x, y, 1, 1); }
    const cam = sprite('camel', c ? COLORS.camel : GRAY), span = W + 80;
    // 左へゆっくり歩く列。端まで行ったら右から戻る
    for (let i = 0; i < 3; i++) g.drawImage(cam, Math.round((((W * .62 + i * 22 - time / 420) % span) + span) % span) - 20, hz + 14 + i + (Math.floor(time / 260) + i) % 2);
  },
  // 朝の砂丘と枯れ木の谷（ナミビア）
  dunes(g, W, H, time, c, sprite) {
    const [w, l, d, k] = GRAY, C = c ? { sky: ['#1f6fd0', '#58b0f0', '#bfe8ff'], lit: ['#ff8a3c', '#f0692c'], dark: ['#8a2a1c', '#6e1f18'], pan: ['#fff0d8', '#f0d4ac'], tree: '#2a1410', crack: '#d0ac84', shade: '#c8a888' } : { sky: [l, l, w], lit: [w, l], dark: [d, d], pan: [w, l], tree: k, crack: d, shade: d };
    const hz = Math.round(H * .56); dither(g, 0, 0, W, hz, C.sky);
    // 尾根の左が日なた、右が日かげ
    const dune = (px, h, spread, bend) => { for (let y = 0; y < h; y++) { const t = y / h, ridge = px + Math.round(Math.sin(t * 3.1) * bend), a = Math.round(spread * t ** 1.25), yy = hz - h + y; g.fillStyle = C.lit[(y + (ridge >> 2)) % 5 === 0 ? 1 : 0]; g.fillRect(ridge - a, yy, a, 1); g.fillStyle = C.dark[y % 6 === 0 ? 1 : 0]; g.fillRect(ridge, yy, Math.round(a * 1.1) + 1, 1); } };
    dune(Math.round(W * .86), Math.round(H * .26), W * .5, -6); dune(Math.round(W * .1), Math.round(H * .22), W * .42, 5); dune(Math.round(W * .47), Math.round(H * .42), W * .62, 13);
    dither(g, 0, hz, W, H - hz, C.pan); g.fillStyle = C.crack;
    for (let i = 0; i < 46; i++) { const x = (i * 47) % W, y = hz + 4 + (i * 31) % (H - hz - 4); g.fillRect(x, y, 5 + i % 6, 1); g.fillRect(x + 3, y + 1, 1, 2 + i % 3); }
    const tree = (x, y, s) => { const line = (x0, y0, x1, y1, t) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) g.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t); };
      g.fillStyle = C.shade; for (let i = 0; i < s * 1.3; i++) g.fillRect(x + i, y + Math.round(i * .22), 2, 1); g.fillStyle = C.tree;
      line(x, y, x - 1, y - s * .55, 3); line(x, y - s * .5, x - s * .38, y - s * .95, 2); line(x, y - s * .5, x + s * .3, y - s, 2); line(x - s * .2, y - s * .74, x - s * .5, y - s * .72, 1); line(x + s * .16, y - s * .76, x + s * .46, y - s * .7, 1); line(x + s * .3, y - s, x + s * .34, y - s * 1.2, 1); };
    tree(Math.round(W * .18), hz + 20, 34); tree(Math.round(W * .8), hz + 16, 26); tree(Math.round(W * .57), hz + 9, 15);
    const o = sprite('oryx', c ? COLORS.oryx : GRAY); g.drawImage(o, Math.round(W * .66), hz + 1 + (Math.floor(time / 700) % 2));
  },
  // 朝の光がさす、雲の上の石の都（ペルー）
  andes(g, W, H, time, c, sprite) {
    const [w, l, d, k] = GRAY, C = c ? { sky: ['#3f8fe0', '#8fd0f8', '#fff0c0'], far: ['#7ea8c8', '#6690b4'], peak: ['#5fb050', '#2f7a44'], rock: '#8a8478', terrace: ['#a8dc60', '#6cb84c', '#3f8a40'], wall: ['#e8e0cc', '#a89e88'], line: '#23482c', cloud: '#ffffff', sun: '#ffe89a' } : { sky: [d, l, w], far: [l, d], peak: [l, d], rock: d, terrace: [w, l, d], wall: [w, d], line: k, cloud: w, sun: w };
    const hz = Math.round(H * .58); dither(g, 0, 0, W, hz, C.sky);
    if (c) { g.globalAlpha = .22; g.fillStyle = C.sun; for (let i = 0; i < 6; i++) for (let y = 0; y < hz; y++) g.fillRect(Math.round(W * .12 + y * (.35 + i * .28)), y, 3 + i, 1); g.globalAlpha = 1; }
    const mount = (px, h, slope, col) => { for (let y = 0; y < h; y++) { const q = Math.round(y * slope + Math.sin(y / 5 + px) * 2 + 2), yy = hz - h + y, sh = Math.round(Math.sin(y / 7) * 3); g.fillStyle = col[0]; g.fillRect(px - q, yy, q * 2, 1); g.fillStyle = col[1]; g.fillRect(px + sh, yy, Math.max(0, q - sh), 1); if (y % 9 === 4) g.fillRect(px - Math.round(q * .7), yy, Math.round(q * .3), 1); } };
    mount(Math.round(W * .14), Math.round(H * .26), 1, C.far); mount(Math.round(W * .92), Math.round(H * .24), 1, C.far); mount(Math.round(W * .66), Math.round(H * .46), .42, C.peak); mount(Math.round(W * .43), Math.round(H * .27), .5, C.peak);
    const cloud = (x, y, s) => { g.fillStyle = C.cloud; for (const [dx, dy, a] of [[0, 0, 1], [-.5, .18, .8], [.55, .2, .85]]) for (let j = -s * .3 * a; j < s * .2; j++) { const q = Math.round(Math.sqrt(Math.max(0, 1 - (j / (s * .3 * a)) ** 2)) * s * .6 * a); g.fillRect(Math.round(x + dx * s - q), Math.round(y + dy * s + j), q * 2, 1); } };
    const drift = time / 260; g.globalAlpha = .92; cloud((W * .15 + drift) % (W + 80) - 20, hz - H * .1, 26); cloud((W * .9 + drift * .7) % (W + 80) - 20, hz - H * .17, 20); g.globalAlpha = 1;
    // 段々畑と石の家
    const step = Math.round((H - hz) / 7); for (let i = 0; i < 8; i++) { const y = hz + i * step; g.fillStyle = C.terrace[i % 2]; g.fillRect(0, y, W, step); g.fillStyle = C.wall[1]; for (let x = (i % 2) * 4; x < W; x += 8) g.fillRect(x, y + step - 3, 7, 2); g.fillStyle = C.line; g.fillRect(0, y + step - 1, W, 1); }
    const house = (x, y, s) => { g.fillStyle = C.wall[0]; g.fillRect(x, y, s, Math.round(s * .55)); for (let i = 0; i < s * .42; i++) g.fillRect(x + i, y - i, s - i * 2, 1); g.fillStyle = C.wall[1]; for (let j = 2; j < s * .55; j += 4) for (let i = (j / 4 % 2) * 3; i < s; i += 6) g.fillRect(x + i, y + j, 4, 1); g.fillStyle = C.line; g.fillRect(x + Math.round(s * .4), y + Math.round(s * .18), Math.round(s * .22), Math.round(s * .37)); };
    house(Math.round(W * .08), hz + 6, 24); house(Math.round(W * .3), hz + 2, 18); house(Math.round(W * .78), hz + 9, 26);
    const ll = sprite('llama', c ? COLORS.llama : GRAY); g.drawImage(ll, Math.round(W * .54), hz + step * 2 - 7 - (Math.floor(time / 900) % 2)); g.drawImage(ll, Math.round(W * .64), hz + step * 2 - 5);
  },
  // 池に映る、夜明けの遺跡（カンボジア）
  angkor(g, W, H, time, c) {
    const [w, l, d, k] = GRAY, C = c ? { sky: ['#2c2468', '#6a44a8', '#c46cb8', '#ff9c94', '#ffd49a'], sun: '#fff0b8', tower: '#2c1838', rim: '#7a3f72', palm: '#1a1028', pond: '#3c2a70' } : { sky: [d, d, l, l, w], sun: w, tower: k, rim: d, palm: k, pond: d };
    const hz = Math.round(H * .55), mid = W >> 1;
    const world = () => {
      dither(g, 0, 0, W, hz, C.sky); const r = Math.round(W * .12); g.fillStyle = C.sun; for (let y = -r; y <= r; y++) { const q = Math.round(Math.sqrt(r * r - y * y)); g.fillRect(mid + Math.round(W * .15) - q, hz - Math.round(H * .13) + y, q * 2, Math.min(1, Math.max(0, hz - (hz - Math.round(H * .13) + y)))); }
      const tower = (x, h, b) => { for (let y = 0; y < h; y++) { const t = y / h, q = Math.max(1, Math.round(t < .1 ? 1 : b * Math.sqrt(1 - (1 - Math.min(1, (t - .08) / .8)) ** 2) + (t > .82 ? 2 : 0) - (y % 6 === 5 ? 1 : 0))); g.fillStyle = C.tower; g.fillRect(x - q, hz - h + y, q * 2, 1); g.fillStyle = C.rim; g.fillRect(x + q - 2, hz - h + y, 1, 1); } };
      tower(mid, Math.round(H * .27), Math.round(W * .07)); for (const s of [-1, 1]) { tower(mid + s * Math.round(W * .17), Math.round(H * .19), Math.round(W * .055)); tower(mid + s * Math.round(W * .31), Math.round(H * .13), Math.round(W * .045)); }
      g.fillStyle = C.tower; g.fillRect(Math.round(W * .1), hz - 11, Math.round(W * .8), 11); g.fillRect(0, hz - 4, W, 4); g.fillStyle = C.rim; for (let x = Math.round(W * .12); x < W * .88; x += 6) g.fillRect(x, hz - 8, 2, 5);
    };
    world(); g.save(); g.translate(0, hz * 2); g.scale(1, -1); world(); g.restore();
    g.globalAlpha = .28; g.fillStyle = C.pond; g.fillRect(0, hz, W, H - hz); g.globalAlpha = .5; g.fillStyle = C.sky[4]; for (let i = 0; i < 26; i++) { const y = hz + 5 + (i * 17) % (H - hz - 6), x = ((i * 43 + time / 300 * (1 + i % 3)) % (W + 20)) - 10; g.fillRect(Math.round(x), y, 7 + i % 9, 1); } g.globalAlpha = 1;
    // 手前のヤシ
    const palm = (x, h, s) => { g.fillStyle = C.palm; for (let y = 0; y < h; y++) g.fillRect(Math.round(x + Math.sin(y / h * 1.4) * 5 * s), H - y, 3, 1); const tx = x + Math.sin(1.4) * 5 * s, ty = H - h; for (let a = 0; a < 9; a++) { const t = a / 8 * Math.PI, sway = Math.sin(time / 900 + a) * .6; for (let i = 0; i < 19; i++) g.fillRect(Math.round(tx + Math.cos(t) * i), Math.round(ty - Math.sin(t) * i * .8 + i * i * .03 + sway * i / 12), 2, 2); } };
    palm(Math.round(W * .06), Math.round(H * .58), 1); palm(Math.round(W * .92), Math.round(H * .5), -1);
    g.fillStyle = C.palm; for (let i = 0; i < 4; i++) { const x = Math.round((time / 120 + i * 9) % (W + 60)) - 30, y = Math.round(H * .16 + i * 3 + Math.sin(time / 600 + i) * 2), f = Math.floor(time / 220 + i) % 2; g.fillRect(x - 2, y - f, 2, 1); g.fillRect(x, y, 1, 1); g.fillRect(x + 1, y - f, 2, 1); }
  },
  // 雪の山にかかるオーロラ（アラスカ）
  aurora(g, W, H, time, c) {
    const [w, l, d, k] = GRAY, C = c ? { sky: ['#081030', '#10244c', '#1c4a6c'], a: '#4cf0a0', b: '#48c8e8', p: '#b070f0', peak: '#e8f4ff', side: '#5a88c0', tree: '#0c2834', snow: ['#c8e8f8', '#7ab4dc'] } : { sky: [k, k, d], a: l, b: l, p: d, peak: w, side: d, tree: k, snow: [w, l] };
    const hz = Math.round(H * .66); dither(g, 0, 0, W, hz, C.sky); g.fillStyle = '#fff'; for (let i = 0; i < 50; i++) if ((i * 5 + Math.floor(time / 350)) % 10) g.fillRect((i * 59 + 13) % W, (i * 41) % Math.round(H * .5), 1, 1);
    for (const [n, base, amp, len, col] of [[0, .3, .07, .2, C.b], [1, .22, .09, .27, C.a], [2, .37, .05, .16, C.a]]) for (let x = 0; x < W; x++) {
      const t = time / 1600, y = H * (base + amp * Math.sin(x / 31 + t + n * 2) + amp * .4 * Math.sin(x / 11 - t * 1.7 + n)), h = H * len * (.6 + .4 * Math.sin(x / 5 + t * 2 + n * 3)), a = c ? .16 + .1 * Math.sin(x / 9 + t * 3 + n) : .3;
      g.fillStyle = col; for (let i = 0; i < 4; i++) { g.globalAlpha = a * (i + 1) / 2.2; g.fillRect(x, Math.round(y - h * (4 - i) / 4), 1, Math.ceil(h / 4) + 1); } g.globalAlpha = a * .8; g.fillStyle = C.p; g.fillRect(x, Math.round(y - h * 1.3), 1, Math.round(h * .4));
    }
    g.globalAlpha = 1; const mount = (px, h, s) => { for (let y = 0; y < h; y++) { const q = Math.round(y * s + Math.sin(y / 4 + px) * 2 + 1), m = Math.round(Math.sin(y / 6) * 4); g.fillStyle = C.peak; g.fillRect(px - q, hz - h + y, q + m, 1); g.fillStyle = C.side; g.fillRect(px + m, hz - h + y, Math.max(0, q - m), 1); } };
    mount(Math.round(W * .1), Math.round(H * .15), 1.4); mount(Math.round(W * .88), Math.round(H * .17), 1.3); mount(Math.round(W * .52), Math.round(H * .24), 1.2);
    dither(g, 0, hz, W, H - hz, C.snow); g.fillStyle = C.tree; const tree = (x, y, s) => { for (let j = 0; j < s; j++) { const q = Math.round((j % Math.round(s / 4) + 2) * (.35 + j / s * .5)); g.fillRect(x - q, y - s + j, q * 2 + 1, 1); } g.fillRect(x, y, 1, 3); };
    for (let i = 0; i < 11; i++) tree(Math.round(W * ((i * .37 + .05) % 1)), hz + 4 + (i * 7) % 9, 14 + (i * 5) % 12); tree(Math.round(W * .08), H - 8, 44); tree(Math.round(W * .94), H - 14, 38);
    g.fillStyle = C.tree; for (const [x, s] of [[.42, 0], [.49, 1]]) { const X = Math.round(W * x), Y = Math.round(hz + (H - hz) * .55); g.fillRect(X, Y - 11 + s, 5, 11 - s); g.fillRect(X + 1, Y - 15 + s, 3, 4); g.fillRect(X - 1, Y - 12 + s, 7, 1); }
  },
  // 空をうつす湖（ボリビア）。people: 湖に立つ人の絵
  salar(g, W, H, time, c, sprite, people = ['hero-up-0', 'mate-up-0'], dusk = false) {
    const [w, l, d, k] = GRAY, C = c ? { sky: dusk ? ['#3a3c98', '#8a5cc0', '#f07ca0', '#ffb478', '#ffe6a0'] : ['#2c6cdc', '#5ca8f4', '#a8dcff', '#e8f8ff'], cloud: dusk ? '#ffd0c0' : '#ffffff', shade: dusk ? '#d088b8' : '#b8dcf8', hill: dusk ? '#4a3c80' : '#6a8ccc', line: dusk ? '#ffd8d0' : '#d8f0ff' } : { sky: [d, l, l, w], cloud: w, shade: l, hill: d, line: w };
    const hz = Math.round(H * .5), drift = time / 420;
    const world = () => {
      dither(g, 0, 0, W, hz, C.sky);
      if (dusk) { g.fillStyle = '#fff'; for (let i = 0; i < 26; i++) if ((i * 7 + Math.floor(time / 400)) % 9) g.fillRect((i * 53 + 11) % W, (i * 31) % Math.round(hz * .5), 1, 1); const r = Math.round(W * .1); g.fillStyle = '#fff4c0'; for (let y = -r; y < 0; y++) { const q = Math.round(Math.sqrt(r * r - y * y)); g.fillRect((W >> 1) - q, hz + y, q * 2, 1); } }
      for (const [x, y, s] of [[.1, .3, 24], [.62, .16, 30], [.9, .52, 20], [.35, .62, 17]]) { const X = (W * x + drift * (s / 24)) % (W + 90) - 45; for (const [col, dy] of [[C.shade, 2], [C.cloud, 0]]) { g.fillStyle = col; for (const [ox, a] of [[-.55, .62], [0, 1], [.6, .7]]) for (let j = Math.round(-s * .3 * a); j < 3; j++) { const q = Math.round(Math.sqrt(Math.max(0, 1 - (j / (s * .3 * a + 1)) ** 2)) * s * .6 * a); g.fillRect(Math.round(X + ox * s - q), Math.round(hz * y + j + dy), q * 2, 1); } } }
      g.fillStyle = C.hill; for (let x = 0; x < W; x++) { const h = Math.round(3 + 3 * Math.sin(x / 19 + 1) + 2 * Math.sin(x / 7)); if (h > 0) g.fillRect(x, hz - h, 1, h); }
      const n = people.length; people.forEach((p, i) => g.drawImage(sprite(p, c ? COLORS[p.replace(/-.*/, '')] : GRAY), Math.round(W / 2 + (i - (n - 1) / 2) * 17 - 8), hz - 16));
    };
    world(); g.save(); g.translate(0, hz * 2); g.scale(1, -1); world(); g.restore();
    g.globalAlpha = .35; g.fillStyle = C.line; for (let j = 1; j < 7; j++) { const y = hz + Math.round((H - hz) * (j / 7) ** 1.7) + 3, s = 10 + j * 7; g.fillRect(0, y, W, 1); for (let x = ((j % 2) * s) >> 1; x < W; x += s) g.fillRect(x, y, 1, Math.round(2 + j * 3)); } g.globalAlpha = 1;
  },
  // 第2部のエンディング。3人で見る夕焼け
  together(g, W, H, time, c, sprite) { SCENES.salar(g, W, H, time, c, sprite, ['hero-up-0', 'thief', 'mate-up-0'], true); },
  // 夜空へ逃げていく色どろぼう（エンディング）
  night(g, W, H, time, c) {
    dither(g, 0, 0, W, H, ['#0c1030', '#1c2060', '#4a3a8a', '#8a5aa0']); g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) if ((i * 5 + Math.floor(time / 400)) % 11) g.fillRect((i * 53 + 7) % W, (i * 37) % Math.round(H * .72), 1 + (i % 9 === 0), 1);
    const mx = Math.round(W * .62), my = Math.round(H * .3), r = Math.round(W * .2); for (let y = -r; y <= r; y++) { const q = Math.round(Math.sqrt(r * r - y * y)); g.fillStyle = '#fff0b8'; g.fillRect(mx - q, my + y, q * 2, 1); } g.fillStyle = '#f0d890'; for (const [x, y, q] of [[-10, -8, 5], [8, 4, 7], [-6, 12, 4]]) g.fillRect(mx + x, my + y, q, q - 1);
    // 気球と、大きな袋をかついだ影
    const x = Math.round(W * .2 + Math.min(1, time / 9000) * W * .42), y = Math.round(H * .46 - Math.min(1, time / 9000) * H * .2 + Math.sin(time / 500) * 2); g.fillStyle = '#0a0a1c';
    for (let j = -13; j <= 13; j++) { const q = Math.round(Math.sqrt(169 - j * j) * (j > 4 ? 1 - (j - 4) / 14 : 1)); g.fillRect(x - q, y + j, q * 2, 1); } g.fillRect(x - 6, y + 12, 1, 10); g.fillRect(x + 5, y + 12, 1, 10); g.fillRect(x - 7, y + 22, 14, 7); g.fillRect(x - 3, y + 16, 5, 7); g.fillRect(x + 2, y + 17, 6, 6); g.fillRect(x - 5, y + 15, 9, 2);
    g.fillStyle = '#14122c'; for (let i = 0; i < W; i++) { const h = Math.round(H * .14 + Math.sin(i / 17) * 8 + Math.sin(i / 7) * 3); g.fillRect(i, H - h, 1, h); }
  },
};
export const drawVista = (g, w, h, kind, time, color, sprite) => SCENES[kind](g, w, h, time, color, sprite);
