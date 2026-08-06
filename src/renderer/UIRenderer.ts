import { EconomySystem } from '../systems/EconomySystem';
import { SelectionSystem } from '../systems/SelectionSystem';
import { BuildSystem } from '../systems/BuildSystem';
import { GameMap } from '../map/GameMap';
import { Camera } from '../core/Camera';
import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';
import { FACTIONS, FactionType, BuildingData, UnitData } from '../factions/FactionData';
import { SoundSystem } from '../core/SoundSystem';

export class UIRenderer {
  public drawTopBar(ctx: CanvasRenderingContext2D, screenWidth: number, economy: EconomySystem, humanPlayerId: number) {
    const eco = economy.getEconomy(humanPlayerId);
    if (!eco) return;

    const factionDef = FACTIONS[eco.faction];

    ctx.save();
    // Top Bar Background with stone border look
    ctx.fillStyle = '#1A181B';
    ctx.fillRect(0, 0, screenWidth, 40);

    ctx.fillStyle = '#DAA520';
    ctx.fillRect(0, 38, screenWidth, 2);

    // Faction Banner
    ctx.fillStyle = factionDef.primaryColor;
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(` PERUCRAFT — ${factionDef.name.toUpperCase()}`, 15, 25);

    // Resources Display (Gold, Special Resource, Supply)
    ctx.fillStyle = '#FFD700';
    ctx.fillText(`🪙 Oro: ${eco.gold}`, screenWidth - 420, 25);

    ctx.fillStyle = '#BE90D4';
    ctx.fillText(`✨ ${factionDef.specialResourceName}: ${eco.specialResource}`, screenWidth - 280, 25);

    ctx.fillStyle = eco.supplyUsed >= eco.supplyMax ? '#E74C3C' : '#2ECC71';
    ctx.fillText(`🛖 Población: ${eco.supplyUsed}/${eco.supplyMax}`, screenWidth - 130, 25);

    ctx.restore();
  }

  public drawGhostBuilding(ctx: CanvasRenderingContext2D, buildSystem: BuildSystem, map: GameMap, camera: Camera) {
    if (!buildSystem.activeGhostData) return;

    const data = buildSystem.activeGhostData;
    const tx = buildSystem.ghostTileX;
    const ty = buildSystem.ghostTileY;

    const valid = map.isAreaBuildable(tx, ty, data.sizeWidth, data.sizeHeight);

    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    ctx.fillStyle = valid ? 'rgba(46, 204, 113, 0.45)' : 'rgba(231, 76, 60, 0.45)';
    ctx.fillRect(tx * 32, ty * 32, data.sizeWidth * 32, data.sizeHeight * 32);

    ctx.strokeStyle = valid ? '#2ECC71' : '#E74C3C';
    ctx.lineWidth = 2;
    ctx.strokeRect(tx * 32, ty * 32, data.sizeWidth * 32, data.sizeHeight * 32);

    ctx.restore();
  }

  public drawBottomHUD(
    ctx: CanvasRenderingContext2D,
    screenWidth: number,
    screenHeight: number,
    selection: SelectionSystem,
    buildSystem: BuildSystem,
    map: GameMap,
    camera: Camera,
    humanPlayerId: number,
    onCommandClick: (commandType: string, payload?: any) => void
  ) {
    const hudHeight = 160;
    const hudTop = screenHeight - hudHeight;

    ctx.save();
    // HUD Main Container Background
    ctx.fillStyle = '#141215';
    ctx.fillRect(0, hudTop, screenWidth, hudHeight);

    ctx.fillStyle = '#DAA520';
    ctx.fillRect(0, hudTop, screenWidth, 3);

    // Left Panel: Minimap Frame (Width 220px)
    const minimapWidth = 200;
    const minimapHeight = 140;
    const minimapX = 10;
    const minimapY = hudTop + 10;

    this.drawMinimap(ctx, minimapX, minimapY, minimapWidth, minimapHeight, map, camera, humanPlayerId);

    // Center Panel: Selection Details (Width screenWidth - 440px)
    const centerPanelX = 230;
    const centerPanelWidth = screenWidth - 470;
    this.drawSelectionDetails(ctx, centerPanelX, hudTop + 10, centerPanelWidth, hudHeight - 20, selection);

    // Right Panel: Command Grid (Width 220px)
    const commandPanelX = screenWidth - 230;
    this.drawCommandGrid(ctx, commandPanelX, hudTop + 10, 220, hudHeight - 20, selection, buildSystem, humanPlayerId, onCommandClick);

    ctx.restore();
  }

  private drawMinimap(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    map: GameMap,
    camera: Camera,
    humanPlayerId: number
  ) {
    ctx.fillStyle = '#09080A';
    ctx.fillRect(x, y, width, height);

    ctx.strokeStyle = '#8B6914';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);

    const scaleX = width / map.cols;
    const scaleY = height / map.rows;

