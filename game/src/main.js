// Lanternfall: carry a lantern through five sunken mazes. Every depth hides its
// brass keys in dead ends, locks the golden portal until they are found, and
// sends wisps drifting through the corridors to steal your time.
import { DEPTHS, formatTime, formatPar, scoreRun } from "./levels.js";
import { buildDepth, canWalk, DIRS, makeRng } from "./maze.js";
import { findPath, compassTarget } from "./pathfind.js";
import { drawBoard, drawMinimap, boardGeometry } from "./render.js";
import { attachInput } from "./input.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const board = document.getElementById("board");
const boardCtx = board.getContext("2d");
const minimapCtx = document.getElementById("minimap").getContext("2d");
const el = (id) => document.getElementById(id);

const game = {
  state: "menu", depthIndex: 0, depth: DEPTHS[0], level: null,
  player: null, wisps: [], explored: new Set(), visited: new Set(),
  keysHeld: 0, gemsHeld: 0, steps: 0, elapsed: 0, score: 0,
  stamina: 100, compass: null, compassUntil: 0, flash: 0,
  totalScore: 0, totalTime: 0, totalSteps: 0, shotTime: null,
  steerDir: null, walkPath: [], toastUntil: 0, penaltyFlashUntil: 0,
};

function resetPickups(level) {
  for (const list of [level.keys, level.gems, level.hourglasses]) {
    for (const item of list) item.taken = false;
  }
  for (const thorn of level.thorns) thorn.sprung = false;
}

function spawnWisps(level, count, rng) {
  const wisps = [];
  for (let i = 0; i < count; i++) {
    const x = Math.floor(level.cols * (0.45 + rng() * 0.5));
    const y = Math.floor(rng() * level.rows * 0.7);
    wisps.push({
      x, y, cellX: x, cellY: y, target: null, phase: rng() * 6.28,
      speed: 2.1 + game.depthIndex * 0.22 + rng() * 0.3, cooldownUntil: 0,
    });
  }
  return wisps;
}

function loadDepth(index, seed) {
  game.depthIndex = index;
  game.depth = DEPTHS[index];
  game.level = buildDepth(game.depth, seed);
  resetPickups(game.level);
  const start = game.level.start;
  game.player = {
    x: start.x, y: start.y, cellX: start.x, cellY: start.y,
    target: null, dir: null, faceX: 1, moving: false,
    dashUntil: 0, slowUntil: 0, stunUntil: 0,
  };
  game.wisps = spawnWisps(game.level, game.depth.wisps, makeRng(seed ^ 0x9e3779b9));
  game.explored = new Set();
  game.visited = new Set([start.y * game.level.cols + start.x]);
  game.keysHeld = 0; game.gemsHeld = 0; game.steps = 0;
  game.elapsed = 0; game.score = 0; game.stamina = 100;
  game.compass = null; game.walkPath = []; game.steerDir = null; game.flash = 0;
  revealAround(start.x, start.y);
  updateDepthBanner();
  updateHud(true);
}

function revealAround(cx, cy) {
  const { level } = game;
  for (let y = cy - 3; y <= cy + 3; y++) {
    for (let x = cx - 3; x <= cx + 3; x++) {
      if (x < 0 || y < 0 || x >= level.cols || y >= level.rows) continue;
      if (Math.hypot(x - cx, y - cy) <= 2.6) game.explored.add(y * level.cols + x);
    }
  }
}

function showToast(text, seconds = 2.2) {
  const toast = el("toast");
  toast.textContent = text;
  toast.classList.remove("hidden");
  game.toastUntil = performance.now() / 1000 + seconds;
}

function addPenalty(seconds, message) {
  game.elapsed += seconds;
  game.penaltyFlashUntil = performance.now() / 1000 + 0.9;
  if (message) showToast(message);
}

function showOverlay(title, body, stats, buttonText, onButton) {
  el("overlay-title").textContent = title;
  el("overlay-body").textContent = body;
  el("overlay-stats").innerHTML = stats
    .map(([label, value]) => "<div><label>" + label + "</label><strong>" + value + "</strong></div>")
    .join("");
  const button = el("overlay-button");
  button.textContent = buttonText;
  button.onclick = onButton;
  el("overlay").classList.remove("hidden");
  game.overlayAction = onButton;
}

function hideOverlay() { el("overlay").classList.add("hidden"); }

function startRun() {
  game.totalScore = 0; game.totalTime = 0; game.totalSteps = 0;
  loadDepth(0, (Date.now() % 2147483647) || 7);
  hideOverlay();
  game.state = "playing";
  showToast("Depth 1 — find the brass key!", 2.6);
}

