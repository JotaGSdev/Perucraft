export class Camera {
  public x: number = 0; // World coordinates of top-left visible area
  public y: number = 0;
  public width: number = 1280;
  public height: number = 720;
  public zoom: number = 1.0;
  public minZoom: number = 0.5;
  public maxZoom: number = 2.0;

  private mapWidthPx: number = 80 * 32;
  private mapHeightPx: number = 60 * 32;
  public panSpeed: number = 600; // pixels per second

  constructor(width: number, height: number, mapWidthPx: number, mapHeightPx: number) {
    this.width = width;
    this.height = height;
    this.mapWidthPx = mapWidthPx;
    this.mapHeightPx = mapHeightPx;
  }

  public setMapBounds(mapWidthPx: number, mapHeightPx: number) {
    this.mapWidthPx = mapWidthPx;
    this.mapHeightPx = mapHeightPx;
  }

  public resize(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.clamp();
  }

  public move(dx: number, dy: number) {
    this.x += dx;
    this.y += dy;
    this.clamp();
  }

  public centerOn(worldX: number, worldY: number) {
    this.x = worldX - (this.width / (2 * this.zoom));
    this.y = worldY - (this.height / (2 * this.zoom));
    this.clamp();
  }

  public zoomAt(screenX: number, screenY: number, deltaZoom: number) {
    const worldBefore = this.screenToWorld(screenX, screenY);
    this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, this.zoom + deltaZoom));
    const worldAfter = this.screenToWorld(screenX, screenY);

    this.x += worldBefore.x - worldAfter.x;
    this.y += worldBefore.y - worldAfter.y;
    this.clamp();
  }

  public clamp() {
    const visibleWidthWorld = this.width / this.zoom;
    const visibleHeightWorld = this.height / this.zoom;

    if (visibleWidthWorld >= this.mapWidthPx) {
      this.x = (this.mapWidthPx - visibleWidthWorld) / 2;
    } else {
      this.x = Math.max(0, Math.min(this.mapWidthPx - visibleWidthWorld, this.x));
    }

    if (visibleHeightWorld >= this.mapHeightPx) {
      this.y = (this.mapHeightPx - visibleHeightWorld) / 2;
    } else {
      this.y = Math.max(0, Math.min(this.mapHeightPx - visibleHeightWorld, this.y));
    }
  }

  public screenToWorld(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: this.x + screenX / this.zoom,
      y: this.y + screenY / this.zoom,
    };
  }

  public worldToScreen(worldX: number, worldY: number): { x: number; y: number } {
    return {
      x: (worldX - this.x) * this.zoom,
      y: (worldY - this.y) * this.zoom,
    };
  }

  public isVisible(worldX: number, worldY: number, radius: number = 32): boolean {
    const visibleW = this.width / this.zoom;
    const visibleH = this.height / this.zoom;

    return (
      worldX + radius >= this.x &&
      worldX - radius <= this.x + visibleW &&
      worldY + radius >= this.y &&
      worldY - radius <= this.y + visibleH
    );
  }
}
