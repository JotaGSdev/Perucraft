import { Tile, TileType, BiomeType, TILE_SIZE } from './Tile';
import { FogOfWar } from './FogOfWar';
import { Pathfinding } from './Pathfinding';

export interface PlayerSpawn {
  playerId: number;
  tileX: number;
  tileY: number;
}

export class GameMap {
  public cols: number = 80;
  public rows: number = 60;
  public tiles: Tile[][] = [];
  public fogOfWar: FogOfWar;
  public pathfinding!: Pathfinding;
  public playerSpawns: PlayerSpawn[] = [];

  constructor(cols: number = 80, rows: number = 60) {
    this.cols = cols;
    this.rows = rows;
    this.fogOfWar = new FogOfWar(cols, rows);
    this.generateMap();
  }

  public generateMap() {
    this.tiles = [];
    for (let y = 0; y < this.rows; y++) {
      const row: Tile[] = [];
      for (let x = 0; x < this.cols; x++) {
        // Biome allocation based on Peruvian geography
        // West (x < 25): Costa Desértica
        // Center (25 <= x < 55): Sierra Andina
        // East (x >= 55): Selva Amazónica
        let biome = BiomeType.COSTA;
        let type = TileType.SAND;
        let speedMultiplier = 1.0;
        let walkable = true;
        let buildable = true;
        let heightLevel = 0;

        if (x < 25) {
          biome = BiomeType.COSTA;
          type = TileType.SAND;
          speedMultiplier = 1.0;
        } else if (x < 55) {
          biome = BiomeType.SIERRA;
          type = TileType.GRASS;
          speedMultiplier = 0.95;

          // Add hills and rocks in Sierra
          const noiseVal = Math.sin(x * 0.2) * Math.cos(y * 0.2);
          if (noiseVal > 0.6) {
            type = TileType.ROCK;
            walkable = false;
            buildable = false;
            heightLevel = 2;
          } else if (noiseVal > 0.3) {
            heightLevel = 1;
          }
        } else {
          biome = BiomeType.SELVA;
          type = TileType.GRASS;
          speedMultiplier = 0.8; // Selva penalizes movement speed by 20%

          const jungleNoise = Math.cos(x * 0.35) + Math.sin(y * 0.35);
          if (jungleNoise > 0.4) {
            type = TileType.JUNGLE_TREES;
            walkable = false;
            buildable = false;
          }
        }

        // Add border rocks/mountains
        if (x === 0 || y === 0 || x === this.cols - 1 || y === this.rows - 1) {
          type = TileType.ROCK;
          walkable = false;
          buildable = false;
        }

        row.push({
          x,
          y,
          biome,
          type,
          walkable,
          buildable,
          speedMultiplier,
          heightLevel,
        });
      }
      this.tiles.push(row);
    }

    this.setupSpawnsAndResources();
    this.pathfinding = new Pathfinding(this.cols, this.rows, this.tiles);
  }

  private setupSpawnsAndResources() {
    // Generate up to 8 spawn positions evenly around the map perimeter
    const spawnCoords = [
      { x: 10, y: 10 },
      { x: 70, y: 50 },
      { x: 70, y: 10 },
      { x: 10, y: 50 },
      { x: 40, y: 8 },
      { x: 40, y: 52 },
      { x: 10, y: 30 },
      { x: 70, y: 30 },
    ];

    this.playerSpawns = spawnCoords.map((pos, idx) => ({
      playerId: idx,
      tileX: pos.x,
      tileY: pos.y,
    }));

    // Clear area around spawn points & place Gold & Huaca deposits near each spawn
    this.playerSpawns.forEach((spawn) => {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const tx = spawn.tileX + dx;
          const ty = spawn.tileY + dy;
          if (tx >= 1 && tx < this.cols - 1 && ty >= 1 && ty < this.rows - 1) {
            const tile = this.tiles[ty][tx];
            tile.type = tile.biome === BiomeType.COSTA ? TileType.SAND : TileType.GRASS;
            tile.walkable = true;
            tile.buildable = true;
          }
        }
      }

      // Place Gold mine node right near spawn
      const gX = spawn.tileX + 5;
      const gY = spawn.tileY + 2;
      if (gX < this.cols - 1 && gY < this.rows - 1) {
        this.tiles[gY][gX].type = TileType.GOLD_MINE;
        this.tiles[gY][gX].walkable = false;
        this.tiles[gY][gX].buildable = false;
      }

      // Place Huaca / Special resource node near spawn
      const hX = spawn.tileX - 5;
      const hY = spawn.tileY - 2;
      if (hX > 0 && hY > 0) {
        this.tiles[hY][hX].type = TileType.HUACA_RESOURCE;
        this.tiles[hY][hX].walkable = false;
        this.tiles[hY][hX].buildable = false;
      }
    });

    // Add extra wild resource nodes across the map
    for (let i = 0; i < 15; i++) {
      const rx = Math.floor(15 + Math.random() * 50);
      const ry = Math.floor(10 + Math.random() * 40);
      if (this.tiles[ry][rx].walkable) {
        this.tiles[ry][rx].type = Math.random() > 0.5 ? TileType.GOLD_MINE : TileType.HUACA_RESOURCE;
        this.tiles[ry][rx].walkable = false;
        this.tiles[ry][rx].buildable = false;
      }
    }
  }

  public getTile(x: number, y: number): Tile | null {
    if (x < 0 || x >= this.cols || y < 0 || y >= this.rows) return null;
    return this.tiles[y][x];
  }

  public getTileAtWorld(worldX: number, worldY: number): Tile | null {
    const tileX = Math.floor(worldX / TILE_SIZE);
    const tileY = Math.floor(worldY / TILE_SIZE);
    return this.getTile(tileX, tileY);
  }

  public isAreaBuildable(startTileX: number, startTileY: number, sizeWidth: number, sizeHeight: number): boolean {
    for (let y = startTileY; y < startTileY + sizeHeight; y++) {
      for (let x = startTileX; x < startTileX + sizeWidth; x++) {
        const tile = this.getTile(x, y);
        if (!tile || !tile.buildable || !tile.walkable) {
          return false;
        }
      }
    }
    return true;
  }

  public setAreaBuildable(startTileX: number, startTileY: number, sizeWidth: number, sizeHeight: number, buildable: boolean, walkable: boolean) {
    for (let y = startTileY; y < startTileY + sizeHeight; y++) {
      for (let x = startTileX; x < startTileX + sizeWidth; x++) {
        const tile = this.getTile(x, y);
        if (tile) {
          tile.buildable = buildable;
          tile.walkable = walkable;
        }
      }
    }
  }
}