function beginDepth(index) {
  loadDepth(index, (Date.now() % 2147483647) + index * 7919);
  hideOverlay();
  game.state = "playing";
  showToast("Depth " + (index + 1) + " — " + game.depth.name, 2.6);
}

function finishDepth() {
  game.state = "won";
  sfx.win();
  const score = scoreRun(game.depth, game.elapsed, game.steps, game.gemsHeld, game.level.solutionLength);
  game.totalScore += score;
  game.totalTime += game.elapsed;
  game.totalSteps += game.steps;
  const last = game.depthIndex >= DEPTHS.length - 1;
  const stats = [
    ["Time", formatTime(game.elapsed)],
    ["Steps", String(game.steps)],
    ["Gems", game.gemsHeld + " / " + game.level.gems.length],
    ["Score", score.toLocaleString("en-US")],
  ];
  if (last) {
    showOverlay(
      "You escaped the Sunken Maze!",
      "Five depths, every key found, every wisp dodged. The lantern is yours now, keeper.",
      stats.concat([["Total score", game.totalScore.toLocaleString("en-US")], ["Total time", formatTime(game.totalTime)]]),
      "Play again",
      startRun,
    );
  } else {
    showOverlay(
      "Depth " + (game.depthIndex + 1) + " cleared!",
      "The portal folds shut behind you. Below, " + DEPTHS[game.depthIndex + 1].name +
        " waits — larger, darker, and hungrier for your seconds.",
      stats,
      "Descend to depth " + (game.depthIndex + 2),
      () => beginDepth(game.depthIndex + 1),
    );
  }
}

function enterCell(x, y) {
  const { level } = game;
  game.steps++;
  game.visited.add(y * level.cols + x);
  revealAround(x, y);
  sfx.step();
  for (const gem of level.gems) {
    if (!gem.taken && gem.x === x && gem.y === y) {
      gem.taken = true; game.gemsHeld++; sfx.gem();
      showToast("Gem! +" + (game.gemsHeld * 150) + " in gems", 1.2);
    }
  }
  for (const key of level.keys) {
    if (!key.taken && key.x === x && key.y === y) {
      key.taken = true; game.keysHeld++; sfx.key();
      if (game.keysHeld >= level.keys.length) {
        sfx.unlock();
        showToast("All keys found — the EXIT portal is open!", 3);
      } else {
        showToast("Brass key " + game.keysHeld + " of " + level.keys.length + " — keep searching!", 2.4);
      }
    }
  }
  for (const glass of level.hourglasses) {
    if (!glass.taken && glass.x === x && glass.y === y) {
      glass.taken = true;
      game.elapsed = Math.max(0, game.elapsed - 5);
      sfx.hourglass();
      showToast("Hourglass — 5 seconds back!", 1.8);
    }
  }
  for (const thorn of level.thorns) {
    if (!thorn.sprung && thorn.x === x && thorn.y === y) {
      thorn.sprung = true;
      game.player.slowUntil = performance.now() / 1000 + 1.6;
      sfx.thorn();
      addPenalty(3, "Thorns! +3 seconds and slowed");
    }
  }
  if (x === level.exit.x && y === level.exit.y) {
    if (game.keysHeld >= level.keys.length) finishDepth();
    else {
      sfx.bump();
      showToast("The portal is locked — " + (level.keys.length - game.keysHeld) + " brass key(s) still hidden", 2.6);
    }
  }
  updateHud(true);
}

function nextPlayerTarget() {
  const p = game.player;
  const { level } = game;
  while (game.walkPath.length > 0) {
    const next = game.walkPath[0];
    if (Math.abs(next.x - p.cellX) + Math.abs(next.y - p.cellY) !== 1) { game.walkPath = []; break; }
    game.walkPath.shift();
    return next;
  }
  const wanted = [game.steerDir, p.dir];
  for (const dir of wanted) {
    if (dir && canWalk(level.maze, level.cols, level.rows, p.cellX, p.cellY, dir)) {
      p.dir = dir;
      if (dir.dx !== 0) p.faceX = dir.dx;
      return { x: p.cellX + dir.dx, y: p.cellY + dir.dy };
    }
  }
  return null;
}

