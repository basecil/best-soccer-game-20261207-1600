// Tidewater Derby match simulation: 5v5 players, ball physics, team AI that
// presses and marks, goalkeepers that dive, stamina, a 90-minute clock and
// a match that ends. Rendering lives in render.js; this file only simulates.
import { PITCH, GOAL, MATCH_SECONDS, FORMATION, DIFFICULTIES, clamp, dist } from "./config.js";

export const SCORERS = [["Sable", "Ondo", "Pell", "Rook", "Marlin"], ["Vex", "Cinder", "Ash", "Bram", "Fenn"]];
const centreY = PITCH.y + PITCH.height / 2;

export function makePlayer(team, slot, index) {
  const dir = team === 0 ? 1 : -1;
  const fx = team === 0 ? slot.x : 1 - slot.x;
  return {
    team, index, role: slot.role, number: slot.number,
    x: PITCH.x + fx * PITCH.width, y: PITCH.y + slot.y * PITCH.height,
    homeX: PITCH.x + fx * PITCH.width, homeY: PITCH.y + slot.y * PITCH.height,
    vx: 0, vy: 0, face: dir, stamina: 1, runPhase: index * 1.7,
    diveT: 0, tackleCd: 0, thinkT: Math.random() * 0.4, name: SCORERS[team][index],
  };
}

export class World {
  constructor(audio) {
    this.audio = audio;
    this.difficulty = 1;
    this.resetMatch();
    this.phase = "menu";
  }
  resetMatch() {
    this.score = [0, 0]; this.clock = 0; this.phase = "play";
    this.stats = { shots: [0, 0], passes: [0, 0], saves: [0, 0] };
    this.banner = ""; this.bannerT = 0; this.crowd = 0.25;
    this.confetti = []; this.charge = 0; this.charging = false;
    this.players = [];
    for (let t = 0; t < 2; t++) FORMATION.forEach((slot, i) => this.players.push(makePlayer(t, slot, i)));
    this.ball = { x: 640, y: centreY, vx: 0, vy: 0, z: 0, vz: 0, owner: null, receiver: null, lastTouch: 0, spin: 0 };
    this.kickoff(0);
  }
  kickoff(team) {
    for (const p of this.players) {
      const slot = FORMATION[p.index];
      const fx = p.team === 0 ? slot.x : 1 - slot.x;
      p.x = PITCH.x + fx * PITCH.width; p.y = PITCH.y + slot.y * PITCH.height;
      p.vx = p.vy = 0; p.face = p.team === 0 ? 1 : -1; p.diveT = 0;
    }
    const taker = this.players.find((p) => p.team === team && p.role === "FW");
    taker.x = 640 - (team === 0 ? 26 : -26); taker.y = centreY;
    this.ball.x = 640; this.ball.y = centreY; this.ball.vx = this.ball.vy = this.ball.z = this.ball.vz = 0;
    this.ball.owner = taker; this.ball.receiver = null; this.ball.lastTouch = team;
    this.active = this.nearestOutfield(0);
  }
  nearestOutfield(team, from = this.ball) {
    let best = null, bd = 1e9;
    for (const p of this.players) {
      if (p.team !== team || p.role === "GK") continue;
      const d = dist(p, from); if (d < bd) { bd = d; best = p; }
    }
    return best;
  }
  goalX(team) { return team === 0 ? PITCH.x + PITCH.width : PITCH.x; } // goal team attacks
  ownGoalX(team) { return team === 0 ? PITCH.x : PITCH.x + PITCH.width; }
  say(text, seconds = 2.2) { this.banner = text; this.bannerT = seconds; }

  startMatch() { this.resetMatch(); this.phase = "play"; this.say("KICK OFF — Tidewater vs Emberfall", 2.4); this.audio.whistle(); }

