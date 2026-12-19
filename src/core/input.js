export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.virtualKeys = new Set();
    this.pointers = new Map(); // id -> { x, y, startX, startY, downAt }
    this.isTouch = (() => {
      try {
        return window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
      } catch {
        return false;
      }
    })();

    this.handlers = {
      pointerDown: null,
      pointerMove: null,
      pointerUp: null,
      keyDown: null,
      keyUp: null,
    };

    this._onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      const code = e.code;
      const isRepeat = e.repeat;
      this.keys.add(code);
      if (!isRepeat && this.handlers.keyDown) this.handlers.keyDown(code, e);
    };
    this._onKeyUp = (e) => {
      const code = e.code;
      this.keys.delete(code);
      if (this.handlers.keyUp) this.handlers.keyUp(code, e);
    };
    this._onBlur = () => {
      this.keys.clear();
      this.virtualKeys.clear();
      this.pointers.clear();
    };
    this._onContextMenu = (e) => {
      e.preventDefault();
    };
    this._toCanvas = (clientX, clientY) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: clientX - r.left, y: clientY - r.top };
    };
    this._onPointerDown = (e) => {
      if (e.pointerType === 'touch') this.isTouch = true;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this.canvas.setPointerCapture?.(e.pointerId);
      const pt = this._toCanvas(e.clientX, e.clientY);
      const info = { id: e.pointerId, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y, downAt: performance.now(), pointerType: e.pointerType };
      this.pointers.set(e.pointerId, info);
      if (this.handlers.pointerDown) this.handlers.pointerDown(info);
    };
    this._onPointerMove = (e) => {
      const pt = this._toCanvas(e.clientX, e.clientY);
      const info = this.pointers.get(e.pointerId);
      if (info) {
        info.x = pt.x;
        info.y = pt.y;
        if (this.handlers.pointerMove) this.handlers.pointerMove(info);
      } else if (e.pointerType === 'mouse' && this.handlers.pointerMove) {
        this.handlers.pointerMove({ id: e.pointerId, x: pt.x, y: pt.y, hover: true });
      }
    };
    this._onPointerUp = (e) => {
      const pt = this._toCanvas(e.clientX, e.clientY);
      const info = this.pointers.get(e.pointerId) || { id: e.pointerId, x: pt.x, y: pt.y, startX: pt.x, startY: pt.y };
      info.x = pt.x;
      info.y = pt.y;
      this.pointers.delete(e.pointerId);
      if (this.handlers.pointerUp) this.handlers.pointerUp(info);
    };

    window.addEventListener('keydown', this._onKeyDown, { passive: false });
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    canvas.addEventListener('contextmenu', this._onContextMenu);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  setVirtualKey(code, down) {
    if (down) {
      const already = this.virtualKeys.has(code);
      this.virtualKeys.add(code);
      if (!already && this.handlers.keyDown) this.handlers.keyDown(code, { virtual: true });
    } else {
      const had = this.virtualKeys.delete(code);
      if (had && this.handlers.keyUp) this.handlers.keyUp(code, { virtual: true });
    }
  }

  triggerKey(code) {
    if (this.handlers.keyDown) this.handlers.keyDown(code, { virtual: true });
    if (this.handlers.keyUp) this.handlers.keyUp(code, { virtual: true });
  }

  isDown(...codes) {
    return codes.some((c) => this.keys.has(c) || this.virtualKeys.has(c));
  }

  bind(handlers = {}) {
    this.handlers = {
      pointerDown: handlers.pointerDown || null,
      pointerMove: handlers.pointerMove || null,
      pointerUp: handlers.pointerUp || null,
      keyDown: handlers.keyDown || null,
      keyUp: handlers.keyUp || null,
    };
    this.pointers.clear();
    this.virtualKeys.clear();
  }

  clearHandlers() {
    this.bind({});
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
  }
}
