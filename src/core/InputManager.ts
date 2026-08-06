import { Camera } from './Camera';

export interface MouseDragState {
  isDragging: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

export class InputManager {
  private canvas: HTMLCanvasElement;
  private camera: Camera;

  public mouseScreen: { x: number; y: number } = { x: 0, y: 0 };
  public mouseWorld: { x: number; y: number } = { x: 0, y: 0 };
  public isMouseDownLeft: boolean = false;
  public isMouseDownRight: boolean = false;
  
  public drag: MouseDragState = {
    isDragging: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
  };

  public keysPressed: Set<string> = new Set();
  
  // Callbacks
  public onLeftClick?: (worldPos: { x: number; y: number }, isShift: boolean) => void;
  public onRightClick?: (worldPos: { x: number; y: number }, isShift: boolean) => void;
  public onBoxSelect?: (startWorld: { x: number; y: number }, endWorld: { x: number; y: number }, isShift: boolean) => void;
  public onHotkeyPressed?: (key: string, ctrl: boolean) => void;

  constructor(canvas: HTMLCanvasElement, camera: Camera) {
    this.canvas = canvas;
    this.camera = camera;
    this.setupListeners();
  }

  private setupListeners() {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseScreen.x = e.clientX - rect.left;
      this.mouseScreen.y = e.clientY - rect.top;
      this.mouseWorld = this.camera.screenToWorld(this.mouseScreen.x, this.mouseScreen.y);

      if (this.isMouseDownLeft) {
        const dx = Math.abs(this.mouseScreen.x - this.drag.startX);
        const dy = Math.abs(this.mouseScreen.y - this.drag.startY);
        if (dx > 5 || dy > 5) {
          this.drag.isDragging = true;
        }
        this.drag.currentX = this.mouseScreen.x;
        this.drag.currentY = this.mouseScreen.y;
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      if (e.button === 0) { // Left click
        this.isMouseDownLeft = true;
        this.drag.startX = clickX;
        this.drag.startY = clickY;
        this.drag.currentX = clickX;
        this.drag.currentY = clickY;
        this.drag.isDragging = false;
      } else if (e.button === 2) { // Right click
        this.isMouseDownRight = true;
        const worldPos = this.camera.screenToWorld(clickX, clickY);
        if (this.onRightClick) {
          this.onRightClick(worldPos, e.shiftKey);
        }
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0 && this.isMouseDownLeft) {
        this.isMouseDownLeft = false;
        if (this.drag.isDragging) {
          const startWorld = this.camera.screenToWorld(this.drag.startX, this.drag.startY);
          const endWorld = this.camera.screenToWorld(this.drag.currentX, this.drag.currentY);
          if (this.onBoxSelect) {
            this.onBoxSelect(startWorld, endWorld, e.shiftKey);
          }
        } else {
          const worldPos = this.camera.screenToWorld(this.drag.startX, this.drag.startY);
          if (this.onLeftClick) {
            this.onLeftClick(worldPos, e.shiftKey);
          }
        }
        this.drag.isDragging = false;
      } else if (e.button === 2) {
        this.isMouseDownRight = false;
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const deltaZoom = e.deltaY < 0 ? 0.1 : -0.1;
      this.camera.zoomAt(this.mouseScreen.x, this.mouseScreen.y, deltaZoom);
    });

    window.addEventListener('keydown', (e) => {
      this.keysPressed.add(e.key.toLowerCase());

      if (this.onHotkeyPressed) {
        this.onHotkeyPressed(e.key.toLowerCase(), e.ctrlKey || e.metaKey);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysPressed.delete(e.key.toLowerCase());
    });
  }

  public update(deltaTime: number) {
    // Edge panning or Arrow keys / WASD
    let dx = 0;
    let dy = 0;

    if (this.keysPressed.has('arrowleft') || this.keysPressed.has('a')) dx -= 1;
    if (this.keysPressed.has('arrowright') || this.keysPressed.has('d')) dx += 1;
    if (this.keysPressed.has('arrowup') || this.keysPressed.has('w')) dy -= 1;
    if (this.keysPressed.has('arrowdown') || this.keysPressed.has('s')) dy += 1;

    // Screen edge pan
    const edgeMargin = 20;
    if (this.mouseScreen.x >= 0 && this.mouseScreen.x <= edgeMargin) dx -= 1;
    if (this.mouseScreen.x >= this.canvas.width - edgeMargin && this.mouseScreen.x <= this.canvas.width) dx += 1;
    if (this.mouseScreen.y >= 0 && this.mouseScreen.y <= edgeMargin) dy -= 1;
    if (this.mouseScreen.y >= this.canvas.height - edgeMargin && this.mouseScreen.y <= this.canvas.height) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      this.camera.move(dx * this.camera.panSpeed * deltaTime / this.camera.zoom, dy * this.camera.panSpeed * deltaTime / this.camera.zoom);
    }
  }
}
