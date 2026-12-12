// Shortest-path walking for mouse and touch: click a corridor and the keeper
// walks there cell by cell. Also aims the compass hint and the wisps.
import { openNeighbours } from "./maze.js";

export function findPath(maze, cols, rows, sx, sy, tx, ty) {
  if (sx === tx && sy === ty) return [];
  const cameFrom = new Int32Array(cols * rows).fill(-2);
  cameFrom[sy * cols + sx] = -1;
  const queue = [{ x: sx, y: sy }];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    if (cell.x === tx && cell.y === ty) break;
    for (const next of openNeighbours(maze, cols, rows, cell.x, cell.y)) {
      if (cameFrom[next.y * cols + next.x] === -2) {
        cameFrom[next.y * cols + next.x] = cell.y * cols + cell.x;
        queue.push(next);
      }
    }
  }
  if (cameFrom[ty * cols + tx] === -2) return null;
  const path = [];
  let id = ty * cols + tx;
  while (id !== -1 && id !== sy * cols + sx) {
    path.push({ x: id % cols, y: Math.floor(id / cols) });
    id = cameFrom[id];
  }
  return path.reverse();
}

// The next cell on the way to the nearest goal the player still needs:
// an unclaimed key first, then the portal once every key is held.
export function compassTarget(level, playerCell, keysHeld) {
  const goals = keysHeld < level.keys.length
    ? level.keys.filter((k) => !k.taken)
    : [level.exit];
  let best = null;
  for (const goal of goals) {
    const path = findPath(level.maze, level.cols, level.rows, playerCell.x, playerCell.y, goal.x, goal.y);
    if (path && path.length > 0 && (!best || path.length < best.length)) best = path;
  }
  return best;
}
