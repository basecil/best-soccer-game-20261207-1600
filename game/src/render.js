// Tidewater Derby rendering: floodlit stadium, animated crowd, striped marked
// pitch, netted goals, readable numbered kits, a ball that rises on shots,
// and a broadcast scoreboard with clock, stamina and shot-charge meters.
import { VIEW, PITCH, GOAL, TEAMS, DIFFICULTIES, clamp } from "./config.js";

const seeded = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function drawGame(ctx, world, time) {
  drawStadium(ctx, world, time);
  drawPitch(ctx);
  drawGoal(ctx, PITCH.x, -1); drawGoal(ctx, PITCH.x + PITCH.width, 1);
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, world, time);
  drawBall(ctx, world.ball);
  drawConfetti(ctx, world);
  drawScoreboard(ctx, world);
  drawMeters(ctx, world);
  if (world.bannerT > 0 && world.phase !== "menu") drawBanner(ctx, world);
  if (world.phase === "menu") drawMenu(ctx, world, time);
  if (world.phase === "fulltime") drawFullTime(ctx, world);
  if (world.paused) drawPaused(ctx);
}

function drawStadium(ctx, world, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, "#0b2036"); g.addColorStop(0.16, "#12314e"); g.addColorStop(1, "#071827");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Crowd tiers top and bottom; dots bounce harder as excitement rises.
  const palette = ["#ffd166", "#5ec8ff", "#ff8fa3", "#eafffb", "#12b5a5", "#ffb703", "#cdb4db"];
  for (let i = 0; i < 1500; i++) {
    const top = i < 950;
    const x = seeded(i) * VIEW.width;
    const row = seeded(i + 5000);
    const y = top ? 6 + row * 86 : VIEW.height - 44 + row * 38;
    const bounce = Math.abs(Math.sin(time * (2 + world.crowd * 7) + i)) * (1 + world.crowd * 5);
    ctx.fillStyle = palette[i % palette.length];
    ctx.globalAlpha = 0.55 + seeded(i + 9000) * 0.45;
    ctx.beginPath(); ctx.arc(x, y - bounce, 2.6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Advertising boards with invented local sponsors.
  const boards = ["TIDEWATER FERRY", "EMBER BAKERY", "LANTERN TEA", "HARBOUR CYCLES", "SALT & SONS"];
  ctx.font = "800 17px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
  boards.forEach((text, i) => {
    const x = 70 + i * 232;
    ctx.fillStyle = i % 2 ? "#0e4d64" : "#7a1f2b"; roundRect(ctx, x, 96, 218, 26, 5); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(text, x + 109, 115);
  });
  // Floodlight glow.
  for (const [x, y] of [[40, 30], [1240, 30], [40, 690], [1240, 690]]) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 260);
    glow.addColorStop(0, "rgba(255,244,190,0.5)"); glow.addColorStop(1, "rgba(255,244,190,0)");
    ctx.fillStyle = glow; ctx.fillRect(x - 260, y - 260, 520, 520);
    ctx.fillStyle = "#fff7cf"; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill();
  }
}

