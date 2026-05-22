/**
 * 2D Kafa Topu (Head Ball) - Core Physics Engine
 * Expert Full-Stack Developer Edition
 * 
 * Provides:
 * - 2D Gravity, elastic bounciness (coefficient of restitution), and grass friction.
 * - Player-to-ball circle-to-circle elastic collision resolution.
 * - Left/Right goal crossbar line-segment and circular tip collision.
 * - Keyboard input mappings (WASD/Arrow keys), jump impulse, and dash speed vector bursts.
 * - Power-up item triggers, collection detection, and game state side-effects.
 */

export class PhysicsEngine {
  constructor() {
    // Arena Dimensions
    this.width = 1000;
    this.height = 480;
    
    // Physical Constants
    this.gravity = 0.5;
    this.frictionX = 0.98; // ground rolling friction
    this.airResistance = 0.995;
    
    // Bounds definitions
    this.floorY = 420; // Grass line where players stand and ball bounces
    this.ceilingY = 20;
    
    // Goalpost Geometry
    this.goalHeight = 180;
    this.goalY = this.floorY - this.goalHeight; // 240
    this.goalWidth = 85;
    
    // Power-up Types
    this.powerupTypes = ['freeze', 'fireball', 'giant_goal', 'small_goal', 'giant_player', 'speed_boost'];
  }

  // Set default physical state for players and the ball
  initEntities(p1, p2, ball) {
    // Player 1 (Left Side)
    p1.radius = 36;
    p1.x = 200;
    p1.y = this.floorY - p1.radius;
    p1.vx = 0;
    p1.vy = 0;
    p1.isGrounded = true;
    p1.dir = 1; // 1 = facing right
    p1.isKicking = false;
    p1.kickTimer = 0;
    p1.dashCooldown = 0;
    p1.dashActiveTimer = 0;
    p1.scale = 1.0;
    p1.effect = null;
    p1.effectTimer = 0;
    p1.celebrationType = null;
    p1.celebrationFrame = 0;
    p1.kickType = null; // 'low' | 'high' | 'aerial'

    // Player 2 (Right Side)
    p2.radius = 36;
    p2.x = 800;
    p2.y = this.floorY - p2.radius;
    p2.vx = 0;
    p2.vy = 0;
    p2.isGrounded = true;
    p2.dir = -1; // -1 = facing left
    p2.isKicking = false;
    p2.kickTimer = 0;
    p2.dashCooldown = 0;
    p2.dashActiveTimer = 0;
    p2.scale = 1.0;
    p2.effect = null;
    p2.effectTimer = 0;
    p2.celebrationType = null;
    p2.celebrationFrame = 0;
    p2.kickType = null; // 'low' | 'high' | 'aerial'

    // Ball
    ball.x = 500;
    ball.y = 120;
    ball.vx = 0;
    ball.vy = 0;
    ball.radius = 16;
    ball.spin = 0;
    ball.fireball = false; // special effect flag
  }

