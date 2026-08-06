export abstract class Entity {
  public id: string;
  public ownerPlayerId: number; // 0: Human Player, 1..7: AI Players, -1: Neutral (Resources)
  public x: number; // World X position (pixels)
  public y: number; // World Y position (pixels)
  public radius: number = 16;
  public hp: number;
  public hpMax: number;
  public isSelected: boolean = false;
  public isDead: boolean = false;

  constructor(id: string, ownerPlayerId: number, x: number, y: number, hpMax: number, radius: number = 16) {
    this.id = id;
    this.ownerPlayerId = ownerPlayerId;
    this.x = x;
    this.y = y;
    this.hpMax = hpMax;
    this.hp = hpMax;
    this.radius = radius;
  }

  public takeDamage(amount: number) {
    this.hp = Math.max(0, this.hp - amount);
    if (this.hp <= 0) {
      this.isDead = true;
    }
  }

  public heal(amount: number) {
    this.hp = Math.min(this.hpMax, this.hp + amount);
  }

  public abstract update(deltaTime: number): void;
}
