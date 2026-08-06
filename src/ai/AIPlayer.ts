import { FactionType, FACTIONS, BuildingData } from '../factions/FactionData';
import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';
import { ResourceNode, ResourceType } from '../entities/ResourceNode';
import { GameMap } from '../map/GameMap';
import { EconomySystem } from '../systems/EconomySystem';
import { BuildSystem } from '../systems/BuildSystem';

export class AIPlayer {
  public playerId: number;
  public faction: FactionType;
  private buildTimer: number = 0;
  private trainTimer: number = 0;
  private attackTimer: number = 0;

  constructor(playerId: number, faction: FactionType) {
    this.playerId = playerId;
    this.faction = faction;
  }

  public update(
    map: GameMap,
    economy: EconomySystem,
    buildSystem: BuildSystem,
    units: Unit[],
    buildings: Building[],
    resources: ResourceNode[],
    humanPlayerId: number,
    deltaTime: number
  ) {
    const myUnits = units.filter((u) => u.ownerPlayerId === this.playerId && !u.isDead);
    const myBuildings = buildings.filter((b) => b.ownerPlayerId === this.playerId && !b.isDead);
    const myEco = economy.getEconomy(this.playerId);

    if (!myEco) return;

    // 1. Assign Idle Workers to gather resources or build unfinished buildings
    const myWorkers = myUnits.filter((u) => u.data.isWorker);
    const unfinishedBuilding = myBuildings.find((b) => !b.isConstructed);

    myWorkers.forEach((w) => {
      if (w.state === Unit['IDLE' as any] || !w.targetResource) {
        if (unfinishedBuilding) {
          w.setBuildOrder(unfinishedBuilding);
        } else {
          // Gather nearest gold or special resource node
          const targetRes = this.findNearestResource(w.x, w.y, resources);
          if (targetRes) {
            w.setGatherOrder(targetRes);
          }
        }
      }
    });

    // 2. Build Infrastructure (HQ, Storage/Tambo, Barracks, Defense Tower)
    this.buildTimer += deltaTime;
    if (this.buildTimer >= 8.0) {
      this.buildTimer = 0;
      this.manageBuildingConstruction(map, economy, buildSystem, myBuildings, myWorkers, resources);
    }

    // 3. Train Units at available constructed buildings
    this.trainTimer += deltaTime;
    if (this.trainTimer >= 5.0) {
      this.trainTimer = 0;
      this.manageUnitTraining(myBuildings, economy, myEco.supplyUsed, myEco.supplyMax);
    }

    // 4. Attack Order: Assemble army and attack human player base
    this.attackTimer += deltaTime;
    if (this.attackTimer >= 35.0) {
      this.attackTimer = 0;
      this.launchAttack(myUnits, units, buildings, humanPlayerId, map);
    }
  }

  private manageBuildingConstruction(
    map: GameMap,
    economy: EconomySystem,
    buildSystem: BuildSystem,
    myBuildings: Building[],
    myWorkers: Unit[],
    resources: ResourceNode[]
  ) {
    if (myWorkers.length === 0) return;

    const factionDef = FACTIONS[this.faction];
    const bDefKeys = Object.keys(factionDef.buildings);
    const hqKey = bDefKeys.find((k) => factionDef.buildings[k].isHQ) || bDefKeys[0];
    const supplyKey = bDefKeys.find((k) => factionDef.buildings[k].supplyProvided > 0 && !factionDef.buildings[k].isHQ) || bDefKeys[1];
    const barracksKey = bDefKeys.find((k) => factionDef.buildings[k].trainsUnits.length > 0 && !factionDef.buildings[k].isHQ) || bDefKeys[2];
    const towerKey = bDefKeys.find((k) => factionDef.buildings[k].isDefenseTower) || bDefKeys[3];

    const mainHQ = myBuildings.find((b) => b.data.isHQ);
    if (!mainHQ) return;

    // Decide what to build
    let buildingToBuild: BuildingData | null = null;
    const supplyBuildingCount = myBuildings.filter((b) => b.data.supplyProvided > 0 && !b.data.isHQ).length;
    const barracksCount = myBuildings.filter((b) => b.data.trainsUnits.length > 0 && !b.data.isHQ).length;
    const towerCount = myBuildings.filter((b) => b.data.isDefenseTower).length;

    if (supplyBuildingCount < 2) {
      buildingToBuild = factionDef.buildings[supplyKey];
    } else if (barracksCount < 2) {
      buildingToBuild = factionDef.buildings[barracksKey];
    } else if (towerCount < 2) {
      buildingToBuild = factionDef.buildings[towerKey];
    }

    if (buildingToBuild && economy.canAfford(this.playerId, buildingToBuild.costGold, buildingToBuild.costSpecial)) {
      // Find open tile near HQ
      const spawnTileX = mainHQ.tileX + Math.floor(Math.random() * 8) - 4;
      const spawnTileY = mainHQ.tileY + Math.floor(Math.random() * 8) - 4;

      if (map.isAreaBuildable(spawnTileX, spawnTileY, buildingToBuild.sizeWidth, buildingToBuild.sizeHeight)) {
        const newB = buildSystem.placeBuilding(map, economy, this.playerId, spawnTileX, spawnTileY, buildingToBuild);
        if (newB) {
          buildingsPush: {
            // Worker will pick this up automatically in update()
          }
        }
      }
    }
  }

