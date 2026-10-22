import { io } from 'socket.io-client';

export class Network {
  constructor(game) {
    this.game = game;
    this.socket = null;
    this.connected = false;
  }

  connect(playerName, noMonsters = false, mapId = 'arena_1', skinUrl = null) {
    return new Promise((resolve, reject) => {
      const serverUrl = window.location.hostname === 'localhost'
        ? 'http://localhost:3001'
        : `http://${window.location.hostname}:3001`;

      this.socket = io(serverUrl, {
        transports: ['websocket'],
        query: {
          name: playerName,
          noMonsters: noMonsters ? 'true' : 'false',
          mapId: mapId,
          skinUrl: skinUrl || ''
        }
      });

      this.socket.on('connect', () => {
        console.log('Connected to server');
        this.connected = true;
        resolve();
      });

      this.socket.on('connect_error', (err) => {
        console.error('Connection error:', err);
        reject(err);
      });

      this.socket.on('init', (data) => {
        this.game.onPlayerInit(data);
      });

      this.socket.on('playerJoined', (player) => {
        this.game.addRemotePlayer(player);
        this.game.hud.updatePlayerCount(this.game.remotePlayers.size + 1);
      });

      this.socket.on('playerLeft', (playerId) => {
        this.game.removeRemotePlayer(playerId);
      });

      this.socket.on('gameState', (state) => {
        Object.entries(state.players).forEach(([id, data]) => {
          if (id !== this.game.player?.id) {
            if (!this.game.remotePlayers.has(id) && !this.game.pendingRemotePlayers?.has(id)) {
              this.game.addRemotePlayer(data);
            } else if (this.game.remotePlayers.has(id)) {
              this.game.updateRemotePlayer(id, data);
            }
          }
        });

        if (state.monsters) {
          Object.entries(state.monsters).forEach(([id, data]) => {
            this.game.updateMonster(id, data);
          });
        }

        this.game.updateBoss(state.worldBoss);

        if (state.bossTimer !== null && state.bossTimer !== undefined) {
          this.game.hud.updateBossTimer(state.bossTimer);
        } else if (state.worldBoss) {
          this.game.hud.updateBossTimer(null);
        }

        if (state.payloadState) {
          this.game.updatePayloads(state.payloadState);
        }
      });

      this.socket.on('monsterHit', (data) => {
        this.game.onMonsterHit(data);
      });

      this.socket.on('monsterDeath', (data) => {
        this.game.onMonsterDeath(data);
      });

      this.socket.on('monsterRespawn', (data) => {
        this.game.onMonsterRespawn(data);
      });

      this.socket.on('healthPickup', (data) => {
        this.game.onHealthPickup(data);
      });

      this.socket.on('pickupCollected', (data) => {
        this.game.onPickupCollected(data);
      });

      this.socket.on('pickupRespawn', (data) => {
        this.game.onPickupRespawn(data);
      });

      this.socket.on('bossSpawn', (data) => {
        this.game.onBossSpawn(data);
      });

      this.socket.on('bossHit', (data) => {
        this.game.onBossHit(data);
      });

      this.socket.on('bossDeath', (data) => {
        this.game.onBossDeath(data);
      });

      this.socket.on('bossWarning', (data) => {
        this.game.onBossWarning(data);
      });

      this.socket.on('adminMessage', (data) => {
        this.game.onAdminMessage(data);
      });

      this.socket.on('serverAlert', (data) => {
        this.game.onServerAlert(data);
      });

      this.socket.on('spellCast', (data) => {
        this.game.onRemoteSpell(data);
      });

      this.socket.on('spellDamage', (data) => {
        this.game.onSpellDamage(data);
      });

      this.socket.on('bossFireball', (data) => {
        this.game.onBossFireball(data);
      });

      this.socket.on('bossAnimation', (data) => {
        this.game.onBossAnimation(data);
      });

      this.socket.on('xpGain', (data) => {
        this.game.onXpGain(data);
      });

      this.socket.on('levelUp', (data) => {
        this.game.onLevelUp(data);
      });

      this.socket.on('weaponSwitch', (data) => {
        if (data.playerId !== this.game.player?.id) {
          this.game.onRemoteWeaponSwitch(data);
        }
      });

      this.socket.on('playerShot', (data) => {
        this.game.onPlayerShot(data);
      });

      this.socket.on('playerMelee', (data) => {
        this.game.onPlayerMelee(data);
      });

      this.socket.on('rocketExplosion', (data) => {
        this.game.onRocketExplosion(data);
      });

      this.socket.on('rocketFired', (data) => {
        this.game.onRemoteRocketFired(data);
      });

      this.socket.on('raygunStart', (data) => {
        this.game.onRemoteRaygunStart(data);
      });

      this.socket.on('raygunStop', (data) => {
        this.game.onRemoteRaygunStop(data);
      });

      this.socket.on('playerHit', (data) => {
        this.game.onPlayerHit(data);
      });

      this.socket.on('playerDeath', (data) => {
        this.game.onPlayerDeath(data);
      });

      this.socket.on('killCamData', (data) => {
        this.game.startKillCam(data);
      });

      this.socket.on('playerRespawn', (data) => {
        this.game.onPlayerRespawn(data);
      });

      this.socket.on('scoreUpdate', (data) => {
        this.game.onScoreUpdate(data);
      });

      this.socket.on('coinGain', (data) => {
        this.game.onCoinGain(data);
      });

      this.socket.on('purchaseSuccess', (data) => {
        this.game.onPurchaseSuccess(data);
      });

      this.socket.on('shopError', (data) => {
        this.game.onShopError(data);
      });

      this.socket.on('airdropWarning', (data) => {
        this.game.onAirdropWarning(data);
      });

      this.socket.on('airdropSpawn', (data) => {
        this.game.onAirdropSpawn(data);
      });

      this.socket.on('airdropUpdate', (data) => {
        this.game.onAirdropUpdate(data);
      });

      this.socket.on('airdropLanded', (data) => {
        this.game.onAirdropLanded(data);
      });

      this.socket.on('airdropCollected', (data) => {
        this.game.onAirdropCollected(data);
      });

      this.socket.on('airdropExpired', (data) => {
        this.game.onAirdropExpired(data);
      });

      this.socket.on('roundTimer', (data) => {
        this.game.onRoundTimer(data);
      });

      this.socket.on('roundEnd', (data) => {
        this.game.onRoundEnd(data);
      });

      this.socket.on('roundStart', (data) => {
        this.game.onRoundStart(data);
      });

      this.socket.on('mapChange', (data) => {
        this.game.onMapChange(data.mapId);
      });

      this.socket.on('disconnect', () => {
        console.log('Disconnected from server');
        this.connected = false;
      });
    });
  }

