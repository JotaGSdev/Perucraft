import { GameMap } from '../map/GameMap';
import { Camera } from '../core/Camera';
import { InputManager } from '../core/InputManager';
import { EconomySystem } from '../systems/EconomySystem';
import { SelectionSystem } from '../systems/SelectionSystem';
import { BuildSystem } from '../systems/BuildSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { AIPlayer } from '../ai/AIPlayer';
import { Unit, UnitState } from '../entities/Unit';
import { Building } from '../entities/Building';
import { ResourceNode, ResourceType } from '../entities/ResourceNode';
import { MapRenderer } from '../renderer/MapRenderer';
import { EntityRenderer } from '../renderer/EntityRenderer';
import { EffectsRenderer } from '../renderer/EffectsRenderer';
import { UIRenderer } from '../renderer/UIRenderer';
import { MenuUI, GameSettings } from '../ui/MenuUI';
import { FactionType, FACTIONS } from '../factions/FactionData';
import { SoundSystem } from './SoundSystem';

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private camera: Camera;
  private inputManager: InputManager;
  private map: GameMap;

  // Systems
  private economySystem: EconomySystem;
  private selectionSystem: SelectionSystem;
  private buildSystem: BuildSystem;
  private combatSystem: CombatSystem;
  private aiPlayers: AIPlayer[] = [];

  // Renderers
  private mapRenderer: MapRenderer;
  private entityRenderer: EntityRenderer;
  private effectsRenderer: EffectsRenderer;
  private uiRenderer: UIRenderer;
  private menuUI: MenuUI;

  // Game Entities
  public units: Unit[] = [];
  public buildings: Building[] = [];
  public resources: ResourceNode[] = [];

  private humanPlayerId: number = 0;
  private isRunning: boolean = false;
  private lastTime: number = 0;
  private isAttackMoveMode: boolean = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;

    this.resizeCanvas();
    window.addEventListener('resize', () => this.resizeCanvas());

    this.map = new GameMap(80, 60);
    this.camera = new Camera(this.canvas.width, this.canvas.height, this.map.cols * 32, this.map.rows * 32);

    this.inputManager = new InputManager(this.canvas, this.camera);
    this.economySystem = new EconomySystem();
    this.selectionSystem = new SelectionSystem();
    this.buildSystem = new BuildSystem();
    this.combatSystem = new CombatSystem();

    this.mapRenderer = new MapRenderer();
    this.entityRenderer = new EntityRenderer();
    this.effectsRenderer = new EffectsRenderer();
    this.uiRenderer = new UIRenderer();

    this.menuUI = new MenuUI();
    this.menuUI.onStartGame = (settings) => this.startGame(settings);

    this.setupInputHandlers();
    this.menuUI.showMenu();
  }

  private resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    if (this.camera) {
      this.camera.resize(this.canvas.width, this.canvas.height);
    }
  }

  public startGame(settings: GameSettings) {
    this.units = [];
    this.buildings = [];
    this.resources = [];
    this.aiPlayers = [];
    this.economySystem = new EconomySystem();

    this.map.generateMap();
    this.map.fogOfWar.initPlayer(this.humanPlayerId);

    // Init Human Player (Spawn 0)
    const humanSpawn = this.map.playerSpawns[0];
    this.economySystem.initPlayer(this.humanPlayerId, settings.humanFaction, 500, 150);
    this.spawnStartingBase(this.humanPlayerId, settings.humanFaction, humanSpawn.tileX, humanSpawn.tileY);

    this.camera.centerOn(humanSpawn.tileX * 32, humanSpawn.tileY * 32);

    // Init AI Opponents (Spawns 1 to aiCount)
    const aiFactions = [FactionType.IBERICA, FactionType.NAZCA, FactionType.SOL];
    for (let i = 1; i <= settings.aiCount; i++) {
      const aiPlayerId = i;
      const aiFaction = aiFactions[(i - 1) % aiFactions.length];
      const aiSpawn = this.map.playerSpawns[i];

      this.map.fogOfWar.initPlayer(aiPlayerId);
      this.economySystem.initPlayer(aiPlayerId, aiFaction, 500, 150);
      this.aiPlayers.push(new AIPlayer(aiPlayerId, aiFaction));
      this.spawnStartingBase(aiPlayerId, aiFaction, aiSpawn.tileX, aiSpawn.tileY);
    }

    // Populate resource nodes from map grid
    for (let y = 0; y < this.map.rows; y++) {
      for (let x = 0; x < this.map.cols; x++) {
        const t = this.map.tiles[y][x];
        if (t.type === 'GOLD_MINE' as any) {
          this.resources.push(new ResourceNode(`res_g_${x}_${y}`, (x + 0.5) * 32, (y + 0.5) * 32, ResourceType.GOLD, 2500));
        } else if (t.type === 'HUACA_RESOURCE' as any) {
          this.resources.push(new ResourceNode(`res_h_${x}_${y}`, (x + 0.5) * 32, (y + 0.5) * 32, ResourceType.SPECIAL, 2000));
        }
      }
    }

    this.isRunning = true;
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  private spawnStartingBase(playerId: number, faction: FactionType, tileX: number, tileY: number) {
    const factionDef = FACTIONS[faction];
    const bDefKeys = Object.keys(factionDef.buildings);
    const hqKey = bDefKeys.find((k) => factionDef.buildings[k].isHQ) || bDefKeys[0];
    const workerKey = Object.keys(factionDef.units).find((k) => factionDef.units[k].isWorker) || Object.keys(factionDef.units)[0];

    // Spawn Town Center HQ
    const hqData = factionDef.buildings[hqKey];
    const hq = new Building(`hq_${playerId}`, playerId, tileX, tileY, hqData, true);
    this.buildings.push(hq);
    this.map.setAreaBuildable(tileX, tileY, hqData.sizeWidth, hqData.sizeHeight, false, false);

    // Spawn 5 Workers around HQ
    const wData = factionDef.units[workerKey];
    for (let i = 0; i < 5; i++) {
      const wx = (tileX + 2 + (i % 3) * 1.5) * 32;
      const wy = (tileY + 5 + Math.floor(i / 3) * 1.5) * 32;
      this.units.push(new Unit(`u_w_${playerId}_${i}`, playerId, wx, wy, wData));
    }
  }

  private setupInputHandlers() {
    this.inputManager.onLeftClick = (worldPos, isShift) => {
      // Check building ghost placement
      if (this.buildSystem.activeGhostData) {
        const tx = this.buildSystem.ghostTileX;
        const ty = this.buildSystem.ghostTileY;
        const newBuilding = this.buildSystem.placeBuilding(
          this.map,
          this.economySystem,
          this.humanPlayerId,
          tx,
          ty,
          this.buildSystem.activeGhostData
        );
        if (newBuilding) {
          this.buildings.push(newBuilding);
          // Auto assign selected workers to build it!
          const workers = this.selectionSystem.getSelectedUnits().filter((u) => u.data.isWorker);
          workers.forEach((w) => w.setBuildOrder(newBuilding));
        }
        return;
      }

      // Check Attack-Move left click target
      if (this.isAttackMoveMode) {
        const selectedUnits = this.selectionSystem.getSelectedUnits().filter((u) => u.ownerPlayerId === this.humanPlayerId);
        selectedUnits.forEach((u) => {
          const startTileX = Math.floor(u.x / 32);
          const startTileY = Math.floor(u.y / 32);
          const targetTileX = Math.floor(worldPos.x / 32);
          const targetTileY = Math.floor(worldPos.y / 32);
          const path = this.map.pathfinding.findPath(startTileX, startTileY, targetTileX, targetTileY);
          u.setAttackMoveOrder(worldPos.x, worldPos.y, path);
        });
        this.isAttackMoveMode = false;
        SoundSystem.getInstance().playAttack();
        return;
      }

      // Check click on UI bottom bar HUD
      if (this.inputManager.mouseScreen.y >= this.canvas.height - 160) {
        this.handleHUDClick(this.inputManager.mouseScreen.x, this.inputManager.mouseScreen.y);
        return;
      }

      // World click entity selection
      const clickedEntity = this.findEntityAtWorld(worldPos.x, worldPos.y);
      this.selectionSystem.selectSingle(clickedEntity, isShift);
    };

    this.inputManager.onRightClick = (worldPos, isShift) => {
      if (this.buildSystem.activeGhostData) {
        this.buildSystem.cancelPlacement();
        return;
      }

      this.isAttackMoveMode = false;
      const selectedUnits = this.selectionSystem.getSelectedUnits().filter((u) => u.ownerPlayerId === this.humanPlayerId);
      if (selectedUnits.length === 0) return;

      const targetEntity = this.findEntityAtWorld(worldPos.x, worldPos.y);

      selectedUnits.forEach((unit) => {
        if (targetEntity) {
          if (targetEntity.ownerPlayerId !== this.humanPlayerId && targetEntity.ownerPlayerId !== -1) {
            // Attack Enemy
            unit.setAttackOrder(targetEntity);
          } else if (targetEntity instanceof ResourceNode && unit.data.isWorker) {
            // Gather Resource
            unit.setGatherOrder(targetEntity);
          } else if (targetEntity instanceof Building && !targetEntity.isConstructed && unit.data.isWorker) {
            // Build unfinished structure
            unit.setBuildOrder(targetEntity);
          }
        } else {
          // Move Order with Pathfinding
          const startTileX = Math.floor(unit.x / 32);
          const startTileY = Math.floor(unit.y / 32);
          const targetTileX = Math.floor(worldPos.x / 32);
          const targetTileY = Math.floor(worldPos.y / 32);

          const path = this.map.pathfinding.findPath(startTileX, startTileY, targetTileX, targetTileY);
          unit.setMoveOrder(worldPos.x, worldPos.y, path);
        }
      });

      SoundSystem.getInstance().playSelect();
    };

    this.inputManager.onBoxSelect = (startWorld, endWorld, isShift) => {
      if (this.inputManager.mouseScreen.y < this.canvas.height - 160) {
        this.selectionSystem.selectBox([...this.units, ...this.buildings], startWorld, endWorld, isShift, this.humanPlayerId);
      }
    };

    // Hotkeys (A: Attack-Move, S: Stop, H: Hold Position, Ctrl+1..9: Control groups)
    this.inputManager.onHotkeyPressed = (key, ctrl) => {
      const selectedUnits = this.selectionSystem.getSelectedUnits().filter((u) => u.ownerPlayerId === this.humanPlayerId);

      if (ctrl && key >= '1' && key <= '9') {
        const groupNum = parseInt(key, 10);
        this.selectionSystem.setControlGroup(groupNum);
        return;
      } else if (!ctrl && key >= '1' && key <= '9') {
        const groupNum = parseInt(key, 10);
        this.selectionSystem.selectControlGroup(groupNum);
        return;
      }

      if (key === 'a') {
        this.isAttackMoveMode = true;
      } else if (key === 's') {
        selectedUnits.forEach((u) => u.stopOrders());
      } else if (key === 'h') {
        selectedUnits.forEach((u) => u.holdPositionOrder());
      }
    };
  }

  private handleHUDClick(screenX: number, screenY: number) {
    const hudTop = this.canvas.height - 160;

    // Check Minimap Click
    if (screenX >= 10 && screenX <= 210 && screenY >= hudTop + 10 && screenY <= hudTop + 150) {
      const relX = (screenX - 10) / 200;
      const relY = (screenY - (hudTop + 10)) / 140;
      this.camera.centerOn(relX * this.map.cols * 32, relY * this.map.rows * 32);
      return;
    }

    // Check Command Grid Click (Right side)
    const cmdPanelX = this.canvas.width - 230;
    if (screenX >= cmdPanelX + 10 && screenX <= cmdPanelX + 210) {
      const relX = screenX - (cmdPanelX + 10);
      const relY = screenY - (hudTop + 10);
      const col = Math.floor(relX / 100);
      const row = Math.floor(relY / 55);
      const btnIdx = row * 2 + col;

      const selectedUnits = this.selectionSystem.getSelectedUnits();
      const selectedBuilding = this.selectionSystem.getSelectedBuilding();
      const humanEco = this.economySystem.getEconomy(this.humanPlayerId);
      if (!humanEco) return;

      const factionDef = FACTIONS[humanEco.faction];

      if (selectedUnits.some((u) => u.data.isWorker)) {
        const bKeys = Object.keys(factionDef.buildings);
        if (btnIdx >= 0 && btnIdx < bKeys.length) {
          const bDef = factionDef.buildings[bKeys[btnIdx]];
          this.buildSystem.startPlacement(bDef);
        }
      } else if (selectedBuilding && selectedBuilding.isConstructed && selectedBuilding.data.trainsUnits.length > 0) {
        if (btnIdx >= 0 && btnIdx < selectedBuilding.data.trainsUnits.length) {
          const unitId = selectedBuilding.data.trainsUnits[btnIdx];
          const uDef = factionDef.units[unitId];

          if (uDef && this.economySystem.canAfford(this.humanPlayerId, uDef.costGold, uDef.costSpecial, uDef.supplyCost)) {
            this.economySystem.deductResources(this.humanPlayerId, uDef.costGold, uDef.costSpecial, uDef.supplyCost);
            selectedBuilding.productionQueue.push({
              unitId,
              totalTime: uDef.buildTime,
              timeRemaining: uDef.buildTime,
            });
            SoundSystem.getInstance().playUnitCreated();
          }
        }
      }
    }
  }

  private findEntityAtWorld(worldX: number, worldY: number): Unit | Building | ResourceNode | null {
    const clickedUnit = this.units.find((u) => !u.isDead && Math.hypot(u.x - worldX, u.y - worldY) <= u.radius);
    if (clickedUnit) return clickedUnit;

    const clickedBuilding = this.buildings.find((b) => {
      if (b.isDead) return false;
      const px = b.tileX * 32;
      const py = b.tileY * 32;
      const pw = b.data.sizeWidth * 32;
      const ph = b.data.sizeHeight * 32;
      return worldX >= px && worldX <= px + pw && worldY >= py && worldY <= py + ph;
    });
    if (clickedBuilding) return clickedBuilding;

    const clickedRes = this.resources.find((r) => !r.isDead && Math.hypot(r.x - worldX, r.y - worldY) <= r.radius);
    if (clickedRes) return clickedRes;

    return null;
  }

  private gameLoop(currentTime: number) {
    if (!this.isRunning) return;

    const deltaTime = Math.min(0.1, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    this.update(deltaTime);
    this.render();

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  private update(deltaTime: number) {
    this.inputManager.update(deltaTime);

    // Update Building construction & Completed unit train queues
    this.buildSystem.updateConstruction(this.buildings, this.units, this.map, deltaTime);
    this.buildings.forEach((b) => {
      b.update(deltaTime);
      if (b.isConstructed && b.productionQueue.length > 0) {
        const current = b.productionQueue[0];
        if (current.timeRemaining <= 0) {
          b.productionQueue.shift();
          // Spawn completed unit next to building
          const eco = this.economySystem.getEconomy(b.ownerPlayerId);
          if (eco) {
            const uDef = FACTIONS[eco.faction].units[current.unitId];
            if (uDef) {
              const spawnX = b.x + (Math.random() * 40 - 20);
              const spawnY = b.y + b.data.sizeHeight * 16 + 16;
              this.units.push(new Unit(`u_${Date.now()}_${Math.random()}`, b.ownerPlayerId, spawnX, spawnY, uDef));
              SoundSystem.getInstance().playUnitCreated();
            }
          }
        }
      }
    });

    // Update Units (Gathering, Movement, Deposit Loop)
    this.units.forEach((u) => {
      u.update(deltaTime);

      // Worker Resource Harvesting & Dropoff Loop
      if (u.data.isWorker && u.state === UnitState.GATHERING && u.targetResource && !u.targetResource.isDead) {
        const dist = Math.hypot(u.targetResource.x - u.x, u.targetResource.y - u.y);
        if (dist <= u.radius + u.targetResource.radius + 12) {
          u.gatherTimer += deltaTime;
          if (u.gatherTimer >= 1.5) {
            u.gatherTimer = 0;
            const amount = u.targetResource.harvest(10);
            u.heldResourceAmount = amount;
            u.heldResourceType = u.targetResource.resourceType;

            // Find nearest dropoff building (HQ or Tambo/Storage)
            const dropoffB = this.findNearestDropoffBuilding(u.ownerPlayerId, u.x, u.y);
            if (dropoffB) {
              const startTileX = Math.floor(u.x / 32);
              const startTileY = Math.floor(u.y / 32);
              const path = this.map.pathfinding.findPath(startTileX, startTileY, dropoffB.tileX, dropoffB.tileY);
              u.setReturnResourceOrder(dropoffB, path);
            }
          }
        } else if (u.path.length === 0) {
          const startTileX = Math.floor(u.x / 32);
          const startTileY = Math.floor(u.y / 32);
          const targetTileX = Math.floor(u.targetResource.x / 32);
          const targetTileY = Math.floor(u.targetResource.y / 32);
          const path = this.map.pathfinding.findPath(startTileX, startTileY, targetTileX, targetTileY);
          u.setMoveOrder(u.targetResource.x, u.targetResource.y, path);
          u.state = UnitState.GATHERING;
        }
      } else if (u.data.isWorker && u.state === UnitState.RETURNING_RESOURCE && u.targetDepositBuilding) {
        const dist = Math.hypot(u.targetDepositBuilding.x - u.x, u.targetDepositBuilding.y - u.y);
        if (dist <= u.radius + u.targetDepositBuilding.radius + 15) {
          // Deposit held resources!
          if (u.heldResourceType === ResourceType.GOLD) {
            this.economySystem.addGold(u.ownerPlayerId, u.heldResourceAmount);
          } else {
            this.economySystem.addSpecial(u.ownerPlayerId, u.heldResourceAmount);
          }
          SoundSystem.getInstance().playResource();
          u.heldResourceAmount = 0;

          // Head back to mine if target resource still active
          if (u.targetResource && !u.targetResource.isDead) {
            u.setGatherOrder(u.targetResource);
          } else {
            u.state = UnitState.IDLE;
          }
        }
      }

      // Reveal Fog of War around units
      if (!u.isDead) {
        const uTileX = Math.floor(u.x / 32);
        const uTileY = Math.floor(u.y / 32);
        this.map.fogOfWar.revealCircle(u.ownerPlayerId, uTileX, uTileY, u.data.visionRadius);
      }
    });

    // Reveal Fog of War around buildings
    this.buildings.forEach((b) => {
      if (!b.isDead) {
        this.map.fogOfWar.revealCircle(b.ownerPlayerId, b.tileX + 1, b.tileY + 1, 8);
      }
    });

    // Update Ghost Building preview position
    this.buildSystem.updateGhostPosition(this.inputManager.mouseWorld.x, this.inputManager.mouseWorld.y);

    // Combat System & Projectiles
    this.combatSystem.update(this.units, this.buildings, deltaTime);

    // AI Player Controllers update
    this.aiPlayers.forEach((ai) => {
      ai.update(
        this.map,
        this.economySystem,
        this.buildSystem,
        this.units,
        this.buildings,
        this.resources,
        this.humanPlayerId,
        deltaTime
      );
    });

    // Filter Dead Entities
    this.units = this.units.filter((u) => !u.isDead);
    this.buildings = this.buildings.filter((b) => !b.isDead);
    this.resources = this.resources.filter((r) => !r.isDead);

    // Recalculate Population Supply
    const allPlayerIds = [this.humanPlayerId, ...this.aiPlayers.map((a) => a.playerId)];
    allPlayerIds.forEach((pId) => {
      const supplyProvided = this.buildings
        .filter((b) => b.ownerPlayerId === pId && b.isConstructed)
        .reduce((sum, b) => sum + b.data.supplyProvided, 10);
      const supplyUsed = this.units
        .filter((u) => u.ownerPlayerId === pId)
        .reduce((sum, u) => sum + u.data.supplyCost, 0);
      this.economySystem.recalculateSupply(pId, supplyProvided, supplyUsed);
    });

    // Check Victory / Defeat
    this.checkVictoryCondition();
  }

  private findNearestDropoffBuilding(playerId: number, x: number, y: number): Building | null {
    let nearest: Building | null = null;
    let minDist = 99999;
    this.buildings.forEach((b) => {
      if (b.ownerPlayerId === playerId && b.isConstructed && b.data.isResourceDropoff && !b.isDead) {
        const d = Math.hypot(b.x - x, b.y - y);
        if (d < minDist) {
          minDist = d;
          nearest = b;
        }
      }
    });
    return nearest;
  }

  private checkVictoryCondition() {
    const humanHQ = this.buildings.find((b) => b.ownerPlayerId === this.humanPlayerId && b.data.isHQ && !b.isDead);
    const humanWorkers = this.units.find((u) => u.ownerPlayerId === this.humanPlayerId && !u.isDead);

    if (!humanHQ && !humanWorkers) {
      this.isRunning = false;
      this.menuUI.showGameOver(false, () => this.menuUI.showMenu());
      return;
    }

    const enemyHQs = this.buildings.filter((b) => b.ownerPlayerId !== this.humanPlayerId && b.data.isHQ && !b.isDead);
    if (this.aiPlayers.length > 0 && enemyHQs.length === 0) {
      this.isRunning = false;
      this.menuUI.showGameOver(true, () => this.menuUI.showMenu());
    }
  }

  private render() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // 1. Render World & Map
    this.mapRenderer.draw(this.ctx, this.map, this.camera, this.humanPlayerId);

    // 2. Render Buildings & Units
    this.entityRenderer.drawBuildings(this.ctx, this.buildings, this.camera);
    this.entityRenderer.drawUnits(this.ctx, this.units, this.camera);

    // 3. Render Projectiles & Selection Rectangle
    this.effectsRenderer.drawProjectiles(this.ctx, this.combatSystem.projectiles, this.camera);
    this.effectsRenderer.drawSelectionDragBox(this.ctx, this.inputManager.drag);

    // 4. Render Building Placement Ghost
    this.uiRenderer.drawGhostBuilding(this.ctx, this.buildSystem, this.map, this.camera);

    // 5. Render HUD Top Bar & Bottom Command Interface
    this.uiRenderer.drawTopBar(this.ctx, this.canvas.width, this.economySystem, this.humanPlayerId);
    this.uiRenderer.drawBottomHUD(
      this.ctx,
      this.canvas.width,
      this.canvas.height,
      this.selectionSystem,
      this.buildSystem,
      this.map,
      this.camera,
      this.humanPlayerId,
      (cmd, payload) => {}
    );
  }
}
