import { Projectile } from '../entities/Projectile';
import { Camera } from '../core/Camera';
import { MouseDragState } from '../core/InputManager';

export class EffectsRenderer {
  public drawProjectiles(ctx: CanvasRenderingContext2D, projectiles: Projectile[], camera: Camera) {
    ctx.save();
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    projectiles.forEach((p) => {
      // Calculate parabolic height offset for arc
      const arcHeight = Math.sin(p.progress * Math.PI) * p.arc;
      const currentY = p.y - arcHeight;

      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, currentY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Tail trail effect
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, currentY);
      ctx.lineTo(p.x - (p.targetX - p.startX) * 0.05, currentY - (p.targetY - p.startY) * 0.05);
      ctx.stroke();
    });

    ctx.restore();
  }

  public drawSelectionDragBox(ctx: CanvasRenderingContext2D, drag: MouseDragState) {
    if (!drag.isDragging) return;

    const minX = Math.min(drag.startX, drag.currentX);
    const minY = Math.min(drag.startY, drag.currentY);
    const width = Math.abs(drag.currentX - drag.startX);
    const height = Math.abs(drag.currentY - drag.startY);

    ctx.save();
    ctx.fillStyle = 'rgba(0, 255, 204, 0.15)';
    ctx.fillRect(minX, minY, width, height);

    ctx.strokeStyle = '#00FFCC';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(minX, minY, width, height);
    ctx.restore();
  }
}
