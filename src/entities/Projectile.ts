import { Entity } from './Entity';

export class Projectile {
  public x: number;
  public y: number;
  public startX: number;
  public startY: number;
  public targetX: number;
  public targetY: number;
  public speed: number = 400; // px/s
  public damage: number;
  public targetEntity: Entity | null;
  public isFinished: boolean = false;
  public color: string = '#FFD700';
  public arc: number = 0; // Curve height for arrows/stones
  public progress: number = 0;

  constructor(startX: number, startY: number, targetX: number, targetY: number, damage: number, targetEntity: Entity | null = null, color: string = '#FFD700', arc: number = 20) {
    this.x = startX;
    this.y = startY;
    this.startX = startX;
    this.startY = startY;
    this.targetX = targetX;
    this.targetY = targetY;
    this.damage = damage;
    this.targetEntity = targetEntity;
    this.color = color;
    this.arc = arc;
  }

  public update(deltaTime: number): void {
    if (this.isFinished) return;

    if (this.targetEntity && !this.targetEntity.isDead) {
      this.targetX = this.targetEntity.x;
      this.targetY = this.targetEntity.y;
    }

    const distTotal = Math.hypot(this.targetX - this.startX, this.targetY - this.startY);
    if (distTotal === 0) {
      this.impact();
      return;
    }

    const distToTarget = Math.hypot(this.targetX - this.x, this.targetY - this.y);
    const step = this.speed * deltaTime;

    if (distToTarget <= step) {
      this.x = this.targetX;
      this.y = this.targetY;
      this.impact();
    } else {
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      this.x += (dx / distToTarget) * step;
      this.y += (dy / distToTarget) * step;
      this.progress = 1 - (distToTarget / distTotal);
    }
  }

  private impact() {
    this.isFinished = true;
    if (this.targetEntity && !this.targetEntity.isDead) {
      this.targetEntity.takeDamage(this.damage);
    }
  }
}
