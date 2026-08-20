export class InputController {
  constructor(controlRoot) {
    this.held = { left: false, right: false, jump: false };
    this.keyboardHeld = { left: false, right: false, jump: false };
    this.pressed = { jump: false };
    this.pointerMap = new Map();
    this.buttons = [...controlRoot.querySelectorAll('[data-control]')];
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerEnd = this.onPointerEnd.bind(this);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp, { passive: false });
    window.addEventListener('blur', () => this.reset());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.reset(); });
    this.buttons.forEach(button => {
      button.addEventListener('pointerdown', this.onPointerDown, { passive: false });
      button.addEventListener('pointerup', this.onPointerEnd, { passive: false });
      button.addEventListener('pointercancel', this.onPointerEnd, { passive: false });
      button.addEventListener('lostpointercapture', this.onPointerEnd, { passive: false });
      button.addEventListener('contextmenu', event => event.preventDefault());
    });
  }

  onKeyDown(event) {
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', Space: 'jump' };
    const control = map[event.code];
    if (!control) return;
    event.preventDefault();
    if (control === 'jump' && !this.held.jump) this.pressed.jump = true;
    this.keyboardHeld[control] = true;
    this.recalculate();
  }

  onKeyUp(event) {
    const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', Space: 'jump' };
    const control = map[event.code];
    if (!control) return;
    event.preventDefault();
    this.keyboardHeld[control] = false;
    this.recalculate();
  }

  onPointerDown(event) {
    event.preventDefault();
    const button = event.currentTarget;
    const control = button.dataset.control;
    button.setPointerCapture?.(event.pointerId);
    this.pointerMap.set(event.pointerId, control);
    if (control === 'jump' && !this.held.jump) this.pressed.jump = true;
    this.recalculate();
  }

  onPointerEnd(event) {
    event.preventDefault();
    this.pointerMap.delete(event.pointerId);
    this.recalculate();
  }

  recalculate() {
    const active = new Set(this.pointerMap.values());
    for (const key of Object.keys(this.held)) this.held[key] = active.has(key) || this.keyboardHeld[key] || false;
    this.buttons.forEach(button => button.classList.toggle('pressed', active.has(button.dataset.control)));
  }

  consumeJump() {
    const value = this.pressed.jump;
    this.pressed.jump = false;
    return value;
  }

  reset() {
    this.pointerMap.clear();
    Object.keys(this.held).forEach(key => { this.held[key] = false; });
    Object.keys(this.keyboardHeld).forEach(key => { this.keyboardHeld[key] = false; });
    this.pressed.jump = false;
    this.buttons.forEach(button => button.classList.remove('pressed'));
  }
}