  private manageUnitTraining(myBuildings: Building[], economy: EconomySystem, supplyUsed: number, supplyMax: number) {
    if (supplyUsed >= supplyMax) return;

    myBuildings.forEach((b) => {
      if (!b.isConstructed || b.productionQueue.length >= 3) return;

      // Train workers at HQ if under 6
      if (b.data.isHQ) {
        const workerId = b.data.trainsUnits[0];
        const uDef = FACTIONS[this.faction].units[workerId];
        if (uDef && economy.canAfford(this.playerId, uDef.costGold, uDef.costSpecial, uDef.supplyCost)) {
          economy.deductResources(this.playerId, uDef.costGold, uDef.costSpecial, uDef.supplyCost);
          b.productionQueue.push({ unitId: workerId, totalTime: uDef.buildTime, timeRemaining: uDef.buildTime });
        }
      } else if (b.data.trainsUnits.length > 0) {
        // Train combat unit
        const combatUnitId = b.data.trainsUnits[Math.floor(Math.random() * b.data.trainsUnits.length)];
        const uDef = FACTIONS[this.faction].units[combatUnitId];
        if (uDef && economy.canAfford(this.playerId, uDef.costGold, uDef.costSpecial, uDef.supplyCost)) {
          economy.deductResources(this.playerId, uDef.costGold, uDef.costSpecial, uDef.supplyCost);
          b.productionQueue.push({ unitId: combatUnitId, totalTime: uDef.buildTime, timeRemaining: uDef.buildTime });
        }
      }
    });
  }

  private launchAttack(myUnits: Unit[], units: Unit[], buildings: Building[], targetPlayerId: number, map: GameMap) {
    const combatUnits = myUnits.filter((u) => !u.data.isWorker);
    if (combatUnits.length < 4) return; // Wait for at least 4 warriors

    // Target human player HQ or units
    const enemyHQ = buildings.find((b) => b.ownerPlayerId === targetPlayerId && b.data.isHQ && !b.isDead);
    const targetPos = enemyHQ ? { x: enemyHQ.x, y: enemyHQ.y } : { x: map.cols * 16, y: map.rows * 16 };

    combatUnits.forEach((u) => {
      const startTileX = Math.floor(u.x / 32);
      const startTileY = Math.floor(u.y / 32);
      const targetTileX = Math.floor(targetPos.x / 32);
      const targetTileY = Math.floor(targetPos.y / 32);

      const path = map.pathfinding.findPath(startTileX, startTileY, targetTileX, targetTileY);
      u.setMoveOrder(targetPos.x, targetPos.y, path);
    });
  }

  private findNearestResource(x: number, y: number, resources: ResourceNode[]): ResourceNode | null {
    let nearest: ResourceNode | null = null;
    let minDist = 99999;
    resources.forEach((r) => {
      if (r.isDead || r.amountRemaining <= 0) return;
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < minDist) {
        minDist = d;
        nearest = r;
      }
    });
    return nearest;
  }
}
