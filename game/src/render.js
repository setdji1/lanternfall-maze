// Drawing the Sunken Maze: mossy stone walls on an ink-dark floor, the keeper's
// lantern glow, a golden exit portal with a light beam, and a sidebar minimap
// that fills in cell by cell as the maze is explored.
import { NORTH, EAST, SOUTH, WEST } from "./maze.js";

export function boardGeometry(canvas, level) {
  const pad = 26;
  const cell = Math.min((canvas.width - pad * 2) / level.cols, (canvas.height - pad * 2) / level.rows);
  const w = cell * level.cols, h = cell * level.rows;
  return { cell, ox: (canvas.width - w) / 2, oy: (canvas.height - h) / 2, w, h };
}

function cellHash(x, y) {
  let n = (x * 374761393 + y * 668265263) >>> 0;
  n = (n ^ (n >> 13)) >>> 0;
  return ((n * 1274126177) >>> 0) / 4294967296;
}

function drawFloor(ctx, game, geo) {
  const { level } = game;
  ctx.fillStyle = "#0a0f22";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      const shade = cellHash(x, y);
      const explored = game.explored.has(y * level.cols + x);
      ctx.fillStyle = explored
        ? (shade > 0.5 ? "#2b3766" : "#27325e")
        : (shade > 0.5 ? "#161d3a" : "#141b36");
      ctx.fillRect(px, py, geo.cell + 0.5, geo.cell + 0.5);
      if (shade > 0.86) {
        ctx.fillStyle = "rgba(140,170,255,0.10)";
        ctx.beginPath();
        ctx.arc(px + geo.cell * (0.25 + shade * 0.5), py + geo.cell * 0.7, geo.cell * 0.07, 0, 7);
        ctx.fill();
      }
    }
  }
  // The chalk trail of everywhere the keeper has actually walked.
  ctx.fillStyle = "rgba(255,190,90,0.5)";
  for (const id of game.visited) {
    const x = id % level.cols, y = Math.floor(id / level.cols);
    ctx.beginPath();
    ctx.arc(geo.ox + (x + 0.5) * geo.cell, geo.oy + (y + 0.5) * geo.cell, Math.max(1.6, geo.cell * 0.09), 0, 7);
    ctx.fill();
  }
}

function drawWalls(ctx, game, geo) {
  const { level } = game;
  const thick = Math.max(4, geo.cell * 0.24);
  ctx.lineCap = "round";
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const walls = level.maze[y * level.cols + x];
      const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
      const segments = [];
      if (walls & NORTH) segments.push([px, py, px + geo.cell, py]);
      if (walls & WEST) segments.push([px, py, px, py + geo.cell]);
      if (y === level.rows - 1 && (walls & SOUTH)) segments.push([px, py + geo.cell, px + geo.cell, py + geo.cell]);
      if (x === level.cols - 1 && (walls & EAST)) segments.push([px + geo.cell, py, px + geo.cell, py + geo.cell]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = "#0d1330";
        ctx.lineWidth = thick + 3;
        ctx.beginPath(); ctx.moveTo(x1, y1 + 2); ctx.lineTo(x2, y2 + 2); ctx.stroke();
        ctx.strokeStyle = "#4b5da3";
        ctx.lineWidth = thick;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.strokeStyle = "#7d92d8";
        ctx.lineWidth = Math.max(1.6, thick * 0.34);
        ctx.beginPath(); ctx.moveTo(x1, y1 - thick * 0.22); ctx.lineTo(x2, y2 - thick * 0.22); ctx.stroke();
        if (cellHash(x * 3 + Math.round(x1), y * 5 + Math.round(y1)) > 0.72) {
          ctx.fillStyle = "rgba(84,214,160,0.75)";
          ctx.beginPath();
          ctx.arc((x1 + x2) / 2, (y1 + y2) / 2 - thick * 0.3, thick * 0.34, 0, 7);
          ctx.fill();
        }
      }
    }
  }
  ctx.strokeStyle = "#8fa5e8";
  ctx.lineWidth = 3;
  ctx.strokeRect(geo.ox - 3, geo.oy - 3, geo.w + 6, geo.h + 6);
}

function drawKey(ctx, cx, cy, r, t) {
  const bob = Math.sin(t * 3 + cx) * r * 0.12;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(-0.6);
  ctx.strokeStyle = "#ffc94d";
  ctx.lineWidth = r * 0.34;
  ctx.beginPath(); ctx.arc(-r * 0.45, 0, r * 0.42, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 0.05, 0); ctx.lineTo(r * 0.85, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * 0.55, 0); ctx.lineTo(r * 0.55, r * 0.45); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * 0.85, 0); ctx.lineTo(r * 0.85, r * 0.55); ctx.stroke();
  ctx.restore();
}