  // ---- actions -----------------------------------------------------------
  passBall(p, aim, through = false) {
    const mates = this.players.filter((q) => q.team === p.team && q !== p && q.role !== "GK");
    let best = null, bestScore = -1e9;
    for (const q of mates) {
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1;
      const align = (dx / d) * aim.x + (dy / d) * aim.y;
      const forward = (p.team === 0 ? dx : -dx) / PITCH.width;
      const score = align * 2.2 + forward * (through ? 1.6 : 0.5) - d / 900;
      if (score > bestScore) { bestScore = score; best = q; }
    }
    if (!best) return;
    const lead = through ? 0.55 : 0.28;
    const tx = best.x + (p.team === 0 ? 130 : -130) * (through ? 1 : 0.25) + best.vx * lead;
    const ty = best.y + best.vy * lead;
    this.kickToward(p, tx, ty, through ? 620 : 520, 0);
    this.ball.receiver = best; this.stats.passes[p.team]++;
    this.audio.kick(0.7);
  }
  shootBall(p, power) {
    const gx = this.goalX(p.team);
    const keeper = this.players.find((q) => q.team !== p.team && q.role === "GK");
    const corner = keeper && keeper.y < centreY ? centreY + GOAL.mouth / 2 - 16 : centreY - GOAL.mouth / 2 + 16;
    const spread = (Math.random() - 0.5) * (1.15 - power) * 90;
    this.kickToward(p, gx + (p.team === 0 ? 30 : -30), corner + spread, 560 + power * 620, 120 + power * 260);
    this.ball.receiver = null; this.stats.shots[p.team]++;
    this.audio.kick(0.8 + power);
  }
  kickToward(p, tx, ty, speed, vz) {
    const dx = tx - this.ball.x, dy = ty - this.ball.y, d = Math.hypot(dx, dy) || 1;
    this.ball.vx = (dx / d) * speed; this.ball.vy = (dy / d) * speed;
    this.ball.vz = vz; this.ball.owner = null; this.ball.lastTouch = p.team; this.ball.spin = speed / 60;
  }
  tackle(p) {
    if (p.tackleCd > 0) return;
    p.tackleCd = 0.9;
    const owner = this.ball.owner;
    p.vx += p.face * 190;
    this.audio.tackle();
    if (owner && owner.team !== p.team && dist(p, owner) < 46) {
      if (Math.random() < 0.72) {
        this.ball.owner = p; this.ball.lastTouch = p.team;
        this.say(`${p.name} wins it back!`, 1.4);
        if (p.team === 0) this.active = p;
      } else {
        this.ball.owner = null;
        this.ball.vx = (Math.random() - 0.5) * 420; this.ball.vy = (Math.random() - 0.5) * 420;
        this.say("Loose ball!", 1.1);
      }
    }
  }

