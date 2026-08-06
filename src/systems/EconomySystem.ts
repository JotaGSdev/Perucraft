import { FactionType } from '../factions/FactionData';

export interface PlayerEconomy {
  playerId: number;
  faction: FactionType;
  gold: number;
  specialResource: number;
  supplyUsed: number;
  supplyMax: number;
}

export class EconomySystem {
  public players: Map<number, PlayerEconomy> = new Map();

  public initPlayer(playerId: number, faction: FactionType, initialGold: number = 400, initialSpecial: number = 100) {
    this.players.set(playerId, {
      playerId,
      faction,
      gold: initialGold,
      specialResource: initialSpecial,
      supplyUsed: 0,
      supplyMax: 10,
    });
  }

  public getEconomy(playerId: number): PlayerEconomy | undefined {
    return this.players.get(playerId);
  }

  public addGold(playerId: number, amount: number) {
    const eco = this.players.get(playerId);
    if (eco) eco.gold += amount;
  }

  public addSpecial(playerId: number, amount: number) {
    const eco = this.players.get(playerId);
    if (eco) eco.specialResource += amount;
  }

  public canAfford(playerId: number, goldCost: number, specialCost: number, supplyCost: number = 0): boolean {
    const eco = this.players.get(playerId);
    if (!eco) return false;

    if (eco.gold < goldCost) return false;
    if (eco.specialResource < specialCost) return false;
    if (supplyCost > 0 && eco.supplyUsed + supplyCost > eco.supplyMax) return false;

    return true;
  }

  public deductResources(playerId: number, goldCost: number, specialCost: number, supplyCost: number = 0): boolean {
    if (!this.canAfford(playerId, goldCost, specialCost, supplyCost)) return false;

    const eco = this.players.get(playerId)!;
    eco.gold -= goldCost;
    eco.specialResource -= specialCost;
    eco.supplyUsed += supplyCost;
    return true;
  }

  public refundResources(playerId: number, goldCost: number, specialCost: number, supplyCost: number = 0) {
    const eco = this.players.get(playerId);
    if (eco) {
      eco.gold += goldCost;
      eco.specialResource += specialCost;
      eco.supplyUsed = Math.max(0, eco.supplyUsed - supplyCost);
    }
  }

  public recalculateSupply(playerId: number, supplyProvidedByBuildings: number, supplyUsedByUnits: number) {
    const eco = this.players.get(playerId);
    if (eco) {
      eco.supplyMax = Math.min(200, Math.max(10, supplyProvidedByBuildings));
      eco.supplyUsed = supplyUsedByUnits;
    }
  }
}