function drawGem(ctx, cx, cy, r, hue, t) {
  const bob = Math.sin(t * 2.4 + cx * 0.7 + cy) * r * 0.16;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.fillStyle = hue;
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, -r * 0.15); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, -r * 0.15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.36, -r * 0.15); ctx.lineTo(-r * 0.36, -r * 0.15); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPickups(ctx, game, geo, t) {
  const { level } = game;
  const at = (cell) => [geo.ox + (cell.x + 0.5) * geo.cell, geo.oy + (cell.y + 0.5) * geo.cell];
  for (const thorn of level.thorns) {
    const [cx, cy] = at(thorn);
    ctx.strokeStyle = "#ff6b9d";
    ctx.lineWidth = Math.max(1.6, geo.cell * 0.09);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + cellHash(thorn.x, thorn.y) * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy + geo.cell * 0.3);
      ctx.quadraticCurveTo(cx + Math.cos(a) * geo.cell * 0.34, cy, cx + Math.cos(a) * geo.cell * 0.42, cy - geo.cell * 0.34);
      ctx.stroke();
    }
  }
  const gemHues = ["#37e0c8", "#6bc5ff", "#ff8fd0", "#b78cff"];
  level.gems.forEach((gem, i) => {
    if (gem.taken) return;
    const [cx, cy] = at(gem);
    drawGem(ctx, cx, cy, geo.cell * 0.3, gemHues[i % gemHues.length], t);
  });
  for (const glass of level.hourglasses) {
    if (glass.taken) continue;
    const [cx, cy] = at(glass);
    const r = geo.cell * 0.3;
    ctx.fillStyle = "#aef3e6";
    ctx.strokeStyle = "#37e0c8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r); ctx.lineTo(cx + r, cy + r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  for (const key of level.keys) {
    if (key.taken) continue;
    const [cx, cy] = at(key);
    const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, geo.cell * 0.85);
    glow.addColorStop(0, "rgba(255,201,77,0.5)");
    glow.addColorStop(1, "rgba(255,201,77,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(cx - geo.cell, cy - geo.cell, geo.cell * 2, geo.cell * 2);
    drawKey(ctx, cx, cy, geo.cell * 0.42, t);
  }
}

function drawExitPortal(ctx, game, geo, t) {
  const { level } = game;
  const cx = geo.ox + (level.exit.x + 0.5) * geo.cell;
  const cy = geo.oy + (level.exit.y + 0.5) * geo.cell;
  const unlocked = game.keysHeld >= level.keys.length;
  const beam = ctx.createLinearGradient(cx, geo.oy - 30, cx, cy);
  beam.addColorStop(0, "rgba(255,220,120,0)");
  beam.addColorStop(1, unlocked ? "rgba(255,220,120,0.55)" : "rgba(255,220,120,0.28)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - geo.cell * 0.16, cy);
  ctx.lineTo(cx - geo.cell * 0.55, geo.oy - 34);
  ctx.lineTo(cx + geo.cell * 0.55, geo.oy - 34);
  ctx.lineTo(cx + geo.cell * 0.16, cy);
  ctx.closePath(); ctx.fill();
  const pulse = 1 + Math.sin(t * 3.2) * 0.07;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = unlocked ? "#ffe9b0" : "#c9a24d";
  ctx.lineWidth = Math.max(3, geo.cell * 0.16);
  ctx.beginPath(); ctx.arc(0, geo.cell * 0.08, geo.cell * 0.42, Math.PI, 0); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-geo.cell * 0.42, geo.cell * 0.08); ctx.lineTo(-geo.cell * 0.42, geo.cell * 0.46);
  ctx.moveTo(geo.cell * 0.42, geo.cell * 0.08); ctx.lineTo(geo.cell * 0.42, geo.cell * 0.46);
  ctx.stroke();
  const inner = ctx.createRadialGradient(0, 0, 1, 0, 0, geo.cell * 0.42);
  inner.addColorStop(0, unlocked ? "rgba(255,246,200,0.95)" : "rgba(255,214,110,0.55)");
  inner.addColorStop(1, "rgba(255,150,40,0.08)");
  ctx.fillStyle = inner;
  ctx.beginPath(); ctx.arc(0, geo.cell * 0.06, geo.cell * 0.38, 0, 7); ctx.fill();
  ctx.restore();
  ctx.font = "700 " + Math.max(11, geo.cell * 0.42) + "px Trebuchet MS, sans-serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "#0b1020";
  const label = unlocked ? "EXIT" : "EXIT " + game.keysHeld + "/" + level.keys.length;
  const tw = ctx.measureText(label).width + 14;
  const ly = Math.max(geo.oy + 16, cy - geo.cell * 0.78);
  const lx = Math.max(geo.ox + tw / 2, Math.min(geo.ox + geo.w - tw / 2, cx));
  ctx.fillStyle = "rgba(255,201,77,0.95)";
  ctx.beginPath(); ctx.roundRect(lx - tw / 2, ly - 11, tw, 21, 10); ctx.fill();
  ctx.fillStyle = "#3a2204";
  ctx.fillText(label, lx, ly + 4);
}

