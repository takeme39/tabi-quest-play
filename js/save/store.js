// セーブの置き場。端末とクラウドのそれぞれに2枠を持ち、古い方の枠へ交互に書く。
// 書いている途中で止まっても、もう片方に1つ前の良いセーブが残る。
import { encode, decode, exportText } from './codec.js';

const SLOTS = [0, 1];

export const localPlace = ls => ({
  read: i => ls.getItem('tabi-quest.save.' + i),
  write: (i, text) => ls.setItem('tabi-quest.save.' + i, text),
});

// db は本体でも Promise でもよい。null は「今はつながらない」とみなす
export const remotePlace = db => ({
  async read(i) {
    const snap = await (await open(db)).doc('save/slot' + i).get();
    return { text: snap.exists ? snap.data().text : null, sure: !snap.metadata.fromCache };
  },
  async write(i, text) { await (await open(db)).doc('save/slot' + i).set({ text }); },
});
async function open(db) { const d = await db; if (!d) throw new Error('no db'); return d; }

const timeout = (p, ms) => {
  let id;
  return Promise.race([p, new Promise((_, no) => { id = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(id));
};

// 2枠を見て、続きにする枠と、次に書いてよい枠を決める
function survey(texts) {
  const found = SLOTS.map(i => texts[i] == null ? { ok: false, reason: 'none' } : { ...decode(texts[i]), text: texts[i] });
  const good = SLOTS.filter(i => found[i].ok).sort((a, b) => found[b].seq - found[a].seq);
  return {
    best: good.length ? found[good[0]] : null,
    next: good.length ? 1 - good[0] : 0,
    newer: found.some(f => f.reason === 'newer'),
    broken: found.some(f => f.reason === 'broken'),
  };
}

export function createStore({ local, remote, remoteGapMs = 3000, timeoutMs = 9000, quickMs = 3500, retryMs = 4000, now = Date.now }) {
  let seq = 0, seqAtLoad = 0, last = null;
  let localNext = 0, localState = 'ok';
  let remoteNext = null, remoteState = remote ? 'wait' : 'off'; // remoteNext が null の間は、クラウドの中身をまだ知らない
  let pending = null, pumping = null, hurry = false, wake = null;

  const sleep = ms => hurry ? Promise.resolve() : new Promise(r => { const id = setTimeout(r, ms); wake = () => { clearTimeout(id); r(); }; });

  async function surveyRemote(ms) {
    const got = await timeout(Promise.all(SLOTS.map(i => remote.read(i))), ms);
    return { ...survey(got.map(g => g.text)), sure: got.every(g => g.sure) };
  }

  // kind: ok 続きがある / empty 確かに何もない / unknown クラウドを確かめられない / newer 新しい版のセーブがある
  async function load() {
    let l = { best: null }, r = null;
    try { l = survey(SLOTS.map(i => local.read(i))); localNext = l.next; } catch { localState = 'ng'; }
    if (remote) {
      try { r = await surveyRemote(l.best ? Math.min(quickMs, timeoutMs) : timeoutMs); } catch { remoteState = 'ng'; }
    }
    if (r?.sure) { remoteNext = r.next; remoteState = 'ok'; }
    if (l.newer || r?.newer) return { kind: 'newer' };
    const useCloud = r?.best && !(l.best && l.best.seq >= r.best.seq);
    const best = useCloud ? r.best : l.best;
    if (!best) return { kind: remote && !r?.sure ? 'unknown' : 'empty', broken: !!(l.broken || r?.broken) };
    seq = seqAtLoad = best.seq; last = best.text;
    return { kind: 'ok', from: useCloud ? 'cloud' : 'local', at: best.at, data: best.data };
  }

  function save(data) {
    last = encode(data, ++seq, now());
    try { local.write(localNext, last); localNext = 1 - localNext; localState = 'ok'; } catch { localState = 'ng'; }
    if (remote && remoteState !== 'conflict') { pending = last; pump(); }
  }

  function pump() {
    pumping ??= (async () => {
      let wait = retryMs;
      while (pending) {
        const job = pending; pending = null;
        try {
          if (remoteNext === null) {
            const r = await surveyRemote(timeoutMs);
            // 起動時に見えなかったクラウドに、もっと進んだセーブがあった。上書きしない
            if (r.newer || (r.best && r.best.seq > seqAtLoad)) { remoteState = 'conflict'; pending = null; break; }
            if (!r.sure) throw new Error('not sure');
            remoteNext = r.next;
          }
          await timeout(remote.write(remoteNext, job), timeoutMs);
          remoteNext = 1 - remoteNext; remoteState = 'ok'; wait = retryMs;
          if (pending) await sleep(remoteGapMs);
        } catch {
          remoteState = 'ng'; pending ??= job;
          if (hurry) break;
          await sleep(wait); wait = Math.min(wait * 2, 60000);
        }
      }
      pumping = null;
    })();
    return pumping;
  }

  // 待ち時間を飛ばして、今すぐ書き切る(画面を閉じるとき)
  async function flush() {
    hurry = true; wake?.();
    try { await pumping; if (pending) await pump(); } finally { hurry = false; }
    if (pending) pump();
  }

  return { load, save, flush, status: () => ({ local: localState, cloud: remoteState, waiting: !!pending || !!pumping }), exportText: () => last && exportText(last) };
}
