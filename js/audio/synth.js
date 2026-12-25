// その場で合成する音。音源ファイルは持たない。曲は自作。
import { freq } from './notes.js';
import { playSfx } from './sfx.js';

// 「-」は前の音を伸ばす、「.」は休み。1つが8分音符
export function parseLine(line) {
  const out = [];
  line.trim().split(/[\s|]+/).forEach((n, i) => {
    if (n === '-') { if (out.length && out.at(-1).at + out.at(-1).len === i) out.at(-1).len++; }
    else if (n !== '.') out.push({ at: i, len: 1, f: n === 'x' ? 0 : freq(n) });
  });
  return out;
}

export const SONGS = {
  desert: {
    bpm: 96, length: 32,
    lead: `D5 - - C5 A4 - - - | G4 - A4 - D4 - - - | D5 - - C5 A4 - C5 - | D5 - - - . . . .`,
    harm: `D4 - - - F4 - - - | . . . . F4 - - - | D4 - - - F4 - - - | A4 - - - . . . .`,
    bass: `D3 - - - D3 - - - | G2 - - - D3 - - - | D3 - - - F2 - - - | D3 - - - - - - -`,
    noise: `. . . . x . . . | . . . . x . . x | . . . . x . . . | . . . . x . x .`,
  },
  andes: {
    bpm: 120, length: 32,
    lead: `E4 G4 A4 - B4 - A4 G4 | A4 - G4 E4 D4 - - - | E4 G4 A4 - B4 - D5 B4 | A4 - G4 - E4 - - -`,
    harm: `B3 - - - E4 - - - | C4 - - - G3 - - - | B3 - - - G4 - - - | C4 - - - B3 - - -`,
    bass: `E3 - - - E3 - B2 - | A2 - - - G2 - - - | E3 - - - G2 - - - | A2 - - - E2 - - -`,
    noise: `. . x . . . x . | . . x . . . x . | . . x . . . x . | . . x . x . . .`,
  },
  jungle: {
    bpm: 92, length: 32,
    lead: `A4 - C5 - D5 - E5 - | D5 - C5 - A4 - - - | G4 - A4 - C5 - D5 - | C5 - A4 - G4 - - -`,
    harm: `E4 - - - E4 - - - | F4 - - - F4 - - - | E4 - - - E4 - - - | E4 - - - E4 - - -`,
    bass: `A2 - - - A2 - E3 - | D3 - - - D3 - - - | C3 - - - C3 - G2 - | A2 - - - C3 - - -`,
    noise: `x . . x . . x . | . . x . . x . . | x . . x . . x . | . . x . x . x .`,
  },
  snow: {
    bpm: 76, length: 32,
    lead: `B4 - - - D5 - E5 - | D5 - - - B4 - - - | A4 - - - B4 - D5 - | B4 - - - - - - -`,
    harm: `G4 - - - G4 - - - | G4 - - - G4 - - - | E4 - - - E4 - - - | E4 - - - - - - -`,
    bass: `E3 - - - - - - - | G2 - - - - - - - | A2 - - - - - - - | E2 - - - - - - -`,
    noise: `. . . . . . . . | . . . . . . x . | . . . . . . . . | . . . . . . x .`,
  },
  salar: {
    bpm: 104, length: 32,
    lead: `G4 - C5 - E5 - D5 - | C5 - D5 - G4 - - - | A4 - C5 - E5 - G5 - | E5 - D5 - C5 - - -`,
    harm: `E4 - - - G4 - - - | E4 - - - E4 - - - | E4 - - - G4 - - - | G4 - - - E4 - - -`,
    bass: `C3 - - - C3 - - - | C3 - - - G2 - - - | A2 - - - G2 - - - | G2 - - - C3 - - -`,
    noise: `. . . . x . . . | . . . . x . . . | . . . . x . . . | . . . . x . . .`,
  },
  thief: {
    bpm: 138, length: 32,
    lead: `D5 - A4 - F4 - A4 - | D5 - E5 - F5 - E5 D5 | C5 - G4 - E4 - G4 - | A4 - C5 - D5 - - -`,
    harm: `D4 - - - D4 - - - | A4 - - - A4 - - - | C4 - - - C4 - - - | F4 - - - F4 - - -`,
    bass: `D3 . D3 . D3 . D3 . | D3 . D3 . D3 . D3 . | C3 . C3 . C3 . C3 . | F2 . F2 . D3 . D3 .`,
    noise: `x . x . x . x x | x . x . x . x x | x . x . x . x x | x . x x x . x x`,
  },
  boss: {
    bpm: 160, length: 32,
    lead: `A4 - A4 C5 B4 - G4 - | A4 - A4 C5 E5 - D5 - | F5 - F5 - D5 - C5 - | B4 - G4 - A4 - - -`,
    harm: `E4 - - - E4 - - - | E4 - - - G4 - - - | A4 - - - G4 - - - | E4 - - - E4 - - -`,
    bass: `A2 . A2 . E2 . E2 . | A2 . A2 . C3 . G2 . | F2 . F2 . G2 . G2 . | E2 . E2 . A2 . A2 .`,
    noise: `x . x . x . x x | x . x . x . x x | x . x . x . x x | x . x . x x x x`,
  },
  ending: {
    bpm: 88, length: 32,
    lead: `E4 - G4 - C5 - - - | B4 - A4 - G4 - - - | A4 - C5 - E5 - D5 - | C5 - - - - - - -`,
    harm: `C4 - - - E4 - - - | D4 - - - D4 - - - | F4 - - - G4 - - - | E4 - - - - - - -`,
    bass: `C3 - - - A2 - - - | G2 - - - B2 - - - | F2 - - - G2 - - - | C3 - - - - - - -`,
    noise: `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .`,
  },
  dungeon: {
    bpm: 84, length: 32,
    lead: `A4 - - C5 B4 - - - | E4 - - - . . . . | A4 - - C5 D5 - C5 - | B4 - - - . . . .`,
    harm: `E4 - - - G4 - - - | C4 - - - . . . . | E4 - - - F4 - - - | E4 - - - . . . .`,
    bass: `A2 - - - E2 - - - | A2 - - - - - - - | A2 - - - D3 - - - | E2 - - - - - - -`,
    noise: `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .`,
  },
  battle: {
    bpm: 150, length: 32,
    lead: `A4 C5 E5 C5 A4 C5 E5 - | G4 B4 D5 B4 G4 B4 D5 - | F4 A4 C5 A4 F4 A4 C5 - | E4 G4 B4 G4 D5 - B4 -`,
    harm: `E4 - - - - - - - | D4 - - - - - - - | C4 - - - - - - - | B3 - - - - - - -`,
    bass: `A2 . A2 . A2 . A2 . | G2 . G2 . G2 . G2 . | F2 . F2 . F2 . F2 . | E2 . E2 . E2 . E2 .`,
    noise: `. . x . . . x . | . . x . . . x . | . . x . . . x . | . . x . . . x x`,
  },
  field: {
    bpm: 112, length: 64,
    lead: `G4 - C5 D5 E5 - D5 C5 | A4 - C5 - G4 - - . | F4 - A4 C5 D5 - C5 A4 | G4 - A4 B4 C5 - - .
           E5 - D5 C5 D5 - G4 -  | C5 - B4 A4 E4 - - . | F4 G4 A4 C5 B4 - D5 - | C5 - - - - . G4 .`,
    harm: `E4 . G4 . C4 . G4 . | F4 . A4 . E4 . G4 . | D4 . F4 . F4 . A4 . | D4 . F4 . E4 . G4 .
           C4 . G4 . B3 . G4 . | A3 . E4 . C4 . E4 . | D4 . F4 . D4 . G4 . | E4 . G4 . E4 . . .`,
    bass: `C3 - - G2 C3 - - - | F2 - - C3 C3 - - - | D3 - - A2 F2 - - - | G2 - - D3 C3 - - -
           C3 - - - G2 - - - | A2 - - - E2 - - - | F2 - - - G2 - - - | C3 - G2 - C3 - - .`,
    noise: `. . x . . . x x | . . x . . . x . | . . x . . . x x | . . x . . . x .
            . . x . . . x x | . . x . . . x . | . . x . . . x x | . . x . x . . .`,
  },
};

