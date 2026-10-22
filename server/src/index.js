import { createServer } from 'http';
import { Server } from 'socket.io';
import { GameState } from './GameState.js';
import { WEAPONS, MAPS, SHOP_ITEMS, WEAPON_RARITIES } from './constants.js';

let currentMapId = 'arena_1';
let currentMap = MAPS[currentMapId];
let payloadState = {
  red: { progress: 0, position: { x: 0, y: 0, z: 0 } },
  blue: { progress: 0, position: { x: 0, y: 0, z: 0 } }
};

const PORT = 3001;
const ADMIN_KEY = process.env.ADMIN_KEY || 'mmofps-admin-2026';
const TICK_RATE = 60;

// Kill cam replay buffer - stores last 10 seconds of player camera data
const REPLAY_BUFFER_SIZE = 600; // ~10 seconds at 60fps
const playerReplayBuffers = new Map();

const ROUND_DURATION = 300;
const INTERMISSION_DURATION = 30;
let roundState = {
  phase: 'playing',
  timeRemaining: ROUND_DURATION,
  intermissionTime: 0
};

function updateRoundTimer() {
  if (roundState.phase === 'playing') {
    roundState.timeRemaining--;

    if (roundState.timeRemaining <= 0) {
      endRound();
    } else {
      io.emit('roundTimer', { timeRemaining: roundState.timeRemaining, phase: 'playing' });
    }
  } else if (roundState.phase === 'intermission') {
    roundState.intermissionTime--;

    io.emit('roundTimer', {
      timeRemaining: roundState.intermissionTime,
      phase: 'intermission'
    });

    if (roundState.intermissionTime <= 0) {
      startNewRound();
    }
  }
}

function endRound() {
  roundState.phase = 'ended';

  const players = gameState.getPlayers();
  const rankings = Object.values(players)
    .map(p => ({
      id: p.id,
      name: p.name,
      kills: p.kills,
      deaths: p.deaths,
      headshots: p.headshots,
      score: p.kills * 100 + p.headshots * 50 - p.deaths * 25
    }))
    .sort((a, b) => b.score - a.score);

  io.emit('roundEnd', { rankings });

  roundState.phase = 'intermission';
  roundState.intermissionTime = INTERMISSION_DURATION;
}

function startNewRound() {
  roundState.phase = 'playing';
  roundState.timeRemaining = ROUND_DURATION;

  if (currentMapId === 'arena_3') {
    resetPayloadState();
  }

  const players = gameState.getPlayers();
  const playerList = Object.values(players);

  playerList.forEach((player, index) => {
    player.kills = 0;
    player.deaths = 0;
    player.headshots = 0;
    player.killStreak = 0;
    player.xp = 0;
    player.level = 1;
    player.maxHealth = 100;
    player.coins = 0;
    player.health = 100;
    player.isAlive = true;
    player.weapon = 'pistol';
    player.weaponRarity = 'common';
    player.inventory = [
      { type: 'pistol', rarity: 'common' },
      { type: 'smg', rarity: 'common' },
      { type: 'sniper', rarity: 'common' },
      { type: 'shotgun', rarity: 'common' },
      { type: 'rocket', rarity: 'common' },
      { type: 'raygun', rarity: 'common' },
      { type: 'katana', rarity: 'common' }
    ];

    respawnPlayer(player);
  });

  io.emit('roundStart', {
    mapId: currentMapId,
    roundState: {
      phase: roundState.phase,
      timeRemaining: roundState.timeRemaining
    },
    players: gameState.getPlayers()
  });

  io.emit('scoreUpdate', getScoreboard());
}

function balanceAllTeams() {
  const players = gameState.getPlayers();
  const playerList = Object.values(players);

  // Sort by current team to minimize changes, then redistribute
  const redPlayers = playerList.filter(p => p.team === 'red');
  const bluePlayers = playerList.filter(p => p.team === 'blue');

  // Only rebalance if difference is more than 1
  const diff = Math.abs(redPlayers.length - bluePlayers.length);
  if (diff <= 1) return;

  // Move players from larger team to smaller
  if (redPlayers.length > bluePlayers.length) {
    const toMove = Math.floor((redPlayers.length - bluePlayers.length) / 2);
    for (let i = 0; i < toMove; i++) {
      redPlayers[i].team = 'blue';
    }
  } else {
    const toMove = Math.floor((bluePlayers.length - redPlayers.length) / 2);
    for (let i = 0; i < toMove; i++) {
      bluePlayers[i].team = 'red';
    }
  }
}

setInterval(updateRoundTimer, 1000);

const httpServer = createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Admin-Key');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const adminKey = req.headers['x-admin-key'];

  if (url.pathname === '/admin/spawn-boss' && req.method === 'POST') {
    if (adminKey !== ADMIN_KEY) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    if (worldBoss && worldBoss.health > 0) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Boss already active' }));
      return;
    }

    forceSpawnBoss();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: 'World Boss spawned' }));
    return;
  }

  if (url.pathname === '/admin/kill-boss' && req.method === 'POST') {
    if (adminKey !== ADMIN_KEY) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    if (!worldBoss) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'No boss active' }));
      return;
    }

    io.emit('bossDeath', { killerId: 'admin', killerName: 'ADMIN' });
    worldBoss = null;
    bossSpawnTimer = BOSS_SPAWN_INTERVAL;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ success: true, message: 'Boss killed' }));
    return;
  }

  if (url.pathname === '/admin/message' && req.method === 'POST') {
    if (adminKey !== ADMIN_KEY) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { message, type } = JSON.parse(body);
        if (!message) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Message required' }));
          return;
        }

        io.emit('adminMessage', { message, type: type || 'info' });
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: 'Message sent' }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  if (url.pathname === '/admin/status' && req.method === 'GET') {
    if (adminKey !== ADMIN_KEY) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    const players = gameState.getPlayers();
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      players: Object.keys(players).length,
      monsters: monsters.size,
      bossActive: !!worldBoss,
      bossHealth: worldBoss?.health || 0,
      bossTimer: bossSpawnTimer
    }));
    return;
  }

  if (url.pathname === '/admin/switch-map' && req.method === 'POST') {
    if (adminKey !== ADMIN_KEY) {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }

    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const { mapId } = JSON.parse(body);
        if (!MAPS[mapId]) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid Map ID' }));
          return;
        }

        switchMap(mapId);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, message: `Switched to ${mapId}` }));
      } catch (e) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid JSON' }));
      }
    });
    return;
  }

  if (url.pathname === '/admin') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(getAdminPanel());
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

function forceSpawnBoss() {
  spawnWorldBoss();
  bossSpawnTimer = BOSS_SPAWN_INTERVAL;
}

