// 種を持つ乱数。同じ種なら同じ結果になる。state() をセーブすれば続きから同じ列を引ける。
export function makeRng(seed) {
  let s = seed >>> 0;
  const next = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rng = {
    next, state: () => s,
    int: (a, b) => a + Math.floor(next() * (b - a + 1)),
    chance: p => next() < p,
    pick: list => list[Math.floor(next() * list.length)],
    // [[値, 重み], ...] から重みに応じて選ぶ
    weighted: list => { let r = next() * list.reduce((n, x) => n + x[1], 0); for (const [v, w] of list) if ((r -= w) < 0) return v; return list.at(-1)[0]; },
    shuffle: list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = rng.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
  return rng;
}
