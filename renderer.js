/**
 * 2D Kafa Topu (Head Ball) - Procedural Canvas Graphics Renderer
 * Expert Full-Stack Developer Edition
 * 
 * Functions:
 * - Ambient background stadium spotlight and starry particle animation.
 * - Dynamic match pitch, floodlights, goals, and grid lines.
 * - Procedural vector caricature drawing (heads, hair, expressive eyes, kits, shoes).
 * - Animated kick swinging shoe rotation.
 * - Particle trail emitter for fireball shots and powerups.
 */

export class GameRenderer {
  constructor() {
    this.smokeParticles = [];
    this.crowdFlashers = [];
    this.blinkTimer = 0;
    this.flameParticles = [];
    this.lowPerformanceMode = false; // settings toggle
    this.screenShake = 0;
    this.confettiParticles = [];
    this.kickSparks = []; // type-colored impact spark particles
    
    // Set up crowd lights once
    for (let i = 0; i < 40; i++) {
      this.crowdFlashers.push({
        x: 50 + Math.random() * 900,
        y: 80 + Math.random() * 120,
        intensity: Math.random(),
        speed: 0.02 + Math.random() * 0.04
      });
    }
  }

  // 1. Renders the stunning animated background on the login/menu screens
  drawAmbientBackground(canvas, ctx) {
    const w = canvas.width = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Deep slate blue gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, '#090d16');
    skyGrad.addColorStop(0.5, '#0d1527');
    skyGrad.addColorStop(1, '#020617');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Draw ambient floating star/light particles
    ctx.fillStyle = 'rgba(6, 182, 212, 0.15)'; // translucent cyan
    for (let i = 0; i < 15; i++) {
      const size = 3 + Math.sin(Date.now() * 0.001 + i) * 2;
      const x = (w * 0.07 + (i * 97.4)) % w;
      const y = (h * 0.12 + (i * 143.9)) % h;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Waving spotlight cones
    const now = Date.now() * 0.0006;
    const drawSpotlight = (x, y, angleOffset, color) => {
      ctx.save();
      ctx.translate(x, y);
      const angle = Math.PI/2 + Math.sin(now + angleOffset) * 0.3; // oscillate
      ctx.rotate(angle);
      
      const grad = ctx.createLinearGradient(0, 0, 0, h * 0.7);
      grad.addColorStop(0, color);
      grad.addColorStop(0.4, 'rgba(6, 182, 212, 0.08)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(-120, h * 0.8);
      ctx.lineTo(120, h * 0.8);
      ctx.lineTo(10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    if (!this.lowPerformanceMode) {
      drawSpotlight(w * 0.15, -50, 0, 'rgba(6, 182, 212, 0.25)'); // Cyan P1 light
      drawSpotlight(w * 0.85, -50, Math.PI, 'rgba(34, 197, 94, 0.25)'); // Emerald P2 light
    }
  }

  // 2. Main Match Arena drawing pipeline
  drawArena(canvas, ctx, p1, p2, ball, powerups, matchTimer) {
    const w = canvas.width;
    const h = canvas.height;
    const floorY = 420;

    // A. Draw Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, floorY);
    skyGrad.addColorStop(0, '#0a0f1d');
    skyGrad.addColorStop(0.6, '#0f172a');
    skyGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, floorY);

    // B. Draw Stadium Stands & Cheering Crowds (Procedural concrete tiered stands with jumping spectator crowd circles)
    const tierHeight = 32;
    const startY = 100;
    const numTiers = 4;
    const isGoalActive = this.confettiParticles && this.confettiParticles.length > 0;

    // Draw Concrete Stands
    for (let i = 0; i < numTiers; i++) {
      const ty = startY + i * tierHeight;
      // Draw horizontal platform
      ctx.fillStyle = '#1e293b'; // Slate concrete step platform
      ctx.fillRect(0, ty, w, tierHeight - 6);
      ctx.fillStyle = '#0f172a'; // Concrete step riser shadow
      ctx.fillRect(0, ty + tierHeight - 6, w, 6);
      
      // Stand divider lines for tiered feel
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, ty);
      ctx.lineTo(w, ty);
      ctx.stroke();
    }

    // Initialize team-colored spectators once
    if (!this.spectators || this.spectators.length === 0) {
      this.spectators = [];
      for (let tier = 0; tier < numTiers; tier++) {
        const ty = startY + tier * tierHeight + 12;
        const numSpectators = 38 + tier * 4;
        for (let j = 0; j < numSpectators; j++) {
          const xPct = 0.02 + 0.96 * (j / (numSpectators - 1)) + (Math.random() - 0.5) * 0.01;
          this.spectators.push({
            xPct: xPct,
            y: ty,
            tier: tier,
            phase: Math.random() * Math.PI * 2,
            baseSize: 5.5 + Math.random() * 2.5
          });
        }
      }
    }

    // Draw Spectators with dynamic team color mapping
    const getTeamColors = (p) => {
      let primary = p.jerseyColor;
      let secondary = p.stripeColor;
      if (!primary) {
        if (p.team === 'GS') {
          primary = '#b91c1c';
          secondary = '#eab308';
        } else if (p.team === 'FB') {
          primary = '#1e3a8a';
          secondary = '#eab308';
        } else if (p.team === 'BJK') {
          primary = '#111111';
          secondary = '#ffffff';
        } else if (p.team === 'TS') {
          primary = '#701a75';
          secondary = '#38bdf8';
        } else {
          primary = '#475569';
          secondary = '#94a3b8';
        }
      }
      return { primary, secondary: secondary || primary };
    };

    const p1Colors = getTeamColors(p1);
    const p2Colors = getTeamColors(p2);

    this.spectators.forEach(s => {
      const isLeft = s.xPct < 0.5;
      const colors = isLeft ? p1Colors : p2Colors;

      // Animate jumping
      s.phase += isGoalActive ? 0.24 : 0.04;
      const jump = isGoalActive ? -Math.abs(Math.sin(s.phase) * 16) : Math.sin(s.phase) * 1.8;

      const sx = s.xPct * w;
      const sy = s.y + jump;

      // Draw spectator body (shirt)
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(sx, sy + 6, s.baseSize, Math.PI, 0);
      ctx.fill();

      // Scarf trim (striped secondary color)
      ctx.fillStyle = colors.secondary;
      ctx.fillRect(sx - s.baseSize * 0.7, sy + 3, s.baseSize * 1.4, 2.5);

      // Head
      ctx.fillStyle = '#fbcfe8'; // soft skin
      ctx.beginPath();
      ctx.arc(sx, sy - 1, s.baseSize * 0.65, 0, Math.PI * 2);
      ctx.fill();

      // Hair details or caps for variety
      if (!this.lowPerformanceMode) {
        if (s.xPct % 0.08 < 0.03) {
          ctx.fillStyle = '#451a03'; // brown hair
          ctx.beginPath();
          ctx.arc(sx, sy - 2.5, s.baseSize * 0.68, Math.PI, Math.PI * 2);
          ctx.fill();
        } else if (s.xPct % 0.08 < 0.06) {
          ctx.fillStyle = colors.primary; // team cap
          ctx.beginPath();
          ctx.arc(sx, sy - 2.5, s.baseSize * 0.55, Math.PI, Math.PI * 2);
          ctx.fill();
        }
      }
    });

    // Dynamic camera crowd flashes (phone lights waving)
    if (!this.lowPerformanceMode) {
      this.crowdFlashers.forEach(cf => {
        const speedMultiplier = isGoalActive ? 4.5 : 1.0;
        cf.intensity += cf.speed * speedMultiplier;
        if (cf.intensity > 1.0 || cf.intensity < 0) cf.speed = -cf.speed;
        const alpha = 0.1 + Math.max(0, cf.intensity) * 0.75;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(cf.x, cf.y, (2 + Math.abs(cf.intensity) * 2) * (isGoalActive ? 1.5 : 1.0), 0, Math.PI * 2);
        ctx.fill();
      });
    }


    // C. Draw Vector Floodlight Towers
    const drawTower = (x, isLeft) => {
      ctx.save();
      ctx.translate(x, 40);
      // Tower Pole
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(isLeft ? -25 : 25, 140);
      ctx.stroke();
      
      // Light Bank (3 glowing spots)
      ctx.fillStyle = '#64748b';
      ctx.fillRect(-20, -10, 40, 20);
      
      ctx.fillStyle = '#f8fafc';
      if (!this.lowPerformanceMode) {
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 15;
      }
      ctx.beginPath();
      ctx.arc(-10, 0, 6, 0, Math.PI * 2);
      ctx.arc(10, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.shadowBlur = 0; // reset
    };
    drawTower(60, true);
    drawTower(w - 60, false);

    // D. Pitch grass (Alternating stripes)
    const stripeWidth = 50;
    for (let x = 0; x < w; x += stripeWidth * 2) {
      ctx.fillStyle = '#0f5132'; // dark green stripe
      ctx.fillRect(x, floorY, stripeWidth, h - floorY);
      ctx.fillStyle = '#146c43'; // light green stripe
      ctx.fillRect(x + stripeWidth, floorY, stripeWidth, h - floorY);
    }
    
    // Top Grass Border line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();

    // Center pitch ring
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(w / 2, floorY, 120, Math.PI, 0);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(w / 2, floorY);
    ctx.lineTo(w / 2, h);
    ctx.stroke();

    // E. Draw Goals (Net geometry, procedural scales)
    const drawGoal = (xSide, p1Effect, p2Effect, isLeft) => {
      ctx.save();
      const isBig = p1Effect === 'giant_goal' || p2Effect === 'giant_goal';
      const isSmall = p1Effect === 'small_goal' || p2Effect === 'small_goal';
      
      const goalH = 180 * (isBig ? 1.35 : (isSmall ? 0.65 : 1.0));
      const goalY = floorY - goalH;
      const goalW = 85;

      // Draw Net Netting
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.lineWidth = 1.5;
      
      const rows = 12;
      const cols = 6;
      // Draw diagonal strings
      for (let i = 0; i <= rows; i++) {
        const netY = goalY + (goalH / rows) * i;
        ctx.beginPath();
        ctx.moveTo(isLeft ? 0 : w, netY);
        ctx.lineTo(isLeft ? goalW : w - goalW, goalY + (netY - goalY) * 0.95);
        ctx.stroke();
      }
      for (let j = 0; j <= cols; j++) {
        const netX = isLeft ? (goalW / cols) * j : w - (goalW / cols) * j;
        ctx.beginPath();
        ctx.moveTo(netX, goalY);
        ctx.lineTo(isLeft ? netX * 0.9 : w - (w - netX) * 0.9, floorY);
        ctx.stroke();
      }

      // Draw Main Neon Goal Posts
      ctx.strokeStyle = isLeft ? '#06b6d4' : '#10b981'; // cyan vs green posts
      if (!this.lowPerformanceMode) {
        ctx.shadowColor = ctx.strokeStyle;
        ctx.shadowBlur = 10;
      }
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      
      ctx.beginPath();
      if (isLeft) {
        ctx.moveTo(0, goalY);
        ctx.lineTo(goalW, goalY);
        ctx.lineTo(goalW, floorY);
      } else {
        ctx.moveTo(w, goalY);
        ctx.lineTo(w - goalW, goalY);
        ctx.lineTo(w - goalW, floorY);
      }
      ctx.stroke();
      ctx.restore();
      ctx.shadowBlur = 0;
    };

    // Draw Left and Right goals
    const isP1BigGoal = p2.effect === 'giant_goal';
    const isP1SmallGoal = p2.effect === 'small_goal';
    const isP2BigGoal = p1.effect === 'giant_goal';
    const isP2SmallGoal = p1.effect === 'small_goal';

    drawGoal(0, isP1BigGoal ? 'giant_goal' : null, isP1SmallGoal ? 'small_goal' : null, true);
    drawGoal(w, isP2BigGoal ? 'giant_goal' : null, isP2SmallGoal ? 'small_goal' : null, false);

    // F. Draw Floating Power-Ups
    powerups.forEach(pu => {
      pu.pulse += 0.05;
      const hover = Math.sin(pu.pulse) * 5;
      
      ctx.save();
      ctx.translate(pu.x, pu.y + hover);
      
      // Halo gradient
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, pu.radius * 1.5);
      let pColor = '#a855f7'; // purple default (freeze)
      if (pu.type === 'fireball') pColor = '#ef4444';
      if (pu.type === 'giant_goal' || pu.type === 'small_goal') pColor = '#eab308';
      if (pu.type === 'giant_player') pColor = '#ec4899';
      if (pu.type === 'speed_boost') pColor = '#3b82f6';

      halo.addColorStop(0, pColor);
      halo.addColorStop(0.4, pColor + '33');
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, pu.radius * 1.6, 0, Math.PI*2);
      ctx.fill();

      // Outer hexagonal frame
      ctx.strokeStyle = pColor;
      ctx.shadowColor = pColor;
      ctx.shadowBlur = 8;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let side = 0; side < 6; side++) {
        const ang = (Math.PI / 3) * side + Date.now() * 0.002;
        const hx = Math.cos(ang) * pu.radius;
        const hy = Math.sin(ang) * pu.radius;
        if (side === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();

      // Core Icon
      ctx.fillStyle = '#ffffff';
      ctx.font = '14px FontAwesome';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      let icon = '\uf2dd'; // snowflake for freeze
      if (pu.type === 'fireball') icon = '\uf06d'; // fire
      if (pu.type === 'giant_goal') icon = '\uf0c9'; // bars
      if (pu.type === 'small_goal') icon = '\uf564'; // shield
      if (pu.type === 'giant_player') icon = '\uf521'; // crown
      if (pu.type === 'speed_boost') icon = '\uf0e7'; // lightning bolt
      
      ctx.fillText(icon, 0, 0);
      ctx.restore();
      ctx.shadowBlur = 0;
    });

    // G. Draw Players (Procedural caricature rendering!)
    this.drawPlayer(ctx, p1, true);
    this.drawPlayer(ctx, p2, false);

    // H. Draw Ball (Physics trails & texture panels)
    this.drawBall(ctx, ball);

    // I0. Draw Kick Impact Sparks (rendered above ball, below confetti)
    if (!this.lowPerformanceMode) {
      this.updateKickSparks(ctx, p1, p2);
    }

    // I. Draw and Update Confetti Particles
    if (this.confettiParticles && this.confettiParticles.length > 0) {
      this.drawConfetti(ctx, h);
    }

    // J. Render Speech Bubbles for Quick-Chat
    const drawSpeechBubble = (p) => {
      if (p.chatMessage) {
        ctx.save();
        ctx.font = 'bold 12px "Outfit", sans-serif';
        const textWidth = ctx.measureText(p.chatMessage).width;
        const padX = 12;
        const padY = 8;
        const bubbleW = textWidth + padX * 2;
        const bubbleH = 26;
        
        const finalHeadScale = p.scale * (p.tallScale || 1.0);
        const bx = p.x;
        const by = p.y - p.radius * finalHeadScale - 45; // elevated above hat
        
        // Draw Glassmorphic Speech Bubble Background
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)'; // Sleek dark slate glass
        ctx.strokeStyle = '#06b6d4'; // Cyan neon border
        ctx.lineWidth = 2;
        
        // Rounded Rect
        const r = 8;
        ctx.beginPath();
        ctx.moveTo(bx - bubbleW/2 + r, by - bubbleH/2);
        ctx.lineTo(bx + bubbleW/2 - r, by - bubbleH/2);
        ctx.quadraticCurveTo(bx + bubbleW/2, by - bubbleH/2, bx + bubbleW/2, by - bubbleH/2 + r);
        ctx.lineTo(bx + bubbleW/2, by + bubbleH/2 - r);
        ctx.quadraticCurveTo(bx + bubbleW/2, by + bubbleH/2, bx + bubbleW/2 - r, by + bubbleH/2);
        
        // Bubble Pointer pointing down
        ctx.lineTo(bx + 6, by + bubbleH/2);
        ctx.lineTo(bx, by + bubbleH/2 + 8);
        ctx.lineTo(bx - 6, by + bubbleH/2);
        
        ctx.lineTo(bx - bubbleW/2 + r, by + bubbleH/2);
        ctx.quadraticCurveTo(bx - bubbleW/2, by + bubbleH/2, bx - bubbleW/2, by + bubbleH/2 - r);
        ctx.lineTo(bx - bubbleW/2, by - bubbleH/2 + r);
        ctx.quadraticCurveTo(bx - bubbleW/2, by - bubbleH/2, bx - bubbleW/2 + r, by - bubbleH/2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Draw Text inside speech bubble
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.chatMessage, bx, by);
        
        ctx.restore();
      }
    };
    
    drawSpeechBubble(p1);
    drawSpeechBubble(p2);
  }