  // Handle movements, jumps, dashes and kicks from keystrokes
  handlePlayerInput(p, keys, isP1, binds) {
    // If frozen, player cannot move
    if (p.effect === 'freeze') {
      p.vx = 0;
      return;
    }

    // Determine custom stats multiplier (Speed, Jump, Shot Power)
    const speedMult = p.statsMultiplier?.speed || 1.0;
    const jumpMult = p.statsMultiplier?.jump || 1.0;

    // Base speed and jump values
    const baseMoveSpeed = 4.2 * speedMult * (p.effect === 'speed_boost' ? 1.4 : 1.0);
    const jumpImpulse = -11.0 * jumpMult;

    // Resolve binds or default fallback
    const actualBinds = binds || (isP1 ? {
      left: 'a',
      right: 'd',
      jump: 'w',
      dash: 'Shift',
      kick: 'f'
    } : {
      left: 'ArrowLeft',
      right: 'ArrowRight',
      jump: 'ArrowUp',
      dash: 'Enter',
      kick: 'p'
    });

    const checkKey = (keyName) => {
      if (!keyName) return false;
      if (keys[keyName]) return true;
      // Match letter keys case-insensitively
      if (keyName.length === 1) {
        if (keys[keyName.toLowerCase()] || keys[keyName.toUpperCase()]) return true;
      }
      // Space key fallbacks for Player 1 kick
      if (isP1 && keyName === 'f' && keys[' ']) return true;
      // Num 0 key fallback for Player 2 kick
      if (!isP1 && keyName === 'p' && keys['0']) return true;
      return false;
    };

    // 1. Horizontal movement
    let moveDir = 0;
    if (checkKey(actualBinds.left)) moveDir -= 1;
    if (checkKey(actualBinds.right)) moveDir += 1;

    p.vx = moveDir * baseMoveSpeed;
    if (moveDir !== 0) {
      p.dir = moveDir; // turn head
    }

    // 2. Jump
    if (checkKey(actualBinds.jump) && p.isGrounded) {
      p.vy = jumpImpulse;
      p.isGrounded = false;
    }

    // 3. Dash Trigger
    if (checkKey(actualBinds.dash) && p.dashCooldown <= 0 && moveDir !== 0) {
      p.dashActiveTimer = 8; // active dash force lasts for 8 frames
      p.dashCooldown = 150;  // 2.5 seconds cooldown at 60Hz
      p.vx = moveDir * baseMoveSpeed * 2.8;
    }

    // 4. Kick Trigger
    if (checkKey(actualBinds.kick) && !p.isKicking) {
      p.isKicking = true;
      p.kickTimer = 12; // kick swing lasts for 12 frames

      // Determine shot type based on player's air/ground state and held keys:
      //  aerial → player is already in the air   (volley / bicycle-kick style)
      //  high   → player on ground + holding jump (lob / chip over goalkeeper)
      //  low    → default ground drive            (fast, flat bullet shot)
      if (!p.isGrounded) {
        p.kickType = 'aerial';
      } else if (checkKey(actualBinds.jump)) {
        p.kickType = 'high';
      } else {
        p.kickType = 'low';
      }
    }
  }

