// The five depths of the Sunken Maze: each is larger, darker and less forgiving,
// so a deeper maze is harder for a reason, not just bigger.
export const DEPTHS = [
  { name: "The Moss Gate", cols: 19, rows: 15, keys: 1, wisps: 1, gems: 8, thorns: 0, hourglasses: 1, braid: 0.10, darkness: 0.25, par: 75 },
  { name: "The Flooded Halls", cols: 23, rows: 17, keys: 2, wisps: 2, gems: 11, thorns: 4, hourglasses: 1, braid: 0.08, darkness: 0.38, par: 110 },
  { name: "The Thorn Vaults", cols: 27, rows: 19, keys: 2, wisps: 2, gems: 14, thorns: 9, hourglasses: 2, braid: 0.07, darkness: 0.50, par: 150 },
  { name: "The Wisp Galleries", cols: 31, rows: 21, keys: 3, wisps: 3, gems: 17, thorns: 13, hourglasses: 2, braid: 0.06, darkness: 0.62, par: 195 },
  { name: "The Sunken Heart", cols: 35, rows: 23, keys: 3, wisps: 4, gems: 21, thorns: 18, hourglasses: 3, braid: 0.05, darkness: 0.72, par: 250 },
];

export function formatTime(seconds) {
  const s = Math.max(0, seconds);
  const m = Math.floor(s / 60);
  const rest = s - m * 60;
  return m + ":" + (rest < 10 ? "0" : "") + rest.toFixed(1);
}

export function formatPar(seconds) {
  const m = Math.floor(seconds / 60);
  const rest = seconds - m * 60;
  return m + ":" + (rest < 10 ? "0" : "") + rest;
}

// Score rewards finishing under par, collecting gems and walking an efficient
// route: a wrong turn costs time, and time is points.
export function scoreRun(depth, seconds, steps, gems, solutionLength) {
  const timeBonus = Math.max(0, Math.round((depth.par - seconds) * 12));
  const routeBonus = Math.max(0, Math.round((solutionLength * 1.6 - steps) * 4));
  return 1000 + timeBonus + routeBonus + gems * 150;
}