function drawPitch(ctx) {
  const { x, y, width: w, height: h } = PITCH;
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = i % 2 ? "#1e8a43" : "#25a34e";
    ctx.fillRect(x - 46 + i * ((w + 92) / 14), y - 4, (w + 92) / 14 + 1, h + 8);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.92)"; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 74, 0, 7); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 4, 0, 7); ctx.fill();
  for (const side of [0, 1]) {
    const gx = side ? x + w : x, dir = side ? -1 : 1;
    ctx.strokeRect(side ? gx - 150 : gx, y + h / 2 - 132, 150, 264); // penalty box
    ctx.strokeRect(side ? gx - 62 : gx, y + h / 2 - 72, 62, 144);   // six-yard box
    ctx.beginPath(); ctx.arc(gx + dir * 104, y + h / 2, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(gx + dir * 150, y + h / 2, 58, side ? Math.PI * 0.62 : -Math.PI * 0.38, side ? Math.PI * 1.38 : Math.PI * 0.38); ctx.stroke();
  }
  for (const [cx, cy, a] of [[x, y, 0], [x + w, y, Math.PI / 2], [x + w, y + h, Math.PI], [x, y + h, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 16, a, a + Math.PI / 2); ctx.stroke();
  }
}

function drawGoal(ctx, gx, dir) {
  const top = PITCH.y + PITCH.height / 2 - GOAL.mouth / 2;
  ctx.fillStyle = "rgba(240,250,255,0.20)";
  ctx.fillRect(dir < 0 ? gx - GOAL.depth : gx, top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    ctx.beginPath(); ctx.moveTo(gx + dir * i * (GOAL.depth / 4), top); ctx.lineTo(gx + dir * i * (GOAL.depth / 4), top + GOAL.mouth); ctx.stroke();
  }
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(gx, top + i * (GOAL.mouth / 8)); ctx.lineTo(gx + dir * GOAL.depth, top + i * (GOAL.mouth / 8)); ctx.stroke();
  }
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, top + GOAL.mouth); ctx.stroke();
  ctx.fillStyle = "#fff";
  for (const gy of [top, top + GOAL.mouth]) { ctx.beginPath(); ctx.arc(gx, gy, 5, 0, 7); ctx.fill(); }
}

function drawPlayer(ctx, p, world, time) {
  const team = TEAMS[p.team];
  const shirt = p.role === "GK" ? (p.team === 0 ? "#ffd166" : "#9b5de5") : team.shirt;
  const speed = Math.hypot(p.vx, p.vy);
  const stride = Math.sin(p.runPhase) * clamp(speed / 22, 0, 11);
  const bob = Math.abs(Math.sin(p.runPhase)) * clamp(speed / 90, 0, 2.6);
  const dive = p.diveT > 0 ? Math.sin((0.6 - p.diveT) / 0.6 * Math.PI) : 0;
  const lean = dive * (p.y < 384 ? -0.9 : 0.9);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1.28, 1.28);
  ctx.fillStyle = "rgba(0,0,0,0.32)"; ctx.beginPath(); ctx.ellipse(3, 17, 17, 6, 0, 0, 7); ctx.fill();
  if (world.active === p && world.phase === "play") {
    ctx.strokeStyle = "#ffe45e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 17, 21 + Math.sin(time * 6) * 2, 8, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ffe45e";
    ctx.beginPath(); ctx.moveTo(-7, -46); ctx.lineTo(7, -46); ctx.lineTo(0, -36); ctx.closePath(); ctx.fill();
  }
  ctx.rotate(lean * 0.55); ctx.translate(0, -bob - dive * 8);
  // Legs and boots.
  ctx.strokeStyle = team.skin[p.index]; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-6 + stride, 20); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 8); ctx.lineTo(6 - stride, 20); ctx.stroke();
  ctx.fillStyle = "#14202b";
  ctx.beginPath(); ctx.ellipse(-6 + stride, 21, 6, 3.4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6 - stride, 21, 6, 3.4, 0, 0, 7); ctx.fill();
  // Shorts, shirt with trim stripe and number, arms.
  ctx.fillStyle = team.shorts; roundRect(ctx, -11, 0, 22, 12, 4); ctx.fill();
  ctx.strokeStyle = shirt; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-11, -14); ctx.lineTo(-17, -2 + stride * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(11, -14); ctx.lineTo(17, -2 - stride * 0.5); ctx.stroke();
  ctx.fillStyle = shirt; roundRect(ctx, -13, -22, 26, 25, 7); ctx.fill();
  ctx.fillStyle = team.trim; ctx.fillRect(-13, -10, 26, 4);
  ctx.fillStyle = p.team === 0 ? "#06303a" : "#ffffff";
  ctx.font = "900 13px 'Trebuchet MS', sans-serif"; ctx.textAlign = "center";
  ctx.fillText(String(p.number), 0, -12);
  // Head and hair.
  ctx.fillStyle = team.skin[p.index]; ctx.beginPath(); ctx.arc(0, -30, 9, 0, 7); ctx.fill();
  ctx.fillStyle = ["#201510", "#4a2c17", "#0d0d0d", "#6b4423", "#2b2b2b"][p.index];
  ctx.beginPath(); ctx.arc(0, -33, 9, Math.PI, 7); ctx.fill();
  ctx.restore();
}

