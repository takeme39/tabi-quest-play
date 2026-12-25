// 文章の窓と、下のボタン。どちらも「終わったら結果を返す」Promise で、筋書きを上から順に書けるようにする。
import { wrap, pages } from './wrap.js';
const TYPE_MS = 26;

export function createWindows({ talk, panel, pad, sfx }) {
  const p = talk.querySelector('p');
  let page = null, choice = null, wake = null, tapped = -1e9, calm = null;
  const CALM_MS = 350; // 台詞を送る連打で、現れたばかりのボタンを押さないための間

  // 窓に入る全角の文字数。隠れている間も測れるよう、画面の幅から計算する
  const cols = () => Math.floor((talk.parentElement.clientWidth - 48) / parseFloat(getComputedStyle(talk).fontSize) * 2) / 2;
  const raf = () => new Promise(requestAnimationFrame);
  // ms 待つ。画面に触れたら（または key で）早送り
  const wait = (ms, skippable = true) => new Promise(r => { const id = setTimeout(done, ms); function done() { clearTimeout(id); if (wake === done) wake = null; r(); } if (skippable) wake = done; });

  async function type(text) {
    talk.hidden = false; talk.classList.remove('done'); page = { text, full: false, next: null }; const me = page, t0 = performance.now();
    while (!me.full) { const n = Math.floor((performance.now() - t0) / TYPE_MS); if (n >= text.length) me.full = true; p.textContent = me.full ? text : text.slice(0, n); await raf(); }
    p.textContent = text; talk.classList.add('done'); await new Promise(r => { me.next = r; }); page = null;
  }
  const api = {
    wait,
    async say(lines) { panel.hidden = true; pad.hidden = false; for (const l of [].concat(lines)) for (const pg of pages(l, cols())) await type(pg); talk.hidden = true; },
    // tail: 長くなったら古い行から消す（戦闘の記録用）。ふつうは切らずに窓を伸ばす
    note(text, { tail = false } = {}) { talk.classList.remove('done'); talk.hidden = !text; p.textContent = text ? wrap(text, cols()).slice(tail ? -3 : 0).join('\n') : ''; },
    busy: () => !!(page || choice || wake),
    choosing: () => !!choice,
    // 触れた: 文章を全部出す → 次へ / 待ち時間を飛ばす
    tap() { tapped = performance.now(); if (page) { if (!page.full) page.full = true; else { sfx('move'); page.next?.(); } } else wake?.(); },
    // careful のボタンの上をたたき続けている間は、守りを延ばす
    still() { tapped = performance.now(); },
    // options: { id, label, sub, off, wide, main, back }。選んだ id を返す
    // keep: 続けて選ぶ一覧で、見ていた位置を保つ
    // quick: 早送りの連打が続いていても、すぐ押せるようにする。careful の付いたボタンだけは、指が止まるまで守る
    choose(options, { keep = false, quick = false } = {}) {
      const top = keep ? panel.scrollTop : 0;
      pad.hidden = true; panel.hidden = false; 
      // 直前まで画面をたたいていたら、指が止まるまで押せないようにする
      clearTimeout(calm); const settle = () => { const rest = tapped + CALM_MS - performance.now(); panel.classList.toggle('wait', rest > 0 && !quick); panel.classList.toggle('careful', rest > 0 && quick); if (rest > 0) calm = setTimeout(settle, rest); }; settle();
      panel.replaceChildren(...options.map(o => {
        const b = document.createElement('button'); b.textContent = o.label; b.disabled = !!o.off; b.className = ['wide', 'main', 'back', 'careful'].filter(k => o[k]).join(' ');
        if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; b.append(s); }
        b.onclick = e => { e.stopPropagation(); if (choice) { const c = choice; choice = null; sfx(o.back ? 'move' : 'ok'); c(o.id); } }; return b;
      }));
      panel.scrollTop = top; return new Promise(r => { choice = r; });
    },
    back() { const b = panel.querySelector('button.back'); if (choice && b) b.click(); },
    hold() { clearTimeout(calm); panel.classList.remove('careful'); panel.classList.add('wait'); },
    close() { clearTimeout(calm); panel.hidden = true; pad.hidden = false; talk.hidden = true; panel.replaceChildren(); },
    focusMove(d) { const all = [...panel.querySelectorAll('button:not(:disabled)')]; if (!all.length) return; const i = all.indexOf(document.activeElement); all[(i + d + all.length) % all.length].focus(); },
  };
  return api;
}