export function createAudio({ AC = window.AudioContext || window.webkitAudioContext, hidden = () => document.hidden, probeMs = 500 } = {}) {
  let ctx = null, master, music, noiseBuf, pulse, timer = null, song = null, nextLoop = 0, muted = false, wanted = null;
  let probing = false, strikes = 0, ducked = false;

  function build() {
    // 手元で流している音楽を止めず、重ねて鳴らす
    try { if (globalThis.navigator?.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* 無い機種はそのまま */ }
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = ducked ? 0 : 1; music.connect(master);
    const n = 24, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * 0.25); // 25%の矩形波
    pulse = ctx.createPeriodicWave(re, im);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let s = 1;
    for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823 - 1; }
  }

  function tone(kind, f, t, len, vol) {
    const g = ctx.createGain(); g.connect(music);
    let src;
    if (kind === 'noise') { src = ctx.createBufferSource(); src.buffer = noiseBuf; len = 0.04; }
    else { src = ctx.createOscillator(); kind === 'bass' ? src.type = 'triangle' : src.setPeriodicWave(pulse); src.frequency.value = f; }
    src.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.setValueAtTime(vol * 0.8, t + len * 0.7); g.gain.linearRampToValueAtTime(0, t + len);
    src.start(t); src.stop(t + len + 0.01);
    src.onended = () => g.disconnect();
  }

  function schedule() {
    if (!song || ctx.state !== 'running') return;
    const unit = 30 / song.bpm, now = ctx.currentTime;
    const next = () => nextLoop + song.cursor * unit;
    const advance = () => { if (++song.cursor >= song.length) { nextLoop += song.length * unit; song.cursor = 0; } };
    // タイマーが遅れたら、過ぎた音は鳴らさずに飛ばす（まとめて鳴るのを防ぐ）
    while (next() < now) advance();
    // 0.5秒先までの音だけを予約する。止めたいときにすぐ止まる
    for (; next() < now + 0.5; advance())
      for (const [part, vol] of [['lead', .22], ['harm', .09], ['bass', .3], ['noise', .05]])
        for (const n of song.parts[part]) if (n.at === song.cursor) tone(part, n.f, next(), n.len * unit * 0.92, vol);
  }

  // 裏に回っている間は動かさない
  function tick() { timer ??= setInterval(schedule, 100); }

  function start(name) {
    const s = SONGS[name];
    song = { name, bpm: s.bpm, length: s.length, cursor: 0, parts: Object.fromEntries(['lead', 'harm', 'bass', 'noise'].map(p => [p, parseLine(s[p])])) };
    nextLoop = ctx.currentTime + 0.1;
    tick();
  }

  // iPhoneには、状態が running なのに時計が止まって無音になる不具合がある（WebKit bug 263627, 276687）。
  // 状態の表示は信じず、時計が進むかで見分ける。まず止めて再開し、駄目なら次に触れたときに作り直す
  function probe() {
    if (probing) return;
    probing = true;
    const c = ctx, t = c.currentTime;
    setTimeout(() => {
      probing = false;
      if (c !== ctx || hidden()) return;
      if (c.currentTime > t) { strikes = 0; return; }
      strikes++;
      if (strikes === 1) { c.suspend().catch(() => {}); setTimeout(() => { if (!hidden()) c.resume().catch(() => {}); }, probeMs / 2); }
    }, probeMs);
  }

  return {
    // 触れるたびに呼ぶ。iPhoneは操作の中でしか音を始められず、電話などで止められることもある
    unlock() {
      if (!AC || hidden()) return;
      if (ctx && strikes >= 2) { ctx.close().catch(() => {}); ctx = null; song = null; strikes = 0; }
      if (!ctx) build();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      if (wanted && song?.name !== wanted) start(wanted); else if (song) tick();
      probe();
    },
    music(name) { wanted = name; if (!name) song = null; else if (ctx && song?.name !== name) start(name); },
    sfx(name) { if (ctx?.state === 'running' && !muted) playSfx(ctx, master, pulse, 'wood', name, ctx.currentTime + 0.005); },
    // 曲だけ消す
    duck(on) { ducked = on; if (ctx) music.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.03); },
    // all 全部 / sfx 効果音だけ / off なし
    mode(m) { this.mute(m === 'off'); this.duck(m !== 'all'); },
    mute(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02); },
    pause() { clearInterval(timer); timer = null; ctx?.suspend().catch(() => {}); },
    resume() { if (ctx) { ctx.resume().catch(() => {}); if (song) tick(); } },
    state: () => ctx ? ctx.state : 'none',
  };
}