  // Central Physics Loop: Updates positions, boundaries, collisions
  update(p1, p2, ball, powerups, onGoalScored, onSoundEvent) {
    // ----------------- A. COOLDOWNS & POWER-UP EFFECT TIMERS -----------------
    [p1, p2].forEach(p => {
      if (p.dashCooldown > 0) p.dashCooldown--;
      if (p.dashActiveTimer > 0) {
        p.dashActiveTimer--;
        p.vx *= 1.4; // sustain dash velocity
      }
      if (p.isKicking) {
        p.kickTimer--;
        if (p.kickTimer <= 0) p.isKicking = false;
      }
      
      // Update power-up active effect duration
      if (p.effect) {
        p.effectTimer--;
        if (p.effectTimer <= 0) {
          p.effect = null;
          p.scale = 1.0;
          p.radius = 36; // restore standard size
        }
      }
    });

    // ----------------- B. MOVE PLAYERS & RESOLVE ARENA COLLISION -----------------
    [p1, p2].forEach((p, idx) => {
      // Apply gravity to player
      p.vy += this.gravity;
      
      // Integrate equations of motion
      p.x += p.vx;
      p.y += p.vy;

      // Floor boundary check
      const currentRadius = 36 * p.scale;
      p.radius = currentRadius;
      
      if (p.y + p.radius >= this.floorY) {
        p.y = this.floorY - p.radius;
        p.vy = 0;
        p.isGrounded = true;
      }

      // Horizontal boundaries (left wall / right wall / goal bounds)
      // Players cannot go behind their respective goals
      const leftWallLimit = idx === 0 ? 10 : this.goalWidth + p.radius;
      const rightWallLimit = idx === 0 ? this.width - this.goalWidth - p.radius : this.width - 10;

      if (p.x < leftWallLimit) {
        p.x = leftWallLimit;
        p.vx = 0;
      }
      if (p.x > rightWallLimit) {
        p.x = rightWallLimit;
        p.vx = 0;
      }
    });

    // Prevent players from clipping through each other (basic elastic pushback)
    const distPlayers = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const combinedRadii = p1.radius + p2.radius;
    if (distPlayers < combinedRadii) {
      const overlap = combinedRadii - distPlayers;
      const pushX = ((p2.x - p1.x) / distPlayers) * overlap * 0.5;
      const pushY = ((p2.y - p1.y) / distPlayers) * overlap * 0.5;
      
      p1.x -= pushX;
      p1.y -= pushY;
      p2.x += pushX;
      p2.y += pushY;
      
      // Swap portion of momentum
      const tempVx = p1.vx;
      p1.vx = p2.vx * 0.5;
      p2.vx = tempVx * 0.5;
    }

    // ----------------- C. UPDATE BALL PHYSICS -----------------
    ball.vy += this.gravity;
    ball.vx *= this.airResistance;
    ball.vy *= this.airResistance;

    // Apply spin effects
    ball.vx += ball.spin * 0.15;
    ball.spin *= 0.96; // spin decay

    ball.x += ball.vx;
    ball.y += ball.vy;

    // 1. Goalpost Collisions (Real physical crossbars)
    // Left Goalpost (top bar segment from x=0 to x=90 at y=240)
    // Right Goalpost (top bar segment from x=910 to x=1000 at y=240)
    
    // Crossbar bounce coefficients
    const crossbarY = this.goalY;
    const isP1BigGoal = p2.effect === 'giant_goal';
    const isP1SmallGoal = p2.effect === 'small_goal';
    const isP2BigGoal = p1.effect === 'giant_goal';
    const isP2SmallGoal = p1.effect === 'small_goal';

    // Set goal heights based on super powers
    const leftGoalH = this.goalHeight * (isP1BigGoal ? 1.35 : (isP1SmallGoal ? 0.65 : 1.0));
    const rightGoalH = this.goalHeight * (isP2BigGoal ? 1.35 : (isP2SmallGoal ? 0.65 : 1.0));
    const leftGoalY = this.floorY - leftGoalH;
    const rightGoalY = this.floorY - rightGoalH;

    // Left Goalpost Top Bar Segment (Horizontal segment)
    if (ball.x <= this.goalWidth + ball.radius && Math.abs(ball.y - leftGoalY) < ball.radius) {
      if (ball.vy > 0 && ball.y < leftGoalY) { // hit top of crossbar
        ball.y = leftGoalY - ball.radius;
        ball.vy = -ball.vy * 0.7; // bounce
        onSoundEvent('post');
      } else if (ball.vy < 0 && ball.y > leftGoalY) { // hit bottom of crossbar
        ball.y = leftGoalY + ball.radius;
        ball.vy = -ball.vy * 0.7;
        onSoundEvent('post');
      }
    }
    
    // Left Goalpost Tip circular collision (tip at x = 85, y = leftGoalY)
    const tipLeftX = this.goalWidth;
    const distTipLeft = Math.hypot(ball.x - tipLeftX, ball.y - leftGoalY);
    if (distTipLeft < ball.radius + 4) {
      const normalX = (ball.x - tipLeftX) / distTipLeft;
      const normalY = (ball.y - leftGoalY) / distTipLeft;
      // push ball away from tip
      ball.x = tipLeftX + normalX * (ball.radius + 4);
      const dot = ball.vx * normalX + ball.vy * normalY;
      ball.vx = (ball.vx - 2 * dot * normalX) * 0.8;
      ball.vy = (ball.vy - 2 * dot * normalY) * 0.8;
      ball.spin = -ball.vx * 0.2;
      onSoundEvent('post');
    }

    // Right Goalpost Top Bar Segment (Horizontal segment)
    if (ball.x >= this.width - this.goalWidth - ball.radius && Math.abs(ball.y - rightGoalY) < ball.radius) {
      if (ball.vy > 0 && ball.y < rightGoalY) {
        ball.y = rightGoalY - ball.radius;
        ball.vy = -ball.vy * 0.7;
        onSoundEvent('post');
      } else if (ball.vy < 0 && ball.y > rightGoalY) {
        ball.y = rightGoalY + ball.radius;
        ball.vy = -ball.vy * 0.7;
        onSoundEvent('post');
      }
    }
    
    // Right Goalpost Tip circular collision (tip at x = 915, y = rightGoalY)
    const tipRightX = this.width - this.goalWidth;
    const distTipRight = Math.hypot(ball.x - tipRightX, ball.y - rightGoalY);
    if (distTipRight < ball.radius + 4) {
      const normalX = (ball.x - tipRightX) / distTipRight;
      const normalY = (ball.y - rightGoalY) / distTipRight;
      // push ball away
      ball.x = tipRightX + normalX * (ball.radius + 4);
      const dot = ball.vx * normalX + ball.vy * normalY;
      ball.vx = (ball.vx - 2 * dot * normalX) * 0.8;
      ball.vy = (ball.vy - 2 * dot * normalY) * 0.8;
      ball.spin = -ball.vx * 0.2;
      onSoundEvent('post');
    }

    // 2. Main Wall & Floor Boundaries
    // Floor Bounce
    if (ball.y + ball.radius >= this.floorY) {
      ball.y = this.floorY - ball.radius;
      ball.vy = -ball.vy * 0.62; // vertical dampening
      ball.vx *= this.frictionX; // rolling friction
      ball.spin *= 0.85; // spin dampening on grass
      if (Math.abs(ball.vy) > 1.5) onSoundEvent('kick', 0.2); // soft drop sound
    }

    // Ceiling Bounce
    if (ball.y - ball.radius <= this.ceilingY) {
      ball.y = this.ceilingY + ball.radius;
      ball.vy = -ball.vy * 0.7;
    }

    // Left/Right Walls Bounce (above goal height only)
    if (ball.y < leftGoalY) {
      if (ball.x - ball.radius <= 0) {
        ball.x = ball.radius;
        ball.vx = -ball.vx * 0.75;
        ball.spin = -ball.vy * 0.3; // bounce causes spin
        onSoundEvent('kick', 0.3);
      }
    }
    if (ball.y < rightGoalY) {
      if (ball.x + ball.radius >= this.width) {
        ball.x = this.width - ball.radius;
        ball.vx = -ball.vx * 0.75;
        ball.spin = ball.vy * 0.3;
        onSoundEvent('kick', 0.3);
      }
    }

    // ----------------- D. PLAYER VS BALL COLLISIONS -----------------
    [p1, p2].forEach((p, idx) => {
      // 1. Header Collision (Circle-to-Circle)
      const dist = Math.hypot(ball.x - p.x, ball.y - p.y);
      const minDistance = p.radius + ball.radius;

      if (dist < minDistance) {
        // Resolve overlap
        const overlap = minDistance - dist;
        const normalX = (ball.x - p.x) / dist;
        const normalY = (ball.y - p.y) / dist;

        ball.x += normalX * overlap;
        
        // Compute relative velocity along normal
        const relVx = ball.vx - p.vx;
        const relVy = ball.vy - p.vy;
        const speedAlongNormal = relVx * normalX + relVy * normalY;

        // Bounce only if moving towards each other
        if (speedAlongNormal < 0) {
          const bounceFactor = ball.fireball ? 1.2 : 0.85;
          const impulseStrength = -speedAlongNormal * bounceFactor;
          
          ball.vx += normalX * impulseStrength + p.vx * 0.8;
          ball.vy += normalY * impulseStrength + p.vy * 0.8;
          
          // Impart rotational friction as ball spin
          ball.spin = (ball.vx - p.vx) * 0.15;
          ball.trailType = p.equippedTrail || null;
          onSoundEvent('kick', 0.5);
        }
      }

      // 2. Kicking Collision (Swing)
      if (p.isKicking) {
        // Find if ball is in front and within kicking range
        // GS/P1 faces right (dir=1), FB/P2 faces left (dir=-1)
        const kickReachX = p.x + (p.dir * (p.radius + 15));
        const kickReachY = p.y + p.radius * 0.5;

        // Dist between foot tip and ball
        const distFoot = Math.hypot(ball.x - kickReachX, ball.y - kickReachY);
        const kickReach = p.radius + 28;

        if (distFoot < kickReach) {
          const shotMult = p.statsMultiplier?.shot || 1.0;
          const kickStrength = 13.0 * shotMult * (p.effect === 'speed_boost' ? 1.2 : 1.0);

          // ── Dynamic shot angle & power based on kick type ──────────────────
          const kickType = p.kickType || 'low';
          let angle, finalStrength;

          if (kickType === 'aerial') {
            // HAVA VOLESİ: 35° upward arc, powerful finish
            // Angle is toward opponent's goal with notable loft
            angle = p.dir === 1
              ? -Math.PI * 35 / 180             // 35° upward (P1 faces right)
              : -(Math.PI - Math.PI * 35 / 180); // mirror for P2 (faces left)
            finalStrength = kickStrength * 1.2;  // aerial shots carry extra power
          } else if (kickType === 'high') {
            // LOB ŞUT: steep 58° upward trajectory — arcs over the goalkeeper
            angle = p.dir === 1
              ? -Math.PI * 58 / 180
              : -(Math.PI - Math.PI * 58 / 180);
            finalStrength = kickStrength * 0.95;
          } else {
            // YER ŞUT: very flat ~12° ground drive, maximum horizontal speed
            angle = p.dir === 1
              ? -Math.PI / 15                    // ~12° upward (P1)
              : -(Math.PI - Math.PI / 15);        // mirror (P2)
            // Completely flat if the ball is rolling at foot level
            if (ball.y > p.y + 10) angle = p.dir === 1 ? 0 : Math.PI;
            finalStrength = kickStrength * 1.18; // ground drives are fastest
          }
          // ────────────────────────────────────────────────────────────────────

          ball.vx = Math.cos(angle) * finalStrength;
          ball.vy = Math.sin(angle) * finalStrength * 0.85;

          // Fireball activation logic
          if (p.effect === 'fireball') {
            ball.fireball = true;
            ball.vx *= 1.35; // extreme speed fireball push!
            ball.vy *= 1.2;
          }

          ball.spin = p.dir * (kickType === 'aerial' ? 6.0 : 4.0); // aerials spin more
          ball.trailType = p.equippedTrail || null;
          p.isKicking = false; // complete kick on contact
          p.kickType  = null;  // reset shot-type flag
          onSoundEvent('kick', 1.0);
        }
      }
    });

    // ----------------- E. SCORING TRIGGERS -----------------
    // Left Goal Zone (Scored by P2)
    if (ball.x + ball.radius < this.goalWidth && ball.y > leftGoalY) {
      onGoalScored(2); // Player 2 scores
    }
    // Right Goal Zone (Scored by P1)
    if (ball.x - ball.radius > this.width - this.goalWidth && ball.y > rightGoalY) {
      onGoalScored(1); // Player 1 scores
    }

    // ----------------- F. POWERUP COLLISION & COLLECTION -----------------
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      
      // Hitting with ball or players triggers pickup
      const distBall = Math.hypot(ball.x - pu.x, ball.y - pu.y);
      const distP1 = Math.hypot(p1.x - pu.x, p1.y - pu.y);
      const distP2 = Math.hypot(p2.x - pu.x, p2.y - pu.y);

      let collectedBy = null;
      if (distBall < ball.radius + pu.radius) {
        // Touched by ball, belongs to whoever kicked last (or random/closest player)
        collectedBy = (ball.vx > 0) ? p1 : p2;
      } else if (distP1 < p1.radius + pu.radius) {
        collectedBy = p1;
      } else if (distP2 < p2.radius + pu.radius) {
        collectedBy = p2;
      }

      if (collectedBy) {
        this.applyPowerupEffect(pu.type, collectedBy, p1, p2, ball);
        powerups.splice(i, 1);
        onSoundEvent('powerup');
      }
    }
  }

  // Generate a random powerup item floating from ceiling
  spawnPowerup(powerups) {
    if (powerups.length >= 2) return; // limit to 2 items simultaneously
    
    const randomType = this.powerupTypes[Math.floor(Math.random() * this.powerupTypes.length)];
    const newPu = {
      x: 150 + Math.random() * 700,
      y: 80 + Math.random() * 120,
      radius: 18,
      type: randomType,
      pulse: 0
    };
    powerups.push(newPu);
  }

  // Apply visual and physics overrides on superpower collection
  applyPowerupEffect(type, collector, p1, p2, ball) {
    const target = (collector === p1) ? p2 : p1; // most powerups curse the opponent
    const self = collector;

    console.log(`⚡ Power-up activated: ${type} collected by ${self === p1 ? 'P1' : 'P2'}`);

    if (type === 'freeze') {
      target.effect = 'freeze';
      target.effectTimer = 240; // 4 seconds at 60Hz
      target.vx = 0;
    } 
    else if (type === 'fireball') {
      self.effect = 'fireball';
      self.effectTimer = 300; // 5 seconds fireball shooter
    } 
    else if (type === 'giant_goal') {
      // Makes opponent's goal giant
      self.effect = 'giant_goal';
      self.effectTimer = 360; // 6 seconds giant goal
    } 
    else if (type === 'small_goal') {
      // Makes collector's goal small
      self.effect = 'small_goal';
      self.effectTimer = 360;
    } 
    else if (type === 'giant_player') {
      self.effect = 'giant_player';
      self.effectTimer = 300;
      self.scale = 1.6;
      self.radius = 36 * 1.6;
    } 
    else if (type === 'speed_boost') {
      self.effect = 'speed_boost';
      self.effectTimer = 300;
    }
  }
}