function drawBall(ctx, b) {
  const lift = b.z * 0.55, r = 11.5 + b.z * 0.035;
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 8, r * 0.95, r * 0.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = "#22303c"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#22303c";
  for (let i = 0; i < 5; i++) {
    const a = b.spin + i * (Math.PI * 2 / 5);
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * r * 0.58, b.y - lift + Math.sin(a) * r * 0.58, r * 0.2, 0, 7); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, b.y - lift, r * 0.28, 0, 7); ctx.fill();
}

function drawConfetti(ctx, world) {
  for (const c of world.confetti) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color; ctx.fillRect(-4, -2, 8, 4); ctx.restore();
  }
}

function drawScoreboard(ctx, world) {
  ctx.save();
  ctx.fillStyle = "rgba(4,22,36,0.92)"; roundRect(ctx, 318, 14, 644, 66, 14); ctx.fill();
  ctx.strokeStyle = "rgba(150,220,255,0.7)"; ctx.lineWidth = 2; roundRect(ctx, 318, 14, 644, 66, 14); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = TEAMS[0].shirt; ctx.font = "900 30px 'Trebuchet MS', sans-serif";
  ctx.fillText("TIDEWATER", 468, 44);
  ctx.fillStyle = TEAMS[1].shirt; ctx.fillText("EMBERFALL", 812, 44);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 42px 'Trebuchet MS', sans-serif";
  ctx.fillText(`${world.score[0]} – ${world.score[1]}`, 640, 52);
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 24px 'Trebuchet MS', sans-serif";
  ctx.fillText(world.phase === "fulltime" ? "FULL TIME" : `${world.clockText()}'`, 640, 76);
  ctx.fillStyle = "#bfe3f5"; ctx.font = "700 15px 'Trebuchet MS', sans-serif";
  ctx.fillText(`shots ${world.stats.shots[0]}–${world.stats.shots[1]} · saves ${world.stats.saves[0]}–${world.stats.saves[1]}`, 468, 70);
  ctx.fillText(DIFFICULTIES[world.difficulty].name, 812, 70);
  ctx.restore();
}

function drawMeters(ctx, world) {
  const p = world.active;
  ctx.save();
  ctx.fillStyle = "rgba(4,22,36,0.85)"; roundRect(ctx, 18, 646, 300, 58, 10); ctx.fill();
  ctx.fillStyle = "#bfe3f5"; ctx.font = "800 14px 'Trebuchet MS', sans-serif"; ctx.textAlign = "left";
  ctx.fillText(p ? `STAMINA · ${p.name} #${p.number}` : "STAMINA", 32, 668);
  ctx.fillStyle = "#12314e"; roundRect(ctx, 32, 676, 190, 12, 6); ctx.fill();
  ctx.fillStyle = p && p.stamina < 0.25 ? "#ff5a4e" : "#2ee6a8";
  if (p) { roundRect(ctx, 32, 676, 190 * p.stamina, 12, 6); ctx.fill(); }
  ctx.fillStyle = "#bfe3f5"; ctx.fillText("SHOT", 236, 668);
  ctx.fillStyle = "#12314e"; roundRect(ctx, 236, 676, 66, 12, 6); ctx.fill();
  ctx.fillStyle = world.charge > 0.8 ? "#ff5a4e" : "#ffe45e";
  if (world.charge > 0) { roundRect(ctx, 236, 676, 66 * world.charge, 12, 6); ctx.fill(); }
  ctx.fillStyle = "rgba(4,22,36,0.85)"; roundRect(ctx, 842, 646, 420, 58, 10); ctx.fill();
  ctx.fillStyle = "#eafffb"; ctx.font = "700 15px 'Trebuchet MS', sans-serif";
  ctx.fillText("Space pass · Q through ball · hold K shoot", 862, 670);
  ctx.fillText("Shift sprint · E switch / tackle · mouse aims", 862, 692);
  ctx.restore();
}

