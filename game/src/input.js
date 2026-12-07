// Keyboard + mouse input for LANTERN LEAGUE.
// WASD / arrows move, Space passes, J shoots, Shift (or K) sprints,
// mouse click kicks the ball toward the clicked point. The module only
// records state; the world decides what each press does.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.queued = new Set(); // edge-triggered presses, cleared only when read
    this.click = null; // {x, y} in canvas pixels, consumed by the world
    this.anyKey = false;
    this._down = (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      const code = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      this.keys.add(code);
      this.queued.add(code);
      this.anyKey = true;
    };
    this._up = (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    };
    this._click = (e) => {
      const rect = canvas.getBoundingClientRect();
      this.click = {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
      this.anyKey = true;
    };
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    canvas.addEventListener('mousedown', this._click);
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  get sprint() {
    return this.keys.has('Shift') || this.keys.has('k') || this.keys.has('K');
  }

  consumeClick() {
    const c = this.click;
    this.click = null;
    return c;
  }

  // Drop all queued edge presses (used when a key that started the match
  // must not also fire as a pass/shot on the first play frame).
  clearQueue() {
    this.queued.clear();
  }

  // Edge-triggered actions: the world polls these once per frame. A press
  // is queued on keydown and survives keyup, so a quick tap is never lost
  // between frames.
  pressed(code) {
    if (this.queued.has(code)) {
      this.queued.delete(code);
      return true;
    }
    return false;
  }

  get passPressed() {
    return this.pressed(' ');
  }

  get shootPressed() {
    return this.pressed('j') || this.pressed('J');
  }

  get restartPressed() {
    return this.pressed('r') || this.pressed('R') || this.pressed('Enter');
  }
}