function drawWisp(ctx, wisp, geo, t) {
  const cx = geo.ox + (wisp.x + 0.5) * geo.cell;
  const cy = geo.oy + (wisp.y + 0.5) * geo.cell + Math.sin(t * 4 + wisp.phase) * geo.cell * 0.08;
  const r = geo.cell * 0.34;
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 2.4);
  glow.addColorStop(0, "rgba(183,140,255,0.55)");
  glow.addColorStop(1, "rgba(183,140,255,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
  ctx.fillStyle = "#cdb2ff";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.15, r, Math.PI, 0);
  ctx.lineTo(cx + r, cy + r * 0.85);
  for (let i = 0; i < 3; i++) {
    ctx.quadraticCurveTo(cx + r - (i * 2 + 1) * r / 3, cy + r * 0.45, cx + r - (i * 2 + 2) * r / 3, cy + r * 0.85);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2a1650";
  ctx.beginPath(); ctx.arc(cx - r * 0.36, cy - r * 0.2, r * 0.16, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.36, cy - r * 0.2, r * 0.16, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.28, r * 0.18, r * 0.26, 0, 0, 7); ctx.fill();
}

function drawKeeper(ctx, game, geo, t) {
  const p = game.player;
  const cx = geo.ox + (p.x + 0.5) * geo.cell;
  const cy = geo.oy + (p.y + 0.5) * geo.cell;
  const glowR = geo.cell * (3.1 - game.depth.darkness * 1.1);
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, glowR);
  glow.addColorStop(0, "rgba(255,214,120,0.42)");
  glow.addColorStop(0.55, "rgba(255,170,70,0.16)");
  glow.addColorStop(1, "rgba(255,150,50,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - glowR, cy - glowR, glowR * 2, glowR * 2);
  const bob = p.moving ? Math.abs(Math.sin(t * 11)) * geo.cell * 0.07 : Math.sin(t * 2) * geo.cell * 0.02;
  const r = geo.cell * 0.36;
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.05, r * 0.95, r * 0.32, 0, 0, 7); ctx.fill();
  // Cloak, hood and face: the lantern keeper.
  ctx.fillStyle = "#e4572e";
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.25 - bob);
  ctx.quadraticCurveTo(cx + r * 1.05, cy - r * 0.2 - bob, cx + r * 0.9, cy + r * 1.05);
  ctx.quadraticCurveTo(cx, cy + r * 0.72, cx - r * 0.9, cy + r * 1.05);
  ctx.quadraticCurveTo(cx - r * 1.05, cy - r * 0.2 - bob, cx, cy - r * 1.25 - bob);
  ctx.fill();
  ctx.fillStyle = "#ffd9a8";
  ctx.beginPath(); ctx.arc(cx + p.faceX * r * 0.16, cy - r * 0.52 - bob, r * 0.52, 0, 7); ctx.fill();
  ctx.fillStyle = "#8f2f16";
  ctx.beginPath(); ctx.arc(cx, cy - r * 0.66 - bob, r * 0.66, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillStyle = "#2b1a10";
  ctx.beginPath(); ctx.arc(cx - r * 0.2 + p.faceX * r * 0.16, cy - r * 0.5 - bob, r * 0.09, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + r * 0.2 + p.faceX * r * 0.16, cy - r * 0.5 - bob, r * 0.09, 0, 7); ctx.fill();
  // The lantern itself, swung ahead of the keeper.
  const lx = cx + (p.faceX || 0.8) * r * 1.25;
  const ly = cy + r * 0.25 - bob + Math.sin(t * 5) * r * 0.08;
  ctx.strokeStyle = "#5b3410";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx + r * 0.5, cy + r * 0.1 - bob); ctx.lineTo(lx, ly - r * 0.42); ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.strokeStyle = "#8a5a16";
  ctx.beginPath(); ctx.roundRect(lx - r * 0.34, ly - r * 0.42, r * 0.68, r * 0.84, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffb03a";
  ctx.beginPath(); ctx.arc(lx, ly, r * 0.2, 0, 7); ctx.fill();
}

function drawCompass(ctx, game, geo, t) {
  if (!game.compass || game.compass.length === 0) return;
  ctx.fillStyle = "rgba(55,224,200,0.9)";
  game.compass.slice(0, 9).forEach((cell, i) => {
    const cx = geo.ox + (cell.x + 0.5) * geo.cell;
    const cy = geo.oy + (cell.y + 0.5) * geo.cell;
    const r = geo.cell * (0.2 - i * 0.012) * (1 + Math.sin(t * 6 - i) * 0.18);
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(2, r), 0, 7); ctx.fill();
  });
}

