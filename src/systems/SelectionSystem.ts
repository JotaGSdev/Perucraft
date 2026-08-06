import { Entity } from '../entities/Entity';
import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';

export class SelectionSystem {
  public selectedEntities: Entity[] = [];
  public controlGroups: Map<number, Entity[]> = new Map();

  public selectSingle(entity: Entity | null, isShift: boolean = false) {
    if (!isShift) {
      this.clearSelection();
    }

    if (entity) {
      if (isShift && this.selectedEntities.includes(entity)) {
        // Deselect if already selected in shift mode
        entity.isSelected = false;
        this.selectedEntities = this.selectedEntities.filter((e) => e !== entity);
      } else {
        entity.isSelected = true;
        if (!this.selectedEntities.includes(entity)) {
          this.selectedEntities.push(entity);
        }
      }
    }
  }

  public selectBox(entities: Entity[], startWorld: { x: number; y: number }, endWorld: { x: number; y: number }, isShift: boolean = false, playerOwnerId: number = 0) {
    if (!isShift) {
      this.clearSelection();
    }

    const minX = Math.min(startWorld.x, endWorld.x);
    const maxX = Math.max(startWorld.x, endWorld.x);
    const minY = Math.min(startWorld.y, endWorld.y);
    const maxY = Math.max(startWorld.y, endWorld.y);

    // Prioritize own player's units in box selection
    const ownUnits = entities.filter(
      (e) =>
        e instanceof Unit &&
        e.ownerPlayerId === playerOwnerId &&
        !e.isDead &&
        e.x >= minX &&
        e.x <= maxX &&
        e.y >= minY &&
        e.y <= maxY
    );

    if (ownUnits.length > 0) {
      ownUnits.forEach((u) => {
        u.isSelected = true;
        if (!this.selectedEntities.includes(u)) {
          this.selectedEntities.push(u);
        }
      });
    } else {
      // If no units, select single building in area if any
      const ownBuilding = entities.find(
        (e) =>
          e instanceof Building &&
          e.ownerPlayerId === playerOwnerId &&
          !e.isDead &&
          e.x >= minX &&
          e.x <= maxX &&
          e.y >= minY &&
          e.y <= maxY
      );
      if (ownBuilding) {
        ownBuilding.isSelected = true;
        this.selectedEntities.push(ownBuilding);
      }
    }
  }

  public clearSelection() {
    this.selectedEntities.forEach((e) => (e.isSelected = false));
    this.selectedEntities = [];
  }

  public setControlGroup(groupNumber: number) {
    this.controlGroups.set(groupNumber, [...this.selectedEntities]);
  }

  public selectControlGroup(groupNumber: number) {
    const group = this.controlGroups.get(groupNumber);
    if (group && group.length > 0) {
      this.clearSelection();
      group.forEach((e) => {
        if (!e.isDead) {
          e.isSelected = true;
          this.selectedEntities.push(e);
        }
      });
    }
  }

  public getSelectedUnits(): Unit[] {
    return this.selectedEntities.filter((e) => e instanceof Unit && !e.isDead) as Unit[];
  }

  public getSelectedBuilding(): Building | null {
    const b = this.selectedEntities.find((e) => e instanceof Building && !e.isDead);
    return b ? (b as Building) : null;
  }
}
