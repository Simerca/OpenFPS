import { createServer } from 'http';
import { Server } from 'socket.io';
import { GameState } from './GameState.js';
import { WEAPONS, SPAWN_POINTS, JUMP_ZONES, SHOP_ZONE, SHOP_ITEMS, WEAPON_RARITIES, TELEPORTERS } from './constants.js';

const PORT = 3001;
const TICK_RATE = 60;

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const gameState = new GameState();
const monsters = new Map();
let monsterIdCounter = 0;

let worldBoss = null;
let bossSpawnTimer = 120;
const BOSS_SPAWN_INTERVAL = 180;
const BOSS_WARNING_TIME = 30;

function spawnMonsters() {
  const spawnPositions = [
    { x: 35, z: 35 }, { x: -35, z: 35 }, { x: 35, z: -35 }, { x: -35, z: -35 },
    { x: 0, z: 40 }, { x: 0, z: -40 }, { x: 40, z: 0 }, { x: -40, z: 0 },
    { x: 20, z: 20 }, { x: -20, z: 20 }, { x: 20, z: -20 }, { x: -20, z: -20 }
  ];
  
  spawnPositions.forEach(pos => {
    const id = `monster_${monsterIdCounter++}`;
    monsters.set(id, {
      id,
      position: { x: pos.x, y: 0, z: pos.z },
      rotation: Math.random() * Math.PI * 2,
      health: 50,
      maxHealth: 50,
      speed: 4,
      target: null,
      state: 'patrol',
      patrolCenter: { x: pos.x, z: pos.z },
      patrolAngle: Math.random() * Math.PI * 2,
      xpReward: 25
    });
  });
}

function updateMonsters() {
  const players = gameState.getPlayers();
  const playerList = Object.values(players).filter(p => p.isAlive);
  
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
      const canAttack = nearestDist <= 2 && Math.abs(dy) < 2;
      
      if (nearestDist > 2) {
        const speed = monster.speed * 0.016;
        monster.position.x += Math.sin(monster.rotation) * speed;
        monster.position.z += Math.cos(monster.rotation) * speed;
      } else if (canAttack) {
        if (!monster.lastAttack || Date.now() - monster.lastAttack > 1000) {
          monster.lastAttack = Date.now();
          nearestPlayer.health -= 10;
          io.emit('playerHit', {
            targetId: nearestPlayer.id,
            damage: 10,
            health: nearestPlayer.health,
            attackerId: monster.id,
            isHeadshot: false
          });
          
          if (nearestPlayer.health <= 0) {
            nearestPlayer.isAlive = false;
            nearestPlayer.deaths++;
            io.emit('playerDeath', {
              playerId: nearestPlayer.id,
              killerId: monster.id,
              killerName: 'Monster',
              victimName: nearestPlayer.name,
              isHeadshot: false
            });
            setTimeout(() => respawnPlayer(nearestPlayer), 3000);
          }
        }
      }
    } else {
      monster.state = 'patrol';
      monster.target = null;
      
      monster.patrolAngle += 0.01;
      const patrolRadius = 8;
      const targetX = monster.patrolCenter.x + Math.cos(monster.patrolAngle) * patrolRadius;
      const targetZ = monster.patrolCenter.z + Math.sin(monster.patrolAngle) * patrolRadius;
      
      const dx = targetX - monster.position.x;
      const dz = targetZ - monster.position.z;
      monster.rotation = Math.atan2(dx, dz);
      
      const speed = monster.speed * 0.5 * 0.016;
      monster.position.x += Math.sin(monster.rotation) * speed;
      monster.position.z += Math.cos(monster.rotation) * speed;
    }
  });
}

function respawnMonster(monster) {
  monster.health = monster.maxHealth;
  monster.position.x = monster.patrolCenter.x;
  monster.position.z = monster.patrolCenter.z;
  monster.state = 'patrol';
  io.emit('monsterRespawn', { id: monster.id, position: monster.position, health: monster.health });
}