    // Draw Fog / Tiles simplified
    for (let ty = 0; ty < map.rows; ty += 2) {
      for (let tx = 0; tx < map.cols; tx += 2) {
        const fog = map.fogOfWar.getFog(humanPlayerId, tx, ty);
        if (fog === 0) continue; // Unexplored

        const tile = map.tiles[ty][tx];
        ctx.fillStyle = tile.biome === 'SELVA' ? '#143D24' : tile.biome === 'SIERRA' ? '#5B8C33' : '#E6C280';
        ctx.fillRect(x + tx * scaleX, y + ty * scaleY, scaleX * 2, scaleY * 2);
      }
    }

    // Camera Viewport Box on Minimap
    const camTileX = camera.x / 32;
    const camTileY = camera.y / 32;
    const camTileW = (camera.width / camera.zoom) / 32;
    const camTileH = (camera.height / camera.zoom) / 32;

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + camTileX * scaleX, y + camTileY * scaleY, camTileW * scaleX, camTileH * scaleY);
  }

  private drawSelectionDetails(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, selection: SelectionSystem) {
    ctx.fillStyle = '#1D1A20';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#3A3442';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);

    const units = selection.getSelectedUnits();
    const building = selection.getSelectedBuilding();

    if (units.length > 0) {
      const u = units[0];
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(`${u.data.name} ${units.length > 1 ? `(${units.length} seleccionados)` : ''}`, x + 15, y + 25);

      ctx.fillStyle = '#E0E0E0';
      ctx.font = '13px sans-serif';
      ctx.fillText(`Vida: ${u.hp} / ${u.hpMax}`, x + 15, y + 48);
      ctx.fillText(`Ataque: ${u.data.damage}  |  Rango: ${u.data.range}  |  Velocidad: ${u.data.moveSpeed}`, x + 15, y + 70);
      ctx.fillText(`Descripción: ${u.data.description}`, x + 15, y + 95);
    } else if (building) {
      ctx.fillStyle = '#FFD700';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(building.data.name, x + 15, y + 25);

      ctx.fillStyle = '#E0E0E0';
      ctx.font = '13px sans-serif';
      ctx.fillText(`Vida: ${building.hp} / ${building.data.hpMax}`, x + 15, y + 48);

      if (!building.isConstructed) {
        ctx.fillStyle = '#F39C12';
        ctx.fillText(`Construcción en progreso: ${Math.floor(building.constructionProgress * 100)}%`, x + 15, y + 75);
      } else if (building.productionQueue.length > 0) {
        const prod = building.productionQueue[0];
        ctx.fillStyle = '#2ECC71';
        ctx.fillText(`Produciendo unidad... ${Math.ceil(prod.timeRemaining)}s`, x + 15, y + 75);
      }
    } else {
      ctx.fillStyle = '#888888';
      ctx.font = '14px sans-serif';
      ctx.fillText('Ninguna unidad o edificio seleccionado', x + 15, y + 35);
      ctx.fillText('Selecciona con clic izquierdo o arrastra un recuadro.', x + 15, y + 60);
    }
  }

  private drawCommandGrid(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    selection: SelectionSystem,
    buildSystem: BuildSystem,
    humanPlayerId: number,
    onCommandClick: (commandType: string, payload?: any) => void
  ) {
    ctx.fillStyle = '#1D1A20';
    ctx.fillRect(x, y, width, height);

    const selectedUnits = selection.getSelectedUnits();
    const selectedBuilding = selection.getSelectedBuilding();
    const hasWorker = selectedUnits.some((u) => u.data.isWorker);

    const factionType = FACTIONS[FactionType.SOL]; // Human default

    // Draw buttons for Worker Build options or Building Train options
    if (hasWorker) {
      // Build options
      const bKeys = Object.keys(factionType.buildings);
      bKeys.slice(0, 4).forEach((bKey, idx) => {
        const bDef = factionType.buildings[bKey];
        const btnX = x + 10 + (idx % 2) * 100;
        const btnY = y + 10 + Math.floor(idx / 2) * 55;

        ctx.fillStyle = '#34495E';
        ctx.fillRect(btnX, btnY, 90, 48);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(bDef.name.substring(0, 13), btnX + 45, btnY + 20);
        ctx.fillStyle = '#FFD700';
        ctx.fillText(`🪙${bDef.costGold}`, btnX + 45, btnY + 38);
      });
    } else if (selectedBuilding && selectedBuilding.isConstructed && selectedBuilding.data.trainsUnits.length > 0) {
      // Train options
      selectedBuilding.data.trainsUnits.forEach((uId, idx) => {
        const uDef = factionType.units[uId];
        if (!uDef) return;

        const btnX = x + 10 + (idx % 2) * 100;
        const btnY = y + 10 + Math.floor(idx / 2) * 55;

        ctx.fillStyle = '#27AE60';
        ctx.fillRect(btnX, btnY, 90, 48);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(uDef.name.substring(0, 13), btnX + 45, btnY + 20);
        ctx.fillStyle = '#FFD700';
        ctx.fillText(`🪙${uDef.costGold}`, btnX + 45, btnY + 38);
      });
    }
  }
}
