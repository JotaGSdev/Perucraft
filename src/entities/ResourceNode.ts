import { Entity } from './Entity';

export enum ResourceType {
  GOLD = 'GOLD',
  SPECIAL = 'SPECIAL'
}

export class ResourceNode extends Entity {
  public resourceType: ResourceType;
  public amountRemaining: number;

  constructor(id: string, x: number, y: number, resourceType: ResourceType, amount: number = 1500) {
    super(id, -1, x, y, 1000, 20);
    this.resourceType = resourceType;
    this.amountRemaining = amount;
  }

  public harvest(amount: number): number {
    const harvested = Math.min(this.amountRemaining, amount);
    this.amountRemaining -= harvested;
    if (this.amountRemaining <= 0) {
      this.isDead = true;
    }
    return harvested;
  }

  public update(deltaTime: number): void {
    // Resource nodes are stationary
  }
}