function drawDarkness(ctx, game, geo) {
  const p = game.player;
  const cx = geo.ox + (p.x + 0.5) * geo.cell;
  const cy = geo.oy + (p.y + 0.5) * geo.cell;
  const inner = geo.cell * (6.4 - game.depth.darkness * 2.6);
  const outer = geo.cell * (11 - game.depth.darkness * 3);
  const shade = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
  shade.addColorStop(0, "rgba(3,5,14,0)");
  shade.addColorStop(1, "rgba(3,5,14," + (0.34 + game.depth.darkness * 0.4).toFixed(2) + ")");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
}

export function drawBoard(ctx, game, t) {
  const geo = boardGeometry(ctx.canvas, game.level);
  drawFloor(ctx, game, geo);
  drawPickups(ctx, game, geo, t);
  drawWalls(ctx, game, geo);
  drawExitPortal(ctx, game, geo, t);
  drawCompass(ctx, game, geo, t);
  for (const wisp of game.wisps) drawWisp(ctx, wisp, geo, t);
  drawKeeper(ctx, game, geo, t);
  drawDarkness(ctx, game, geo);
  if (game.flash > 0) {
    ctx.fillStyle = "rgba(255,90,140," + (game.flash * 0.22).toFixed(3) + ")";
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  return geo;
}

// The minimap: dark until explored, then corridors, loot and the portal appear.
export function drawMinimap(ctx, game, t) {
  const { level } = game;
  const pad = 8;
  const cell = Math.min((ctx.canvas.width - pad * 2) / level.cols, (ctx.canvas.height - pad * 2) / level.rows);
  const ox = (ctx.canvas.width - cell * level.cols) / 2;
  const oy = (ctx.canvas.height - cell * level.rows) / 2;
  ctx.fillStyle = "#070b18";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < level.rows; y++) {
    for (let x = 0; x < level.cols; x++) {
      const id = y * level.cols + x;
      const px = ox + x * cell, py = oy + y * cell;
      if (!game.explored.has(id)) {
        ctx.fillStyle = "#1a2247";
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = "rgba(90,110,180,0.25)";
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        continue;
      }
      ctx.fillStyle = game.visited.has(id) ? "#3d4c86" : "#2a3766";
      ctx.fillRect(px, py, cell, cell);
      ctx.strokeStyle = "#93a9ec";
      ctx.lineWidth = Math.max(1, cell * 0.18);
      const walls = level.maze[id];
      ctx.beginPath();
      if (walls & NORTH) { ctx.moveTo(px, py); ctx.lineTo(px + cell, py); }
      if (walls & WEST) { ctx.moveTo(px, py); ctx.lineTo(px, py + cell); }
      if (y === level.rows - 1 && (walls & SOUTH)) { ctx.moveTo(px, py + cell); ctx.lineTo(px + cell, py + cell); }
      if (x === level.cols - 1 && (walls & EAST)) { ctx.moveTo(px + cell, py); ctx.lineTo(px + cell, py + cell); }
      ctx.stroke();
    }
  }
  ctx.strokeStyle = "#46579b";
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 1, oy - 1, cell * level.cols + 2, cell * level.rows + 2);
  const dot = (cellPos, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cellPos.x + 0.5) * cell, oy + (cellPos.y + 0.5) * cell, r, 0, 7);
    ctx.fill();
  };
  for (const gem of level.gems) if (!gem.taken && game.explored.has(gem.y * level.cols + gem.x)) dot(gem, "#37e0c8", Math.max(1.6, cell * 0.16));
  for (const key of level.keys) if (!key.taken) dot(key, "#ff9d3c", Math.max(2.4, cell * 0.26));
  dot(level.exit, "#ffc94d", Math.max(3.4, cell * 0.36) * (1 + Math.sin(t * 3.2) * 0.14));
  ctx.strokeStyle = "#ffe9b0";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(ox + (level.exit.x + 0.5) * cell, oy + (level.exit.y + 0.5) * cell, Math.max(5, cell * 0.52), 0, 7);
  ctx.stroke();
  for (const wisp of game.wisps) dot(wisp, "#b78cff", Math.max(2.2, cell * 0.24));
  const px = ox + (game.player.x + 0.5) * cell, py = oy + (game.player.y + 0.5) * cell;
  ctx.fillStyle = "#fff3c4";
  ctx.strokeStyle = "#ff9d3c";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, Math.max(3.6, cell * 0.34), 0, 7); ctx.fill(); ctx.stroke();
}
