export interface InputCallbacks {
  onJumpPressed: () => void;
  onPausePressed: () => void;
  onQuickRestartPressed: () => void;
}

export class InputManager {
  private slideHeld = false;
  private jumpBufferTimer = 0;
  private touchStartY: number | null = null;
  private touchStartTime = 0;
  private callbacks: InputCallbacks;
  private targetEl: HTMLElement | null = null;

  constructor(callbacks: InputCallbacks) {
    this.callbacks = callbacks;
  }

  attach(el: HTMLElement) {
    this.targetEl = el;
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    el.addEventListener('pointerdown', this.handlePointerDown);
    el.addEventListener('pointermove', this.handlePointerMove);
    el.addEventListener('pointerup', this.handlePointerUp);
    el.addEventListener('pointercancel', this.handlePointerUp);
  }

  detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    if (this.targetEl) {
      this.targetEl.removeEventListener('pointerdown', this.handlePointerDown);
      this.targetEl.removeEventListener('pointermove', this.handlePointerMove);
      this.targetEl.removeEventListener('pointerup', this.handlePointerUp);
      this.targetEl.removeEventListener('pointercancel', this.handlePointerUp);
      this.targetEl = null;
    }
  }

  update(dt: number) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
  }

  consumeJumpBuffer(): boolean {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  isSlideHeld(): boolean {
    return this.slideHeld;
  }

  clear() {
    this.slideHeld = false;
    this.jumpBufferTimer = 0;
    this.touchStartY = null;
  }

  private triggerJump() {
    this.jumpBufferTimer = 0.12; // 120ms input buffer
    this.callbacks.onJumpPressed();
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      e.preventDefault();
      if (!e.repeat) {
        this.callbacks.onQuickRestartPressed();
        this.triggerJump();
      }
    } else if (code === 'Enter') {
      if (!e.repeat) this.callbacks.onQuickRestartPressed();
    } else if (code === 'ArrowDown' || code === 'KeyS') {
      e.preventDefault();
      this.slideHeld = true;
    } else if (code === 'KeyP' || code === 'Escape') {
      if (!e.repeat) this.callbacks.onPausePressed();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const code = e.code;
    if (code === 'ArrowDown' || code === 'KeyS') {
      this.slideHeld = false;
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    this.touchStartY = e.clientY;
    this.touchStartTime = performance.now();
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.touchStartY === null) return;
    const dy = e.clientY - this.touchStartY;
    if (dy > 36) {
      this.slideHeld = true;
    }
  };

  private handlePointerUp = () => {
    if (this.touchStartY === null) return;
    const elapsed = performance.now() - this.touchStartTime;
    if (!this.slideHeld && elapsed < 350) {
      this.triggerJump();
    }
    this.touchStartY = null;
    this.slideHeld = false;
  };
}