function getAdminPanel() {
  return `<!DOCTYPE html>
<html>
<head>
  <title>MMOFPS Admin</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { 
      font-family: 'Courier New', monospace; 
      background: #0a0a15; 
      color: #44ffaa; 
      padding: 30px;
      min-height: 100vh;
    }
    h1 { 
      color: #ff3366; 
      margin-bottom: 30px; 
      text-shadow: 0 0 10px #ff336688;
      font-size: 28px;
    }
    .panel { 
      background: #1a1a2e; 
      border: 2px solid #44ffaa44; 
      border-radius: 8px; 
      padding: 20px; 
      margin-bottom: 20px;
    }
    .panel h2 { 
      color: #44ffaa; 
      margin-bottom: 15px; 
      font-size: 16px;
      letter-spacing: 2px;
    }
    button { 
      background: linear-gradient(180deg, #44ffaa 0%, #22aa77 100%);
      color: #0a0a15;
      border: none;
      padding: 12px 24px;
      margin: 5px;
      cursor: pointer;
      font-weight: bold;
      font-family: inherit;
      border-radius: 4px;
      transition: all 0.2s;
    }
    button:hover { 
      transform: translateY(-2px);
      box-shadow: 0 4px 15px #44ffaa44;
    }
    button.danger { 
      background: linear-gradient(180deg, #ff4466 0%, #aa2244 100%);
    }
    input, textarea { 
      background: #0a0a15;
      border: 1px solid #44ffaa44;
      color: #44ffaa;
      padding: 10px;
      margin: 5px;
      width: calc(100% - 10px);
      font-family: inherit;
      border-radius: 4px;
    }
    textarea { height: 80px; resize: vertical; }
    .status { 
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 15px;
    }
    .stat { 
      background: #0a0a15;
      padding: 15px;
      border-radius: 4px;
      border: 1px solid #44ffaa22;
    }
    .stat-value { 
      font-size: 24px;
      color: #fff;
      margin-top: 5px;
    }
    .stat-label { 
      font-size: 11px;
      color: #888;
      letter-spacing: 1px;
    }
    #log { 
      background: #0a0a15;
      padding: 10px;
      height: 150px;
      overflow-y: auto;
      font-size: 12px;
      border-radius: 4px;
      border: 1px solid #44ffaa22;
    }
    .log-entry { margin: 3px 0; }
    .log-success { color: #44ffaa; }
    .log-error { color: #ff4466; }
    select {
      background: #0a0a15;
      border: 1px solid #44ffaa44;
      color: #44ffaa;
      padding: 10px;
      margin: 5px;
      font-family: inherit;
      border-radius: 4px;
    }
  </style>
</head>
<body>
  <h1>MMOFPS ADMIN PANEL</h1>
  
  <div class="panel">
    <h2>SERVER STATUS</h2>
    <div class="status" id="status">
      <div class="stat"><div class="stat-label">PLAYERS</div><div class="stat-value" id="s-players">-</div></div>
      <div class="stat"><div class="stat-label">MONSTERS</div><div class="stat-value" id="s-monsters">-</div></div>
      <div class="stat"><div class="stat-label">BOSS ACTIVE</div><div class="stat-value" id="s-boss">-</div></div>
      <div class="stat"><div class="stat-label">BOSS HP</div><div class="stat-value" id="s-hp">-</div></div>
      <div class="stat"><div class="stat-label">BOSS TIMER</div><div class="stat-value" id="s-timer">-</div></div>
    </div>
  </div>
  
  <div class="panel">
    <h2>MAP CONTROL</h2>
    <select id="map-select">
      <option value="arena_1">Arena 1: Hyper-Arena</option>
      <option value="arena_2">Arena 2: Neo-Citadel</option>
    </select>
    <button onclick="switchMap()">SWITCH MAP</button>
  </div>
  
  <div class="panel">
    <h2>BOSS CONTROL</h2>
    <button onclick="spawnBoss()">SPAWN BOSS</button>
    <button class="danger" onclick="killBoss()">KILL BOSS</button>
  </div>
  
  <div class="panel">
    <h2>ADMIN MESSAGE</h2>
    <select id="msg-type">
      <option value="info">INFO</option>
      <option value="warning">WARNING</option>
      <option value="alert">ALERT</option>
    </select>
    <textarea id="msg-text" placeholder="Enter message..."></textarea>
    <button onclick="sendMessage()">SEND MESSAGE</button>
  </div>
  
  <div class="panel">
    <h2>LOG</h2>
    <div id="log"></div>
  </div>
  
  <script>
    const KEY = localStorage.getItem('adminKey') || prompt('Admin Key:');
    localStorage.setItem('adminKey', KEY);
    
    function log(msg, type = 'info') {
      const el = document.getElementById('log');
      el.innerHTML = '<div class="log-entry log-' + type + '">[' + new Date().toLocaleTimeString() + '] ' + msg + '</div>' + el.innerHTML;
    }
    
    async function api(path, method = 'GET', body = null) {
      const opts = { method, headers: { 'X-Admin-Key': KEY, 'Content-Type': 'application/json' } };
      if (body) opts.body = JSON.stringify(body);
      const res = await fetch('/admin' + path, opts);
      return res.json();
    }
    
    async function refreshStatus() {
      try {
        const s = await api('/status');
        document.getElementById('s-players').textContent = s.players;
        document.getElementById('s-monsters').textContent = s.monsters;
        document.getElementById('s-boss').textContent = s.bossActive ? 'YES' : 'NO';
        document.getElementById('s-hp').textContent = s.bossHealth;
        document.getElementById('s-timer').textContent = s.bossTimer + 's';
      } catch (e) { log('Failed to fetch status', 'error'); }
    }
    
    async function spawnBoss() {
      const r = await api('/spawn-boss', 'POST');
      log(r.message || r.error, r.success ? 'success' : 'error');
      refreshStatus();
    }
    
    async function killBoss() {
      const r = await api('/kill-boss', 'POST');
      log(r.message || r.error, r.success ? 'success' : 'error');
      refreshStatus();
    }
    
    async function sendMessage() {
      const message = document.getElementById('msg-text').value;
      const type = document.getElementById('msg-type').value;
      if (!message) return;
      const r = await api('/message', 'POST', { message, type });
      log(r.message || r.error, r.success ? 'success' : 'error');
      document.getElementById('msg-text').value = '';
    }
    
    async function switchMap() {
      const mapId = document.getElementById('map-select').value;
      const r = await api('/switch-map', 'POST', { mapId });
      log(r.message || r.error, r.success ? 'success' : 'error');
      refreshStatus();
    }
    
    refreshStatus();
    setInterval(refreshStatus, 2000);
  </script>
</body>
</html>`;
}
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const gameState = new GameState();
const monsters = new Map();
let monsterIdCounter = 0;

function switchMap(mapId) {
  currentMapId = mapId;
  currentMap = MAPS[mapId];

  // Clear monsters and health pickups
  monsters.clear();
  monsterIdCounter = 0;
  spawnMonsters();
  initHealthPickups();

  // Reset world boss and airdrops
  worldBoss = null;
  bossSpawnTimer = BOSS_SPAWN_INTERVAL;
  activeAirdrop = null;
  airdropTimer = AIRDROP_SPAWN_INTERVAL;

  if (currentMapId === 'arena_3') {
    resetPayloadState();
    balanceAllTeams(); // Re-balance teams when switching to payload map
  }

  // Respawn all players
  const players = gameState.getPlayers();
  Object.values(players).forEach(player => {
    respawnPlayer(player);
  });

  io.emit('mapChange', { mapId });
  io.emit('adminMessage', { message: `Map changed to ${currentMapId}`, type: 'warning' });
}

function resetPayloadState() {
  if (currentMapId === 'arena_3' && currentMap.PAYLOAD_PATHS) {
    payloadState = {
      red: { progress: 0, position: { ...currentMap.PAYLOAD_PATHS.red[0] } },
      blue: { progress: 0, position: { ...currentMap.PAYLOAD_PATHS.blue[0] } }
    };
  }
}

let worldBoss = null;
let bossSpawnTimer = 120;
const BOSS_SPAWN_INTERVAL = 180;
const BOSS_WARNING_TIME = 30;

const activeAOEZones = [];
const SPELL_DAMAGE = 15;
const SPELL_RADIUS = 5;
const SPELL_DURATION = 5000;
const SPELL_TICK_RATE = 500;

function isInShopZone(position) {
  const dx = position.x - currentMap.SHOP_ZONE.x;
  const dz = position.z - currentMap.SHOP_ZONE.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  return dist <= currentMap.SHOP_ZONE.radius + 5;
}

function spawnMonsters() {
  const spawnPositions = currentMap.MONSTER_SPAWNS;

  spawnPositions.forEach(pos => {
    const id = `monster_${monsterIdCounter++}`;
    monsters.set(id, {
      id,
      position: { x: pos.x, y: 0, z: pos.z },
      rotation: Math.random() * Math.PI * 2,
      health: 50,
      maxHealth: 50,
      speed: 7,
      target: null,
      state: 'patrol',
      patrolCenter: { x: pos.x, z: pos.z },
      patrolAngle: Math.random() * Math.PI * 2,
      xpReward: 25,
      coinReward: 15,
      strafeDir: Math.random() > 0.5 ? 1 : -1,
      strafeTimer: 0,
      lungeTimer: 0
    });
  });
}