function updatePlayer(dt, now) {
  const p = game.player;
  if (now < p.stunUntil) { p.moving = false; return; }
  if (!p.target) p.target = nextPlayerTarget();
  p.moving = Boolean(p.target);
  if (!p.target) return;
  const dashing = now < p.dashUntil && game.stamina > 0;
  if (dashing) game.stamina = Math.max(0, game.stamina - dt * 55);
  let speed = 6.4;
  if (dashing) speed *= 1.8;
  if (now < p.slowUntil) speed *= 0.45;
  const dx = p.target.x - p.x, dy = p.target.y - p.y;
  const dist = Math.hypot(dx, dy);
  const step = speed * dt;
  if (dx !== 0) p.faceX = Math.sign(dx);
  if (step >= dist) {
    p.x = p.target.x; p.y = p.target.y;
    p.cellX = p.target.x; p.cellY = p.target.y;
    p.target = null;
    enterCell(p.cellX, p.cellY);
    if (game.state === "playing") p.target = nextPlayerTarget();
  } else {
    p.x += (dx / dist) * step;
    p.y += (dy / dist) * step;
  }
}

function updateWisps(dt, now) {
  const { level } = game;
  for (const wisp of game.wisps) {
    if (!wisp.target) {
      const options = DIRS.filter((d) => canWalk(level.maze, level.cols, level.rows, wisp.cellX, wisp.cellY, d));
      let choice = options[Math.floor(Math.random() * options.length)];
      // A wisp that can see the keeper drifts toward the lantern light.
      const chase = findPath(level.maze, level.cols, level.rows, wisp.cellX, wisp.cellY, game.player.cellX, game.player.cellY);
      if (chase && chase.length > 0 && chase.length <= 7 && Math.random() < 0.72) {
        wisp.target = chase[0];
        continue;
      }
      if (choice) wisp.target = { x: wisp.cellX + choice.dx, y: wisp.cellY + choice.dy };
    }
    if (!wisp.target) continue;
    const dx = wisp.target.x - wisp.x, dy = wisp.target.y - wisp.y;
    const dist = Math.hypot(dx, dy);
    const step = wisp.speed * dt;
    if (step >= dist) {
      wisp.x = wisp.target.x; wisp.y = wisp.target.y;
      wisp.cellX = wisp.target.x; wisp.cellY = wisp.target.y;
      wisp.target = null;
    } else {
      wisp.x += (dx / dist) * step;
      wisp.y += (dy / dist) * step;
    }
    const near = Math.hypot(wisp.x - game.player.x, wisp.y - game.player.y);
    if (near < 0.55 && now > wisp.cooldownUntil && game.state === "playing") {
      wisp.cooldownUntil = now + 4;
      game.player.stunUntil = now + 0.7;
      game.flash = 1;
      sfx.wisp();
      addPenalty(8, "A wisp stole 8 seconds!");
      const far = level.keys.find((k) => !k.taken) || level.exit;
      wisp.x = wisp.cellX = Math.max(0, Math.min(level.cols - 1, far.x + 2));
      wisp.y = wisp.cellY = Math.max(0, Math.min(level.rows - 1, far.y + 2));
      wisp.target = null;
    }
  }
}

function updateDepthBanner() {
  el("depth-label").textContent = "DEPTH " + (game.depthIndex + 1) + " OF " + DEPTHS.length;
  el("depth-name").textContent = game.depth.name;
  el("depth-dots").innerHTML = DEPTHS.map((_, i) =>
    "<i class=\"" + (i < game.depthIndex ? "done" : i === game.depthIndex ? "now" : "") + "\"></i>").join("");
  el("par-label").textContent = "par " + formatPar(game.depth.par);
}

function updateHud(force) {
  const { level } = game;
  el("timer").textContent = formatTime(game.elapsed);
  el("timer").className = performance.now() / 1000 < game.penaltyFlashUntil ? "penalty" : "";
  el("stat-steps").textContent = game.steps;
  el("stat-keys").textContent = game.keysHeld + " / " + level.keys.length;
  el("stat-gems").textContent = game.gemsHeld + " / " + level.gems.length;
  game.score = game.gemsHeld * 150 + Math.max(0, Math.round((game.depth.par - game.elapsed) * 12));
  el("stat-score").textContent = game.score.toLocaleString("en-US");
  el("stamina-fill").style.width = game.stamina.toFixed(0) + "%";
  const pct = Math.round((game.explored.size / (level.cols * level.rows)) * 100);
  el("map-pct").textContent = pct + "% explored";
  if (force) {
    el("objective").textContent = game.keysHeld >= level.keys.length
      ? "Portal open — reach the golden EXIT!"
      : "Find " + level.keys.length + " brass key" + (level.keys.length > 1 ? "s" : "") +
        " (" + game.keysHeld + " held), then reach the golden EXIT portal.";
  }
}

