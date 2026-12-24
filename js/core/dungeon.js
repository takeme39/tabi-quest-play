// 階の自動生成。区画ごとに部屋を置き、全室をつなぐ木を作り、回り道を足す。最後に必ず検証する。
// '#' 壁  '.' 床  '>' 階段
// 'u' 'd' 'l' 'r' 流砂。乗るとその向きへ流される。石は rocks、宝箱は chests に別で持つ
const DIR4 = [[0, -1], [0, 1], [-1, 0], [1, 0]];
export const FLOW = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

// goal までの歩数を全マスについて求める。流砂の上では流される先にしか行けないので、逆向きにたどる
export function pathTo(rows, goal, blocked = () => false) {
  const w = rows[0].length, open = (x, y) => rows[y]?.[x] !== undefined && rows[y][x] !== '#' && !blocked(x, y), dist = new Map([[goal.y * w + goal.x, 0]]), q = [[goal.x, goal.y]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], d = dist.get(y * w + x);
    for (const [dx, dy] of DIR4) {
      const px = x - dx, py = y - dy, k = py * w + px; if (!open(px, py) || dist.has(k)) continue;
      const f = FLOW[rows[py][px]]; if (f && open(px + f[0], py + f[1]) && (f[0] !== dx || f[1] !== dy)) continue; // 流砂からは流れる向きにしか出られない
      dist.set(k, d + 1); q.push([px, py]);
    }
  }
  return { get: (x, y) => dist.get(y * w + x), size: dist.size };
}
// from から行けるマス。流砂の上に立ち止まれないことも考える
export function distances(rows, from, blocked = () => false) {
  const w = rows[0].length, open = (x, y) => rows[y]?.[x] !== undefined && rows[y][x] !== '#' && !blocked(x, y), dist = new Map([[from.y * w + from.x, 0]]), q = [from];
  for (let i = 0; i < q.length; i++) {
    const { x, y } = q[i], d = dist.get(y * w + x), f = FLOW[rows[y][x]], next = f && open(x + f[0], y + f[1]) ? [f] : DIR4;
    for (const [dx, dy] of next) { const nx = x + dx, ny = y + dy, k = ny * w + nx; if (!open(nx, ny) || dist.has(k)) continue; dist.set(k, d + 1); q.push({ x: nx, y: ny }); }
  }
  return { get: (x, y) => dist.get(y * w + x), size: dist.size, cells: q };
}

// 石の小部屋（ペルー）。部屋の壁から奥へ3マス掘り、入口に石、2マス目の横に宝箱を置く。
//   [部屋] 石 ・ ・     石を奥へまっすぐ押すと2マス目に立てて、横の宝箱に手が届く。
//             箱        押せる向きが1つしかないので、詰まることがない
function digNook(rng, g, rooms) {
  for (const r of rng.shuffle(rooms)) for (const [dx, dy] of rng.shuffle(DIR4)) for (const side of rng.shuffle([1, -1])) {
    const ex = dx ? (dx > 0 ? r.x + r.w - 1 : r.x) : rng.int(r.x, r.x + r.w - 1), ey = dy ? (dy > 0 ? r.y + r.h - 1 : r.y) : rng.int(r.y, r.y + r.h - 1), sx = dy * side, sy = dx * side;
    const cells = [1, 2, 3].map(n => [ex + dx * n, ey + dy * n]), box = [ex + dx * 2 + sx, ey + dy * 2 + sy], all = [...cells, box], own = new Set(all.map(String));
    const free = all.every(([x, y], n) => x > 0 && y > 0 && y < g.length - 1 && x < g[0].length - 1 && [-1, 0, 1].every(j => [-1, 0, 1].every(i => {
      const cx = x + i, cy = y + j; if (own.has(cx + ',' + cy)) return g[cy][cx] === '#'; if (n === 0 && (cx - ex) * dx + (cy - ey) * dy <= 0) return true; return g[cy]?.[cx] === '#'; })));
    if (!free) continue;
    for (const [x, y] of all) g[y][x] = '.';
    return { rock: { x: cells[0][0], y: cells[0][1] }, chest: { x: box[0], y: box[1], nook: true } };
  }
  return null;
}

