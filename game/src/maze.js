// Maze generation: a seeded recursive-backtracker carves the corridors, a few
// walls are braided open into loops, then keys, gems, thorns and hourglasses are
// placed where a wrong turn is most tempting (dead ends and far corners).
export const NORTH = 1, EAST = 2, SOUTH = 4, WEST = 8;
export const DIRS = [
  { dx: 0, dy: -1, wall: NORTH, opposite: SOUTH, name: "north" },
  { dx: 1, dy: 0, wall: EAST, opposite: WEST, name: "east" },
  { dx: 0, dy: 1, wall: SOUTH, opposite: NORTH, name: "south" },
  { dx: -1, dy: 0, wall: WEST, opposite: EAST, name: "west" },
];

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function generateMaze(cols, rows, braid, rng) {
  const walls = new Uint8Array(cols * rows).fill(15);
  const seen = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  seen[(rows - 1) * cols] = 1;
  while (stack.length > 0) {
    const cell = stack[stack.length - 1];
    const options = DIRS.filter((d) => {
      const nx = cell.x + d.dx, ny = cell.y + d.dy;
      return nx >= 0 && ny >= 0 && nx < cols && ny < rows && !seen[ny * cols + nx];
    });
    if (options.length === 0) { stack.pop(); continue; }
    const dir = options[Math.floor(rng() * options.length)];
    const nx = cell.x + dir.dx, ny = cell.y + dir.dy;
    walls[cell.y * cols + cell.x] &= ~dir.wall;
    walls[ny * cols + nx] &= ~dir.opposite;
    seen[ny * cols + nx] = 1;
    stack.push({ x: nx, y: ny });
  }
  // Braid: knock through a few extra walls so loops exist and a wisp can be dodged.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (rng() > braid) continue;
      const dir = DIRS[Math.floor(rng() * 4)];
      const nx = x + dir.dx, ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
      walls[y * cols + x] &= ~dir.wall;
      walls[ny * cols + nx] &= ~dir.opposite;
    }
  }
  return walls;
}

export function openNeighbours(maze, cols, rows, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if (maze[y * cols + x] & dir.wall) continue;
    const nx = x + dir.dx, ny = y + dir.dy;
    if (nx >= 0 && ny >= 0 && nx < cols && ny < rows) out.push({ x: nx, y: ny, dir });
  }
  return out;
}

export function canWalk(maze, cols, rows, x, y, dir) {
  if (maze[y * cols + x] & dir.wall) return false;
  const nx = x + dir.dx, ny = y + dir.dy;
  return nx >= 0 && ny >= 0 && nx < cols && ny < rows;
}

// Breadth-first distances from one cell; used to place the exit and the loot.
export function distanceField(maze, cols, rows, sx, sy) {
  const dist = new Int32Array(cols * rows).fill(-1);
  const queue = [{ x: sx, y: sy }];
  dist[sy * cols + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const next of openNeighbours(maze, cols, rows, cell.x, cell.y)) {
      if (dist[next.y * cols + next.x] === -1) {
        dist[next.y * cols + next.x] = dist[cell.y * cols + cell.x] + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

function shuffled(list, rng) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Build one depth: maze, start, exit (the farthest cell), and every pickup.
export function buildDepth(depth, seed) {
  const rng = makeRng(seed);
  const { cols, rows } = depth;
  const maze = generateMaze(cols, rows, depth.braid, rng);
  const start = { x: 0, y: rows - 1 };
  const fromStart = distanceField(maze, cols, rows, start.x, start.y);
  let exit = { x: cols - 1, y: 0 }, farthest = -1;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (fromStart[y * cols + x] > farthest) { farthest = fromStart[y * cols + x]; exit = { x, y }; }
    }
  }
  const taken = new Set([start.y * cols + start.x, exit.y * cols + exit.x]);
  const deadEnds = [], corners = [], anywhere = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const id = y * cols + x;
      if (taken.has(id) || fromStart[id] < 6) continue;
      anywhere.push({ x, y, d: fromStart[id] });
      const degree = openNeighbours(maze, cols, rows, x, y).length;
      if (degree === 1) deadEnds.push({ x, y, d: fromStart[id] });
      if (fromStart[id] > farthest * 0.55) corners.push({ x, y, d: fromStart[id] });
    }
  }
  const place = (pool, count, minGap) => {
    const picked = [];
    for (const cell of shuffled(pool, rng)) {
      if (picked.length >= count) break;
      const id = cell.y * cols + cell.x;
      if (taken.has(id)) continue;
      if (picked.some((p) => Math.abs(p.x - cell.x) + Math.abs(p.y - cell.y) < minGap)) continue;
      taken.add(id);
      picked.push({ x: cell.x, y: cell.y, taken: false });
    }
    return picked;
  };
  // Keys hide in dead ends: finding one means committing to a wrong-looking turn.
  let keys = place(deadEnds.concat(corners), depth.keys, 7);
  if (keys.length < depth.keys) keys = keys.concat(place(anywhere, depth.keys - keys.length, 4));
  const gems = place(anywhere, depth.gems, 3);
  const thorns = place(anywhere, depth.thorns, 4);
  const hourglasses = place(deadEnds.concat(anywhere), depth.hourglasses, 8);
  return { maze, cols, rows, start, exit, keys, gems, thorns, hourglasses, solutionLength: farthest };
}
