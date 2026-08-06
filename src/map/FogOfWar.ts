export enum FogState {
  UNEXPLORED = 0,
  EXPLORED = 1,
  VISIBLE = 2
}

export class FogOfWar {
  public cols: number;
  public rows: number;
  // Matrix for each player: playerId -> Uint8Array
  private playerFogs: Map<number, Uint8Array> = new Map();

  constructor(cols: number, rows: number) {
    this.cols = cols;
    this.rows = rows;
  }

  public initPlayer(playerId: number) {
    const size = this.cols * this.rows;
    this.playerFogs.set(playerId, new Uint8Array(size)); // default 0 (UNEXPLORED)
  }

  public getFog(playerId: number, x: number, y: number): FogState {
    const fog = this.playerFogs.get(playerId);
    if (!fog || x < 0 || x >= this.cols || y < 0 || y >= this.rows) {
      return FogState.UNEXPLORED;
    }
    return fog[y * this.cols + x] as FogState;
  }

  public resetVisibility(playerId: number) {
    const fog = this.playerFogs.get(playerId);
    if (!fog) return;

    for (let i = 0; i < fog.length; i++) {
      if (fog[i] === FogState.VISIBLE) {
        fog[i] = FogState.EXPLORED;
      }
    }
  }

  public revealCircle(playerId: number, centerTileX: number, centerTileY: number, radiusTiles: number) {
    const fog = this.playerFogs.get(playerId);
    if (!fog) return;

    const rSq = radiusTiles * radiusTiles;
    const minX = Math.max(0, Math.floor(centerTileX - radiusTiles));
    const maxX = Math.min(this.cols - 1, Math.ceil(centerTileX + radiusTiles));
    const minY = Math.max(0, Math.floor(centerTileY - radiusTiles));
    const maxY = Math.min(this.rows - 1, Math.ceil(centerTileY + radiusTiles));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - centerTileX;
        const dy = y - centerTileY;
        if (dx * dx + dy * dy <= rSq) {
          fog[y * this.cols + x] = FogState.VISIBLE;
        }
      }
    }
  }
}