function attempt(rng, def) {
  const [cols, rowsN] = rng.pick(def.grids), CW = 9, CH = 8, W = cols * CW + 1, H = rowsN * CH + 1;
  const g = Array.from({ length: H }, () => Array(W).fill('#'));
  const rooms = [];
  for (let cy = 0; cy < rowsN; cy++) for (let cx = 0; cx < cols; cx++) {
    const small = rng.chance(0.15); // ときどき、ただの曲がり角にする
    const w = small ? 1 : rng.int(4, CW - 2), h = small ? 1 : rng.int(3, CH - 2);
    const x = cx * CW + rng.int(1, CW - w - 1) , y = cy * CH + rng.int(1, CH - h - 1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[y + j][x + i] = '.';
    rooms.push({ cx, cy, x, y, w, h, small, links: 0 });
  }
  const edges = [];
  rooms.forEach((a, i) => rooms.forEach((b, j) => { if (i < j && Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy) === 1) edges.push([i, j]); }));
  const group = rooms.map((_, i) => i), find = i => group[i] === i ? i : (group[i] = find(group[i]));
  const spare = [];
  const dig = ([i, j]) => {
    const a = rooms[i], b = rooms[j]; a.links++; b.links++;
    const ax = rng.int(a.x, a.x + a.w - 1), ay = rng.int(a.y, a.y + a.h - 1), bx = rng.int(b.x, b.x + b.w - 1), by = rng.int(b.y, b.y + b.h - 1);
    // 区画の境目で1回だけ折れる通路
    let x = ax, y = ay; const put = () => { g[y][x] = '.'; };
    const go = (tx, ty) => { while (x !== tx) { x += Math.sign(tx - x); put(); } while (y !== ty) { y += Math.sign(ty - y); put(); } };
    if (a.cx !== b.cx) { const m = b.cx * CW; go(m, y); go(m, by); go(bx, by); } else { const m = b.cy * CH; go(x, m); go(bx, m); go(bx, by); }
  };
  for (const e of rng.shuffle(edges)) { const a = find(e[0]), b = find(e[1]); if (a !== b) { group[a] = b; dig(e); } else spare.push(e); }
  spare.slice(0, rng.int(1, 2)).forEach(dig);

  const nooks = []; for (let i = 0; i < (def.nooks ?? 0); i++) { const n = digNook(rng, g, rooms.filter(r => !r.small)); if (n) nooks.push(n); }
  if (def.nooks && !nooks.length) return null;
  const rocks = nooks.map(n => n.rock), inNook = (x, y) => rocks.some(r => r.x === x && r.y === y);

  const real = rooms.map((r, i) => ({ ...r, i })).filter(r => !r.small);
  if (real.length < 4) return null;
  const at = r => ({ x: rng.int(r.x, r.x + r.w - 1), y: rng.int(r.y, r.y + r.h - 1) });
  const first = rng.pick(real), start = at(first);
  let rows = g.map(r => r.join(''));
  const dist = distances(rows, start, inNook), far = r => dist.get(r.x, r.y) ?? -1;
  const others = real.filter(r => r !== first).sort((a, b) => far(b) - far(a));
  const goal = others[rng.int(0, Math.min(1, others.length - 1))], stairs = at(goal);
  rows = rows.map((r, y) => y === stairs.y ? r.slice(0, stairs.x) + '>' + r.slice(stairs.x + 1) : r);

  // 宝箱は行き止まりの部屋を優先。寄り道に意味を持たせる
  const used = new Set([start, stairs].map(p => p.x + ',' + p.y)), chests = [];
  const corners = r => [[r.x, r.y], [r.x + r.w - 1, r.y], [r.x, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]];
  for (const r of [...others].sort((a, b) => a.links - b.links)) {
    if (chests.length >= def.chests) break;
    // 箱を置いても通り道をふさがない場所だけを使う
    for (const [x, y] of rng.shuffle(corners(r))) {
      if (used.has(x + ',' + y)) continue;
      const wall = new Set([...chests.map(c => c.x + ',' + c.y), x + ',' + y]);
      if (distances(rows, start, (a, b) => wall.has(a + ',' + b) || inNook(a, b)).size !== dist.size - wall.size) continue;
      used.add(x + ',' + y); chests.push({ x, y }); break;
    }
  }
  let spring = null;
  if (def.spring) for (const r of rng.shuffle(others)) { for (const [x, y] of rng.shuffle(corners(r))) {
    if (used.has(x + ',' + y) || spring) continue;
    const wall = new Set([...chests.map(c => c.x + ',' + c.y), x + ',' + y]); if (distances(rows, start, (a, b) => wall.has(a + ',' + b) || inNook(a, b)).size !== dist.size - wall.size) continue;
    used.add(x + ',' + y); spring = { x, y };
  } }
  if (def.spring && !spring) return null;
  const spots = [];
  for (const r of rng.shuffle(others.flatMap(r => [r, r]))) {
    if (spots.length >= def.enemies) break;
    const p = at(r), k = p.x + ',' + p.y;
    if (used.has(k) || dist.get(p.x, p.y) < 6) continue;
    used.add(k); spots.push(p);
  }
  // 流砂（ナミビア）。1本ずつ置いてみて、どこかで行き詰まるなら取りやめる
  const base = { start, stairs, chests: [...chests, ...nooks.map(n => n.chest)], spots, rocks, spring };
  const taken = new Set([start, stairs, ...chests, ...spots, ...(spring ? [spring] : [])].map(p => p.x + ',' + p.y));
  for (let n = 0, t = 0; n < (def.streams ?? 0) && t < 40; t++) {
    const r = rng.pick(real), across = rng.chance(.5), len = Math.min(rng.int(3, 6), across ? r.w : r.h), dir = across ? rng.pick(['l', 'r']) : rng.pick(['u', 'd']);
    const x0 = rng.int(r.x, r.x + r.w - (across ? len : 1)), y0 = rng.int(r.y, r.y + r.h - (across ? 1 : len)), cells = Array.from({ length: len }, (_, i) => across ? [x0 + i, y0] : [x0, y0 + i]);
    if (len < 3 || cells.some(([x, y]) => rows[y][x] !== '.' || taken.has(x + ',' + y))) continue;
    const next = rows.map((row, y) => [...row].map((ch, x) => cells.some(c => c[0] === x && c[1] === y) ? dir : ch).join(''));
    if (!checkFloor({ ...base, rows: next })) { rows = next; n++; }
  }
  return { ...base, rows };
}

