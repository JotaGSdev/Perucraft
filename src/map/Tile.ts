export enum BiomeType {
  COSTA = 'COSTA',       // Desierto/Arenoso
  SIERRA = 'SIERRA',     // Andino/Rocoso/Pasto alto
  SELVA = 'SELVA'        // Amazónico/Denso
}

export enum TileType {
  GRASS = 'GRASS',
  SAND = 'SAND',
  ROCK = 'ROCK',
  WATER = 'WATER',
  JUNGLE_TREES = 'JUNGLE_TREES',
  GOLD_MINE = 'GOLD_MINE',
  HUACA_RESOURCE = 'HUACA_RESOURCE' // Nodo especial para favor/energía
}

export interface Tile {
  x: number; // Grid X
  y: number; // Grid Y
  biome: BiomeType;
  type: TileType;
  walkable: boolean;
  buildable: boolean;
  speedMultiplier: number;
  heightLevel: number; // 0: Normal, 1: Cerro/Loma (da más visión)
}

export const TILE_SIZE = 32; // 32x32 pixels per tile