  // ---- per-frame update --------------------------------------------------
  update(dt, input) {
    this.bannerT = Math.max(0, this.bannerT - dt);
    this.crowd = Math.max(0.22, this.crowd - dt * 0.16);
    for (const c of this.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 260 * dt; c.rot += c.vr * dt; c.life -= dt; }
    this.confetti = this.confetti.filter((c) => c.life > 0);
    if (this.phase === "menu" || this.phase === "fulltime") { this.idlePlayers(dt); return; }
    if (this.phase === "goal") {
      this.goalT -= dt; this.idlePlayers(dt);
      if (this.goalT <= 0) { this.phase = "play"; this.kickoff(this.conceded); this.audio.whistle(); }
      return;
    }
    this.clock += dt * (90 / MATCH_SECONDS);
    if (this.clock >= 90) {
      this.clock = 90; this.phase = "fulltime"; this.audio.whistle(true); this.audio.crowdGoal();
      this.say("FULL TIME", 4); return;
    }
    this.controlPlayer(dt, input);
    for (const p of this.players) if (p !== this.active || this.ball.owner?.team === 1) this.aiPlayer(p, dt);
    this.movePlayers(dt);
    this.updateBall(dt);
    if (this.ball.owner?.team === 0) this.active = this.ball.owner;
    else if (!this.active || this.active.role === "GK") this.active = this.nearestOutfield(0);
  }
  idlePlayers(dt) {
    for (const p of this.players) { p.runPhase += dt * 2.2; p.diveT = Math.max(0, p.diveT - dt); }
  }
  controlPlayer(dt, input) {
    const p = this.active; if (!p) return;
    const mv = input.moveVector();
    const sprinting = input.sprint && p.stamina > 0.03 && mv.active;
    const speed = sprinting ? 335 : 218;
    p.stamina = clamp(p.stamina + (sprinting ? -dt * 0.34 : dt * 0.16), 0, 1);
    if (mv.active) { p.vx = mv.x * speed; p.vy = mv.y * speed; if (mv.x) p.face = Math.sign(mv.x); }
    else { p.vx *= 0.72; p.vy *= 0.72; }
    const mine = this.ball.owner === p;
    const aim = mv.active ? mv : { x: input.mouse.x - p.x, y: input.mouse.y - p.y };
    const am = Math.hypot(aim.x, aim.y) || 1; const aimN = { x: aim.x / am, y: aim.y / am };
    if (mine && input.take(" ")) this.passBall(p, aimN, false);
    if (mine && input.take("q")) this.passBall(p, aimN, true);
    if (mine && input.takeClick()) this.passBall(p, { x: (input.mouse.x - p.x) / am, y: (input.mouse.y - p.y) / am }, false);
    if (mine && input.shootHeld) { this.charging = true; this.charge = clamp(this.charge + dt * 1.5, 0, 1); }
    if (this.charging && !input.shootHeld) {
      if (mine) this.shootBall(p, 0.35 + this.charge * 0.65);
      this.charging = false; this.charge = 0;
    }
    if (!mine && (input.take("e") || input.take(" "))) {
      if (this.ball.owner?.team === 1 && dist(p, this.ball.owner) < 120) this.tackle(p);
      else this.active = this.nearestOutfield(0);
    }
  }
  aiPlayer(p, dt) {
    const diff = DIFFICULTIES[this.difficulty];
    const ball = this.ball, owner = ball.owner;
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.thinkT -= dt;
    let tx = p.homeX, ty = p.homeY, speed = 168 * diff.aiSpeed;
    const shapeShift = (ball.x - 640) * (p.role === "GK" ? 0.04 : 0.24);
    tx += shapeShift;
    if (p.role === "GK") {
      tx = this.ownGoalX(p.team) + (p.team === 0 ? 44 : -44);
      ty = centreY + clamp((ball.y - centreY) * 0.62, -GOAL.mouth / 2 + 8, GOAL.mouth / 2 - 8);
      speed = 300 * diff.keeper;
      if (!owner && Math.sign(ball.vx) === (p.team === 0 ? -1 : 1) && Math.abs(ball.x - p.x) < 240) {
        ty = clamp(ball.y + ball.vy * Math.abs(ball.x - tx) / Math.max(1, Math.abs(ball.vx)), centreY - 90, centreY + 90);
        if (Math.abs(ball.x - p.x) < 130 && p.diveT <= 0) p.diveT = 0.55;
      }
    } else if (owner === p) {
      // AI carrier: drive at goal, pass under pressure, shoot in range.
      const gx = this.goalX(p.team);
      tx = gx; ty = centreY + Math.sin(p.runPhase * 0.7) * 90; speed = 205 * diff.aiSpeed;
      const pressure = this.players.some((q) => q.team !== p.team && dist(q, p) < 92);
      if (p.thinkT <= 0) {
        p.thinkT = 0.45 + Math.random() * 0.5;
        if (Math.abs(gx - p.x) < 330 && Math.random() < 0.75) this.shootBall(p, (0.55 + Math.random() * 0.4) * diff.shot);
        else if (pressure || Math.random() < 0.3) this.passBall(p, { x: p.team === 0 ? 1 : -1, y: (Math.random() - 0.5) * 1.4 }, Math.random() < 0.35);
      }
    } else if (ball.receiver === p) {
      tx = ball.x + ball.vx * 0.22; ty = ball.y + ball.vy * 0.22; speed = 275;
    } else if (owner && owner.team !== p.team) {
      const rank = this.players.filter((q) => q.team === p.team && q.role !== "GK")
        .sort((a, b) => dist(a, owner) - dist(b, owner)).indexOf(p);
      if (rank === 0 || (rank === 1 && diff.press > 0.9)) { tx = owner.x; ty = owner.y; speed = 248 * diff.aiSpeed * diff.press; }
      else { tx = (p.homeX + owner.x) / 2; ty = (p.homeY + owner.y) / 2; }
      if (p.team === 1 && dist(p, owner) < 44 && p.tackleCd <= 0 && Math.random() < dt * 2.4 * diff.press) this.tackle(p);
    } else if (owner && owner.team === p.team) {
      tx = p.homeX + (p.team === 0 ? 150 : -150) * (p.role === "FW" ? 1 : 0.45);
      ty = p.homeY + Math.sin(p.runPhase * 0.5 + p.index) * 46; speed = 196;
    } else if (!owner) {
      const nearest = this.nearestOutfield(p.team);
      if (nearest === p) { tx = ball.x; ty = ball.y; speed = 262; }
    }
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d > 8) { p.vx = (dx / d) * Math.min(speed, d * 4); p.vy = (dy / d) * Math.min(speed, d * 4); if (dx) p.face = Math.sign(dx); }
    else { p.vx *= 0.7; p.vy *= 0.7; }
    p.stamina = clamp(p.stamina + dt * 0.1, 0, 1);
  }
  movePlayers(dt) {
    for (const p of this.players) {
      p.x = clamp(p.x + p.vx * dt, PITCH.x - 6, PITCH.x + PITCH.width + 6);
      p.y = clamp(p.y + p.vy * dt, PITCH.y + 8, PITCH.y + PITCH.height - 8);
      p.runPhase += dt * (Math.hypot(p.vx, p.vy) / 26 + 1.2);
      p.diveT = Math.max(0, p.diveT - dt);
      if (p !== this.active) p.tackleCd = Math.max(0, p.tackleCd - dt);
    }
    for (let i = 0; i < this.players.length; i++) for (let j = i + 1; j < this.players.length; j++) {
      const a = this.players[i], b = this.players[j], d = dist(a, b);
      if (d > 0 && d < 30) { const push = (30 - d) / 2, ux = (b.x - a.x) / d, uy = (b.y - a.y) / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; }
    }
  }

  updateBall(dt) {
    const b = this.ball;
    if (b.owner) {
      const o = b.owner, ahead = 24;
      const tx = o.x + o.face * ahead + o.vx * 0.05, ty = o.y + 12 + o.vy * 0.05;
      b.x += (tx - b.x) * Math.min(1, dt * 14); b.y += (ty - b.y) * Math.min(1, dt * 14);
      b.z = Math.max(0, b.z - dt * 300); b.spin += Math.hypot(o.vx, o.vy) * dt / 30;
      return;
    }
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.vz -= 900 * dt; b.z += b.vz * dt;
    if (b.z < 0) { b.z = 0; b.vz = Math.abs(b.vz) > 130 ? -b.vz * 0.45 : 0; }
    const friction = b.z > 4 ? 0.25 : 1.15;
    const decay = Math.exp(-friction * dt); b.vx *= decay; b.vy *= decay;
    b.spin += Math.hypot(b.vx, b.vy) * dt / 26;
    this.checkPostsAndGoals();
    if (this.phase !== "play" || b.owner) return;
    // Out of bounds: throw-in / goal-kick restart keeps the match flowing.
    if (b.y < PITCH.y - 4 || b.y > PITCH.y + PITCH.height + 4) return this.restartBall(1 - b.lastTouch, "Throw-in");
    if (b.x < PITCH.x - 46 || b.x > PITCH.x + PITCH.width + 46) return this.restartBall(1 - b.lastTouch, "Goal kick");
    // Pickups, interceptions and goalkeeper saves.
    const speed = Math.hypot(b.vx, b.vy);
    for (const p of this.players) {
      const reach = p.role === "GK" ? 40 : 27;
      if (dist(p, b) > reach || b.z > 46) continue;
      if (p.role === "GK" && speed > 380 && p.team !== b.lastTouch) {
        this.stats.saves[p.team]++; p.diveT = 0.6; this.crowd = Math.min(1, this.crowd + 0.45);
        b.vx = (p.team === 0 ? 1 : -1) * 430; b.vy = (b.y < centreY ? -1 : 1) * 300; b.vz = 170; b.lastTouch = p.team;
        this.say(`${p.name} tips it away — what a save!`, 1.8); this.audio.crowdOoh();
        return;
      }
      if (speed < 640 || b.receiver === p) {
        b.owner = p; b.receiver = null; b.vx = b.vy = b.vz = 0; b.z = 0; b.lastTouch = p.team;
        if (p.team === 0) this.active = p;
        return;
      }
    }
  }
  restartBall(team, label) {
    const b = this.ball;
    b.x = clamp(b.x, PITCH.x + 40, PITCH.x + PITCH.width - 40);
    b.y = clamp(b.y, PITCH.y + 30, PITCH.y + PITCH.height - 30);
    b.vx = b.vy = b.vz = 0; b.z = 0; b.receiver = null;
    const taker = this.nearestOutfield(team, b);
    taker.x = b.x - (team === 0 ? 24 : -24); taker.y = b.y;
    b.owner = taker; b.lastTouch = team;
    this.say(`${label} — ${team === 0 ? "Tidewater" : "Emberfall"} ball`, 1.5);
    if (team === 0) this.active = taker;
  }
  checkPostsAndGoals() {
    const b = this.ball, top = centreY - GOAL.mouth / 2, bottom = centreY + GOAL.mouth / 2;
    for (const gx of [PITCH.x, PITCH.x + PITCH.width]) for (const gy of [top, bottom]) {
      if (Math.hypot(b.x - gx, b.y - gy) < 13 && b.z < 60) {
        b.vx = -b.vx * 0.62; b.vy = (b.y < gy ? -1 : 1) * Math.abs(b.vy) * 0.7 + 60;
        b.x += Math.sign(b.vx) * 8; this.audio.post(); this.audio.crowdOoh();
        this.crowd = Math.min(1, this.crowd + 0.4); this.say("Off the post!", 1.6);
      }
    }
    const inMouth = b.y > top + 4 && b.y < bottom - 4 && b.z < 72;
    if (inMouth && b.x > PITCH.x + PITCH.width + 12) this.goalScored(0);
    else if (inMouth && b.x < PITCH.x - 12) this.goalScored(1);
  }
  goalScored(team) {
    this.score[team]++; this.conceded = 1 - team;
    this.phase = "goal"; this.goalT = 3.4; this.crowd = 1;
    const scorer = this.players.filter((p) => p.team === team).sort((a, b) => dist(a, this.ball) - dist(b, this.ball))[0];
    this.say(`GOAL! ${scorer.name} scores for ${team === 0 ? "Tidewater" : "Emberfall"}!`, 3.2);
    this.audio.crowdGoal(); this.audio.whistle();
    const colors = ["#12b5a5", "#ffd166", "#ff5a4e", "#eafffb", "#5ec8ff"];
    for (let i = 0; i < 150; i++) this.confetti.push({
      x: this.ball.x + (Math.random() - 0.5) * 240, y: this.ball.y - 60 - Math.random() * 140,
      vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 190, rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 12, life: 2.4 + Math.random(), color: colors[i % colors.length],
    });
  }
  clockText() {
    const m = Math.floor(this.clock), s = Math.floor((this.clock - m) * 60);
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
}