function updateMonsters() {
  const players = gameState.getPlayers();
  const playerList = Object.values(players).filter(p => p.isAlive && !isInShopZone(p.position) && !p.noMonsters);

  monsters.forEach(monster => {
    if (monster.health <= 0) return;

    let nearestPlayer = null;
    let nearestDist = 15;

    playerList.forEach(player => {
      const dx = player.position.x - monster.position.x;
      const dy = player.position.y - monster.position.y;
      const dz = player.position.z - monster.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < nearestDist && Math.abs(dy) < 3) {
        nearestDist = dist;
        nearestPlayer = player;
      }
    });

    if (nearestPlayer) {
      monster.state = 'chase';
      monster.target = nearestPlayer.id;

      const dx = nearestPlayer.position.x - monster.position.x;
      const dz = nearestPlayer.position.z - monster.position.z;
      monster.rotation = Math.atan2(dx, dz);

      const dy = nearestPlayer.position.y - monster.position.y;
      const canAttack = nearestDist <= 2.5 && Math.abs(dy) < 2;

      monster.strafeTimer = (monster.strafeTimer || 0) + 0.016;
      monster.lungeTimer = (monster.lungeTimer || 0) + 0.016;

      if (monster.strafeTimer > 0.8 + Math.random() * 0.5) {
        monster.strafeTimer = 0;
        monster.strafeDir = -monster.strafeDir;
      }

      if (nearestDist > 2.5) {
        let speed = monster.speed * 0.016;

        if (monster.lungeTimer > 2 + Math.random() * 2 && nearestDist < 8) {
          speed *= 2.5;
          monster.lungeTimer = 0;
        }

        monster.position.x += Math.sin(monster.rotation) * speed;
        monster.position.z += Math.cos(monster.rotation) * speed;

        if (nearestDist < 10) {
          const strafeSpeed = speed * 0.4 * monster.strafeDir;
          monster.position.x += Math.cos(monster.rotation) * strafeSpeed;
          monster.position.z -= Math.sin(monster.rotation) * strafeSpeed;
        }
      } else if (canAttack) {
        if (!monster.lastAttack || Date.now() - monster.lastAttack > 800) {
          monster.lastAttack = Date.now();
          const damage = 12 + Math.floor(Math.random() * 6);
          nearestPlayer.health -= damage;
          io.emit('playerHit', {
            targetId: nearestPlayer.id,
            damage: damage,
            health: nearestPlayer.health,
            maxHealth: nearestPlayer.maxHealth,
            attackerId: monster.id,
            attackerPosition: monster.position,
            isHeadshot: false,
            hitType: 'melee'
          });

          if (nearestPlayer.health <= 0) {
            nearestPlayer.isAlive = false;
            nearestPlayer.deaths++;
            io.emit('playerDeath', {
              playerId: nearestPlayer.id,
              killerId: monster.id,
              killerName: 'Monster',
              victimName: nearestPlayer.name,
              isHeadshot: false,
              weapon: 'monster'
            });
            setTimeout(() => respawnPlayer(nearestPlayer), 3000);
          }
        }
      }
    } else {
      monster.state = 'patrol';
      monster.target = null;

      monster.patrolAngle += 0.02 + Math.sin(Date.now() * 0.001) * 0.01;
      const patrolRadius = 6 + Math.sin(Date.now() * 0.0005) * 3;
      const targetX = monster.patrolCenter.x + Math.cos(monster.patrolAngle) * patrolRadius;
      const targetZ = monster.patrolCenter.z + Math.sin(monster.patrolAngle) * patrolRadius;

      const dx = targetX - monster.position.x;
      const dz = targetZ - monster.position.z;
      monster.rotation = Math.atan2(dx, dz);

      const speed = monster.speed * 0.4 * 0.016;
      monster.position.x += Math.sin(monster.rotation) * speed;
      monster.position.z += Math.cos(monster.rotation) * speed;
    }
  });
}

function respawnPlayer(player) {
  player.health = player.maxHealth;
  player.isAlive = true;

  let possibleSpawnPoints = currentMap.SPAWN_POINTS;
  const teamSpawns = currentMap.SPAWN_POINTS.filter(sp => sp.team === player.team);
  if (teamSpawns.length > 0) {
    possibleSpawnPoints = teamSpawns;
  }
  const spawnPoint = possibleSpawnPoints[Math.floor(Math.random() * possibleSpawnPoints.length)];
  player.position = { ...spawnPoint };
  player.rotation.y = spawnPoint.rotY || 0;

  io.emit('playerRespawn', {
    playerId: player.id,
    position: player.position,
    rotation: player.rotation,
    health: player.health,
    maxHealth: player.maxHealth,
    isAlive: player.isAlive,
    team: player.team // Include team info for client sync
  });
}

function respawnMonster(monster) {
  monster.health = monster.maxHealth;
  monster.position.x = monster.patrolCenter.x;
  monster.position.z = monster.patrolCenter.z;
  monster.state = 'patrol';

  const allPlayers = gameState.getPlayers();
  io.sockets.sockets.forEach((socket) => {
    const player = allPlayers[socket.id];
    if (!player || !player.noMonsters) {
      socket.emit('monsterRespawn', { id: monster.id, position: monster.position, health: monster.health });
    }
  });
}

function checkAndApplyLevelUp(player, socket) {
  let leveledUp = false;
  let xpForLevel = player.level * 100;

  // Loop to handle multiple level ups at once
  while (player.xp >= xpForLevel) {
    player.xp -= xpForLevel;
    player.level++;
    player.maxHealth = 100 + (player.level - 1) * 20;
    player.health = Math.min(player.health + 20, player.maxHealth);
    leveledUp = true;

    // Recalculate XP needed for next level
    xpForLevel = player.level * 100;
  }

  // Send level up event once with final values
  if (leveledUp) {
    if (socket) {
      socket.emit('levelUp', {
        level: player.level,
        maxHealth: player.maxHealth,
        health: player.health
      });
    } else {
      const sock = io.sockets.sockets.get(player.id);
      if (sock) {
        sock.emit('levelUp', {
          level: player.level,
          maxHealth: player.maxHealth,
          health: player.health
        });
      }
    }
  }

  return leveledUp;
}

spawnMonsters();
setInterval(updateMonsters, 16);
setInterval(updateBossTimer, 1000);
setInterval(updateBoss, 16);
setInterval(updateAOEZones, SPELL_TICK_RATE);

const healthPickups = new Map();

function initHealthPickups() {
  healthPickups.clear();
  currentMap.HEALTH_PICKUPS.forEach(pickup => {
    healthPickups.set(pickup.id, {
      ...pickup,
      isActive: true
    });
  });
}

function checkHealthPickups() {
  const players = gameState.getPlayers();

  healthPickups.forEach((pickup, id) => {
    if (!pickup.isActive) return;

    Object.values(players).forEach(player => {
      if (!player.isAlive) return;
      if (player.health >= player.maxHealth) return;

      const dx = player.position.x - pickup.x;
      const dy = player.position.y - pickup.y;
      const dz = player.position.z - pickup.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist < 2) {
        pickup.isActive = false;

        const healAmount = Math.min(pickup.healAmount, player.maxHealth - player.health);
        player.health += healAmount;

        const sock = io.sockets.sockets.get(player.id);
        if (sock) {
          sock.emit('healthPickup', {
            pickupId: id,
            health: player.health,
            healAmount
          });
        }

        io.emit('pickupCollected', { pickupId: id });

        setTimeout(() => {
          pickup.isActive = true;
          io.emit('pickupRespawn', { pickupId: id });
        }, pickup.respawnTime);
      }
    });
  });
}

initHealthPickups();
setInterval(checkHealthPickups, 100);

// Airdrop system
const LEGENDARY_WEAPONS = [
  'pistol_legendary', 'smg_legendary', 'sniper_legendary',
  'shotgun_legendary', 'rocket_legendary'
];
const AIRDROP_SPAWN_INTERVAL = 120; // 2 minutes
const AIRDROP_FALL_SPEED = 8;
const AIRDROP_START_HEIGHT = 80;
const AIRDROP_PICKUP_RADIUS = 3;
const AIRDROP_SPAWN_AREA = { minX: -60, maxX: 60, minZ: -60, maxZ: 60 };

let activeAirdrop = null;
let airdropTimer = 60; // First airdrop after 1 minute

function updateAirdropTimer() {
  if (activeAirdrop) return;

  airdropTimer--;

  if (airdropTimer <= 10 && airdropTimer > 0) {
    io.emit('airdropWarning', { timeLeft: airdropTimer });
  }

  if (airdropTimer <= 0) {
    spawnAirdrop();
    airdropTimer = AIRDROP_SPAWN_INTERVAL;
  }
}

function spawnAirdrop() {
  const x = AIRDROP_SPAWN_AREA.minX + Math.random() * (AIRDROP_SPAWN_AREA.maxX - AIRDROP_SPAWN_AREA.minX);
  const z = AIRDROP_SPAWN_AREA.minZ + Math.random() * (AIRDROP_SPAWN_AREA.maxZ - AIRDROP_SPAWN_AREA.minZ);
  const weapon = LEGENDARY_WEAPONS[Math.floor(Math.random() * LEGENDARY_WEAPONS.length)];

  activeAirdrop = {
    id: `airdrop_${Date.now()}`,
    position: { x, y: AIRDROP_START_HEIGHT, z },
    targetY: 2,
    weapon: weapon,
    weaponType: weapon.replace('_legendary', ''),
    isFalling: true,
    spawnTime: Date.now()
  };

  io.emit('airdropSpawn', {
    id: activeAirdrop.id,
    position: activeAirdrop.position,
    weapon: activeAirdrop.weapon,
    weaponType: activeAirdrop.weaponType
  });

  console.log(`Airdrop spawned at (${x.toFixed(1)}, ${z.toFixed(1)}) with ${weapon}`);
}

function updateAirdrop() {
  if (!activeAirdrop) return;

  if (activeAirdrop.isFalling) {
    activeAirdrop.position.y -= AIRDROP_FALL_SPEED * 0.016;

    if (activeAirdrop.position.y <= activeAirdrop.targetY) {
      activeAirdrop.position.y = activeAirdrop.targetY;
      activeAirdrop.isFalling = false;
      io.emit('airdropLanded', { id: activeAirdrop.id, position: activeAirdrop.position });
    }

    io.emit('airdropUpdate', { id: activeAirdrop.id, position: activeAirdrop.position });
  }

  // Timeout after 60 seconds on ground
  if (!activeAirdrop.isFalling && Date.now() - activeAirdrop.spawnTime > 70000) {
    io.emit('airdropExpired', { id: activeAirdrop.id });
    activeAirdrop = null;
  }
}

