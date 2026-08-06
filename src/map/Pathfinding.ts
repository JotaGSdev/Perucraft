import { Tile, TileType } from './Tile';

interface PathNode {
  x: number;
  y: number;
  g: number;
  h: number;
  f: number;
  parent: PathNode | null;
}

export class Pathfinding {
  private cols: number;
  private rows: number;
  private tiles: Tile[][];

  constructor(cols: number, rows: number, tiles: Tile[][]) {
    this.cols = cols;
    this.rows = rows;
    this.tiles = tiles;
  }

  public findPath(startX: number, startY: number, targetX: number, targetY: number): { x: number; y: number }[] {
    // Clamp coordinates
    startX = Math.max(0, Math.min(this.cols - 1, Math.floor(startX)));
    startY = Math.max(0, Math.min(this.rows - 1, Math.floor(startY)));
    targetX = Math.max(0, Math.min(this.cols - 1, Math.floor(targetX)));
    targetY = Math.max(0, Math.min(this.rows - 1, Math.floor(targetY)));

    if (startX === targetX && startY === targetY) {
      return [{ x: startX, y: startY }];
    }

    // If target tile is non-walkable, find closest walkable neighbor
    if (!this.tiles[targetY][targetX].walkable) {
      const neighbor = this.getClosestWalkableNeighbor(targetX, targetY);
      if (!neighbor) return [];
      targetX = neighbor.x;
      targetY = neighbor.y;
    }

    const openList: PathNode[] = [];
    const closedSet: Set<string> = new Set();
    const nodeMap: Map<string, PathNode> = new Map();

    const startNode: PathNode = {
      x: startX,
      y: startY,
      g: 0,
      h: this.heuristic(startX, startY, targetX, targetY),
      f: 0,
      parent: null,
    };
    startNode.f = startNode.g + startNode.h;

    openList.push(startNode);
    nodeMap.set(`${startX},${startY}`, startNode);

    let maxSteps = 1500; // Limit iterations to maintain 60 FPS
    while (openList.length > 0 && maxSteps-- > 0) {
      // Get lowest f score
      let currentIndex = 0;
      for (let i = 1; i < openList.length; i++) {
        if (openList[i].f < openList[currentIndex].f) {
          currentIndex = i;
        }
      }

      const current = openList[currentIndex];

      if (current.x === targetX && current.y === targetY) {
        // Reconstruct path
        const path: { x: number; y: number }[] = [];
        let curr: PathNode | null = current;
        while (curr) {
          path.push({ x: curr.x, y: curr.y });
          curr = curr.parent;
        }
        return path.reverse();
      }

      openList.splice(currentIndex, 1);
      closedSet.add(`${current.x},${current.y}`);

      // Check 8 direction neighbors
      const neighbors = [
        { x: current.x + 1, y: current.y, cost: 1 },
        { x: current.x - 1, y: current.y, cost: 1 },
        { x: current.x, y: current.y + 1, cost: 1 },
        { x: current.x, y: current.y - 1, cost: 1 },
        { x: current.x + 1, y: current.y + 1, cost: 1.414 },
        { x: current.x - 1, y: current.y + 1, cost: 1.414 },
        { x: current.x + 1, y: current.y - 1, cost: 1.414 },
        { x: current.x - 1, y: current.y - 1, cost: 1.414 },
      ];

      for (const n of neighbors) {
        if (n.x < 0 || n.x >= this.cols || n.y < 0 || n.y >= this.rows) continue;
        if (closedSet.has(`${n.x},${n.y}`)) continue;

        const tile = this.tiles[n.y][n.x];
        if (!tile.walkable) continue;

        // Extra terrain penalty
        let penalty = 1 / tile.speedMultiplier;
        const gScore = current.g + n.cost * penalty;
        const key = `${n.x},${n.y}`;
        let neighborNode = nodeMap.get(key);

        if (!neighborNode) {
          neighborNode = {
            x: n.x,
            y: n.y,
            g: gScore,
            h: this.heuristic(n.x, n.y, targetX, targetY),
            f: 0,
            parent: current,
          };
          neighborNode.f = neighborNode.g + neighborNode.h;
          openList.push(neighborNode);
          nodeMap.set(key, neighborNode);
        } else if (gScore < neighborNode.g) {
          neighborNode.g = gScore;
          neighborNode.f = neighborNode.g + neighborNode.h;
          neighborNode.parent = current;
        }
      }
    }

    return [];
  }

  private heuristic(x1: number, y1: number, x2: number, y2: number): number {
    return Math.hypot(x2 - x1, y2 - y1);
  }

  private getClosestWalkableNeighbor(x: number, y: number): { x: number; y: number } | null {
    for (let r = 1; r <= 3; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < this.cols && ny >= 0 && ny < this.rows) {
            if (this.tiles[ny][nx].walkable) {
              return { x: nx, y: ny };
            }
          }
        }
      }
    }
    return null;
  }
}
