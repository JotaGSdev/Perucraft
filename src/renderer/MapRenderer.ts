import { GameMap } from '../map/GameMap';
import { Camera } from '../core/Camera';
import { TileType, BiomeType, TILE_SIZE } from '../map/Tile';
import { FogState } from '../map/FogOfWar';

export class MapRenderer {
  public draw(ctx: CanvasRenderingContext2D, map: GameMap, camera: Camera, humanPlayerId: number = 0) {
    const startTileX = Math.max(0, Math.floor(camera.x / TILE_SIZE));
    const endTileX = Math.min(map.cols - 1, Math.ceil((camera.x + camera.width / camera.zoom) / TILE_SIZE));
    const startTileY = Math.max(0, Math.floor(camera.y / TILE_SIZE));
    const endTileY = Math.min(map.rows - 1, Math.ceil((camera.y + camera.height / camera.zoom) / TILE_SIZE));

    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    for (let y = startTileY; y <= endTileY; y++) {
      for (let x = startTileX; x <= endTileX; x++) {
        const tile = map.tiles[y][x];
        const fog = map.fogOfWar.getFog(humanPlayerId, x, y);

        const screenX = x * TILE_SIZE;
        const screenY = y * TILE_SIZE;

        if (fog === FogState.UNEXPLORED) {
          ctx.fillStyle = '#0a0a0c';
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
          continue;
        }

        // Base Biome & Tile Colors
        switch (tile.type) {
          case TileType.SAND:
            ctx.fillStyle = (x + y) % 2 === 0 ? '#E6C280' : '#DFB873';
            break;
          case TileType.GRASS:
            if (tile.biome === BiomeType.SELVA) {
              ctx.fillStyle = (x + y) % 2 === 0 ? '#1E5E3A' : '#195232';
            } else {
              ctx.fillStyle = (x + y) % 2 === 0 ? '#5B8C33' : '#52802D';
            }
            break;
          case TileType.ROCK:
            ctx.fillStyle = '#5A6268';
            break;
          case TileType.JUNGLE_TREES:
            ctx.fillStyle = '#143D24';
            break;
          case TileType.GOLD_MINE:
            ctx.fillStyle = '#DAA520';
            break;
          case TileType.HUACA_RESOURCE:
            ctx.fillStyle = '#8E44AD';
            break;
          default:
            ctx.fillStyle = '#333333';
        }

        ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);

        // Height shading
        if (tile.heightLevel > 0) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        }

        // Tile Grid Line (Subtle)
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.06)';
        ctx.lineWidth = 1;
        ctx.strokeRect(screenX, screenY, TILE_SIZE, TILE_SIZE);

        // Render Special Tile Details
        if (tile.type === TileType.JUNGLE_TREES) {
          ctx.fillStyle = '#0F2C1A';
          ctx.beginPath();
          ctx.arc(screenX + 16, screenY + 16, 12, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile.type === TileType.GOLD_MINE) {
          ctx.fillStyle = '#FFD700';
          ctx.beginPath();
          ctx.arc(screenX + 16, screenY + 16, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFF8DC';
          ctx.fillRect(screenX + 10, screenY + 10, 6, 6);
        } else if (tile.type === TileType.HUACA_RESOURCE) {
          // Pyramid shape
          ctx.fillStyle = '#BE90D4';
          ctx.beginPath();
          ctx.moveTo(screenX + 16, screenY + 4);
          ctx.lineTo(screenX + 28, screenY + 28);
          ctx.lineTo(screenX + 4, screenY + 28);
          ctx.closePath();
          ctx.fill();
        }

        // Explored Fog Shading (Greyed out)
        if (fog === FogState.EXPLORED) {
          ctx.fillStyle = 'rgba(10, 10, 15, 0.55)';
          ctx.fillRect(screenX, screenY, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    ctx.restore();
  }
}