function checkAirdropPickup() {
  if (!activeAirdrop || activeAirdrop.isFalling) return;

  const players = gameState.getPlayers();

  for (const player of Object.values(players)) {
    if (!player.isAlive) continue;

    const dx = player.position.x - activeAirdrop.position.x;
    const dz = player.position.z - activeAirdrop.position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < AIRDROP_PICKUP_RADIUS) {
      // Give legendary weapon to player - add to inventory
      const alreadyHasLegendary = player.inventory.some(
        w => w.type === activeAirdrop.weaponType && w.rarity === 'legendary'
      );
      if (!alreadyHasLegendary) {
        player.inventory.push({ type: activeAirdrop.weaponType, rarity: 'legendary' });
      }

      // Auto-equip the legendary weapon
      player.weapon = activeAirdrop.weaponType;
      player.weaponRarity = 'legendary';

      io.emit('airdropCollected', {
        id: activeAirdrop.id,
        playerId: player.id,
        playerName: player.name,
        weapon: activeAirdrop.weapon,
        weaponType: activeAirdrop.weaponType,
        inventory: player.inventory
      });

      io.emit('serverAlert', {
        type: 'airdrop',
        message: `${player.name} a récupéré ${activeAirdrop.weaponType.toUpperCase()} LEGENDARY!`,
        icon: 'gift'
      });

      console.log(`${player.name} collected airdrop: ${activeAirdrop.weapon}`);
      activeAirdrop = null;
      break;
    }
  }
}

setInterval(updateAirdropTimer, 1000);
setInterval(updateAirdrop, 16);
setInterval(checkAirdropPickup, 100);

function createAOEZone(casterId, position) {
  activeAOEZones.push({
    casterId,
    position: { x: position.x, y: position.y, z: position.z },
    startTime: Date.now(),
    lastTick: Date.now()
  });
}

function updateAOEZones() {
  const now = Date.now();
  const players = gameState.getPlayers();

  for (let i = activeAOEZones.length - 1; i >= 0; i--) {
    const zone = activeAOEZones[i];

    if (now - zone.startTime >= SPELL_DURATION) {
      activeAOEZones.splice(i, 1);
      continue;
    }

    Object.values(players).forEach(player => {
      if (!player.isAlive || isInShopZone(player.position)) return;

      const dx = player.position.x - zone.position.x;
      const dz = player.position.z - zone.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist <= SPELL_RADIUS) {
        player.health -= SPELL_DAMAGE;

        io.emit('spellDamage', {
          targetId: player.id,
          damage: SPELL_DAMAGE,
          health: player.health,
          maxHealth: player.maxHealth,
          casterId: zone.casterId
        });

        if (player.health <= 0) {
          player.isAlive = false;
          player.deaths++;

          const caster = gameState.getPlayer(zone.casterId);
          if (caster) {
            caster.kills++;
          }

          const spellBuffer = playerReplayBuffers.get(zone.casterId);
          const spellVictimBuffer = playerReplayBuffers.get(player.id);
          io.emit('playerDeath', {
            playerId: player.id,
            killerId: zone.casterId,
            killerName: caster?.name || 'Spell',
            killerSkin: caster?.skin,
            victimName: player.name,
            victimSkin: player.skin,
            isHeadshot: false,
            weapon: 'spell',
            killerReplay: spellBuffer ? {
              frames: spellBuffer.frames.slice(-90),
              events: spellBuffer.events.slice(-30)
            } : null,
            victimReplay: spellVictimBuffer ? {
              frames: spellVictimBuffer.frames.slice(-90)
            } : null
          });

          setTimeout(() => respawnPlayer(player), 3000);
        }
      }
    });

    monsters.forEach(monster => {
      if (monster.health <= 0) return;

      const dx = monster.position.x - zone.position.x;
      const dz = monster.position.z - zone.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist <= SPELL_RADIUS) {
        monster.health -= SPELL_DAMAGE;

        io.emit('monsterHit', { id: monster.id, health: monster.health, maxHealth: monster.maxHealth, damage: SPELL_DAMAGE, attackerId: zone.casterId });

        if (monster.health <= 0) {
          const caster = gameState.getPlayer(zone.casterId);
          if (caster) {
            caster.xp += monster.xpReward;
            const coinReward = 10 + Math.floor(Math.random() * 10);
            caster.coins += coinReward;

            const sock = io.sockets.sockets.get(zone.casterId);
            if (sock) {
              sock.emit('xpGain', { xp: caster.xp, total: monster.xpReward, level: caster.level });
              sock.emit('coinGain', { coins: caster.coins, gained: coinReward });
            }

            checkAndApplyLevelUp(caster);
          }

          io.emit('monsterDeath', { id: monster.id, killerId: zone.casterId });
          setTimeout(() => respawnMonster(monster), 80000);
        }
      }
    });

    if (worldBoss && worldBoss.health > 0) {
      const dx = worldBoss.position.x - zone.position.x;
      const dz = worldBoss.position.z - zone.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist <= SPELL_RADIUS) {
        worldBoss.health -= SPELL_DAMAGE;
        io.emit('bossHit', { health: worldBoss.health, maxHealth: worldBoss.maxHealth, damage: SPELL_DAMAGE, attackerId: zone.casterId });
      }
    }
  }
}

function spawnWorldBoss() {
  worldBoss = {
    id: 'world_boss',
    position: { x: 0, y: 0, z: 0 },
    rotation: 0,
    health: 2000,
    maxHealth: 2000,
    speed: 3,
    damage: 25,
    target: null,
    state: 'idle',
    lastAttack: 0,
    xpReward: 500,
    coinReward: 200
  };

  io.emit('bossSpawn', worldBoss);
}

function updateBossTimer() {
  if (worldBoss) return;

  bossSpawnTimer--;

  if (bossSpawnTimer <= BOSS_WARNING_TIME && bossSpawnTimer > 0) {
    io.emit('bossWarning', { timeLeft: bossSpawnTimer });
  }

  if (bossSpawnTimer <= 0) {
    spawnWorldBoss();
    bossSpawnTimer = BOSS_SPAWN_INTERVAL;
  }
}

function updateBoss() {
  if (!worldBoss || worldBoss.health <= 0) return;

  const now = Date.now();
  const players = gameState.getPlayers();
  const playerList = Object.values(players).filter(p => p.isAlive && !isInShopZone(p.position) && !p.noMonsters);

  if (!worldBoss.attackPattern) worldBoss.attackPattern = 0;
  if (!worldBoss.lastRangedAttack) worldBoss.lastRangedAttack = now;
  if (!worldBoss.animState) worldBoss.animState = 'idle';

  let nearestPlayer = null;
  let nearestDist = 50;

  playerList.forEach(player => {
    const dx = player.position.x - worldBoss.position.x;
    const dy = player.position.y - worldBoss.position.y;
    const dz = player.position.z - worldBoss.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < nearestDist && Math.abs(dy) < 8) {
      nearestDist = dist;
      nearestPlayer = player;
    }
  });

  if (nearestPlayer) {
    const dx = nearestPlayer.position.x - worldBoss.position.x;
    const dz = nearestPlayer.position.z - worldBoss.position.z;
    worldBoss.rotation = Math.atan2(dx, dz);
    worldBoss.target = nearestPlayer.id;

    const dy = nearestPlayer.position.y - worldBoss.position.y;
    const canMeleeAttack = nearestDist <= 5 && Math.abs(dy) < 3;

    if (now - worldBoss.lastRangedAttack > 3000 && nearestDist > 8) {
      worldBoss.lastRangedAttack = now;
      worldBoss.attackPattern = (worldBoss.attackPattern + 1) % 4;

      worldBoss.animState = 'casting';
      io.emit('bossAnimation', { anim: 'cast', pattern: worldBoss.attackPattern });

      setTimeout(() => {
        if (!worldBoss || worldBoss.health <= 0) return;

        switch (worldBoss.attackPattern) {
          case 0:
            bossFireballTargeted(nearestPlayer);
            break;
          case 1:
            bossFireballSpread(8);
            break;
          case 2:
            bossFireballBarrage(nearestPlayer, 3);
            break;
          case 3:
            bossFireballSpiral(12);
            break;
        }

        worldBoss.animState = 'idle';
      }, 500);

    } else if (nearestDist > 5) {
      worldBoss.state = 'chase';
      worldBoss.animState = 'walk';

      if (!worldBoss.lastJump) worldBoss.lastJump = 0;
      if (!worldBoss.jumpVelocity) worldBoss.jumpVelocity = 0;
      if (!worldBoss.isJumping) worldBoss.isJumping = false;

      if (!worldBoss.isJumping && nearestDist > 15 && now - worldBoss.lastJump > 4000 && Math.random() < 0.02) {
        worldBoss.isJumping = true;
        worldBoss.jumpVelocity = 12;
        worldBoss.lastJump = now;
        worldBoss.animState = 'jump';
        io.emit('bossAnimation', { anim: 'jump' });
      }

      if (worldBoss.isJumping) {
        worldBoss.jumpVelocity -= 0.4;
        worldBoss.position.y += worldBoss.jumpVelocity * 0.016;

        const jumpSpeed = worldBoss.speed * 2.5 * 0.016;
        worldBoss.position.x += Math.sin(worldBoss.rotation) * jumpSpeed;
        worldBoss.position.z += Math.cos(worldBoss.rotation) * jumpSpeed;

        if (worldBoss.position.y <= 0) {
          worldBoss.position.y = 0;
          worldBoss.isJumping = false;
          worldBoss.jumpVelocity = 0;
          io.emit('bossAnimation', { anim: 'land' });
        }
      } else {
        const speed = worldBoss.speed * 0.016;
        worldBoss.position.x += Math.sin(worldBoss.rotation) * speed;
        worldBoss.position.z += Math.cos(worldBoss.rotation) * speed;
      }

    } else if (canMeleeAttack) {
      worldBoss.state = 'attack';
      if (!worldBoss.lastAttack || now - worldBoss.lastAttack > 2000) {
        worldBoss.lastAttack = now;
        worldBoss.animState = 'melee';
        io.emit('bossAnimation', { anim: 'melee' });

        nearestPlayer.health -= worldBoss.damage;

        io.emit('playerHit', {
          targetId: nearestPlayer.id,
          damage: worldBoss.damage,
          health: nearestPlayer.health,
          maxHealth: nearestPlayer.maxHealth,
          attackerId: worldBoss.id,
          attackerPosition: worldBoss.position,
          isHeadshot: false,
          hitType: 'melee'
        });

        if (nearestPlayer.health <= 0) {
          nearestPlayer.isAlive = false;
          nearestPlayer.deaths++;
          io.emit('playerDeath', {
            playerId: nearestPlayer.id,
            killerId: worldBoss.id,
            killerName: 'World Boss',
            victimName: nearestPlayer.name,
            isHeadshot: false,
            weapon: 'boss'
          });
          setTimeout(() => respawnPlayer(nearestPlayer), 3000);
        }
      }
    }
  } else {
    worldBoss.state = 'idle';
    worldBoss.animState = 'idle';
    worldBoss.target = null;
  }
}