  // Draw Player Caricature
  drawPlayer(ctx, p, isP1) {
    const shadeColor = (color, percent) => {
      if (!color || color.charAt(0) !== '#') return '#ffffff';
      let R = parseInt(color.substring(1, 3), 16) || 0;
      let G = parseInt(color.substring(3, 5), 16) || 0;
      let B = parseInt(color.substring(5, 7), 16) || 0;

      R = parseInt(R * (100 + percent) / 100);
      G = parseInt(G * (100 + percent) / 100);
      B = parseInt(B * (100 + percent) / 100);

      R = (R < 255) ? R : 255;
      G = (G < 255) ? G : 255;
      B = (B < 255) ? B : 255;

      R = (R > 0) ? R : 0;
      G = (G > 0) ? G : 0;
      B = (B > 0) ? B : 0;

      const rHex = R.toString(16).padStart(2, '0');
      const gHex = G.toString(16).padStart(2, '0');
      const bHex = B.toString(16).padStart(2, '0');

      return `#${rHex}${gHex}${bHex}`;
    };

    const finalScale = p.scale * (p.tallScale || 1.0);

    ctx.save();
    ctx.translate(p.x, p.y);

    const baseSkin = p.skinColor || '#ffe5cc';
    const skinGrad = ctx.createRadialGradient(-p.radius * 0.2, -p.radius * 0.2, 5, 0, 0, p.radius);
    skinGrad.addColorStop(0, baseSkin);
    skinGrad.addColorStop(1, shadeColor(baseSkin, -18)); // shaded skin shadow

    // 1. Draw Player Shadow on pitch floor
    ctx.restore();
    ctx.save();
    const jumpOffset = Math.max(0, 420 - (p.y + p.radius));
    const shadowScale = Math.max(0.2, 1.0 - (jumpOffset / 200)) * finalScale;
    const shadowAlpha = Math.max(0.1, 0.4 - (jumpOffset / 200));

    ctx.fillStyle = `rgba(15, 23, 42, ${shadowAlpha})`;
    ctx.beginPath();
    ctx.ellipse(p.x, 420, p.radius * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(p.x, p.y);

    // 2. Draw Jersey Body (Capsule below head)
    ctx.save();
    const jerseyY = p.radius * 0.8;
    ctx.translate(0, jerseyY);
    ctx.scale(finalScale, finalScale);

    // Jersey Gradient & Team Colors
    let baseColor = p.jerseyColor;
    let stripesColor = p.stripeColor;
    if (!baseColor) {
      if (p.team === 'GS') {
        baseColor = '#b91c1c'; // Red
        stripesColor = '#eab308'; // Yellow
      } else if (p.team === 'FB') {
        baseColor = '#1e3a8a'; // Navy
        stripesColor = '#eab308'; // Yellow
      } else if (p.team === 'BJK') {
        baseColor = '#ffffff'; // White
        stripesColor = '#000000'; // Black
      } else if (p.team === 'TS') {
        baseColor = '#701a75'; // Claret
        stripesColor = '#38bdf8'; // Sky Blue
      } else {
        baseColor = '#475569';
        stripesColor = '#94a3b8';
      }
    }

    const jerseyGrad = ctx.createLinearGradient(-25, 0, 25, 0);
    jerseyGrad.addColorStop(0, baseColor);
    jerseyGrad.addColorStop(1, shadeColor(baseColor, -15));

    ctx.fillStyle = jerseyGrad;
    ctx.beginPath();
    ctx.ellipse(0, 5, 24, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw vertical stripes representing authentic football kit
    if (stripesColor) {
      ctx.fillStyle = stripesColor;
      ctx.fillRect(-14, -8, 6, 25);
      ctx.fillRect(8, -8, 6, 25);
    }

    // Collar trim
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -9, 8, 0, Math.PI);
    ctx.stroke();

    // Draw jersey number on chest
    if (p.number !== undefined) {
      ctx.fillStyle = stripesColor || '#ffffff';
      ctx.font = 'bold 11px "digital", "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.number, 0, 6);
    }

    ctx.restore();

    // 3. Draw Big Head
    ctx.save();
    ctx.scale(finalScale, finalScale);
    ctx.fillStyle = skinGrad;
    
    // Glowing border freeze indicator
    if (p.effect === 'freeze') {
      ctx.strokeStyle = '#06b6d4';
      if (!this.lowPerformanceMode) {
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 18;
      }
      ctx.lineWidth = 4;
    } else {
      ctx.strokeStyle = 'rgba(0,0,0,0.2)';
      ctx.lineWidth = 1.5;
    }

    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    if (p.effect === 'freeze' || p.isKicking) {
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();

    // 4. Draw Hair (Footballer styles)
    ctx.save();
    ctx.scale(finalScale, finalScale);
    ctx.fillStyle = p.hairColor || '#3d2612';
    const hType = p.hairType || 'buzzcut';

    if (hType === 'bleached') {
      // Mauro Icardi spike bleached yellow hair
      ctx.beginPath();
      ctx.moveTo(-36, -10);
      ctx.quadraticCurveTo(-20, -42, 0, -42);
      ctx.quadraticCurveTo(20, -42, 36, -10);
      ctx.quadraticCurveTo(34, -28, 26, -34);
      ctx.lineTo(22, -45);
      ctx.lineTo(12, -35);
      ctx.lineTo(0, -49); // middle spike
      ctx.lineTo(-12, -35);
      ctx.lineTo(-22, -45);
      ctx.lineTo(-26, -34);
      ctx.closePath();
      ctx.fill();
    } 
    else if (hType === 'cap') {
      // Goalkeeper cap (Muslera)
      ctx.beginPath();
      ctx.arc(0, -10, 36, Math.PI, Math.PI * 2);
      ctx.fill();
      
      // Draw cap visor sticking out forward
      ctx.fillStyle = '#0f172a'; // darker visor color
      ctx.beginPath();
      const visorDir = isP1 ? 1 : -1;
      ctx.moveTo(10 * visorDir, -30);
      ctx.lineTo(44 * visorDir, -22);
      ctx.lineTo(34 * visorDir, -10);
      ctx.closePath();
      ctx.fill();
    } 
    else if (hType === 'short_curly') {
      // Short curly afro puff (Osimhen)
      ctx.beginPath();
      for (let a = -Math.PI; a <= 0; a += 0.25) {
        const hx = Math.cos(a) * 35;
        const hy = Math.sin(a) * 35 - 5;
        ctx.arc(hx, hy, 8, 0, Math.PI * 2);
      }
      ctx.fill();
    } 
    else if (hType === 'slick_back') {
      // Slick back combed (Tadic)
      ctx.beginPath();
      ctx.moveTo(-36, -10);
      ctx.bezierCurveTo(-34, -40, 20, -48, 36, -15);
      ctx.bezierCurveTo(24, -20, 10, -22, -15, -15);
      ctx.bezierCurveTo(-25, -12, -34, -5, -36, -10);
      ctx.closePath();
      ctx.fill();
    } 
    else if (hType === 'neat_brown' || hType === 'neat_sidepart' || hType === 'beard_neat' || hType === 'styled_brown') {
      // Neat sidepart with styled comb-over
      ctx.beginPath();
      ctx.moveTo(-36, -12);
      ctx.bezierCurveTo(-30, -42, 20, -42, 36, -12);
      ctx.bezierCurveTo(24, -22, -10, -22, -36, -12);
      ctx.closePath();
      ctx.fill();
      
      // Sideburns
      ctx.fillRect(isP1 ? -36 : 30, -12, 6, 20);
      
      // Stubble beard for neat styles
      if (hType === 'beard_neat' || hType === 'neat_brown') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)'; // stubble effect
        ctx.beginPath();
        ctx.arc(0, 8, 36.5, 0, Math.PI);
        ctx.fill();
      }
    } 
    else if (hType === 'spiky') {
      // Spiky hair (Rafa Silva)
      ctx.beginPath();
      ctx.moveTo(-36, -8);
      ctx.lineTo(-24, -38);
      ctx.lineTo(-16, -30);
      ctx.lineTo(0, -44);
      ctx.lineTo(12, -30);
      ctx.lineTo(24, -38);
      ctx.lineTo(36, -8);
      ctx.bezierCurveTo(24, -20, -24, -20, -36, -8);
      ctx.closePath();
      ctx.fill();
    } 
    else if (hType === 'curly_dreads') {
      // Curly dreadlock puffs (Gedson Fernandes)
      for (let i = 0; i < 6; i++) {
        const dx = -24 + i * 10;
        const dy = -36 - Math.sin((i / 5) * Math.PI) * 10;
        ctx.beginPath();
        ctx.arc(dx, dy, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    } 
    else if (hType === 'buzzcut') {
      // Buzzcut - very close crop outline
      ctx.strokeStyle = p.hairColor || '#3d2612';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 36.5, Math.PI, Math.PI * 2);
      ctx.stroke();
    } 
    else if (hType === 'blonde_tips') {
      // Blonde tips (Banza)
      ctx.fillStyle = '#111111'; // black base
      ctx.beginPath();
      ctx.arc(0, -8, 36, Math.PI, Math.PI * 2);
      ctx.fill();
      
      ctx.fillStyle = '#ffd700'; // gold tips
      ctx.beginPath();
      for (let a = -Math.PI; a <= 0; a += 0.4) {
        const tx = Math.cos(a) * 36;
        const ty = Math.sin(a) * 36 - 6;
        ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();

    // 4.6. Draw Cosmetic Hat right after hair
    if (p.equippedHat) {
      ctx.save();
      ctx.scale(finalScale, finalScale);
      
      const hatY = -34; // right on top of head
      const hDir = isP1 ? 1 : -1;
      
      if (p.equippedHat === 'crown') {
        // Gold Crown
        ctx.fillStyle = '#fbbf24'; // beautiful gold
        ctx.strokeStyle = '#d97706'; // darker gold stroke
        ctx.lineWidth = 1.5;
        
        ctx.beginPath();
        ctx.moveTo(-25, hatY + 6);
        ctx.lineTo(-25, hatY - 12);
        ctx.lineTo(-13, hatY - 2);
        ctx.lineTo(0, hatY - 18); // center spike
        ctx.lineTo(13, hatY - 2);
        ctx.lineTo(25, hatY - 12);
        ctx.lineTo(25, hatY + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Crown jewels
        ctx.fillStyle = '#ef4444'; // Red ruby on spikes
        ctx.beginPath();
        ctx.arc(-25, hatY - 12, 3, 0, Math.PI * 2);
        ctx.arc(0, hatY - 18, 3, 0, Math.PI * 2);
        ctx.arc(25, hatY - 12, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#3b82f6'; // Blue sapphire in middle
        ctx.beginPath();
        ctx.arc(0, hatY - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      else if (p.equippedHat === 'pirate') {
        // Pirate Hat (Tricorne style)
        ctx.fillStyle = '#1e293b'; // Dark gray/black
        ctx.strokeStyle = '#fbbf24'; // Gold trim
        ctx.lineWidth = 2;
        
        ctx.beginPath();
        ctx.moveTo(-32, hatY + 4);
        ctx.quadraticCurveTo(0, hatY - 18, 32, hatY + 4);
        ctx.quadraticCurveTo(18, hatY - 8, 0, hatY - 4);
        ctx.quadraticCurveTo(-18, hatY - 8, -32, hatY + 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Skull and crossbones in the middle
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, hatY - 8, 3.5, 0, Math.PI * 2); // skull head
        ctx.fill();
        ctx.fillRect(-1.5, hatY - 5, 3, 4); // skull jaw
      }
      else if (p.equippedHat === 'cowboy') {
        // Cowboy Hat
        ctx.fillStyle = '#78350f'; // Brown leather
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 1.5;
        
        // Crown
        ctx.beginPath();
        ctx.moveTo(-18, hatY + 2);
        ctx.bezierCurveTo(-18, hatY - 18, -10, hatY - 22, 0, hatY - 16); // crease in hat top
        ctx.bezierCurveTo(10, hatY - 22, 18, hatY - 18, 18, hatY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Brim
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(0, hatY + 2, 34, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Black band
        ctx.fillStyle = '#111111';
        ctx.fillRect(-17, hatY - 2, 34, 4);
      }
      else if (p.equippedHat === 'santa') {
        // Santa Hat
        ctx.fillStyle = '#ef4444'; // Red hat body
        ctx.beginPath();
        ctx.moveTo(-24, hatY + 2);
        ctx.quadraticCurveTo(-15, hatY - 24, 10, hatY - 20); // folded down
        ctx.quadraticCurveTo(24, hatY - 12, 22, hatY - 2);
        ctx.lineTo(16, hatY - 2);
        ctx.quadraticCurveTo(16, hatY - 12, -4, hatY - 16);
        ctx.quadraticCurveTo(-16, hatY - 10, -24, hatY + 2);
        ctx.closePath();
        ctx.fill();
        
        // White trim band
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(-2, hatY + 2, 25, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // White pompom
        ctx.beginPath();
        ctx.arc(22, hatY - 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      else if (p.equippedHat === 'helmet') {
        // Cyber Helmet / Space helmet (Glassmorphic or glowing visor)
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)'; // Dark futuristic structure
        ctx.strokeStyle = '#06b6d4'; // Cyan neon outlines
        ctx.lineWidth = 2.5;
        
        // Main helmet shape wrapping head
        ctx.beginPath();
        ctx.arc(0, hatY + 12, 38, Math.PI * 1.15, Math.PI * 1.85);
        ctx.lineTo(24, hatY + 16);
        ctx.lineTo(-24, hatY + 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Visor
        ctx.fillStyle = 'rgba(6, 182, 212, 0.4)'; // Cyan translucent glass
        ctx.beginPath();
        ctx.ellipse(8 * hDir, hatY + 22, 22, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4.5. Draw Protective Mask overlay if hasMask is active (Osimhen)
    if (p.hasMask) {
      ctx.save();
      ctx.scale(finalScale, finalScale);
      ctx.fillStyle = '#111111'; // black protective mask
      ctx.beginPath();
      
      // Horizontal strap across the eyes
      const visorDir = isP1 ? 1 : -1;
      ctx.fillRect(visorDir === 1 ? -12 : -32, -8, 44, 7);
      
      // Diagonal strap up towards ears
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#111111';
      ctx.beginPath();
      ctx.moveTo(28 * visorDir, -6);
      ctx.lineTo(-10 * visorDir, -20);
      ctx.stroke();
      
      // Face plates covering eye regions
      ctx.beginPath();
      ctx.ellipse(14 * visorDir, -4, 10, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5. Draw Animated Expressive Eyes
    ctx.save();
    ctx.scale(finalScale, finalScale);
    
    // P1 faces right, P2 faces left
    const eyeDir = isP1 ? 1 : -1;
    const eyeX = 14 * eyeDir;
    const eyeY = -4;

    this.blinkTimer = (this.blinkTimer + 1) % 180;
    const isBlinking = this.blinkTimer > 174;
    const isAirborne = Math.abs(p.vy) > 2;

    if (isBlinking) {
      // Closed blinking eyelid line
      ctx.strokeStyle = '#27272a';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(eyeX - 5, eyeY);
      ctx.lineTo(eyeX + 5, eyeY);
      ctx.stroke();
    } else if (isAirborne || p.isKicking) {
      // Aggressive angled focus lines
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(eyeX - 6 * eyeDir, eyeY - 3);
      ctx.lineTo(eyeX + 6 * eyeDir, eyeY + 1);
      ctx.stroke();
    } else {
      // Glossy cartoon eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(eyeX, eyeY, 8, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Big dark pupil looking slightly forward (towards the center)
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(eyeX + 2 * eyeDir, eyeY, 4.5, 0, Math.PI * 2);
      ctx.fill();

      // White reflective glow spot
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(eyeX + 3.5 * eyeDir, eyeY - 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Smiling / Gritty Mouth
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (p.isKicking) {
      // circular shouting mouth
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.arc(12 * eyeDir, 12, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (isAirborne) {
      // grit teeth line
      ctx.moveTo(8 * eyeDir, 12);
      ctx.lineTo(16 * eyeDir, 10);
      ctx.stroke();
    } else {
      // cute smile curve
      ctx.arc(10 * eyeDir, 10, 6, 0, Math.PI * 0.7);
      ctx.stroke();
    }
    ctx.restore();

    // 6. Draw Kicking Boot (Rotates when swinging)
    ctx.save();
    ctx.scale(finalScale, finalScale);
    
    // Sneaker Position below head, slightly forward
    const bootBaseX = 10 * p.dir;
    const bootBaseY = p.radius * 0.95;

    ctx.translate(bootBaseX, bootBaseY);
    
    // If kicking, rotate boot in type-specific arc with coloured glow
    if (p.isKicking) {
      // Aerial and lob kicks have more dramatic upward boot swings
      const swingMultiplier = p.kickType === 'aerial' ? 1.8 : p.kickType === 'high' ? 1.4 : 1.0;
      const swingAngle = -Math.PI / 4 * p.dir * (p.kickTimer / 12) * swingMultiplier;
      ctx.rotate(swingAngle);

      // Coloured boot glow signals which shot type is being executed
      if (!this.lowPerformanceMode) {
        if (p.kickType === 'aerial') {
          ctx.shadowColor = '#f59e0b'; // gold glow  = aerial volley
          ctx.shadowBlur  = 22;
        } else if (p.kickType === 'high') {
          ctx.shadowColor = '#06b6d4'; // cyan glow  = lob / chip
          ctx.shadowBlur  = 16;
        } else {
          ctx.shadowColor = '#3b82f6'; // blue glow  = ground drive
          ctx.shadowBlur  = 12;
        }
      }
    }

    // Draw styled sneakers
    const shoeGrad = ctx.createLinearGradient(-15, 0, 15, 0);
    let primaryBootColor = p.bootColor || '#ffffff';
    let soleColor = '#ffffff';
    let isCyber = p.equippedBoot === 'cyber';
    let isFire = p.equippedBoot === 'fire';
    let isLava = p.equippedBoot === 'lava';

    if (isCyber) {
      primaryBootColor = '#06b6d4'; // neon cyan
      soleColor = '#22d3ee';
    } else if (isFire) {
      primaryBootColor = '#ef4444'; // fiery red
      soleColor = '#f97316'; // orange sole
    } else if (isLava) {
      primaryBootColor = '#1c1917'; // dark stone
      soleColor = '#ea580c'; // flowing orange lava sole
    }

    shoeGrad.addColorStop(0, primaryBootColor);
    shoeGrad.addColorStop(1, shadeColor(primaryBootColor, -25));

    ctx.fillStyle = shoeGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glow effects for cosmetic boots
    if (!this.lowPerformanceMode && (isCyber || isFire || isLava)) {
      ctx.shadowBlur = 10;
      if (isCyber) ctx.shadowColor = '#06b6d4';
      if (isFire) ctx.shadowColor = '#f97316';
      if (isLava) ctx.shadowColor = '#ea580c';
    }

    // Sole grip on bottom
    ctx.fillStyle = soleColor;
    ctx.fillRect(-12, 6, 24, 2.5);
    ctx.shadowBlur = 0; // reset

    // Add custom boot patterns/stripes
    if (isCyber) {
      // Neon power lines on boot
      ctx.strokeStyle = '#a5f3fc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-8, -2);
      ctx.lineTo(8, -2);
      ctx.stroke();
    } else if (isFire) {
      // Small yellow fire flame accent
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(2, -6, 6, -3);
      ctx.quadraticCurveTo(0, 2, -4, -2);
      ctx.fill();
    } else if (isLava) {
      // Lava crack lines
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-4, -1);
      ctx.lineTo(2, 3);
      ctx.lineTo(10, -2);
      ctx.stroke();
    }

    // Dynamic dash winds trailing behind shoe
    if (p.dashActiveTimer > 0) {
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.4)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18 * p.dir, -2);
      ctx.lineTo(-32 * p.dir, -4);
      ctx.moveTo(-16 * p.dir, 3);
      ctx.lineTo(-28 * p.dir, 1);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore(); // central map translate restore
  }

  // Draw Soccer Ball / Energy Ball with particles
  drawBall(ctx, ball) {
    // 1. Emit Custom Trail Particles based on ball.trailType or ball.fireball
    const activeTrail = ball.trailType || (ball.fireball ? 'flame' : null);
    
    if (activeTrail && !this.lowPerformanceMode) {
      const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      // Only emit if moving, or emit fewer if slow
      const emitChance = speed > 2 ? 0.7 : 0.2;
      
      if (Math.random() < emitChance) {
        let pColor = '#ef4444';
        let pSize = 8 + Math.random() * 8;
        let decay = 0.04 + Math.random() * 0.04;
        let type = activeTrail; // 'flame', 'cyber', 'rainbow'
        
        if (type === 'cyber') {
          pColor = '#06b6d4';
          pSize = 6 + Math.random() * 6;
          decay = 0.05 + Math.random() * 0.03;
        } else if (type === 'rainbow') {
          const rainbowColors = ['#f87171', '#fb923c', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6'];
          pColor = rainbowColors[Math.floor(Math.random() * rainbowColors.length)];
          pSize = 5 + Math.random() * 6;
          decay = 0.03 + Math.random() * 0.03;
        }
        
        this.flameParticles.push({
          x: ball.x,
          y: ball.y,
          vx: -ball.vx * 0.15 + (Math.random() - 0.5) * 1.5,
          vy: -ball.vy * 0.15 + (Math.random() - 0.5) * 1.5,
          size: pSize,
          life: 1.0,
          decay: decay,
          color: pColor,
          type: type
        });
      }
    }

    // Update and draw flame/trail particles
    for (let i = this.flameParticles.length - 1; i >= 0; i--) {
      const f = this.flameParticles[i];
      f.x += f.vx;
      f.y += f.vy;
      f.life -= f.decay;

      if (f.life <= 0) {
        this.flameParticles.splice(i, 1);
      } else {
        ctx.save();
        const pType = f.type || 'flame';
        
        if (pType === 'flame') {
          const fireGrad = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.size);
          fireGrad.addColorStop(0, `rgba(239, 68, 68, ${f.life})`); // core red
          fireGrad.addColorStop(0.5, `rgba(249, 115, 22, ${f.life * 0.7})`); // orange
          fireGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = fireGrad;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (pType === 'cyber') {
          // Cyber trail is glowing neon cyan squares
          ctx.fillStyle = f.color || '#06b6d4';
          ctx.globalAlpha = f.life * 0.8;
          ctx.shadowColor = '#06b6d4';
          ctx.shadowBlur = 8;
          // Draw small square rotating
          ctx.translate(f.x, f.y);
          ctx.rotate(f.life * Math.PI);
          ctx.fillRect(-f.size / 2, -f.size / 2, f.size, f.size);
        } else if (pType === 'rainbow') {
          // Rainbow sparkles (sparkling stars)
          ctx.fillStyle = f.color;
          ctx.globalAlpha = f.life * 0.9;
          ctx.shadowColor = f.color;
          ctx.shadowBlur = 6;
          ctx.beginPath();
          // Draw a small 4-point star shape
          ctx.translate(f.x, f.y);
          for (let side = 0; side < 4; side++) {
            const rot = (Math.PI / 2) * side;
            ctx.rotate(rot);
            ctx.lineTo(0, -f.size);
            ctx.lineTo(f.size * 0.25, 0);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.save();
    ctx.translate(ball.x, ball.y);
    
    // Spin rotation
    ctx.rotate(Date.now() * 0.001 * ball.spin);

    // Glowing active Fireball styling
    if (ball.fireball) {
      ctx.strokeStyle = '#ef4444';
      if (!this.lowPerformanceMode) {
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 18;
      }
      ctx.lineWidth = 3.5;
    } else {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.8;
    }

    // Draw main spherical white leather panels
    const ballGrad = ctx.createRadialGradient(-ball.radius * 0.25, -ball.radius * 0.25, 2, 0, 0, ball.radius);
    ballGrad.addColorStop(0, ball.fireball ? '#fee2e2' : '#ffffff');
    ballGrad.addColorStop(1, ball.fireball ? '#ef4444' : '#94a3b8');

    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw black panels (Classic soccer mesh hexagons)
    ctx.fillStyle = ball.fireball ? 'rgba(7, 3, 3, 0.85)' : '#0f172a';
    
    ctx.beginPath();
    // Center hexagon
    const r = ball.radius * 0.35;
    for (let i = 0; i < 6; i++) {
      const ang = Math.PI/3 * i;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Pentagons lines radiating outward to boundary
    ctx.strokeStyle = ball.fireball ? '#ef4444' : '#475569';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const ang = Math.PI/3 * i;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      ctx.lineTo(Math.cos(ang) * ball.radius, Math.sin(ang) * ball.radius);
      ctx.stroke();
    }

    ctx.restore();
    ctx.shadowBlur = 0; // reset
  }

  // Trigger colorful confetti particles swaying from the roof
  triggerConfetti(width, height) {
    this.confettiParticles = [];
    const colors = ['#f87171', '#fb923c', '#fbbf24', '#34d399', '#60a5fa', '#c084fc', '#f472b6'];
    // Spawn 120 colorful confetti particles with random positions, speeds and sway
    for (let i = 0; i < 120; i++) {
      this.confettiParticles.push({
        x: Math.random() * width,
        y: -10 - Math.random() * 50,
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 5 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        swaySpeed: 0.05 + Math.random() * 0.05,
        swayWidth: 2 + Math.random() * 4,
        swayPhase: Math.random() * Math.PI * 2
      });
    }
  }

  // Emit glowing spark particles at the kick impact point
  triggerKickSparks(p) {
    const sparkColors = {
      'aerial': ['#f59e0b', '#fbbf24', '#fde68a', '#ffffff', '#f97316'],
      'high':   ['#06b6d4', '#22d3ee', '#a5f3fc', '#ffffff', '#0ea5e9'],
      'low':    ['#3b82f6', '#60a5fa', '#93c5fd', '#ffffff', '#38bdf8'],
    };
    const c = sparkColors[p.kickType] || ['#94a3b8', '#cbd5e1', '#ffffff'];
    const count = p.kickType === 'aerial' ? 22 : 14;

    const kickX = p.x + (p.dir * (p.radius + 15));
    const kickY = p.y + p.radius * 0.5;

    for (let i = 0; i < count; i++) {
      const sprayAngle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 5.5;
      this.kickSparks.push({
        x: kickX,
        y: kickY,
        vx: Math.cos(sprayAngle) * speed + p.dir * 1.5, // bias toward kick direction
        vy: Math.sin(sprayAngle) * speed - 2.5,          // bias upward
        color: c[Math.floor(Math.random() * c.length)],
        size: 2.5 + Math.random() * 3.5,
        life: 1.0,
        decay: 0.07 + Math.random() * 0.06,
      });
    }
  }

  // Update physics and render all active kick spark particles
  updateKickSparks(ctx, p1, p2) {
    // Trigger new sparks on the very first frames of a fresh kick
    if (p1.isKicking && p1.kickTimer >= 11) this.triggerKickSparks(p1);
    if (p2.isKicking && p2.kickTimer >= 11) this.triggerKickSparks(p2);

    for (let i = this.kickSparks.length - 1; i >= 0; i--) {
      const s = this.kickSparks[i];
      s.x  += s.vx;
      s.y  += s.vy;
      s.vy += 0.22; // gravity
      s.vx *= 0.97; // air drag
      s.life -= s.decay;

      if (s.life <= 0) {
        this.kickSparks.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = s.life * 0.95;
      ctx.fillStyle   = s.color;
      ctx.shadowColor = s.color;
      ctx.shadowBlur  = 8;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.shadowBlur  = 0;
    ctx.globalAlpha = 1.0;
  }

  // Animate and draw active confetti pieces
  drawConfetti(ctx, height) {
    for (let i = this.confettiParticles.length - 1; i >= 0; i--) {
      const p = this.confettiParticles[i];
      p.swayPhase += p.swaySpeed;
      p.x += p.vx + Math.sin(p.swayPhase) * p.swayWidth * 0.15;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;

      // Clean up particles when they hit the pitch floor or bottom
      if (p.y > height) {
        this.confettiParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      // Draw rectangular paper snippet
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }
}
