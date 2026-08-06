import { Unit, UnitState } from '../entities/Unit';
import { Building } from '../entities/Building';
import { Entity } from '../entities/Entity';
import { Projectile } from '../entities/Projectile';
import { SoundSystem } from '../core/SoundSystem';

export class CombatSystem {
  public projectiles: Projectile[] = [];

  public update(units: Unit[], buildings: Building[], deltaTime: number) {
    const allEntities: Entity[] = [...units, ...buildings];

    // Apply unit separation steering
    units.forEach((u) => u.applySteeringSeparation(units));

    // Update units combat
    units.forEach((unit) => {
      if (unit.isDead) return;

      // Special Sacerdote/Chamán Healing behavior
      if (unit.data.id === 'sol_sacerdote' || unit.data.id === 'nazca_chaman') {
        this.processHealer(unit, units);
        return;
      }

      // Auto-aggro search if IDLE or ATTACK_MOVE or ATTACKING dead target
      if (!unit.attackTarget || unit.attackTarget.isDead) {
        if (unit.state === UnitState.IDLE || unit.state === UnitState.ATTACK_MOVE || unit.state === UnitState.ATTACKING) {
          const nearestEnemy = this.findNearestEnemy(unit, allEntities, unit.data.visionRadius * 32);
          if (nearestEnemy) {
            unit.attackTarget = nearestEnemy;
          }
        } else if (unit.state === UnitState.HOLD_POSITION) {
          const nearestEnemy = this.findNearestEnemy(unit, allEntities, unit.data.range + 20);
          if (nearestEnemy) {
            unit.attackTarget = nearestEnemy;
          }
        }
      }

      if (unit.attackTarget && !unit.attackTarget.isDead) {
        const dist = Math.hypot(unit.attackTarget.x - unit.x, unit.attackTarget.y - unit.y);
        const attackRange = unit.data.range + unit.radius + unit.attackTarget.radius;

        if (dist <= attackRange) {
          // In range -> Attack
          if (unit.attackCooldownTimer <= 0) {
            this.executeAttack(unit, unit.attackTarget);
            unit.attackCooldownTimer = 1 / unit.data.attackSpeed;
          }
        } else if (unit.state !== UnitState.HOLD_POSITION) {
          // Out of range -> Move closer to target if not holding position
          const dx = unit.attackTarget.x - unit.x;
          const dy = unit.attackTarget.y - unit.y;
          unit.x += (dx / dist) * unit.data.moveSpeed * deltaTime;
          unit.y += (dy / dist) * unit.data.moveSpeed * deltaTime;
        }
      }
    });

    // Update defense towers combat
    buildings.forEach((b) => {
      if (b.isDead || !b.isConstructed || !b.data.isDefenseTower) return;

      if (b.attackCooldownTimer <= 0) {
        const nearestEnemy = this.findNearestEnemy(b, units, b.data.attackRange || 200);
        if (nearestEnemy) {
          this.projectiles.push(
            new Projectile(b.x, b.y, nearestEnemy.x, nearestEnemy.y, b.data.attackDamage || 20, nearestEnemy, '#FF4500', 10)
          );
          SoundSystem.getInstance().playAttack();
          b.attackCooldownTimer = 1.0;
        }
      }
    });

    // Update active projectiles
    this.projectiles.forEach((p) => p.update(deltaTime));
    this.projectiles = this.projectiles.filter((p) => !p.isFinished);
  }

  private processHealer(healer: Unit, units: Unit[]) {
    if (healer.attackCooldownTimer > 0) return;

    // Find wounded ally unit
    const woundedAlly = units.find(
      (u) =>
        u.ownerPlayerId === healer.ownerPlayerId &&
        !u.isDead &&
        u.hp < u.hpMax &&
        Math.hypot(u.x - healer.x, u.y - healer.y) <= healer.data.range
    );

    if (woundedAlly) {
      woundedAlly.heal(18);
      healer.attackCooldownTimer = 1.2;
      this.projectiles.push(
        new Projectile(healer.x, healer.y, woundedAlly.x, woundedAlly.y, 0, woundedAlly, '#2ECC71', 5)
      );
    }
  }

  private executeAttack(attacker: Unit, target: Entity) {
    let damage = attacker.data.damage;

    // Counter multipliers (Roca-Papel-Tijera)
    if (attacker.data.id === 'sol_macana' && target instanceof Unit && target.data.id === 'iberica_arcabucero') {
      damage *= 1.35; // Macana smashes gunpowder infantería
    } else if (attacker.data.id === 'sol_hondero' && target instanceof Unit && target.data.isFlyer) {
      damage *= 1.5; // Honderos dominate air units (Cóndor)
    } else if (attacker.data.id === 'iberica_canondero' && target instanceof Building) {
      damage *= 2.0; // Cannons deal bonus damage to buildings
    }

    if (attacker.data.range > 40) {
      // Spawn projectile for ranged attackers
      const projectileColor = attacker.data.color || '#FFD700';
      this.projectiles.push(
        new Projectile(attacker.x, attacker.y, target.x, target.y, Math.floor(damage), target, projectileColor, 25)
      );
    } else {
      // Direct melee hit
      target.takeDamage(Math.floor(damage));
    }

    SoundSystem.getInstance().playAttack();
  }

  private findNearestEnemy(source: Entity, entities: Entity[], maxDist: number): Entity | null {
    let closest: Entity | null = null;
    let minDist = maxDist;

    entities.forEach((e) => {
      if (e.isDead || e.ownerPlayerId === source.ownerPlayerId || e.ownerPlayerId === -1) return;

      const dist = Math.hypot(e.x - source.x, e.y - source.y);
      if (dist < minDist) {
        minDist = dist;
        closest = e;
      }
    });

    return closest;
  }
}
