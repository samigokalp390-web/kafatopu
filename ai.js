/**
 * 2D Kafa Topu (Head Ball) - Smart Bot AI Decision Engine
 * Expert Full-Stack Developer Edition
 * 
 * Provides:
 * - Sluggish, reaction-delayed Easy AI.
 * - Defensive-clearing Normal AI.
 * - Legend AI featuring real-time projectile intercept calculation, anti-lob goalie retreat, and combo dashes.
 */

export class BotAI {
  constructor() {
    this.reactionFrameCount = 0;
    this.decisions = {
      ArrowLeft: false,
      ArrowRight: false,
      ArrowUp: false,
      p: false, // Kick key
      Enter: false // Dash key
    };
    
    this.targetX = 800; // default positioning
    this.jumpCooldown = 0;
    this.dashCooldown = 0;
  }

  // Reset decision state
  clearDecisions() {
    this.decisions.ArrowLeft = false;
    this.decisions.ArrowRight = false;
    this.decisions.ArrowUp = false;
    this.decisions.p = false;
    this.decisions.Enter = false;
  }

  // Central decision loop invoked at 60Hz
  decideInputs(bot, player, ball, difficulty) {
    this.clearDecisions();

    // Freeze safety: frozen bots don't think
    if (bot.effect === 'freeze') {
      return this.decisions;
    }

    if (this.jumpCooldown > 0) this.jumpCooldown--;
    if (this.dashCooldown > 0) this.dashCooldown--;

    this.reactionFrameCount++;

    // ----------------- DIFFICULTY 1: EASY -----------------
    if (difficulty === 'easy') {
      // Sluggish reaction: update target x position every 16 frames (approx 250ms delay)
      if (this.reactionFrameCount % 16 === 0) {
        if (ball.x > 450) {
          // Track ball directly
          this.targetX = ball.x + (Math.random() - 0.5) * 50;
        } else {
          // Walk back to mid-right side
          this.targetX = 750;
        }
      }

      this.executeMove(bot, this.targetX);

      // Random kick when ball is close
      const distToBall = Math.hypot(ball.x - bot.x, ball.y - bot.y);
      if (distToBall < bot.radius + ball.radius + 35 && ball.x < bot.x) {
        if (Math.random() < 0.25) this.decisions.p = true; // kick
      }
    }

    // ----------------- DIFFICULTY 2: NORMAL -----------------
    else if (difficulty === 'normal') {
      // Moderate reaction: update target every 6 frames
      if (this.reactionFrameCount % 6 === 0) {
        if (ball.x > 350) {
          // Intercept ball, but slightly defensively
          this.targetX = ball.x + (ball.vx * 3) - 20;
        } else {
          // Goalie standby position
          this.targetX = 820; 
        }
      }

      this.executeMove(bot, this.targetX);

      // Active kick when ball is within reach
      const distToBall = Math.hypot(ball.x - bot.x, ball.y - bot.y);
      if (distToBall < bot.radius + ball.radius + 38 && ball.x < bot.x + 10) {
        this.decisions.p = true;
      }

      // Simple jump to clear high ball
      if (ball.x > bot.x - 120 && ball.x < bot.x + 30 && ball.y < bot.y - 10 && ball.y > bot.y - 120 && this.jumpCooldown <= 0) {
        if (Math.random() < 0.4 && bot.isGrounded) {
          this.decisions.ArrowUp = true;
          this.jumpCooldown = 45; // limit jumps
        }
      }
    }

    // ----------------- DIFFICULTY 3: LEGEND (EFSANE) -----------------
    else {
      // Computes every frame (0ms lag)
      
      // A. Predict Ball Trajectory landing location (quadratic equation solver)
      let predictedX = ball.x;
      let predictedY = ball.y;
      let tempVx = ball.vx;
      let tempVy = ball.vy;

      // Simulate physics forward in time to estimate where the ball will fall to head/kick heights
      for (let t = 0; t < 30; t++) {
        tempVy += 0.5; // gravity
        tempVx *= 0.995; // drag
        predictedX += tempVx;
        predictedY += tempVy;

        // Wall boundary wraps
        if (predictedX - ball.radius < 0) {
          predictedX = ball.radius;
          tempVx = -tempVx * 0.75;
        }
        if (predictedX + ball.radius > 1000) {
          predictedX = 1000 - ball.radius;
          tempVx = -tempVx * 0.75;
        }

        // Intercept spot at header/ground height
        if (predictedY >= bot.y - 40) {
          break;
        }
      }

      // B. Retreat protocol if opponent is doing a high lob shot behind bot
      const isBallGettingBehind = ball.x > bot.x && ball.vx > 0;
      const isGoalEndangered = ball.x > 750 && ball.y < bot.y - 50;

      if (isBallGettingBehind || isGoalEndangered) {
        // High alert: Backpedal to goal immediately to clear it!
        this.targetX = 890; // stand directly in front of right goal
      } else {
        // Standard offense/defense tracking position
        this.targetX = predictedX - 10; // align slightly behind ball center to push it forward
      }

      // Keep bot from walking inside the net bounds (limit x < 915)
      this.targetX = Math.min(910, Math.max(300, this.targetX));

      this.executeMove(bot, this.targetX);

      // C. Smart Dash trigger if ball is fast and far, but interceptable
      if (Math.abs(this.targetX - bot.x) > 180 && ball.x > 400 && this.dashCooldown <= 0) {
        this.decisions.Enter = true; // Trigger Dash
        this.dashCooldown = 180;
      }

      // D. Frame-perfect kicking swing
      const distToBall = Math.hypot(ball.x - bot.x, ball.y - bot.y);
      const isBallInFront = ball.x < bot.x + 15;
      
      if (distToBall < bot.radius + ball.radius + 36 && isBallInFront) {
        this.decisions.p = true; // Kick!
      }

      // E. Trajectory intercepting Jumps (Headers)
      // If ball will pass overhead, jump to block it!
      const isBallIncoming = ball.vx > 0 || (ball.vx === 0 && ball.x > bot.x - 150);
      const verticalIntercept = ball.y < bot.y && ball.y > bot.y - 150;
      const horizontalIntercept = ball.x > bot.x - 90 && ball.x < bot.x + 20;

      if (isBallIncoming && verticalIntercept && horizontalIntercept && bot.isGrounded && this.jumpCooldown <= 0) {
        this.decisions.ArrowUp = true;
        this.jumpCooldown = 35; // optimal jumping
      }
    }

    return this.decisions;
  }

  // Set keyboard directions based on target x coordinate vs bot current coordinate
  executeMove(bot, targetX) {
    const margin = 8; // dead zone to prevent vibrating jitter
    if (bot.x < targetX - margin) {
      this.decisions.ArrowRight = true;
    } else if (bot.x > targetX + margin) {
      this.decisions.ArrowLeft = true;
    }
  }
}
