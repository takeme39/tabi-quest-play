// なぞる・タップの判定。PadTracker は計算だけで、画面には触れない。
const DEAD = 12;      // これより小さい動きは、指のぶれとみなす(px)
const REACH = 36;     // 中心から離れたら中心の方が付いてくる。返すとすぐ逆を向ける
const TAP_MS = 500;
const AXIS_BIAS = 1.3; // 縦横を切り替えるのに要る差。斜めでのばたつき防止

export class PadTracker {
  dir = null;
  onTap = () => {};
  #origin = null; #startedAt = 0; #dragged = false; #flick = null;

  down(x, y, t) { this.#origin = { x, y }; this.#startedAt = t; this.#dragged = false; this.dir = null; }

  move(x, y) {
    const o = this.#origin;
    if (!o) return;
    const dx = x - o.x, dy = y - o.y, dist = Math.hypot(dx, dy);
    if (dist < DEAD) { this.dir = null; return; }
    this.#dragged = true;
    const wasH = this.dir === 'left' || this.dir === 'right', wasV = this.dir === 'up' || this.dir === 'down';
    const ax = Math.abs(dx) * (wasH ? AXIS_BIAS : 1), ay = Math.abs(dy) * (wasV ? AXIS_BIAS : 1);
    const next = ax >= ay ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    if (next !== this.dir) this.#flick = next;
    this.dir = next;
    if (dist > REACH) { o.x = x - dx / dist * REACH; o.y = y - dy / dist * REACH; }
  }

  up(x, y, t) {
    if (!this.#origin) return;
    this.move(x, y);
    const tap = !this.#dragged && t - this.#startedAt < TAP_MS;
    this.#origin = null; this.dir = null;
    if (tap) this.onTap();
  }

  cancel() { this.#origin = null; this.dir = null; this.#flick = null; }

  // 1歩分の時間より短く、はじいただけの操作も拾う
  takeFlick() { const f = this.#flick; this.#flick = null; return f; }
  readDir() { const f = this.takeFlick(); return this.dir ?? f; }
}

export function bindPad(el, pad, { onTouch } = {}) {
  let id = null;
  const at = e => [e.clientX, e.clientY, e.timeStamp];
  const show = e => { el.style.setProperty('--tx', e.offsetX + 'px'); el.style.setProperty('--ty', e.offsetY + 'px'); };
  el.addEventListener('pointerdown', e => {
    if (id !== null) return;
    id = e.pointerId; el.setPointerCapture(id); el.classList.add('on'); show(e); pad.down(...at(e)); onTouch?.();
  });
  el.addEventListener('pointermove', e => { if (e.pointerId === id) { show(e); pad.move(...at(e)); } });
  el.addEventListener('pointerup', e => { if (e.pointerId === id) { id = null; el.classList.remove('on'); onTouch?.(); pad.up(...at(e)); } });
  for (const n of ['pointercancel', 'lostpointercapture'])
    el.addEventListener(n, e => { if (e.pointerId === id) { id = null; el.classList.remove('on'); pad.cancel(); } });
}