function useCompass() {
  if (game.state !== "playing") return;
  const path = compassTarget(game.level, { x: game.player.cellX, y: game.player.cellY }, game.keysHeld);
  if (!path) return;
  game.compass = path;
  game.compassUntil = performance.now() / 1000 + 4;
  addPenalty(5, "Compass lit — +5 seconds");
  sfx.hourglass();
}

function useDash() {
  if (game.state !== "playing" || game.stamina < 18) return;
  game.player.dashUntil = performance.now() / 1000 + 0.5;
  sfx.dash();
}

function togglePause() {
  if (game.state === "playing") {
    game.state = "paused";
    showOverlay("Paused", "The lantern waits. The wisps, politely, wait too.",
      [["Time", formatTime(game.elapsed)], ["Steps", String(game.steps)]],
      "Keep exploring",
      () => { hideOverlay(); game.state = "playing"; });
  } else if (game.state === "paused") {
    hideOverlay();
    game.state = "playing";
  }
}

function restartDepth() {
  if (game.state === "menu" || game.state === "shot") return;
  const index = game.depthIndex;
  loadDepth(index, (Date.now() % 2147483647) + index * 104729);
  hideOverlay();
  game.state = "playing";
  showToast("A fresh maze unfolds…", 1.8);
}

attachInput(board, {
  onSteer(dir) {
    if (game.state !== "playing") return;
    game.steerDir = dir;
    if (dir) {
      game.walkPath = [];
      const p = game.player;
      if (p.target && dir.dx === p.cellX - p.target.x && dir.dy === p.cellY - p.target.y) {
        const back = { x: p.cellX, y: p.cellY };
        p.cellX = p.target.x; p.cellY = p.target.y;
        p.target = back;
      }
      if (dir.dx !== 0) p.faceX = dir.dx;
    }
  },
  onSwipe(dir) {
    if (game.state !== "playing") return;
    game.steerDir = dir;
    game.walkPath = [];
    setTimeout(() => { if (game.steerDir === dir) game.steerDir = null; }, 420);
  },
  onWalkTo(cell) {
    if (game.state !== "playing") return;
    const from = game.player.target || { x: game.player.cellX, y: game.player.cellY };
    const path = findPath(game.level.maze, game.level.cols, game.level.rows, from.x, from.y, cell.x, cell.y);
    if (path) {
      game.walkPath = path;
      game.steerDir = null;
    }
  },
  cellAt(px, py) {
    const geo = boardGeometry(board, game.level);
    const x = Math.floor((px - geo.ox) / geo.cell);
    const y = Math.floor((py - geo.oy) / geo.cell);
    if (x < 0 || y < 0 || x >= game.level.cols || y >= game.level.rows) return null;
    return { x, y };
  },
  onDash: useDash,
  onCompass: useCompass,
  onPause: togglePause,
  onRestart: restartDepth,
  onSound() {
    setMuted(!isMuted());
    showToast(isMuted() ? "Sound off" : "Sound on", 1.2);
  },
  onConfirm() {
    if (game.state !== "playing" && game.overlayAction) game.overlayAction();
  },
});

el("btn-hint").addEventListener("click", useCompass);
el("btn-dash").addEventListener("click", useDash);
el("btn-pause").addEventListener("click", togglePause);
el("btn-restart").addEventListener("click", restartDepth);
el("btn-sound").addEventListener("click", () => {
  setMuted(!isMuted());
  showToast(isMuted() ? "Sound off" : "Sound on", 1.2);
});

