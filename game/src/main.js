// Tidewater Derby entry point: wires input, audio, simulation and rendering
// into one requestAnimationFrame loop with a fixed-step match update.
import { Input } from "./input.js";
import { MatchAudio } from "./audio.js";
import { World } from "./world.js";
import { drawGame } from "./render.js";
import { setupShot } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = new MatchAudio();
const input = new Input(canvas);
const world = new World(audio);
world.paused = false;

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
if (shot) setupShot(world, shot);

function handleKeys() {
  if (input.take("1")) world.difficulty = 0;
  if (input.take("2")) world.difficulty = 1;
  if (input.take("3")) world.difficulty = 2;
  if (input.take("m")) audio.muted = !audio.muted;
  if (input.take("p") && world.phase === "play") world.paused = !world.paused;
  if (input.take("r") && world.phase !== "menu") { world.paused = false; world.startMatch(); }
  const kickOff = input.take("enter") || (world.phase === "menu" && input.mouse.clicked);
  if (kickOff && (world.phase === "menu" || world.phase === "fulltime")) {
    audio.wake(); world.paused = false; world.startMatch();
  }
  if (input.mouse.clicked || input.pressed.size) audio.wake();
}

let last = performance.now(), accumulator = 0, frames = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  handleKeys();
  if (!world.paused && !shot) {
    accumulator += dt;
    while (accumulator >= 1 / 60) { world.update(1 / 60, input); accumulator -= 1 / 60; }
  } else if (shot) {
    world.idlePlayers(dt);
    for (const c of world.confetti) { c.y += c.vy * dt * 0.25; c.rot += dt; }
  }
  drawGame(ctx, world, now / 1000);
  input.endFrame();
  frames++;
  if (frames === 12) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Hooks for automated play-testing (not used by the game itself).
window.__world = world;
window.__state = () => ({
  phase: world.phase, score: [...world.score], clock: world.clock,
  owner: world.ball.owner ? `${world.ball.owner.team}:${world.ball.owner.name}` : null,
  ball: { x: Math.round(world.ball.x), y: Math.round(world.ball.y), z: Math.round(world.ball.z) },
  stats: world.stats, banner: world.banner,
});
