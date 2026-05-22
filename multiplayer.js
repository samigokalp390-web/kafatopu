/**
 * 2D Kafa Topu (Head Ball) - low-latency Multiplayer Coordinator
 * Expert Full-Stack Developer Edition
 * 
 * Manages:
 * - Matchmaking queue entry and room generation.
 * - Dynamic P1 (Host) vs P2 (Client) role assignment.
 * - 60Hz authoritative state sync from Host to Client.
 * - Low-latency input/control capture sync from Client to Host.
 * - Smooth Entity Interpolation (Lerp) to neutralize latency jitter.
 * - Graceful forfeit on opponent disconnection.
 */

export class MultiplayerManager {
  constructor(appContext) {
    this.app = appContext;
    this.socket = null;
    
    this.roomId = null;
    this.isHost = false; // Player 1 is Host, Player 2 is Client
    this.active = false;
    
    // Remote state cache for client interpolation
    this.targetState = null;
    this.lerpFactor = 0.32; // speed of smoothing (0.1 to 0.4)
  }

  // Connect socket and bind listeners
  connect(onMatchFound, onOpponentLeft, onLeaderboardReceived, onCustomRoomCreated, onCustomRoomError) {
    // Connect to server (automatically matches document host)
    this.socket = io({ autoConnect: true });

    // A. Matchmaking Lobbies
    this.socket.on('match_found', (data) => {
      this.roomId = data.roomId;
      this.isHost = (this.socket.id === data.p1.socketId);
      this.active = true;
      console.log(`🎮 Match Found! Room: ${this.roomId} | Role: ${this.isHost ? 'HOST (P1)' : 'CLIENT (P2)'}`);
      onMatchFound(data);
    });

    // B. State Synchronization channels
    // Received on Client side from Host
    this.socket.on('sync_client_state', (stateData) => {
      if (!this.isHost) {
        this.targetState = stateData;
      }
    });

    // Received on Host side from Client inputs
    this.socket.on('sync_host_input', (inputData) => {
      if (this.isHost && this.app.gameActive) {
        // Sync Player 2's movement keys and position directly to Host's physical loop
        this.app.p2Keys = inputData.keys;
        if (inputData.pos) {
          // Soft-correct position of Client to prevent de-sync drift
          this.app.p2.x = inputData.pos.x;
          this.app.p2.y = inputData.pos.y;
        }
        if (inputData.kick) {
          this.app.p2.isKicking = true;
          this.app.p2.kickTimer = 12;
        }
        if (inputData.equippedHat !== undefined) this.app.p2.equippedHat = inputData.equippedHat;
        if (inputData.equippedBoot !== undefined) this.app.p2.equippedBoot = inputData.equippedBoot;
        if (inputData.equippedTrail !== undefined) this.app.p2.equippedTrail = inputData.equippedTrail;
        if (inputData.chatMessage !== undefined) this.app.p2.chatMessage = inputData.chatMessage;
      }
    });

    // C. Special Broadcasts (Goals, Whistle sounds)
    this.socket.on('game_event_broadcast', (data) => {
      // Clients sync event sound triggers
      if (!this.isHost) {
        if (data.eventType === 'goal') {
          this.app.triggerGoalVisual(data.details.scorer);
        } else if (data.eventType === 'sound') {
          this.app.sounds.playWhistle(data.details.type);
        }
      }
    });

    // D. Opponent Forfeited
    this.socket.on('opponent_disconnected', (reason) => {
      this.active = false;
      onOpponentLeft(reason);
    });

    // E. Leaderboard data
    this.socket.on('leaderboard_data', (list) => {
      onLeaderboardReceived(list);
    });

    // F. Custom Friend Rooms
    this.socket.on('custom_room_created', (data) => {
      if (onCustomRoomCreated) onCustomRoomCreated(data);
    });

    this.socket.on('custom_room_error', (data) => {
      if (onCustomRoomError) onCustomRoomError(data);
    });

    // G. Stadium Lobby / In-game Chat relay
    this.socket.on('receive_lobby_chat', (data) => {
      const nameColor = data.senderName === this.app.progression.profile.name ? "text-cyan-400" : "text-emerald-400";
      this.app.appendStadiumChatMessage(data.senderName, data.message, nameColor);
    });
  }