function bossFireballTargeted(target) {
  if (!worldBoss || !target || target.noMonsters) return;

  const origin = { x: worldBoss.position.x, y: worldBoss.position.y + 3, z: worldBoss.position.z };
  const dest = { x: target.position.x, y: target.position.y + 1, z: target.position.z };

  io.emit('bossFireball', { origin, target: dest, type: 'targeted' });

  setTimeout(() => {
    if (!target.isAlive) return;
    const dx = target.position.x - dest.x;
    const dz = target.position.z - dest.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 3) {
      applyFireballDamage(target, 20);
    }
  }, 800);
}

function bossFireballSpread(count) {
  if (!worldBoss) return;

  const origin = { x: worldBoss.position.x, y: worldBoss.position.y + 3, z: worldBoss.position.z };

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const distance = 15;
    const dest = {
      x: worldBoss.position.x + Math.cos(angle) * distance,
      y: 0,
      z: worldBoss.position.z + Math.sin(angle) * distance
    };

    io.emit('bossFireball', { origin, target: dest, type: 'spread', delay: i * 50 });
  }

  setTimeout(() => {
    const players = Object.values(gameState.getPlayers()).filter(p => p.isAlive && !p.noMonsters);
    players.forEach(player => {
      const dx = player.position.x - worldBoss.position.x;
      const dz = player.position.z - worldBoss.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > 5 && dist < 18) {
        applyFireballDamage(player, 15);
      }
    });
  }, 1000);
}

function bossFireballBarrage(target, count) {
  if (!worldBoss || !target || target.noMonsters) return;

  const origin = { x: worldBoss.position.x, y: worldBoss.position.y + 3, z: worldBoss.position.z };

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      if (!worldBoss || !target.isAlive) return;

      const spread = 2;
      const dest = {
        x: target.position.x + (Math.random() - 0.5) * spread,
        y: 0,
        z: target.position.z + (Math.random() - 0.5) * spread
      };

      io.emit('bossFireball', { origin, target: dest, type: 'barrage' });

      setTimeout(() => {
        if (!target.isAlive) return;
        const dx = target.position.x - dest.x;
        const dz = target.position.z - dest.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < 2.5) {
          applyFireballDamage(target, 18);
        }
      }, 600);
    }, i * 300);
  }
}

function bossFireballSpiral(count) {
  if (!worldBoss) return;

  const origin = { x: worldBoss.position.x, y: worldBoss.position.y + 3, z: worldBoss.position.z };

  for (let i = 0; i < count; i++) {
    setTimeout(() => {
      if (!worldBoss) return;

      const angle = (i / count) * Math.PI * 4 + worldBoss.rotation;
      const distance = 12 + (i / count) * 8;
      const dest = {
        x: worldBoss.position.x + Math.cos(angle) * distance,
        y: 0,
        z: worldBoss.position.z + Math.sin(angle) * distance
      };

      io.emit('bossFireball', { origin, target: dest, type: 'spiral' });
    }, i * 100);
  }

  setTimeout(() => {
    if (!worldBoss) return;
    const players = Object.values(gameState.getPlayers()).filter(p => p.isAlive && !p.noMonsters);
    players.forEach(player => {
      const dx = player.position.x - worldBoss.position.x;
      const dz = player.position.z - worldBoss.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > 8 && dist < 25) {
        applyFireballDamage(player, 12);
      }
    });
  }, 1500);
}

function applyFireballDamage(player, damage) {
  if (!player || !player.isAlive || isInShopZone(player.position) || player.noMonsters) return;

  player.health -= damage;

  io.emit('playerHit', {
    targetId: player.id,
    damage: damage,
    health: player.health,
    maxHealth: player.maxHealth,
    attackerId: 'world_boss',
    attackerPosition: worldBoss ? worldBoss.position : { x: 0, y: 0, z: 0 },
    isHeadshot: false,
    hitType: 'fireball'
  });

  if (player.health <= 0) {
    player.isAlive = false;
    player.deaths++;
    io.emit('playerDeath', {
      playerId: player.id,
      killerId: 'world_boss',
      killerName: 'World Boss',
      victimName: player.name,
      isHeadshot: false,
      weapon: 'fireball'
    });
    setTimeout(() => respawnPlayer(player), 3000);
  }
}

let colorCounter = 0;

const AVAILABLE_SKINS = [
  '/src/Graphics/Skins/461c0775cae9de9e.png',
  '/src/Graphics/Skins/4bcca23dabd86ea7.png',
  '/src/Graphics/Skins/537836feca2abb7d.png',
  '/src/Graphics/Skins/8ca9e54e2cc7f099.png',
  '/src/Graphics/Skins/93f87c6dad9d8bea.png',
  '/src/Graphics/Skins/bb6ca22980f8d600.png',
  '/src/Graphics/Skins/bf3c388612a44910.png',
  '/src/Graphics/Skins/e82e7bebf56a58eb.png',
  '/src/Graphics/Skins/ef42ab9ffa3288bb.png',
  '/src/Graphics/Skins/f67871887324a68a.png',
  '/src/Graphics/Skins/fd241d40cbd99f15.png'
];

