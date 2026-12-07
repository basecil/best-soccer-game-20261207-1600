// Keyboard + mouse input: movement vector, sprint, one-shot action presses,
// and a mouse aim point the pass/shoot direction can lean toward.
export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.pressed = new Set();
    this.mouse = { x: 900, y: 384, down: false, clicked: false };
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
    const toGame = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    };
    canvas.addEventListener("mousemove", toGame);
    canvas.addEventListener("mousedown", (e) => { toGame(e); this.mouse.down = true; this.mouse.clicked = true; });
    window.addEventListener("mouseup", () => { this.mouse.down = false; });
  }
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has("a") || this.keys.has("arrowleft")) x -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) x += 1;
    if (this.keys.has("w") || this.keys.has("arrowup")) y -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) y += 1;
    const m = Math.hypot(x, y) || 1;
    return { x: x / m, y: y / m, active: x !== 0 || y !== 0 };
  }
  get sprint() { return this.keys.has("shift"); }
  get shootHeld() { return this.keys.has("k") || this.keys.has("l") || this.keys.has("x"); }
  take(key) { const hit = this.pressed.has(key); this.pressed.delete(key); return hit; }
  takeClick() { const hit = this.mouse.clicked; this.mouse.clicked = false; return hit; }
  endFrame() { this.pressed.clear(); this.mouse.clicked = false; }
}