  sendPlayerUpdate(data) {
    if (this.connected) {
      this.socket.emit('playerUpdate', data);
    }
  }

  sendShoot(data) {
    if (this.connected) {
      this.socket.emit('shoot', data);
    }
  }

  sendWeaponSwitch(weapon) {
    if (this.connected) {
      this.socket.emit('switchWeapon', weapon);
    }
  }

  sendShootMonster(monsterId, pelletHits = 1) {
    if (this.connected) {
      this.socket.emit('shootMonster', { monsterId, pelletHits });
    }
  }

  sendBuyItem(itemId) {
    if (this.connected) {
      this.socket.emit('buyItem', itemId);
    }
  }

  sendShootBoss(isWeakSpot = false) {
    if (this.connected) {
      this.socket.emit('shootBoss', { isWeakSpot });
    }
  }

  sendMeleeAttack(data) {
    if (this.connected) {
      this.socket.emit('meleeAttack', data);
    }
  }

  sendRocketExplosion(data) {
    if (this.connected) {
      this.socket.emit('rocketExplosion', data);
    }
  }

  sendSpell(data) {
    if (this.connected) {
      this.socket.emit('castSpell', data);
    }
  }

  sendBurnDamage(damage) {
    if (this.connected) {
      this.socket.emit('burnDamage', { damage });
    }
  }
}