spawnMonsters();
setInterval(updateMonsters, 16);
setInterval(updateBossTimer, 1000);
setInterval(updateBoss, 16);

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
  
  const players = gameState.getPlayers();
  const playerList = Object.values(players).filter(p => p.isAlive);
  
  let nearestPlayer = null;
  let nearestDist = 30;
  
  playerList.forEach(player => {
    const dx = player.position.x - worldBoss.position.x;
    const dy = player.position.y - worldBoss.position.y;
    const dz = player.position.z - worldBoss.position.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    
    if (dist < nearestDist && Math.abs(dy) < 5) {
      nearestDist = dist;
      nearestPlayer = player;
    }
  });
  
  if (nearestPlayer) {
    worldBoss.state = 'chase';
    worldBoss.target = nearestPlayer.id;
    
    const dx = nearestPlayer.position.x - worldBoss.position.x;
    const dz = nearestPlayer.position.z - worldBoss.position.z;
    worldBoss.rotation = Math.atan2(dx, dz);
    
    const dy = nearestPlayer.position.y - worldBoss.position.y;
    const canAttack = nearestDist <= 4 && Math.abs(dy) < 3;
    
    if (nearestDist > 4) {
      const speed = worldBoss.speed * 0.016;
      worldBoss.position.x += Math.sin(worldBoss.rotation) * speed;
      worldBoss.position.z += Math.cos(worldBoss.rotation) * speed;
    } else if (canAttack) {
      if (!worldBoss.lastAttack || Date.now() - worldBoss.lastAttack > 1500) {
        worldBoss.lastAttack = Date.now();
        nearestPlayer.health -= worldBoss.damage;
        
        io.emit('playerHit', {
          targetId: nearestPlayer.id,
          damage: worldBoss.damage,
          health: nearestPlayer.health,
          maxHealth: nearestPlayer.maxHealth,
          attackerId: worldBoss.id,
          isHeadshot: false
        });
        
        if (nearestPlayer.health <= 0) {
          nearestPlayer.isAlive = false;
          nearestPlayer.deaths++;
          io.emit('playerDeath', {
            playerId: nearestPlayer.id,
            killerId: worldBoss.id,
            killerName: 'World Boss',
            victimName: nearestPlayer.name,
            isHeadshot: false
          });
          setTimeout(() => respawnPlayer(nearestPlayer), 3000);
        }
      }
    }
  } else {
    worldBoss.state = 'idle';
    worldBoss.target = null;
  }
}

let colorCounter = 0;

