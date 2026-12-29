export class Renderer {
  constructor(canvas, logicalSize = { width: 960, height: 540 }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.logicalWidth = logicalSize.width;
    this.logicalHeight = logicalSize.height;
    this.dpr = 1;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width || this.logicalWidth));
    const height = Math.max(1, Math.round(rect.height || this.logicalHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);

    const scaleX = this.canvas.width / this.logicalWidth;
    const scaleY = this.canvas.height / this.logicalHeight;
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  }

  render(state) {
    const width = this.logicalWidth;
    const height = this.logicalHeight;
    const ctx = this.ctx;

    // Background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#081229");
    bg.addColorStop(1, "#040814");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle coordinate grid
    ctx.strokeStyle = "rgba(102, 178, 255, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Falling drops & hazards
    for (const item of state.obstacles) {
      if (item.type === "hazard") {
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#ff5c7c";
        ctx.shadowColor = "rgba(255, 92, 124, 0.5)";
        ctx.shadowBlur = 12;
        const size = item.radius * 1.35;
        ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.restore();
        continue;
      }

      const grad = ctx.createRadialGradient(
        item.x - item.radius * 0.3,
        item.y - item.radius * 0.3,
        2,
        item.x,
        item.y,
        item.radius
      );
      grad.addColorStop(0, "#bfe0ff");
      grad.addColorStop(0.5, "#3b8cff");
      grad.addColorStop(1, "#1342b8");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player clepsydra basin
    const p = state.player;
    ctx.save();
    ctx.shadowColor = "rgba(45, 125, 255, 0.65)";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "#2d7dff";
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, p.height, 8);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = "#9fd0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(p.x, p.y, p.width, p.height, 8);
    ctx.stroke();
  }
}