  // Enter matchmaker queue
  joinQueue(playerName, team, stats, playerKey, cosmetics) {
    if (!this.socket) return;
    this.socket.emit('join_lobby', {
      name: playerName,
      team: team,
      stats: stats,
      playerKey: playerKey,
      cosmetics: cosmetics
    });
  }

  // Cancel matchmaking queue
  leaveQueue() {
    if (!this.socket) return;
    this.socket.emit('leave_lobby');
    this.active = false;
    this.roomId = null;
  }

  // Create Custom Friend Room
  createCustomRoom(playerName, team, stats, playerKey, cosmetics) {
    if (!this.socket) return;
    this.socket.emit('create_custom_room', {
      name: playerName,
      team: team,
      stats: stats,
      playerKey: playerKey,
      cosmetics: cosmetics
    });
  }

  // Join Custom Friend Room
  joinCustomRoom(code, playerName, team, stats, playerKey, cosmetics) {
    if (!this.socket) return;
    this.socket.emit('join_custom_room', {
      code: code,
      playerData: {
        name: playerName,
        team: team,
        stats: stats,
        playerKey: playerKey,
        cosmetics: cosmetics
      }
    });
  }

  // Leave Custom Friend Room (Cancel hosting)
  leaveCustomRoom(code) {
    if (!this.socket) return;
    this.socket.emit('leave_custom_room', { code: code });
    this.active = false;
    this.roomId = null;
  }

  // [HOST ONLY] Send full physical state coordinates to Client
  broadcastHostState(p1, p2, ball, powerups, timer, score1, score2) {
    if (!this.socket || !this.roomId || !this.isHost) return;

    this.socket.emit('sync_host_state', {
      roomId: this.roomId,
      timer: timer,
      score1: score1,
      score2: score2,
      p1: {
        x: p1.x,
        y: p1.y,
        vx: p1.vx,
        vy: p1.vy,
        dir: p1.dir,
        isKicking: p1.isKicking,
        kickTimer: p1.kickTimer,
        dashCooldown: p1.dashCooldown,
        dashActiveTimer: p1.dashActiveTimer,
        scale: p1.scale,
        effect: p1.effect,
        effectTimer: p1.effectTimer,
        equippedHat: p1.equippedHat,
        equippedBoot: p1.equippedBoot,
        equippedTrail: p1.equippedTrail,
        chatMessage: p1.chatMessage
      },
      p2: {
        x: p2.x,
        y: p2.y,
        vx: p2.vx,
        vy: p2.vy,
        dir: p2.dir,
        isKicking: p2.isKicking,
        kickTimer: p2.kickTimer,
        dashCooldown: p2.dashCooldown,
        dashActiveTimer: p2.dashActiveTimer,
        scale: p2.scale,
        effect: p2.effect,
        effectTimer: p2.effectTimer,
        equippedHat: p2.equippedHat,
        equippedBoot: p2.equippedBoot,
        equippedTrail: p2.equippedTrail,
        chatMessage: p2.chatMessage
      },
      ball: {
        x: ball.x,
        y: ball.y,
        vx: ball.vx,
        vy: ball.vy,
        spin: ball.spin,
        fireball: ball.fireball,
        trailType: ball.trailType
      },
      powerups: powerups.map(pu => ({
        x: pu.x,
        y: pu.y,
        type: pu.type,
        radius: pu.radius
      }))
    });
  }

  // [CLIENT ONLY] Send current active keys to Host to simulate
  sendClientInput(keys, p2, didKick) {
    if (!this.socket || !this.roomId || this.isHost) return;

    this.socket.emit('sync_client_input', {
      roomId: this.roomId,
      keys: keys,
      pos: { x: p2.x, y: p2.y }, // soft correction coordinates
      kick: didKick,
      equippedHat: p2.equippedHat,
      equippedBoot: p2.equippedBoot,
      equippedTrail: p2.equippedTrail,
      chatMessage: p2.chatMessage
    });
  }