io.on('connection', (socket) => {
  const playerName = socket.handshake.query.name || `Player${Math.floor(Math.random() * 1000)}`;
  const noMonsters = socket.handshake.query.noMonsters === 'true';
  const requestedMapId = socket.handshake.query.mapId;
  const skinUrl = socket.handshake.query.skinUrl || AVAILABLE_SKINS[Math.floor(Math.random() * AVAILABLE_SKINS.length)];

  if (requestedMapId && MAPS[requestedMapId] && gameState.getPlayerCount() === 0) {
    console.log(`First player requested map: ${requestedMapId}. Switching.`);
    switchMap(requestedMapId);
  }

  console.log(`Player connected: ${playerName} (${socket.id})${noMonsters ? ' [No Monsters Mode]' : ''}`);

  // Assign team based on current counts for balance
  const players = gameState.getPlayers();
  const redCount = Object.values(players).filter(p => p.team === 'red').length;
  const blueCount = Object.values(players).filter(p => p.team === 'blue').length;
  const playerTeam = redCount <= blueCount ? 'red' : 'blue';

  // Filter spawn points by team if applicable
  let possibleSpawnPoints = currentMap.SPAWN_POINTS;
  const teamSpawns = currentMap.SPAWN_POINTS.filter(sp => sp.team === playerTeam);
  if (teamSpawns.length > 0) {
    possibleSpawnPoints = teamSpawns;
  }

  const spawnPoint = possibleSpawnPoints[Math.floor(Math.random() * possibleSpawnPoints.length)];
  const initialSpawn = { ...spawnPoint };
  const colorIndex = colorCounter++;

  const player = {
    id: socket.id,
    name: playerName,
    colorIndex: colorIndex,
    skinUrl: skinUrl,
    position: { ...initialSpawn },
    rotation: { x: 0, y: initialSpawn.rotY || 0 },
    velocity: { x: 0, y: 0, z: 0 },
    health: 100,
    weapon: 'pistol',
    weaponRarity: 'common',
    isAlive: true,
    lastShot: 0,
    kills: 0,
    deaths: 0,
    headshots: 0,
    xp: 0,
    level: 1,
    maxHealth: 100,
    coins: 0,
    killStreak: 0,
    lastKillTime: 0,
    noMonsters: noMonsters,
    team: playerTeam,
    inventory: [
      { type: 'pistol', rarity: 'common' },
      { type: 'smg', rarity: 'common' },
      { type: 'sniper', rarity: 'common' },
      { type: 'shotgun', rarity: 'common' },
      { type: 'rocket', rarity: 'common' },
      { type: 'raygun', rarity: 'common' },
      { type: 'katana', rarity: 'common' }
    ]
  };

  gameState.addPlayer(player);

  socket.emit('init', {
    id: socket.id,
    players: gameState.getPlayers(),
    weapons: WEAPONS,
    spawnPoints: currentMap.SPAWN_POINTS,
    jumpZones: currentMap.JUMP_ZONES,
    shopZone: currentMap.SHOP_ZONE,
    shopItems: SHOP_ITEMS,
    teleporters: currentMap.TELEPORTERS,
    scoreboard: getScoreboard(),
    monsters: noMonsters ? {} : Object.fromEntries(monsters),
    worldBoss: noMonsters ? null : worldBoss,
    bossTimer: noMonsters ? null : bossSpawnTimer,
    healthPickups: Object.fromEntries(healthPickups),
    noMonsters: noMonsters,
    mapId: currentMapId,
    team: player.team,
    payloadState: currentMapId === 'arena_3' ? payloadState : null,
    roundState: {
      phase: roundState.phase,
      timeRemaining: roundState.phase === 'playing' ? roundState.timeRemaining : roundState.intermissionTime
    }
  });

  socket.broadcast.emit('playerJoined', player);

  socket.on('playerUpdate', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    player.position = data.position;
    player.rotation = data.rotation;
    player.velocity = data.velocity;
    player.isCrouching = data.isCrouching || false;

    // Record for kill cam replay
    if (!playerReplayBuffers.has(socket.id)) {
      playerReplayBuffers.set(socket.id, { frames: [], events: [] });
    }
    const buffer = playerReplayBuffers.get(socket.id);
    buffer.frames.push({
      t: Date.now(),
      p: { x: data.position.x, y: data.position.y, z: data.position.z },
      r: { x: data.rotation.x, y: data.rotation.y },
      w: player.weapon,
      c: data.isCrouching || false
    });
    while (buffer.frames.length > REPLAY_BUFFER_SIZE) {
      buffer.frames.shift();
    }
    // Clean old events (keep last 5 seconds)
    const cutoff = Date.now() - 5000;
    buffer.events = buffer.events.filter(e => e.t > cutoff);
  });

  // Record shooting events for kill cam
  socket.on('playerShot', (data) => {
    const buffer = playerReplayBuffers.get(socket.id);
    if (buffer) {
      buffer.events.push({
        t: Date.now(),
        type: 'shot',
        weapon: data.weapon,
        origin: data.origin,
        direction: data.direction
      });
    }
  });

  socket.on('switchWeapon', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player) return;

    const weaponType = typeof data === 'string' ? data : data.type;
    const rarity = typeof data === 'string' ? 'common' : (data.rarity || 'common');

    if (!WEAPONS[weaponType]) return;

    const hasWeapon = player.inventory.some(w => w.type === weaponType && w.rarity === rarity);
    if (!hasWeapon && !(weaponType === 'pistol' && rarity === 'common')) return;

    player.weapon = weaponType;
    player.weaponRarity = rarity;
    io.emit('weaponSwitch', { playerId: socket.id, weapon: weaponType, rarity: rarity });
  });

  socket.on('buyItem', (itemId) => {
    const player = gameState.getPlayer(socket.id);
    if (!player) return;

    const item = SHOP_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (player.coins < item.price) {
      socket.emit('shopError', { message: 'Not enough coins' });
      return;
    }

    if (item.category === 'weapon') {
      const alreadyOwned = player.inventory.some(w => w.type === item.type && w.rarity === item.rarity);
      if (alreadyOwned) {
        socket.emit('shopError', { message: 'Already owned' });
        return;
      }

      player.coins -= item.price;
      player.inventory.push({ type: item.type, rarity: item.rarity });

      socket.emit('purchaseSuccess', {
        itemId: itemId,
        coins: player.coins,
        inventory: player.inventory,
        category: 'weapon'
      });
    } else if (item.category === 'ammo') {
      player.coins -= item.price;

      socket.emit('purchaseSuccess', {
        itemId: itemId,
        coins: player.coins,
        category: 'ammo',
        ammoType: item.type,
        ammoAmount: item.amount
      });
    }
  });

  socket.on('shootBoss', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive || !worldBoss || worldBoss.health <= 0) return;

    const weapon = WEAPONS[player.weapon];
    const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
    const isWeakSpot = data?.isWeakSpot || false;
    const weakSpotMult = isWeakSpot ? 2 : 1;
    const damage = Math.floor(weapon.damage * rarityMult * weakSpotMult);
    worldBoss.health -= damage;

    io.emit('bossHit', { health: worldBoss.health, maxHealth: worldBoss.maxHealth, damage, isWeakSpot, attackerId: socket.id });

    if (worldBoss.health <= 0) {
      const alivePlayers = Object.values(gameState.getPlayers()).filter(p => p.isAlive);

      alivePlayers.forEach(p => {
        p.xp += Math.floor(worldBoss.xpReward / alivePlayers.length);
        p.coins += Math.floor(worldBoss.coinReward / alivePlayers.length);

        const sock = io.sockets.sockets.get(p.id);
        if (sock) {
          sock.emit('xpGain', { xp: p.xp, total: Math.floor(worldBoss.xpReward / alivePlayers.length), level: p.level });
          sock.emit('coinGain', { coins: p.coins, gained: Math.floor(worldBoss.coinReward / alivePlayers.length) });
        }

        checkAndApplyLevelUp(p);
      });

      io.emit('bossDeath', { killerId: socket.id, killerName: player.name });
      worldBoss = null;
    }
  });

  socket.on('rocketExplosion', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    const weapon = WEAPONS.rocket;
    if (!weapon) return;

    const explosionPos = { x: data.x, y: data.y, z: data.z };
    const radius = data.radius || weapon.explosionRadius;
    const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
    const baseDamage = weapon.damage * rarityMult;

    io.emit('rocketExplosion', {
      x: explosionPos.x,
      y: explosionPos.y,
      z: explosionPos.z,
      radius,
      shooterId: socket.id
    });

    Object.values(gameState.getPlayers()).forEach(target => {
      if (target.id === socket.id || !target.isAlive || isInShopZone(target.position)) return;

      const dx = target.position.x - explosionPos.x;
      const dy = target.position.y - explosionPos.y;
      const dz = target.position.z - explosionPos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist <= radius) {
        const falloff = 1 - (dist / radius);
        const damage = Math.floor(baseDamage * falloff);

        if (damage > 0) {
          target.health -= damage;

          io.emit('playerHit', {
            targetId: target.id,
            damage,
            health: target.health,
            maxHealth: target.maxHealth,
            attackerId: socket.id,
            attackerPosition: explosionPos,
            isHeadshot: false,
            hitType: 'explosion'
          });

          if (target.health <= 0) {
            target.isAlive = false;
            target.deaths++;
            target.killStreak = 0;

            const killer = gameState.getPlayer(socket.id);
            if (killer && killer.id !== target.id) {
              killer.kills++;
            }

            const rocketBuffer = playerReplayBuffers.get(socket.id);
            const rocketVictimBuffer = playerReplayBuffers.get(target.id);
            io.emit('playerDeath', {
              playerId: target.id,
              killerId: socket.id,
              killerName: player.name,
              killerSkin: player.skin,
              victimName: target.name,
              victimSkin: target.skin,
              isHeadshot: false,
              weapon: 'rocket',
              killerReplay: rocketBuffer ? {
                frames: rocketBuffer.frames.slice(-90),
                events: rocketBuffer.events.slice(-30)
              } : null,
              victimReplay: rocketVictimBuffer ? {
                frames: rocketVictimBuffer.frames.slice(-90)
              } : null
            });

            io.emit('scoreUpdate', getScoreboard());
            setTimeout(() => respawnPlayer(target), 3000);
          }
        }
      }
    });

    monsters.forEach(monster => {
      if (monster.health <= 0) return;

      const dx = monster.position.x - explosionPos.x;
      const dy = monster.position.y - explosionPos.y;
      const dz = monster.position.z - explosionPos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist <= radius) {
        const falloff = 1 - (dist / radius);
        const damage = Math.floor(baseDamage * falloff);

        if (damage > 0) {
          monster.health -= damage;
          io.emit('monsterHit', { id: monster.id, health: monster.health, maxHealth: monster.maxHealth, damage, attackerId: socket.id });

          if (monster.health <= 0) {
            player.xp += monster.xpReward;
            player.coins += monster.coinReward;

            socket.emit('xpGain', { xp: player.xp, total: monster.xpReward, level: player.level });
            socket.emit('coinGain', { coins: player.coins, gained: monster.coinReward });

            checkAndApplyLevelUp(player, socket);

            io.emit('monsterDeath', { id: monster.id, killerId: socket.id });

            setTimeout(() => respawnMonster(monster), 30000);
          }
        }
      }
    });

    if (worldBoss && worldBoss.health > 0) {
      const dx = worldBoss.position.x - explosionPos.x;
      const dy = worldBoss.position.y - explosionPos.y;
      const dz = worldBoss.position.z - explosionPos.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

      if (dist <= radius + 5) {
        const falloff = Math.max(0.3, 1 - (dist / (radius + 5)));
        const damage = Math.floor(baseDamage * falloff);

        worldBoss.health -= damage;
        io.emit('bossHit', { health: worldBoss.health, maxHealth: worldBoss.maxHealth, damage, isWeakSpot: false, attackerId: socket.id });

        if (worldBoss.health <= 0) {
          const alivePlayers = Object.values(gameState.getPlayers()).filter(p => p.isAlive);

          alivePlayers.forEach(p => {
            p.xp += Math.floor(worldBoss.xpReward / alivePlayers.length);
            p.coins += Math.floor(worldBoss.coinReward / alivePlayers.length);

            const sock = io.sockets.sockets.get(p.id);
            if (sock) {
              sock.emit('xpGain', { xp: p.xp, total: Math.floor(worldBoss.xpReward / alivePlayers.length), level: p.level });
              sock.emit('coinGain', { coins: p.coins, gained: Math.floor(worldBoss.coinReward / alivePlayers.length) });
            }

            checkAndApplyLevelUp(p);
          });

          io.emit('bossDeath', { killerId: socket.id, killerName: player.name });
          worldBoss = null;
        }
      }
    }
  });

  // Raygun beam synchronization
  socket.on('raygunStart', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    socket.broadcast.emit('raygunStart', {
      playerId: socket.id,
      position: player.position
    });
  });

  socket.on('raygunStop', () => {
    socket.broadcast.emit('raygunStop', {
      playerId: socket.id
    });
  });

  socket.on('castSpell', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    const origin = data.origin || { x: player.position.x, y: player.position.y + 1.5, z: player.position.z };
    const target = data.target;

    socket.broadcast.emit('spellCast', {
      playerId: socket.id,
      origin: origin,
      target: target
    });

    createAOEZone(socket.id, target);
  });

  socket.on('shootMonster', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    const monster = monsters.get(data.monsterId);
    if (!monster || monster.health <= 0) return;

    const weapon = WEAPONS[player.weapon];
    const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
    const pelletHits = data.pelletHits || 1;
    const damage = Math.floor(weapon.damage * rarityMult * pelletHits);
    monster.health -= damage;

    io.emit('monsterHit', { id: monster.id, health: monster.health, maxHealth: monster.maxHealth, damage, attackerId: socket.id });

    if (monster.health <= 0) {
      player.xp += monster.xpReward;

      const coinReward = 10 + Math.floor(Math.random() * 10);
      player.coins += coinReward;

      socket.emit('xpGain', { xp: player.xp, total: monster.xpReward, level: player.level });
      socket.emit('coinGain', { coins: player.coins, gained: coinReward });

      checkAndApplyLevelUp(player, socket);

      io.emit('monsterDeath', { id: monster.id, killerId: socket.id });

      setTimeout(() => respawnMonster(monster), 30000);
    }
  });

  socket.on('shoot', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    const weapon = WEAPONS[player.weapon];
    const now = Date.now();

    // Add tolerance for network latency (50ms buffer)
    const fireRateTolerance = Math.max(weapon.fireRate - 50, weapon.fireRate * 0.8);
    if (now - player.lastShot < fireRateTolerance) return;
    player.lastShot = now;

    io.emit('playerShot', {
      playerId: socket.id,
      origin: data.origin,
      direction: data.direction,
      weapon: player.weapon
    });

    // Broadcast rocket projectile to other players
    if (data.isRocket) {
      socket.broadcast.emit('rocketFired', {
        playerId: socket.id,
        origin: data.origin,
        direction: data.direction
      });
    }

    if (data.hitPlayerId) {
      const target = gameState.getPlayer(data.hitPlayerId);
      if (target && target.isAlive && !isInShopZone(target.position) && !isInShopZone(player.position)) {
        const pelletHits = data.pelletHits || 1;
        const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
        const baseDamage = data.isHeadshot ? weapon.damage * 2 : weapon.damage;
        const damage = Math.floor(baseDamage * rarityMult * pelletHits);
        target.health -= damage;

        io.emit('playerHit', {
          targetId: data.hitPlayerId,
          damage: damage,
          health: target.health,
          maxHealth: target.maxHealth,
          attackerId: socket.id,
          attackerPosition: player.position,
          isHeadshot: data.isHeadshot
        });

        if (target.health <= 0) {
          target.isAlive = false;
          target.deaths++;
          target.killStreak = 0;

          const killer = gameState.getPlayer(socket.id);
          if (killer) {
            killer.kills++;
            if (data.isHeadshot) killer.headshots++;

            const now = Date.now();
            if (now - killer.lastKillTime < 4000) {
              killer.killStreak++;
            } else {
              killer.killStreak = 1;
            }
            killer.lastKillTime = now;

            if (data.isHeadshot) {
              io.emit('serverAlert', {
                type: 'headshot',
                message: `${killer.name} a fait un HEADSHOT sur ${target.name}!`,
                killerName: killer.name,
                victimName: target.name
              });
            }

            if (killer.killStreak === 2) {
              io.emit('serverAlert', {
                type: 'doublekill',
                message: `DOUBLE KILL! ${killer.name}`,
                killerName: killer.name,
                streak: 2
              });
            } else if (killer.killStreak === 3) {
              io.emit('serverAlert', {
                type: 'triplekill',
                message: `TRIPLE KILL! ${killer.name}`,
                killerName: killer.name,
                streak: 3
              });
            } else if (killer.killStreak === 4) {
              io.emit('serverAlert', {
                type: 'ultrakill',
                message: `ULTRA KILL! ${killer.name}`,
                killerName: killer.name,
                streak: 4
              });
            } else if (killer.killStreak >= 5) {
              io.emit('serverAlert', {
                type: 'monsterkill',
                message: `M-M-M-MONSTER KILL! ${killer.name}`,
                killerName: killer.name,
                streak: killer.killStreak
              });
            }
          }

          const killerPlayer = gameState.getPlayer(socket.id);
          const killerBuffer = playerReplayBuffers.get(socket.id);
          const victimBuffer = playerReplayBuffers.get(data.hitPlayerId);
          // Immediate death broadcast for kill feed/logic
          io.emit('playerDeath', {
            playerId: data.hitPlayerId,
            killerId: socket.id,
            killerName: killerPlayer?.name || 'Unknown',
            victimName: target.name || 'Unknown',
            isHeadshot: data.isHeadshot,
            weapon: killerPlayer?.weapon || 'pistol'
          });

          // Delayed detailed kill cam data for the victim only
          const victimSocketId = data.hitPlayerId;
          const killerId = socket.id;
          const weapon = killerPlayer?.weapon || 'pistol';
          const killerSkin = killerPlayer?.skinUrl;
          const victimSkin = target.skinUrl;
          const killerName = killerPlayer?.name || 'Unknown';
          const isHeadshot = data.isHeadshot;

          setTimeout(() => {
            const killerBuffer = playerReplayBuffers.get(killerId);
            const victimBuffer = playerReplayBuffers.get(victimSocketId);
            const victimSocket = io.sockets.sockets.get(victimSocketId);

            if (victimSocket) {
              victimSocket.emit('killCamData', {
                killerId,
                killerName,
                killerSkin,
                victimSkin,
                weapon,
                isHeadshot,
                killerReplay: killerBuffer && killerBuffer.frames.length >= 2 ? {
                  frames: killerBuffer.frames.slice(-500),
                  events: killerBuffer.events.slice(-120)
                } : null,
                victimReplay: victimBuffer && victimBuffer.frames.length >= 2 ? {
                  frames: victimBuffer.frames.slice(-500)
                } : null
              });
            }
          }, 1500);

          io.emit('scoreUpdate', getScoreboard());

          setTimeout(() => {
            respawnPlayer(target);
          }, 3000);
        }
      }
    }
  });

  socket.on('meleeAttack', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    const weapon = WEAPONS.katana;
    const now = Date.now();

    // Add tolerance for network latency
    const fireRateTolerance = Math.max(weapon.fireRate - 100, weapon.fireRate * 0.7);
    if (now - player.lastShot < fireRateTolerance) return;
    player.lastShot = now;

    io.emit('playerMelee', { playerId: socket.id });

    // Check for player hits
    if (data.hitPlayerId) {
      const target = gameState.getPlayer(data.hitPlayerId);
      if (target && target.isAlive && !isInShopZone(target.position) && !isInShopZone(player.position)) {
        const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
        const damage = Math.floor(weapon.damage * rarityMult);
        target.health -= damage;

        io.emit('playerHit', {
          targetId: data.hitPlayerId,
          damage: damage,
          health: target.health,
          maxHealth: target.maxHealth,
          attackerId: socket.id,
          attackerPosition: player.position,
          isHeadshot: false,
          hitType: 'melee'
        });

        if (target.health <= 0) {
          target.isAlive = false;
          target.deaths++;
          target.killStreak = 0;

          const killer = gameState.getPlayer(socket.id);
          if (killer) {
            killer.kills++;
            killer.xp += 50;
            killer.coins += 25;
            killer.killStreak++;

            checkAndApplyLevelUp(killer, socket);
            socket.emit('xpGain', { xp: killer.xp, total: 50, level: killer.level });
            socket.emit('coinGain', { coins: killer.coins, gained: 25 });
          }

          const katanaBuffer = playerReplayBuffers.get(socket.id);
          const katanaVictimBuffer = playerReplayBuffers.get(data.hitPlayerId);
          // Immediate death broadcast
          io.emit('playerDeath', {
            playerId: data.hitPlayerId,
            killerId: socket.id,
            killerName: killer?.name || 'Unknown',
            victimName: target.name || 'Unknown',
            isHeadshot: false,
            weapon: 'katana'
          });

          const victimSocketId = data.hitPlayerId;
          const currentKillerId = socket.id;
          const killerName = killer?.name || 'Unknown';
          const killerSkin = killer?.skinUrl;
          const victimSkin = target.skinUrl;

          setTimeout(() => {
            const katanaBuffer = playerReplayBuffers.get(currentKillerId);
            const katanaVictimBuffer = playerReplayBuffers.get(victimSocketId);
            const victimSocket = io.sockets.sockets.get(victimSocketId);

            if (victimSocket) {
              victimSocket.emit('killCamData', {
                killerId: currentKillerId,
                killerName,
                killerSkin,
                victimSkin,
                weapon: 'katana',
                isHeadshot: false,
                killerReplay: katanaBuffer && katanaBuffer.frames.length >= 2 ? {
                  frames: katanaBuffer.frames.slice(-500),
                  events: katanaBuffer.events.slice(-120)
                } : null,
                victimReplay: katanaVictimBuffer && katanaVictimBuffer.frames.length >= 2 ? {
                  frames: katanaVictimBuffer.frames.slice(-500)
                } : null
              });
            }
          }, 1500);

          io.emit('scoreUpdate', getScoreboard());
          setTimeout(() => respawnPlayer(target), 3000);
        }
      }
    }

    // Check for monster hits
    if (data.hitMonsterId) {
      const monster = monsters.get(data.hitMonsterId);
      if (monster && monster.health > 0) {
        const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
        const damage = Math.floor(weapon.damage * rarityMult);
        monster.health -= damage;

        io.emit('monsterHit', { id: monster.id, health: monster.health, maxHealth: monster.maxHealth, damage, attackerId: socket.id });

        if (monster.health <= 0) {
          player.xp += monster.xpReward;
          player.coins += monster.coinReward;

          socket.emit('xpGain', { xp: player.xp, total: monster.xpReward, level: player.level });
          socket.emit('coinGain', { coins: player.coins, gained: monster.coinReward });

          checkAndApplyLevelUp(player, socket);
          io.emit('monsterDeath', { id: monster.id, killerId: socket.id });
          setTimeout(() => respawnMonster(monster), 30000);
        }
      }
    }

    // Check for boss hits
    if (data.hitBoss && worldBoss && worldBoss.health > 0) {
      const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
      const damage = Math.floor(weapon.damage * rarityMult);
      worldBoss.health -= damage;

      io.emit('bossHit', { health: worldBoss.health, maxHealth: worldBoss.maxHealth, damage, isWeakSpot: false, attackerId: socket.id });

      if (worldBoss.health <= 0) {
        const alivePlayers = Object.values(gameState.getPlayers()).filter(p => p.isAlive);
        alivePlayers.forEach(p => {
          p.xp += worldBoss.xpReward;
          p.coins += worldBoss.coinReward;
          const playerSocket = io.sockets.sockets.get(p.id);
          if (playerSocket) {
            playerSocket.emit('xpGain', { xp: p.xp, total: worldBoss.xpReward, level: p.level });
            playerSocket.emit('coinGain', { coins: p.coins, gained: worldBoss.coinReward });
            checkAndApplyLevelUp(p, playerSocket);
          }
        });

        io.emit('bossDeath', { killerId: socket.id, killerName: player.name });
        worldBoss = null;
      }
    }
  });

  socket.on('burnDamage', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;

    player.health -= data.damage;

    if (player.health <= 0) {
      player.isAlive = false;
      player.deaths++;
      io.emit('playerDeath', {
        playerId: socket.id,
        killerId: 'world_boss',
        killerName: 'Fire',
        victimName: player.name,
        isHeadshot: false,
        weapon: 'fire'
      });
      setTimeout(() => respawnPlayer(player), 3000);
    }
  });

  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    gameState.removePlayer(socket.id);
    playerReplayBuffers.delete(socket.id);
    io.emit('playerLeft', socket.id);
  });
});