// 問題があれば、その種類を返す。null なら合格
export function checkFloor(f) {
  const rocks = f.rocks ?? [], wall = new Set([...f.chests, ...rocks, ...(f.spring ? [f.spring] : [])].map(c => c.x + ',' + c.y)), shut = (x, y) => wall.has(x + ',' + y), d = distances(f.rows, f.start, shut), back = pathTo(f.rows, f.stairs, shut), home = pathTo(f.rows, f.start, shut);
  if (d.get(f.stairs.x, f.stairs.y) === undefined) return 'stairs';
  if (d.cells.some(c => back.get(c.x, c.y) === undefined)) return 'trap'; // 流された先で行き詰まる
  if (d.cells.some(c => home.get(c.x, c.y) === undefined)) return 'oneway'; // 一方通行で、残した宝箱へ戻れない
  const stand = (x, y) => d.get(x, y) !== undefined && !FLOW[f.rows[y][x]];
  if (!f.chests.every(c => c.nook || DIR4.some(([dx, dy]) => stand(c.x + dx, c.y + dy)))) return 'chest';
  if (f.spring && !DIR4.some(([dx, dy]) => stand(f.spring.x + dx, f.spring.y + dy))) return 'spring';
  if (!rocks.every(r => DIR4.some(([dx, dy]) => stand(r.x + dx, r.y + dy) && f.rows[r.y - dy]?.[r.x - dx] === '.' && f.rows[r.y - 2 * dy]?.[r.x - 2 * dx] === '.'))) return 'rock';
  if (!f.spots.every(s => d.get(s.x, s.y) !== undefined)) return 'enemy';
  const { rows } = f; if (/[^#]/.test(rows[0] + rows.at(-1)) || rows.some(r => r[0] !== '#' || r.at(-1) !== '#')) return 'edge';
  return null;
}

export function generateFloor(rng, def) {
  for (let i = 0; i < 200; i++) { const f = attempt(rng, def); if (f && f.chests.filter(c => !c.nook).length === def.chests && (!def.streams || /[udlr]/.test(f.rows.join(''))) && f.spots.length >= def.enemies - 1 && !checkFloor(f)) return f; }
  throw new Error('階を作れない');
}