  // Broadcast an authoritative game trigger event (e.g. goal scored)
  emitGameEvent(eventType, details) {
    if (!this.socket || !this.roomId || !this.isHost) return;
    this.socket.emit('game_event', {
      roomId: this.roomId,
      eventType: eventType,
      details: details
    });
  }

  // Request leaderboard data from server
  fetchLeaderboard() {
    if (!this.socket) return;
    this.socket.emit('get_leaderboard');
  }

  // Submit match outcome to global server database
  submitResult(name, team, won, goldEarned, xpEarned) {
    if (!this.socket) return;
    this.socket.emit('submit_match_result', {
      name: name,
      team: team,
      won: won,
      goldEarned: goldEarned,
      xpEarned: xpEarned
    });
  }

  // [CLIENT ONLY] Perform smooth linear interpolation (Lerp) to cached remote state
  interpolateState(p1, p2, ball, powerupsRef, timerRef, scoreRef) {
    if (!this.targetState) return;

    const lerp = (start, end, amt) => (1 - amt) * start + amt * end;

    // Smoothly slide Player 1 position
    p1.x = lerp(p1.x, this.targetState.p1.x, this.lerpFactor);
    p1.y = lerp(p1.y, this.targetState.p1.y, this.lerpFactor);
    p1.vx = this.targetState.p1.vx;
    p1.vy = this.targetState.p1.vy;
    p1.dir = this.targetState.p1.dir;
    p1.isKicking = this.targetState.p1.isKicking;
    p1.kickTimer = this.targetState.p1.kickTimer;
    p1.dashCooldown = this.targetState.p1.dashCooldown;
    p1.dashActiveTimer = this.targetState.p1.dashActiveTimer;
    p1.scale = this.targetState.p1.scale;
    p1.effect = this.targetState.p1.effect;
    p1.effectTimer = this.targetState.p1.effectTimer;
    p1.equippedHat = this.targetState.p1.equippedHat;
    p1.equippedBoot = this.targetState.p1.equippedBoot;
    p1.equippedTrail = this.targetState.p1.equippedTrail;
    p1.chatMessage = this.targetState.p1.chatMessage;

    // Smoothly slide Player 2 position
    p2.x = lerp(p2.x, this.targetState.p2.x, this.lerpFactor);
    p2.y = lerp(p2.y, this.targetState.p2.y, this.lerpFactor);
    p2.vx = this.targetState.p2.vx;
    p2.vy = this.targetState.p2.vy;
    p2.dir = this.targetState.p2.dir;
    p2.isKicking = this.targetState.p2.isKicking;
    p2.kickTimer = this.targetState.p2.kickTimer;
    p2.dashCooldown = this.targetState.p2.dashCooldown;
    p2.dashActiveTimer = this.targetState.p2.dashActiveTimer;
    p2.scale = this.targetState.p2.scale;
    p2.effect = this.targetState.p2.effect;
    p2.effectTimer = this.targetState.p2.effectTimer;
    p2.equippedHat = this.targetState.p2.equippedHat;
    p2.equippedBoot = this.targetState.p2.equippedBoot;
    p2.equippedTrail = this.targetState.p2.equippedTrail;
    p2.chatMessage = this.targetState.p2.chatMessage;

    // Smoothly slide Ball position
    ball.x = lerp(ball.x, this.targetState.ball.x, this.lerpFactor);
    ball.y = lerp(ball.y, this.targetState.ball.y, this.lerpFactor);
    ball.vx = this.targetState.ball.vx;
    ball.vy = this.targetState.ball.vy;
    ball.spin = this.targetState.ball.spin;
    ball.fireball = this.targetState.ball.fireball;
    ball.trailType = this.targetState.ball.trailType;

    // Copy static parameters directly
    timerRef.value = this.targetState.timer;
    scoreRef.s1 = this.targetState.score1;
    scoreRef.s2 = this.targetState.score2;

    // Update powerups
    powerupsRef.length = 0;
    this.targetState.powerups.forEach(pu => {
      powerupsRef.push({
        x: pu.x,
        y: pu.y,
        type: pu.type,
        radius: pu.radius,
        pulse: 0
      });
    });
  }
}
