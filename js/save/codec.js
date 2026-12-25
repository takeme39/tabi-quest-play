import { fromV2, fromV3, fromV4 } from '../core/game.js';

// セーブの文字列化。版番号と検査値を付け、壊れた物・新しすぎる物を見分ける。
export const VERSION = 5;
// { 古い版: data => 次の版のdata } を足していく。過去の項目は消さない
export const MIGRATIONS = {
  // 1 → 2: 段階0の試作（野原を歩くだけ）。遊びは最初から始め、音の設定だけ引き継ぐ
  1: d => ({ game: null, settings: { sound: d.settings?.muted ? 'off' : 'all' } }),
  // 2 → 3: 主人公1人だけの形から、2人組の形へ
  2: d => ({ ...d, game: fromV2(d.game) }),
  // 3 → 4: 第2部（4〜6か国目）のある形へ
  3: d => ({ ...d, game: fromV3(d.game) }),
  // 4 → 5: めずらしい物の記録
  4: d => ({ ...d, game: fromV4(d.game) }),
};

const PREFIX = 'TQ.';

function checksum(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(36);
}

export function encode(data, seq, at, v = VERSION) {
  const body = JSON.stringify(data);
  return JSON.stringify({ v, seq, at, sum: checksum([v, seq, at, body].join('|')), body });
}

export function decode(text, migrations = MIGRATIONS) {
  const bad = reason => ({ ok: false, reason });
  try {
    const e = JSON.parse(text);
    if (typeof e?.body !== 'string' || e.sum !== checksum([e.v, e.seq, e.at, e.body].join('|'))) return bad('broken');
    if (e.v > VERSION) return bad('newer');
    let data = JSON.parse(e.body);
    for (let v = e.v; v < VERSION; v++) data = migrations[v](data);
    return { ok: true, seq: e.seq, at: e.at, data };
  } catch { return bad('broken'); }
}

export function exportText(encoded) {
  const bytes = new TextEncoder().encode(encoded);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return PREFIX + btoa(bin).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export function importText(text) {
  try {
    const t = String(text).replace(/\s/g, '');
    if (!t.startsWith(PREFIX)) return { ok: false, reason: 'broken' };
    const bin = atob(t.slice(PREFIX.length).replaceAll('-', '+').replaceAll('_', '/'));
    return decode(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))));
  } catch { return { ok: false, reason: 'broken' }; }
}
