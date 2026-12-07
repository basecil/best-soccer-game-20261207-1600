// Tidewater Derby — match constants, formations, kits and difficulty tuning.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { x: 92, y: 128, width: 1096, height: 512 };
export const GOAL = { mouth: 128, depth: 34 };
export const MATCH_SECONDS = 150; // real seconds for a full 90-minute clock
export const TEAMS = [
  { id: 0, name: "TIDE", long: "Tidewater", shirt: "#12b5a5", trim: "#eafffb", shorts: "#073b4c", skin: ["#f2c29b", "#c68863", "#8a5a3b", "#f7d7b5", "#a96f47"] },
  { id: 1, name: "EMBER", long: "Emberfall", shirt: "#ff5a4e", trim: "#fff3d6", shorts: "#3d1029", skin: ["#c68863", "#f2c29b", "#7c4a2d", "#e8b48c", "#96603d"] },
];
// 5v5 shape in pitch fractions, attacking left-to-right for team 0.
export const FORMATION = [
  { role: "GK", x: 0.035, y: 0.50, number: 1 },
  { role: "DF", x: 0.22, y: 0.24, number: 4 },
  { role: "DF", x: 0.20, y: 0.74, number: 5 },
  { role: "MF", x: 0.42, y: 0.36, number: 8 },
  { role: "FW", x: 0.40, y: 0.60, number: 9 },
];
export const DIFFICULTIES = [
  { name: "Sunday League", aiSpeed: 0.82, press: 0.55, shot: 0.75, keeper: 0.8 },
  { name: "Derby Day", aiSpeed: 0.96, press: 0.85, shot: 0.95, keeper: 1.0 },
  { name: "Cup Final", aiSpeed: 1.08, press: 1.15, shot: 1.12, keeper: 1.18 },
];
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerp = (a, b, t) => a + (b - a) * t;
