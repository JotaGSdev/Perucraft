import { Entity } from './Entity';
import { BuildingData } from '../factions/FactionData';

export interface ProductionItem {
  unitId: string;
  totalTime: number;
  timeRemaining: number;
}

export class Building extends Entity {
  public data: BuildingData;
  public tileX: number;
  public tileY: number;
  public isConstructed: boolean = false;
  public constructionProgress: number = 0; // 0 to 1
  public assignedBuilders: number = 0;
  
  public productionQueue: ProductionItem[] = [];
  public attackCooldownTimer: number = 0;
  public rallyPoint: { x: number; y: number } | null = null;

  constructor(id: string, ownerPlayerId: number, tileX: number, tileY: number, data: BuildingData, startsConstructed: boolean = false) {
    const worldX = (tileX + data.sizeWidth / 2) * 32;
    const worldY = (tileY + data.sizeHeight / 2) * 32;
    const radius = Math.max(data.sizeWidth, data.sizeHeight) * 16;
    
    super(id, ownerPlayerId, worldX, worldY, data.hpMax, radius);
    
    this.tileX = tileX;
    this.tileY = tileY;
    this.data = data;

    if (startsConstructed) {
      this.isConstructed = true;
      this.constructionProgress = 1.0;
      this.hp = data.hpMax;
    } else {
      this.isConstructed = false;
      this.constructionProgress = 0.05;
      this.hp = Math.floor(data.hpMax * 0.05);
    }
  }

  public advanceConstruction(deltaProgress: number) {
    if (this.isConstructed) return;

    this.constructionProgress = Math.min(1.0, this.constructionProgress + deltaProgress);
    this.hp = Math.floor(this.data.hpMax * this.constructionProgress);

    if (this.constructionProgress >= 1.0) {
      this.isConstructed = true;
      this.constructionProgress = 1.0;
      this.hp = this.data.hpMax;
    }
  }

  public update(deltaTime: number): void {
    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer -= deltaTime;
    }

    // Process unit production if constructed
    if (this.isConstructed && this.productionQueue.length > 0) {
      const current = this.productionQueue[0];
      current.timeRemaining -= deltaTime;
      if (current.timeRemaining <= 0) {
        // Complete unit production (Handled in Game/BuildSystem)
      }
    }
  }
}
