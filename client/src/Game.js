import * as THREE from 'three';
import { Network } from './Network.js';
import { Player } from './Player.js';
import { World } from './World.js';
import { WeaponSystem } from './WeaponSystem.js';
import { HUD } from './HUD.js';
import { VoiceChat } from './VoiceChat.js';
import { minecraftSkinManager, MinecraftSkin } from './MinecraftSkin.js';

const AVAILABLE_SKINS = [
  '/src/Graphics/Skins/93f87c6dad9d8bea.png',
  '/src/Graphics/Skins/461c0775cae9de9e.png',
  '/src/Graphics/Skins/4bcca23dabd86ea7.png',
  '/src/Graphics/Skins/537836feca2abb7d.png',
  '/src/Graphics/Skins/8ca9e54e2cc7f099.png',
  '/src/Graphics/Skins/bb6ca22980f8d600.png',
  '/src/Graphics/Skins/bf3c388612a44910.png',
  '/src/Graphics/Skins/e82e7bebf56a58eb.png',
  '/src/Graphics/Skins/ef42ab9ffa3288bb.png',
  '/src/Graphics/Skins/f67871887324a68a.png',
  '/src/Graphics/Skins/fd241d40cbd99f15.png'
];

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
    this.pendingRemotePlayers = new Set();
    this.ragdolls = [];
    this.monsters = new Map();
    this.healthPickups = new Map();
    this.activeAirdrop = null;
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
      { type: 'sniper', rarity: 'common' },
      { type: 'shotgun', rarity: 'common' },
      { type: 'rocket', rarity: 'common' },
      { type: 'raygun', rarity: 'common' },
      { type: 'katana', rarity: 'common' }
    ];
    this.inShopZone = false;
    this.shopOpen = false;

    // Kill cam system - replays killer's perspective with ghosts
    this.isPlayingKillCam = false;
    this.killCamStartTime = 0;
    this.killCamDuration = 3000;
    this.killCamData = null;
    this.killCamGhosts = { killer: null, victim: null };
    this.killCamEventIndex = 0;

    this.musicTracks = [];
    this.currentTrackIndex = 0;
    this.bossMusic = null;
    this.isBossMusicPlaying = false;
    this.musicVolume = 0.3;

    this.impactSounds = {
      bullet: new Audio('/src/Sound/bullet-impact.mp3'),
      fireball: new Audio('/src/Sound/fireball-impact.mp3'),
      punch: new Audio('/src/Sound/punch-impact.mp3')
    };
    Object.values(this.impactSounds).forEach(s => s.volume = 0.5);

    this.killVoices = [
      new Audio('/src/Sound/i-kill-you.wav'),
      new Audio('/src/Sound/nevermind-you-loose.wav'),
      new Audio('/src/Sound/revenge.wav'),
      new Audio('/src/Sound/die-in-silence.wav')
    ];
    this.deathVoices = [
      new Audio('/src/Sound/miss-click.wav'),
      new Audio('/src/Sound/not-now.wav')
    ];
    this.hitVoices = [
      new Audio('/src/Sound/outch.wav'),
      new Audio('/src/Sound/arg.wav'),
      new Audio('/src/Sound/arg-2.wav'),
      new Audio('/src/Sound/you-regret-this-decision.wav')
    ];
    [...this.killVoices, ...this.deathVoices, ...this.hitVoices].forEach(s => s.volume = 0.6);

    this.fireballLaunchBuffer = null;
    this.audioContext = null;

    this.monsterSoundBuffers = {
      zombie: [],
      insects: null
    };
    this.lastMonsterSoundTime = 0;

    this.isBurning = false;
    this.burnTimer = 0;
    this.burnDamageTimer = 0;
    this.burnParticles = [];

    this.baseFov = 75;
    this.targetFov = 75;

    this.particlePool = [];
    this.activeParticles = [];
    this.damageTextPool = [];
    this.activeDamageTexts = [];
    this.initParticlePool();
    this.initSharedResources();
  }

  initSharedResources() {
    // Shared monster geometries
    this.monsterGeometries = {
      torso: new THREE.BoxGeometry(0.8, 0.5, 1.4),
      spine: [
        new THREE.BoxGeometry(0.15, 0.3, 0.15),
        new THREE.BoxGeometry(0.12, 0.25, 0.12),
        new THREE.BoxGeometry(0.1, 0.2, 0.1)
      ],
      skull: new THREE.BoxGeometry(0.5, 0.4, 0.5),
      jaw: new THREE.BoxGeometry(0.4, 0.15, 0.55),
      tooth: new THREE.ConeGeometry(0.03, 0.12, 4),
      eye: new THREE.SphereGeometry(0.08, 8, 8),
      eyeGlow: new THREE.SphereGeometry(0.15, 8, 8),
      limbUpper: new THREE.BoxGeometry(0.12, 0.6, 0.12),
      limbLower: new THREE.BoxGeometry(0.1, 0.8, 0.1),
      legUpper: new THREE.BoxGeometry(0.15, 0.5, 0.15),
      legLower: new THREE.BoxGeometry(0.12, 0.45, 0.12),
      claw: new THREE.ConeGeometry(0.03, 0.2, 4)
    };

    // Shared monster materials (reduced emissive and metalness for performance)
    this.monsterMaterials = {
      body: new THREE.MeshStandardMaterial({
        color: 0x1a0a1a,
        emissive: 0x110011,
        emissiveIntensity: 0.2,
        metalness: 0.2,
        roughness: 0.8
      }),
      bone: new THREE.MeshStandardMaterial({
        color: 0x2a1a2a,
        emissive: 0x050005,
        emissiveIntensity: 0.1,
        metalness: 0.1,
        roughness: 0.9
      }),
      teeth: new THREE.MeshBasicMaterial({ color: 0xccccaa }),
      eye: new THREE.MeshBasicMaterial({ color: 0xff0000 }),
      eyeGlow: new THREE.MeshBasicMaterial({
        color: 0xff0000,
        transparent: true,
        opacity: 0.5
      })
    };

    // Shared health pickup geometries
    this.pickupGeometries = {
      vertBar: new THREE.BoxGeometry(0.3, 1.2, 0.3),
      horizBar: new THREE.BoxGeometry(1.2, 0.3, 0.3),
      glow: new THREE.SphereGeometry(0.8, 8, 8), // Reduced resolution
      particle: new THREE.SphereGeometry(0.05, 4, 4) // Reduced resolution
    };

    // Shared health pickup materials
    this.pickupMaterials = {
      cross: new THREE.MeshStandardMaterial({
        color: 0x00ff44,
        emissive: 0x00ff22,
        emissiveIntensity: 0.8,
        metalness: 0.1,
        roughness: 0.9
      }),
      glow: new THREE.MeshBasicMaterial({
        color: 0x00ff44,
        transparent: true,
        opacity: 0.2
      }),
      particle: new THREE.MeshBasicMaterial({
        color: 0x00ff88,
        transparent: true,
        opacity: 0.8
      })
    };

    this.monsterPool = [];
    this.healthPickupPool = [];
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
    this.voiceChat = new VoiceChat(this);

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

    // Load cubemap skybox
    const cubeTextureLoader = new THREE.CubeTextureLoader();
    cubeTextureLoader.setPath('src/Graphics/sky_17_2k/sky_17_cubemap_2k/');
    const skyboxTexture = cubeTextureLoader.load([
      'px.png', 'nx.png',
      'py.png', 'ny.png',
      'pz.png', 'nz.png'
    ]);
    this.scene.background = skyboxTexture;
    this.scene.fog = new THREE.Fog(0x4a6080, 100, 300);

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

    this.createSkyRift();
  }

  createSkyRift() {
    this.skyRiftGroup = new THREE.Group();
    this.skyRiftGroup.position.set(0, 45, -30);
    this.skyRiftGroup.rotation.x = Math.PI / 4; // More tilted toward player

    // Main rift opening - elongated tear shape
    const riftShape = new THREE.Shape();
    riftShape.moveTo(0, -15);
    riftShape.bezierCurveTo(8, -10, 10, -3, 10, 0);
    riftShape.bezierCurveTo(10, 3, 8, 10, 0, 15);
    riftShape.bezierCurveTo(-8, 10, -10, 3, -10, 0);
    riftShape.bezierCurveTo(-10, -3, -8, -10, 0, -15);

    const riftGeom = new THREE.ShapeGeometry(riftShape);
    const riftMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95
    });
    const riftCore = new THREE.Mesh(riftGeom, riftMat);
    this.skyRiftGroup.add(riftCore);

    // Inner glow layer
    const innerGlowShape = new THREE.Shape();
    innerGlowShape.moveTo(0, -13);
    innerGlowShape.bezierCurveTo(7, -9, 8.5, -2.5, 8.5, 0);
    innerGlowShape.bezierCurveTo(8.5, 2.5, 7, 9, 0, 13);
    innerGlowShape.bezierCurveTo(-7, 9, -8.5, 2.5, -8.5, 0);
    innerGlowShape.bezierCurveTo(-8.5, -2.5, -7, -9, 0, -13);

    const innerGlowGeom = new THREE.ShapeGeometry(innerGlowShape);
    const innerGlowMat = new THREE.MeshBasicMaterial({
      color: 0x330055,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8
    });
    const innerGlow = new THREE.Mesh(innerGlowGeom, innerGlowMat);
    innerGlow.position.z = 0.1;
    this.skyRiftGroup.add(innerGlow);

    // Outer glow/energy ring
    const outerRingGeom = new THREE.RingGeometry(12, 18, 64);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: 0x6600aa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.3
    });
    const outerRing = new THREE.Mesh(outerRingGeom, outerRingMat);
    outerRing.scale.set(1, 1.5, 1);
    outerRing.position.z = -0.5;
    this.skyRiftGroup.add(outerRing);
    this.skyRiftOuterRing = outerRing;

    // Energy tendrils around the rift
    this.skyRiftTendrils = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const tendrilGeom = new THREE.PlaneGeometry(1.5, 8);
      const tendrilMat = new THREE.MeshBasicMaterial({
        color: 0x9933ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.4
      });
      const tendril = new THREE.Mesh(tendrilGeom, tendrilMat);

      const radius = 11 + Math.random() * 3;
      tendril.position.x = Math.cos(angle) * radius;
      tendril.position.y = Math.sin(angle) * radius * 1.5;
      tendril.position.z = -1;
      tendril.rotation.z = angle + Math.PI / 2;
      tendril.userData = {
        baseAngle: angle,
        radius: radius,
        speed: 0.3 + Math.random() * 0.3,
        phase: Math.random() * Math.PI * 2
      };

      this.skyRiftGroup.add(tendril);
      this.skyRiftTendrils.push(tendril);
    }

    // Floating particles/debris
    this.skyRiftParticles = [];
    for (let i = 0; i < 20; i++) {
      const particleGeom = new THREE.SphereGeometry(0.3 + Math.random() * 0.5, 6, 6);
      const particleMat = new THREE.MeshBasicMaterial({
        color: Math.random() > 0.5 ? 0x9933ff : 0x6600aa,
        transparent: true,
        opacity: 0.6
      });
      const particle = new THREE.Mesh(particleGeom, particleMat);

      const angle = Math.random() * Math.PI * 2;
      const radius = 5 + Math.random() * 10;
      particle.position.x = Math.cos(angle) * radius;
      particle.position.y = Math.sin(angle) * radius * 1.5;
      particle.position.z = Math.random() * 4 - 2;
      particle.userData = {
        orbitAngle: angle,
        orbitRadius: radius,
        orbitSpeed: 0.1 + Math.random() * 0.2,
        floatPhase: Math.random() * Math.PI * 2,
        floatSpeed: 0.5 + Math.random() * 0.5
      };

      this.skyRiftGroup.add(particle);
      this.skyRiftParticles.push(particle);
    }

    // Lightning bolts (static meshes that we'll animate opacity)
    this.skyRiftLightning = [];
    for (let i = 0; i < 4; i++) {
      const points = [];
      const startAngle = (i / 4) * Math.PI * 2;
      const startX = Math.cos(startAngle) * 8;
      const startY = Math.sin(startAngle) * 12;

      points.push(new THREE.Vector3(startX, startY, 0));
      let x = startX, y = startY;
      for (let j = 0; j < 5; j++) {
        x += (Math.random() - 0.5) * 4;
        y += (Math.random() - 0.5) * 4;
        points.push(new THREE.Vector3(x, y, 0));
      }
      // End toward center
      points.push(new THREE.Vector3(x * 0.3, y * 0.3, 0));

      const lightningGeom = new THREE.BufferGeometry().setFromPoints(points);
      const lightningMat = new THREE.LineBasicMaterial({
        color: 0xaa66ff,
        transparent: true,
        opacity: 0
      });
      const lightning = new THREE.Line(lightningGeom, lightningMat);
      lightning.userData = {
        nextFlash: Math.random() * 3000,
        flashDuration: 0
      };

      this.skyRiftGroup.add(lightning);
      this.skyRiftLightning.push(lightning);
    }

    this.scene.add(this.skyRiftGroup);
    this.skyRiftTime = 0;
  }

  updateSkyRift(delta) {
    if (!this.skyRiftGroup) return;

    this.skyRiftTime += delta;
    const time = this.skyRiftTime;

    // Animate outer ring pulsing
    if (this.skyRiftOuterRing) {
      this.skyRiftOuterRing.material.opacity = 0.25 + Math.sin(time * 0.5) * 0.1;
      this.skyRiftOuterRing.rotation.z = time * 0.05;
    }

    // Animate tendrils
    this.skyRiftTendrils.forEach(tendril => {
      const d = tendril.userData;
      const wave = Math.sin(time * d.speed + d.phase);
      tendril.scale.y = 1 + wave * 0.3;
      tendril.material.opacity = 0.3 + wave * 0.15;
      tendril.position.z = -1 + Math.sin(time * d.speed * 0.5 + d.phase) * 0.5;
    });

    // Animate particles orbiting
    this.skyRiftParticles.forEach(particle => {
      const d = particle.userData;
      d.orbitAngle += d.orbitSpeed * delta;
      particle.position.x = Math.cos(d.orbitAngle) * d.orbitRadius;
      particle.position.y = Math.sin(d.orbitAngle) * d.orbitRadius * 1.5;
      particle.position.z = Math.sin(time * d.floatSpeed + d.floatPhase) * 2;
      particle.material.opacity = 0.4 + Math.sin(time * 2 + d.floatPhase) * 0.2;
    });

    // Animate lightning flashes
    const now = performance.now();
    this.skyRiftLightning.forEach(lightning => {
      const d = lightning.userData;
      if (d.flashDuration > 0) {
        d.flashDuration -= delta * 1000;
        lightning.material.opacity = Math.max(0, d.flashDuration / 150);
      } else if (now > d.nextFlash) {
        // Flash!
        lightning.material.opacity = 0.8;
        d.flashDuration = 150 + Math.random() * 100;
        d.nextFlash = now + 2000 + Math.random() * 4000;

        // Regenerate lightning path
        const points = [];
        const startAngle = Math.random() * Math.PI * 2;
        const startX = Math.cos(startAngle) * 8;
        const startY = Math.sin(startAngle) * 12;
        points.push(new THREE.Vector3(startX, startY, 0));
        let x = startX, y = startY;
        for (let j = 0; j < 5; j++) {
          x += (Math.random() - 0.5) * 4;
          y += (Math.random() - 0.5) * 4;
          points.push(new THREE.Vector3(x, y, 0));
        }
        points.push(new THREE.Vector3(x * 0.3, y * 0.3, 0));
        lightning.geometry.setFromPoints(points);
      }
    });
  }

  setupStartScreen() {
    const startBtn = document.getElementById('start-btn');
    const usernameInput = document.getElementById('username');

    const savedName = localStorage.getItem('mmofps_username');
    if (savedName) {
      usernameInput.value = savedName;
    }

    const savedMap = localStorage.getItem('mmofps_map');
    if (savedMap) {
      const mapSelect = document.getElementById('map-select');
      if (mapSelect) mapSelect.value = savedMap;
      document.querySelectorAll('.map-card').forEach(card => {
        card.classList.toggle('active', card.dataset.map === savedMap);
      });
    }

    document.querySelectorAll('.map-card').forEach(card => {
      card.addEventListener('click', () => {
        document.querySelectorAll('.map-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        const mapSelect = document.getElementById('map-select');
        if (mapSelect) {
          mapSelect.value = card.dataset.map;
          localStorage.setItem('mmofps_map', card.dataset.map);
        }
      });
    });

    this.setupSkinPreview();

    startBtn.addEventListener('click', () => this.startGame());
    usernameInput.addEventListener('keydown', (e) => {
      if (e.code === 'Enter') this.startGame();
    });
  }

  setupSkinPreview() {
    const canvas = document.getElementById('skin-preview-canvas');
    if (!canvas) return;

    const wrapper = canvas.parentElement;
    const width = wrapper.clientWidth || 280;
    const height = wrapper.clientHeight || 340;

    this.skinPreview = {
      renderer: new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }),
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(35, width / height, 0.1, 100),
      model: null,
      animTime: 0,
      currentSkinIndex: 0,
      skins: [...AVAILABLE_SKINS],
      isDragging: false,
      rotation: 0,
      targetRotation: 0
    };

    const sp = this.skinPreview;
    sp.renderer.setSize(width, height);
    sp.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    sp.renderer.setClearColor(0x000000, 0);

    sp.camera.position.set(0, 1.0, 3.5);
    sp.camera.lookAt(0, 1.0, 0);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    sp.scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x00ffcc, 0.8);
    keyLight.position.set(2, 3, 2);
    sp.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xff3366, 0.3);
    fillLight.position.set(-2, 1, -1);
    sp.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x4488ff, 0.4);
    rimLight.position.set(0, 2, -3);
    sp.scene.add(rimLight);

    const savedSkin = localStorage.getItem('mmofps_skin');
    if (savedSkin && sp.skins.includes(savedSkin)) {
      sp.currentSkinIndex = sp.skins.indexOf(savedSkin);
    }

    this.loadSkinPreviewModel(sp.skins[sp.currentSkinIndex]);
    this.updateSkinThumbnails();

    document.querySelectorAll('.skin-thumb').forEach((thumb, index) => {
      thumb.addEventListener('click', () => {
        sp.currentSkinIndex = index;
        this.loadSkinPreviewModel(sp.skins[index]);
        this.updateSkinThumbnails();
      });
    });

    const prevBtn = document.getElementById('prev-skin');
    const nextBtn = document.getElementById('next-skin');

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        sp.currentSkinIndex = (sp.currentSkinIndex - 1 + sp.skins.length) % sp.skins.length;
        sp.targetRotation -= Math.PI * 2;
        this.loadSkinPreviewModel(sp.skins[sp.currentSkinIndex]);
        this.updateSkinThumbnails();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        sp.currentSkinIndex = (sp.currentSkinIndex + 1) % sp.skins.length;
        sp.targetRotation += Math.PI * 2;
        this.loadSkinPreviewModel(sp.skins[sp.currentSkinIndex]);
        this.updateSkinThumbnails();
      });
    }

    canvas.addEventListener('mousedown', (e) => {
      sp.isDragging = true;
      sp.lastMouseX = e.clientX;
    });

    canvas.addEventListener('mousemove', (e) => {
      if (sp.isDragging) {
        const deltaX = e.clientX - sp.lastMouseX;
        sp.targetRotation += deltaX * 0.01;
        sp.lastMouseX = e.clientX;
      }
    });

    canvas.addEventListener('mouseup', () => sp.isDragging = false);
    canvas.addEventListener('mouseleave', () => sp.isDragging = false);

    this.animateSkinPreview();
  }

  async loadSkinPreviewModel(skinUrl) {
    const sp = this.skinPreview;
    if (!sp) return;

    if (sp.model) {
      sp.scene.remove(sp.model);
      sp.model.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
    }

    try {
      sp.model = await minecraftSkinManager.createPlayerModel(skinUrl, 1.0);
      sp.model.position.y = 0;
      sp.scene.add(sp.model);

      const skinSelect = document.getElementById('skin-select');
      if (skinSelect) {
        skinSelect.value = skinUrl;
        localStorage.setItem('mmofps_skin', skinUrl);
      }
    } catch (e) {
      console.error('Failed to load skin preview:', e);
    }
  }

  updateSkinThumbnails() {
    const sp = this.skinPreview;
    if (!sp) return;

    document.querySelectorAll('.skin-thumb').forEach((thumb, index) => {
      thumb.classList.toggle('active', index === sp.currentSkinIndex);
    });
  }

  animateSkinPreview() {
    const sp = this.skinPreview;
    if (!sp || !sp.renderer) return;

    const animate = () => {
      if (!this.skinPreview) return;

      sp.animTime += 0.016;

      if (sp.model && sp.model.userData.pivots) {
        const pivots = sp.model.userData.pivots;
        const t = sp.animTime;

        const idleAmp = 0.08;
        const idleSpeed = 2;

        if (pivots.rightArm) {
          pivots.rightArm.rotation.x = Math.sin(t * idleSpeed) * idleAmp;
          pivots.rightArm.rotation.z = 0.05;
        }
        if (pivots.leftArm) {
          pivots.leftArm.rotation.x = Math.sin(t * idleSpeed + Math.PI) * idleAmp;
          pivots.leftArm.rotation.z = -0.05;
        }
        if (pivots.rightLeg) {
          pivots.rightLeg.rotation.x = Math.sin(t * idleSpeed * 0.5) * idleAmp * 0.3;
        }
        if (pivots.leftLeg) {
          pivots.leftLeg.rotation.x = Math.sin(t * idleSpeed * 0.5 + Math.PI) * idleAmp * 0.3;
        }
        if (pivots.head) {
          pivots.head.rotation.y = Math.sin(t * 0.5) * 0.1;
          pivots.head.rotation.x = Math.sin(t * 0.3) * 0.05;
        }

        sp.rotation += (sp.targetRotation - sp.rotation) * 0.1;
        sp.model.rotation.y = sp.rotation;
      }

      sp.renderer.render(sp.scene, sp.camera);
      requestAnimationFrame(animate);
    };

    animate();
  }

  getUsername() {
    const input = document.getElementById('username');
    const name = input.value.trim() || `Player${Math.floor(Math.random() * 1000)}`;
    localStorage.setItem('mmofps_username', name);
    return name;
  }

  async startGame() {
    this.playerName = this.getUsername();

    if (this.skinPreview) {
      this.skinPreview.renderer.dispose();
      this.skinPreview = null;
    }

    const noMonstersToggle = document.getElementById('no-monsters-toggle');
    this.noMonstersMode = noMonstersToggle ? noMonstersToggle.checked : false;

    const mapSelect = document.getElementById('map-select');
    this.selectedMapId = mapSelect ? mapSelect.value : 'arena_1';

    const skinSelect = document.getElementById('skin-select');
    this.selectedSkin = skinSelect ? skinSelect.value : AVAILABLE_SKINS[0];

    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');

    await this.lockPointer();

    this.initSpatialAudio();

    this.network = new Network(this);
    await this.network.connect(this.playerName, this.noMonstersMode, this.selectedMapId, this.selectedSkin);

    this.player = new Player(this.camera, this.scene, this.world);
    this.weaponSystem = new WeaponSystem(this.scene, this.camera, this.network);
    this.player.weaponSystem = this.weaponSystem;
    this.player.onTabDown = () => this.hud.showScoreboard();
    this.player.onTabUp = () => this.hud.hideScoreboard();
    this.player.onInteract = () => this.toggleShop();
    this.player.onCastSpell = () => this.castSpell();
    this.player.onWallrideStart = () => this.onWallrideStart();
    this.player.onWallrideEnd = () => this.onWallrideEnd();
    this.player.onWallJump = () => this.onWallJump();
    this.player.onDoubleJump = () => this.onDoubleJump();
    this.player.onDash = () => this.onDash();

    this.voiceChat.init(this.playerName, 'arena-1');

    this.spellCooldown = 0;
    this.spellCooldownMax = 8;
    this.activeAOEZones = [];

    this.hud.onBuy((itemId) => {
      this.network.sendBuyItem(itemId);
    });

    this.setupSettings();
    this.setupMusic();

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

  setupMusic() {
    this.musicTracks = [
      new Audio('/src/Sound/music-1.mp3'),
      new Audio('/src/Sound/music-2.mp3'),
      new Audio('/src/Sound/music-4.mp3'),
      new Audio('/src/Sound/music-5.mp3'),
      new Audio('/src/Sound/music-6.mp3')
    ];
    this.lastPlayedTrack = -1;

    this.bossMusic = new Audio('/src/Sound/music-3.mp3');
    this.bossMusic.loop = true;
    this.bossMusic.volume = this.musicVolume;

    this.musicTracks.forEach((track, index) => {
      track.volume = this.musicVolume;
      track.addEventListener('ended', () => {
        if (!this.isBossMusicPlaying) {
          this.playNextTrack();
        }
      });
    });

    document.addEventListener('click', () => {
      if (this.musicTracks[0].paused && !this.isBossMusicPlaying) {
        this.playNextTrack();
      }
      this.initSpatialAudio();
    }, { once: true });
  }

  playNextTrack() {
    if (this.isBossMusicPlaying) return;

    this.musicTracks.forEach(t => {
      t.pause();
      t.currentTime = 0;
    });

    // Pick a random track, but avoid repeating the same one
    let nextIndex;
    do {
      nextIndex = Math.floor(Math.random() * this.musicTracks.length);
    } while (nextIndex === this.lastPlayedTrack && this.musicTracks.length > 1);

    this.lastPlayedTrack = nextIndex;
    const track = this.musicTracks[nextIndex];
    track.play().catch(() => { });
  }

  playBossMusic() {
    this.isBossMusicPlaying = true;

    this.musicTracks.forEach(t => {
      t.pause();
    });

    this.bossMusic.currentTime = 0;
    this.bossMusic.play().catch(() => { });
  }

  stopBossMusic() {
    this.isBossMusicPlaying = false;
    this.bossMusic.pause();
    this.bossMusic.currentTime = 0;

    this.playNextTrack();
  }

  setMusicVolume(volume) {
    this.musicVolume = volume;
    this.musicTracks.forEach(t => t.volume = volume);
    this.bossMusic.volume = volume;
  }

  initSpatialAudio() {
    if (this.audioContext) return;

    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

    fetch('/src/Sound/fireball-launch.mp3')
      .then(res => res.arrayBuffer())
      .then(buffer => this.audioContext.decodeAudioData(buffer))
      .then(decoded => {
        this.fireballLaunchBuffer = decoded;
      })
      .catch(() => { });

    // Load monster sounds
    ['zombie-1', 'zombie-2', 'zombie-3'].forEach((name, index) => {
      fetch(`/src/Sound/${name}.mp3`)
        .then(res => res.arrayBuffer())
        .then(buffer => this.audioContext.decodeAudioData(buffer))
        .then(decoded => {
          this.monsterSoundBuffers.zombie[index] = decoded;
        })
        .catch(() => { });
    });

    fetch('/src/Sound/insects-chirp.mp3')
      .then(res => res.arrayBuffer())
      .then(buffer => this.audioContext.decodeAudioData(buffer))
      .then(decoded => {
        this.monsterSoundBuffers.insects = decoded;
      })
      .catch(() => { });
  }

  playSpatialFireballLaunch(position) {
    if (!this.audioContext || !this.fireballLaunchBuffer) return;

    const source = this.audioContext.createBufferSource();
    source.buffer = this.fireballLaunchBuffer;

    const panner = this.audioContext.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 5;
    panner.maxDistance = 100;
    panner.rolloffFactor = 1;

    panner.positionX.setValueAtTime(position.x, this.audioContext.currentTime);
    panner.positionY.setValueAtTime(position.y, this.audioContext.currentTime);
    panner.positionZ.setValueAtTime(position.z, this.audioContext.currentTime);

    const gain = this.audioContext.createGain();
    gain.gain.value = 0.6;

    source.connect(panner);
    panner.connect(gain);
    gain.connect(this.audioContext.destination);

    source.start(0);
  }

  playSpatialMonsterSound(position, type = 'zombie') {
    if (!this.audioContext) return;

    let buffer;
    if (type === 'zombie') {
      const zombieBuffers = this.monsterSoundBuffers.zombie.filter(b => b);
      if (zombieBuffers.length === 0) return;
      buffer = zombieBuffers[Math.floor(Math.random() * zombieBuffers.length)];
    } else if (type === 'insects') {
      buffer = this.monsterSoundBuffers.insects;
    }

    if (!buffer) return;

    const source = this.audioContext.createBufferSource();
    source.buffer = buffer;

    const panner = this.audioContext.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 3;
    panner.maxDistance = 40;
    panner.rolloffFactor = 1.5;

    panner.positionX.setValueAtTime(position.x, this.audioContext.currentTime);
    panner.positionY.setValueAtTime(position.y, this.audioContext.currentTime);
    panner.positionZ.setValueAtTime(position.z, this.audioContext.currentTime);

    const gain = this.audioContext.createGain();
    gain.gain.value = type === 'zombie' ? 0.5 : 0.3;

    source.connect(panner);
    panner.connect(gain);
    gain.connect(this.audioContext.destination);

    source.start(0);
  }

  startBurning() {
    this.isBurning = true;
    this.burnTimer = 3;
    this.burnDamageTimer = 0;

    this.hud.showBurnEffect(true);

    this.burnParticles.forEach(p => {
      if (p.parent) p.parent.remove(p);
    });
    this.burnParticles = [];

    for (let i = 0; i < 12; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.03, 0.12, 4),
        new THREE.MeshBasicMaterial({
          color: Math.random() > 0.5 ? 0xff4400 : 0xffaa00,
          transparent: true,
          opacity: 0.8
        })
      );
      flame.position.set(
        (Math.random() - 0.5) * 0.4,
        -0.3 + Math.random() * 0.3,
        -0.5 + (Math.random() - 0.5) * 0.3
      );
      flame.rotation.x = Math.PI;
      flame.userData = {
        baseY: flame.position.y,
        speed: 2 + Math.random() * 2,
        offset: Math.random() * Math.PI * 2
      };
      this.camera.add(flame);
      this.burnParticles.push(flame);
    }
  }

  updateBurning(delta) {
    if (!this.isBurning) return;

    this.burnTimer -= delta;
    this.burnDamageTimer += delta;

    if (this.burnDamageTimer >= 1) {
      this.burnDamageTimer = 0;
      if (this.player.isAlive) {
        this.player.health = Math.max(0, this.player.health - 5);
        this.hud.updateHealth(this.player.health, this.playerMaxHealth);
        this.network.sendBurnDamage(5);
      }
    }

    const time = performance.now() * 0.001;
    this.burnParticles.forEach(p => {
      const d = p.userData;
      p.position.y = d.baseY + Math.sin(time * d.speed + d.offset) * 0.05;
      p.scale.y = 0.8 + Math.sin(time * d.speed * 2 + d.offset) * 0.3;
      p.material.opacity = 0.5 + Math.sin(time * d.speed + d.offset) * 0.3;
    });

    if (this.burnTimer <= 0) {
      this.stopBurning();
    }
  }

  stopBurning() {
    this.isBurning = false;
    this.hud.showBurnEffect(false);

    this.burnParticles.forEach(p => {
      if (p.parent) p.parent.remove(p);
    });
    this.burnParticles = [];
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

  onMapChange(mapId) {
    if (this.world && this.world.mapId === mapId) return;

    console.log(`Map change received: ${mapId}`);

    if (this.world) {
      this.world.cleanup();
    }

    this.world = new World(this.scene, mapId);
    if (this.player) this.player.world = this.world;
    if (this.weaponSystem) this.weaponSystem.world = this.world;

    // Clear monsters and pickups as they will be re-spawned by new gameState
    this.monsters.forEach(m => this.scene.remove(m));
    this.monsters.clear();

    this.healthPickups.forEach(p => this.scene.remove(p));
    this.healthPickups.clear();

    this.hud.updateMapName(this.world.config.name);
    this.hud.showNotification(`Entering ${this.world.config.name}`, 'info');
  }

  onPlayerInit(data) {
    if (data.mapId && (!this.world || this.world.mapId !== data.mapId)) {
      if (this.world) this.world.cleanup();
      this.world = new World(this.scene, data.mapId);
      if (this.player) this.player.world = this.world;
      if (this.weaponSystem) this.weaponSystem.world = this.world;
      this.hud.updateMapName(this.world.config.name);
    }

    this.player.id = data.id;
    this.player.position.copy(new THREE.Vector3(
      data.players[data.id]?.position.x || 0,
      data.players[data.id]?.position.y || 2,
      data.players[data.id]?.position.z || 0
    ));

    if (data.players[data.id] && data.players[data.id].rotation) {
      this.player.setRotation(data.players[data.id].rotation.y, data.players[data.id].rotation.x);
    }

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
      this.playerLevel = playerData?.level || 1;
      this.playerXp = playerData?.xp || 0;
      this.playerMaxHealth = playerData?.maxHealth || 100;

      if (this.player) {
        this.player.health = playerData?.health || 100;
        this.player.maxHealth = this.playerMaxHealth;
      }

      this.hud.setShopData(data.shopItems, this.inventory);
      this.hud.updateCoins(this.playerCoins);
      this.hud.updateXp(this.playerXp, this.playerLevel, 0);
      this.hud.updateHealth(playerData?.health || 100, this.playerMaxHealth);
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

    if (data.healthPickups) {
      console.log('Health pickups received:', data.healthPickups);
      Object.values(data.healthPickups).forEach(p => this.createHealthPickup(p));
    }

    if (data.worldBoss) {
      this.onBossSpawn(data.worldBoss);
    }

    if (data.bossTimer) {
      this.bossTimer = data.bossTimer;
      this.hud.updateBossTimer(data.bossTimer);
    }

    if (data.roundState) {
      this.hud.updateRoundTimer(data.roundState.timeRemaining, data.roundState.phase);
    }

    if (data.team) {
      this.player.team = data.team;
      this.hud.showNotification(`You are on the ${data.team.toUpperCase()} Team`, 'info');
    }

    if (data.payloadState && this.world) {
      this.world.updatePayloadPositions(data.payloadState);
    }
  }

  createMonsterMesh(id) {
    const group = new THREE.Group();

    const torso = new THREE.Mesh(this.monsterGeometries.torso, this.monsterMaterials.body);
    torso.position.y = 0.8;
    torso.castShadow = true;
    group.add(torso);

    const spine1 = new THREE.Mesh(this.monsterGeometries.spine[0], this.monsterMaterials.bone);
    spine1.position.set(0, 1.1, 0);
    spine1.rotation.x = 0.2;
    group.add(spine1);
    const spine2 = new THREE.Mesh(this.monsterGeometries.spine[1], this.monsterMaterials.bone);
    spine2.position.set(0, 1.15, -0.3);
    spine2.rotation.x = 0.3;
    group.add(spine2);
    const spine3 = new THREE.Mesh(this.monsterGeometries.spine[2], this.monsterMaterials.bone);
    spine3.position.set(0, 1.1, -0.55);
    spine3.rotation.x = 0.4;
    group.add(spine3);

    const headGroup = new THREE.Group();
    const skull = new THREE.Mesh(this.monsterGeometries.skull, this.monsterMaterials.body);
    headGroup.add(skull);

    const jaw = new THREE.Mesh(this.monsterGeometries.jaw, this.monsterMaterials.body);
    jaw.position.set(0, -0.2, 0.05);
    headGroup.add(jaw);

    for (let i = 0; i < 6; i++) {
      const tooth = new THREE.Mesh(this.monsterGeometries.tooth, this.monsterMaterials.teeth);
      tooth.position.set(-0.12 + i * 0.05, -0.1, 0.25);
      tooth.rotation.x = Math.PI;
      headGroup.add(tooth);
    }

    headGroup.position.set(0, 0.85, 0.9);
    headGroup.rotation.x = -0.1;
    group.add(headGroup);

    const eye1 = new THREE.Mesh(this.monsterGeometries.eye, this.monsterMaterials.eye);
    eye1.position.set(0.12, 0.1, 0.22);
    headGroup.add(eye1);
    const eyeGlow1 = new THREE.Mesh(this.monsterGeometries.eyeGlow, this.monsterMaterials.eyeGlow);
    eyeGlow1.position.copy(eye1.position);
    headGroup.add(eyeGlow1);

    const eye2 = new THREE.Mesh(this.monsterGeometries.eye, this.monsterMaterials.eye);
    eye2.position.set(-0.12, 0.1, 0.22);
    headGroup.add(eye2);
    const eyeGlow2 = new THREE.Mesh(this.monsterGeometries.eyeGlow, this.monsterMaterials.eyeGlow);
    eyeGlow2.position.copy(eye2.position);
    headGroup.add(eyeGlow2);

    // REMOVED PointLight from monster head for optimization

    const legs = [];
    const armJoints = [];
    const legPositions = [
      { x: 0.5, z: 0.4, isArm: true },
      { x: -0.5, z: 0.4, isArm: true },
      { x: 0.4, z: -0.5, isArm: false },
      { x: -0.4, z: -0.5, isArm: false }
    ];

    legPositions.forEach((pos, index) => {
      const limbGroup = new THREE.Group();

      if (pos.isArm) {
        const upperArm = new THREE.Mesh(this.monsterGeometries.limbUpper, this.monsterMaterials.bone);
        upperArm.position.y = -0.3;
        limbGroup.add(upperArm);

        const elbowJoint = new THREE.Group();
        elbowJoint.position.y = -0.6;

        const lowerArm = new THREE.Mesh(this.monsterGeometries.limbLower, this.monsterMaterials.bone);
        lowerArm.position.y = -0.4;
        elbowJoint.add(lowerArm);

        const clawGroup = new THREE.Group();
        clawGroup.position.y = -0.85;

        for (let c = 0; c < 3; c++) {
          const claw = new THREE.Mesh(this.monsterGeometries.claw, this.monsterMaterials.teeth);
          claw.position.set(-0.05 + c * 0.05, -0.1, 0);
          claw.rotation.x = Math.PI + 0.3;
          clawGroup.add(claw);
        }
        elbowJoint.add(clawGroup);

        limbGroup.add(elbowJoint);
        armJoints.push({ limb: limbGroup, elbow: elbowJoint, index });
      } else {
        const upperLeg = new THREE.Mesh(this.monsterGeometries.legUpper, this.monsterMaterials.bone);
        upperLeg.position.y = -0.25;
        limbGroup.add(upperLeg);

        const knee = new THREE.Group();
        knee.position.y = -0.5;

        const lowerLeg = new THREE.Mesh(this.monsterGeometries.legLower, this.monsterMaterials.bone);
        lowerLeg.position.y = -0.22;
        knee.add(lowerLeg);

        limbGroup.add(knee);
        armJoints.push({ limb: limbGroup, elbow: knee, index });
      }

      limbGroup.position.set(pos.x, 0.8, pos.z);
      group.add(limbGroup);
      legs.push(limbGroup);
    });

    group.userData = {
      legs: legs,
      armJoints: armJoints,
      headGroup: headGroup,
      eyeGlows: [eyeGlow1, eyeGlow2]
    };

    return group;
  }

  addMonster(monsterData) {
    if (this.monsters.has(monsterData.id)) return;

    let group;
    // Object Pooling: Try to get from pool
    const pooled = this.monsterPool.find(m => !m.userData.isActive);
    if (pooled) {
      group = pooled;
    } else {
      group = this.createMonsterMesh(monsterData.id);
      this.monsterPool.push(group);
    }

    group.visible = true;
    group.userData.isActive = true;
    group.userData.id = monsterData.id;
    group.userData.health = monsterData.health;
    group.userData.maxHealth = monsterData.maxHealth;
    group.userData.animTime = Math.random() * Math.PI * 2;
    group.userData.twitchTime = 0;
    group.userData.lastTwitch = 0;
    group.userData.isDying = false;
    group.userData.isRespawning = false;

    group.position.set(monsterData.position.x, monsterData.position.y, monsterData.position.z);
    group.rotation.y = monsterData.rotation || 0;

    if (!group.parent) {
      this.scene.add(group);
    }

    this.monsters.set(monsterData.id, group);
  }

  updateMonster(id, data) {
    const monster = this.monsters.get(id);
    if (!monster) {
      this.addMonster(data);
      return;
    }

    if (monster.userData.isDying || monster.userData.isRespawning) {
      return;
    }

    monster.userData.health = data.health;

    if (data.health <= 0) {
      return;
    }

    monster.position.lerp(new THREE.Vector3(data.position.x, data.position.y, data.position.z), 0.3);
    monster.rotation.y = data.rotation;

    // Throttle animation updates for performance
    monster.userData.animTime += 0.2;
    const t = monster.userData.animTime;

    // Simplified twitch calculation
    const twitchInterval = 1.5;
    monster.userData.twitchTime = (monster.userData.twitchTime || 0) + 0.016;
    if (monster.userData.twitchTime > twitchInterval) {
      monster.userData.twitchTime = 0;
      monster.userData.twitchOffset = (Math.random() - 0.5) * 0.3;
    }
    const twitch = monster.userData.twitchOffset || 0;

    // Simplified limb animation
    const armJoints = monster.userData.armJoints;
    if (armJoints) {
      const sinT15 = Math.sin(t * 1.5);
      const sinT2 = Math.sin(t * 2);

      armJoints.forEach((joint, i) => {
        const isArm = i < 2;
        if (isArm) {
          joint.limb.rotation.x = sinT15 * 0.4 + 0.3;
          joint.limb.rotation.z = (i === 0 ? 1 : -1) * (0.3 + sinT2 * 0.15);
          joint.elbow.rotation.x = sinT2 * 0.5 - 0.8 + twitch;
        } else {
          joint.limb.rotation.x = sinT15 * 0.35;
          joint.elbow.rotation.x = sinT2 * 0.4 - 0.3;
        }
      });
    }

    // Simplified head animation
    const headGroup = monster.userData.headGroup;
    if (headGroup) {
      headGroup.rotation.x = -0.1 + Math.sin(t * 3) * 0.08 + twitch * 0.5;
      headGroup.rotation.y = Math.sin(t * 1.2) * 0.15;
    }

    // Simplified eye glow - just opacity, no scale change
    const eyeGlows = monster.userData.eyeGlows;
    if (eyeGlows) {
      const pulse = 0.3 + Math.sin(t * 8) * 0.2;
      eyeGlows[0].material.opacity = pulse;
      eyeGlows[1].material.opacity = pulse;
    }

    monster.position.y = data.position.y + Math.sin(t * 4) * 0.03;

    // Monster sounds - spatialized and occasional
    if (this.player && this.audioContext) {
      const now = performance.now();
      const dx = monster.position.x - this.player.position.x;
      const dz = monster.position.z - this.player.position.z;
      const distSq = dx * dx + dz * dz;

      // Zombie growl when close to player
      if (distSq < 400 && now - this.lastMonsterSoundTime > 3000 && Math.random() < 0.08) {
        this.playSpatialMonsterSound(monster.position, 'zombie');
        this.lastMonsterSoundTime = now;
      }
      // Insect chirp when at medium distance
      else if (distSq < 900 && now - this.lastMonsterSoundTime > 5000 && Math.random() < 0.05) {
        this.playSpatialMonsterSound(monster.position, 'insects');
        this.lastMonsterSoundTime = now;
      }
    }
  }

  onMonsterHit(data) {
    const monster = this.monsters.get(data.id);
    if (monster) {
      monster.userData.health = data.health;

      // Only show hitmarker if local player is the attacker
      if (data.attackerId === this.network.socket.id) {
        const maxHp = data.maxHealth || monster.userData.maxHealth || 50;
        const hpPercent = Math.max(0, (data.health / maxHp) * 100);
        this.hud.showHitmarker(false, hpPercent);

        if (data.damage) {
          this.showDamageText(monster.position.clone().add(new THREE.Vector3(0, 1.5, 0)), data.damage, false);
        }
      }
    }
  }

  onMonsterDeath(data) {
    const monster = this.monsters.get(data.id);
    if (monster) {
      this.playMonsterDeathAnimation(monster);
    }

    if (data.killerId === this.player?.id) {
      this.weaponSystem?.addKill();

      // Random kill voice line (20% chance)
      if (Math.random() < 0.2) {
        const voice = this.killVoices[Math.floor(Math.random() * this.killVoices.length)];
        voice.currentTime = 0;
        voice.play().catch(() => { });
      }
    }
  }

  playMonsterDeathAnimation(monster) {
    monster.userData.isDying = true;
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
    // Reduced from 8 to 5 particles
    for (let i = 0; i < 5; i++) {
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
      p.userData.maxLife = 0.8;
      p.visible = true;
      this.scene.add(p);
    }
  }

  onMonsterRespawn(data) {
    const monster = this.monsters.get(data.id);
    if (monster) {
      monster.userData.isRespawning = true;
      const portalPos = new THREE.Vector3(data.position.x, data.position.y + 0.5, data.position.z);
      this.createDarkPortal(portalPos, () => {
        monster.userData.isDying = false;
        monster.userData.isRespawning = false;
        monster.userData.health = data.health;
        monster.position.set(data.position.x, data.position.y, data.position.z);
        monster.visible = true;
      });
    }
  }

  createDarkPortal(position, onComplete) {
    const portalGroup = new THREE.Group();
    portalGroup.position.copy(position);

    // Main portal ring
    const ringGeom = new THREE.RingGeometry(0.1, 1.5, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x220033,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });
    const ring = new THREE.Mesh(ringGeom, ringMat);
    ring.rotation.x = -Math.PI / 2;
    portalGroup.add(ring);

    // Inner swirl
    const swirlGeom = new THREE.CircleGeometry(1.4, 32);
    const swirlMat = new THREE.MeshBasicMaterial({
      color: 0x110022,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    const swirl = new THREE.Mesh(swirlGeom, swirlMat);
    swirl.rotation.x = -Math.PI / 2;
    swirl.position.y = 0.01;
    portalGroup.add(swirl);

    // Outer glow ring
    const glowGeom = new THREE.RingGeometry(1.3, 1.8, 32);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x6600aa,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0
    });
    const glow = new THREE.Mesh(glowGeom, glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.02;
    portalGroup.add(glow);

    // Particle tendrils rising from portal
    const tendrils = [];
    for (let i = 0; i < 8; i++) {
      const tendrilGeom = new THREE.SphereGeometry(0.08, 6, 6);
      const tendrilMat = new THREE.MeshBasicMaterial({
        color: 0x9933ff,
        transparent: true,
        opacity: 0
      });
      const tendril = new THREE.Mesh(tendrilGeom, tendrilMat);
      const angle = (i / 8) * Math.PI * 2;
      tendril.userData = {
        angle: angle,
        radius: 0.8 + Math.random() * 0.4,
        speed: 1 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2
      };
      tendril.position.set(
        Math.cos(angle) * tendril.userData.radius,
        0,
        Math.sin(angle) * tendril.userData.radius
      );
      portalGroup.add(tendril);
      tendrils.push(tendril);
    }

    this.scene.add(portalGroup);

    // Animation
    const startTime = performance.now();
    const duration = 1500; // 1.5 seconds
    const spawnDelay = 800; // Monster appears after 0.8s
    let spawned = false;

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Phase 1: Portal opens (0-0.3)
      if (progress < 0.3) {
        const t = progress / 0.3;
        const ease = 1 - Math.pow(1 - t, 3);
        ring.scale.set(ease, ease, ease);
        ringMat.opacity = ease * 0.8;
        swirlMat.opacity = ease * 0.9;
        glowMat.opacity = ease * 0.6;
        tendrils.forEach(tendril => {
          tendril.material.opacity = ease * 0.7;
        });
      }
      // Phase 2: Active swirling (0.3-0.7)
      else if (progress < 0.7) {
        ringMat.opacity = 0.8;
        swirlMat.opacity = 0.9;
        glowMat.opacity = 0.6 + Math.sin(elapsed * 0.01) * 0.2;

        // Swirl rotation
        swirl.rotation.z = elapsed * 0.005;
        glow.rotation.z = -elapsed * 0.003;

        // Tendrils rise and swirl
        tendrils.forEach(tendril => {
          const d = tendril.userData;
          tendril.position.x = Math.cos(d.angle + elapsed * 0.003 * d.speed) * d.radius;
          tendril.position.z = Math.sin(d.angle + elapsed * 0.003 * d.speed) * d.radius;
          tendril.position.y = Math.sin(elapsed * 0.008 + d.phase) * 0.5 + 0.5;
          tendril.material.opacity = 0.7 + Math.sin(elapsed * 0.01 + d.phase) * 0.3;
        });
      }
      // Phase 3: Portal closes (0.7-1.0)
      else {
        const t = (progress - 0.7) / 0.3;
        const ease = 1 - t;
        ringMat.opacity = ease * 0.8;
        swirlMat.opacity = ease * 0.9;
        glowMat.opacity = ease * 0.6;
        ring.scale.set(ease, ease, ease);
        swirl.scale.set(ease, ease, ease);
        glow.scale.set(ease, ease, ease);
        tendrils.forEach(tendril => {
          tendril.material.opacity = ease * 0.7;
          tendril.position.y *= 0.95;
        });
      }

      // Spawn monster
      if (!spawned && elapsed >= spawnDelay) {
        spawned = true;
        if (onComplete) onComplete();
      }

      // Continue or cleanup
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.scene.remove(portalGroup);
        ringGeom.dispose();
        ringMat.dispose();
        swirlGeom.dispose();
        swirlMat.dispose();
        glowGeom.dispose();
        glowMat.dispose();
        tendrils.forEach(t => {
          t.geometry.dispose();
          t.material.dispose();
        });
      }
    };

    animate();
  }

  createHealthPickupMesh(pickupData) {
    const group = new THREE.Group();

    const vertBar = new THREE.Mesh(this.pickupGeometries.vertBar, this.pickupMaterials.cross);
    group.add(vertBar);

    const horizBar = new THREE.Mesh(this.pickupGeometries.horizBar, this.pickupMaterials.cross);
    group.add(horizBar);

    const glow = new THREE.Mesh(this.pickupGeometries.glow, this.pickupMaterials.glow);
    group.add(glow);

    // Reduced to 2 particles for performance
    const particles = [];
    for (let i = 0; i < 2; i++) {
      const particle = new THREE.Mesh(this.pickupGeometries.particle, this.pickupMaterials.particle.clone());
      particle.userData = {
        angle: (i / 2) * Math.PI * 2,
        speed: 1 + Math.random() * 0.5,
        radius: 0.6,
        yOffset: Math.random() * 0.5
      };
      group.add(particle);
      particles.push(particle);
    }

    group.userData = {
      particles: particles,
      glow: glow,
      time: Math.random() * Math.PI * 2
    };

    return group;
  }

  createHealthPickup(pickupData) {
    if (!this.scene) {
      console.warn('Scene not ready for health pickup');
      return;
    }

    if (this.healthPickups.has(pickupData.id)) return;

    let group;
    const pooled = this.healthPickupPool.find(p => !p.userData.isActive);
    if (pooled) {
      group = pooled;
    } else {
      group = this.createHealthPickupMesh(pickupData);
      this.healthPickupPool.push(group);
    }

    group.visible = true;
    group.userData.isActive = true;
    group.userData.id = pickupData.id;
    group.userData.healAmount = pickupData.healAmount;
    group.userData.baseY = pickupData.y;
    group.position.set(pickupData.x, pickupData.y, pickupData.z);

    if (!group.parent) {
      this.scene.add(group);
    }

    this.healthPickups.set(pickupData.id, group);
    console.log('Health pickup activated:', pickupData.id, 'at', pickupData.x, pickupData.y, pickupData.z);
  }

  updateHealthPickups(delta) {
    if (!this.healthPickups) return;

    this.healthPickups.forEach(pickup => {
      if (!pickup.visible) return;

      if (pickup.userData.baseY === undefined) {
        pickup.userData.baseY = pickup.position.y;
      }

      pickup.userData.time += delta * 2;
      const t = pickup.userData.time;

      pickup.rotation.y += delta * 1.5;
      pickup.position.y = pickup.userData.baseY + Math.sin(t) * 0.15;

      // Simplified glow animation
      const glowScale = 1 + Math.sin(t * 2) * 0.1;
      pickup.userData.glow.scale.setScalar(glowScale);

      // Simplified particle animation
      pickup.userData.particles.forEach(particle => {
        const p = particle.userData;
        const angle = p.angle + t * p.speed;
        particle.position.x = Math.cos(angle) * p.radius;
        particle.position.z = Math.sin(angle) * p.radius;
        particle.position.y = p.yOffset + Math.sin(t * 2) * 0.2;
      });
    });
  }

  onHealthPickup(data) {
    this.player.health = data.health;
    this.hud.updateHealth(data.health, this.playerMaxHealth);
    this.hud.showHealEffect(data.healAmount);
  }

  onPickupCollected(data) {
    const pickup = this.healthPickups.get(data.pickupId);
    if (pickup) {
      pickup.visible = false;
      pickup.userData.isActive = false;
      this.createPickupCollectEffect(pickup.position.clone());
    }
  }

  onPickupRespawn(data) {
    const pickup = this.healthPickups.get(data.pickupId);
    if (pickup) {
      pickup.visible = true;
      pickup.userData.isActive = true;
      this.createPickupSpawnEffect(pickup.position.clone());
    }
  }

  createPickupCollectEffect(position) {
    // Reduced particle count for performance
    for (let i = 0; i < 6; i++) {
      const p = this.getParticle();
      if (!p) continue;

      p.material.color.setHex(0x00ff44);
      p.material.opacity = 1;
      p.position.copy(position);
      p.scale.setScalar(1.5);

      p.userData.velocity.set(
        (Math.random() - 0.5) * 4,
        Math.random() * 3 + 2,
        (Math.random() - 0.5) * 4
      );
      p.userData.life = 0;
      p.userData.maxLife = 0.8;
      p.visible = true;
      this.scene.add(p);
    }
  }

  createPickupSpawnEffect(position) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.1, 0.3, 32),
      new THREE.MeshBasicMaterial({ color: 0x00ff44, transparent: true, opacity: 1, side: THREE.DoubleSide })
    );
    ring.position.copy(position);
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);

    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed > 0.5) {
        this.scene.remove(ring);
        return;
      }

      const scale = 1 + elapsed * 4;
      ring.scale.setScalar(scale);
      ring.material.opacity = 1 - elapsed * 2;

      requestAnimationFrame(animate);
    };
    animate();
  }

  // Airdrop system
  onAirdropWarning(data) {
    this.hud.showServerAlert({
      type: 'airdrop_warning',
      message: `AIRDROP dans ${data.timeLeft}s!`,
      icon: 'parachute'
    });
  }

  onAirdropSpawn(data) {
    this.createAirdropMesh(data);
  }

  createAirdropMesh(data) {
    if (this.activeAirdrop) {
      this.scene.remove(this.activeAirdrop);
    }

    const group = new THREE.Group();
    group.userData = { id: data.id, weapon: data.weapon, weaponType: data.weaponType };

    // Crate
    const crateGeo = new THREE.BoxGeometry(2, 1.5, 2);
    const crateMat = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      roughness: 0.8,
      metalness: 0.1
    });
    const crate = new THREE.Mesh(crateGeo, crateMat);
    crate.castShadow = true;
    group.add(crate);

    // Metal straps on crate
    const strapGeo = new THREE.BoxGeometry(2.1, 0.1, 0.15);
    const strapMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.8 });
    [-0.4, 0.4].forEach(y => {
      const strap = new THREE.Mesh(strapGeo, strapMat);
      strap.position.y = y;
      group.add(strap);
    });

    // Legendary glow effect
    const glowGeo = new THREE.BoxGeometry(2.2, 1.7, 2.2);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.3,
      side: THREE.BackSide
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    group.add(glow);

    // Parachute
    const parachuteGroup = new THREE.Group();

    // Canopy
    const canopyGeo = new THREE.SphereGeometry(3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: 0xff4400,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.rotation.x = Math.PI;
    canopy.position.y = 5;
    parachuteGroup.add(canopy);

    // Stripes on canopy
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const stripeGeo = new THREE.PlaneGeometry(0.4, 3);
      const stripeMat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xffffff : 0xff4400,
        side: THREE.DoubleSide
      });
      const stripe = new THREE.Mesh(stripeGeo, stripeMat);
      stripe.position.set(
        Math.sin(angle) * 1.5,
        5 - 1.5,
        Math.cos(angle) * 1.5
      );
      stripe.lookAt(0, 5, 0);
      parachuteGroup.add(stripe);
    }

    // Ropes
    const ropeMat = new THREE.LineBasicMaterial({ color: 0x222222 });
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const ropeGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(Math.sin(angle) * 2.5, 5, Math.cos(angle) * 2.5),
        new THREE.Vector3(Math.sin(angle) * 0.8, 0.75, Math.cos(angle) * 0.8)
      ]);
      const rope = new THREE.Line(ropeGeo, ropeMat);
      parachuteGroup.add(rope);
    }

    group.add(parachuteGroup);
    group.userData.parachute = parachuteGroup;
    group.userData.glow = glow;

    // Marker beam
    const beamGeo = new THREE.CylinderGeometry(0.1, 0.5, 100, 8);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.3
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = -50;
    group.add(beam);
    group.userData.beam = beam;

    group.position.set(data.position.x, data.position.y, data.position.z);
    this.scene.add(group);
    this.activeAirdrop = group;

    // Play airdrop sound
    this.hud.showServerAlert({
      type: 'airdrop',
      message: `AIRDROP EN ROUTE!`,
      icon: 'parachute'
    });
  }

  onAirdropUpdate(data) {
    if (!this.activeAirdrop || this.activeAirdrop.userData.id !== data.id) return;
    this.activeAirdrop.position.y = data.position.y;

    // Animate parachute sway
    const time = performance.now() * 0.001;
    if (this.activeAirdrop.userData.parachute) {
      this.activeAirdrop.userData.parachute.rotation.x = Math.sin(time * 2) * 0.1;
      this.activeAirdrop.userData.parachute.rotation.z = Math.cos(time * 1.5) * 0.1;
    }

    // Pulse glow
    if (this.activeAirdrop.userData.glow) {
      this.activeAirdrop.userData.glow.material.opacity = 0.2 + Math.sin(time * 4) * 0.15;
    }
  }

  onAirdropLanded(data) {
    if (!this.activeAirdrop || this.activeAirdrop.userData.id !== data.id) return;

    // Remove parachute
    if (this.activeAirdrop.userData.parachute) {
      this.activeAirdrop.remove(this.activeAirdrop.userData.parachute);
    }

    // Landing effect
    this.createAirdropLandingEffect(this.activeAirdrop.position.clone());

    this.hud.showServerAlert({
      type: 'airdrop',
      message: `AIRDROP au sol! ${this.activeAirdrop.userData.weaponType.toUpperCase()} LEGENDARY`,
      icon: 'gift'
    });
  }

  createAirdropLandingEffect(position) {
    // Dust ring
    const ringGeo = new THREE.RingGeometry(0.5, 3, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xccaa77,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(position);
    ring.position.y = 0.1;
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);

    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed > 0.8) {
        this.scene.remove(ring);
        ringGeo.dispose();
        ringMat.dispose();
        return;
      }
      const scale = 1 + elapsed * 3;
      ring.scale.setScalar(scale);
      ring.material.opacity = 0.8 * (1 - elapsed / 0.8);
      requestAnimationFrame(animate);
    };
    animate();

    // Particles
    for (let i = 0; i < 10; i++) {
      const p = this.getParticle();
      if (!p) continue;
      p.material.color.setHex(0xffaa00);
      p.material.opacity = 1;
      p.position.copy(position);
      p.scale.setScalar(1.5);
      const angle = (i / 10) * Math.PI * 2;
      p.userData.velocity.set(Math.cos(angle) * 5, 3 + Math.random() * 2, Math.sin(angle) * 5);
      p.userData.life = 0;
      p.userData.maxLife = 0.6;
      p.visible = true;
      this.scene.add(p);
    }
  }

  onAirdropCollected(data) {
    if (!this.activeAirdrop || this.activeAirdrop.userData.id !== data.id) return;

    // Collection effect
    this.createAirdropCollectEffect(this.activeAirdrop.position.clone());

    // Remove airdrop mesh
    this.scene.remove(this.activeAirdrop);
    this.activeAirdrop = null;

    // If it's us, update weapon and auto-equip
    if (data.playerId === this.player?.id) {
      if (this.weaponSystem) {
        // Sync inventory from server
        if (data.inventory) {
          this.inventory = data.inventory;
          this.weaponSystem.setInventory(data.inventory);
          this.hud.updateInventory(data.inventory);
        }
        // Auto-switch to the legendary weapon
        this.weaponSystem.switchWeapon(data.weaponType);
      }
      this.hud.showHealEffect(0, `${data.weaponType.toUpperCase()} LEGENDARY!`);
    }
  }

  createAirdropCollectEffect(position) {
    // Golden burst
    for (let i = 0; i < 15; i++) {
      const p = this.getParticle();
      if (!p) continue;
      p.material.color.setHex(0xffdd00);
      p.material.opacity = 1;
      p.position.copy(position);
      p.scale.setScalar(2);
      p.userData.velocity.set(
        (Math.random() - 0.5) * 8,
        Math.random() * 6 + 3,
        (Math.random() - 0.5) * 8
      );
      p.userData.life = 0;
      p.userData.maxLife = 1;
      p.visible = true;
      this.scene.add(p);
    }

    // Rising ring
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2, 0.1, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 1 })
    );
    ring.position.copy(position);
    ring.rotation.x = Math.PI / 2;
    this.scene.add(ring);

    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed > 1) {
        this.scene.remove(ring);
        ring.geometry.dispose();
        ring.material.dispose();
        return;
      }
      ring.position.y = position.y + elapsed * 5;
      ring.scale.setScalar(1 + elapsed * 2);
      ring.material.opacity = 1 - elapsed;
      requestAnimationFrame(animate);
    };
    animate();
  }

  onAirdropExpired(data) {
    if (!this.activeAirdrop || this.activeAirdrop.userData.id !== data.id) return;

    // Fade out effect
    const airdrop = this.activeAirdrop;
    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed > 1) {
        this.scene.remove(airdrop);
        this.activeAirdrop = null;
        return;
      }
      airdrop.traverse(child => {
        if (child.material && child.material.transparent !== undefined) {
          child.material.opacity *= 0.95;
        }
      });
      requestAnimationFrame(animate);
    };
    animate();

    this.hud.showServerAlert({
      type: 'airdrop',
      message: 'Airdrop expiré!',
      icon: 'x'
    });
  }

  updateAirdrop(delta) {
    if (!this.activeAirdrop) return;

    const time = performance.now() * 0.001;

    // Animate glow
    if (this.activeAirdrop.userData.glow) {
      this.activeAirdrop.userData.glow.material.opacity = 0.2 + Math.sin(time * 4) * 0.15;
    }

    // Animate beam
    if (this.activeAirdrop.userData.beam) {
      this.activeAirdrop.userData.beam.material.opacity = 0.2 + Math.sin(time * 2) * 0.1;
    }

    // Floating effect when landed (no parachute)
    if (!this.activeAirdrop.userData.parachute?.parent) {
      this.activeAirdrop.position.y = 2 + Math.sin(time * 2) * 0.2;
      this.activeAirdrop.rotation.y += delta * 0.5;
    }
  }

  onBossSpawn(data) {
    this.worldBoss = data;
    this.createBossMesh(data);
    this.hud.showBossHealth(data.health, data.maxHealth);
    this.hud.showBossAlert('WORLD BOSS SPAWNED!');
    this.playBossMusic();
  }

  createBossMesh(bossData) {
    if (this.bossMesh) {
      this.scene.remove(this.bossMesh);
    }

    const group = new THREE.Group();

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x4a3a4a,
      emissive: 0x1a0a1a,
      emissiveIntensity: 0.2,
      metalness: 0.3,
      roughness: 0.8
    });

    const lavaMat = new THREE.MeshBasicMaterial({
      color: 0xff6600,
      transparent: true,
      opacity: 0.95
    });

    const lavaGlowMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 0.8
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 3), stoneMat);
    torso.position.y = 6;
    torso.castShadow = true;
    group.add(torso);

    const chestCore = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2, 0.5), lavaMat);
    chestCore.position.set(0, 6, 1.6);
    chestCore.userData.isWeakSpot = true;
    chestCore.userData.isBossWeakSpot = true;
    group.add(chestCore);

    const chestGlow = new THREE.PointLight(0xff6600, 8, 8);
    chestGlow.position.set(0, 6, 2);
    group.add(chestGlow);

    for (let i = 0; i < 6; i++) {
      const crack = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.8 + Math.random() * 0.5, 0.3),
        lavaGlowMat
      );
      crack.position.set(
        (Math.random() - 0.5) * 4,
        5 + Math.random() * 2,
        1.55
      );
      crack.rotation.z = (Math.random() - 0.5) * 0.5;
      group.add(crack);
    }

    const head = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2, 2), stoneMat);
    head.position.set(0, 9, 0.5);
    head.castShadow = true;
    group.add(head);

    const browLeft = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.8), stoneMat);
    browLeft.position.set(-0.7, 9.8, 1.2);
    browLeft.rotation.z = -0.3;
    group.add(browLeft);

    const browRight = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.8), stoneMat);
    browRight.position.set(0.7, 9.8, 1.2);
    browRight.rotation.z = 0.3;
    group.add(browRight);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const eye1 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.3), eyeMat);
    eye1.position.set(-0.6, 9.2, 1.1);
    group.add(eye1);
    const eye2 = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.3), eyeMat);
    eye2.position.set(0.6, 9.2, 1.1);
    group.add(eye2);

    const eyeLight = new THREE.PointLight(0xffaa00, 3, 4);
    eyeLight.position.set(0, 9.2, 1.5);
    group.add(eyeLight);

    const arms = [];
    [-1, 1].forEach(side => {
      const armGroup = new THREE.Group();

      const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), stoneMat);
      shoulder.position.set(side * 3.5, 7, 0);
      armGroup.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 3, 1.8), stoneMat);
      upperArm.position.set(side * 4, 4.5, 0);
      upperArm.castShadow = true;
      armGroup.add(upperArm);

      for (let i = 0; i < 3; i++) {
        const armCrack = new THREE.Mesh(
          new THREE.BoxGeometry(0.12, 0.6 + Math.random() * 0.4, 0.2),
          lavaGlowMat
        );
        armCrack.position.set(
          side * 4 + (Math.random() - 0.5) * 1.2,
          4 + Math.random() * 2,
          0.95
        );
        armGroup.add(armCrack);
      }

      const forearm = new THREE.Mesh(new THREE.BoxGeometry(2, 2.5, 2), stoneMat);
      forearm.position.set(side * 4.5, 1.5, 0);
      forearm.castShadow = true;
      armGroup.add(forearm);

      const fist = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), stoneMat);
      fist.position.set(side * 4.5, -0.5, 0);
      fist.castShadow = true;
      armGroup.add(fist);

      const fistGlow = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.8, 1.8),
        lavaMat
      );
      fistGlow.position.set(side * 4.5, -1.3, 0);
      armGroup.add(fistGlow);

      const fistLight = new THREE.PointLight(0xff4400, 5, 6);
      fistLight.position.set(side * 4.5, -1, 0);
      armGroup.add(fistLight);

      group.add(armGroup);
      arms.push(armGroup);
    });

    const legs = [];
    const legPositions = [
      { x: -2, z: 0.8 }, { x: 2, z: 0.8 },
      { x: -2, z: -0.8 }, { x: 2, z: -0.8 }
    ];

    legPositions.forEach((pos, idx) => {
      const legGroup = new THREE.Group();

      const upperLeg = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.5, 1.5), stoneMat);
      upperLeg.position.set(pos.x, 3, pos.z);
      upperLeg.castShadow = true;
      legGroup.add(upperLeg);

      const lowerLeg = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2, 1.3), stoneMat);
      lowerLeg.position.set(pos.x, 1, pos.z);
      lowerLeg.castShadow = true;
      legGroup.add(lowerLeg);

      for (let i = 0; i < 2; i++) {
        const legCrack = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.5 + Math.random() * 0.3, 0.15),
          lavaGlowMat
        );
        legCrack.position.set(
          pos.x + (Math.random() - 0.5) * 0.8,
          1.5 + Math.random() * 1.5,
          pos.z + 0.7
        );
        legGroup.add(legCrack);
      }

      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.6), stoneMat);
      foot.position.set(pos.x, 0.2, pos.z);
      foot.castShadow = true;
      legGroup.add(foot);

      const footLava = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.6, 1.4),
        lavaMat
      );
      footLava.position.set(pos.x, -0.3, pos.z);
      legGroup.add(footLava);

      const footLight = new THREE.PointLight(0xff4400, 4, 5);
      footLight.position.set(pos.x, 0, pos.z);
      legGroup.add(footLight);

      group.add(legGroup);
      legs.push({ group: legGroup, baseY: 0, pos: pos });
    });

    const aura = new THREE.PointLight(0xff3300, 12, 20);
    aura.position.y = 5;
    group.add(aura);

    group.scale.set(0.7, 0.7, 0.7);
    group.position.set(bossData.position.x, bossData.position.y, bossData.position.z);
    group.userData = {
      legs: legs,
      arms: arms,
      animTime: 0,
      aura: aura,
      body: torso,
      head: head,
      chestGlow: chestGlow,
      eyeLight: eyeLight
    };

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
    const arms = this.bossMesh.userData.arms;
    const ud = this.bossMesh.userData;

    if (data.state === 'chase') {
      if (legs) {
        const walkSpeed = 0.15;
        legs[0].group.position.y = Math.sin(ud.animTime) * walkSpeed;
        legs[1].group.position.y = Math.sin(ud.animTime + Math.PI) * walkSpeed;
        legs[2].group.position.y = Math.sin(ud.animTime + Math.PI) * walkSpeed;
        legs[3].group.position.y = Math.sin(ud.animTime) * walkSpeed;
      }

      if (arms) {
        arms[0].rotation.x = Math.sin(ud.animTime) * 0.2;
        arms[1].rotation.x = Math.sin(ud.animTime + Math.PI) * 0.2;
      }

      if (ud.body) {
        ud.body.position.y = 6 + Math.sin(ud.animTime * 2) * 0.15;
      }

    } else if (data.state === 'idle') {
      const breathe = Math.sin(ud.animTime * 0.5) * 0.08;

      if (ud.body) {
        ud.body.scale.y = 1 + breathe * 0.5;
        ud.body.position.y = 6 + breathe;
      }

      if (legs) {
        legs.forEach((leg, i) => {
          leg.group.position.y = Math.sin(ud.animTime * 0.3 + i) * 0.03;
        });
      }

      if (arms) {
        arms[0].rotation.z = Math.sin(ud.animTime * 0.4) * 0.05;
        arms[1].rotation.z = -Math.sin(ud.animTime * 0.4) * 0.05;
      }
    }

    if (ud.aura) {
      ud.aura.intensity = 10 + Math.sin(ud.animTime * 3) * 5;
    }
    if (ud.chestGlow) {
      ud.chestGlow.intensity = 6 + Math.sin(ud.animTime * 4) * 4;
    }
    if (ud.eyeLight) {
      ud.eyeLight.intensity = 2 + Math.sin(ud.animTime * 5) * 1.5;
    }
  }

  onBossHit(data) {
    this.hud.showBossHealth(data.health, data.maxHealth);

    // Only show hitmarker and damage text if local player is the attacker
    if (data.attackerId === this.network.socket.id) {
      this.hud.showHitmarker(data.isWeakSpot, (data.health / data.maxHealth) * 100);

      if (data.damage && this.bossMesh) {
        this.showDamageText(
          this.bossMesh.position.clone().add(new THREE.Vector3(0, 5, 0)),
          data.damage,
          false,
          data.isWeakSpot
        );
      }
    }
  }

  onBossDeath(data) {
    this.worldBoss = null;
    if (this.bossMesh) {
      this.playBossDeathAnimation();
    }
    this.hud.hideBossHealth();
    this.hud.showBossAlert(`BOSS DEFEATED BY ${data.killerName}!`);
    this.stopBossMusic();

    if (data.killerId === this.player?.id) {
      this.weaponSystem?.addKill();

      // Kill voice line for boss kill (50% chance - it's a boss after all!)
      if (Math.random() < 0.5) {
        const voice = this.killVoices[Math.floor(Math.random() * this.killVoices.length)];
        voice.currentTime = 0;
        voice.play().catch(() => { });
      }
    }
  }

  playBossDeathAnimation() {
    const boss = this.bossMesh;
    if (!boss) return;

    const bossPos = boss.position.clone();

    // Reduced from 25 to 12 particles
    for (let i = 0; i < 12; i++) {
      setTimeout(() => {
        const p = this.getParticle();
        if (!p) return;

        p.material.color.setHex(Math.random() > 0.3 ? 0xff4400 : 0xffaa00);
        p.material.opacity = 1;
        p.position.copy(bossPos);
        p.position.y += 3 + Math.random() * 4;
        p.position.x += (Math.random() - 0.5) * 6;
        p.position.z += (Math.random() - 0.5) * 4;
        p.scale.setScalar(4 + Math.random() * 3);

        p.userData.velocity.set(
          (Math.random() - 0.5) * 10,
          5 + Math.random() * 6,
          (Math.random() - 0.5) * 10
        );
        p.userData.life = 0;
        p.userData.maxLife = 1.5;
        p.visible = true;
        this.scene.add(p);
      }, i * 80);
    }

    // Reduced from 15 to 8 particles
    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        const p = this.getParticle();
        if (!p) return;

        p.material.color.setHex(0x4a3a4a);
        p.material.opacity = 0.9;
        p.position.copy(bossPos);
        p.position.y += 2 + Math.random() * 5;
        p.position.x += (Math.random() - 0.5) * 5;
        p.position.z += (Math.random() - 0.5) * 4;
        p.scale.setScalar(3 + Math.random() * 2);

        p.userData.velocity.set(
          (Math.random() - 0.5) * 8,
          3 + Math.random() * 4,
          (Math.random() - 0.5) * 8
        );
        p.userData.life = 0;
        p.userData.maxLife = 1;
        p.visible = true;
        this.scene.add(p);
      }, i * 120 + 200);
    }

    const startTime = performance.now();
    const animateDeath = () => {
      const elapsed = (performance.now() - startTime) / 1000;

      if (elapsed < 1.5) {
        boss.position.y -= 0.03;
        boss.rotation.x += 0.02;
        boss.scale.multiplyScalar(0.995);
        requestAnimationFrame(animateDeath);
      } else {
        if (this.bossMesh) {
          this.scene.remove(this.bossMesh);
          this.bossMesh = null;
        }
      }
    };
    animateDeath();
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

  onServerAlert(data) {
    this.hud.showServerAlert(data);

    if (data.type === 'monsterkill' && this.weaponSystem.sounds.monsterkill) {
      this.weaponSystem.sounds.monsterkill.currentTime = 0;
      this.weaponSystem.sounds.monsterkill.play().catch(() => { });
    }
  }

  onRoundTimer(data) {
    this.hud.updateRoundTimer(data.timeRemaining, data.phase);
  }

  onRoundEnd(data) {
    this.hud.showRoundEnd(data.rankings);
  }

  onRoundStart(data) {
    this.hud.hideRoundEnd();
    this.hud.showRoundStart();

    if (this.player && data.players[this.player.id]) {
      const playerData = data.players[this.player.id];
      this.player.position.set(
        playerData.position.x,
        playerData.position.y,
        playerData.position.z
      );
      this.player.userData.health = playerData.health;
      this.player.userData.maxHealth = playerData.maxHealth;
      this.player.userData.kills = playerData.kills;
      this.player.userData.deaths = playerData.deaths;
      this.player.userData.level = playerData.level;
      this.player.userData.xp = playerData.xp;
      this.player.userData.coins = playerData.coins;
      this.player.userData.inventory = playerData.inventory;

      this.hud.updateHealth(playerData.health, playerData.maxHealth);
      this.hud.updateXp(playerData.xp, playerData.level, 0);
      this.hud.updateCoins(playerData.coins, null);
      this.hud.updateInventory(playerData.inventory);

      if (this.weaponSystem) {
        this.weaponSystem.switchWeapon('pistol', 'common');
      }
    }
  }

  showDamageText(position, damage, isHeadshot, isCritical = false) {
    const sprite = this.getDamageText();
    if (!sprite) return;

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, 128, 64);

    let fontSize = 36;
    let color = '#ff4444';
    let scale = 1;
    let label = null;

    if (isCritical && isHeadshot) {
      fontSize = 52;
      color = '#ff0000';
      scale = 1.8;
      label = 'HEADSHOT!';
    } else if (isCritical) {
      fontSize = 52;
      color = '#ff0000';
      scale = 1.8;
      label = 'CRITICAL!';
    } else if (isHeadshot) {
      fontSize = 48;
      color = '#ffcc00';
      scale = 1.5;
    }

    ctx.font = `bold ${fontSize}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = '#000';
    ctx.lineWidth = isCritical ? 5 : 4;
    ctx.strokeText(damage.toString(), 64, 32);

    ctx.fillStyle = color;
    ctx.fillText(damage.toString(), 64, 32);

    if (label) {
      ctx.font = 'bold 14px Arial';
      ctx.fillStyle = isHeadshot ? '#ff6666' : '#ffaa00';
      ctx.fillText(label, 64, 56);
    }

    sprite.material.map.image = canvas;
    sprite.material.map.needsUpdate = true;
    sprite.material.opacity = 1;

    sprite.scale.set(scale, scale * 0.5, 1);
    sprite.position.copy(position);
    sprite.position.x += (Math.random() - 0.5) * 0.5;
    sprite.position.z += (Math.random() - 0.5) * 0.5;

    sprite.userData.velocity.set(
      (Math.random() - 0.5) * 2,
      isCritical ? 4 : 3 + Math.random() * 2,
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
    this.player.isShopOpen = this.shopOpen;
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

  async addRemotePlayer(playerData) {
    if (this.remotePlayers.has(playerData.id) || this.pendingRemotePlayers.has(playerData.id)) {
      return;
    }

    this.pendingRemotePlayers.add(playerData.id);

    const colorIndex = playerData.colorIndex || 0;
    const color = this.getPlayerColor(colorIndex);
    const skinUrl = playerData.skinUrl || AVAILABLE_SKINS[colorIndex % AVAILABLE_SKINS.length];

    let group;
    try {
      group = await minecraftSkinManager.createPlayerModel(skinUrl, 1.0);
    } catch (e) {
      group = await minecraftSkinManager.createPlayerModel(AVAILABLE_SKINS[0], 1.0);
    }

    this.pendingRemotePlayers.delete(playerData.id);

    if (this.remotePlayers.has(playerData.id)) {
      group.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      return;
    }

    group.position.set(playerData.position.x, playerData.position.y - 0.9, playerData.position.z);

    const pivots = group.userData.pivots;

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

    if (pivots.rightArm) {
      pivots.rightArm.add(weaponGroup);
      weaponGroup.position.set(0, -0.7, 0.15);
      weaponGroup.rotation.set(-Math.PI / 2, 0, 0);
    }

    const nameSprite = this.createNameSprite(playerData.name || 'Player', color);
    nameSprite.position.y = 2.1;
    group.add(nameSprite);

    group.userData = {
      ...group.userData,
      id: playerData.id,
      name: playerData.name || 'Player',
      health: playerData.health,
      weapon: playerData.weapon || 'pistol',
      weaponRarity: playerData.weaponRarity || 'common',
      weaponGroup: weaponGroup,
      nameSprite: nameSprite,
      color: color,
      rightArmPivot: pivots.rightArm,
      leftArmPivot: pivots.leftArm,
      rightLegPivot: pivots.rightLeg,
      leftLegPivot: pivots.leftLeg,
      headPivot: pivots.head,
      animTime: Math.random() * Math.PI * 2,
      lastPos: group.position.clone(),
      isMoving: false,
      isMinecraftSkin: true,
      isDead: !playerData.isAlive,
      isDying: false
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

  createVoiceIndicator() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#22cc66';
    ctx.beginPath();
    ctx.arc(32, 32, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎤', 32, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false
    });

    const sprite = new THREE.Sprite(material);
    sprite.scale.set(0.4, 0.4, 1);

    return sprite;
  }

  updateRemoteWeaponModel(mesh, weaponType, rarity = 'common') {
    const weaponGroup = mesh.userData.weaponGroup;
    if (!weaponGroup) return;

    // Clear existing weapon children
    while (weaponGroup.children.length > 0) {
      const child = weaponGroup.children[0];
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
      weaponGroup.remove(child);
    }

    const rarityColors = {
      common: 0x444455,
      rare: 0x4488ff,
      legendary: 0xffaa00
    };
    const color = rarityColors[rarity] || rarityColors.common;

    mesh.userData.weapon = weaponType;
    mesh.userData.weaponRarity = rarity;

    if (weaponType === 'katana') {
      // Create katana model for remote player (held vertically, blade up)
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0xccccdd,
        metalness: 1.0,
        roughness: 0.1
      });
      const handleMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
      const guardMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.9 });
      const wrapMat = new THREE.MeshStandardMaterial({ color: 0x8B0000 });

      // Blade (along Z axis, will be rotated to point up)
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.55), bladeMat);
      blade.position.set(0, 0, -0.32);
      weaponGroup.add(blade);

      // Blade tip
      const tipGeom = new THREE.ConeGeometry(0.02, 0.06, 4);
      const tip = new THREE.Mesh(tipGeom, bladeMat);
      tip.rotation.x = -Math.PI / 2;
      tip.position.set(0, 0, -0.62);
      weaponGroup.add(tip);

      // Guard
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.015, 8), guardMat);
      guard.rotation.x = Math.PI / 2;
      guard.position.set(0, 0, -0.04);
      weaponGroup.add(guard);

      // Handle
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.16, 8), handleMat);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(0, 0, 0.06);
      weaponGroup.add(handle);

      // Handle wraps
      for (let i = 0; i < 5; i++) {
        const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 6, 8), wrapMat);
        wrap.rotation.y = Math.PI / 2;
        wrap.position.set(0, 0, 0.0 + i * 0.025);
        weaponGroup.add(wrap);
      }

      weaponGroup.scale.set(1, 1, 1);
      if (mesh.userData.isMinecraftSkin) {
        weaponGroup.rotation.set(-Math.PI / 2 - 0.1, 0, 0);
        weaponGroup.position.set(0, -0.7, 0.15);
      } else {
        weaponGroup.rotation.set(-0.1, Math.PI, 0);
        weaponGroup.position.set(0.05, -0.06, 0.05);
      }
    } else {
      // Standard gun model
      const weaponMat = new THREE.MeshStandardMaterial({
        color: rarity === 'legendary' ? 0x442200 : rarity === 'rare' ? 0x223344 : 0x333344,
        metalness: 0.6,
        roughness: 0.3,
        emissive: new THREE.Color(rarity !== 'common' ? color : 0x000000),
        emissiveIntensity: rarity === 'legendary' ? 0.5 : rarity === 'rare' ? 0.3 : 0
      });

      const scales = {
        pistol: { x: 0.7, y: 0.7, z: 0.6 },
        smg: { x: 1, y: 0.9, z: 1.2 },
        sniper: { x: 0.9, y: 0.9, z: 2 },
        shotgun: { x: 1.1, y: 1, z: 1.3 },
        rocket: { x: 1.2, y: 1.2, z: 1.8 },
        raygun: { x: 0.9, y: 0.9, z: 1.1 }
      };
      const scale = scales[weaponType] || scales.pistol;

      const weaponBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.25), weaponMat);
      const weaponBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.3, 8), weaponMat);
      weaponBarrel.rotation.x = Math.PI / 2;
      weaponBarrel.position.z = -0.25;
      const weaponGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.06), weaponMat);
      weaponGrip.position.set(0, -0.08, 0.08);

      weaponGroup.add(weaponBody);
      weaponGroup.add(weaponBarrel);
      weaponGroup.add(weaponGrip);

      if (weaponType === 'shotgun' || weaponType === 'sniper' || weaponType === 'rocket') {
        const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.15), weaponMat);
        stock.position.set(0, 0, 0.2);
        weaponGroup.add(stock);
      }

      weaponGroup.scale.set(scale.x, scale.y, scale.z);
      if (mesh.userData.isMinecraftSkin) {
        weaponGroup.rotation.set(-Math.PI / 2, 0, 0);
        weaponGroup.position.set(0, -0.7, 0.15);
      } else {
        weaponGroup.rotation.set(1.6, Math.PI, 0);
        weaponGroup.position.set(0.05, -0.12, 0.1);
      }

      // Glow for rare/legendary
      if (rarity !== 'common') {
        const glow = new THREE.PointLight(color, rarity === 'legendary' ? 3 : 1.5, 2);
        glow.position.set(0, 0, -0.2);
        weaponGroup.add(glow);
      }
    }
  }

  updateRemotePlayer(playerId, data) {
    const mesh = this.remotePlayers.get(playerId);
    if (mesh) {
      if (data.isAlive && (mesh.userData.isDead || !mesh.visible)) {
        mesh.userData.isDead = false;
        mesh.userData.isDying = false;
        mesh.visible = true;
        mesh.traverse(child => {
          child.visible = true;
          if (child.material) {
            child.material.opacity = child.material._originalOpacity || 1;
          }
        });
      }

      if (mesh.userData.isDying) return;

      const newPos = new THREE.Vector3(data.position.x, data.position.y, data.position.z);
      const dx = newPos.x - mesh.userData.lastPos.x;
      const dz = newPos.z - mesh.userData.lastPos.z;
      const distMoved = Math.sqrt(dx * dx + dz * dz);

      mesh.userData.isMoving = distMoved > 0.01;
      mesh.userData.lastPos.copy(mesh.position);
      mesh.userData.isCrouching = data.isCrouching || false;
      mesh.userData.isWallriding = data.isWallriding || false;

      const crouchOffset = data.isCrouching ? 0.3 : 0;
      const yOffset = mesh.userData.isMinecraftSkin ? 0.9 : 1.0;
      newPos.y -= yOffset + crouchOffset;
      mesh.position.lerp(newPos, 0.3);
      mesh.rotation.y = data.rotation.y + Math.PI;

      const targetScaleY = data.isCrouching ? 0.6 : 1;
      mesh.scale.y += (targetScaleY - mesh.scale.y) * 0.2;

      if (data.isWallriding) {
        mesh.rotation.z = Math.sin(performance.now() * 0.01) * 0.1;
      } else {
        mesh.rotation.z *= 0.9;
      }

      if (data.weapon && data.weapon !== mesh.userData.weapon) {
        this.updateRemoteWeaponModel(mesh, data.weapon, data.weaponRarity || mesh.userData.weaponRarity);
      }
      if (data.weaponRarity && data.weaponRarity !== mesh.userData.weaponRarity) {
        this.updateRemoteWeaponModel(mesh, mesh.userData.weapon, data.weaponRarity);
      }
    }
  }

  animateRemotePlayers(delta) {
    if (!this.remotePlayers) return;
    this.remotePlayers.forEach(player => {
      if (!player.userData) return;

      const ud = player.userData;

      if (ud.isMoving) {
        ud.animTime += delta * 10;
      } else {
        ud.animTime += delta * 0.5;
      }

      const walkCycle = Math.sin(ud.animTime);
      const walkAmp = ud.isMoving ? 0.8 : 0.05;

      if (ud.isMinecraftSkin) {
        if (ud.rightLegPivot) {
          ud.rightLegPivot.rotation.x = walkCycle * walkAmp;
          ud.leftLegPivot.rotation.x = -walkCycle * walkAmp;
        }

        if (ud.leftArmPivot) {
          ud.leftArmPivot.rotation.x = walkCycle * walkAmp * 0.6;
          ud.leftArmPivot.rotation.z = -0.15;
        }

        if (ud.rightArmPivot) {
          ud.rightArmPivot.rotation.x = -1.4;
          ud.rightArmPivot.rotation.z = 0.25;
        }

        if (ud.headPivot && ud.isMoving) {
          ud.headPivot.rotation.y = Math.sin(ud.animTime * 0.5) * 0.08;
        }
      } else {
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
          if (ud.rightForearmPivot) {
            ud.rightForearmPivot.rotation.x = -0.4;
          }
        }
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

  castSpell() {
    if (!this.player.isAlive || this.spellCooldown > 0) return;
    if (this.weaponSystem.isCastingSpell || this.weaponSystem.isReloading) return;

    this.spellCooldown = this.spellCooldownMax;

    this.weaponSystem.startSpellCast((handWorldPos) => {
      this.fireSpellFromHand(handWorldPos);
    });
  }

  onWallrideStart() {
    // Create wallride particles attached to camera
    if (this.wallrideParticles) {
      this.wallrideParticles.forEach(p => this.camera.remove(p));
    }
    this.wallrideParticles = [];

    for (let i = 0; i < 6; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 4, 4),
        new THREE.MeshBasicMaterial({
          color: 0x00ffcc,
          transparent: true,
          opacity: 0.8
        })
      );
      spark.position.set(
        (Math.random() - 0.5) * 0.5,
        -0.8,
        -0.5 + (Math.random() - 0.5) * 0.3
      );
      spark.userData = {
        baseX: spark.position.x,
        speed: 3 + Math.random() * 2,
        offset: Math.random() * Math.PI * 2
      };
      this.camera.add(spark);
      this.wallrideParticles.push(spark);
    }

    // Show wallride indicator on HUD
    this.hud.showWallrideIndicator?.(true);

    // FOV Kick
    this.targetFov = 90;
  }

  onWallrideEnd() {
    // Remove wallride particles
    if (this.wallrideParticles) {
      this.wallrideParticles.forEach(p => {
        if (p.parent) p.parent.remove(p);
      });
      this.wallrideParticles = [];
    }

    this.hud.showWallrideIndicator?.(false);

    // Reset FOV
    this.targetFov = this.baseFov;
  }

  onWallJump() {
    // Create wall jump burst effect
    const burstCount = 8;
    for (let i = 0; i < burstCount; i++) {
      const p = this.getParticle();
      if (!p) continue;

      p.material.color.setHex(0x00ffcc);
      p.material.opacity = 1;
      p.position.copy(this.player.position);
      p.position.y -= 0.5;
      p.scale.setScalar(1);

      const angle = (i / burstCount) * Math.PI * 2;
      p.userData.velocity.set(
        Math.cos(angle) * 4,
        2 + Math.random() * 2,
        Math.sin(angle) * 4
      );
      p.userData.life = 0;
      p.userData.maxLife = 0.5;
      p.visible = true;
      this.scene.add(p);
    }
  }

  onDoubleJump() {
    // Create double jump air burst effect
    const burstCount = 6;
    for (let i = 0; i < burstCount; i++) {
      const p = this.getParticle();
      if (!p) continue;

      p.material.color.setHex(0xffffff);
      p.material.opacity = 0.8;
      p.position.copy(this.player.position);
      p.position.y -= 0.8;
      p.scale.setScalar(0.8);

      const angle = (i / burstCount) * Math.PI * 2;
      p.userData.velocity.set(
        Math.cos(angle) * 3,
        -2,
        Math.sin(angle) * 3
      );
      p.userData.life = 0;
      p.userData.maxLife = 0.4;
      p.visible = true;
      this.scene.add(p);
    }

    // Create air ring effect
    const ringGeo = new THREE.RingGeometry(0.1, 0.5, 16);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x88ccff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.copy(this.player.position);
    ring.position.y -= 0.8;
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);

    // Animate ring expansion
    const startTime = performance.now();
    const animateRing = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed < 0.3) {
        const scale = 1 + elapsed * 8;
        ring.scale.setScalar(scale);
        ring.material.opacity = 0.6 * (1 - elapsed / 0.3);
        requestAnimationFrame(animateRing);
      } else {
        this.scene.remove(ring);
        ringGeo.dispose();
        ringMat.dispose();
      }
    };
    animateRing();
  }

  onDash() {
    // Create speed lines effect
    const lineCount = 12;
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.player.yaw);

    for (let i = 0; i < lineCount; i++) {
      const line = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.02, 0.8),
        new THREE.MeshBasicMaterial({
          color: 0x88ccff,
          transparent: true,
          opacity: 0.7
        })
      );

      // Position around the player
      const angle = (i / lineCount) * Math.PI * 2;
      const radius = 0.4 + Math.random() * 0.3;
      line.position.copy(this.player.position);
      line.position.x += Math.cos(angle) * radius;
      line.position.y += (Math.random() - 0.5) * 1.5;
      line.position.z += Math.sin(angle) * radius;

      // Rotate to face backward (opposite of movement)
      line.lookAt(line.position.clone().sub(forward));

      this.scene.add(line);

      const startTime = performance.now();
      const duration = 150 + Math.random() * 100;

      const animate = () => {
        const elapsed = performance.now() - startTime;
        const t = elapsed / duration;

        if (t >= 1) {
          this.scene.remove(line);
          line.geometry.dispose();
          line.material.dispose();
          return;
        }

        // Move backward and fade
        line.position.addScaledVector(forward, -0.3);
        line.material.opacity = 0.7 * (1 - t);
        line.scale.z = 1 + t * 2;

        requestAnimationFrame(animate);
      };
      animate();
    }

    // Camera FOV punch effect
    const originalFOV = this.camera.fov;
    const startTime = performance.now();
    const animateFOV = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed < 0.15) {
        this.camera.fov = originalFOV + 15 * (1 - elapsed / 0.15);
        this.camera.updateProjectionMatrix();
        requestAnimationFrame(animateFOV);
      } else {
        this.camera.fov = originalFOV;
        this.camera.updateProjectionMatrix();
      }
    };
    animateFOV();
  }

  updateWallrideParticles(delta) {
    if (!this.wallrideParticles || !this.player?.isWallriding) return;

    const time = performance.now() * 0.001;
    this.wallrideParticles.forEach(p => {
      const d = p.userData;
      p.position.x = d.baseX + Math.sin(time * d.speed + d.offset) * 0.1;
      p.position.y = -0.8 + Math.sin(time * d.speed * 2 + d.offset) * 0.05;
      p.material.opacity = 0.5 + Math.sin(time * d.speed * 3) * 0.3;
    });
  }

  fireSpellFromHand(handWorldPos) {
    const origin = handWorldPos.clone();

    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(this.camera.quaternion);

    const raycaster = new THREE.Raycaster(origin, direction, 0, 60);

    const targets = [];

    this.scene.children.forEach(obj => {
      if (obj.isMesh && obj !== this.weaponSystem?.weaponGroup && obj !== this.weaponSystem?.spellHandGroup) {
        targets.push(obj);
      }
      if (obj.isGroup && obj !== this.weaponSystem?.weaponGroup && obj !== this.weaponSystem?.spellHandGroup) {
        obj.traverse(child => {
          if (child.isMesh) targets.push(child);
        });
      }
    });

    this.monsters.forEach(monster => {
      if (monster.visible) {
        monster.traverse(child => {
          if (child.isMesh) targets.push(child);
        });
      }
    });

    this.remotePlayers.forEach(player => {
      if (player.visible) {
        player.traverse(child => {
          if (child.isMesh) targets.push(child);
        });
      }
    });

    if (this.bossMesh && this.bossMesh.visible) {
      this.bossMesh.traverse(child => {
        if (child.isMesh) targets.push(child);
      });
    }

    const intersects = raycaster.intersectObjects(targets, false);

    let targetPoint = new THREE.Vector3();

    if (intersects.length > 0) {
      targetPoint.copy(intersects[0].point);
    } else {
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      raycaster.ray.intersectPlane(groundPlane, targetPoint);

      if (!targetPoint.x) {
        targetPoint.copy(origin).addScaledVector(direction, 40);
        targetPoint.y = 0;
      }
    }

    this.createSpellProjectile(origin, targetPoint);
    this.network.sendSpell({
      origin: { x: origin.x, y: origin.y, z: origin.z },
      target: { x: targetPoint.x, y: targetPoint.y, z: targetPoint.z }
    });
  }

  createSpellProjectile(origin, target) {
    const projectile = new THREE.Group();

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.9
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), coreMat);
    projectile.add(core);

    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x88aaff,
      transparent: true,
      opacity: 0.4
    });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 12), glowMat);
    projectile.add(glow);

    const light = new THREE.PointLight(0x4488ff, 5, 10);
    projectile.add(light);

    const electricParticles = [];
    for (let i = 0; i < 12; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 4, 4),
        new THREE.MeshBasicMaterial({ color: 0xaaccff, transparent: true, opacity: 0.8 })
      );
      spark.userData = {
        offset: new THREE.Vector3(
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 0.8
        ),
        speed: 5 + Math.random() * 5
      };
      projectile.add(spark);
      electricParticles.push(spark);
    }

    projectile.position.copy(origin);
    this.scene.add(projectile);

    const direction = target.clone().sub(origin).normalize();
    const distance = origin.distanceTo(target);
    const speed = 40;
    const duration = distance / speed;
    const startTime = performance.now();

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      const progress = Math.min(elapsed / duration, 1);

      projectile.position.lerpVectors(origin, target, progress);

      electricParticles.forEach((spark, i) => {
        const t = elapsed * spark.userData.speed + i;
        spark.position.x = Math.sin(t * 3) * spark.userData.offset.x;
        spark.position.y = Math.cos(t * 2.5) * spark.userData.offset.y;
        spark.position.z = Math.sin(t * 2) * spark.userData.offset.z;
        spark.material.opacity = 0.5 + Math.sin(t * 10) * 0.3;
      });

      glow.scale.setScalar(1 + Math.sin(elapsed * 15) * 0.2);
      light.intensity = 4 + Math.sin(elapsed * 20) * 2;

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.scene.remove(projectile);
        this.createAOEZone(target);
      }
    };

    animate();
  }

  createAOEZone(position) {
    const zone = new THREE.Group();
    zone.position.copy(position);
    zone.position.y = 0.05;

    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.15,
      side: THREE.DoubleSide
    });
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 24), sphereMat);
    sphere.position.y = 2.5;
    zone.add(sphere);

    const sphereWire = new THREE.Mesh(
      new THREE.SphereGeometry(5.05, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x88aaff, transparent: true, opacity: 0.3, wireframe: true })
    );
    sphereWire.position.y = 2.5;
    zone.add(sphereWire);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 5, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    zone.add(ring);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(2, 2.3, 32),
      new THREE.MeshBasicMaterial({ color: 0x88aaff, transparent: true, opacity: 0.4, side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    zone.add(innerRing);

    const groundMat = new THREE.MeshBasicMaterial({
      color: 0x2244aa,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(5, 32), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    zone.add(ground);

    const runeGeom = new THREE.PlaneGeometry(8, 8);
    const runeCanvas = document.createElement('canvas');
    runeCanvas.width = 256;
    runeCanvas.height = 256;
    const ctx = runeCanvas.getContext('2d');
    ctx.strokeStyle = '#4488ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(angle) * 120, 128 + Math.sin(angle) * 120);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(128, 128, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 128, 60, 0, Math.PI * 2);
    ctx.stroke();

    const runeTexture = new THREE.CanvasTexture(runeCanvas);
    const runeMat = new THREE.MeshBasicMaterial({
      map: runeTexture,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    const rune = new THREE.Mesh(runeGeom, runeMat);
    rune.rotation.x = -Math.PI / 2;
    rune.position.y = 0.01;
    zone.add(rune);

    const sparks = [];
    for (let i = 0; i < 20; i++) {
      const spark = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 4, 4),
        new THREE.MeshBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0.8 })
      );
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 4.5;
      spark.position.set(Math.cos(angle) * radius, 0.2 + Math.random() * 2, Math.sin(angle) * radius);
      spark.userData = { baseY: spark.position.y, speed: 2 + Math.random() * 3, angle };
      zone.add(spark);
      sparks.push(spark);
    }

    const light = new THREE.PointLight(0x4488ff, 8, 12);
    light.position.y = 1;
    zone.add(light);

    zone.userData = {
      ring, innerRing, rune, sparks, light, ground, sphere, sphereWire,
      startTime: performance.now(),
      duration: 5000
    };

    this.scene.add(zone);
    this.activeAOEZones.push(zone);
  }

  updateAOEZones(delta) {
    if (!this.activeAOEZones) return;
    for (let i = this.activeAOEZones.length - 1; i >= 0; i--) {
      const zone = this.activeAOEZones[i];
      const elapsed = performance.now() - zone.userData.startTime;
      const progress = elapsed / zone.userData.duration;

      if (progress >= 1) {
        this.scene.remove(zone);
        this.activeAOEZones.splice(i, 1);
        continue;
      }

      const time = elapsed / 1000;

      zone.userData.ring.rotation.z = time * 0.5;
      zone.userData.innerRing.rotation.z = -time * 0.8;
      zone.userData.rune.rotation.z = time * 0.3;

      const pulse = 0.4 + Math.sin(time * 5) * 0.2;
      zone.userData.ring.material.opacity = pulse * (1 - progress * 0.5);
      zone.userData.ground.material.opacity = 0.2 * (1 - progress * 0.5);

      const spherePulse = 0.1 + Math.sin(time * 3) * 0.05;
      zone.userData.sphere.material.opacity = spherePulse * (1 - progress * 0.5);
      zone.userData.sphereWire.material.opacity = (0.2 + Math.sin(time * 4) * 0.1) * (1 - progress * 0.5);
      zone.userData.sphereWire.rotation.y = time * 0.3;
      zone.userData.sphereWire.rotation.x = time * 0.2;

      if (zone.userData.light) {
        zone.userData.light.intensity = (6 + Math.sin(time * 8) * 3) * (1 - progress * 0.5);
      }

      zone.userData.sparks.forEach((spark, j) => {
        spark.position.y = spark.userData.baseY + Math.sin(time * spark.userData.speed + j) * 0.5;
        const newAngle = spark.userData.angle + time * 0.5;
        const radius = 2 + Math.sin(time * 2 + j) * 2;
        spark.position.x = Math.cos(newAngle) * radius;
        spark.position.z = Math.sin(newAngle) * radius;
        spark.material.opacity = (0.5 + Math.sin(time * 10 + j) * 0.3) * (1 - progress * 0.5);
      });

      // Reduced lightning arc frequency for performance
      if (Math.random() < 0.1) {
        const arcStart = new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          0.5,
          (Math.random() - 0.5) * 8
        );
        const arcEnd = new THREE.Vector3(
          (Math.random() - 0.5) * 8,
          2 + Math.random() * 2,
          (Math.random() - 0.5) * 8
        );
        this.createLightningArc(zone.position.clone().add(arcStart), zone.position.clone().add(arcEnd));
      }
    }
  }

  createLightningArc(start, end) {
    const points = [start];
    const segments = 5;
    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const point = start.clone().lerp(end, t);
      point.x += (Math.random() - 0.5) * 0.5;
      point.y += (Math.random() - 0.5) * 0.5;
      point.z += (Math.random() - 0.5) * 0.5;
      points.push(point);
    }
    points.push(end);

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({ color: 0x88ccff, transparent: true, opacity: 0.8 });
    const arc = new THREE.Line(geometry, material);
    this.scene.add(arc);

    setTimeout(() => {
      this.scene.remove(arc);
      geometry.dispose();
      material.dispose();
    }, 100);
  }

  onRemoteSpell(data) {
    const origin = new THREE.Vector3(data.origin.x, data.origin.y, data.origin.z);
    const target = new THREE.Vector3(data.target.x, data.target.y, data.target.z);
    this.createSpellProjectile(origin, target);
  }

  onSpellDamage(data) {
    if (data.targetId === this.player.id) {
      this.player.health = data.health;
      if (data.maxHealth) {
        this.playerMaxHealth = data.maxHealth;
        this.player.maxHealth = data.maxHealth;
      }
      this.hud.updateHealth(data.health, this.playerMaxHealth);
      this.hud.showDamageIndicator();
    }
  }

  onBossFireball(data) {
    const delay = data.delay || 0;
    const origin = new THREE.Vector3(data.origin.x, data.origin.y, data.origin.z);

    this.playSpatialFireballLaunch(origin);

    setTimeout(() => {
      this.createBossFireball(
        origin,
        new THREE.Vector3(data.target.x, data.target.y, data.target.z),
        data.type
      );
    }, delay);
  }

  createBossFireball(origin, target, type) {
    const fireball = new THREE.Group();

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xff4400,
      transparent: true,
      opacity: 0.95
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 12), coreMat);
    fireball.add(core);

    const innerGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff6600, transparent: true, opacity: 0.6 })
    );
    fireball.add(innerGlow);

    const outerGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.75, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xff2200, transparent: true, opacity: 0.3 })
    );
    fireball.add(outerGlow);

    const light = new THREE.PointLight(0xff4400, 8, 15);
    fireball.add(light);

    const flames = [];
    for (let i = 0; i < 8; i++) {
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.15, 0.4, 6),
        new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.7 })
      );
      flame.userData = {
        baseAngle: (i / 8) * Math.PI * 2,
        speed: 3 + Math.random() * 2
      };
      fireball.add(flame);
      flames.push(flame);
    }

    fireball.position.copy(origin);
    this.scene.add(fireball);

    const direction = target.clone().sub(origin);
    const distance = direction.length();
    direction.normalize();

    const speed = type === 'barrage' ? 35 : 25;
    const duration = distance / speed;
    const startTime = performance.now();

    const collisionRaycaster = new THREE.Raycaster();
    let lastPos = origin.clone();
    let hasExploded = false;

    const getColliders = () => {
      const colliders = [];
      this.scene.children.forEach(obj => {
        if (obj.isMesh && obj.geometry &&
          obj !== fireball &&
          !obj.userData.isParticle &&
          !obj.userData.isFireball) {
          colliders.push(obj);
        }
        if (obj.isGroup && obj !== fireball) {
          obj.traverse(child => {
            if (child.isMesh && child.geometry && !child.userData.isParticle) {
              colliders.push(child);
            }
          });
        }
      });
      return colliders;
    };

    const animate = () => {
      if (hasExploded) return;

      const elapsed = (performance.now() - startTime) / 1000;
      const progress = Math.min(elapsed / duration, 1);

      const prevPos = fireball.position.clone();

      fireball.position.lerpVectors(origin, target, progress);

      if (type !== 'targeted') {
        fireball.position.y = origin.y + (target.y - origin.y) * progress + Math.sin(progress * Math.PI) * 2;
      }

      const moveDir = fireball.position.clone().sub(prevPos);
      const moveDist = moveDir.length();

      if (moveDist > 0.01) {
        moveDir.normalize();
        collisionRaycaster.set(prevPos, moveDir);
        collisionRaycaster.far = moveDist + 0.5;

        const colliders = getColliders();
        const hits = collisionRaycaster.intersectObjects(colliders, false);

        if (hits.length > 0 && hits[0].distance < moveDist + 0.3) {
          hasExploded = true;
          this.scene.remove(fireball);
          this.createFireballExplosion(hits[0].point);
          return;
        }
      }

      flames.forEach((flame, i) => {
        const angle = flame.userData.baseAngle + elapsed * flame.userData.speed;
        flame.position.set(
          Math.cos(angle) * 0.5,
          Math.sin(angle) * 0.3,
          -0.3 - Math.random() * 0.2
        );
        flame.rotation.x = Math.PI / 2;
        flame.rotation.z = angle;
        flame.scale.y = 0.8 + Math.sin(elapsed * 10 + i) * 0.3;
      });

      innerGlow.scale.setScalar(1 + Math.sin(elapsed * 15) * 0.15);
      light.intensity = 6 + Math.sin(elapsed * 20) * 3;

      fireball.lookAt(target);

      lastPos.copy(fireball.position);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        hasExploded = true;
        this.scene.remove(fireball);
        this.createFireballExplosion(target);
      }
    };

    animate();
  }

  createFireballExplosion(position) {
    const explosion = new THREE.Group();
    explosion.position.copy(position);

    // Reduced geometry complexity
    const blastMat = new THREE.MeshBasicMaterial({
      color: 0xff6600,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const blast = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8), blastMat);
    explosion.add(blast);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff4400,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 1, 16), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.1;
    explosion.add(ring);

    this.scene.add(explosion);

    // Reduced from 12 to 6 particles
    for (let i = 0; i < 6; i++) {
      const p = this.getParticle();
      if (!p) continue;

      p.material.color.setHex(Math.random() > 0.5 ? 0xff4400 : 0xffaa00);
      p.material.opacity = 1;
      p.position.copy(position);
      p.scale.setScalar(1.5 + Math.random());

      p.userData.velocity.set(
        (Math.random() - 0.5) * 8,
        2 + Math.random() * 5,
        (Math.random() - 0.5) * 8
      );
      p.userData.life = 0;
      p.userData.maxLife = 0.6;
      p.visible = true;
      this.scene.add(p);
    }

    const startTime = performance.now();
    const animateExplosion = () => {
      const elapsed = (performance.now() - startTime) / 1000;

      if (elapsed > 0.4) {
        this.scene.remove(explosion);
        return;
      }

      const scale = 1 + elapsed * 8;
      blast.scale.setScalar(scale);
      blast.material.opacity = 0.8 * (1 - elapsed * 2.5);

      ring.scale.setScalar(1 + elapsed * 10);
      ring.material.opacity = 0.6 * (1 - elapsed * 2.5);

      requestAnimationFrame(animateExplosion);
    };

    animateExplosion();
  }

  onBossAnimation(data) {
    if (!this.bossMesh) return;

    const anim = data.anim;
    const ud = this.bossMesh.userData;

    if (anim === 'cast') {
      this.playBossCastAnimation();
    } else if (anim === 'melee') {
      this.playBossMeleeAnimation();
    } else if (anim === 'jump') {
      this.playBossJumpAnimation();
    } else if (anim === 'land') {
      this.playBossLandAnimation();
    }
  }

  playBossJumpAnimation() {
    if (!this.bossMesh) return;

    const startTime = performance.now();
    const duration = 300;
    const baseScale = 0.7;
    const arms = this.bossMesh.userData.arms;

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const squash = Math.sin(progress * Math.PI);
      this.bossMesh.scale.x = baseScale * (1 - squash * 0.15);
      this.bossMesh.scale.z = baseScale * (1 - squash * 0.15);
      this.bossMesh.scale.y = baseScale * (1 + squash * 0.25);

      if (arms) {
        arms[0].rotation.z = -squash * 0.5;
        arms[1].rotation.z = squash * 0.5;
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.bossMesh.scale.setScalar(baseScale);
        if (arms) {
          arms[0].rotation.z = 0;
          arms[1].rotation.z = 0;
        }
      }
    };
    animate();
  }

  playBossLandAnimation() {
    if (!this.bossMesh) return;

    const startTime = performance.now();
    const duration = 400;
    const baseScale = 0.7;

    for (let i = 0; i < 25; i++) {
      const angle = (i / 25) * Math.PI * 2;
      const particle = this.getParticle();
      if (!particle) continue;

      particle.material.color.setHex(Math.random() > 0.5 ? 0xff4400 : 0x4a3a4a);
      particle.material.opacity = 1;
      particle.position.copy(this.bossMesh.position);
      particle.position.y = 0.2;
      particle.scale.setScalar(2 + Math.random());

      particle.userData.velocity.set(
        Math.cos(angle) * (5 + Math.random() * 5),
        2 + Math.random() * 3,
        Math.sin(angle) * (5 + Math.random() * 5)
      );
      particle.userData.life = 0;
      particle.userData.maxLife = 0.8;
      particle.visible = true;
      this.scene.add(particle);
    }

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const squash = Math.sin(progress * Math.PI);
      this.bossMesh.scale.x = baseScale * (1 + squash * 0.35);
      this.bossMesh.scale.z = baseScale * (1 + squash * 0.35);
      this.bossMesh.scale.y = baseScale * (1 - squash * 0.3);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        this.bossMesh.scale.setScalar(baseScale);
      }
    };
    animate();
  }

  playBossCastAnimation() {
    if (!this.bossMesh) return;

    const startTime = performance.now();
    const duration = 600;
    const arms = this.bossMesh.userData.arms;

    const castLight = new THREE.PointLight(0xff4400, 0, 15);
    castLight.position.set(0, 5, 3);
    this.bossMesh.add(castLight);

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      if (arms) {
        const armRaise = Math.sin(progress * Math.PI) * 0.8;
        arms[0].rotation.x = -armRaise;
        arms[1].rotation.x = -armRaise;
        arms[0].rotation.z = -Math.sin(progress * Math.PI) * 0.3;
        arms[1].rotation.z = Math.sin(progress * Math.PI) * 0.3;
      }

      if (this.bossMesh.userData.chestGlow) {
        this.bossMesh.userData.chestGlow.intensity = 8 + Math.sin(progress * Math.PI * 4) * 10;
      }

      castLight.intensity = Math.sin(progress * Math.PI) * 20;

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        if (arms) {
          arms[0].rotation.set(0, 0, 0);
          arms[1].rotation.set(0, 0, 0);
        }
        this.bossMesh.remove(castLight);
      }
    };

    animate();
  }

  playBossMeleeAnimation() {
    if (!this.bossMesh) return;

    const startTime = performance.now();
    const duration = 500;
    const arms = this.bossMesh.userData.arms;

    const animate = () => {
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      if (arms) {
        if (progress < 0.3) {
          const windUp = progress / 0.3;
          arms[0].rotation.x = windUp * 1.2;
          arms[1].rotation.x = windUp * 1.2;
          arms[0].rotation.z = -windUp * 0.4;
          arms[1].rotation.z = windUp * 0.4;
        } else {
          const swing = (progress - 0.3) / 0.7;
          arms[0].rotation.x = 1.2 - swing * 2;
          arms[1].rotation.x = 1.2 - swing * 2;
          arms[0].rotation.z = -0.4 + swing * 0.4;
          arms[1].rotation.z = 0.4 - swing * 0.4;
        }
      }

      this.bossMesh.rotation.x = Math.sin(progress * Math.PI) * 0.15;

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        if (arms) {
          arms[0].rotation.set(0, 0, 0);
          arms[1].rotation.set(0, 0, 0);
        }
        this.bossMesh.rotation.x = 0;
      }
    };

    animate();
  }

  removeRemotePlayer(playerId) {
    const mesh = this.remotePlayers.get(playerId);
    if (mesh) {
      this.scene.remove(mesh);
      this.remotePlayers.delete(playerId);
    }
    // Clean up any raygun beam for this player
    this.onRemoteRaygunStop({ playerId });
    this.hud.updatePlayerCount(this.remotePlayers.size + 1);
  }

  onPlayerHit(data) {
    if (data.targetId === this.player.id) {
      this.player.health = data.health;
      if (data.maxHealth) {
        this.playerMaxHealth = data.maxHealth;
        this.player.maxHealth = data.maxHealth;
      }
      this.hud.updateHealth(data.health, this.playerMaxHealth);

      let angle = null;
      if (data.attackerPosition) {
        const dx = data.attackerPosition.x - this.player.position.x;
        const dz = data.attackerPosition.z - this.player.position.z;
        const worldAngle = Math.atan2(dx, dz);
        angle = worldAngle - this.player.yaw;
      }
      this.hud.showDamageIndicator(angle);

      if (data.hitType === 'fireball') {
        this.impactSounds.fireball.currentTime = 0;
        this.impactSounds.fireball.play().catch(() => { });
        this.impactSounds.punch.currentTime = 0;
        this.impactSounds.punch.play().catch(() => { });
        this.startBurning();
      } else if (data.hitType === 'melee') {
        this.impactSounds.punch.currentTime = 0;
        this.impactSounds.punch.play().catch(() => { });
      } else {
        this.impactSounds.bullet.currentTime = 0;
        this.impactSounds.bullet.play().catch(() => { });
      }

      // Random hit voice line (20% chance)
      if (Math.random() < 0.2) {
        const voice = this.hitVoices[Math.floor(Math.random() * this.hitVoices.length)];
        voice.currentTime = 0;
        voice.play().catch(() => { });
      }
    }

    if (data.attackerId === this.player.id) {
      const maxHp = data.maxHealth || 100;
      const hpPercent = Math.max(0, (data.health / maxHp) * 100);
      this.hud.showHitmarker(data.isHeadshot, hpPercent);

      const targetMesh = this.remotePlayers.get(data.targetId);
      if (targetMesh && data.damage) {
        this.showDamageText(
          targetMesh.position.clone().add(new THREE.Vector3(0, 2.5, 0)),
          data.damage,
          data.isHeadshot,
          data.isHeadshot
        );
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

      // Show temporary death message while waiting for kill cam data
      this.hud.showDeathScreen(data.killerName, data.weapon || 'pistol', data.isHeadshot);

      // Random death voice line (30% chance)
      if (Math.random() < 0.3) {
        const voice = this.deathVoices[Math.floor(Math.random() * this.deathVoices.length)];
        voice.currentTime = 0;
        voice.play().catch(() => { });
      }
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

      // Random kill voice line (25% chance)
      if (Math.random() < 0.25) {
        const voice = this.killVoices[Math.floor(Math.random() * this.killVoices.length)];
        voice.currentTime = 0;
        voice.play().catch(() => { });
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

    this.hud.addKillFeed(data.killerName || 'Unknown', data.victimName || 'Unknown', data.isHeadshot, data.weapon || 'pistol');
  }

  playPlayerDeathAnimation(playerMesh, isHeadshot) {
    if (!playerMesh || playerMesh.userData.isDying) return;

    playerMesh.userData.isDying = true;

    const ragdollMesh = playerMesh.clone();
    ragdollMesh.traverse(child => {
      if (child.material) {
        child.material = child.material.clone();
      }
    });

    const ragdoll = {
      mesh: ragdollMesh,
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 4,
        isHeadshot ? 5 : 2,
        (Math.random() - 0.5) * 4
      ),
      angularVelocity: new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 8
      ),
      startTime: performance.now(),
      duration: 3000,
      groundY: 0.2,
      grounded: false
    };

    ragdoll.mesh.position.copy(playerMesh.position);
    ragdoll.mesh.rotation.copy(playerMesh.rotation);
    this.scene.add(ragdoll.mesh);
    this.ragdolls.push(ragdoll);

    playerMesh.visible = false;

    const playerColor = playerMesh.userData.color || 0xff4466;
    const particleCount = isHeadshot ? 20 : 12;
    for (let i = 0; i < particleCount; i++) {
      const p = this.getParticle();
      if (!p) continue;

      p.material.color.setHex(isHeadshot ? 0xff0000 : playerColor);
      p.material.opacity = 1;
      p.position.copy(playerMesh.position);
      p.position.y += 1.2;
      p.position.x += (Math.random() - 0.5) * 0.8;
      p.position.z += (Math.random() - 0.5) * 0.8;
      p.scale.setScalar(0.8 + Math.random() * 1.2);

      p.userData.velocity.set(
        (Math.random() - 0.5) * 6,
        3 + Math.random() * 4,
        (Math.random() - 0.5) * 6
      );
      p.userData.life = 0;
      p.userData.maxLife = 1.2;
      p.visible = true;
      this.scene.add(p);
    }
  }

  updateRagdolls(delta) {
    const gravity = -20;
    const now = performance.now();

    for (let i = this.ragdolls.length - 1; i >= 0; i--) {
      const ragdoll = this.ragdolls[i];
      const elapsed = now - ragdoll.startTime;
      const progress = elapsed / ragdoll.duration;

      if (progress >= 1) {
        this.scene.remove(ragdoll.mesh);
        ragdoll.mesh.traverse(child => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            if (Array.isArray(child.material)) {
              child.material.forEach(m => m.dispose());
            } else {
              child.material.dispose();
            }
          }
        });
        this.ragdolls.splice(i, 1);
        continue;
      }

      if (!ragdoll.grounded) {
        ragdoll.velocity.y += gravity * delta;

        ragdoll.mesh.position.x += ragdoll.velocity.x * delta;
        ragdoll.mesh.position.y += ragdoll.velocity.y * delta;
        ragdoll.mesh.position.z += ragdoll.velocity.z * delta;

        if (ragdoll.mesh.position.y <= ragdoll.groundY) {
          ragdoll.mesh.position.y = ragdoll.groundY;

          if (Math.abs(ragdoll.velocity.y) > 1) {
            ragdoll.velocity.y *= -0.2;
            ragdoll.velocity.x *= 0.5;
            ragdoll.velocity.z *= 0.5;
            ragdoll.angularVelocity.multiplyScalar(0.3);
          } else {
            ragdoll.grounded = true;
            ragdoll.velocity.set(0, 0, 0);
            ragdoll.angularVelocity.multiplyScalar(0.1);
          }
        }

        ragdoll.mesh.rotation.x += ragdoll.angularVelocity.x * delta;
        ragdoll.mesh.rotation.y += ragdoll.angularVelocity.y * delta;
        ragdoll.mesh.rotation.z += ragdoll.angularVelocity.z * delta;

        ragdoll.angularVelocity.multiplyScalar(0.96);
      }

      if (progress > 0.6) {
        const fadeProgress = (progress - 0.6) / 0.4;
        ragdoll.mesh.traverse(child => {
          if (child.material) {
            if (!child.material._madeTransparent) {
              child.material.transparent = true;
              child.material._madeTransparent = true;
            }
            child.material.opacity = 1 - fadeProgress;
          }
        });
      }
    }
  }


  onPlayerRespawn(data) {
    if (data.playerId === this.player.id) {
      if (data.team && data.team !== this.player.team) {
        this.player.team = data.team;
        this.hud.showNotification(`Team changed to ${data.team.toUpperCase()}`, 'info');
      }

      // Clean up kill cam if still playing
      if (this.isPlayingKillCam) {
        this.endKillCam();
      }
      this.cleanupKillCamGhosts();

      this.player.isAlive = true;
      this.player.health = data.health;
      this.player.position.set(data.position.x, data.position.y, data.position.z);
      if (data.rotation) {
        this.player.setRotation(data.rotation.y, data.rotation.x);
      }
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
      mesh.position.set(data.position.x, data.position.y - 0.9, data.position.z);

      mesh.traverse(child => {
        child.visible = true;
        if (child.material) {
          child.material.opacity = child.material._originalOpacity || 1;
          child.material.transparent = child.material.opacity < 1;
        }
      });
    }
  }

  onPlayerShot(data) {
    if (data.playerId !== this.player.id) {
      this.weaponSystem.showRemoteShot(data);
    }
  }

  onPlayerMelee(data) {
    if (data.playerId !== this.player.id) {
      // Show melee effect for remote player
      const playerMesh = this.remotePlayers.get(data.playerId);
      if (playerMesh) {
        this.createRemoteMeleeEffect(playerMesh.position);
      }
    }
  }

  createRemoteMeleeEffect(position) {
    const slashGeom = new THREE.TorusGeometry(1.0, 0.03, 4, 16, Math.PI * 0.8);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xccddff,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide
    });
    const slash = new THREE.Mesh(slashGeom, slashMat);
    slash.position.copy(position);
    slash.position.y += 1.5;
    slash.rotation.x = Math.PI / 2;
    slash.rotation.z = Math.random() * Math.PI;

    this.scene.add(slash);

    const startTime = performance.now();
    const duration = 250;

    const animate = () => {
      const t = (performance.now() - startTime) / duration;
      if (t >= 1) {
        this.scene.remove(slash);
        slash.geometry.dispose();
        slash.material.dispose();
        return;
      }
      slash.scale.setScalar(1 + t * 0.3);
      slash.material.opacity = 0.6 * (1 - t);
      slash.rotation.z += 0.1;
      requestAnimationFrame(animate);
    };
    animate();
  }

  onRocketExplosion(data) {
    const position = new THREE.Vector3(data.x, data.y, data.z);

    // Remove any remote rockets near the explosion
    if (this.remoteRockets) {
      for (let i = this.remoteRockets.length - 1; i >= 0; i--) {
        const rocket = this.remoteRockets[i];
        if (rocket && rocket.position.distanceTo(position) < 5) {
          this.removeRemoteRocket(rocket, i);
        }
      }
    }

    if (data.shooterId !== this.player.id) {
      this.weaponSystem.createRocketExplosion(position, data.radius);
    }
  }

  onRemoteRaygunStart(data) {
    if (data.playerId === this.player?.id) return;

    const playerMesh = this.remotePlayers.get(data.playerId);
    if (!playerMesh) return;

    // Create raygun beam effect for remote player
    const beamGroup = new THREE.Group();

    // Electric beam core
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x00ffff,
      transparent: true,
      opacity: 0.7
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 15, 8), beamMat);
    beam.rotation.x = Math.PI / 2;
    beam.position.z = -7.5;
    beamGroup.add(beam);

    // Outer glow
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.3
    });
    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 15, 8), glowMat);
    glow.rotation.x = Math.PI / 2;
    glow.position.z = -7.5;
    beamGroup.add(glow);

    // Core light
    const light = new THREE.PointLight(0x00ffff, 2, 5);
    beamGroup.add(light);

    // Position at player's weapon
    beamGroup.position.copy(playerMesh.position);
    beamGroup.position.y += 1.4;

    this.scene.add(beamGroup);

    // Store reference
    if (!this.remoteRaygunBeams) this.remoteRaygunBeams = new Map();
    this.remoteRaygunBeams.set(data.playerId, {
      group: beamGroup,
      playerMesh: playerMesh,
      sound: this.createRemoteRaygunSound(playerMesh.position)
    });
  }

  createRemoteRaygunSound(position) {
    const sound = new Audio('/src/Sound/electric.mp3');
    sound.loop = true;
    sound.volume = 0.2;
    sound.play().catch(() => { });
    return sound;
  }

  onRemoteRaygunStop(data) {
    if (!this.remoteRaygunBeams) return;

    const beamData = this.remoteRaygunBeams.get(data.playerId);
    if (beamData) {
      if (beamData.sound) {
        beamData.sound.pause();
      }
      beamData.group.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      this.scene.remove(beamData.group);
      this.remoteRaygunBeams.delete(data.playerId);
    }
  }

  updateRemoteRaygunBeams() {
    if (!this.remoteRaygunBeams) return;

    this.remoteRaygunBeams.forEach((beamData, playerId) => {
      const playerMesh = this.remotePlayers.get(playerId);
      if (!playerMesh || !playerMesh.visible) {
        this.onRemoteRaygunStop({ playerId });
        return;
      }

      // Update position to follow player
      beamData.group.position.copy(playerMesh.position);
      beamData.group.position.y += 1.4;
      beamData.group.rotation.y = playerMesh.rotation.y + Math.PI;

      // Add some beam wobble
      const time = performance.now() * 0.01;
      beamData.group.children.forEach((child, i) => {
        if (child.isMesh) {
          child.rotation.z = Math.sin(time + i) * 0.1;
          if (child.material.opacity) {
            child.material.opacity = 0.4 + Math.random() * 0.3;
          }
        }
      });

      // Update sound volume based on distance
      if (beamData.sound && this.player) {
        const dist = beamData.group.position.distanceTo(this.player.position);
        beamData.sound.volume = Math.max(0, Math.min(0.3, 1 - dist / 30));
      }
    });
  }

  onRemoteRocketFired(data) {
    if (data.playerId === this.player?.id) return;

    const origin = new THREE.Vector3(data.origin.x, data.origin.y, data.origin.z);
    const direction = new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z);

    // Create visual-only rocket for remote player
    const rocket = new THREE.Group();

    // Missile body
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x444444, metalness: 0.8, roughness: 0.3 });
    const missileBody = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 12), bodyMat);
    missileBody.rotateX(Math.PI / 2);
    rocket.add(missileBody);

    // Missile nose cone
    const tipMat = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.9, roughness: 0.2 });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.2, 12), tipMat);
    nose.rotateX(-Math.PI / 2);
    nose.position.z = -0.4;
    rocket.add(nose);

    // Fins
    const finGeom = new THREE.BoxGeometry(0.2, 0.02, 0.15);
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(finGeom, bodyMat);
      fin.position.z = 0.2;
      fin.rotation.z = (i / 4) * Math.PI;
      rocket.add(fin);
    }

    // Flame
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xff6600,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.25, 8), flameMat);
    flame.rotateX(Math.PI / 2);
    flame.position.z = 0.4;
    rocket.add(flame);

    // Light
    const light = new THREE.PointLight(0xff4400, 3, 8);
    light.position.z = 0.3;
    rocket.add(light);

    rocket.position.copy(origin);
    rocket.lookAt(origin.clone().add(direction));
    this.scene.add(rocket);

    // Rocket sound
    const rocketSound = new Audio('/src/Sound/rocket.mp3');
    rocketSound.volume = 0.3;
    rocketSound.play().catch(() => { });

    rocket.userData = {
      direction: direction.clone(),
      speed: 45,
      startTime: performance.now(),
      maxLifetime: 5000,
      sound: rocketSound,
      isRemote: true
    };

    if (!this.remoteRockets) this.remoteRockets = [];
    this.remoteRockets.push(rocket);
  }

  updateRemoteRockets(delta) {
    if (!this.remoteRockets) return;

    for (let i = this.remoteRockets.length - 1; i >= 0; i--) {
      const rocket = this.remoteRockets[i];
      if (!rocket) continue;

      const elapsed = performance.now() - rocket.userData.startTime;

      // Check lifetime
      if (elapsed > rocket.userData.maxLifetime) {
        this.removeRemoteRocket(rocket, i);
        continue;
      }

      // Move rocket
      const moveDistance = rocket.userData.speed * delta;
      rocket.position.addScaledVector(rocket.userData.direction, moveDistance);

      // Flame flicker
      const flame = rocket.children.find(c => c.geometry?.type === 'ConeGeometry' && c.material?.blending === THREE.AdditiveBlending);
      if (flame) {
        flame.scale.z = 0.8 + Math.random() * 0.4;
        flame.material.opacity = 0.7 + Math.random() * 0.3;
      }

      // Check if hit something (basic collision with world)
      if (rocket.position.y < 0.5 || rocket.position.y > 100) {
        this.removeRemoteRocket(rocket, i);
      }
    }
  }

  removeRemoteRocket(rocket, index) {
    if (rocket.userData.sound) {
      rocket.userData.sound.pause();
    }

    rocket.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) child.material.dispose();
    });
    this.scene.remove(rocket);
    this.remoteRockets.splice(index, 1);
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
            velocity: this.player.velocity,
            isCrouching: this.player.isCrouching,
            isWallriding: this.player.isWallriding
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
          this.player.isShopOpen = false;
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
    this.updateRagdolls(delta);
    this.updateAOEZones(delta);
    this.updateSpellCooldown(delta);
    this.updateDashCooldown();
    this.updateBurning(delta);
    this.updateHealthPickups(delta);
    this.updateAirdrop(delta);
    this.updateWallrideParticles(delta);
    this.updateSkyRift(delta);
    this.updateRemoteRockets(delta);
    this.updateRemoteRaygunBeams();
    this.updateVisibility();
    this.updateVoiceChat();

    // Smooth FOV interpolation
    if (this.camera.fov !== this.targetFov) {
      this.camera.fov += (this.targetFov - this.camera.fov) * 0.1;
      this.camera.updateProjectionMatrix();
    }

    this.renderer.render(this.scene, this.camera);
  }

  updateSpellCooldown(delta) {
    if (!this.hud || this.spellCooldown === undefined) return;
    if (this.spellCooldown > 0) {
      this.spellCooldown -= delta;
      this.hud.updateSpellCooldown(Math.max(0, this.spellCooldown), this.spellCooldownMax);
    }
  }

  updateDashCooldown() {
    if (!this.player) return;
    const dashUI = document.getElementById('dash-cooldown');
    if (!dashUI) return;

    const dashBar = dashUI.querySelector('.dash-fill');
    const dashIcon = dashUI.querySelector('.ability-icon');
    const dashText = dashUI.querySelector('.ability-text');

    const cooldownPercent = Math.max(0, 1 - (this.player.dashCooldown / this.player.dashCooldownTime));
    if (dashBar) dashBar.style.width = `${cooldownPercent * 100}%`;

    if (this.player.dashCooldown > 0) {
      if (dashIcon) dashIcon.classList.add('on-cooldown');
      if (dashText) {
        dashText.textContent = this.player.dashCooldown.toFixed(1) + 's';
        dashText.classList.add('cooldown');
      }
    } else {
      if (dashIcon) dashIcon.classList.remove('on-cooldown');
      if (dashText) {
        dashText.textContent = 'READY';
        dashText.classList.remove('cooldown');
      }
    }
  }

  updateVoiceChat() {
    if (!this.voiceChat || !this.player) return;
    this.voiceChatUpdateTimer = (this.voiceChatUpdateTimer || 0) + 1;
    if (this.voiceChatUpdateTimer % 30 === 0) {
      this.voiceChat.updateProximity(this.player.position, this.remotePlayers);
    }
  }

  updateSpectatorCamera(delta) {
    // If kill cam is playing, use kill cam camera
    if (this.isPlayingKillCam) {
      this.updateKillCam(delta);
      return;
    }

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

  startKillCam(deathData) {
    const { killerId, killerName, killerSkin, victimSkin, weapon, isHeadshot, killerReplay, victimReplay } = deathData;

    // Check if we have replay data from server
    if (!killerReplay || !killerReplay.frames || killerReplay.frames.length < 5) {
      this.hud.showDeathScreen(killerName, weapon || 'pistol', isHeadshot);
      return;
    }

    // Store data
    this.killCamData = {
      killerId,
      killerName,
      weapon: weapon || 'pistol',
      isHeadshot,
      killerFrames: killerReplay.frames,
      killerEvents: killerReplay.events || [],
      victimFrames: victimReplay?.frames || [],
      startTime: killerReplay.frames[0]?.t || 0,
      endTime: killerReplay.frames[killerReplay.frames.length - 1]?.t || 0
    };

    // Create ghost meshes for replay
    this.createKillCamGhosts(killerSkin, victimSkin, weapon);

    this.isPlayingKillCam = true;
    this.killCamStartTime = performance.now();
    this.killCamEventIndex = 0;

    // Duration based on actual recorded time, capped at 8 seconds for a good experience
    const recordedDuration = this.killCamData.endTime - this.killCamData.startTime;
    this.killCamDuration = Math.max(2000, Math.min(recordedDuration, 8000));

    // Hide normal HUD elements
    if (this.hud?.deathScreen) {
      this.hud.deathScreen.style.display = 'none';
    }
    if (this.weaponSystem?.weaponGroup) {
      this.weaponSystem.weaponGroup.visible = false;
    }

    // Hide remote players if they might overlap (optional, but keep ghosts visible)
    this.remotePlayers.forEach(p => p.visible = false);

    // Show overlay
    this.showKillCamOverlay(killerName, weapon || 'pistol');
  }

  createKillCamGhosts(killerSkin, victimSkin, weapon) {
    this.cleanupKillCamGhosts();

    // Create killer ghost group
    const killerGroup = new THREE.Group();

    // Attempt to load proper skin if available
    if (minecraftSkinManager && killerSkin) {
      minecraftSkinManager.createPlayerModel(killerSkin, 1.0).then(model => {
        if (this.killCamGhosts.killer === killerGroup) {
          killerGroup.add(model);
          // Hide head for first-person view
          if (model.userData && model.userData.pivots && model.userData.pivots.head) {
            model.userData.pivots.head.visible = false;
          }
        }
      });
    } else {
      // Fallback simple body
      const bodyGeo = new THREE.BoxGeometry(0.6, 1.4, 0.3);
      const bodyMat = new THREE.MeshBasicMaterial({ color: 0xff3366, transparent: true, opacity: 0.5 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.7;
      killerGroup.add(body);
    }

    // Simple weapon model adjusted for First Person visibility
    const weaponGeo = new THREE.BoxGeometry(0.12, 0.12, 0.8);
    const weaponMat = new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8, roughness: 0.1 });
    const weaponMesh = new THREE.Mesh(weaponGeo, weaponMat);

    // Position weapon relatively to camera eye level (camera is at +1.6)
    // We want the weapon slightly in front and to the right of the POV
    weaponMesh.position.set(0.35, 1.35, -0.2);
    killerGroup.add(weaponMesh);
    killerGroup.userData.weaponMesh = weaponMesh;

    const muzzlePoint = new THREE.Object3D();
    muzzlePoint.position.set(0.35, 1.35, -0.6);
    killerGroup.add(muzzlePoint);
    killerGroup.userData.muzzlePoint = muzzlePoint;

    this.scene.add(killerGroup);
    this.killCamGhosts.killer = killerGroup;

    // Create victim ghost (the local player)
    const victimGroup = new THREE.Group();
    if (minecraftSkinManager && victimSkin) {
      minecraftSkinManager.createPlayerModel(victimSkin, 1.0).then(model => {
        if (this.killCamGhosts.victim === victimGroup) {
          victimGroup.add(model);
        }
      });
    } else {
      const victimBody = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.8, 0.3), new THREE.MeshBasicMaterial({ color: 0x44aaff, transparent: true, opacity: 0.7 }));
      victimBody.position.y = 0.9;
      victimGroup.add(victimBody);
    }

    this.scene.add(victimGroup);
    this.killCamGhosts.victim = victimGroup;
  }

  cleanupKillCamGhosts() {
    if (this.killCamGhosts.killer) {
      this.killCamGhosts.killer.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      });
      this.scene.remove(this.killCamGhosts.killer);
      this.killCamGhosts.killer = null;
    }
    if (this.killCamGhosts.victim) {
      this.killCamGhosts.victim.traverse(child => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
          else child.material.dispose();
        }
      });
      this.scene.remove(this.killCamGhosts.victim);
      this.killCamGhosts.victim = null;
    }
  }

  showKillCamOverlay(killerName, weapon) {
    const existing = document.getElementById('killcam-overlay');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.id = 'killcam-overlay';

    const weaponNames = {
      pistol: 'PISTOL', smg: 'SMG', sniper: 'SNIPER', shotgun: 'SHOTGUN',
      rocket: 'ROCKET', raygun: 'RAYGUN', katana: 'KATANA', spell: 'FIREBALL',
      monster: 'MONSTER', boss: 'WORLD BOSS', fireball: 'FIREBALL', fire: 'FIRE'
    };

    overlay.innerHTML = `
      <style>
        #killcam-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          pointer-events: none;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 40px;
          font-family: 'Orbitron', 'Inter', sans-serif;
          color: #fff;
        }
        .killcam-vignette {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle, transparent 20%, rgba(0,0,0,0.4) 100%);
          box-shadow: inset 0 0 150px rgba(255, 0, 85, 0.2);
          pointer-events: none;
        }
        .killcam-scanlines {
          position: absolute;
          inset: 0;
          background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.2) 50%), 
                      linear-gradient(90deg, rgba(255, 0, 0, 0.05), rgba(0, 255, 0, 0.01), rgba(0, 0, 255, 0.05));
          background-size: 100% 4px, 100% 100%;
          pointer-events: none;
          opacity: 0.3;
        }
        .killcam-banner {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 15px 30px;
          background: rgba(0, 0, 0, 0.7);
          border-left: 5px solid #ff0055;
          backdrop-filter: blur(5px);
          animation: slideDown 0.5s ease-out;
        }
        @keyframes slideDown { from { transform: translateY(-100%); } to { transform: translateY(0); } }
        .killcam-label {
          font-weight: 900;
          letter-spacing: 5px;
          color: #ff0055;
          font-size: 1.5em;
          text-shadow: 0 0 10px rgba(255,0,85,0.5);
        }
        .killcam-rec {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #fff;
          font-weight: bold;
        }
        .killcam-rec::before {
          content: '';
          width: 12px;
          height: 12px;
          background: #ff0000;
          border-radius: 50%;
          animation: blink 1s infinite;
        }
        @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
        .killcam-info {
          align-self: flex-start;
          background: rgba(0,0,0,0.6);
          padding: 20px;
          border-radius: 0 15px 15px 0;
          border-left: 4px solid #fff;
          animation: slideLeft 0.5s ease-out 0.2s both;
        }
        @keyframes slideLeft { from { transform: translateX(-100%); } to { transform: translateX(0); } }
        .killcam-killer-label {
          display: block;
          font-size: 2em;
          font-weight: 800;
          color: #fff;
          margin-bottom: 5px;
        }
        .killcam-weapon-label {
          font-size: 1.2em;
          color: #aaa;
          letter-spacing: 2px;
        }
        .killcam-progress {
          width: 100%;
          height: 6px;
          background: rgba(255,255,255,0.1);
          border-radius: 3px;
          overflow: hidden;
          margin-top: auto;
        }
        .killcam-progress-bar {
          height: 100%;
          background: linear-gradient(90deg, #ff0055, #ffaa00);
          width: 0%;
          box-shadow: 0 0 15px #ff0055;
        }
      </style>
      <div class="killcam-vignette"></div>
      <div class="killcam-scanlines"></div>
      <div class="killcam-banner">
        <span class="killcam-label">KILL REPLAY</span>
        <span class="killcam-rec">REC LIVE</span>
      </div>
      <div class="killcam-info">
        <span class="killcam-killer-label">${killerName}</span>
        <span class="killcam-weapon-label">${weaponNames[weapon] || weapon.toUpperCase()}</span>
      </div>
      <div class="killcam-progress">
        <div class="killcam-progress-bar"></div>
      </div>
    `;

    document.body.appendChild(overlay);
  }

  updateKillCam(delta) {
    if (!this.isPlayingKillCam || !this.killCamData) return;

    const elapsed = performance.now() - this.killCamStartTime;
    const progress = Math.min(elapsed / this.killCamDuration, 1);

    const bar = document.querySelector('.killcam-progress-bar');
    if (bar) bar.style.width = `${progress * 100}%`;

    if (progress >= 1) {
      this.endKillCam();
      return;
    }

    // Calculate dynamic speed (slow motion towards the end)
    let timeScale = 1.0;
    // Slow down to 0.4x speed in the last 1.5 seconds of the replay for dramatic effect
    if (progress > 0.75) {
      timeScale = 1.0 - (progress - 0.75) * 2.0; // Linear slowdown
      timeScale = Math.max(0.4, timeScale);
    }

    // Adjust progress based on non-linear time if we wanted true slow-mo, 
    // but for now let's just use the currentReplayTime with the default progress
    // as it's easier to sync with events.

    const { killerFrames, victimFrames, startTime, endTime } = this.killCamData;
    if (!killerFrames || killerFrames.length < 2) {
      this.endKillCam();
      return;
    }

    // Use a slightly modified replay time if we want slow-mo feel
    // Actually, simple way: keep progress linear but the LAST frames are more detailed
    const totalReplayDuration = endTime - startTime;
    const currentReplayTime = startTime + (progress * totalReplayDuration);

    // Find interpolation frames for killer
    let frameA = killerFrames[0];
    let frameB = killerFrames[1] || killerFrames[0];
    let frameIndex = 0;

    for (let i = 0; i < killerFrames.length - 1; i++) {
      if (killerFrames[i].t <= currentReplayTime && killerFrames[i + 1].t >= currentReplayTime) {
        frameA = killerFrames[i];
        frameB = killerFrames[i + 1];
        frameIndex = i;
        break;
      }
    }

    const frameAlpha = (currentReplayTime - frameA.t) / (frameB.t - frameA.t || 1);

    // Interpolate positions and rotations
    const interpPos = {
      x: frameA.p.x + (frameB.p.x - frameA.p.x) * frameAlpha,
      y: frameA.p.y + (frameB.p.y - frameA.p.y) * frameAlpha,
      z: frameA.p.z + (frameB.p.z - frameA.p.z) * frameAlpha
    };

    // Yaw interpolation
    let yawA = frameA.r.y;
    let yawB = frameB.r.y;
    while (yawB - yawA > Math.PI) yawB -= Math.PI * 2;
    while (yawB - yawA < -Math.PI) yawB += Math.PI * 2;
    const interpYaw = yawA + (yawB - yawA) * frameAlpha;

    // Pitch interpolation
    const interpPitch = frameA.r.x + (frameB.r.x - frameA.r.x) * frameAlpha;

    // Update killer ghost
    if (this.killCamGhosts.killer) {
      const killer = this.killCamGhosts.killer;
      killer.position.set(interpPos.x, interpPos.y, interpPos.z);
      killer.rotation.y = interpYaw;
      if (killer.userData.weaponMesh) {
        killer.userData.weaponMesh.rotation.x = -interpPitch;
      }
      killer.updateMatrixWorld();
    }

    // Update victim ghost
    if (this.killCamGhosts.victim && victimFrames.length > 0) {
      let vA = victimFrames[0], vB = victimFrames[1] || victimFrames[0];
      for (let i = 0; i < victimFrames.length - 1; i++) {
        if (victimFrames[i].t <= currentReplayTime && victimFrames[i + 1].t >= currentReplayTime) {
          vA = victimFrames[i];
          vB = victimFrames[i + 1];
          break;
        }
      }
      const vAlpha = (currentReplayTime - vA.t) / (vB.t - vA.t || 1);
      this.killCamGhosts.victim.position.set(
        vA.p.x + (vB.p.x - vA.p.x) * vAlpha,
        vA.p.y + (vB.p.y - vA.p.y) * vAlpha,
        vA.p.z + (vB.p.z - vA.p.z) * vAlpha
      );
      if (vA.r) {
        let rvA = vA.r.y, rvB = (vB.r?.y || rvA);
        while (rvB - rvA > Math.PI) rvB -= Math.PI * 2;
        while (rvB - rvA < -Math.PI) rvB += Math.PI * 2;
        this.killCamGhosts.victim.rotation.y = rvA + (rvB - rvA) * vAlpha;
      }
      this.killCamGhosts.victim.updateMatrixWorld();
    }

    // Capture events (shots)
    while (this.killCamEventIndex < this.killCamData.killerEvents.length) {
      const event = this.killCamData.killerEvents[this.killCamEventIndex];
      if (event.t <= currentReplayTime) {
        if (event.type === 'shot') {
          this.createKillCamMuzzleFlash();
          this.createKillCamTracer(frameA);
        }
        this.killCamEventIndex++;
      } else break;
    }

    // Update Camera - First Person Mode at eye level (approx 1.6m)
    this.camera.position.set(interpPos.x, interpPos.y + 1.6, interpPos.z);
    this.camera.rotation.set(interpPitch, interpYaw, 0, 'YXZ');

    // Subtle FOV change and bloom-like vignette intensity
    this.camera.fov = 80 + Math.sin(progress * Math.PI) * 10;
    this.camera.updateProjectionMatrix();

    if (progress > 0.8) {
      const overlay = document.getElementById('killcam-overlay');
      if (overlay) overlay.style.background = `rgba(255, 0, 0, ${(progress - 0.8) * 0.2})`;
    }

    // Add some camera shake if shooting
    if (this.killCamEventIndex > 0 && this.killCamData.killerEvents[this.killCamEventIndex - 1].t > currentReplayTime - 100) {
      const shake = 0.04 * (progress > 0.75 ? 0.5 : 1.0); // Less shake in slow-mo
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.camera.position.z += (Math.random() - 0.5) * shake;
    }
  }

  createKillCamMuzzleFlash() {
    if (!this.killCamGhosts.killer) return;

    const muzzlePoint = this.killCamGhosts.killer.userData.muzzlePoint;
    if (!muzzlePoint) return;

    // Create muzzle flash
    const flashGeo = new THREE.SphereGeometry(0.15, 8, 8);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffaa00,
      transparent: true,
      opacity: 1
    });
    const flash = new THREE.Mesh(flashGeo, flashMat);

    const worldPos = new THREE.Vector3();
    muzzlePoint.getWorldPosition(worldPos);
    flash.position.copy(worldPos);

    this.scene.add(flash);

    // Animate and remove
    const startTime = performance.now();
    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      if (elapsed > 0.1) {
        this.scene.remove(flash);
        flashGeo.dispose();
        flashMat.dispose();
        return;
      }
      flash.scale.setScalar(1 + elapsed * 5);
      flash.material.opacity = 1 - elapsed * 10;
      requestAnimationFrame(animate);
    };
    animate();
  }

  createKillCamTracer(killerFrame) {
    if (!this.killCamGhosts.killer || !this.killCamGhosts.victim) return;

    const muzzlePoint = this.killCamGhosts.killer.userData.muzzlePoint;
    if (!muzzlePoint) return;

    const startPos = new THREE.Vector3();
    muzzlePoint.getWorldPosition(startPos);

    const endPos = this.killCamGhosts.victim.position.clone();
    endPos.y += 1.2;

    // Create tracer line
    const points = [startPos, endPos];
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineBasicMaterial({
      color: 0xffff00,
      transparent: true,
      opacity: 0.8
    });
    const tracer = new THREE.Line(geometry, material);
    this.scene.add(tracer);

    // Impact effect on victim
    const impactGeo = new THREE.SphereGeometry(0.2, 8, 8);
    const impactMat = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      transparent: true,
      opacity: 0.8
    });
    const impact = new THREE.Mesh(impactGeo, impactMat);
    impact.position.copy(endPos);
    this.scene.add(impact);

    // Cleanup after short time
    setTimeout(() => {
      this.scene.remove(tracer);
      this.scene.remove(impact);
      geometry.dispose();
      material.dispose();
      impactGeo.dispose();
      impactMat.dispose();
    }, 150);
  }

  endKillCam() {
    // Reset FOV
    this.targetFov = this.baseFov;
    this.camera.fov = this.baseFov;
    this.camera.updateProjectionMatrix();

    // Remove overlay
    const overlay = document.getElementById('killcam-overlay');
    if (overlay) overlay.remove();

    // Clean up ghost meshes
    this.cleanupKillCamGhosts();

    this.isPlayingKillCam = false;
    this.killCamEventIndex = 0;

    // Show death screen
    if (this.killCamData && this.hud && !this.player?.isAlive) {
      this.hud.showDeathScreen(
        this.killCamData.killerName,
        this.killCamData.weapon,
        this.killCamData.isHeadshot
      );
    }

    this.killCamData = null;

    // Restore remote players visibility
    this.remotePlayers.forEach(p => p.visible = true);
    this.updateVisibility();
  }

  updateVisibility() {
    if (!this.player || this.isPlayingKillCam) return;

    const maxDist = 120;
    const maxDistSq = maxDist * maxDist;
    const playerPos = this.player.position;

    // Raycaster for wall checks
    if (!this.visibilityRaycaster) {
      this.visibilityRaycaster = new THREE.Raycaster();
    }

    // Get world collision meshes
    const worldMeshes = this.world?.colliders?.map(c => c.mesh) || [];

    this.monsters.forEach(monster => {
      if (monster.userData.isDying || monster.userData.isRespawning) {
        return;
      }
      const dx = monster.position.x - playerPos.x;
      const dz = monster.position.z - playerPos.z;
      const distSq = dx * dx + dz * dz;
      const shouldBeVisible = distSq < maxDistSq && monster.userData.health > 0;
      if (monster.visible !== shouldBeVisible) {
        monster.visible = shouldBeVisible;
      }
    });

    this.remotePlayers.forEach(player => {
      if (player.userData.isDead || player.userData.isDying) {
        return;
      }
      const dx = player.position.x - playerPos.x;
      const dy = player.position.y - playerPos.y;
      const dz = player.position.z - playerPos.z;
      const distSq = dx * dx + dz * dz;
      const shouldBeVisible = distSq < maxDistSq;

      if (player.visible !== shouldBeVisible) {
        player.visible = shouldBeVisible;
      }

      // Check line of sight for nameSprite
      const nameSprite = player.userData.nameSprite;
      if (nameSprite && shouldBeVisible && worldMeshes.length > 0) {
        const dist = Math.sqrt(distSq + dy * dy);
        const direction = new THREE.Vector3(dx, dy + 1.5, dz).normalize();

        this.visibilityRaycaster.set(this.camera.position, direction);
        this.visibilityRaycaster.far = dist + 1;

        const intersects = this.visibilityRaycaster.intersectObjects(worldMeshes, false);
        const wallBlocking = intersects.length > 0 && intersects[0].distance < dist - 0.5;

        nameSprite.visible = !wallBlocking;
      }
    });
  }

  getRemotePlayers() {
    return this.remotePlayers;
  }

  updatePayloads(payloadState) {
    if (this.world && this.world.config.mode === 'payload') {
      this.world.updatePayloadPositions(payloadState);
      this.hud.updatePayloadProgress(payloadState);
    }
  }
}

