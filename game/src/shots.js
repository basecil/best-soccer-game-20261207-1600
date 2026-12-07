// Deterministic screenshot scenes (?shot=attack|buildup|goal|fulltime):
// real world states rendered by the game's own code, staged at the moments
// that show the pitch, both teams, the ball, scoreboard, clock and result.
import { PITCH } from "./config.js";

function place(world, team, index, fx, fy) {
  const p = world.players.find((q) => q.team === team && q.index === index);
  p.x = PITCH.x + fx * PITCH.width; p.y = PITCH.y + fy * PITCH.height;
  p.vx = 120; p.vy = 0; p.face = team === 0 ? 1 : -1;
  return p;
}
function spreadTeams(world) {
  const home = [[0.04, 0.5], [0.24, 0.22], [0.22, 0.76], [0.46, 0.38], [0.62, 0.58]];
  const away = [[0.96, 0.46], [0.78, 0.28], [0.80, 0.72], [0.64, 0.44], [0.52, 0.66]];
  home.forEach(([x, y], i) => place(world, 0, i, x, y));
  away.forEach(([x, y], i) => place(world, 1, i, x, y));
}
export function setupShot(world, name) {
  world.resetMatch(); world.phase = "play"; spreadTeams(world);
  if (name === "attack") {
    // Cover: 67th minute, Tidewater 2-1 up, charged shot rising at goal.
    world.score = [2, 1]; world.clock = 67.2; world.stats = { shots: [7, 5], passes: [23, 19], saves: [2, 3] };
    const striker = place(world, 0, 4, 0.76, 0.60);
    place(world, 1, 0, 0.965, 0.40).diveT = 0.42;
    place(world, 1, 1, 0.84, 0.42); place(world, 0, 3, 0.66, 0.34);
    world.ball.owner = null; world.ball.receiver = null;
    world.ball.x = PITCH.x + 0.885 * PITCH.width; world.ball.y = PITCH.y + 0.52 * PITCH.height;
    world.ball.z = 34; world.ball.vx = 700; world.ball.vy = -60; world.ball.spin = 4;
    world.active = striker; world.charge = 0.82; world.crowd = 0.95;
    world.say("Marlin lets fly!", 3);
  } else if (name === "buildup") {
    world.score = [1, 1]; world.clock = 34.5; world.stats = { shots: [4, 3], passes: [18, 15], saves: [1, 2] };
    const passer = place(world, 0, 3, 0.44, 0.46);
    place(world, 0, 4, 0.60, 0.30); place(world, 1, 3, 0.52, 0.55); place(world, 1, 4, 0.40, 0.70);
    world.ball.owner = null;
    world.ball.x = PITCH.x + 0.53 * PITCH.width; world.ball.y = PITCH.y + 0.40 * PITCH.height;
    world.ball.vx = 520; world.ball.vy = -190; world.ball.z = 0;
    world.ball.receiver = world.players.find((p) => p.team === 0 && p.index === 4);
    world.active = passer; world.crowd = 0.6;
    world.say("Through ball — Rook is in!", 3);
  } else if (name === "goal") {
    world.score = [3, 1]; world.clock = 78.4; world.stats = { shots: [9, 6], passes: [27, 21], saves: [3, 4] };
    world.ball.x = PITCH.x + PITCH.width + 18; world.ball.y = PITCH.y + 0.47 * PITCH.height;
    world.ball.owner = null; world.ball.z = 10;
    place(world, 0, 4, 0.82, 0.58); place(world, 1, 0, 0.96, 0.62).diveT = 0.3;
    world.phase = "goal"; world.goalT = 3; world.crowd = 1;
    world.say("GOAL! Marlin scores for Tidewater!", 3);
    const colors = ["#12b5a5", "#ffd166", "#ff5a4e", "#eafffb", "#5ec8ff"];
    for (let i = 0; i < 150; i++) world.confetti.push({
      x: world.ball.x - Math.random() * 320, y: 180 + Math.random() * 260,
      vx: (Math.random() - 0.5) * 120, vy: 40 + Math.random() * 90,
      rot: Math.random() * 6, vr: 4, life: 3, color: colors[i % colors.length],
    });
  } else if (name === "fulltime") {
    world.score = [3, 2]; world.clock = 90; world.phase = "fulltime";
    world.stats = { shots: [11, 9], passes: [34, 29], saves: [4, 5] };
    world.ball.owner = null; world.ball.x = 640; world.ball.y = PITCH.y + PITCH.height / 2;
    world.crowd = 1;
  }
  return world;
}