io.on('connection', (socket) => {
  const playerName = socket.handshake.query.name || `Player${Math.floor(Math.random() * 1000)}`;
  console.log(`Player connected: ${playerName} (${socket.id})`);
  
  const spawnPoint = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
  const colorIndex = colorCounter++;
  
  const player = {
    id: socket.id,
    name: playerName,
    colorIndex: colorIndex,
    position: { ...spawnPoint },
    rotation: { x: 0, y: 0 },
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
    inventory: [
      { type: 'pistol', rarity: 'common' },
      { type: 'smg', rarity: 'common' },
      { type: 'sniper', rarity: 'common' }
    ]
  };
  
  gameState.addPlayer(player);
  
  socket.emit('init', {
    id: socket.id,
    players: gameState.getPlayers(),
    weapons: WEAPONS,
    spawnPoints: SPAWN_POINTS,
    jumpZones: JUMP_ZONES,
    shopZone: SHOP_ZONE,
    shopItems: SHOP_ITEMS,
    teleporters: TELEPORTERS,
    scoreboard: getScoreboard(),
    monsters: Object.fromEntries(monsters),
    worldBoss: worldBoss,
    bossTimer: bossSpawnTimer
  });
  
  socket.broadcast.emit('playerJoined', player);
  
  socket.on('playerUpdate', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;
    
    player.position = data.position;
    player.rotation = data.rotation;
    player.velocity = data.velocity;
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
  
  socket.on('shootBoss', () => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive || !worldBoss || worldBoss.health <= 0) return;
    
    const weapon = WEAPONS[player.weapon];
    const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
    const damage = Math.floor(weapon.damage * rarityMult);
    worldBoss.health -= damage;
    
    io.emit('bossHit', { health: worldBoss.health, maxHealth: worldBoss.maxHealth, damage });
    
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
      });
      
      io.emit('bossDeath', { killerId: socket.id, killerName: player.name });
      worldBoss = null;
    }
  });

  socket.on('shootMonster', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;
    
    const monster = monsters.get(data.monsterId);
    if (!monster || monster.health <= 0) return;
    
    const weapon = WEAPONS[player.weapon];
    const rarityMult = player.weaponRarity === 'legendary' ? 1.5 : player.weaponRarity === 'rare' ? 1.25 : 1;
    monster.health -= Math.floor(weapon.damage * rarityMult);
    
    io.emit('monsterHit', { id: monster.id, health: monster.health, maxHealth: monster.maxHealth, damage: weapon.damage });
    
    if (monster.health <= 0) {
      player.xp += monster.xpReward;
      
      const coinReward = 10 + Math.floor(Math.random() * 10);
      player.coins += coinReward;
      
      const xpForLevel = player.level * 100;
      if (player.xp >= xpForLevel) {
        player.xp -= xpForLevel;
        player.level++;
        player.maxHealth = 100 + (player.level - 1) * 20;
        player.health = Math.min(player.health + 20, player.maxHealth);
        
        socket.emit('levelUp', { 
          level: player.level, 
          maxHealth: player.maxHealth,
          health: player.health
        });
      }
      
      socket.emit('xpGain', { xp: player.xp, total: monster.xpReward, level: player.level });
      socket.emit('coinGain', { coins: player.coins, gained: coinReward });
      io.emit('monsterDeath', { id: monster.id, killerId: socket.id });
      
      setTimeout(() => respawnMonster(monster), 10000);
    }
  });

  socket.on('shoot', (data) => {
    const player = gameState.getPlayer(socket.id);
    if (!player || !player.isAlive) return;
    
    const weapon = WEAPONS[player.weapon];
    const now = Date.now();
    
    if (now - player.lastShot < weapon.fireRate) return;
    player.lastShot = now;
    
    io.emit('playerShot', {
      playerId: socket.id,
      origin: data.origin,
      direction: data.direction,
      weapon: player.weapon
    });
    
    if (data.hitPlayerId) {
      const target = gameState.getPlayer(data.hitPlayerId);
      if (target && target.isAlive) {
        const damage = data.isHeadshot ? weapon.damage * 2 : weapon.damage;
        target.health -= damage;
        
        io.emit('playerHit', {
          targetId: data.hitPlayerId,
          damage: data.isHeadshot ? weapon.damage * 2 : weapon.damage,
          health: target.health,
          maxHealth: target.maxHealth,
          attackerId: socket.id,
          isHeadshot: data.isHeadshot
        });
        
        if (target.health <= 0) {
          target.isAlive = false;
          target.deaths++;
          
          const killer = gameState.getPlayer(socket.id);
          if (killer) {
            killer.kills++;
            if (data.isHeadshot) killer.headshots++;
          }
          
          const killerPlayer = gameState.getPlayer(socket.id);
          io.emit('playerDeath', {
            playerId: data.hitPlayerId,
            killerId: socket.id,
            killerName: killerPlayer?.name || 'Unknown',
            victimName: target.name || 'Unknown',
            isHeadshot: data.isHeadshot
          });
          
          io.emit('scoreUpdate', getScoreboard());
          
          setTimeout(() => {
            respawnPlayer(target);
          }, 3000);
        }
      }
    }
  });
  
  socket.on('disconnect', () => {
    console.log(`Player disconnected: ${socket.id}`);
    gameState.removePlayer(socket.id);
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

function respawnPlayer(player) {
  const spawnPoint = SPAWN_POINTS[Math.floor(Math.random() * SPAWN_POINTS.length)];
  player.position = { ...spawnPoint };
  player.health = player.maxHealth;
  player.isAlive = true;
  player.weapon = 'pistol';
  
  io.emit('playerRespawn', {
    playerId: player.id,
    position: player.position,
    health: player.health
  });
}

setInterval(() => {
  io.emit('gameState', {
    players: gameState.getPlayers(),
    monsters: Object.fromEntries(monsters),
    worldBoss: worldBoss,
    bossTimer: worldBoss ? null : bossSpawnTimer,
    timestamp: Date.now()
  });
}, 1000 / TICK_RATE);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`MMOFPS Server running on port ${PORT}`);
  console.log(`LAN: http://192.168.1.159:${PORT}`);
});

