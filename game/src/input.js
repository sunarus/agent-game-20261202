// Zeronom's Snow Dash — keyboard / pointer input.
// Main wires the callbacks; this module only translates raw events.
export class Input {
  constructor(canvas, handlers) {
    this.handlers = handlers;
    this.canvas = canvas;
    this.onKeyDown = this.onKeyDown.bind(this);
    this.onPointerDown = this.onPointerDown.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    canvas.addEventListener('pointerdown', this.onPointerDown);
  }

  onKeyDown(event) {
    const code = event.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      event.preventDefault();
      if (!event.repeat && this.handlers.onJump) this.handlers.onJump();
    } else if (code === 'Enter') {
      event.preventDefault();
      if (this.handlers.onStart) this.handlers.onStart();
    } else if (code === 'KeyR') {
      if (this.handlers.onRestart) this.handlers.onRestart();
    } else if (code === 'KeyM') {
      if (this.handlers.onMute) this.handlers.onMute();
    }
  }

  onPointerDown(event) {
    event.preventDefault();
    if (this.handlers.onJump) this.handlers.onJump();
  }

  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
  }
}