function getScoreboard() {
  const players = gameState.getPlayers();
  return Object.values(players).map(p => ({
    id: p.id,
    name: p.name,
    kills: p.kills,
    deaths: p.deaths,
    headshots: p.headshots
  })).sort((a, b) => b.kills - a.kills);
}

setInterval(() => {
  const allPlayers = gameState.getPlayers();
  const monstersData = Object.fromEntries(monsters);
  const timestamp = Date.now();

  io.sockets.sockets.forEach((socket) => {
    const player = allPlayers[socket.id];
    const hideMonsters = player && player.noMonsters;

    socket.emit('gameState', {
      players: allPlayers,
      monsters: hideMonsters ? {} : monstersData,
      worldBoss: hideMonsters ? null : worldBoss,
      bossTimer: hideMonsters ? null : (worldBoss ? null : bossSpawnTimer),
      airdrop: activeAirdrop,
      airdropTimer: activeAirdrop ? null : airdropTimer,
      timestamp: timestamp,
      roundPhase: roundState.phase,
      mapId: currentMapId,
      payloadState: currentMapId === 'arena_3' ? payloadState : null
    });
  });
}, 1000 / TICK_RATE);

function updatePayloads() {
  if (currentMapId !== 'arena_3' || !currentMap.PAYLOAD_PATHS) return;

  const players = Object.values(gameState.getPlayers());
  const PROXIMITY = 12;
  const MOVE_SPEED = 0.0005; // Adjust for track length

  ['red', 'blue'].forEach(team => {
    const state = payloadState[team];
    if (state.progress >= 1) return;

    const path = currentMap.PAYLOAD_PATHS[team];
    const teamPlayersNearby = players.filter(p => p.team === team && p.isAlive &&
      Math.sqrt(Math.pow(p.position.x - state.position.x, 2) + Math.pow(p.position.z - state.position.z, 2)) < PROXIMITY);

    if (teamPlayersNearby.length > 0) {
      state.progress = Math.min(1, state.progress + MOVE_SPEED * teamPlayersNearby.length);

      // Interpolate position
      const segmentCount = path.length - 1;
      const index = Math.min(segmentCount - 1, Math.floor(state.progress * segmentCount));
      const t = (state.progress * segmentCount) % 1;

      const p1 = path[index];
      const p2 = path[index + 1];

      state.position = {
        x: p1.x + (p2.x - p1.x) * t,
        y: p1.y + (p2.y - p1.y) * t,
        z: p1.z + (p2.z - p1.z) * t
      };

      if (state.progress >= 1) {
        io.emit('adminMessage', { message: `TEAM ${team.toUpperCase()} HAS WON THE RACE!`, type: 'victory' });
        setTimeout(() => switchMap(currentMapId), 5000); // Reset map
      }
    }
  });
}

setInterval(updatePayloads, 16);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`MMOFPS Server running on port ${PORT}`);
  console.log(`LAN: http://192.168.1.159:${PORT}`);
});

