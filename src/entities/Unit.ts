import { Entity } from './Entity';
import { UnitData } from '../factions/FactionData';
import { ResourceType, ResourceNode } from './ResourceNode';
import { Building } from './Building';

export enum UnitState {
  IDLE = 'IDLE',
  MOVING = 'MOVING',
  ATTACK_MOVE = 'ATTACK_MOVE',
  ATTACKING = 'ATTACKING',
  HOLD_POSITION = 'HOLD_POSITION',
  GATHERING = 'GATHERING',
  RETURNING_RESOURCE = 'RETURNING_RESOURCE',
  BUILDING = 'BUILDING',
}

export class Unit extends Entity {
  public data: UnitData;
  public state: UnitState = UnitState.IDLE;
  
  // Movement & Navigation
  public targetPos: { x: number; y: number } | null = null;
  public path: { x: number; y: number }[] = [];
  public currentPathIndex: number = 0;
  
  // Combat Target & Cooldown
  public attackTarget: Entity | null = null;
  public attackCooldownTimer: number = 0;

  // Worker specifics
  public targetResource: ResourceNode | null = null;
  public targetDepositBuilding: Building | null = null;
  public targetBuilding: Building | null = null;
  public heldResourceType: ResourceType | null = null;
  public heldResourceAmount: number = 0;
  public maxCarryCapacity: number = 10;
  public gatherTimer: number = 0;

  constructor(id: string, ownerPlayerId: number, x: number, y: number, data: UnitData) {
    super(id, ownerPlayerId, x, y, data.hpMax, data.isFlyer ? 16 : 14);
    this.data = data;
  }

  public stopOrders() {
    this.state = UnitState.IDLE;
    this.targetPos = null;
    this.path = [];
    this.attackTarget = null;
    this.targetResource = null;
    this.targetBuilding = null;
    this.targetDepositBuilding = null;
  }

  public holdPositionOrder() {
    this.stopOrders();
    this.state = UnitState.HOLD_POSITION;
  }

  public setMoveOrder(targetX: number, targetY: number, path: { x: number; y: number }[]) {
    this.stopOrders();
    this.state = UnitState.MOVING;
    this.targetPos = { x: targetX, y: targetY };
    this.path = path;
    this.currentPathIndex = 0;
  }

  public setAttackMoveOrder(targetX: number, targetY: number, path: { x: number; y: number }[]) {
    this.stopOrders();
    this.state = UnitState.ATTACK_MOVE;
    this.targetPos = { x: targetX, y: targetY };
    this.path = path;
    this.currentPathIndex = 0;
  }

  public setAttackOrder(target: Entity) {
    this.stopOrders();
    this.state = UnitState.ATTACKING;
    this.attackTarget = target;
  }

  public setGatherOrder(resource: ResourceNode) {
    if (!this.data.isWorker) return;
    this.stopOrders();
    this.state = UnitState.GATHERING;
    this.targetResource = resource;
  }

  public setBuildOrder(building: Building) {
    if (!this.data.isWorker) return;
    this.stopOrders();
    this.state = UnitState.BUILDING;
    this.targetBuilding = building;
  }

  public setReturnResourceOrder(depositBuilding: Building, path: { x: number; y: number }[]) {
    this.state = UnitState.RETURNING_RESOURCE;
    this.targetDepositBuilding = depositBuilding;
    this.targetPos = { x: depositBuilding.x, y: depositBuilding.y };
    this.path = path;
    this.currentPathIndex = 0;
  }

  public update(deltaTime: number): void {
    if (this.attackCooldownTimer > 0) {
      this.attackCooldownTimer -= deltaTime;
    }

    // Movement step if path active
    if ((this.state === UnitState.MOVING || this.state === UnitState.ATTACK_MOVE || this.state === UnitState.RETURNING_RESOURCE) && this.path.length > 0) {
      this.updateMovement(deltaTime);
    }
  }

  public updateMovement(deltaTime: number) {
    if (this.currentPathIndex >= this.path.length) {
      if (this.state === UnitState.MOVING || this.state === UnitState.ATTACK_MOVE) {
        this.state = UnitState.IDLE;
      }
      this.path = [];
      return;
    }

    const nextTile = this.path[this.currentPathIndex];
    const targetWorldX = (nextTile.x + 0.5) * 32;
    const targetWorldY = (nextTile.y + 0.5) * 32;

    const dx = targetWorldX - this.x;
    const dy = targetWorldY - this.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 5) {
      this.x = targetWorldX;
      this.y = targetWorldY;
      this.currentPathIndex++;
      if (this.currentPathIndex >= this.path.length) {
        if (this.state === UnitState.MOVING || this.state === UnitState.ATTACK_MOVE) {
          this.state = UnitState.IDLE;
        }
        this.path = [];
      }
    } else {
      const step = this.data.moveSpeed * deltaTime;
      this.x += (dx / dist) * Math.min(step, dist);
      this.y += (dy / dist) * Math.min(step, dist);
    }
  }

  public applySteeringSeparation(otherUnits: Unit[]) {
    if (this.data.isFlyer) return; // Flyers stack easily

    let pushX = 0;
    let pushY = 0;
    const neighborRadius = this.radius * 2;

    otherUnits.forEach((other) => {
      if (other === this || other.isDead || other.data.isFlyer) return;
      const dx = this.x - other.x;
      const dy = this.y - other.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < neighborRadius) {
        const force = (neighborRadius - dist) / neighborRadius;
        pushX += (dx / dist) * force * 1.5;
        pushY += (dy / dist) * force * 1.5;
      }
    });

    this.x += pushX;
    this.y += pushY;
  }
}