// Deterministic staged scenes for the entry screenshots: real renders of this
// same game, frozen mid-run so the maze, map, timer and portal all read at once.
function stageShot(kind) {
  const setups = {
    cover: { depth: 1, seed: 20261212, fraction: 0.58, keys: 1, gems: 5, elapsed: 83.4, steps: 148 },
    deep: { depth: 3, seed: 987654, fraction: 0.42, keys: 2, gems: 8, elapsed: 141.7, steps: 236 },
    win: { depth: 1, seed: 20261212, fraction: 0.97, keys: 2, gems: 9, elapsed: 96.2, steps: 187 },
    start: { depth: 0, seed: 424242, fraction: 0.05, keys: 0, gems: 0, elapsed: 0, steps: 0 },
  };
  const setup = setups[kind] || setups.cover;
  loadDepth(setup.depth, setup.seed);
  const { level } = game;
  const route = findPath(level.maze, level.cols, level.rows, level.start.x, level.start.y, level.exit.x, level.exit.y) || [];
  const walked = Math.max(1, Math.floor(route.length * setup.fraction));
  game.visited = new Set([level.start.y * level.cols + level.start.x]);
  game.explored = new Set();
  const trail = [{ x: level.start.x, y: level.start.y }].concat(route.slice(0, walked));
  for (const cell of trail) {
    game.visited.add(cell.y * level.cols + cell.x);
    revealAround(cell.x, cell.y);
  }
  // A couple of tempting wrong turns explored, as a real run would show.
  const rng = makeRng(setup.seed ^ 0x51ab);
  for (let i = 4; i < trail.length; i += 9) {
    let cell = trail[i];
    for (let step = 0; step < 5; step++) {
      const options = DIRS.filter((d) => canWalk(level.maze, level.cols, level.rows, cell.x, cell.y, d));
      if (options.length === 0) break;
      const dir = options[Math.floor(rng() * options.length)];
      cell = { x: cell.x + dir.dx, y: cell.y + dir.dy };
      game.visited.add(cell.y * level.cols + cell.x);
      revealAround(cell.x, cell.y);
    }
  }
  const here = trail[trail.length - 1];
  game.player.x = game.player.cellX = here.x;
  game.player.y = game.player.cellY = here.y;
  game.player.faceX = 1;
  game.keysHeld = Math.min(setup.keys, level.keys.length);
  level.keys.forEach((key, i) => { key.taken = i < game.keysHeld; });
  game.gemsHeld = Math.min(setup.gems, level.gems.length);
  level.gems.forEach((gem, i) => { gem.taken = i < game.gemsHeld; });
  game.elapsed = setup.elapsed;
  game.steps = setup.steps;
  game.stamina = 72;
  game.compass = compassTarget(level, here, game.keysHeld);
  const ahead = route[Math.min(route.length - 1, walked + 6)] || level.exit;
  const behind = route[Math.max(0, walked - 12)] || level.start;
  const spots = [ahead, behind, level.exit];
  game.wisps.forEach((wisp, i) => {
    const spot = spots[i % spots.length];
    wisp.x = wisp.cellX = spot.x;
    wisp.y = wisp.cellY = spot.y;
    wisp.target = null;
  });
  game.state = "shot";
  game.shotTime = 2.35;
  updateHud(true);
  if (kind === "win") {
    game.keysHeld = level.keys.length;
    level.keys.forEach((key) => { key.taken = true; });
    updateHud(true);
    showOverlay(
      "Depth 2 cleared!",
      "The portal folds shut behind you. Below, The Thorn Vaults wait — larger, darker, and hungrier for your seconds.",
      [["Time", formatTime(game.elapsed)], ["Steps", String(game.steps)],
       ["Gems", game.gemsHeld + " / " + level.gems.length],
       ["Score", scoreRun(game.depth, game.elapsed, game.steps, game.gemsHeld, level.solutionLength).toLocaleString("en-US")]],
      "Descend to depth 3",
      () => {},
    );
  } else if (kind === "start") {
    showOverlay(
      "Lanternfall",
      "Five sunken mazes, one lantern. Find the brass keys hidden in the dead ends, " +
        "open the golden EXIT portal, and outrun the wisps that steal your seconds. " +
        "Your map fills in as you explore — every wrong turn is drawn, and counted.",
      [["Depths", "5"], ["Keys to find", "9"], ["Wisps", "hungry"]],
      "Begin the descent",
      () => {},
    );
  } else {
    hideOverlay();
    showToast(game.keysHeld >= level.keys.length ? "Portal open — reach the EXIT!" : "Brass key found — one more hidden below", 99);
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) {
  stageShot(shot);
} else {
  loadDepth(0, 20261212);
  game.state = "menu";
  showOverlay(
    "Lanternfall",
    "Five sunken mazes, one lantern. Find the brass keys hidden in the dead ends, " +
      "open the golden EXIT portal, and outrun the wisps that steal your seconds. " +
      "Your map fills in as you explore — every wrong turn is drawn, and counted.",
    [["Depths", "5"], ["Keys to find", "9"], ["Wisps", "hungry"]],
    "Begin the descent",
    startRun,
  );
}

let lastFrame = performance.now();
function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  if (game.state === "playing") {
    game.elapsed += dt;
    game.stamina = Math.min(100, game.stamina + dt * 16);
    if (game.compass && now > game.compassUntil) game.compass = null;
    updatePlayer(dt, now);
    updateWisps(dt, now);
    updateHud(false);
  }
  if (game.flash > 0) game.flash = Math.max(0, game.flash - dt * 1.6);
  if (game.state !== "shot" && now > game.toastUntil) el("toast").classList.add("hidden");
  const t = game.state === "shot" ? game.shotTime : now;
  drawBoard(boardCtx, game, t);
  drawMinimap(minimapCtx, game, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
