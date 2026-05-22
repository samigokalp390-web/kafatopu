/**
 * 2D Kafa Topu (Head Ball) - Game Server
 * Expert Full-Stack Developer Edition
 * 
 * Provides:
 * - Express static hosting for public web assets.
 * - Socket.io real-time communication.
 * - Matchmaking queue & room management.
 * - Hybrid authoritative state forwarding.
 * - Persistent global leaderboard system.
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3000;

// Path to store global leaderboards persistently
const LEADERBOARD_FILE = path.join(__dirname, 'server_leaderboard.json');

// Initialize leaderboard if it doesn't exist
if (!fs.existsSync(LEADERBOARD_FILE)) {
  const defaultLeaderboard = [
    { name: "Sergen Yalçın", wins: 87, gold: 12500, xp: 9500, team: "BJK" },
    { name: "Mauro Icardi", wins: 79, gold: 10400, xp: 8800, team: "GS" },
    { name: "Dusan Tadic", wins: 72, gold: 9800, xp: 8100, team: "FB" },
    { name: "Edin Dzeko", wins: 65, gold: 8200, xp: 7200, team: "FB" },
    { name: "Fernando Muslera", wins: 61, gold: 7500, xp: 6800, team: "GS" },
    { name: "Edin Visca", wins: 54, gold: 6400, xp: 5900, team: "TS" },
    { name: "Vincent Aboubakar", wins: 48, gold: 5100, xp: 5100, team: "BJK" }
  ];
  fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(defaultLeaderboard, null, 2), 'utf8');
}

// Serve public static folder and map virtual asset directories
app.use('/js', express.static(__dirname));
app.use('/css', express.static(__dirname));
app.use(express.static(__dirname));

// Fallback routing to support clean frontend index
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Game state variables
let matchmakingQueue = [];
let activeRooms = new Map(); // RoomId -> RoomInfo
let customRooms = new Map(); // Code -> RoomInfo

// Helper to generate unique 5-char uppercase codes (omitting ambiguous characters)
function generateUniqueRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = '';
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
  } while (customRooms.has(code));
  return code;
}

io.on('connection', (socket) => {
  console.log(`[Socket Connected] ID: ${socket.id}`);

  // 1. Get Leaderboard
  socket.on('get_leaderboard', () => {
    try {
      const data = fs.readFileSync(LEADERBOARD_FILE, 'utf8');
      socket.emit('leaderboard_data', JSON.parse(data));
    } catch (err) {
      console.error("Error reading leaderboard:", err);
      socket.emit('leaderboard_data', []);
    }
  });

  // 2. Submit Score / Match Result
  socket.on('submit_match_result', (playerStats) => {
    try {
      const data = fs.readFileSync(LEADERBOARD_FILE, 'utf8');
      let leaderboard = JSON.parse(data);
      
      // Check if player exists
      const existingPlayerIndex = leaderboard.findIndex(p => p.name.toLowerCase() === playerStats.name.toLowerCase());
      
      if (existingPlayerIndex !== -1) {
        // Update stats
        leaderboard[existingPlayerIndex].wins += playerStats.won ? 1 : 0;
        leaderboard[existingPlayerIndex].gold += playerStats.goldEarned || 0;
        leaderboard[existingPlayerIndex].xp += playerStats.xpEarned || 0;
        leaderboard[existingPlayerIndex].team = playerStats.team || leaderboard[existingPlayerIndex].team;
      } else {
        // Create new entry
        leaderboard.push({
          name: playerStats.name,
          wins: playerStats.won ? 1 : 0,
          gold: playerStats.goldEarned || 0,
          xp: playerStats.xpEarned || 0,
          team: playerStats.team || 'GS'
        });
      }

      // Sort by wins (descending)
      leaderboard.sort((a, b) => b.wins - a.wins);

      // Keep top 50
      leaderboard = leaderboard.slice(0, 50);

      fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(leaderboard, null, 2), 'utf8');
      
      // Broadcast fresh leaderboard to all connected sockets
      io.emit('leaderboard_data', leaderboard);
      console.log(`[Leaderboard Updated] Player: ${playerStats.name}, Won: ${playerStats.won}`);
    } catch (err) {
      console.error("Error writing leaderboard:", err);
    }
  });

  // 3. Online Matchmaking (Queue)
  socket.on('join_lobby', (playerData) => {
    console.log(`[Lobby Queue] Player entered: ${playerData.name} (${playerData.team})`);
    
    // Remove if already in queue
    matchmakingQueue = matchmakingQueue.filter(p => p.socketId !== socket.id);

    const newPlayer = {
      socketId: socket.id,
      name: playerData.name,
      team: playerData.team,
      stats: playerData.stats, // { speed, shot, jump }
      playerKey: playerData.playerKey || 'icardi',
      cosmetics: playerData.cosmetics || { equippedHat: '', equippedBoot: '', equippedTrail: '' }
    };

    // If queue has an eligible opponent
    if (matchmakingQueue.length > 0) {
      const opponent = matchmakingQueue.shift();
      const roomId = `room_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      
      // Matchmaking room setup
      const roomInfo = {
        roomId: roomId,
        p1: opponent, // Left side
        p2: newPlayer, // Right side
        score1: 0,
        score2: 0,
        status: 'playing',
        startTime: Date.now()
      };

      activeRooms.set(roomId, roomInfo);

      // Join sockets to the private room
      const socket1 = io.sockets.sockets.get(opponent.socketId);
      const socket2 = io.sockets.sockets.get(newPlayer.socketId);

      if (socket1) socket1.join(roomId);
      if (socket2) socket2.join(roomId);

      // Notify clients
      io.to(roomId).emit('match_found', {
        roomId: roomId,
        p1: { socketId: opponent.socketId, name: opponent.name, team: opponent.team, stats: opponent.stats, playerKey: opponent.playerKey, cosmetics: opponent.cosmetics },
        p2: { socketId: newPlayer.socketId, name: newPlayer.name, team: newPlayer.team, stats: newPlayer.stats, playerKey: newPlayer.playerKey, cosmetics: newPlayer.cosmetics }
      });

      console.log(`[Match Created] Room ID: ${roomId} -> P1: ${opponent.name} vs P2: ${newPlayer.name}`);
    } else {
      // Put in queue
      matchmakingQueue.push(newPlayer);
      socket.emit('waiting_for_match');
      console.log(`[Lobby Queue] Waiting players count: ${matchmakingQueue.length}`);
    }
  });

  // 4. Leave matchmaking queue explicitly
  socket.on('leave_lobby', () => {
    matchmakingQueue = matchmakingQueue.filter(p => p.socketId !== socket.id);
    console.log(`[Lobby Queue] Player left queue: ${socket.id}`);
  });

  // 4B. Custom Friend Rooms
  socket.on('create_custom_room', (playerData) => {
    const code = generateUniqueRoomCode();
    
    const roomInfo = {
      code: code,
      hostSocketId: socket.id,
      p1: {
        socketId: socket.id,
        name: playerData.name,
        team: playerData.team,
        stats: playerData.stats,
        playerKey: playerData.playerKey || 'icardi',
        cosmetics: playerData.cosmetics || { equippedHat: '', equippedBoot: '', equippedTrail: '' }
      },
      status: 'waiting',
      createdAt: Date.now()
    };
    
    customRooms.set(code, roomInfo);
    socket.join(`room_${code}`);
    socket.emit('custom_room_created', { code: code });
    console.log(`[Custom Room Created] Code: ${code} by Host: ${playerData.name}`);
  });

  socket.on('join_custom_room', (data) => {
    const code = (data.code || '').trim().toUpperCase();
    const playerData = data.playerData;
    
    const room = customRooms.get(code);
    if (!room) {
      socket.emit('custom_room_error', { message: "Oda bulunamadı! Lütfen kodu kontrol edin." });
      return;
    }
    
    if (room.status !== 'waiting') {
      socket.emit('custom_room_error', { message: "Bu oda artık aktif değil veya dolu." });
      return;
    }
    
    // Check if player is trying to play against themselves
    if (room.hostSocketId === socket.id) {
      socket.emit('custom_room_error', { message: "Kendi oluşturduğunuz odaya katılamazsınız!" });
      return;
    }
    
    const newPlayer = {
      socketId: socket.id,
      name: playerData.name,
      team: playerData.team,
      stats: playerData.stats,
      playerKey: playerData.playerKey || 'icardi',
      cosmetics: playerData.cosmetics || { equippedHat: '', equippedBoot: '', equippedTrail: '' }
    };
    
    const roomId = `room_${code}`;
    room.p2 = newPlayer;
    room.status = 'playing';
    
    // Setup in activeRooms
    const matchRoomInfo = {
      roomId: roomId,
      p1: room.p1,
      p2: room.p2,
      score1: 0,
      score2: 0,
      status: 'playing',
      startTime: Date.now()
    };
    
    activeRooms.set(roomId, matchRoomInfo);
    
    // Join guest socket to the room channel
    socket.join(roomId);
    
    // Notify both sockets in the room
    io.to(roomId).emit('match_found', {
      roomId: roomId,
      p1: room.p1,
      p2: newPlayer
    });
    
    // Cleanup custom room list
    customRooms.delete(code);
    console.log(`[Custom Room Started] Code: ${code} -> Host ${room.p1.name} vs Guest ${newPlayer.name}`);
  });

  socket.on('leave_custom_room', (data) => {
    const code = (data.code || '').trim().toUpperCase();
    const room = customRooms.get(code);
    if (room && room.hostSocketId === socket.id) {
      customRooms.delete(code);
      socket.leave(`room_${code}`);
      console.log(`[Custom Room Left] Code: ${code} deleted by host`);
    }
  });

  // 4C. Custom Typing Lobby & In-game Chat relay
  socket.on('send_lobby_chat', (data) => {
    // data is { roomId, senderName, message }
    if (data.roomId) {
      io.to(data.roomId).emit('receive_lobby_chat', data);
    }
  });

  // 5. Host Sync Broadcasts (Player 1 coordinates physics)
  socket.on('sync_host_state', (data) => {
    // data has { roomId, p1Pos, p2Pos, ballPos, ballVel, p1Action, p2Action, timer, score1, score2, powerups, activeEffects }
    if (data.roomId) {
      // Broadcast to other client in the room
      socket.to(data.roomId).emit('sync_client_state', data);
    }
  });

  // 6. Client updates to Host (Player 2 key pressed or position update)
  socket.on('sync_client_input', (data) => {
    // data has { roomId, keys, pos }
    if (data.roomId) {
      socket.to(data.roomId).emit('sync_host_input', data);
    }
  });

  // 7. Event Broadcasters (Goals, Whistle, Power-ups)
  socket.on('game_event', (data) => {
    // data has { roomId, eventType, details } (e.g. 'goal', 'whistle', 'powerup_collect', 'powerup_spawn')
    if (data.roomId) {
      socket.to(data.roomId).emit('game_event_broadcast', data);
    }
  });

  // 8. Player disconnect cleanup
  socket.on('disconnect', () => {
    console.log(`[Socket Disconnected] ID: ${socket.id}`);

    // Remove from queue
    matchmakingQueue = matchmakingQueue.filter(p => p.socketId !== socket.id);

    // Clean up custom rooms hosted by this socket
    for (const [code, room] of customRooms.entries()) {
      if (room.hostSocketId === socket.id) {
        customRooms.delete(code);
        console.log(`[Custom Room Deleted] Host disconnected. Code: ${code}`);
      }
    }

    // Check if player was in an active room
    for (const [roomId, room] of activeRooms.entries()) {
      if (room.p1.socketId === socket.id || room.p2.socketId === socket.id) {
        const opponentSocketId = room.p1.socketId === socket.id ? room.p2.socketId : room.p1.socketId;
        
        // Notify opponent that player forfeited
        io.to(opponentSocketId).emit('opponent_disconnected', {
          reason: "Opponent left the match."
        });

        // Close room
        const oppSocket = io.sockets.sockets.get(opponentSocketId);
        if (oppSocket) oppSocket.leave(roomId);
        activeRooms.delete(roomId);
        console.log(`[Match Aborted] Room ${roomId} terminated due to player disconnection.`);
        break;
      }
    }
  });
});

// Start the server
server.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🟢 Kafa Topu 2D Game Server running on port ${PORT}`);
  console.log(`🟢 Access the game local URL: http://localhost:${PORT}`);
  console.log(`====================================================`);
});
