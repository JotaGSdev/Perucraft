import { Building } from '../entities/Building';
import { Unit } from '../entities/Unit';
import { BuildingData } from '../factions/FactionData';
import { GameMap } from '../map/GameMap';
import { EconomySystem } from './EconomySystem';
import { SoundSystem } from '../core/SoundSystem';

export class BuildSystem {
  public activeGhostData: BuildingData | null = null;
  public ghostTileX: number = 0;
  public ghostTileY: number = 0;

  public startPlacement(buildingData: BuildingData) {
    this.activeGhostData = buildingData;
  }

  public cancelPlacement() {
    this.activeGhostData = null;
  }

  public updateGhostPosition(worldX: number, worldY: number) {
    if (!this.activeGhostData) return;
    this.ghostTileX = Math.floor(worldX / 32);
    this.ghostTileY = Math.floor(worldY / 32);
  }

  public placeBuilding(
    map: GameMap,
    economy: EconomySystem,
    playerId: number,
    tileX: number,
    tileY: number,
    data: BuildingData
  ): Building | null {
    if (!map.isAreaBuildable(tileX, tileY, data.sizeWidth, data.sizeHeight)) {
      return null;
    }

    if (!economy.deductResources(playerId, data.costGold, data.costSpecial)) {
      return null;
    }

    const building = new Building(`b_${Date.now()}_${Math.random()}`, playerId, tileX, tileY, data, false);
    map.setAreaBuildable(tileX, tileY, data.sizeWidth, data.sizeHeight, false, false);
    
    SoundSystem.getInstance().playClick();
    this.activeGhostData = null;
    return building;
  }

  public updateConstruction(buildings: Building[], units: Unit[], map: GameMap, deltaTime: number) {
    buildings.forEach((building) => {
      if (building.isConstructed) return;

      // Find workers currently ordered to build this building
      const builders = units.filter(
        (u) => u.ownerPlayerId === building.ownerPlayerId && u.data.isWorker && u.targetBuilding === building
      );

      let totalSpeedMultiplier = 0;
      builders.forEach((builder) => {
        // Distance check between builder and building center
        const dist = Math.hypot(builder.x - building.x, builder.y - building.y);
        const touchDist = building.radius + builder.radius + 15;

        if (dist <= touchDist) {
          totalSpeedMultiplier += 1.0;
        } else {
          // If not near yet, order move towards building
          if (builder.path.length === 0) {
            const startTileX = Math.floor(builder.x / 32);
            const startTileY = Math.floor(builder.y / 32);
            const path = map.pathfinding.findPath(startTileX, startTileY, building.tileX, building.tileY);
            builder.setMoveOrder(building.x, building.y, path);
            builder.targetBuilding = building; // preserve build order
          }
        }
      });

      if (totalSpeedMultiplier > 0) {
        // Progress speed scales with building base build time
        const baseBuildTime = Math.max(5, building.data.buildTime);
        const progressPerSec = (1.0 / baseBuildTime) * totalSpeedMultiplier;
        building.advanceConstruction(progressPerSec * deltaTime);

        if (building.isConstructed) {
          SoundSystem.getInstance().playBuildComplete();
          // Release builders to idle
          builders.forEach((b) => {
            b.targetBuilding = null;
            b.state = Unit['IDLE' as any] || 'IDLE';
          });
        }
      }
    });
  }
}
