// 文章を、言葉の切れ目で折り返す。名前の長さや端末の幅が変わっても、変な所で切れないようにする
export const width = s => [...s].reduce((n, c) => n + (/[ -~]/.test(c) ? .5 : 1), 0);
const NOT_HEAD = /[、。，．！？」』）…ー〜ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/; // 行の頭に置かない字

// 切ってよさの点数。2 句読点の後 / 1 ひらがなから漢字・カタカナ・かっこへ変わる所（文節の境目のことが多い）
function score(a, b) {
  if (NOT_HEAD.test(b) || /[「『（]/.test(a)) return 0;
  if (/[、。！？… 」』]/.test(a)) return 2;
  if (/[ぁ-ん]/.test(a) && a !== 'っ' && /[一-龠々ァ-ヶ「『（0-9]/.test(b)) return 1;
  return 0;
}
export function wrapLine(line, max) {
  const out = []; let rest = [...line];
  while (width(rest.join('').replace(/[。、」！？]+$/, '')) > max) {
    let end = 0, w = 0; while (end < rest.length && (w += width(rest[end])) <= max) end++;
    let cut = 0; for (let i = end; i > 0 && !cut; i--) if (score(rest[i - 1], rest[i]) === 2 && i > end * .45) cut = i; // できれば句読点で
    for (let i = end; i > 0 && !cut; i--) if (score(rest[i - 1], rest[i]) && i > end * .3) cut = i;
    if (!cut) { cut = end; while (cut > 1 && NOT_HEAD.test(rest[cut])) cut--; }
    out.push(rest.slice(0, cut).join('').trimEnd()); rest = [...rest.slice(cut).join('').trimStart()];
  }
  return [...out, rest.join('')];
}
export const wrap = (text, max) => text.split('\n').flatMap(l => wrapLine(l, max));
// 3行を超えたら次の1枚に送る
export function pages(text, max, rows = 3) { const l = wrap(text, max), out = []; for (let i = 0; i < l.length; i += rows) out.push(l.slice(i, i + rows).join('\n')); return out; }
