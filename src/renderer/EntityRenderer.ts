import { Unit } from '../entities/Unit';
import { Building } from '../entities/Building';
import { Camera } from '../core/Camera';

export class EntityRenderer {
  public drawUnits(ctx: CanvasRenderingContext2D, units: Unit[], camera: Camera) {
    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    units.forEach((u) => {
      if (u.isDead || !camera.isVisible(u.x, u.y, u.radius + 15)) return;

      // Selection Ring
      if (u.isSelected) {
        ctx.strokeStyle = '#00FFCC';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(u.x, u.y + u.radius * 0.4, u.radius + 6, (u.radius + 6) * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Team Color Indicator Base Ring
      const playerColors = ['#FFD700', '#E74C3C', '#3498DB', '#2ECC71', '#9B59B6', '#F39C12', '#1ABC9C', '#E67E22'];
      const teamColor = playerColors[u.ownerPlayerId % playerColors.length];

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(u.x, u.y + u.radius * 0.4, u.radius, u.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Render Procedural Sprite by Unit ID
      this.drawUnitSprite(ctx, u, teamColor);

      // Draw Held Resource icon if worker carrying gold/special
      if (u.heldResourceAmount > 0) {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(u.x + 8, u.y - 10, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Health Bar
      this.drawHealthBar(ctx, u.x, u.y - u.radius - 10, u.radius * 2, 4, u.hp, u.hpMax);
    });

    ctx.restore();
  }

  private drawUnitSprite(ctx: CanvasRenderingContext2D, u: Unit, teamColor: string) {
    ctx.save();
    ctx.translate(u.x, u.y);

    const uid = u.data.id;

    if (uid === 'sol_mitayo' || uid === 'nazca_mochica' || uid === 'iberica_colono') {
      // Worker Unit: Tunic body + head + basket/tool
      ctx.fillStyle = u.data.color || '#E67E22';
      ctx.fillRect(-6, -8, 12, 14);

      ctx.fillStyle = '#F5CBA7'; // Skin
      ctx.beginPath();
      ctx.arc(0, -12, 5, 0, Math.PI * 2);
      ctx.fill();

      // Basket on back
      ctx.fillStyle = '#8D6E63';
      ctx.fillRect(-10, -6, 4, 8);
    } else if (uid === 'sol_macana') {
      // Macana Warrior: Armor + Bronze Macana
      ctx.fillStyle = '#D35400';
      ctx.fillRect(-7, -9, 14, 16);

      // Gold Helmet with Feather
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(0, -12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E74C3C';
      ctx.fillRect(-1, -20, 3, 8); // Feather

      // Star-shaped Macana
      ctx.strokeStyle = '#B8860B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(14, -8);
      ctx.stroke();

      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.arc(14, -8, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (uid === 'sol_hondero') {
      // Huamanguino Hondero: Tunic + Sling
      ctx.fillStyle = '#F1C40F';
      ctx.fillRect(-6, -8, 12, 14);

      ctx.fillStyle = '#F5CBA7';
      ctx.beginPath();
      ctx.arc(0, -12, 5, 0, Math.PI * 2);
      ctx.fill();

      // Sling rope
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(8, -4, 6, 0, Math.PI);
      ctx.stroke();
    } else if (uid === 'sol_chasqui') {
      // Chasqui Runner: Swift pose + Headband
      ctx.fillStyle = '#27AE60';
      ctx.fillRect(-5, -8, 10, 14);

      ctx.fillStyle = '#F5CBA7';
      ctx.beginPath();
      ctx.arc(0, -12, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E74C3C'; // Red Headband
      ctx.fillRect(-5, -14, 10, 2);
    } else if (uid === 'sol_sacerdote' || uid === 'nazca_chaman') {
      // Sacerdote / Chamán: Robe + Golden Staff + Glowing Halo
      ctx.fillStyle = 'rgba(255, 215, 0, 0.3)';
      ctx.beginPath();
      ctx.arc(0, -5, 16, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = uid === 'sol_sacerdote' ? '#F39C12' : '#9B59B6';
      ctx.fillRect(-7, -10, 14, 18);

      // Staff
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(9, 8);
      ctx.lineTo(9, -18);
      ctx.stroke();
      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(9, -18, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (uid === 'nazca_condor') {
      // Cóndor Flying Flyer: Wing animation
      const wingSpread = 16 + Math.sin(Date.now() * 0.01) * 4;
      ctx.fillStyle = '#2980B9';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(wingSpread, 4);
      ctx.lineTo(-wingSpread, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFF';
      ctx.beginPath();
      ctx.arc(0, -10, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (uid === 'iberica_arcabucero') {
      // Arcabucero: Blue coat + Morion Helmet + Musket Gun
      ctx.fillStyle = '#C0392B';
      ctx.fillRect(-6, -8, 12, 14);

      // Morion Helmet
      ctx.fillStyle = '#7F8C8D';
      ctx.beginPath();
      ctx.arc(0, -12, 5, 0, Math.PI * 2);
      ctx.fill();

      // Gun Barrel
      ctx.fillStyle = '#2C3E50';
      ctx.fillRect(4, -4, 12, 3);
    } else if (uid === 'iberica_jinete') {
      // Jinete: Horse + Armor
      ctx.fillStyle = '#795548'; // Horse body
      ctx.fillRect(-10, -6, 20, 10);

      ctx.fillStyle = '#2980B9'; // Rider coat
      ctx.fillRect(-4, -14, 8, 10);

      ctx.fillStyle = '#7F8C8D';
      ctx.beginPath();
      ctx.arc(0, -18, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (uid === 'iberica_canondero') {
      // Cannon: Wheel + Bronze Barrel
      ctx.fillStyle = '#8D6E63'; // Wheel
      ctx.beginPath();
      ctx.arc(-6, 4, 5, 0, Math.PI * 2);
      ctx.arc(6, 4, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#B8860B'; // Cannon Barrel
      ctx.fillRect(-8, -6, 16, 6);
    } else {
      // Default Generic Unit
      ctx.fillStyle = u.data.color || teamColor;
      ctx.beginPath();
      ctx.arc(0, 0, u.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  public drawBuildings(ctx: CanvasRenderingContext2D, buildings: Building[], camera: Camera) {
    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    buildings.forEach((b) => {
      if (b.isDead) return;

      const px = b.tileX * 32;
      const py = b.tileY * 32;
      const pw = b.data.sizeWidth * 32;
      const ph = b.data.sizeHeight * 32;

      // Selection Box
      if (b.isSelected) {
        ctx.strokeStyle = '#00FFCC';
        ctx.lineWidth = 2;
        ctx.strokeRect(px - 2, py - 2, pw + 4, ph + 4);
      }

      // Base Structure Fill
      ctx.fillStyle = b.data.color || '#B8860B';
      ctx.fillRect(px, py, pw, ph);

      // Inner Wall Texture
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 4, py + 4, pw - 8, ph - 8);

      // Under Construction Scaffold Overlay
      if (!b.isConstructed) {
        ctx.fillStyle = 'rgba(211, 84, 0, 0.45)';
        ctx.fillRect(px, py + ph * (1 - b.constructionProgress), pw, ph * b.constructionProgress);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${Math.floor(b.constructionProgress * 100)}%`, px + pw / 2, py + ph / 2);
      }

      // Team Color Roof Border
      const playerColors = ['#FFD700', '#E74C3C', '#3498DB', '#2ECC71', '#9B59B6', '#F39C12', '#1ABC9C', '#E67E22'];
      ctx.fillStyle = playerColors[b.ownerPlayerId % playerColors.length];
      ctx.fillRect(px, py, pw, 6);

      // Building Label Name
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.data.name, px + pw / 2, py + ph - 6);

      // Health Bar
      this.drawHealthBar(ctx, px + pw / 2, py - 10, pw, 6, b.hp, b.hpMax);
    });

    ctx.restore();
  }

  private drawHealthBar(ctx: CanvasRenderingContext2D, centerX: number, topY: number, width: number, height: number, hp: number, hpMax: number) {
    const pct = Math.max(0, Math.min(1, hp / hpMax));
    const leftX = centerX - width / 2;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(leftX - 1, topY - 1, width + 2, height + 2);

    ctx.fillStyle = pct > 0.5 ? '#2ECC71' : pct > 0.25 ? '#F1C40F' : '#E74C3C';
    ctx.fillRect(leftX, topY, width * pct, height);
  }
}