function drawBanner(ctx, world) {
  ctx.save(); ctx.textAlign = "center";
  const big = world.banner.startsWith("GOAL") || world.banner === "FULL TIME";
  ctx.font = `900 ${big ? 54 : 30}px 'Trebuchet MS', sans-serif`;
  ctx.lineWidth = 8; ctx.strokeStyle = "rgba(3,20,32,0.9)";
  ctx.strokeText(world.banner, 640, big ? 300 : 168);
  ctx.fillStyle = big ? "#ffe45e" : "#ffffff";
  ctx.fillText(world.banner, 640, big ? 300 : 168);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(4,22,36,0.90)"; roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "rgba(150,220,255,0.75)"; ctx.lineWidth = 2; roundRect(ctx, x, y, w, h, 18); ctx.stroke();
}
function drawMenu(ctx, world, time) {
  panel(ctx, 300, 150, 680, 420);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 58px 'Trebuchet MS', sans-serif";
  ctx.fillText("TIDEWATER DERBY", 640, 228);
  ctx.fillStyle = "#eafffb"; ctx.font = "800 23px 'Trebuchet MS', sans-serif";
  ctx.fillText("5v5 full match · 90-minute clock · pressing AI", 640, 268);
  ctx.font = "700 20px 'Trebuchet MS', sans-serif"; ctx.fillStyle = "#bfe3f5";
  ctx.fillText("Pass, thread through balls, charge your shot,", 640, 312);
  ctx.fillText("manage stamina — and beat the diving keeper.", 640, 342);
  ctx.fillStyle = "#ffffff"; ctx.font = "800 21px 'Trebuchet MS', sans-serif";
  ctx.fillText("1 Sunday League    2 Derby Day    3 Cup Final", 640, 398);
  ctx.fillStyle = "#2ee6a8"; ctx.font = "900 27px 'Trebuchet MS', sans-serif";
  if (Math.sin(time * 4) > -0.35) ctx.fillText("Press ENTER or click to kick off", 640, 462);
  ctx.fillStyle = "#bfe3f5"; ctx.font = "700 17px 'Trebuchet MS', sans-serif";
  ctx.fillText(`Difficulty: ${DIFFICULTIES[world.difficulty].name} · WASD move · Space pass · hold K shoot`, 640, 512);
}
function drawFullTime(ctx, world) {
  panel(ctx, 330, 190, 620, 330);
  ctx.textAlign = "center";
  const [a, b] = world.score;
  ctx.fillStyle = "#ffe45e"; ctx.font = "900 52px 'Trebuchet MS', sans-serif";
  ctx.fillText("FULL TIME", 640, 268);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 40px 'Trebuchet MS', sans-serif";
  ctx.fillText(`TIDEWATER ${a} – ${b} EMBERFALL`, 640, 344);
  ctx.font = "800 25px 'Trebuchet MS', sans-serif"; ctx.fillStyle = "#2ee6a8";
  ctx.fillText(a > b ? "Tidewater lift the harbour cup!" : a < b ? "Emberfall take the derby." : "Honours even at the harbour.", 640, 396);
  ctx.fillStyle = "#bfe3f5"; ctx.font = "700 19px 'Trebuchet MS', sans-serif";
  ctx.fillText(`Shots ${world.stats.shots[0]}–${world.stats.shots[1]} · Passes ${world.stats.passes[0]}–${world.stats.passes[1]} · Saves ${world.stats.saves[0]}–${world.stats.saves[1]}`, 640, 438);
  ctx.fillText("Press R or ENTER for a rematch", 640, 482);
}
function drawPaused(ctx) {
  panel(ctx, 470, 290, 340, 130);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.font = "900 40px 'Trebuchet MS', sans-serif"; ctx.fillText("PAUSED", 640, 348);
  ctx.font = "700 18px 'Trebuchet MS', sans-serif"; ctx.fillText("P to resume · R to restart", 640, 386);
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
