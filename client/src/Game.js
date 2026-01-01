import * as THREE from 'three';
import { Network } from './Network.js';
import { Player } from './Player.js';
import { World } from './World.js';
import { WeaponSystem } from './WeaponSystem.js';
import { HUD } from './HUD.js';

export class Game {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.network = null;
    this.player = null;
    this.world = null;
    this.weaponSystem = null;
    this.hud = null;
    this.remotePlayers = new Map();
    this.monsters = new Map();
    this.worldBoss = null;
    this.bossMesh = null;
    this.bossTimer = 0;
    this.isRunning = false;
    this.clock = new THREE.Clock();
    this.playerLevel = 1;
    this.playerXp = 0;
    this.playerMaxHealth = 100;
    this.playerCoins = 0;
    this.inventory = [
      { type: 'pistol', rarity: 'common' },
      { type: 'smg', rarity: 'common' },
      { type: 'sniper', rarity: 'common' }
    ];
    this.inShopZone = false;
    this.shopOpen = false;
    
    this.particlePool = [];
    this.activeParticles = [];
    this.damageTextPool = [];
    this.activeDamageTexts = [];
    this.initParticlePool();
  }

  initParticlePool() {
    const sharedGeom = new THREE.SphereGeometry(0.05, 4, 4);
    for (let i = 0; i < 200; i++) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(sharedGeom, mat);
      mesh.visible = false;
      mesh.userData.velocity = new THREE.Vector3();
      mesh.userData.life = 0;
      mesh.userData.maxLife = 1;
      this.particlePool.push(mesh);
    }
    
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    for (let i = 0; i < 20; i++) {
      const texture = new THREE.CanvasTexture(canvas.cloneNode());
      const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.userData.velocity = new THREE.Vector3();
      sprite.userData.life = 0;
      this.damageTextPool.push(sprite);
    }
  }

  getParticle() {
    for (const p of this.particlePool) {
      if (!p.visible) return p;
    }
    return null;
  }

  getDamageText() {
    for (const t of this.damageTextPool) {
      if (!t.visible) return t;
    }
    return null;
  }

  updateParticles(delta) {
    for (const p of this.particlePool) {
      if (!p.visible) continue;
      
      p.userData.life += delta;
      if (p.userData.life >= p.userData.maxLife) {
        p.visible = false;
        this.scene.remove(p);
        continue;
      }
      
      p.userData.velocity.y -= 15 * delta;
      p.position.addScaledVector(p.userData.velocity, delta);
      p.material.opacity = 1 - (p.userData.life / p.userData.maxLife);
    }
    
    for (const t of this.damageTextPool) {
      if (!t.visible) continue;
      
      t.userData.life += delta;
      if (t.userData.life >= 1.2) {
        t.visible = false;
        this.scene.remove(t);
        continue;
      }
      
      t.userData.velocity.y -= 8 * delta;
      t.position.addScaledVector(t.userData.velocity, delta);
      t.material.opacity = 1 - (t.userData.life / 1.2);
    }
  }

  init() {
    this.setupRenderer();
    this.setupScene();
    this.setupLighting();
    
    this.world = new World(this.scene);
    this.hud = new HUD();
    
    this.setupStartScreen();
    this.animate();
  }

  setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    document.getElementById('game-container').appendChild(this.renderer.domElement);
    
    setInterval(() => {
      this.renderer.shadowMap.needsUpdate = true;
    }, 100);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  setupScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1a2e);
    this.scene.fog = new THREE.Fog(0x1a1a2e, 80, 250);
    
    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    this.camera.position.set(0, 2, 0);
  }

  setupLighting() {
    const ambient = new THREE.AmbientLight(0x8899bb, 1.2);
    this.scene.add(ambient);

    const mainLight = new THREE.DirectionalLight(0xffffff, 2);
    mainLight.position.set(50, 100, 50);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.camera.near = 10;
    mainLight.shadow.camera.far = 200;
    mainLight.shadow.camera.left = -80;
    mainLight.shadow.camera.right = 80;
    mainLight.shadow.camera.top = 80;
    mainLight.shadow.camera.bottom = -80;
    this.scene.add(mainLight);

    const fillLight = new THREE.DirectionalLight(0x6090ff, 1);
    fillLight.position.set(-50, 80, -50);
    this.scene.add(fillLight);

    const backLight = new THREE.DirectionalLight(0xff9966, 0.8);
    backLight.position.set(0, 60, -80);
    this.scene.add(backLight);

    const hemi = new THREE.HemisphereLight(0x88ccff, 0x445566, 1);
    this.scene.add(hemi);
  }

  setupStartScreen() {
    const startBtn = document.getElementById('start-btn');
    const usernameInput = document.getElementById('username');
    
    const savedName = localStorage.getItem('mmofps_username');
    if (savedName) {
      usernameInput.value = savedName;
    }
    
    startBtn.addEventListener('click', () => this.startGame());
    usernameInput.addEventListener('keydown', (e) => {
      if (e.code === 'Enter') this.startGame();
    });
  }

  getUsername() {
    const input = document.getElementById('username');
    const name = input.value.trim() || `Player${Math.floor(Math.random() * 1000)}`;
    localStorage.setItem('mmofps_username', name);
    return name;
  }

  async startGame() {
    this.playerName = this.getUsername();
    
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');
    
    await this.lockPointer();
    
    this.network = new Network(this);
    await this.network.connect(this.playerName);
    
    this.player = new Player(this.camera, this.scene, this.world);
    this.weaponSystem = new WeaponSystem(this.scene, this.camera, this.network);
    this.player.weaponSystem = this.weaponSystem;
    this.player.onTabDown = () => this.hud.showScoreboard();
    this.player.onTabUp = () => this.hud.hideScoreboard();
    this.player.onInteract = () => this.toggleShop();
    
    this.hud.onBuy((itemId) => {
      this.network.sendBuyItem(itemId);
    });
    
    this.setupSettings();
    
    this.isRunning = true;
  }

  setupSettings() {
    const settingsBtn = document.getElementById('settings-btn');
    const settingsPanel = document.getElementById('settings-panel');
    const crosshairSize = document.getElementById('crosshair-size');
    const sensitivity = document.getElementById('sensitivity');
    const colorOptions = document.querySelectorAll('.color-option');
    const crosshair = document.getElementById('crosshair');
    
    const savedSize = localStorage.getItem('crosshair_size') || '16';
    const savedColor = localStorage.getItem('crosshair_color') || '#00ffcc';
    const savedSens = localStorage.getItem('sensitivity') || '5';
    
    crosshairSize.value = savedSize;
    sensitivity.value = savedSens;
    crosshair.style.setProperty('--crosshair-size', savedSize + 'px');
    crosshair.style.setProperty('--crosshair-color', savedColor);
    crosshair.style.width = savedSize + 'px';
    crosshair.style.height = savedSize + 'px';
    this.player.sensitivity = parseInt(savedSens) * 0.0004;
    
    colorOptions.forEach(opt => {
      opt.classList.toggle('active', opt.dataset.color === savedColor);
    });
    
    settingsBtn.addEventListener('click', () => {
      settingsPanel.classList.toggle('active');
    });
    
    crosshairSize.addEventListener('input', (e) => {
      const size = e.target.value;
      crosshair.style.setProperty('--crosshair-size', size + 'px');
      crosshair.style.width = size + 'px';
      crosshair.style.height = size + 'px';
      localStorage.setItem('crosshair_size', size);
    });
    
    sensitivity.addEventListener('input', (e) => {
      const sens = e.target.value;
      this.player.sensitivity = parseInt(sens) * 0.0004;
      localStorage.setItem('sensitivity', sens);
    });
    
    colorOptions.forEach(opt => {
      opt.addEventListener('click', () => {
        const color = opt.dataset.color;
        crosshair.style.setProperty('--crosshair-color', color);
        colorOptions.forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        localStorage.setItem('crosshair_color', color);
      });
    });
  }

  async lockPointer() {
    try {
      await document.body.requestPointerLock();
    } catch (e) {
      console.log('Pointer lock failed');
    }
    
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.isRunning) {
        this.pauseGame();
      }
    });
  }

  pauseGame() {
    document.body.addEventListener('click', async () => {
      if (this.isRunning && !document.pointerLockElement) {
        await document.body.requestPointerLock();
      }
    }, { once: true });
  }

  onPlayerInit(data) {
    this.player.id = data.id;
    this.player.position.copy(new THREE.Vector3(
      data.players[data.id]?.position.x || 0,
      data.players[data.id]?.position.y || 2,
      data.players[data.id]?.position.z || 0
    ));
    
    this.world.setJumpZones(data.jumpZones);
    this.weaponSystem.setWeaponsData(data.weapons);
    
    if (data.shopZone) {
      this.world.setShopZone(data.shopZone);
    }
    
    if (data.teleporters) {
      this.world.setTeleporters(data.teleporters);
    }
    
    if (data.shopItems) {
      const playerData = data.players[data.id];
      this.inventory = playerData?.inventory || [{ type: 'pistol', rarity: 'common' }];
      this.playerCoins = playerData?.coins || 0;
      this.hud.setShopData(data.shopItems, this.inventory);
      this.hud.updateCoins(this.playerCoins);
    }
    
    Object.values(data.players).forEach(p => {
      if (p.id !== data.id) {
        this.addRemotePlayer(p);
      }
    });
    
    this.hud.updatePlayerCount(Object.keys(data.players).length);
    this.hud.updateScoreboard(data.scoreboard);
    
    if (data.monsters) {
      Object.values(data.monsters).forEach(m => this.addMonster(m));
    }
    
    if (data.worldBoss) {
      this.onBossSpawn(data.worldBoss);
    }
    
    if (data.bossTimer) {
      this.bossTimer = data.bossTimer;
      this.hud.updateBossTimer(data.bossTimer);
    }
  }

  addMonster(monsterData) {
    if (this.monsters.has(monsterData.id)) return;
    
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x442244,
      emissive: 0x220022,
      emissiveIntensity: 0.3,
      metalness: 0.2,
      roughness: 0.8
    });
    
    const group = new THREE.Group();
    
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.8), bodyMat);
    body.position.y = 0.7;
    body.castShadow = true;
    group.add(body);
    
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.6), bodyMat);
    head.position.set(0, 0.9, 1);
    head.castShadow = true;
    group.add(head);
    
    const legGeom = new THREE.BoxGeometry(0.25, 0.7, 0.25);
    const legPositions = [
      { x: 0.4, z: 0.6 }, { x: -0.4, z: 0.6 },
      { x: 0.4, z: -0.6 }, { x: -0.4, z: -0.6 }
    ];
    
    const legs = [];
    legPositions.forEach(pos => {
      const leg = new THREE.Mesh(legGeom, bodyMat);
      leg.position.set(pos.x, 0.35, pos.z);
      leg.castShadow = true;
      group.add(leg);
      legs.push(leg);
    });
    
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const eyeGeom = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const eye1 = new THREE.Mesh(eyeGeom, eyeMat);
    eye1.position.set(0.15, 1, 1.3);
    group.add(eye1);
    const eye2 = new THREE.Mesh(eyeGeom, eyeMat);
    eye2.position.set(-0.15, 1, 1.3);
    group.add(eye2);
    
    group.position.set(monsterData.position.x, monsterData.position.y, monsterData.position.z);
    group.rotation.y = monsterData.rotation || 0;
    
    group.userData = {
      id: monsterData.id,
      health: monsterData.health,
      maxHealth: monsterData.maxHealth,
      legs: legs,
      animTime: Math.random() * Math.PI * 2
    };
    
    this.scene.add(group);
    this.monsters.set(monsterData.id, group);
  }

  updateMonster(id, data) {
    const monster = this.monsters.get(id);
    if (!monster) {
      this.addMonster(data);
      return;
    }
    
    if (data.health <= 0) {
      monster.visible = false;
      return;
    }
    
    monster.visible = true;
    monster.position.lerp(new THREE.Vector3(data.position.x, data.position.y, data.position.z), 0.3);
    monster.rotation.y = data.rotation;
    monster.userData.health = data.health;
    
    monster.userData.animTime += 0.15;
    const legs = monster.userData.legs;
    if (legs) {
      legs[0].position.y = 0.35 + Math.sin(monster.userData.animTime) * 0.08;
      legs[1].position.y = 0.35 + Math.sin(monster.userData.animTime + Math.PI) * 0.08;
      legs[2].position.y = 0.35 + Math.sin(monster.userData.animTime + Math.PI) * 0.08;
      legs[3].position.y = 0.35 + Math.sin(monster.userData.animTime) * 0.08;
    }
  }

  onMonsterHit(data) {
    const monster = this.monsters.get(data.id);
    if (monster) {
      monster.userData.health = data.health;
      const maxHp = data.maxHealth || monster.userData.maxHealth || 50;
      const hpPercent = Math.max(0, (data.health / maxHp) * 100);
      this.hud.showHitmarker(false, hpPercent);
      
      if (data.damage) {
        this.showDamageText(monster.position.clone().add(new THREE.Vector3(0, 1.5, 0)), data.damage, false);
      }
    }
  }

  onMonsterDeath(data) {
    const monster = this.monsters.get(data.id);
    if (monster) {
      this.playMonsterDeathAnimation(monster);
    }
  }

  playMonsterDeathAnimation(monster) {
    const startTime = performance.now();
    const duration = 800;
    const startY = monster.position.y;
    const startRotX = monster.rotation.x;
    
    this.createMonsterDeathParticles(monster.position.clone());
    
    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      
      monster.rotation.x = startRotX + eased * (Math.PI / 2);
      monster.position.y = startY - eased * 0.5;
      monster.scale.setScalar(1 - eased * 0.3);
      
      monster.traverse(child => {
        if (child.material) {
          child.material.opacity = 1 - eased;
          child.material.transparent = true;
        }
      });
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        monster.visible = false;
        monster.rotation.x = 0;
        monster.position.y = startY;
        monster.scale.setScalar(1);
        monster.traverse(child => {
          if (child.material) {
            child.material.opacity = 1;
          }
        });
      }
    };
    
    animate();
  }

  createMonsterDeathParticles(position) {
    for (let i = 0; i < 8; i++) {
      const p = this.getParticle();
      if (!p) continue;
      
      p.material.color.setHex(Math.random() > 0.5 ? 0x442244 : 0x220022);
      p.material.opacity = 1;
      p.position.copy(position);
      p.position.y += 0.5 + Math.random() * 0.5;
      p.position.x += (Math.random() - 0.5) * 0.6;
      p.position.z += (Math.random() - 0.5) * 0.6;
      p.scale.setScalar(1.5 + Math.random());
      
      p.userData.velocity.set(
        (Math.random() - 0.5) * 5,
        3 + Math.random() * 3,
        (Math.random() - 0.5) * 5
      );
      p.userData.life = 0;
      p.userData.maxLife = 1;
      p.visible = true;
      this.scene.add(p);
    }
  }

  onMonsterRespawn(data) {
    const monster = this.monsters.get(data.id);
    if (monster) {
      monster.visible = true;
      monster.position.set(data.position.x, data.position.y, data.position.z);
      monster.userData.health = data.health;
    }
  }

  onBossSpawn(data) {
    this.worldBoss = data;
    this.createBossMesh(data);
    this.hud.showBossHealth(data.health, data.maxHealth);
    this.hud.showBossAlert('WORLD BOSS SPAWNED!');
  }

  createBossMesh(bossData) {
    if (this.bossMesh) {
      this.scene.remove(this.bossMesh);
    }
    
    const group = new THREE.Group();
    
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x880022,
      emissive: 0x440011,
      emissiveIntensity: 0.5,
      metalness: 0.4,
      roughness: 0.6
    });
    
    const body = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 5), bodyMat);
    body.position.y = 2.5;
    body.castShadow = true;
    group.add(body);
    
    const head = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 2), bodyMat);
    head.position.set(0, 3.5, 2.5);
    head.castShadow = true;
    group.add(head);
    
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xffcc00,
      emissive: 0xffaa00,
      emissiveIntensity: 0.8,
      metalness: 0.7
    });
    
    const horn1 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.5, 6), hornMat);
    horn1.position.set(0.6, 4.5, 2.5);
    horn1.rotation.z = -0.3;
    group.add(horn1);
    
    const horn2 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.5, 6), hornMat);
    horn2.position.set(-0.6, 4.5, 2.5);
    horn2.rotation.z = 0.3;
    group.add(horn2);
    
    const legGeom = new THREE.BoxGeometry(0.8, 2, 0.8);
    const legPositions = [
      { x: 1.2, z: 1.5 }, { x: -1.2, z: 1.5 },
      { x: 1.2, z: -1.5 }, { x: -1.2, z: -1.5 }
    ];
    
    const legs = [];
    legPositions.forEach(pos => {
      const leg = new THREE.Mesh(legGeom, bodyMat);
      leg.position.set(pos.x, 1, pos.z);
      leg.castShadow = true;
      group.add(leg);
      legs.push(leg);
    });
    
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });
    const eye1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.2), eyeMat);
    eye1.position.set(0.5, 3.7, 3.5);
    group.add(eye1);
    const eye2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.2), eyeMat);
    eye2.position.set(-0.5, 3.7, 3.5);
    group.add(eye2);
    
    const aura = new THREE.PointLight(0xff3300, 10, 15);
    aura.position.y = 3;
    group.add(aura);
    
    group.position.set(bossData.position.x, bossData.position.y, bossData.position.z);
    group.userData = { legs: legs, animTime: 0 };
    
    this.scene.add(group);
    this.bossMesh = group;
  }

  updateBoss(data) {
    if (!data) {
      if (this.bossMesh) {
        this.bossMesh.visible = false;
      }
      this.worldBoss = null;
      return;
    }
    
    this.worldBoss = data;
    
    if (!this.bossMesh) {
      this.createBossMesh(data);
    }
    
    this.bossMesh.visible = true;
    this.bossMesh.position.lerp(new THREE.Vector3(data.position.x, data.position.y, data.position.z), 0.2);
    this.bossMesh.rotation.y = data.rotation;
    
    this.bossMesh.userData.animTime += 0.12;
    const legs = this.bossMesh.userData.legs;
    if (legs && data.state === 'chase') {
      legs[0].position.y = 1 + Math.sin(this.bossMesh.userData.animTime) * 0.15;
      legs[1].position.y = 1 + Math.sin(this.bossMesh.userData.animTime + Math.PI) * 0.15;
      legs[2].position.y = 1 + Math.sin(this.bossMesh.userData.animTime + Math.PI) * 0.15;
      legs[3].position.y = 1 + Math.sin(this.bossMesh.userData.animTime) * 0.15;
    }
  }

  onBossHit(data) {
    this.hud.showBossHealth(data.health, data.maxHealth);
    this.hud.showHitmarker(false, (data.health / data.maxHealth) * 100);
    
    if (data.damage && this.bossMesh) {
      this.showDamageText(this.bossMesh.position.clone().add(new THREE.Vector3(0, 4, 0)), data.damage, false);
    }
  }

  onBossDeath(data) {
    this.worldBoss = null;
    if (this.bossMesh) {
      this.playBossDeathAnimation();
    }
    this.hud.hideBossHealth();
    this.hud.showBossAlert(`BOSS DEFEATED BY ${data.killerName}!`);
  }

  playBossDeathAnimation() {
    const boss = this.bossMesh;
    if (!boss) return;
    
    const bossPos = boss.position.clone();
    
    for (let i = 0; i < 15; i++) {
      setTimeout(() => {
        const p = this.getParticle();
        if (!p) return;
        
        p.material.color.setHex(Math.random() > 0.5 ? 0xff3300 : 0xffcc00);
        p.material.opacity = 1;
        p.position.copy(bossPos);
        p.position.y += 2;
        p.position.x += (Math.random() - 0.5) * 2;
        p.position.z += (Math.random() - 0.5) * 2;
        p.scale.setScalar(3 + Math.random() * 2);
        
        p.userData.velocity.set(
          (Math.random() - 0.5) * 6,
          4 + Math.random() * 4,
          (Math.random() - 0.5) * 6
        );
        p.userData.life = 0;
        p.userData.maxLife = 1.5;
        p.visible = true;
        this.scene.add(p);
      }, i * 80);
    }
    
    setTimeout(() => {
      if (this.bossMesh) {
        this.scene.remove(this.bossMesh);
        this.bossMesh = null;
      }
    }, 1200);
  }

  onBossWarning(data) {
    this.bossTimer = data.timeLeft;
    this.hud.updateBossTimer(data.timeLeft);
    if (data.timeLeft === 30) {
      this.hud.showBossAlert('BOSS INCOMING IN 30 SECONDS!');
    } else if (data.timeLeft === 10) {
      this.hud.showBossAlert('BOSS INCOMING IN 10 SECONDS!');
    }
  }

  onAdminMessage(data) {
    this.hud.showAdminMessage(data.message, data.type);
  }

  showDamageText(position, damage, isHeadshot) {
    const sprite = this.getDamageText();
    if (!sprite) return;
    
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    ctx.clearRect(0, 0, 128, 64);
    ctx.font = isHeadshot ? 'bold 48px Arial' : 'bold 36px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    ctx.strokeText(damage.toString(), 64, 32);
    
    ctx.fillStyle = isHeadshot ? '#ffcc00' : '#ff4444';
    ctx.fillText(damage.toString(), 64, 32);
    
    sprite.material.map.image = canvas;
    sprite.material.map.needsUpdate = true;
    sprite.material.opacity = 1;
    
    sprite.scale.set(isHeadshot ? 1.5 : 1, isHeadshot ? 0.75 : 0.5, 1);
    sprite.position.copy(position);
    sprite.position.x += (Math.random() - 0.5) * 0.5;
    sprite.position.z += (Math.random() - 0.5) * 0.5;
    
    sprite.userData.velocity.set(
      (Math.random() - 0.5) * 2,
      3 + Math.random() * 2,
      (Math.random() - 0.5) * 2
    );
    sprite.userData.life = 0;
    sprite.visible = true;
    
    this.scene.add(sprite);
  }

  onXpGain(data) {
    this.playerXp = data.xp;
    this.playerLevel = data.level;
    this.hud.updateXp(data.xp, data.level, data.total);
  }

  onLevelUp(data) {
    this.playerLevel = data.level;
    this.playerMaxHealth = data.maxHealth;
    this.player.health = data.health;
    this.player.maxHealth = data.maxHealth;
    this.hud.showLevelUp(data.level);
    this.hud.updateHealth(data.health, data.maxHealth);
  }

  onScoreUpdate(data) {
    this.hud.updateScoreboard(data);
  }

  onCoinGain(data) {
    this.playerCoins = data.coins;
    this.hud.updateCoins(data.coins, data.gained);
  }

  onPurchaseSuccess(data) {
    this.playerCoins = data.coins;
    this.hud.updateCoins(data.coins);
    
    if (data.category === 'weapon') {
      this.inventory = data.inventory;
      this.hud.updateInventory(data.inventory);
      this.weaponSystem.setInventory(data.inventory);
    } else if (data.category === 'ammo') {
      this.weaponSystem.addAmmo(data.ammoType, data.ammoAmount);
    }
  }

  onShopError(data) {
    console.log('Shop error:', data.message);
  }

  toggleShop() {
    if (!this.inShopZone) return;
    
    this.shopOpen = !this.shopOpen;
    this.hud.toggleShop(this.shopOpen);
    
    if (this.shopOpen) {
      document.exitPointerLock();
    } else {
      document.body.requestPointerLock();
    }
  }

  teleportPlayer(teleporter) {
    this.player.position.set(teleporter.destX, teleporter.destY, teleporter.destZ);
    this.player.velocity.set(0, 0, 0);
    this.world.triggerTeleportCooldown();
    this.createTeleportEffect();
  }

  createTeleportEffect() {
    const flash = document.createElement('div');
    flash.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: radial-gradient(circle, rgba(68, 255, 170, 0.6) 0%, transparent 70%);
      pointer-events: none;
      z-index: 999;
      animation: tpFlash 0.4s ease-out forwards;
    `;
    
    const style = document.createElement('style');
    style.textContent = `
      @keyframes tpFlash {
        0% { opacity: 1; }
        100% { opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(flash);
    
    setTimeout(() => {
      flash.remove();
      style.remove();
    }, 400);
  }

  onRemoteWeaponSwitch(data) {
    const mesh = this.remotePlayers.get(data.playerId);
    if (mesh) {
      this.updateRemoteWeaponModel(mesh, data.weapon, data.rarity);
    }
  }

  getPlayerColor(index) {
    const colors = [
      0xff4466, 0x44ff66, 0x4466ff, 0xffff44,
      0xff44ff, 0x44ffff, 0xff8844, 0x88ff44,
      0x4488ff, 0xff4488, 0x44ff88, 0x8844ff
    ];
    return colors[index % colors.length];
  }

  addRemotePlayer(playerData) {
    const colorIndex = playerData.colorIndex || 0;
    const color = this.getPlayerColor(colorIndex);
    
    const bodyMat = new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 0.15,
      metalness: 0.3,
      roughness: 0.7
    });
    
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xddaa88,
      metalness: 0.1,
      roughness: 0.8
    });
    
    const group = new THREE.Group();
    group.position.set(playerData.position.x, playerData.position.y - 1.0, playerData.position.z);
    
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), bodyMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    group.add(torso);
    
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.35), skinMat);
    head.position.y = 1.7;
    head.castShadow = true;
    head.userData.isHead = true;
    group.add(head);
    
    const helmetMat = new THREE.MeshStandardMaterial({
      color: color,
      emissive: color,
      emissiveIntensity: 0.2,
      metalness: 0.5,
      roughness: 0.4
    });
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.38), helmetMat);
    helmet.position.y = 1.8;
    group.add(helmet);
    
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.12, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x222244, metalness: 0.9, roughness: 0.1 })
    );
    visor.position.set(0, 1.72, 0.16);
    group.add(visor);
    
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.35, 1.35, 0);
    rightArmPivot.rotation.set(-1.2, 0, 0.2);
    const rightUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 0.15), bodyMat);
    rightUpperArm.position.y = -0.18;
    rightArmPivot.add(rightUpperArm);
    const rightForearmPivot = new THREE.Group();
    rightForearmPivot.position.y = -0.35;
    rightForearmPivot.rotation.x = -0.4;
    const rightForearm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), skinMat);
    rightForearm.position.y = -0.15;
    rightForearmPivot.add(rightForearm);
    rightArmPivot.add(rightForearmPivot);
    group.add(rightArmPivot);
    
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.35, 1.35, 0);
    const leftUpperArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.35, 0.15), bodyMat);
    leftUpperArm.position.y = -0.18;
    leftArmPivot.add(leftUpperArm);
    const leftForearmPivot = new THREE.Group();
    leftForearmPivot.position.y = -0.35;
    const leftForearm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 0.12), skinMat);
    leftForearm.position.y = -0.15;
    leftForearmPivot.add(leftForearm);
    leftArmPivot.add(leftForearmPivot);
    group.add(leftArmPivot);
    
    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.12, 0.8, 0);
    const rightUpperLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.18), bodyMat);
    rightUpperLeg.position.y = -0.2;
    rightLegPivot.add(rightUpperLeg);
    const rightLowerLegPivot = new THREE.Group();
    rightLowerLegPivot.position.y = -0.4;
    const rightLowerLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), bodyMat);
    rightLowerLeg.position.y = -0.2;
    rightLowerLegPivot.add(rightLowerLeg);
    rightLegPivot.add(rightLowerLegPivot);
    group.add(rightLegPivot);
    
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.12, 0.8, 0);
    const leftUpperLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.4, 0.18), bodyMat);
    leftUpperLeg.position.y = -0.2;
    leftLegPivot.add(leftUpperLeg);
    const leftLowerLegPivot = new THREE.Group();
    leftLowerLegPivot.position.y = -0.4;
    const leftLowerLeg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.15), bodyMat);
    leftLowerLeg.position.y = -0.2;
    leftLowerLegPivot.add(leftLowerLeg);
    leftLegPivot.add(leftLowerLegPivot);
    group.add(leftLegPivot);
    
    const weaponMat = new THREE.MeshStandardMaterial({
      color: 0x333344,
      metalness: 0.8,
      roughness: 0.3
    });
    
    const weaponGroup = new THREE.Group();
    const weaponBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.35), weaponMat);
    const weaponBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.2, 8), weaponMat);
    weaponBarrel.rotation.x = Math.PI / 2;
    weaponBarrel.position.z = -0.27;
    const weaponGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.06), weaponMat);
    weaponGrip.position.set(0, -0.08, 0.08);
    const weaponStock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.15), weaponMat);
    weaponStock.position.set(0, 0, 0.2);
    weaponGroup.add(weaponBody);
    weaponGroup.add(weaponBarrel);
    weaponGroup.add(weaponGrip);
    weaponGroup.add(weaponStock);
    
    const weaponGlow = new THREE.PointLight(0xffaa00, 0, 2);
    weaponGlow.position.set(0, 0, -0.2);
    weaponGroup.add(weaponGlow);
    weaponGroup.userData.glow = weaponGlow;
    
    rightForearm.add(weaponGroup);
    weaponGroup.position.set(0.05, -0.12, 0.1);
    weaponGroup.rotation.set(1.6, Math.PI, 0);
    
    const nameSprite = this.createNameSprite(playerData.name || 'Player', color);
    nameSprite.position.y = 2.1;
    group.add(nameSprite);
    
    group.userData = { 
      id: playerData.id, 
      name: playerData.name || 'Player',
      health: playerData.health,
      weapon: playerData.weapon || 'pistol',
      weaponRarity: playerData.weaponRarity || 'common',
      weaponGroup: weaponGroup,
      nameSprite: nameSprite,
      color: color,
      rightArmPivot: rightArmPivot,
      leftArmPivot: leftArmPivot,
      rightLegPivot: rightLegPivot,
      leftLegPivot: leftLegPivot,
      rightForearmPivot: rightForearmPivot,
      leftForearmPivot: leftForearmPivot,
      rightLowerLegPivot: rightLowerLegPivot,
      leftLowerLegPivot: leftLowerLegPivot,
      animTime: Math.random() * Math.PI * 2,
      lastPos: group.position.clone(),
      isMoving: false
    };
    
    this.updateRemoteWeaponModel(group, playerData.weapon || 'pistol', playerData.weaponRarity || 'common');
    
    this.scene.add(group);
    this.remotePlayers.set(playerData.id, group);
  }

  createNameSprite(name, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(0, 16, 256, 32);
    
    ctx.font = 'bold 28px Rajdhani';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.fillText(name, 128, 42);
    
    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ 
      map: texture, 
      transparent: true,
      depthTest: false
    });
    
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(2, 0.5, 1);
    
    return sprite;
  }

  updateRemoteWeaponModel(mesh, weaponType, rarity = 'common') {
    const weaponGroup = mesh.userData.weaponGroup;
    if (!weaponGroup) return;
    
    const scales = {
      pistol: { x: 0.7, y: 0.7, z: 0.6 },
      smg: { x: 1, y: 0.9, z: 1.2 },
      sniper: { x: 0.9, y: 0.9, z: 2 }
    };
    
    const rarityColors = {
      common: 0x444455,
      rare: 0x4488ff,
      legendary: 0xffaa00
    };
    
    const scale = scales[weaponType] || scales.pistol;
    weaponGroup.scale.set(scale.x, scale.y, scale.z);
    mesh.userData.weapon = weaponType;
    mesh.userData.weaponRarity = rarity;
    
    const color = rarityColors[rarity] || rarityColors.common;
    
    weaponGroup.children.forEach(child => {
      if (child.isMesh && child.material) {
        if (rarity === 'legendary') {
          child.material.color.setHex(0x442200);
          child.material.emissive = new THREE.Color(color);
          child.material.emissiveIntensity = 0.5;
        } else if (rarity === 'rare') {
          child.material.color.setHex(0x223344);
          child.material.emissive = new THREE.Color(color);
          child.material.emissiveIntensity = 0.3;
        } else {
          child.material.color.setHex(0x333344);
          child.material.emissive = new THREE.Color(0x000000);
          child.material.emissiveIntensity = 0;
        }
      }
    });
    
    const glow = weaponGroup.userData.glow;
    if (glow) {
      if (rarity === 'legendary') {
        glow.intensity = 3;
        glow.color.setHex(0xffaa00);
      } else if (rarity === 'rare') {
        glow.intensity = 1.5;
        glow.color.setHex(0x4488ff);
      } else {
        glow.intensity = 0;
      }
    }
  }

  updateRemotePlayer(playerId, data) {
    const mesh = this.remotePlayers.get(playerId);
    if (mesh) {
      const newPos = new THREE.Vector3(data.position.x, data.position.y, data.position.z);
      const dx = newPos.x - mesh.userData.lastPos.x;
      const dz = newPos.z - mesh.userData.lastPos.z;
      const distMoved = Math.sqrt(dx * dx + dz * dz);
      
      mesh.userData.isMoving = distMoved > 0.01;
      mesh.userData.lastPos.copy(mesh.position);
      
      newPos.y -= 1.0;
      mesh.position.lerp(newPos, 0.3);
      mesh.rotation.y = data.rotation.y + Math.PI;
      
      if (data.weapon && data.weapon !== mesh.userData.weapon) {
        this.updateRemoteWeaponModel(mesh, data.weapon, data.weaponRarity || mesh.userData.weaponRarity);
      }
      if (data.weaponRarity && data.weaponRarity !== mesh.userData.weaponRarity) {
        this.updateRemoteWeaponModel(mesh, mesh.userData.weapon, data.weaponRarity);
      }
    }
  }

  animateRemotePlayers(delta) {
    this.remotePlayers.forEach(player => {
      if (!player.userData) return;
      
      const ud = player.userData;
      
      if (ud.isMoving) {
        ud.animTime += delta * 10;
      } else {
        ud.animTime += delta * 0.5;
      }
      
      const walkCycle = Math.sin(ud.animTime);
      const walkAmp = ud.isMoving ? 0.6 : 0.05;
      
      if (ud.rightLegPivot) {
        ud.rightLegPivot.rotation.x = walkCycle * walkAmp;
        ud.leftLegPivot.rotation.x = -walkCycle * walkAmp;
      }
      
      if (ud.rightLowerLegPivot) {
        const kneeAngle = Math.max(0, -walkCycle) * walkAmp * 0.8;
        ud.rightLowerLegPivot.rotation.x = kneeAngle;
        ud.leftLowerLegPivot.rotation.x = Math.max(0, walkCycle) * walkAmp * 0.8;
      }
      
      if (ud.leftArmPivot) {
        ud.leftArmPivot.rotation.x = walkCycle * walkAmp * 0.5;
      }
      
      if (ud.rightArmPivot) {
        ud.rightArmPivot.rotation.x = -1.2;
        ud.rightArmPivot.rotation.z = 0.2;
        ud.rightForearmPivot.rotation.x = -0.4;
      }
      
      if (ud.weaponRarity === 'legendary' && ud.weaponGroup?.userData?.glow) {
        const pulse = 2 + Math.sin(ud.animTime * 3) * 1.5;
        ud.weaponGroup.userData.glow.intensity = pulse;
        
        const hue = (ud.animTime * 0.1) % 1;
        ud.weaponGroup.userData.glow.color.setHSL(hue, 1, 0.5);
        
        ud.weaponGroup.children.forEach(child => {
          if (child.isMesh && child.material?.emissive) {
            child.material.emissive.setHSL(hue, 0.8, 0.4);
          }
        });
      }
    });
  }

  removeRemotePlayer(playerId) {
    const mesh = this.remotePlayers.get(playerId);
    if (mesh) {
      this.scene.remove(mesh);
      this.remotePlayers.delete(playerId);
    }
    this.hud.updatePlayerCount(this.remotePlayers.size + 1);
  }

  onPlayerHit(data) {
    if (data.targetId === this.player.id) {
      this.player.health = data.health;
      this.hud.updateHealth(data.health);
      this.hud.showDamageIndicator();
    }
    
    if (data.attackerId === this.player.id) {
      const maxHp = data.maxHealth || 100;
      const hpPercent = Math.max(0, (data.health / maxHp) * 100);
      this.hud.showHitmarker(data.isHeadshot, hpPercent);
      
      const targetMesh = this.remotePlayers.get(data.targetId);
      if (targetMesh && data.damage) {
        this.showDamageText(targetMesh.position.clone().add(new THREE.Vector3(0, 2, 0)), data.damage, data.isHeadshot);
      }
    }
    
    const mesh = this.remotePlayers.get(data.targetId);
    if (mesh) {
      mesh.userData.health = data.health;
    }
  }

  onPlayerDeath(data) {
    if (data.playerId === this.player.id) {
      this.player.isAlive = false;
      this.spectatingKillerId = data.killerId;
      this.spectatingKillerName = data.killerName;
      this.hud.showDeathScreen(data.killerName);
    }
    
    if (data.killerId === this.player.id) {
      if (data.isHeadshot) {
        this.weaponSystem.playHeadshotSound();
      }
      
      this.weaponSystem.addKill();
      
      this.player.killStreak = (this.player.killStreak || 0) + 1;
      if (this.player.killStreak >= 3) {
        this.weaponSystem.playMonsterkillSound();
      }
    }
    
    if (data.playerId === this.player.id) {
      this.player.killStreak = 0;
    }
    
    const mesh = this.remotePlayers.get(data.playerId);
    if (mesh) {
      mesh.userData.isDead = true;
      this.playPlayerDeathAnimation(mesh, data.isHeadshot);
    }
    
    this.hud.addKillFeed(data.killerName || 'Unknown', data.victimName || 'Unknown', data.isHeadshot);
  }

  playPlayerDeathAnimation(playerMesh, isHeadshot) {
    if (!playerMesh || playerMesh.userData.isDying) return;
    
    playerMesh.userData.isDying = true;
    const startPos = playerMesh.position.clone();
    const startRotX = playerMesh.rotation.x;
    const startRotZ = playerMesh.rotation.z;
    const startTime = performance.now();
    const duration = 800;
    
    const playerColor = playerMesh.userData.color || 0xff4466;
    for (let i = 0; i < 10; i++) {
      const p = this.getParticle();
      if (!p) continue;
      
      p.material.color.setHex(isHeadshot ? 0xff0000 : playerColor);
      p.material.opacity = 1;
      p.position.copy(startPos);
      p.position.y += 1.5;
      p.position.x += (Math.random() - 0.5) * 0.5;
      p.position.z += (Math.random() - 0.5) * 0.5;
      p.scale.setScalar(1 + Math.random());
      
      p.userData.velocity.set(
        (Math.random() - 0.5) * 4,
        2 + Math.random() * 3,
        (Math.random() - 0.5) * 4
      );
      p.userData.life = 0;
      p.userData.maxLife = 0.8;
      p.visible = true;
      this.scene.add(p);
    }
    
    const fallDirection = (Math.random() - 0.5) * 2;
    
    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      
      playerMesh.rotation.x = startRotX + eased * (Math.PI / 2) * 0.8;
      playerMesh.rotation.z = startRotZ + eased * fallDirection * 0.5;
      playerMesh.position.y = startPos.y - eased * 0.8;
      
      playerMesh.traverse(child => {
        if (child.material && !child.material._originalOpacity) {
          child.material._originalOpacity = child.material.opacity || 1;
          child.material.transparent = true;
        }
        if (child.material) {
          child.material.opacity = (1 - eased * 0.7) * (child.material._originalOpacity || 1);
        }
      });
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        playerMesh.visible = false;
        playerMesh.rotation.x = 0;
        playerMesh.rotation.z = 0;
        playerMesh.position.y = startPos.y;
        playerMesh.userData.isDying = false;
        
        playerMesh.traverse(child => {
          if (child.material && child.material._originalOpacity !== undefined) {
            child.material.opacity = child.material._originalOpacity;
            delete child.material._originalOpacity;
          }
        });
      }
    };
    
    animate();
  }


  onPlayerRespawn(data) {
    if (data.playerId === this.player.id) {
      this.player.isAlive = true;
      this.player.health = data.health;
      this.player.position.set(data.position.x, data.position.y, data.position.z);
      this.spectatingKillerId = null;
      this.spectatingKillerName = null;
      this.hud.hideDeathScreen();
      this.hud.updateHealth(data.health, this.playerMaxHealth);
      
      this.weaponSystem.resetAmmo();
      this.weaponSystem.weaponGroup.visible = true;
    }
    
    const mesh = this.remotePlayers.get(data.playerId);
    if (mesh) {
      mesh.userData.isDead = false;
      mesh.userData.isDying = false;
      mesh.visible = true;
      mesh.rotation.set(0, mesh.rotation.y, 0);
      mesh.position.set(data.position.x, data.position.y - 1.0, data.position.z);
    }
  }

  onPlayerShot(data) {
    if (data.playerId !== this.player.id) {
      this.weaponSystem.showRemoteShot(data);
    }
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    const delta = this.clock.getDelta();
    
    if (this.isRunning && this.player) {
      if (this.player.isAlive) {
        this.player.update(delta);
        
        if (this.network) {
          this.network.sendPlayerUpdate({
            position: this.player.position,
            rotation: { x: this.camera.rotation.x, y: this.player.yaw },
            velocity: this.player.velocity
          });
        }
        
        this.weaponSystem?.update(delta);
      } else {
        this.updateSpectatorCamera(delta);
      }
      
      if (!this.player.isAlive) {
        this.weaponSystem.weaponGroup.visible = false;
      }
      
      const forward = new THREE.Vector3(0, 0, -1);
      forward.applyQuaternion(this.camera.quaternion);
      this.weaponSystem?.updateListenerPosition(this.player.position, forward);
      
      const wasInShop = this.inShopZone;
      this.inShopZone = this.world.isInShopZone(this.player.position);
      
      if (this.inShopZone !== wasInShop) {
        this.hud.showShopHint(this.inShopZone && !this.shopOpen);
        if (!this.inShopZone && this.shopOpen) {
          this.shopOpen = false;
          this.hud.toggleShop(false);
          document.body.requestPointerLock();
        }
      }
      
      const teleporter = this.world.checkTeleporter(this.player.position);
      if (teleporter) {
        this.teleportPlayer(teleporter);
      }
    }
    
    this.world?.update(delta);
    this.updateParticles(delta);
    this.animateRemotePlayers(delta);
    this.updateVisibility();
    this.renderer.render(this.scene, this.camera);
  }

  updateSpectatorCamera(delta) {
    if (!this.spectatingKillerId) return;
    
    const killerMesh = this.remotePlayers.get(this.spectatingKillerId);
    if (!killerMesh || !killerMesh.visible) {
      const players = Array.from(this.remotePlayers.values()).filter(p => p.visible);
      if (players.length > 0) {
        const randomPlayer = players[Math.floor(Math.random() * players.length)];
        this.spectatingKillerId = randomPlayer.userData.id;
        this.spectatingKillerName = randomPlayer.userData.name;
        this.hud.updateSpectating(this.spectatingKillerName);
      }
      return;
    }
    
    const targetPos = killerMesh.position.clone();
    targetPos.y += 2;
    
    const camOffset = new THREE.Vector3(0, 2, 5);
    camOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), killerMesh.rotation.y);
    
    const desiredPos = targetPos.clone().add(camOffset);
    
    this.camera.position.lerp(desiredPos, delta * 5);
    
    const lookTarget = targetPos.clone();
    lookTarget.y += 0.5;
    this.camera.lookAt(lookTarget);
  }

  updateVisibility() {
    if (!this.player) return;
    
    const maxDist = 120;
    const maxDistSq = maxDist * maxDist;
    const playerPos = this.player.position;
    
    this.monsters.forEach(monster => {
      const dx = monster.position.x - playerPos.x;
      const dz = monster.position.z - playerPos.z;
      const distSq = dx * dx + dz * dz;
      monster.visible = distSq < maxDistSq && monster.userData.health > 0;
    });
    
    this.remotePlayers.forEach(player => {
      if (player.userData.isDead || player.userData.isDying) {
        player.visible = false;
        return;
      }
      const dx = player.position.x - playerPos.x;
      const dz = player.position.z - playerPos.z;
      const distSq = dx * dx + dz * dz;
      player.visible = distSq < maxDistSq;
    });
  }

  getRemotePlayers() {
    return this.remotePlayers;
  }
}

