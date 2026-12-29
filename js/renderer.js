export class Renderer {
  constructor(canvas, logicalSize = { width: 960, height: 540 }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.logicalWidth = logicalSize.width;
    this.logicalHeight = logicalSize.height;
    this.dpr = 1;
    this.time = 0;

    // Pre-generate static rock strata points and ambient dust motes
    this.leftWall = this.createWallProfile(0, 1);
    this.rightWall = this.createWallProfile(this.logicalWidth, -1);
    this.dust = Array.from({ length: 36 }, (_, i) => ({
      x: (i * 97) % this.logicalWidth,
      y: (i * 53) % this.logicalHeight,
      r: 0.9 + (i % 3) * 0.65,
      speed: 8 + (i % 5) * 4,
      drift: 10 + (i % 4) * 5,
      phase: i * 0.7,
    }));
    this.crystals = [
      { x: 18, y: 150, h: 32, w: 10, angle: 0.45 },
      { x: 30, y: 310, h: 42, w: 12, angle: 0.3 },
      { x: 24, y: 440, h: 28, w: 9, angle: 0.55 },
      { x: this.logicalWidth - 22, y: 185, h: 36, w: 11, angle: -0.4 },
      { x: this.logicalWidth - 28, y: 360, h: 40, w: 12, angle: -0.35 },
    ];

    this.resize();
  }

  createWallProfile(edgeX, dir) {
    const pts = [];
    const step = 45;
    for (let y = 0; y <= this.logicalHeight + step; y += step) {
      const jagged = 26 + ((y * 17) % 34);
      pts.push({ x: edgeX + dir * jagged, y });
    }
    return pts;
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
    this.time = performance.now() * 0.001;
    const ctx = this.ctx;
    const w = this.logicalWidth;
    const h = this.logicalHeight;

    // Apply subtle seismic tremor camera shake
    const tremor = state.magnetic?.tremorIntensity ?? 0;
    ctx.save();
    if (tremor > 0.02) {
      const sx = (Math.random() - 0.5) * 8 * tremor;
      const sy = (Math.random() - 0.5) * 6 * tremor;
      ctx.translate(sx, sy);
    }

    // 1. Background Layer: Deep-crust cavern & arched mining tunnels
    this.drawBackground(ctx, w, h);

    // 2. Midground Layer: Industrial steel structures, lamps & rocky walls
    this.drawIndustrialStructures(ctx, w, h);
    this.drawRockyWalls(ctx, w, h);

    // 2.5 Siphon System: Two connected cobalt vessels with real-time water levels
    if (state.siphon) {
      this.drawSiphonVessels(ctx, state.siphon, w);
    }

    // 2.6 Interactive Vessel Gates
    if (Array.isArray(state.gates)) {
      this.drawGates(ctx, state.gates);
    }

      // 2.7 Moving Magnetic Ore Obstacles & Field Rings (inactive on Level 1 intro)
      if (state.level >= 2 && state.magnetic?.ores) {
        this.drawMagneticOres(ctx, state.magnetic);
      }

      // 2.75 Angled Bumper Walls for indirect water droplet rebounds
      if (Array.isArray(state.bumpers)) {
        this.drawBumpers(ctx, state.bumpers);
      }

      // 2.8 Beginner tutorial hint banner on Level 1
      if (state.level === 1) {
        this.drawTutorialHint(ctx, w);
      }

      // 3. Interactive Object Layer: Cobalt drops, hazards & player basin
      this.drawInteractiveObjects(ctx, state);

      // 4. Foreground & Atmospheric Layer: Floor grate, dust motes, mist & vignette
      this.drawForeground(ctx, w, h);

      ctx.restore();
    }

    drawBackground(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#040a18");
      bg.addColorStop(0.55, "#07142b");
      bg.addColorStop(1, "#0a1d3a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Distant deep-crust tunnel arches
      ctx.strokeStyle = "rgba(38, 84, 148, 0.22)";
      ctx.lineWidth = 14;
      for (let i = 0; i < 3; i++) {
        const inset = 110 + i * 75;
        const archY = 140 + i * 28;
        ctx.beginPath();
        ctx.moveTo(inset, h);
        ctx.lineTo(inset, archY);
        ctx.arc(w / 2, archY, w / 2 - inset, Math.PI, 0, false);
        ctx.lineTo(w - inset, h);
        ctx.stroke();
      }

      // Subtle deep cyan glow behind the central shaft
      const shaftGlow = ctx.createRadialGradient(w / 2, h * 0.42, 40, w / 2, h * 0.42, 390);
      shaftGlow.addColorStop(0, "rgba(0, 212, 255, 0.14)");
      shaftGlow.addColorStop(0.5, "rgba(45, 125, 255, 0.08)");
      shaftGlow.addColorStop(1, "rgba(4, 10, 24, 0)");
      ctx.fillStyle = shaftGlow;
      ctx.fillRect(0, 0, w, h);
    }

    drawIndustrialStructures(ctx, w, h) {
      // Overhead steel conduit & mine beam
      ctx.fillStyle = "#263242";
      ctx.fillRect(0, 18, w, 14);
      ctx.fillStyle = "#3f5066";
      ctx.fillRect(0, 18, w, 3);
      ctx.fillStyle = "#161f2b";
      ctx.fillRect(0, 30, w, 3);

      // Vertical metallic support pillars with cross-bracing
      const pillarXs = [108, w - 126];
      for (const px of pillarXs) {
        ctx.fillStyle = "#222e3e";
        ctx.fillRect(px, 28, 18, h - 28);
        ctx.fillStyle = "#3c4d63";
        ctx.fillRect(px + 2, 28, 4, h - 28);

        // Diagonal truss lines
        ctx.strokeStyle = "#324257";
        ctx.lineWidth = 2;
        for (let y = 40; y < h - 40; y += 56) {
          ctx.beginPath();
          ctx.moveTo(px + 2, y);
          ctx.lineTo(px + 16, y + 40);
          ctx.moveTo(px + 16, y);
          ctx.lineTo(px + 2, y + 40);
          ctx.stroke();
        }
      }

      // Hanging cyan industrial work lamps with volumetric cones
      const lampXs = [260, w / 2, w - 260];
      for (let i = 0; i < lampXs.length; i++) {
        const lx = lampXs[i];
        const pulse = 0.88 + Math.sin(this.time * 2.2 + i * 1.4) * 0.12;

        // Light cone
        const cone = ctx.createLinearGradient(lx, 46, lx, 290);
        cone.addColorStop(0, `rgba(0, 224, 255, ${0.14 * pulse})`);
        cone.addColorStop(1, "rgba(0, 224, 255, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(lx - 14, 46);
        ctx.lineTo(lx + 14, 46);
        ctx.lineTo(lx + 115, 290);
        ctx.lineTo(lx - 115, 290);
        ctx.closePath();
        ctx.fill();

        // Lamp cord & fixture
        ctx.strokeStyle = "#52657d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lx, 32);
        ctx.lineTo(lx, 44);
        ctx.stroke();

        ctx.fillStyle = "#37475a";
        ctx.fillRect(lx - 16, 42, 32, 7);
        ctx.fillStyle = "#7cf2ff";
        ctx.fillRect(lx - 11, 48, 22, 3);
      }
    }

    drawRockyWalls(ctx, w, h) {
      // Left wall
      ctx.fillStyle = "#0e192c";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (const pt of this.leftWall) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1f3a61";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right wall
      ctx.fillStyle = "#0e192c";
      ctx.beginPath();
      ctx.moveTo(w, 0);
      for (const pt of this.rightWall) ctx.lineTo(pt.x, pt.y);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#1f3a61";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing cobalt crystal clusters embedded in the rocky walls
      for (const c of this.crystals) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.angle);
        const grad = ctx.createLinearGradient(0, -c.h, 0, 0);
        grad.addColorStop(0, "#7ceeff");
        grad.addColorStop(0.5, "#2d7dff");
        grad.addColorStop(1, "#10316e");
        ctx.fillStyle = grad;
        ctx.shadowColor = "rgba(0, 212, 255, 0.55)";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(0, -c.h);
        ctx.lineTo(c.w / 2, -c.h * 0.35);
        ctx.lineTo(c.w / 3, 0);
        ctx.lineTo(-c.w / 3, 0);
        ctx.lineTo(-c.w / 2, -c.h * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    drawSiphonVessels(ctx, siphon, w) {
      const vesselW = 58;
      const vesselH = 112;
      const leftX = 148;
      const rightX = w - 148 - vesselW;
      const topY = 74;

      // Arching metallic siphon pipe connecting Vessel A -> Vessel B
      const p0 = { x: leftX + vesselW, y: topY + 26 };
      const p1 = { x: leftX + vesselW + 120, y: topY - 26 };
      const p2 = { x: rightX - 120, y: topY - 26 };
      const p3 = { x: rightX, y: topY + 34 };

      ctx.save();
      ctx.strokeStyle = "#3c4d63";
      ctx.lineWidth = 10;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();

      ctx.strokeStyle = "rgba(0, 212, 255, 0.25)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y);
      ctx.stroke();

      // Animated siphon water drips along the Bezier pipe
      for (const d of siphon.drips) {
        const t = d.t;
        const mt = 1 - t;
        const x =
          mt * mt * mt * p0.x +
          3 * mt * mt * t * p1.x +
          3 * mt * t * t * p2.x +
          t * t * t * p3.x;
        const y =
          mt * mt * mt * p0.y +
          3 * mt * mt * t * p1.y +
          3 * mt * t * t * p2.y +
          t * t * t * p3.y;

        ctx.fillStyle = "#7cf2ff";
        ctx.shadowColor = "rgba(0, 212, 255, 0.85)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Flow rate meter gauge on the center of the pipe
      const gaugeW = 132;
      const gaugeH = 38;
      const gaugeX = w / 2 - gaugeW / 2;
      const gaugeY = topY - 19;
      const flowPct = Math.max(0, Math.min(100, siphon.flowRate));

      ctx.save();
      ctx.fillStyle = "rgba(8, 18, 36, 0.92)";
      ctx.strokeStyle = "rgba(0, 212, 255, 0.5)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(gaugeX, gaugeY, gaugeW, gaugeH, 10);
      ctx.fill();
      ctx.stroke();

      // Meter track
      const barX = gaugeX + 10;
      const barY = gaugeY + 23;
      const barW = gaugeW - 20;
      const barH = 7;
      ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW, barH, 4);
      ctx.fill();

      // Meter active fill
      const fillW = (barW * flowPct) / 100;
      if (fillW > 0) {
        const mGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
        mGrad.addColorStop(0, "#2d7dff");
        mGrad.addColorStop(1, "#66f0ff");
        ctx.fillStyle = mGrad;
        ctx.beginPath();
        ctx.roundRect(barX, barY, fillW, barH, 4);
        ctx.fill();
      }

      // Meter labels
      ctx.fillStyle = "#8ceeff";
      ctx.font = "bold 10px Segoe UI, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`FLOW ${Math.round(flowPct)}%`, barX, gaugeY + 12);
      ctx.textAlign = "right";
      ctx.fillStyle = "#b8d4f2";
      ctx.fillText(`${(siphon.currentRate ?? 0).toFixed(1)} L/s`, barX + barW, gaugeY + 12);
      ctx.restore();

      // Helper to draw each glass/metallic vessel with graduated measurement ticks
      const drawVessel = (x, y, levelPct, label) => {
        const clamped = Math.max(0, Math.min(100, levelPct));
        const fillH = ((vesselH - 12) * clamped) / 100;
        const fillY = y + vesselH - 6 - fillH;

        // Glass interior
        ctx.save();
        ctx.fillStyle = "rgba(8, 20, 42, 0.72)";
        ctx.beginPath();
        ctx.roundRect(x, y, vesselW, vesselH, 10);
        ctx.fill();
        ctx.clip();

        // Cobalt water level with gentle wave
        if (fillH > 0) {
          const grad = ctx.createLinearGradient(x, fillY, x, y + vesselH);
          grad.addColorStop(0, "#66f0ff");
          grad.addColorStop(0.35, "#00b8ff");
          grad.addColorStop(1, "#1242a8");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(x, y + vesselH);
          ctx.lineTo(x, fillY);
          const wave = Math.sin(this.time * 3.5 + x * 0.05) * 3;
          ctx.quadraticCurveTo(x + vesselW / 2, fillY + wave, x + vesselW, fillY);
          ctx.lineTo(x + vesselW, y + vesselH);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Graduated measurement ticks (25%, 50%, 75%)
        ctx.strokeStyle = "rgba(214, 251, 255, 0.45)";
        ctx.lineWidth = 1;
        for (const mark of [25, 50, 75]) {
          const my = y + vesselH - 6 - ((vesselH - 12) * mark) / 100;
          ctx.beginPath();
          ctx.moveTo(x + 4, my);
          ctx.lineTo(x + (mark === 50 ? 15 : 10), my);
          ctx.stroke();
        }

        // Metallic rim & caps
        ctx.strokeStyle = "#5c7596";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x, y, vesselW, vesselH, 10);
        ctx.stroke();

        // Labels
        ctx.fillStyle = "#eaf6ff";
        ctx.font = "bold 11px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label, x + vesselW / 2, y - 9);
        ctx.fillText(`${Math.round(clamped)}%`, x + vesselW / 2, y + vesselH / 2 + 4);
      };

      drawVessel(leftX, topY, siphon.vesselA, "VESSEL A");
      drawVessel(rightX, topY, siphon.vesselB, "VESSEL B");
    }

    drawGates(ctx, gates) {
      for (const g of gates) {
        const half = g.width / 2;
        const slide = g.openProgress * (half - 4);
        const shake = g.status === "error" ? Math.sin(this.time * 48) * 3 : 0;

        let stroke = "#5c7596";
        let glowColor = "rgba(92, 117, 150, 0.2)";
        let tag = `${g.minTarget}-${g.maxTarget}%`;

        if (g.status === "open") {
          stroke = "#3dffb0";
          glowColor = "rgba(61, 255, 176, 0.6)";
          tag = "OPEN";
        } else if (g.status === "ready") {
          stroke = "#00d4ff";
          glowColor = "rgba(0, 212, 255, 0.65)";
          tag = "PRESS G";
        } else if (g.status === "error") {
          stroke = "#ff5c7c";
          glowColor = "rgba(255, 92, 124, 0.7)";
          tag = "LOCKED";
        }

        ctx.save();
        ctx.translate(shake, 0);
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = g.status === "locked" ? 0 : 12;

        // Left sliding door leaf
        ctx.fillStyle = "#26364a";
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.fillRect(g.x - slide, g.y, half - 1, g.height);
        ctx.strokeRect(g.x - slide, g.y, half - 1, g.height);

        // Right sliding door leaf
        ctx.fillRect(g.x + half + 1 + slide, g.y, half - 1, g.height);
        ctx.strokeRect(g.x + half + 1 + slide, g.y, half - 1, g.height);

        ctx.shadowBlur = 0;
        ctx.fillStyle = stroke;
        ctx.font = "bold 9px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(tag, g.x + half, g.y + g.height + 12);
        ctx.restore();
      }
    }

    drawMagneticOres(ctx, magnetic) {
      const tremor = magnetic.tremorIntensity ?? 0;

      for (const ore of magnetic.ores) {
        const pulse = 0.75 + Math.sin(this.time * 4.5 + ore.phase) * 0.25;
        const glow = ore.hitGlow ?? 0;

        ctx.save();
        // Concentric magnetic field aura
        const aura = ctx.createRadialGradient(
          ore.x,
          ore.y,
          ore.radius * 0.5,
          ore.x,
          ore.y,
          ore.fieldRadius
        );
        aura.addColorStop(0, `rgba(120, 190, 255, ${0.22 + glow * 0.25})`);
        aura.addColorStop(1, "rgba(0, 212, 255, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(ore.x, ore.y, ore.fieldRadius, 0, Math.PI * 2);
        ctx.fill();

        // Dashed field ring
        ctx.strokeStyle = glow > 0
          ? "#b8faff"
          : `rgba(110, 210, 255, ${0.32 * pulse + tremor * 0.3})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(ore.x, ore.y, ore.fieldRadius * (0.9 + pulse * 0.1), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Rotating metallic-cobalt ore core
        ctx.translate(ore.x, ore.y);
        ctx.rotate(this.time * 0.8 + ore.phase);
        ctx.fillStyle = "#2b3b52";
        ctx.strokeStyle = glow > 0 ? "#ffffff" : "#66e8ff";
        ctx.lineWidth = 2;
        ctx.shadowColor = "rgba(0, 212, 255, 0.75)";
        ctx.shadowBlur = 10 + glow * 14;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i;
          const r = i % 2 === 0 ? ore.radius : ore.radius * 0.76;
          const px = Math.cos(angle) * r;
          const py = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner glowing crystal core
        ctx.fillStyle = "#7cf2ff";
        ctx.beginPath();
        ctx.arc(0, 0, ore.radius * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle tremor warning banner when active
      if (tremor > 0.15) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 92, 124, ${0.8 * tremor})`;
        ctx.font = "bold 12px Segoe UI, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("TREMOR DETECTED — FLOW DISTURBED", this.logicalWidth / 2, 54);
        ctx.restore();
      }
    }

    drawBumpers(ctx, bumpers) {
      for (const b of bumpers) {
        const glow = b.hitGlow ?? 0;
        ctx.save();
        ctx.lineCap = "round";

        // Metallic bumper base
        ctx.strokeStyle = "#3c4d63";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        // Cyan rebound strip (brightens when a droplet bounces)
        ctx.strokeStyle = glow > 0 ? "#b8faff" : "#00d4ff";
        ctx.lineWidth = 4 + glow * 2;
        ctx.shadowColor = "rgba(0, 212, 255, 0.85)";
        ctx.shadowBlur = 8 + glow * 16;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        // End rivets
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#8ceeff";
        ctx.beginPath();
        ctx.arc(b.x1, b.y1, 3, 0, Math.PI * 2);
        ctx.arc(b.x2, b.y2, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }
    }

    drawTutorialHint(ctx, w) {
      ctx.save();
      ctx.fillStyle = "rgba(8, 18, 36, 0.8)";
      ctx.strokeStyle = "rgba(0, 212, 255, 0.38)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 265, 42, 530, 22, 11);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#b8ecff";
      ctx.font = "600 10.5px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        "LEVEL 1: Meter flow [Q/E] • Rebound drops off bumpers • Press [G] when vessels hit 45–75%",
        w / 2,
        53
      );
      ctx.restore();
    }

    drawInteractiveObjects(ctx, state) {
      // Falling cobalt drops & hazards
      for (const item of state.obstacles) {
        if (item.type === "hazard") {
          ctx.save();
          ctx.translate(item.x, item.y);
          ctx.rotate(Math.PI / 4 + this.time * 1.4);
          ctx.fillStyle = "#ff5c7c";
          ctx.shadowColor = "rgba(255, 92, 124, 0.55)";
          ctx.shadowBlur = 14;
          const size = item.radius * 1.35;
          ctx.fillRect(-size / 2, -size / 2, size, size);
          ctx.strokeStyle = "#ffd1dc";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-size / 2, -size / 2, size, size);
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
        grad.addColorStop(0, "#d6fbff");
        grad.addColorStop(0.45, "#00d4ff");
        grad.addColorStop(1, "#184ec9");
        ctx.save();
        ctx.fillStyle = grad;
        ctx.shadowColor = "rgba(0, 212, 255, 0.5)";
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(item.x, item.y, item.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Player animated underground cobalt miner
      const p = state.player;
      const facing = p.facing ?? 1;
      const anim = p.animTime ?? 0;
      const isRunning = p.state === "run";
      const bob = isRunning ? Math.abs(Math.sin(anim)) * 3 : Math.sin(anim) * 1.2;
      const legSwing = isRunning ? Math.sin(anim) * 7 : 0;

      // Movement dust puffs
      if (Array.isArray(p.particles)) {
        for (const pt of p.particles) {
          const alpha = Math.max(0, pt.life / pt.maxLife);
          ctx.fillStyle = `rgba(124, 242, 255, ${alpha * 0.55})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.save();
      ctx.translate(p.x + p.width / 2, p.y + p.height);
      ctx.scale(facing * (p.squashX ?? 1), p.squashY ?? 1);
      ctx.translate(0, -p.height - bob);

      // Back-mounted glowing cobalt clepsydra canister
      ctx.fillStyle = "#26364a";
      ctx.fillRect(-16, 20, 10, 24);
      ctx.fillStyle = "#00d4ff";
      ctx.shadowColor = "rgba(0, 212, 255, 0.7)";
      ctx.shadowBlur = 10;
      ctx.fillRect(-14, 24, 6, 16);
      ctx.shadowBlur = 0;

      // Animated legs / mining boots
      ctx.fillStyle = "#1d2c40";
      ctx.fillRect(-8 + legSwing * 0.6, 42, 7, 14);
      ctx.fillRect(2 - legSwing * 0.6, 42, 7, 14);
      ctx.fillStyle = "#485d75";
      ctx.fillRect(-9 + legSwing * 0.6, 52, 9, 6);
      ctx.fillRect(1 - legSwing * 0.6, 52, 9, 6);

      // Torso (dark blue & metallic grey mining suit)
      ctx.fillStyle = "#1b3a68";
      ctx.beginPath();
      ctx.roundRect(-10, 19, 20, 25, 6);
      ctx.fill();
      ctx.strokeStyle = "#5c7596";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glowing cyan chest core
      ctx.fillStyle = "#7cf2ff";
      ctx.fillRect(-3, 25, 8, 6);

      // Helmet
      ctx.fillStyle = "#2d7dff";
      ctx.beginPath();
      ctx.arc(0, 12, 11, Math.PI, 0, false);
      ctx.lineTo(11, 16);
      ctx.lineTo(-11, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#9fd8ff";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Headlamp & subtle cyan beam
      ctx.fillStyle = "#d6fbff";
      ctx.fillRect(8, 8, 5, 5);
      const beam = ctx.createLinearGradient(13, 10, 95, 10);
      beam.addColorStop(0, "rgba(124, 242, 255, 0.3)");
      beam.addColorStop(1, "rgba(124, 242, 255, 0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(13, 7);
      ctx.lineTo(95, -18);
      ctx.lineTo(95, 36);
      ctx.lineTo(13, 14);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }

    drawForeground(ctx, w, h) {
      // Bottom industrial grating / ledge
      ctx.fillStyle = "#182334";
      ctx.fillRect(0, h - 18, w, 18);
      ctx.fillStyle = "#32465e";
      ctx.fillRect(0, h - 18, w, 3);
      ctx.strokeStyle = "#26364a";
      ctx.lineWidth = 2;
      for (let x = 0; x < w; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, h - 15);
        ctx.lineTo(x + 12, h);
        ctx.stroke();
      }

      // Drifting ambient cyan/cobalt dust motes
      for (const d of this.dust) {
        const y = (d.y + this.time * d.speed) % h;
        const x = (d.x + Math.sin(this.time * 0.8 + d.phase) * d.drift + w) % w;
        ctx.fillStyle = "rgba(124, 242, 255, 0.28)";
        ctx.beginPath();
        ctx.arc(x, y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bottom atmospheric mist
      const mist = ctx.createLinearGradient(0, h - 90, 0, h);
      mist.addColorStop(0, "rgba(0, 180, 255, 0)");
      mist.addColorStop(1, "rgba(0, 180, 255, 0.14)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, h - 90, w, 90);

      // Subtle cavern vignette
      const vignette = ctx.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w * 0.68);
      vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
      vignette.addColorStop(1, "rgba(2, 6, 14, 0.55)");
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, w, h);
    }
  }
