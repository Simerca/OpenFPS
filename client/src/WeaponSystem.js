import * as THREE from 'three';

export class WeaponSystem {
  constructor(scene, camera, network) {
    this.scene = scene;
    this.camera = camera;
    this.network = network;

    this.weapons = {};
    this.currentWeapon = 'pistol';
    this.isShooting = false;
    this.isAiming = false;
    this.isReloading = false;
    this.lastShot = 0;
    this.muzzleFlashes = [];
    this.tracers = [];

    this.ammo = {
      pistol: { current: 12, reserve: 48 },
      smg: { current: 30, reserve: 120 },
      sniper: { current: 5, reserve: 20 },
      shotgun: { current: 6, reserve: 24 },
      rocket: { current: 4, reserve: 12 },
      raygun: { current: 100, reserve: 0 },
      katana: { current: 1, reserve: 0 }
    };

    // Raygun charge system
    this.raygunCharge = 100;
    this.raygunMaxCharge = 100;
    this.raygunDrainRate = 35; // Per second while firing
    this.raygunRechargeRate = 25; // Per second while not firing
    this.raygunBeam = null;
    this.raygunFiring = false;

    this.defaultFOV = 75;
    this.aimFOV = { pistol: 55, smg: 50, sniper: 25, shotgun: 45, rocket: 50, raygun: 60, katana: 75 };
    this.currentFOV = this.defaultFOV;
    this.targetFOV = this.defaultFOV;

    this.aimPositions = {
      pistol: { x: 0, y: -0.08, z: -0.30 },
      smg: { x: 0, y: -0.075, z: -0.25 },
      sniper: { x: 0, y: -0.05, z: -0.25 },
      shotgun: { x: 0, y: -0.08, z: -0.30 },
      rocket: { x: 0, y: -0.085, z: -0.22 },
      raygun: { x: 0, y: -0.10, z: -0.30 },
      katana: { x: 0.20, y: -0.35, z: -0.35 }
    };
    this.hipPositions = {
      pistol: { x: 0.22, y: -0.18, z: -0.40 },
      smg: { x: 0.25, y: -0.18, z: -0.45 },
      sniper: { x: 0.28, y: -0.20, z: -0.50 },
      shotgun: { x: 0.26, y: -0.18, z: -0.45 },
      rocket: { x: 0.30, y: -0.15, z: -0.48 },
      raygun: { x: 0.24, y: -0.16, z: -0.42 },
      katana: { x: 0.30, y: -0.40, z: -0.35 }
    };
    this.currentAimPos = { x: 0.22, y: -0.18, z: -0.40 };

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 500;

    // Inspect animation
    this.isInspecting = false;
    this.inspectProgress = 0;

    this.impacts = [];
    this.impactGeometry = new THREE.CircleGeometry(0.1, 6);
    this.impactMaterial = new THREE.MeshBasicMaterial({
      color: 0x222222,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });

    this.hitParticlePool = [];
    this.hitParticleGeom = new THREE.SphereGeometry(0.04, 3, 3);
    this.initHitParticlePool();

    this.scopeOverlay = document.getElementById('scope-overlay');
    this.ammoDisplay = document.getElementById('ammo-current');
    this.ammoReserve = document.getElementById('ammo-reserve');
    this.reloadIndicator = document.getElementById('reload-indicator');

    this.sounds = {
      pistol: new Audio('/src/Sound/pistol.mp3'),
      smg: new Audio('/src/Sound/assault-rifle.mp3'),
      sniper: new Audio('/src/Sound/sniper.mp3'),
      shotgun: new Audio('/src/Sound/shotgun.mp3'),
      rocket: new Audio('/src/Sound/rocket.mp3'),
      explosion: new Audio('/src/Sound/explosion.mp3'),
      headshot: new Audio('/src/Sound/headshot.wav'),
      monsterkill: new Audio('/src/Sound/monsterkill.wav'),
      reload: new Audio('/src/Sound/reload.wav'),
      sniperMiss: new Audio('/src/Sound/hmm-hmm.wav')
    };

    Object.values(this.sounds).forEach(sound => {
      sound.volume = 0.4;
    });
    this.sounds.headshot.volume = 0.6;
    this.sounds.monsterkill.volume = 0.7;
    this.sounds.reload.volume = 0.5;
    this.sounds.sniperMiss.volume = 0.6;

    this.audioContext = null;
    this.initAudioContext();

    this.reloadAnimProgress = 0;
    this.reloadAnimDuration = 1.5;
    this.weaponBasePos = { x: 0.25, y: -0.2, z: -0.5 };
    this.weaponBaseRot = { x: 0, y: 0, z: 0 };

    this.isSwitching = false;
    this.switchProgress = 0;
    this.switchDuration = 0.35;

    this.currentRarity = 'common';
    this.inventory = [
      { type: 'pistol', rarity: 'common' },
      { type: 'smg', rarity: 'common' },
      { type: 'sniper', rarity: 'common' },
      { type: 'shotgun', rarity: 'common' },
      { type: 'rocket', rarity: 'common' },
      { type: 'raygun', rarity: 'common' },
      { type: 'katana', rarity: 'common' }
    ];
    this.rarityColors = {
      common: 0x888888,
      rare: 0x4488ff,
      legendary: 0xffaa00
    };
    this.holoTime = 0;

    this.killCounts = {
      pistol: 0,
      smg: 0,
      sniper: 0,
      shotgun: 0,
      rocket: 0,
      raygun: 0,
      katana: 0
    };

    this.isCastingSpell = false;
    this.spellCastProgress = 0;
    this.spellCastDuration = 0.6;
    this.spellCastCallback = null;

    this.createWeaponModel();
    this.createSpellHand();
    this.createKillCounter();
    this.updateAmmoHUD();
    this.initWeaponShaders();
  }

  initAudioContext() {
    document.addEventListener('click', () => {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.loadSpatialSounds();
      }
    }, { once: true });
  }

  async loadSpatialSounds() {
    this.spatialBuffers = {};
    const soundFiles = {
      pistol: '/src/Sound/pistol.mp3',
      smg: '/src/Sound/assault-rifle.mp3',
      sniper: '/src/Sound/sniper.mp3',
      shotgun: '/src/Sound/shotgun.mp3',
      rocket: '/src/Sound/rocket.mp3',
      explosion: '/src/Sound/explosion.mp3'
    };

    for (const [name, url] of Object.entries(soundFiles)) {
      try {
        const response = await fetch(url);
        const arrayBuffer = await response.arrayBuffer();
        this.spatialBuffers[name] = await this.audioContext.decodeAudioData(arrayBuffer);
      } catch (e) {
        console.warn(`Failed to load spatial sound: ${name}`);
      }
    }
  }

  playSpatialSound(weapon, position) {
    if (!this.audioContext || !this.spatialBuffers[weapon]) return;

    const source = this.audioContext.createBufferSource();
    source.buffer = this.spatialBuffers[weapon];

    const panner = this.audioContext.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 5;
    panner.maxDistance = 100;
    panner.rolloffFactor = 1;
    panner.coneInnerAngle = 360;
    panner.coneOuterAngle = 360;
    panner.coneOuterGain = 0;

    panner.positionX.setValueAtTime(position.x, this.audioContext.currentTime);
    panner.positionY.setValueAtTime(position.y, this.audioContext.currentTime);
    panner.positionZ.setValueAtTime(position.z, this.audioContext.currentTime);

    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = 0.5;

    source.connect(panner);
    panner.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    source.start(0);
  }

  updateListenerPosition(position, forward) {
    if (!this.audioContext) return;

    const listener = this.audioContext.listener;

    if (listener.positionX) {
      listener.positionX.setValueAtTime(position.x, this.audioContext.currentTime);
      listener.positionY.setValueAtTime(position.y, this.audioContext.currentTime);
      listener.positionZ.setValueAtTime(position.z, this.audioContext.currentTime);
      listener.forwardX.setValueAtTime(forward.x, this.audioContext.currentTime);
      listener.forwardY.setValueAtTime(forward.y, this.audioContext.currentTime);
      listener.forwardZ.setValueAtTime(forward.z, this.audioContext.currentTime);
      listener.upX.setValueAtTime(0, this.audioContext.currentTime);
      listener.upY.setValueAtTime(1, this.audioContext.currentTime);
      listener.upZ.setValueAtTime(0, this.audioContext.currentTime);
    }
  }

  initHitParticlePool() {
    for (let i = 0; i < 100; i++) {
      const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.hitParticleGeom, mat);
      mesh.visible = false;
      mesh.userData = { velocity: new THREE.Vector3(), life: 0, maxLife: 0.5 };
      this.hitParticlePool.push(mesh);
    }
  }

  getHitParticle() {
    for (const p of this.hitParticlePool) {
      if (!p.visible) return p;
    }
    return null;
  }

  updateHitParticles(delta) {
    for (const p of this.hitParticlePool) {
      if (!p.visible) continue;

      p.userData.life += delta;
      if (p.userData.life >= p.userData.maxLife) {
        p.visible = false;
        this.scene.remove(p);
        continue;
      }

      p.userData.velocity.y -= 12 * delta;
      p.position.addScaledVector(p.userData.velocity, delta);
      p.material.opacity = 1 - (p.userData.life / p.userData.maxLife);
      p.scale.multiplyScalar(0.98);
    }
  }

  createWeaponModel() {
    this.weaponGroup = new THREE.Group();
    this.weaponModels = {};

    this.weaponMat = new THREE.MeshStandardMaterial({
      color: 0x333344,
      metalness: 0.8,
      roughness: 0.3
    });

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x222233, metalness: 0.9, roughness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111122, metalness: 0.7, roughness: 0.4 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.2, roughness: 0.8 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a3728, metalness: 0.1, roughness: 0.7 });
    const rocketMat = new THREE.MeshStandardMaterial({ color: 0x2d4a2d, metalness: 0.6, roughness: 0.4 });

    // PISTOL - Compact handgun
    const pistol = new THREE.Group();
    const pistolBody = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.10, 0.18), this.weaponMat);
    pistol.add(pistolBody);
    const pistolSlide = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.20), metalMat);
    pistolSlide.position.set(0, 0.05, -0.01);
    pistol.add(pistolSlide);
    const pistolBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), metalMat);
    pistolBarrel.rotation.x = Math.PI / 2;
    pistolBarrel.position.set(0, 0.04, -0.13);
    pistol.add(pistolBarrel);
    const pistolGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.06), gripMat);
    pistolGrip.position.set(0, -0.08, 0.04);
    pistolGrip.rotation.x = 0.3;
    pistol.add(pistolGrip);
    const pistolTriggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 8, Math.PI), metalMat);
    pistolTriggerGuard.position.set(0, -0.03, -0.02);
    pistolTriggerGuard.rotation.x = Math.PI / 2;
    pistol.add(pistolTriggerGuard);
    this.weaponModels.pistol = pistol;
    this.weaponGroup.add(pistol);

    // SMG - Compact automatic with foregrip
    const smg = new THREE.Group();
    const smgBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.10, 0.30), this.weaponMat);
    smg.add(smgBody);
    const smgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.15, 8), metalMat);
    smgBarrel.rotation.x = Math.PI / 2;
    smgBarrel.position.set(0, 0.02, -0.22);
    smg.add(smgBarrel);
    const smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.025), darkMat);
    smgMag.position.set(0, -0.10, 0);
    smg.add(smgMag);
    const smgGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.05), gripMat);
    smgGrip.position.set(0, -0.08, 0.10);
    smgGrip.rotation.x = 0.25;
    smg.add(smgGrip);
    const smgForegrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.04), gripMat);
    smgForegrip.position.set(0, -0.06, -0.10);
    smg.add(smgForegrip);
    const smgStock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.12), darkMat);
    smgStock.position.set(0, 0, 0.20);
    smg.add(smgStock);
    // Rear sight (aperture ring to look through)
    const smgRearSight = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.004, 6, 12), metalMat);
    smgRearSight.position.set(0, 0.075, 0.05);
    smg.add(smgRearSight);
    // Front sight post
    const smgFrontSight = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.025, 0.006), metalMat);
    smgFrontSight.position.set(0, 0.065, -0.14);
    smg.add(smgFrontSight);
    const smgFrontSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 0.015), metalMat);
    smgFrontSightBase.position.set(0, 0.055, -0.14);
    smg.add(smgFrontSightBase);
    this.weaponModels.smg = smg;
    this.weaponGroup.add(smg);

    // SNIPER - Long precision rifle with scope
    const sniper = new THREE.Group();
    const sniperBody = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.45), this.weaponMat);
    sniper.add(sniperBody);
    const sniperBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.35, 8), metalMat);
    sniperBarrel.rotation.x = Math.PI / 2;
    sniperBarrel.position.set(0, 0.01, -0.40);
    sniper.add(sniperBarrel);
    const sniperScope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.18, 12), darkMat);
    sniperScope.rotation.x = Math.PI / 2;
    sniperScope.position.set(0, 0.08, -0.05);
    sniper.add(sniperScope);
    const scopeLensFront = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), new THREE.MeshBasicMaterial({ color: 0x88aaff, transparent: true, opacity: 0.5 }));
    scopeLensFront.position.set(0, 0.08, -0.14);
    sniper.add(scopeLensFront);
    const scopeLensBack = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: 0x88aaff, transparent: true, opacity: 0.3 }));
    scopeLensBack.position.set(0, 0.08, 0.04);
    scopeLensBack.rotation.y = Math.PI;
    sniper.add(scopeLensBack);
    const sniperStock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.10, 0.22), woodMat);
    sniperStock.position.set(0, -0.02, 0.30);
    sniper.add(sniperStock);
    const sniperGrip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.10, 0.045), gripMat);
    sniperGrip.position.set(0, -0.08, 0.12);
    sniperGrip.rotation.x = 0.3;
    sniper.add(sniperGrip);
    const sniperBipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.10, 6), metalMat);
    sniperBipodL.position.set(-0.03, -0.08, -0.20);
    sniperBipodL.rotation.z = 0.3;
    sniper.add(sniperBipodL);
    const sniperBipodR = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.10, 6), metalMat);
    sniperBipodR.position.set(0.03, -0.08, -0.20);
    sniperBipodR.rotation.z = -0.3;
    sniper.add(sniperBipodR);
    this.weaponModels.sniper = sniper;
    this.weaponGroup.add(sniper);

    // SHOTGUN - Pump action with thick barrel
    const shotgun = new THREE.Group();
    const shotgunBody = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.10, 0.35), this.weaponMat);
    shotgun.add(shotgunBody);
    const shotgunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.30, 8), metalMat);
    shotgunBarrel.rotation.x = Math.PI / 2;
    shotgunBarrel.position.set(0, 0.02, -0.32);
    shotgun.add(shotgunBarrel);
    const shotgunPump = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.045, 0.10), woodMat);
    shotgunPump.position.set(0, -0.02, -0.15);
    shotgun.add(shotgunPump);
    const shotgunStock = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.20), woodMat);
    shotgunStock.position.set(0, -0.02, 0.25);
    shotgun.add(shotgunStock);
    const shotgunGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.05), gripMat);
    shotgunGrip.position.set(0, -0.08, 0.10);
    shotgunGrip.rotation.x = 0.35;
    shotgun.add(shotgunGrip);
    const shotgunShells = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.06, 6), new THREE.MeshStandardMaterial({ color: 0xcc3333, metalness: 0.3 }));
    shotgunShells.rotation.z = Math.PI / 2;
    shotgunShells.position.set(0.045, -0.02, 0.05);
    shotgun.add(shotgunShells);
    this.weaponModels.shotgun = shotgun;
    this.weaponGroup.add(shotgun);

    // ROCKET LAUNCHER - Large tube with sights
    const rocket = new THREE.Group();
    const rocketTube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.55, 12), rocketMat);
    rocketTube.rotation.x = Math.PI / 2;
    rocketTube.position.set(0, 0, -0.10);
    rocket.add(rocketTube);
    const rocketFront = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.055, 12), darkMat);
    rocketFront.position.set(0, 0, -0.375);
    rocket.add(rocketFront);
    const rocketBack = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.08, 12), darkMat);
    rocketBack.rotation.x = Math.PI / 2;
    rocketBack.position.set(0, 0, 0.20);
    rocket.add(rocketBack);
    const rocketGrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.06), gripMat);
    rocketGrip.position.set(0, -0.10, 0.05);
    rocketGrip.rotation.x = 0.2;
    rocket.add(rocketGrip);
    // Rear sight (aperture ring)
    const rocketRearSight = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 6, 12), metalMat);
    rocketRearSight.position.set(0, 0.085, 0.05);
    rocket.add(rocketRearSight);
    const rocketRearSightMount = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.02), metalMat);
    rocketRearSightMount.position.set(0, 0.07, 0.05);
    rocket.add(rocketRearSightMount);
    // Front sight post
    const rocketFrontSight = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.035, 0.008), metalMat);
    rocketFrontSight.position.set(0, 0.09, -0.25);
    rocket.add(rocketFrontSight);
    const rocketFrontSightBase = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.02), metalMat);
    rocketFrontSightBase.position.set(0, 0.07, -0.25);
    rocket.add(rocketFrontSightBase);
    const rocketHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.15), gripMat);
    rocketHandle.position.set(0, 0.06, 0.12);
    rocket.add(rocketHandle);
    this.weaponModels.rocket = rocket;
    this.weaponGroup.add(rocket);

    // RAYGUN - Futuristic electric weapon
    const raygun = new THREE.Group();
    const raygunMat = new THREE.MeshStandardMaterial({ color: 0x225588, metalness: 0.9, roughness: 0.2 });
    const raygunGlowMat = new THREE.MeshStandardMaterial({ color: 0x00ffff, emissive: 0x00aaff, emissiveIntensity: 0.5 });
    const raygunDarkMat = new THREE.MeshStandardMaterial({ color: 0x112233, metalness: 0.8, roughness: 0.3 });

    // Main body - sleek futuristic shape
    const raygunBody = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.28), raygunMat);
    raygun.add(raygunBody);

    // Front emitter cone
    const emitterGeom = new THREE.ConeGeometry(0.04, 0.12, 8);
    const emitter = new THREE.Mesh(emitterGeom, raygunGlowMat);
    emitter.rotation.x = -Math.PI / 2;
    emitter.position.set(0, 0, -0.20);
    raygun.add(emitter);
    this.raygunEmitter = emitter;

    // Energy coils around body
    for (let i = 0; i < 3; i++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 16), raygunGlowMat);
      coil.rotation.y = Math.PI / 2;
      coil.position.set(0, 0, -0.05 + i * 0.08);
      raygun.add(coil);
    }

    // Energy core (visible through top)
    const coreGeom = new THREE.CylinderGeometry(0.025, 0.025, 0.20, 8);
    const core = new THREE.Mesh(coreGeom, raygunGlowMat);
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.03, 0);
    raygun.add(core);
    this.raygunCore = core;

    // Handle/grip
    const raygunGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.12, 0.05), raygunDarkMat);
    raygunGrip.position.set(0, -0.08, 0.05);
    raygunGrip.rotation.x = 0.2;
    raygun.add(raygunGrip);

    // Charge indicator on side
    const chargeIndicator = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.06, 0.15), raygunGlowMat);
    chargeIndicator.position.set(-0.035, 0, 0);
    raygun.add(chargeIndicator);
    this.raygunChargeIndicator = chargeIndicator;

    // Rear fins
    const finMat = new THREE.MeshStandardMaterial({ color: 0x334455, metalness: 0.7, roughness: 0.3 });
    for (let i = -1; i <= 1; i += 2) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.06, 0.08), finMat);
      fin.position.set(i * 0.04, 0.02, 0.10);
      raygun.add(fin);
    }

    this.weaponModels.raygun = raygun;
    this.weaponGroup.add(raygun);

    // KATANA - Japanese sword (vertical stance)
    const katana = new THREE.Group();
    const bladeMat = new THREE.MeshStandardMaterial({ 
      color: 0xccccdd, 
      metalness: 1.0, 
      roughness: 0.1,
      envMapIntensity: 2
    });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, metalness: 0.3, roughness: 0.8 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0x8B0000, metalness: 0.2, roughness: 0.7 });
    const guardMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.9, roughness: 0.2 });

    // Blade (vertical orientation)
    const bladeGeom = new THREE.BoxGeometry(0.008, 0.85, 0.035);
    const blade = new THREE.Mesh(bladeGeom, bladeMat);
    blade.position.set(0, 0.5, 0);
    katana.add(blade);
    
    // Blade tip
    const tipGeom = new THREE.ConeGeometry(0.018, 0.08, 4);
    const tip = new THREE.Mesh(tipGeom, bladeMat);
    tip.rotation.z = Math.PI;
    tip.position.set(0, 0.96, 0);
    katana.add(tip);

    // Blade edge highlight
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.85, 0.002), edgeMat);
    edge.position.set(0.006, 0.5, 0.015);
    katana.add(edge);

    // Tsuba (guard)
    const tsubaGeom = new THREE.CylinderGeometry(0.05, 0.05, 0.012, 8);
    const tsuba = new THREE.Mesh(tsubaGeom, guardMat);
    tsuba.position.set(0, 0.06, 0);
    katana.add(tsuba);

    // Handle (Tsuka)
    const handleGeom = new THREE.CylinderGeometry(0.02, 0.022, 0.22, 8);
    const handle = new THREE.Mesh(handleGeom, handleMat);
    handle.position.set(0, -0.05, 0);
    katana.add(handle);

    // Handle wrap (Tsuka-ito)
    for (let i = 0; i < 7; i++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 6, 12), wrapMat);
      wrap.position.set(0, -0.14 + i * 0.03, 0);
      katana.add(wrap);
    }

    // Kashira (pommel)
    const kashira = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), guardMat);
    kashira.scale.set(1, 1.3, 1);
    kashira.position.set(0, -0.17, 0);
    katana.add(kashira);

    // Position katana vertically in front of player
    katana.rotation.x = -0.15;
    katana.rotation.z = 0.1;
    this.weaponModels.katana = katana;
    this.weaponGroup.add(katana);

    // Katana swing state
    this.isSwinging = false;
    this.swingProgress = 0;
    this.swingDuration = 0.35;

    this.rarityGlow = new THREE.PointLight(0x888888, 0, 2);
    this.rarityGlow.position.set(0, 0, -0.2);
    this.weaponGroup.add(this.rarityGlow);

    // Hide all weapons initially
    Object.values(this.weaponModels).forEach(model => model.visible = false);
    this.weaponModels.pistol.visible = true;

    this.weaponGroup.position.set(0.25, -0.2, -0.5);
    this.camera.add(this.weaponGroup);
    this.scene.add(this.camera);
  }

  createSpellHand() {
    this.spellHandGroup = new THREE.Group();

    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xdeb887,
      roughness: 0.6,
      metalness: 0
    });

    const palmGeom = new THREE.BoxGeometry(0.12, 0.04, 0.15);
    const palm = new THREE.Mesh(palmGeom, skinMat);
    this.spellHandGroup.add(palm);

    const fingerGeom = new THREE.BoxGeometry(0.02, 0.02, 0.12);
    const fingerPositions = [
      { x: -0.04, y: 0, z: -0.12 },
      { x: -0.015, y: 0, z: -0.13 },
      { x: 0.015, y: 0, z: -0.13 },
      { x: 0.04, y: 0, z: -0.12 }
    ];

    this.spellFingers = [];
    fingerPositions.forEach(pos => {
      const finger = new THREE.Mesh(fingerGeom, skinMat);
      finger.position.set(pos.x, pos.y, pos.z);
      this.spellHandGroup.add(finger);
      this.spellFingers.push(finger);
    });

    const thumbGeom = new THREE.BoxGeometry(0.025, 0.025, 0.08);
    const thumb = new THREE.Mesh(thumbGeom, skinMat);
    thumb.position.set(0.07, 0, 0);
    thumb.rotation.y = Math.PI / 4;
    this.spellHandGroup.add(thumb);

    const orbMat = new THREE.MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.8
    });
    this.spellOrb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), orbMat);
    this.spellOrb.position.set(0, 0.08, -0.15);
    this.spellOrb.visible = false;
    this.spellHandGroup.add(this.spellOrb);

    this.spellOrbGlow = new THREE.PointLight(0x4488ff, 0, 2);
    this.spellOrbGlow.position.copy(this.spellOrb.position);
    this.spellHandGroup.add(this.spellOrbGlow);

    this.spellParticles = [];
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xaaccff,
      transparent: true,
      opacity: 0.9
    });
    for (let i = 0; i < 8; i++) {
      const spark = new THREE.Mesh(new THREE.SphereGeometry(0.015, 4, 4), sparkMat.clone());
      spark.visible = false;
      spark.userData = {
        angle: (i / 8) * Math.PI * 2,
        radius: 0.1,
        speed: 3 + Math.random() * 2,
        yOffset: (Math.random() - 0.5) * 0.1
      };
      this.spellHandGroup.add(spark);
      this.spellParticles.push(spark);
    }

    this.spellHandGroup.position.set(-0.35, -0.4, -0.5);
    this.spellHandGroup.rotation.set(0.3, 0.2, 0);
    this.spellHandGroup.visible = false;
    this.camera.add(this.spellHandGroup);
  }

  startSpellCast(callback) {
    if (this.isCastingSpell) return false;

    // Cancel reload/switch if active
    if (this.isReloading) {
      this.isReloading = false;
      this.reloadAnimProgress = 0;
      this.reloadIndicator?.classList.remove('active');
    }
    if (this.isSwitching) {
      this.isSwitching = false;
      this.switchProgress = 0;
    }

    this.isCastingSpell = true;
    this.spellCastProgress = 0;
    this.spellCastCallback = callback;

    this.weaponGroup.visible = false;
    this.spellHandGroup.visible = true;
    this.spellOrb.visible = true;
    this.spellOrbGlow.intensity = 3;

    return true;
  }

  getSpellOriginWorld() {
    const orbWorldPos = new THREE.Vector3();
    this.spellOrb.getWorldPosition(orbWorldPos);
    return orbWorldPos;
  }

  updateSpellCast(delta) {
    if (!this.isCastingSpell) return;

    this.spellCastProgress += delta;
    const t = this.spellCastProgress / this.spellCastDuration;

    const orbScale = 1 + Math.sin(t * Math.PI * 4) * 0.3;
    this.spellOrb.scale.setScalar(orbScale);
    this.spellOrbGlow.intensity = 3 + Math.sin(t * Math.PI * 6) * 2;

    this.spellFingers.forEach((finger, i) => {
      finger.rotation.x = -0.3 + Math.sin(t * Math.PI * 2 + i * 0.5) * 0.2;
    });

    if (t < 0.55) {
      this.spellParticles.forEach((p, i) => {
        p.visible = true;
        const d = p.userData;
        d.angle += delta * d.speed;
        const r = d.radius * (1 + t);
        p.position.x = this.spellOrb.position.x + Math.cos(d.angle) * r;
        p.position.y = this.spellOrb.position.y + d.yOffset + Math.sin(d.angle * 2) * 0.05;
        p.position.z = this.spellOrb.position.z + Math.sin(d.angle) * r;
        p.material.opacity = 0.9 - t * 0.5;
      });
    } else {
      this.spellParticles.forEach(p => p.visible = false);
    }

    if (t <= 0.3) {
      const phase = t / 0.3;
      this.spellHandGroup.position.x = -0.35 + 0.15 * this.easeOutQuad(phase);
      this.spellHandGroup.position.y = -0.4 + 0.25 * this.easeOutQuad(phase);
      this.spellHandGroup.position.z = -0.5 - 0.1 * this.easeOutQuad(phase);
      this.spellHandGroup.rotation.x = 0.3 - 0.5 * this.easeOutQuad(phase);
    } else if (t <= 0.5) {
      const phase = (t - 0.3) / 0.2;
      this.spellOrb.scale.setScalar(1 + phase * 0.5);
      this.spellOrbGlow.intensity = 5 + phase * 3;
    } else if (t <= 0.55) {
      if (!this.spellFired) {
        this.spellFired = true;
        if (this.spellCastCallback) {
          this.spellCastCallback(this.getSpellOriginWorld());
        }
        this.spellOrb.visible = false;
        this.spellOrbGlow.intensity = 0;
      }
    } else if (t <= 1.0) {
      const phase = (t - 0.55) / 0.45;
      this.spellHandGroup.position.x = -0.2 - 0.15 * this.easeInQuad(phase);
      this.spellHandGroup.position.y = -0.15 - 0.25 * this.easeInQuad(phase);
      this.spellHandGroup.position.z = -0.6 + 0.1 * this.easeInQuad(phase);
      this.spellHandGroup.rotation.x = -0.2 + 0.5 * this.easeInQuad(phase);
    }

    if (t >= 1.0) {
      this.endSpellCast();
    }
  }

  endSpellCast() {
    this.isCastingSpell = false;
    this.spellCastProgress = 0;
    this.spellCastCallback = null;
    this.spellFired = false;

    this.spellHandGroup.visible = false;
    this.spellOrb.visible = false;
    this.spellOrbGlow.intensity = 0;
    this.spellParticles.forEach(p => p.visible = false);

    this.spellHandGroup.position.set(-0.35, -0.4, -0.5);
    this.spellHandGroup.rotation.set(0.3, 0.2, 0);

    if (!this.isAiming || this.currentWeapon !== 'sniper') {
      this.weaponGroup.visible = true;
    }
  }

  createKillCounter() {
    this.counterCanvas = document.createElement('canvas');
    this.counterCanvas.width = 128;
    this.counterCanvas.height = 64;

    const ctx = this.counterCanvas.getContext('2d');
    ctx.fillStyle = '#000800';
    ctx.fillRect(0, 0, 128, 64);
    ctx.font = 'bold 40px monospace';
    ctx.fillStyle = '#00ff00';
    ctx.textAlign = 'center';
    ctx.fillText('000', 64, 45);

    this.counterTexture = new THREE.CanvasTexture(this.counterCanvas);
    this.counterTexture.needsUpdate = true;

    const screenGeom = new THREE.PlaneGeometry(0.07, 0.035);
    const screenMat = new THREE.MeshBasicMaterial({
      map: this.counterTexture,
      side: THREE.DoubleSide
    });

    this.killScreen = new THREE.Mesh(screenGeom, screenMat);
    this.killScreen.position.set(-0.045, 0, -0.08);  // On the left side
    this.killScreen.rotation.y = Math.PI / 2;        // Facing left (visible to player)
    this.killScreen.rotation.z = -0.1;               // Slight tilt
    this.weaponGroup.add(this.killScreen);

    this.updateKillCounter();
  }

  updateKillCounter() {
    if (!this.counterCanvas || !this.counterTexture) return;

    const ctx = this.counterCanvas.getContext('2d');
    const kills = this.killCounts[this.currentWeapon] || 0;

    ctx.fillStyle = '#001005';
    ctx.fillRect(0, 0, 128, 64);

    ctx.strokeStyle = '#003310';
    ctx.lineWidth = 1;
    for (let y = 0; y < 64; y += 4) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y);
      ctx.stroke();
    }

    ctx.font = 'bold 12px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00aa00';
    ctx.fillText('KILLS', 64, 15);

    ctx.font = 'bold 36px Courier New, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00ff00';
    ctx.fillText(kills.toString().padStart(3, '0'), 64, 50);

    this.counterTexture.needsUpdate = true;

    // Reposition kill counter based on weapon type
    if (this.killScreen) {
      const positions = {
        pistol: { x: -0.045, y: 0, z: -0.08 },
        smg: { x: -0.05, y: 0.02, z: -0.10 },
        sniper: { x: -0.045, y: 0.02, z: -0.15 },
        shotgun: { x: -0.055, y: 0.02, z: -0.10 },
        rocket: { x: -0.09, y: 0.02, z: -0.05 },
        raygun: { x: -0.05, y: 0.02, z: -0.05 },
        katana: { x: -0.03, y: 0.15, z: 0.02 }
      };
      const pos = positions[this.currentWeapon] || positions.pistol;
      this.killScreen.position.set(pos.x, pos.y, pos.z);
    }
  }

  addKill() {
    this.killCounts[this.currentWeapon]++;
    this.updateKillCounter();
  }

  setWeaponsData(weapons) {
    this.weapons = weapons;
  }

  setInventory(inventory) {
    this.inventory = inventory;
  }

  addAmmo(weaponType, amount) {
    if (this.ammo[weaponType]) {
      this.ammo[weaponType].reserve += amount;
      this.updateAmmoHUD();
    }
  }

  getBestRarity(weaponType) {
    const owned = this.inventory.filter(w => w.type === weaponType);
    if (owned.some(w => w.rarity === 'legendary')) return 'legendary';
    if (owned.some(w => w.rarity === 'rare')) return 'rare';
    return 'common';
  }

  switchWeapon(type) {
    if (!this.weapons[type]) return;
    if (this.currentWeapon === type) return;

    const hasWeapon = this.inventory.some(w => w.type === type);
    if (!hasWeapon && type !== 'pistol') return;

    // Cancel reload if active
    if (this.isReloading) {
      this.isReloading = false;
      this.reloadAnimProgress = 0;
      this.reloadIndicator?.classList.remove('active');
    }

    this.stopAiming();
    this.currentWeapon = type;
    this.currentRarity = this.getBestRarity(type);
    this.network.sendWeaponSwitch({ type: type, rarity: this.currentRarity });
    this.updateHUD();
    this.updateWeaponModel();
    this.updateAmmoHUD();
    this.updateRarityVisuals();
    this.updateKillCounter();

    // Reset position to hip position for new weapon
    const hipPos = this.hipPositions[type] || this.hipPositions.pistol;
    this.currentAimPos.x = hipPos.x;
    this.currentAimPos.y = hipPos.y;
    this.currentAimPos.z = hipPos.z;
    this.weaponBasePos.x = hipPos.x;
    this.weaponBasePos.y = hipPos.y;
    this.weaponBasePos.z = hipPos.z;

    // Reset fire cooldown so player can shoot immediately after switching
    this.lastShot = 0;

    this.isSwitching = true;
    this.switchProgress = 0;
    this.weaponGroup.position.y = this.weaponBasePos.y - 0.6;
    this.weaponGroup.rotation.x = 0.4;
    this.weaponGroup.rotation.z = -0.2;
  }

  updateRarityVisuals() {
    const color = this.rarityColors[this.currentRarity];
    const model = this.weaponModels[this.currentWeapon];

    if (!model) return;

    // Apply rarity effect to all meshes in the weapon model
    model.traverse(child => {
      if (child.isMesh && child.material) {
        if (this.currentRarity === 'common') {
          child.material.emissive?.setHex(0x000000);
          if (child.material.emissiveIntensity !== undefined) {
            child.material.emissiveIntensity = 0;
          }
        } else if (this.currentRarity === 'rare') {
          child.material.emissive?.setHex(color);
          if (child.material.emissiveIntensity !== undefined) {
            child.material.emissiveIntensity = 0.15;
          }
        } else if (this.currentRarity === 'legendary') {
          child.material.emissive?.setHex(color);
          if (child.material.emissiveIntensity !== undefined) {
            child.material.emissiveIntensity = 0.3;
          }
        }
      }
    });

    // Update glow light
    if (this.currentRarity === 'common') {
      this.rarityGlow.intensity = 0;
    } else if (this.currentRarity === 'rare') {
      this.rarityGlow.color.setHex(color);
      this.rarityGlow.intensity = 1;
    } else if (this.currentRarity === 'legendary') {
      this.rarityGlow.color.setHex(color);
      this.rarityGlow.intensity = 2;
    }
  }

  setWeaponRarity(weaponType, rarity) {
    // Check if we already have this exact weapon/rarity combo
    const alreadyHas = this.inventory.some(w => w.type === weaponType && w.rarity === rarity);
    if (!alreadyHas) {
      this.inventory.push({ type: weaponType, rarity: rarity });
    }

    // If this is the current weapon, update to best rarity
    if (this.currentWeapon === weaponType) {
      this.currentRarity = this.getBestRarity(weaponType);
      this.updateRarityVisuals();
    }
  }

  reload() {
    if (this.isReloading || this.isSwitching) return;

    const ammoData = this.ammo[this.currentWeapon];
    const weaponData = this.weapons[this.currentWeapon];

    if (!ammoData || !weaponData) return;
    if (ammoData.current >= weaponData.ammo) return;
    if (ammoData.reserve <= 0) return;

    this.isReloading = true;
    this.reloadAnimProgress = 0;
    this.reloadAnimDuration = weaponData.reloadTime / 1000;
    this.stopAiming();
    this.reloadIndicator?.classList.add('active');
    this.playSound('reload');

    setTimeout(() => {
      const needed = weaponData.ammo - ammoData.current;
      const toReload = Math.min(needed, ammoData.reserve);

      ammoData.current += toReload;
      ammoData.reserve -= toReload;

      this.isReloading = false;
      this.reloadIndicator?.classList.remove('active');
      this.updateAmmoHUD();
    }, weaponData.reloadTime);
  }

  inspectWeapon() {
    if (this.isInspecting || this.isReloading || this.isSwitching || this.isCastingSpell) return;

    this.isInspecting = true;
    this.inspectProgress = 0;
    this.stopAiming();
  }

  updateInspect(delta) {
    if (!this.isInspecting) return;

    this.inspectProgress += delta;
    const totalDuration = 1.8; // Shorter, cleaner animation

    // Phase timings
    const phase1End = 0.3;   // Tilt to show kill count
    const phase2End = 1.4;   // Hold position
    const phase3End = totalDuration; // Return

    // Target position: tilt weapon to show left side (kill counter)
    const targetX = 0.05;
    const targetY = -0.15;
    const targetZ = -0.38;
    const targetRotY = 0.6;  // Rotate to show left side
    const targetRotZ = -0.15;

    if (this.inspectProgress < phase1End) {
      // Phase 1: Smoothly tilt to show kill count
      const t = this.inspectProgress / phase1End;
      const ease = this.easeOutCubic(t);

      this.weaponGroup.position.x = this.weaponBasePos.x + (targetX - this.weaponBasePos.x) * ease;
      this.weaponGroup.position.y = this.weaponBasePos.y + (targetY - this.weaponBasePos.y) * ease;
      this.weaponGroup.position.z = this.weaponBasePos.z + (targetZ - this.weaponBasePos.z) * ease;
      this.weaponGroup.rotation.x = 0;
      this.weaponGroup.rotation.y = targetRotY * ease;
      this.weaponGroup.rotation.z = targetRotZ * ease;

    } else if (this.inspectProgress < phase2End) {
      // Phase 2: Hold position to look at kill count
      this.weaponGroup.position.x = targetX;
      this.weaponGroup.position.y = targetY;
      this.weaponGroup.position.z = targetZ;
      this.weaponGroup.rotation.x = 0;
      this.weaponGroup.rotation.y = targetRotY;
      this.weaponGroup.rotation.z = targetRotZ;

    } else if (this.inspectProgress < phase3End) {
      // Phase 3: Smoothly return to normal
      const t = (this.inspectProgress - phase2End) / (phase3End - phase2End);
      const ease = this.easeOutCubic(t);

      this.weaponGroup.position.x = targetX + (this.weaponBasePos.x - targetX) * ease;
      this.weaponGroup.position.y = targetY + (this.weaponBasePos.y - targetY) * ease;
      this.weaponGroup.position.z = targetZ + (this.weaponBasePos.z - targetZ) * ease;
      this.weaponGroup.rotation.x = 0;
      this.weaponGroup.rotation.y = targetRotY * (1 - ease);
      this.weaponGroup.rotation.z = targetRotZ * (1 - ease);

    } else {
      // End inspect
      this.isInspecting = false;
      this.inspectProgress = 0;
      this.weaponGroup.position.set(this.weaponBasePos.x, this.weaponBasePos.y, this.weaponBasePos.z);
      this.weaponGroup.rotation.set(0, 0, 0);
    }
  }

  easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  updateAmmoHUD() {
    const ammoData = this.ammo[this.currentWeapon];
    if (this.ammoDisplay) this.ammoDisplay.textContent = ammoData.current;
    if (this.ammoReserve) this.ammoReserve.textContent = ammoData.reserve;
  }

  resetAmmo() {
    this.ammo = {
      pistol: { current: 12, reserve: 48 },
      smg: { current: 30, reserve: 120 },
      sniper: { current: 5, reserve: 20 },
      shotgun: { current: 6, reserve: 24 },
      rocket: { current: 4, reserve: 12 },
      raygun: { current: 100, reserve: 0 },
      katana: { current: 1, reserve: 0 }
    };
    this.raygunCharge = 100;
    this.currentWeapon = 'pistol';
    this.currentRarity = this.getBestRarity('pistol');
    this.isReloading = false;
    this.reloadIndicator?.classList.remove('active');
    this.updateAmmoHUD();
    this.updateHUD();
    this.updateWeaponModel();
    this.updateRarityVisuals();
  }

  updateWeaponModel() {
    // Hide all weapon models
    Object.values(this.weaponModels).forEach(model => model.visible = false);

    // Show current weapon model
    if (this.weaponModels[this.currentWeapon]) {
      this.weaponModels[this.currentWeapon].visible = true;
    }

    // Reset scale
    this.weaponGroup.scale.set(1, 1, 1);
  }

  updateHUD() {
    const weapon = this.weapons[this.currentWeapon];
    const nameEl = document.getElementById('weapon-name');

    let displayName = weapon.name;
    if (this.currentRarity === 'rare') displayName += ' [R]';
    if (this.currentRarity === 'legendary') displayName += ' [L]';

    nameEl.textContent = displayName;

    nameEl.style.color = '#fff';
    nameEl.style.textShadow = '0 0 15px #00ffcc';
    if (this.currentRarity === 'rare') {
      nameEl.style.color = '#4488ff';
      nameEl.style.textShadow = '0 0 15px #4488ff';
    } else if (this.currentRarity === 'legendary') {
      nameEl.style.color = '#ffaa00';
      nameEl.style.textShadow = '0 0 20px #ffaa00';
    }

    document.querySelectorAll('.weapon-key').forEach((el, i) => {
      el.classList.toggle('active',
        (i === 0 && this.currentWeapon === 'pistol') ||
        (i === 1 && this.currentWeapon === 'smg') ||
        (i === 2 && this.currentWeapon === 'sniper') ||
        (i === 3 && this.currentWeapon === 'shotgun') ||
        (i === 4 && this.currentWeapon === 'rocket') ||
        (i === 5 && this.currentWeapon === 'raygun') ||
        (i === 6 && this.currentWeapon === 'katana')
      );
    });
  }

  startShooting() {
    this.isShooting = true;
  }

  stopShooting() {
    this.isShooting = false;
  }

  startAiming() {
    this.isAiming = true;
    this.targetFOV = this.aimFOV[this.currentWeapon];

    if (this.currentWeapon === 'sniper') {
      this.scopeOverlay?.classList.add('active');
      this.weaponGroup.visible = false;
    }
  }

  stopAiming() {
    this.isAiming = false;
    this.targetFOV = this.defaultFOV;
    this.scopeOverlay?.classList.remove('active');
    this.weaponGroup.visible = true;
  }

  update(delta) {
    if (this.isShooting && !this.isCastingSpell && !this.isInspecting) {
      if (this.currentWeapon === 'raygun') {
        this.updateRaygunFiring(delta);
      } else {
        this.tryShoot();
      }
    }

    this.updateAiming(delta);
    this.updateTracers(delta);
    this.updateMuzzleFlashes(delta);
    this.updateInspect(delta);
    if (!this.isInspecting) {
      this.updateWeaponSway(delta);
    }
    this.updateImpacts(delta);
    this.updateLegendaryEffect(delta);
    this.updateHitParticles(delta);
    this.updateSpellCast(delta);
    this.updateRockets(delta);
    this.updateRaygunBeam(delta);
    this.updateRaygunVisuals(delta);
    this.updateKatanaSwing(delta);

    // Always recharge Raygun in background
    this.updateRaygunRecharge(delta);
  }

  updateRaygunFiring(delta) {
    if (this.raygunCharge <= 0) {
      this.stopRaygunBeam();
      return;
    }

    this.raygunCharge -= this.raygunDrainRate * delta;
    this.raygunCharge = Math.max(0, this.raygunCharge);
    this.ammo.raygun.current = Math.round(this.raygunCharge);
    this.updateAmmoHUD();

    if (!this.raygunFiring) {
      this.startRaygunBeam();
    }

    // Deal damage continuously
    this.raygunDamageTimer = (this.raygunDamageTimer || 0) + delta;
    if (this.raygunDamageTimer >= 0.1) { // Damage every 100ms
      this.raygunDamageTimer = 0;
      this.fireRaygunDamage();
    }
  }

  updateRaygunRecharge(delta) {
    // Only recharge if not trying to fire the active Raygun
    if (this.currentWeapon === 'raygun' && this.isShooting) return;

    if (this.raygunCharge < this.raygunMaxCharge) {
      this.raygunCharge += this.raygunRechargeRate * delta;
      this.raygunCharge = Math.min(this.raygunMaxCharge, this.raygunCharge);
      this.ammo.raygun.current = Math.round(this.raygunCharge);

      // Only update HUD if Raygun is actually selected
      if (this.currentWeapon === 'raygun') {
        this.updateAmmoHUD();
      }
    }

    // Stop beam if we switched away or stopped shooting
    if (this.currentWeapon !== 'raygun' || !this.isShooting) {
      this.stopRaygunBeam();
    }
  }

  startRaygunBeam() {
    if (this.raygunFiring) return;
    if (!this.raygunShaderMaterial) {
      this.initRaygunShaders();
    }
    this.raygunFiring = true;

    this.raygunBeamGroup = new THREE.Group();

    // Volumetric beam using custom shader
    this.raygunBeamPlanes = [];
    const beamGeom = new THREE.PlaneGeometry(0.5, 1);
    beamGeom.rotateX(Math.PI / 2); // Lies on XZ plane
    beamGeom.translate(0, 0, 0.5); // Start at 0, extend to 1 along +Z

    for (let i = 0; i < 3; i++) {
      if (!this.raygunShaderMaterial) continue;
      const mat = this.raygunShaderMaterial.clone();
      mat.uniforms.color.value.set(i === 0 ? 0x00ffff : (i === 1 ? 0x4488ff : 0xaa44ff));
      const plane = new THREE.Mesh(beamGeom, mat);
      plane.rotation.z = (i / 3) * Math.PI;
      this.raygunBeamGroup.add(plane);
      this.raygunBeamPlanes.push(plane);
    }

    // Core glow at muzzle
    const coreGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.9 })
    );
    this.raygunCoreGlow = coreGlow;
    this.raygunBeamGroup.add(coreGlow);

    // Electric particles pool
    this.raygunParticles = [];
    const particleMat = new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.8 });
    for (let i = 0; i < 30; i++) {
      const size = 0.02 + Math.random() * 0.04;
      const particle = new THREE.Mesh(new THREE.SphereGeometry(size, 4, 4), particleMat.clone());
      particle.visible = false;
      particle.userData = { velocity: new THREE.Vector3(), life: 0, maxLife: 0 };
      this.raygunBeamGroup.add(particle);
      this.raygunParticles.push(particle);
    }

    // Impact sparks
    this.raygunSparks = [];
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true });
    for (let i = 0; i < 20; i++) {
      const spark = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.08), sparkMat.clone());
      spark.visible = false;
      spark.userData = { velocity: new THREE.Vector3(), life: 0 };
      this.raygunBeamGroup.add(spark);
      this.raygunSparks.push(spark);
    }

    // Impact glow
    this.raygunImpactGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x00ffff, transparent: true, opacity: 0.6 })
    );
    this.raygunImpactGlow.visible = false;
    this.raygunBeamGroup.add(this.raygunImpactGlow);

    this.scene.add(this.raygunBeamGroup);
    this.raygunParticleTimer = 0;

    // Play sound
    if (!this.raygunSound) {
      this.raygunSound = new Audio('/src/Sound/electric.mp3');
      this.raygunSound.loop = true;
      this.raygunSound.volume = 0.5;
    }
    this.raygunSound.currentTime = 0;
    this.raygunSound.play().catch(() => { });

    // Notify other players
    this.network?.socket?.emit('raygunStart', {});
  }

  stopRaygunBeam() {
    if (!this.raygunFiring) return;
    this.raygunFiring = false;

    if (this.raygunBeamGroup) {
      this.scene.remove(this.raygunBeamGroup);
      this.raygunBeamPlanes?.forEach(plane => {
        plane.geometry.dispose();
        plane.material.dispose();
      });
      this.raygunParticles?.forEach(p => { p.geometry.dispose(); p.material.dispose(); });
      this.raygunSparks?.forEach(s => { s.geometry.dispose(); s.material.dispose(); });
      if (this.raygunCoreGlow) {
        this.raygunCoreGlow.geometry.dispose();
        this.raygunCoreGlow.material.dispose();
      }
      if (this.raygunImpactGlow) {
        this.raygunImpactGlow.geometry.dispose();
        this.raygunImpactGlow.material.dispose();
      }
      this.raygunBeamGroup = null;
      this.raygunBeamPlanes = [];
      this.raygunParticles = [];
      this.raygunSparks = [];
    }

    if (this.raygunSound) {
      this.raygunSound.pause();
    }

    // Notify other players
    this.network?.socket?.emit('raygunStop', {});
  }

  updateRaygunBeam(delta) {
    if (!this.raygunFiring || !this.raygunBeamGroup || !this.raygunBeamPlanes) return;
    if (!this.weaponModels.raygun || !this.weaponModels.raygun.matrixWorld) return;

    const muzzlePos = new THREE.Vector3(0, 0, -0.25);
    this.weaponModels.raygun.localToWorld(muzzlePos);

    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(this.camera.quaternion);

    // Large spread for chaotic effect
    const spreadAngle = 0.12;
    direction.x += (Math.random() - 0.5) * spreadAngle;
    direction.y += (Math.random() - 0.5) * spreadAngle;
    direction.normalize();

    this.raycaster.set(this.camera.position, direction);
    this.raycaster.far = 30;

    let endPoint = this.camera.position.clone().add(direction.clone().multiplyScalar(30));
    let hasHit = false;

    const targets = [];
    if (this.network?.game?.remotePlayers) {
      this.network.game.remotePlayers.forEach(mesh => {
        if (mesh && mesh.visible && mesh.matrixWorld) targets.push(mesh);
      });
    }
    if (this.network?.game?.monsters) {
      this.network.game.monsters.forEach(monster => {
        if (monster && monster.visible && monster.matrixWorld) targets.push(monster);
      });
    }
    if (this.network?.game?.bossMesh && this.network.game.bossMesh.visible && this.network.game.bossMesh.matrixWorld) {
      targets.push(this.network.game.bossMesh);
    }

    // Set camera for sprite raycasting
    this.raycaster.camera = this.camera;
    
    try {
      const intersects = this.raycaster.intersectObjects(targets, true);
      if (intersects.length > 0) {
        endPoint = intersects[0].point;
        hasHit = true;
      }
    } catch (e) {
      // Ignore raycast errors
    }

    this.raygunBeamGroup.position.copy(muzzlePos);
    this.raygunBeamGroup.lookAt(endPoint);

    const beamLength = muzzlePos.distanceTo(endPoint);
    const time = performance.now() * 0.001;

    // Update shader beams
    this.raygunBeamPlanes.forEach((plane, index) => {
      if (!plane || !plane.material) return;
      // Pulsing thickness and scrolling energy
      const pulsate = 1.0 + Math.sin(time * 25.0 + index) * 0.2;
      plane.scale.set(pulsate, 1.0, beamLength);
      if (plane.material.uniforms?.time) {
        plane.material.uniforms.time.value = time;
      }

      // Random jitter for "electric" feel
      plane.rotation.z = (index / 3) * Math.PI + (Math.random() - 0.5) * 0.15;
    });

    // Update core glow with pulsing
    if (this.raygunCoreGlow) {
      const pulse = 0.8 + Math.sin(performance.now() * 0.02) * 0.3 + Math.random() * 0.3;
      this.raygunCoreGlow.scale.setScalar(pulse);
      this.raygunCoreGlow.material.opacity = 0.7 + Math.random() * 0.3;
    }

    // Spawn electric particles along beam
    this.raygunParticleTimer = (this.raygunParticleTimer || 0) + delta;
    if (this.raygunParticleTimer > 0.02 && this.raygunParticles) {
      this.raygunParticleTimer = 0;

      // Find inactive particle
      const particle = this.raygunParticles.find(p => !p.visible);
      if (particle) {
        const t = Math.random();
        particle.position.set(0, 0, t * beamLength);
        particle.position.x += (Math.random() - 0.5) * 0.4;
        particle.position.y += (Math.random() - 0.5) * 0.4;
        particle.visible = true;
        particle.userData.life = 0;
        particle.userData.maxLife = 0.15 + Math.random() * 0.15;
        particle.userData.velocity.set(
          (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 3,
          (Math.random() - 0.5) * 3
        );
        particle.material.color.setHSL(0.5 + Math.random() * 0.2, 1, 0.6);
      }
    }

    // Update particles
    if (this.raygunParticles) {
      this.raygunParticles.forEach(p => {
        if (!p || !p.visible || !p.userData) return;
        p.userData.life += delta;
        if (p.userData.life >= p.userData.maxLife) {
          p.visible = false;
          return;
        }
        if (p.userData.velocity) {
          p.position.add(p.userData.velocity.clone().multiplyScalar(delta));
        }
        if (p.material) {
          p.material.opacity = 1 - (p.userData.life / p.userData.maxLife);
        }
        p.scale.setScalar(1 - (p.userData.life / p.userData.maxLife) * 0.5);
      });
    }

    // Impact effects
    if (this.raygunImpactGlow) {
      this.raygunImpactGlow.visible = hasHit;
      if (hasHit) {
        this.raygunImpactGlow.position.set(0, 0, beamLength);
        this.raygunImpactGlow.scale.setScalar(0.8 + Math.random() * 0.6);
        this.raygunImpactGlow.material.opacity = 0.5 + Math.random() * 0.3;

        // Spawn impact sparks
        if (Math.random() < 0.3 && this.raygunSparks) {
          const spark = this.raygunSparks.find(s => !s.visible);
          if (spark) {
            spark.position.set(0, 0, beamLength);
            spark.visible = true;
            spark.userData.life = 0;
            spark.userData.velocity.set(
              (Math.random() - 0.5) * 8,
              Math.random() * 5,
              (Math.random() - 0.5) * 8
            );
            spark.lookAt(spark.position.clone().add(spark.userData.velocity));
          }
        }
      }
    }

    // Update sparks
    if (this.raygunSparks) {
      this.raygunSparks.forEach(s => {
        if (!s || !s.visible || !s.userData) return;
        s.userData.life += delta;
        if (s.userData.life > 0.2) {
          s.visible = false;
          return;
        }
        if (s.userData.velocity) {
          s.position.add(s.userData.velocity.clone().multiplyScalar(delta));
          s.userData.velocity.y -= 15 * delta; // gravity
          s.lookAt(s.position.clone().add(s.userData.velocity));
        }
        if (s.material) {
          s.material.opacity = 1 - s.userData.life / 0.2;
          s.material.color.setHSL(0.5 + Math.random() * 0.1, 1, 0.7);
        }
      });
    }
  }

  fireRaygunDamage() {
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(this.camera.quaternion);

    // Large spread for imprecision
    const spreadAngle = 0.15;
    direction.x += (Math.random() - 0.5) * spreadAngle;
    direction.y += (Math.random() - 0.5) * spreadAngle;
    direction.normalize();

    this.raycaster.set(this.camera.position, direction);
    this.raycaster.far = 30;
    this.raycaster.camera = this.camera;

    // Get world colliders for wall checks
    const worldColliders = this.network.game.world?.colliders || [];
    const worldMeshes = worldColliders.map(c => c.mesh).filter(m => m);

    // Check wall collision first
    const wallHits = this.raycaster.intersectObjects(worldMeshes, false);
    const wallDist = wallHits.length > 0 ? wallHits[0].distance : Infinity;

    try {
      // Check players
      if (this.network?.game?.remotePlayers) {
        const playerMeshes = [];
        this.network.game.remotePlayers.forEach((mesh, id) => {
          if (mesh && mesh.visible && mesh.matrixWorld) {
            mesh.userData.playerId = id;
            playerMeshes.push(mesh);
          }
        });

        const playerHits = this.raycaster.intersectObjects(playerMeshes, true);
        if (playerHits.length > 0 && playerHits[0].distance < wallDist) {
          let hitMesh = playerHits[0].object;
          while (hitMesh.parent && !hitMesh.userData.playerId) {
            hitMesh = hitMesh.parent;
          }
          if (hitMesh.userData.playerId) {
            this.network.sendShoot({
              origin: this.camera.position,
              direction: direction,
              hitPlayerId: hitMesh.userData.playerId,
              isHeadshot: false
            });
            return;
          }
        }
      }

      // Check monsters
      if (this.network?.game?.monsters) {
        const monsterMeshes = [];
        this.network.game.monsters.forEach((monster, id) => {
          if (monster && monster.visible && monster.userData.health > 0 && monster.matrixWorld) {
            monster.userData.monsterId = id;
            monsterMeshes.push(monster);
          }
        });

        const monsterHits = this.raycaster.intersectObjects(monsterMeshes, true);
        if (monsterHits.length > 0 && monsterHits[0].distance < wallDist) {
          let hitMesh = monsterHits[0].object;
          while (hitMesh.parent && !hitMesh.userData.monsterId) {
            hitMesh = hitMesh.parent;
          }
          if (hitMesh.userData.monsterId) {
            this.network.sendShootMonster(hitMesh.userData.monsterId);
            return;
          }
        }
      }

      // Check boss
      if (this.network?.game?.bossMesh && this.network.game.worldBoss && this.network.game.bossMesh.matrixWorld) {
        const bossHits = this.raycaster.intersectObject(this.network.game.bossMesh, true);
        if (bossHits.length > 0 && bossHits[0].distance < wallDist) {
          this.network.sendShootBoss({ isWeakSpot: false });
        }
      }
    } catch (e) {
      // Ignore raycast errors
    }
  }

  updateRaygunVisuals(delta) {
    if (!this.raygunCore || !this.raygunEmitter || !this.raygunChargeIndicator) return;

    const chargePercent = this.raygunCharge / this.raygunMaxCharge;

    // Pulse the core based on charge
    const pulse = 0.3 + Math.sin(performance.now() * 0.01) * 0.2;
    this.raygunCore.material.emissiveIntensity = pulse * chargePercent;

    // Emitter brightness
    this.raygunEmitter.material.emissiveIntensity = this.raygunFiring ? 1.0 : 0.3 * chargePercent;

    // Charge indicator color (cyan when full, red when low)
    if (chargePercent > 0.3) {
      this.raygunChargeIndicator.material.color.setHex(0x00ffff);
      this.raygunChargeIndicator.material.emissive.setHex(0x00aaff);
    } else {
      this.raygunChargeIndicator.material.color.setHex(0xff3300);
      this.raygunChargeIndicator.material.emissive.setHex(0xaa0000);
    }
    this.raygunChargeIndicator.scale.y = chargePercent;
    this.raygunChargeIndicator.position.y = -0.03 * (1 - chargePercent);
  }

  updateLegendaryEffect(delta) {
    if (this.currentRarity !== 'legendary') {
      if (this.legendaryParticles && this.legendaryParticles.length > 0) {
        this.legendaryParticles.forEach(p => {
          p.visible = false;
          this.weaponGroup.remove(p);
        });
      }
      return;
    }

    this.holoTime += delta * 2;

    const hue = (this.holoTime * 0.1) % 1;
    const color = new THREE.Color();
    color.setHSL(hue, 0.8, 0.5);

    this.weaponMat.emissive.copy(color);
    this.rarityGlow.color.copy(color);

    const pulse = 0.3 + Math.sin(this.holoTime * 3) * 0.15;
    this.weaponMat.emissiveIntensity = pulse;

    if (!this.legendaryParticles) {
      this.legendaryParticles = [];
      const sharedGeom = new THREE.SphereGeometry(0.01, 4, 4);
      for (let i = 0; i < 6; i++) {
        const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 1 });
        const p = new THREE.Mesh(sharedGeom, mat);
        p.visible = false;
        p.userData = { velocity: new THREE.Vector3(), life: 0, maxLife: 1 };
        this.legendaryParticles.push(p);
      }
    }

    for (const p of this.legendaryParticles) {
      if (!p.visible && Math.random() < 0.12 * delta * 60) {
        p.position.set(
          (Math.random() - 0.5) * 0.08,
          (Math.random() - 0.5) * 0.08,
          -0.15 + (Math.random() - 0.5) * 0.2
        );
        p.userData.velocity.set(0, 0.025, 0);
        p.userData.life = 0;
        p.userData.maxLife = 0.5 + Math.random() * 0.3;
        p.material.opacity = 1;
        p.scale.setScalar(1);
        p.visible = true;
        this.weaponGroup.add(p);
      }

      if (!p.visible) continue;

      p.userData.life += delta;
      const lifeRatio = p.userData.life / p.userData.maxLife;

      p.position.y += p.userData.velocity.y * delta;
      p.material.opacity = 1 - lifeRatio;

      const newHue = (this.holoTime * 0.1 + lifeRatio * 0.3) % 1;
      p.material.color.setHSL(newHue, 1, 0.6);

      if (p.userData.life >= p.userData.maxLife) {
        p.visible = false;
        this.weaponGroup.remove(p);
      }
    }
  }

  updateAiming(delta) {
    const lerpSpeed = 12;
    this.currentFOV += (this.targetFOV - this.currentFOV) * lerpSpeed * delta;
    this.camera.fov = this.currentFOV;
    this.camera.updateProjectionMatrix();

    const aimPos = this.aimPositions[this.currentWeapon] || this.aimPositions.pistol;
    const hipPos = this.hipPositions[this.currentWeapon] || this.hipPositions.pistol;

    if (this.isAiming && this.currentWeapon !== 'sniper') {
      this.currentAimPos.x += (aimPos.x - this.currentAimPos.x) * lerpSpeed * delta;
      this.currentAimPos.y += (aimPos.y - this.currentAimPos.y) * lerpSpeed * delta;
      this.currentAimPos.z += (aimPos.z - this.currentAimPos.z) * lerpSpeed * delta;
    } else if (!this.isAiming) {
      this.currentAimPos.x += (hipPos.x - this.currentAimPos.x) * lerpSpeed * delta;
      this.currentAimPos.y += (hipPos.y - this.currentAimPos.y) * lerpSpeed * delta;
      this.currentAimPos.z += (hipPos.z - this.currentAimPos.z) * lerpSpeed * delta;
    }

    this.weaponBasePos.x = this.currentAimPos.x;
    this.weaponBasePos.y = this.currentAimPos.y;
    this.weaponBasePos.z = this.currentAimPos.z;
  }

  tryShoot() {
    if (this.isReloading || this.isSwitching || this.isSwinging) return;

    const weapon = this.weapons[this.currentWeapon];
    if (!weapon) return;

    // Handle katana melee attack
    if (this.currentWeapon === 'katana') {
      const now = Date.now();
      if (now - this.lastShot < weapon.fireRate) return;
      this.lastShot = now;
      this.swingKatana();
      return;
    }

    const ammoData = this.ammo[this.currentWeapon];
    if (ammoData.current <= 0) {
      this.reload();
      return;
    }

    const now = Date.now();
    if (now - this.lastShot < weapon.fireRate) return;

    this.lastShot = now;
    ammoData.current--;
    this.updateAmmoHUD();
    if (this.currentWeapon !== 'rocket') {
      this.playSound();
    }
    this.shoot();
  }

  playSound(name) {
    const soundName = name || this.currentWeapon;
    const sound = this.sounds[soundName];
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => { });
    }
  }

  playHeadshotSound() {
    this.playSound('headshot');
  }

  playMonsterkillSound() {
    this.playSound('monsterkill');
  }

  swingKatana() {
    if (this.isSwinging) return;
    this.isSwinging = true;
    this.swingProgress = 0;
    
    // Play swing sound
    this.playSound('punch');
    
    // Perform melee hit detection
    setTimeout(() => {
      this.checkMeleeHit();
    }, 150); // Hit detection at the peak of swing
  }

  checkMeleeHit() {
    const weapon = this.weapons.katana;
    if (!weapon) return;
    
    const origin = this.camera.position.clone();
    const range = 5; // Extended range for better hit detection
    this.raycaster.far = range;
    this.raycaster.camera = this.camera;
    
    let hitPlayerId = null;
    let hitMonsterId = null;
    let hitBoss = false;
    
    // Get forward direction for cone check
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyQuaternion(this.camera.quaternion);

    // Get world colliders for wall checks
    const worldColliders = this.network.game.world?.colliders || [];
    const worldMeshes = worldColliders.map(c => c.mesh).filter(m => m);

    // Helper function to check if wall blocks line of sight
    const isBlockedByWall = (targetPos, targetDist) => {
      const direction = targetPos.clone().sub(origin).normalize();
      this.raycaster.set(origin, direction);
      this.raycaster.far = targetDist + 1;
      const wallHits = this.raycaster.intersectObjects(worldMeshes, false);
      return wallHits.length > 0 && wallHits[0].distance < targetDist - 0.3;
    };
    
    try {
      // HYBRID APPROACH: Raycast + Distance/Cone check
      
      // 1. First try distance-based cone detection (more reliable)
      const coneAngle = Math.cos(Math.PI / 3); // 60 degree cone (30 each side)
      
      // Check players with cone detection
      const remotePlayers = this.network.game.getRemotePlayers();
      remotePlayers.forEach((mesh, id) => {
        if (hitPlayerId) return;
        if (!mesh || !mesh.visible || !mesh.userData?.id) return;
        
        const targetPos = mesh.position.clone();
        targetPos.y += 1; // Aim at center mass
        const toTarget = targetPos.clone().sub(origin);
        const dist = toTarget.length();
        
        if (dist <= range) {
          toTarget.normalize();
          const dot = forward.dot(toTarget);
          if (dot >= coneAngle) {
            // Check if wall blocks the melee attack
            if (!isBlockedByWall(targetPos, dist)) {
              hitPlayerId = mesh.userData.id;
            }
          }
        }
      });
      
      // Check monsters with cone detection
      if (!hitPlayerId && this.network.game.monsters) {
        this.network.game.monsters.forEach((monster, id) => {
          if (hitMonsterId) return;
          if (!monster || !monster.visible || !monster.userData?.id) return;
          
          const targetPos = monster.position.clone();
          targetPos.y += 0.5;
          const toTarget = targetPos.clone().sub(origin);
          const dist = toTarget.length();
          
          if (dist <= range) {
            toTarget.normalize();
            const dot = forward.dot(toTarget);
            if (dot >= coneAngle) {
              // Check if wall blocks the melee attack
              if (!isBlockedByWall(targetPos, dist)) {
                hitMonsterId = monster.userData.id;
              }
            }
          }
        });
      }
      
      // Check boss with cone detection
      if (!hitPlayerId && !hitMonsterId && this.network.game.bossMesh?.visible && this.network.game.worldBoss) {
        const bossPos = new THREE.Vector3(
          this.network.game.worldBoss.position.x,
          this.network.game.worldBoss.position.y + 2,
          this.network.game.worldBoss.position.z
        );
        const toTarget = bossPos.clone().sub(origin);
        const dist = toTarget.length();
        
        if (dist <= range + 3) { // Boss is bigger
          toTarget.normalize();
          const dot = forward.dot(toTarget);
          if (dot >= coneAngle * 0.7) { // Wider angle for boss
            // Check if wall blocks the melee attack
            if (!isBlockedByWall(bossPos, dist)) {
              hitBoss = true;
            }
          }
        }
      }
      
      // 2. Fallback: Raycast arc if cone didn't hit
      if (!hitPlayerId && !hitMonsterId && !hitBoss) {
        const playerTargets = [];
        const monsterTargets = [];
        
        remotePlayers.forEach((mesh, id) => {
          if (mesh && mesh.visible && mesh.userData?.id && mesh.matrixWorld) {
            playerTargets.push(mesh);
            mesh.traverse(child => {
              if (child.isMesh && child.matrixWorld) {
                child.userData.playerId = mesh.userData.id;
                playerTargets.push(child);
              }
            });
          }
        });
        
        if (this.network.game.monsters) {
          this.network.game.monsters.forEach((monster, id) => {
            if (monster && monster.visible && monster.userData?.id && monster.matrixWorld) {
              monster.userData.monsterId = monster.userData.id;
              monsterTargets.push(monster);
              monster.traverse(child => {
                if (child.isMesh && child.matrixWorld) {
                  child.userData.monsterId = monster.userData.id;
                  monsterTargets.push(child);
                }
              });
            }
          });
        }
        
        const right = new THREE.Vector3(1, 0, 0);
        right.applyQuaternion(this.camera.quaternion);
        const up = new THREE.Vector3(0, 1, 0);
        up.applyQuaternion(this.camera.quaternion);
        
        const arcAngles = [
          { h: 0, v: 0 }, { h: -0.5, v: 0 }, { h: 0.5, v: 0 },
          { h: -0.3, v: 0.2 }, { h: 0.3, v: 0.2 },
          { h: -0.3, v: -0.2 }, { h: 0.3, v: -0.2 },
        ];
        
        for (const angle of arcAngles) {
          if (hitPlayerId || hitMonsterId || hitBoss) break;
          
          const dir = forward.clone();
          dir.addScaledVector(right, angle.h);
          dir.addScaledVector(up, angle.v);
          dir.normalize();
          
          this.raycaster.set(origin, dir);
          
          if (!hitPlayerId && playerTargets.length > 0) {
            const hits = this.raycaster.intersectObjects(playerTargets, true);
            if (hits.length > 0) {
              let hitObject = hits[0].object;
              while (hitObject && !hitObject.userData?.id && !hitObject.userData?.playerId) {
                hitObject = hitObject.parent;
              }
              hitPlayerId = hitObject?.userData?.id || hitObject?.userData?.playerId || null;
            }
          }
          
          if (!hitPlayerId && !hitMonsterId && monsterTargets.length > 0) {
            const hits = this.raycaster.intersectObjects(monsterTargets, true);
            if (hits.length > 0) {
              let hitObject = hits[0].object;
              while (hitObject && !hitObject.userData?.monsterId) {
                hitObject = hitObject.parent;
              }
              hitMonsterId = hitObject?.userData?.monsterId || null;
            }
          }
          
          if (!hitPlayerId && !hitMonsterId && !hitBoss && this.network.game.bossMesh?.visible) {
            const hits = this.raycaster.intersectObjects([this.network.game.bossMesh], true);
            if (hits.length > 0) hitBoss = true;
          }
        }
      }
    } catch (e) {
      // Ignore errors
    }
    
    // Send melee attack to server
    this.network.sendMeleeAttack({
      hitPlayerId: hitPlayerId,
      hitMonsterId: hitMonsterId,
      hitBoss: hitBoss
    });
    
    // Show hitmarker if hit
    if (hitPlayerId || hitMonsterId || hitBoss) {
      this.network.game.hud.showHitmarker(false);
    }
    
    // Create slash effect
    this.createSlashEffect();
  }

  createSlashEffect() {
    const slashGeom = new THREE.TorusGeometry(0.8, 0.02, 4, 16, Math.PI * 0.8);
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xccddff,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    const slash = new THREE.Mesh(slashGeom, slashMat);
    
    // Position in front of camera
    slash.position.copy(this.camera.position);
    const forward = new THREE.Vector3(0, 0, -1.5);
    forward.applyQuaternion(this.camera.quaternion);
    slash.position.add(forward);
    slash.quaternion.copy(this.camera.quaternion);
    slash.rotateX(Math.PI / 2);
    slash.rotateZ(Math.PI / 4);
    
    this.scene.add(slash);
    
    const startTime = performance.now();
    const duration = 200;
    
    const animateSlash = () => {
      const elapsed = performance.now() - startTime;
      const t = elapsed / duration;
      
      if (t >= 1) {
        this.scene.remove(slash);
        slash.geometry.dispose();
        slash.material.dispose();
        return;
      }
      
      slash.scale.setScalar(1 + t * 0.5);
      slash.material.opacity = 0.8 * (1 - t);
      slash.rotateZ(0.15);
      
      requestAnimationFrame(animateSlash);
    };
    
    animateSlash();
  }

  updateKatanaSwing(delta) {
    if (!this.isSwinging) return;
    
    this.swingProgress += delta;
    const t = this.swingProgress / this.swingDuration;
    
    if (t >= 1) {
      this.isSwinging = false;
      this.swingProgress = 0;
      // Reset position
      this.weaponGroup.rotation.x = 0;
      this.weaponGroup.rotation.z = 0;
      return;
    }
    
    // Swing animation: wind up -> swing -> follow through
    const katana = this.weaponModels.katana;
    if (!katana) return;
    
    if (t < 0.2) {
      // Wind up
      const windUp = t / 0.2;
      this.weaponGroup.rotation.z = -0.3 * windUp;
      this.weaponGroup.rotation.x = 0.2 * windUp;
      this.weaponGroup.position.x = this.weaponBasePos.x + 0.1 * windUp;
    } else if (t < 0.5) {
      // Swing
      const swing = (t - 0.2) / 0.3;
      const easeSwing = 1 - Math.pow(1 - swing, 3);
      this.weaponGroup.rotation.z = -0.3 + 1.2 * easeSwing;
      this.weaponGroup.rotation.x = 0.2 - 0.6 * easeSwing;
      this.weaponGroup.position.x = this.weaponBasePos.x + 0.1 - 0.25 * easeSwing;
    } else {
      // Follow through and recover
      const recover = (t - 0.5) / 0.5;
      const easeRecover = 1 - Math.pow(1 - recover, 2);
      this.weaponGroup.rotation.z = 0.9 * (1 - easeRecover);
      this.weaponGroup.rotation.x = -0.4 * (1 - easeRecover);
      this.weaponGroup.position.x = this.weaponBasePos.x - 0.15 * (1 - easeRecover);
    }
  }

  shoot() {
    const weapon = this.weapons[this.currentWeapon];

    if (this.currentWeapon === 'rocket') {
      this.fireRocket();
      this.createMuzzleFlash();
      this.applyRecoil();
      return;
    }

    const pellets = weapon?.pellets || 1;
    const spread = weapon?.spread || 0;

    const origin = this.camera.position.clone();
    this.raycaster.camera = this.camera;
    this.raycaster.far = weapon?.range || 500; // Use weapon range

    // Base direction for network sync (without spread)
    const baseDirection = new THREE.Vector3(0, 0, -1);
    baseDirection.applyQuaternion(this.camera.quaternion);
    baseDirection.normalize();

    const remotePlayers = this.network.game.getRemotePlayers();
    const playerMeshes = Array.from(remotePlayers.values());

    // Collect all player mesh targets with their IDs
    const hitTargets = [];
    playerMeshes.forEach(mesh => {
      if (!mesh || !mesh.visible) return;
      hitTargets.push(mesh);
      mesh.traverse(child => {
        if (child.isMesh) {
          child.userData.parentPlayerId = mesh.userData?.id;
          hitTargets.push(child);
        }
      });
    });

    // Collect all monster mesh targets
    const monsterMeshes = Array.from(this.network.game.monsters.values());
    const monsterTargets = [];
    monsterMeshes.forEach(mesh => {
      if (!mesh || !mesh.visible) return;
      monsterTargets.push(mesh);
      mesh.traverse(child => {
        if (child.isMesh) {
          child.userData.parentMonsterId = mesh.userData?.id;
          monsterTargets.push(child);
        }
      });
    });

    // Collect boss targets
    const bossTargets = [];
    if (this.network.game.bossMesh && this.network.game.bossMesh.visible) {
      bossTargets.push(this.network.game.bossMesh);
      this.network.game.bossMesh.traverse(child => {
        if (child.isMesh) bossTargets.push(child);
      });
    }

    // Use world colliders for wall detection
    const worldColliders = this.network.game.world?.colliders || [];
    const worldObjects = worldColliders.map(c => c.mesh).filter(m => m);

    let hitPlayerId = null;
    let hitMonsterId = null;
    let hitBoss = false;
    let hitBossWeakSpot = false;
    let isHeadshot = false;
    let pelletHits = 0;

    for (let i = 0; i < pellets; i++) {
      const direction = new THREE.Vector3(0, 0, -1);

      if (spread > 0) {
        direction.x += (Math.random() - 0.5) * spread;
        direction.y += (Math.random() - 0.5) * spread;
      }

      direction.applyQuaternion(this.camera.quaternion);
      direction.normalize();

      this.raycaster.set(origin, direction);

      // Check wall collision first
      const worldIntersects = this.raycaster.intersectObjects(worldObjects, false);
      const wallDist = worldIntersects.length > 0 ? worldIntersects[0].distance : Infinity;

      // Use recursive intersection for better hit detection
      const playerIntersects = this.raycaster.intersectObjects(hitTargets, true);
      const monsterIntersects = this.raycaster.intersectObjects(monsterTargets, true);
      const bossIntersects = this.raycaster.intersectObjects(bossTargets, true);

      const playerDist = playerIntersects.length > 0 ? playerIntersects[0].distance : Infinity;
      const monsterDist = monsterIntersects.length > 0 ? monsterIntersects[0].distance : Infinity;
      const bossDist = bossIntersects.length > 0 ? bossIntersects[0].distance : Infinity;

      const minDist = Math.min(playerDist, monsterDist, bossDist);

      // Only register hit if no wall is blocking
      if (minDist === playerDist && playerIntersects.length > 0 && playerDist < wallDist) {
        const hitObject = playerIntersects[0].object;

        if (hitObject.userData?.isHead) {
          isHeadshot = true;
        }

        // Try to find player ID from object or parent chain
        let foundId = hitObject.userData?.id || hitObject.userData?.parentPlayerId;
        if (!foundId) {
          let parent = hitObject.parent;
          while (parent && !foundId) {
            foundId = parent.userData?.id || parent.userData?.parentPlayerId;
            parent = parent.parent;
          }
        }
        if (foundId) {
          hitPlayerId = foundId;
          pelletHits++;
          this.createHitEffect(playerIntersects[0].point, isHeadshot ? 0xffcc00 : 0xff4444);
        }
      } else if (minDist === bossDist && bossIntersects.length > 0 && bossDist < wallDist) {
        hitBoss = true;
        pelletHits++;
        const hitObject = bossIntersects[0].object;
        if (hitObject.userData?.isBossWeakSpot) {
          hitBossWeakSpot = true;
        }
        this.createHitEffect(bossIntersects[0].point, hitBossWeakSpot ? 0xffff00 : 0xff4400);
      } else if (monsterIntersects.length > 0 && monsterDist < wallDist) {
        const hitObject = monsterIntersects[0].object;
        
        // Try to find monster ID from object or parent chain
        let foundId = hitObject.userData?.id || hitObject.userData?.parentMonsterId;
        if (!foundId) {
          let parent = hitObject.parent;
          while (parent && !foundId) {
            foundId = parent.userData?.id || parent.userData?.parentMonsterId;
            parent = parent.parent;
          }
        }
        if (foundId) {
          hitMonsterId = foundId;
          pelletHits++;
          this.createHitEffect(monsterIntersects[0].point, 0x442244);
        }
      }

      // Show wall impact if bullet hit a wall
      if (worldIntersects.length > 0 && (minDist === Infinity || wallDist <= minDist)) {
        const hit = worldIntersects[0];
        if (hit.face) {
          this.createImpact(hit.point, hit.face.normal);
        }
      }

      this.createTracer(origin, direction);
    }

    if (hitBoss) {
      this.network.sendShootBoss(hitBossWeakSpot);
    }

    if (hitMonsterId) {
      this.network.sendShootMonster(hitMonsterId, pelletHits);
      this.network.game.hud.showHitmarker(false);
    }

    this.network.sendShoot({
      origin: { x: origin.x, y: origin.y, z: origin.z },
      direction: { x: baseDirection.x, y: baseDirection.y, z: baseDirection.z },
      hitPlayerId,
      isHeadshot,
      pelletHits: pellets > 1 ? pelletHits : undefined
    });

    // Sniper miss voice (30% chance when missing with sniper)
    if (this.currentWeapon === 'sniper' && !hitPlayerId && !hitMonsterId && !hitBoss) {
      if (Math.random() < 0.3) {
        this.sounds.sniperMiss.currentTime = 0;
        this.sounds.sniperMiss.play().catch(() => { });
      }
    }

    this.createMuzzleFlash();
    this.applyRecoil();
  }

  fireRocket() {
    const origin = this.getMuzzlePosition();
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(this.camera.quaternion);
    direction.normalize();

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

    const light = new THREE.PointLight(0xff4400, 3, 8);
    light.position.z = 0.3;
    rocket.add(light);

    rocket.position.copy(origin);
    rocket.lookAt(origin.clone().add(direction));
    this.scene.add(rocket);

    const weapon = this.weapons.rocket;
    const speed = weapon?.projectileSpeed || 45;
    const explosionRadius = weapon?.explosionRadius || 7.5;

    const rocketSound = this.sounds.rocket.cloneNode();
    rocketSound.volume = 0.5;
    rocketSound.play().catch(() => { });

    rocket.userData = {
      direction: direction.clone(),
      speed: speed,
      explosionRadius: explosionRadius,
      startTime: performance.now(),
      maxLifetime: 5000,
      sound: rocketSound,
      basePosition: origin.clone(),
      wobbleOffset: Math.random() * Math.PI * 2,
      wobbleSpeed: 8 + Math.random() * 4,
      wobbleScale: 0.15 + Math.random() * 0.1
    };

    if (!this.rockets) this.rockets = [];
    this.rockets.push(rocket);

    this.network.sendShoot({
      origin: { x: origin.x, y: origin.y, z: origin.z },
      direction: { x: direction.x, y: direction.y, z: direction.z },
      isRocket: true
    });
  }

  updateRockets(delta) {
    if (!this.rockets) return;

    const now = performance.now();

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const rocket = this.rockets[i];
      const data = rocket.userData;

      if (now - data.startTime > data.maxLifetime) {
        if (data.sound) { data.sound.pause(); data.sound.currentTime = 0; }
        this.scene.remove(rocket);
        this.rockets.splice(i, 1);
        continue;
      }

      const moveAmount = data.speed * delta;
      const elapsedTime = (now - data.startTime) / 1000;

      // Update theoretical straight path
      data.basePosition.addScaledVector(data.direction, moveAmount);

      // Calculate ellipsoidal wobble (spiral)
      // Use basis vectors relative to the direction
      const angle = elapsedTime * data.wobbleSpeed + data.wobbleOffset;
      const up = new THREE.Vector3(0, 1, 0);
      if (Math.abs(data.direction.y) > 0.99) up.set(1, 0, 0);
      const right = new THREE.Vector3().crossVectors(data.direction, up).normalize();
      const relativeUp = new THREE.Vector3().crossVectors(right, data.direction).normalize();

      const offset = right.multiplyScalar(Math.cos(angle) * data.wobbleScale)
        .add(relativeUp.multiplyScalar(Math.sin(angle) * data.wobbleScale));

      // Set actual position = base + offset
      rocket.position.copy(data.basePosition).add(offset);
      rocket.lookAt(data.basePosition.clone().add(data.direction));

      // Spawn smoke trail - more density
      if (this.network.game) {
        for (let j = 0; j < 3; j++) {
          const p = this.network.game.getParticle();
          if (p) {
            p.position.copy(rocket.position).addScaledVector(data.direction, -0.4 - Math.random() * 0.2);
            p.material.color.setHex(0x999999);
            p.material.opacity = 0.4 + Math.random() * 0.3;
            p.scale.setScalar(0.12 + Math.random() * 0.15);
            p.userData.velocity.set(
              (Math.random() - 0.5) * 0.8,
              (Math.random() - 0.5) * 0.8,
              (Math.random() - 0.5) * 0.8
            );
            p.userData.life = 0;
            p.userData.maxLife = 0.8 + Math.random() * 0.5;
            p.visible = true;
            this.scene.add(p);
          }
        }
      }

      const flame = rocket.children.find(c => c.material?.blending === THREE.AdditiveBlending);
      if (flame) {
        flame.scale.setScalar(0.8 + Math.random() * 0.4);
      }

      const raycaster = new THREE.Raycaster(rocket.position, data.direction, 0, moveAmount + 0.5);
      const worldObjects = this.scene.children.filter(obj =>
        obj.isMesh && obj !== rocket && !rocket.children.includes(obj)
      );
      const intersects = raycaster.intersectObjects(worldObjects, true);

      if (intersects.length > 0) {
        if (data.sound) { data.sound.pause(); data.sound.currentTime = 0; }
        this.createRocketExplosion(rocket.position, data.explosionRadius);
        this.scene.remove(rocket);
        this.rockets.splice(i, 1);

        this.network.sendRocketExplosion({
          x: rocket.position.x,
          y: rocket.position.y,
          z: rocket.position.z,
          radius: data.explosionRadius
        });
        continue;
      }

      const remotePlayers = this.network.game.getRemotePlayers();
      const playerMeshes = [];
      remotePlayers.forEach(mesh => {
        mesh.traverse(child => {
          if (child.isMesh) playerMeshes.push(child);
        });
      });

      const monsterMeshes = [];
      this.network.game.monsters.forEach(mesh => {
        if (mesh.visible) {
          mesh.children.forEach(child => {
            if (child.isMesh) monsterMeshes.push(child);
          });
        }
      });

      const bossTargets = [];
      if (this.network.game.bossMesh?.visible) {
        this.network.game.bossMesh.children.forEach(child => {
          if (child.isMesh) bossTargets.push(child);
        });
      }

      const allTargets = [...playerMeshes, ...monsterMeshes, ...bossTargets];
      const targetIntersects = raycaster.intersectObjects(allTargets, false);

      if (targetIntersects.length > 0) {
        if (data.sound) { data.sound.pause(); data.sound.currentTime = 0; }
        this.createRocketExplosion(rocket.position, data.explosionRadius);
        this.scene.remove(rocket);
        this.rockets.splice(i, 1);

        this.network.sendRocketExplosion({
          x: rocket.position.x,
          y: rocket.position.y,
          z: rocket.position.z,
          radius: data.explosionRadius
        });
      }
    }
  }

  createRocketExplosion(position, radius) {
    this.playSpatialSound('explosion', position);

    const explosionGroup = new THREE.Group();
    explosionGroup.position.copy(position);
    this.scene.add(explosionGroup);

    // 1. High-intensity bloom flash (short lived)
    const flashGeom = new THREE.SphereGeometry(radius * 0.5, 16, 16);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xffaa44, transparent: true, opacity: 1 });
    const flash = new THREE.Mesh(flashGeom, flashMat);
    explosionGroup.add(flash);

    // 2. Volumetric shader fireball
    const fireballGeom = new THREE.SphereGeometry(radius, 32, 32);
    const fireballMat = this.explosionShaderMaterial.clone();
    const fireball = new THREE.Mesh(fireballGeom, fireballMat);
    explosionGroup.add(fireball);

    // 3. Shockwave ring
    const shockwaveGeom = new THREE.RingGeometry(0.1, radius * 1.5, 32);
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide
    });
    const shockwave = new THREE.Mesh(shockwaveGeom, shockwaveMat);
    shockwave.rotation.x = Math.PI / 2;
    explosionGroup.add(shockwave);

    const light = new THREE.PointLight(0xffaa00, 50, radius * 5);
    explosionGroup.add(light);

    // 4. Spark burst
    const sparks = [];
    if (this.network.game) {
      for (let i = 0; i < 15; i++) {
        const s = this.network.game.getParticle();
        if (s) {
          s.position.copy(position);
          s.material.color.setHex(0xffcc00);
          s.material.opacity = 1;
          s.scale.setScalar(0.2 + Math.random() * 0.2);
          s.userData.velocity.set(
            (Math.random() - 0.5) * 25,
            (Math.random() - 0.5) * 25,
            (Math.random() - 0.5) * 25
          );
          s.userData.life = 0;
          s.userData.maxLife = 0.4 + Math.random() * 0.4;
          s.visible = true;
          this.scene.add(s);
          sparks.push(s);
        }
      }
    }

    const startTime = performance.now();
    const duration = 1200; // Longer duration for cooling effect

    const animateExplosion = () => {
      const elapsed = performance.now() - startTime;
      const progress = elapsed / duration;

      if (progress >= 1) {
        explosionGroup.traverse(child => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) child.material.dispose();
        });
        this.scene.remove(explosionGroup);
        return;
      }

      // 1. Flash - disappears very quickly
      flash.scale.setScalar(1 + progress * 4);
      flash.material.opacity = Math.max(0, 1 - progress * 10);

      // 2. Fireball - expands more aggressively
      const fireballScale = 0.3 + Math.sin(progress * Math.PI * 0.4) * 1.8;
      fireball.scale.setScalar(fireballScale);
      fireballMat.uniforms.progress.value = progress;
      fireballMat.uniforms.time.value = performance.now() * 0.001;

      // 3. Shockwave - Much more subtle and slower
      shockwave.scale.setScalar(0.1 + progress * 2.5);
      shockwave.material.opacity = Math.max(0, 0.15 * (1 - progress * 1.8));

      // 4. Light - higher intensity initially
      light.intensity = 60 * Math.pow(1.0 - progress, 2.0); // Sharper decay

      requestAnimationFrame(animateExplosion);
    };

    animateExplosion();

    for (let i = 0; i < 20; i++) {
      const particleGeom = new THREE.SphereGeometry(0.1 + Math.random() * 0.15, 6, 6);
      const particleMat = new THREE.MeshBasicMaterial({
        color: Math.random() > 0.5 ? 0xff4400 : 0xffaa00,
        transparent: true,
        opacity: 1
      });
      const particle = new THREE.Mesh(particleGeom, particleMat);
      particle.position.copy(position);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 15,
        Math.random() * 10 + 5,
        (Math.random() - 0.5) * 15
      );

      this.scene.add(particle);

      const particleStart = performance.now();
      const particleDuration = 800 + Math.random() * 400;

      const animateParticle = () => {
        const t = (performance.now() - particleStart) / particleDuration;

        if (t >= 1) {
          this.scene.remove(particle);
          return;
        }

        velocity.y -= 20 * (1 / 60);
        particle.position.addScaledVector(velocity, 1 / 60);
        particle.material.opacity = 1 - t;
        particle.scale.setScalar(1 - t * 0.5);

        requestAnimationFrame(animateParticle);
      };

      animateParticle();
    }
  }

  createMuzzleFlash() {
    const muzzlePos = this.getMuzzlePosition();

    const flash = new THREE.PointLight(0xffaa00, 8, 5);
    flash.position.copy(muzzlePos);
    this.scene.add(flash);

    const flashMat = new THREE.SpriteMaterial({
      map: this.createFlashTexture(),
      color: 0xffaa44,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    const flashSprite = new THREE.Sprite(flashMat);
    flashSprite.position.copy(muzzlePos);
    const size = this.currentWeapon === 'sniper' ? 0.8 : 0.4;
    flashSprite.scale.set(size, size, 1);
    this.scene.add(flashSprite);

    const smokeMat = new THREE.SpriteMaterial({
      color: 0x666666,
      transparent: true,
      opacity: 0.4,
      blending: THREE.NormalBlending,
      depthWrite: false
    });

    const smoke = new THREE.Sprite(smokeMat);
    smoke.position.copy(muzzlePos);
    smoke.scale.set(0.2, 0.2, 1);
    this.scene.add(smoke);

    this.muzzleFlashes.push({
      light: flash,
      sprite: flashSprite,
      smoke: smoke,
      time: 0
    });
  }

  createFlashTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 200, 1)');
    gradient.addColorStop(0.3, 'rgba(255, 180, 50, 0.8)');
    gradient.addColorStop(0.6, 'rgba(255, 100, 0, 0.4)');
    gradient.addColorStop(1, 'rgba(255, 50, 0, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }

  getMuzzlePosition() {
    const muzzleLocal = new THREE.Vector3(0.25, -0.15, -1.2);

    if (this.currentWeapon === 'sniper') {
      muzzleLocal.z = -1.8;
    } else if (this.currentWeapon === 'smg') {
      muzzleLocal.z = -1.4;
    } else if (this.currentWeapon === 'shotgun') {
      muzzleLocal.z = -1.5;
    } else if (this.currentWeapon === 'rocket') {
      muzzleLocal.z = -1.6;
      muzzleLocal.y = 0;
    }

    const muzzleWorld = muzzleLocal.clone();
    muzzleWorld.applyQuaternion(this.camera.quaternion);
    muzzleWorld.add(this.camera.position);

    return muzzleWorld;
  }

  createTracer(origin, direction) {
    const muzzlePos = this.getMuzzlePosition();
    const tracerLength = this.currentWeapon === 'sniper' ? 8 : 4;
    const tracerWidth = this.currentWeapon === 'sniper' ? 0.03 : 0.02;

    const color = this.currentWeapon === 'sniper' ? 0x00ffcc : 0xffaa00;

    const tracerGeom = new THREE.CylinderGeometry(tracerWidth, tracerWidth, tracerLength, 6);
    tracerGeom.rotateX(Math.PI / 2);

    const tracerMat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 1
    });

    const tracer = new THREE.Mesh(tracerGeom, tracerMat);
    tracer.position.copy(muzzlePos);
    tracer.lookAt(muzzlePos.clone().add(direction));

    tracer.userData = {
      direction: direction.clone(),
      speed: 300,
      distance: 0,
      maxDistance: 150
    };

    this.scene.add(tracer);

    const glowMat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.4
    });
    const glowGeom = new THREE.CylinderGeometry(tracerWidth * 3, tracerWidth * 3, tracerLength, 6);
    glowGeom.rotateX(Math.PI / 2);
    const glow = new THREE.Mesh(glowGeom, glowMat);
    tracer.add(glow);

    this.tracers.push({
      line: tracer,
      time: 0,
      isProjectile: true
    });
  }

  applyRecoil() {
    const recoilConfig = {
      pistol: { weapon: 0.03, camera: 0.012, horizontal: 0.003 },
      smg: { weapon: 0.025, camera: 0.008, horizontal: 0.006 },
      sniper: { weapon: 0.12, camera: 0.035, horizontal: 0.002 },
      shotgun: { weapon: 0.15, camera: 0.025, horizontal: 0.008 },
      rocket: { weapon: 0.18, camera: 0.04, horizontal: 0.005 }
    };

    const config = recoilConfig[this.currentWeapon] || recoilConfig.pistol;
    const aimMultiplier = this.isAiming ? 0.4 : 1;

    this.weaponGroup.rotation.x -= config.weapon * aimMultiplier;
    this.weaponGroup.position.z += 0.04 * aimMultiplier;
    this.weaponGroup.rotation.z += (Math.random() - 0.5) * config.horizontal * 2 * aimMultiplier;

    if (this.network?.game?.player) {
      const player = this.network.game.player;
      player.pitch += config.camera * aimMultiplier;
      player.yaw += (Math.random() - 0.5) * config.horizontal * aimMultiplier;
      player.pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, player.pitch));
    }
  }

  updateWeaponSway(delta) {
    if (isNaN(this.weaponGroup.rotation.x)) this.weaponGroup.rotation.x = 0;
    if (isNaN(this.weaponGroup.rotation.z)) this.weaponGroup.rotation.z = 0;
    if (isNaN(this.weaponGroup.position.x)) this.weaponGroup.position.x = this.weaponBasePos.x;
    if (isNaN(this.weaponGroup.position.y)) this.weaponGroup.position.y = this.weaponBasePos.y;
    if (isNaN(this.weaponGroup.position.z)) this.weaponGroup.position.z = this.weaponBasePos.z;

    if (this.isSwitching) {
      this.switchProgress += delta;
      const t = Math.min(this.switchProgress / this.switchDuration, 1);
      const ease = this.easeOutBack(t);

      this.weaponGroup.position.y = this.weaponBasePos.y - 0.6 * (1 - ease);
      this.weaponGroup.rotation.x = 0.4 * (1 - ease);
      this.weaponGroup.rotation.z = -0.2 * (1 - ease);

      if (t >= 1) {
        this.isSwitching = false;
        this.weaponGroup.position.y = this.weaponBasePos.y;
        this.weaponGroup.rotation.x = 0;
        this.weaponGroup.rotation.z = 0;
      }
    } else if (this.isReloading) {
      this.reloadAnimProgress += delta;
      const t = this.reloadAnimProgress / this.reloadAnimDuration;

      if (t <= 0.3) {
        const phase = t / 0.3;
        this.weaponGroup.position.y = this.weaponBasePos.y - 0.3 * this.easeOutQuad(phase);
        this.weaponGroup.rotation.x = -0.5 * this.easeOutQuad(phase);
        this.weaponGroup.position.x = this.weaponBasePos.x + 0.1 * this.easeOutQuad(phase);
      } else if (t <= 0.7) {
        const phase = (t - 0.3) / 0.4;
        this.weaponGroup.position.y = this.weaponBasePos.y - 0.3;
        this.weaponGroup.rotation.x = -0.5;
        this.weaponGroup.rotation.z = Math.sin(phase * Math.PI * 2) * 0.1;
      } else if (t <= 1.0) {
        const phase = (t - 0.7) / 0.3;
        this.weaponGroup.position.y = this.weaponBasePos.y - 0.3 * (1 - this.easeInQuad(phase));
        this.weaponGroup.rotation.x = -0.5 * (1 - this.easeInQuad(phase));
        this.weaponGroup.position.x = this.weaponBasePos.x + 0.1 * (1 - this.easeInQuad(phase));
        this.weaponGroup.rotation.z = 0;
      }
    } else {
      this.weaponGroup.rotation.x *= 0.9;
      this.weaponGroup.rotation.z *= 0.9;
      this.weaponGroup.position.x += (this.weaponBasePos.x - this.weaponGroup.position.x) * 0.1;
      this.weaponGroup.position.y += (this.weaponBasePos.y - this.weaponGroup.position.y) * 0.1;
      this.weaponGroup.position.z += (this.weaponBasePos.z - this.weaponGroup.position.z) * 0.1;
    }
  }

  easeOutQuad(t) {
    return t * (2 - t);
  }

  easeInQuad(t) {
    return t * t;
  }

  easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  updateTracers(delta) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.time += delta;

      if (t.isProjectile && t.line.userData) {
        const moveAmount = t.line.userData.speed * delta;
        t.line.position.addScaledVector(t.line.userData.direction, moveAmount);
        t.line.userData.distance += moveAmount;

        t.line.material.opacity = 1 - (t.line.userData.distance / t.line.userData.maxDistance) * 0.5;

        if (t.line.userData.distance > t.line.userData.maxDistance) {
          this.scene.remove(t.line);
          t.line.geometry.dispose();
          t.line.material.dispose();
          this.tracers.splice(i, 1);
        }
      } else {
        t.line.material.opacity = 1 - t.time * 10;

        if (t.time > 0.1) {
          this.scene.remove(t.line);
          this.tracers.splice(i, 1);
        }
      }
    }
  }

  updateMuzzleFlashes(delta) {
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      const flash = this.muzzleFlashes[i];
      flash.time += delta;

      if (flash.sprite) {
        flash.sprite.material.opacity = 1 - flash.time * 20;
        flash.sprite.scale.multiplyScalar(1.1);
      }

      if (flash.smoke) {
        flash.smoke.scale.multiplyScalar(1.05);
        flash.smoke.material.opacity -= delta * 3;
        flash.smoke.position.y += delta * 0.5;
      }

      if (flash.time > 0.08) {
        this.scene.remove(flash.light);
        if (flash.sprite) this.scene.remove(flash.sprite);
        if (flash.smoke) this.scene.remove(flash.smoke);
        this.muzzleFlashes.splice(i, 1);
      }
    }
  }

  createImpact(position, normal) {
    const impact = new THREE.Mesh(this.impactGeometry, this.impactMaterial.clone());
    impact.position.copy(position);
    impact.position.addScaledVector(normal, 0.01);

    impact.lookAt(position.clone().add(normal));

    const scale = 0.5 + Math.random() * 0.5;
    impact.scale.set(scale, scale, scale);
    impact.rotation.z = Math.random() * Math.PI * 2;

    this.scene.add(impact);
    this.impacts.push({ mesh: impact, time: 0 });

    this.createImpactParticles(position, normal);

    if (this.impacts.length > 50) {
      const old = this.impacts.shift();
      this.scene.remove(old.mesh);
    }
  }

  createImpactParticles(position, normal) {
    const particleCount = 5 + Math.floor(Math.random() * 5);

    for (let i = 0; i < particleCount; i++) {
      const particle = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.02, 0.02),
        new THREE.MeshBasicMaterial({ color: 0x888888 })
      );

      particle.position.copy(position);

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        Math.random() * 2,
        (Math.random() - 0.5) * 2
      );
      velocity.addScaledVector(normal, Math.random() * 2);

      this.scene.add(particle);

      const startTime = performance.now();
      const animate = () => {
        const elapsed = (performance.now() - startTime) / 1000;
        if (elapsed > 0.5) {
          this.scene.remove(particle);
          return;
        }

        velocity.y -= 15 * 0.016;
        particle.position.addScaledVector(velocity, 0.016);
        particle.material.opacity = 1 - elapsed * 2;

        requestAnimationFrame(animate);
      };
      animate();
    }
  }

  updateImpacts(delta) {
    for (let i = this.impacts.length - 1; i >= 0; i--) {
      this.impacts[i].time += delta;

      if (this.impacts[i].time > 10) {
        this.impacts[i].mesh.material.opacity -= delta;
        if (this.impacts[i].mesh.material.opacity <= 0) {
          this.scene.remove(this.impacts[i].mesh);
          this.impacts.splice(i, 1);
        }
      }
    }
  }

  showRemoteShot(data) {
    const origin = new THREE.Vector3(data.origin.x, data.origin.y, data.origin.z);
    const direction = new THREE.Vector3(data.direction.x, data.direction.y, data.direction.z);

    const tracerLength = data.weapon === 'sniper' ? 6 : 3;
    const tracerWidth = data.weapon === 'sniper' ? 0.025 : 0.015;
    const color = 0xff4444;

    const tracerGeom = new THREE.CylinderGeometry(tracerWidth, tracerWidth, tracerLength, 6);
    tracerGeom.rotateX(Math.PI / 2);

    const tracerMat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.9
    });

    const tracer = new THREE.Mesh(tracerGeom, tracerMat);
    tracer.position.copy(origin);
    tracer.lookAt(origin.clone().add(direction));

    tracer.userData = {
      direction: direction.clone(),
      speed: 250,
      distance: 0,
      maxDistance: 100
    };

    this.scene.add(tracer);

    const glowMat = new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: 0.3
    });
    const glowGeom = new THREE.CylinderGeometry(tracerWidth * 3, tracerWidth * 3, tracerLength, 6);
    glowGeom.rotateX(Math.PI / 2);
    const glow = new THREE.Mesh(glowGeom, glowMat);
    tracer.add(glow);

    this.tracers.push({ line: tracer, time: 0, isProjectile: true });

    this.playSpatialSound(data.weapon, origin);

    this.createRemoteMuzzleFlash(origin);
  }

  createRemoteMuzzleFlash(position) {
    const flash = new THREE.PointLight(0xffaa00, 5, 8);
    flash.position.copy(position);
    this.scene.add(flash);

    setTimeout(() => {
      this.scene.remove(flash);
    }, 50);
  }

  createHitEffect(position, color) {
    const particleCount = 5;

    for (let i = 0; i < particleCount; i++) {
      const particle = this.getHitParticle();
      if (!particle) continue;

      particle.material.color.setHex(color);
      particle.material.opacity = 1;
      particle.position.copy(position);
      particle.scale.set(1, 1, 1);

      particle.userData.velocity.set(
        (Math.random() - 0.5) * 4,
        Math.random() * 3,
        (Math.random() - 0.5) * 4
      );
      particle.userData.life = 0;
      particle.userData.maxLife = 0.4 + Math.random() * 0.2;
      particle.visible = true;

      this.scene.add(particle);
    }
  }

  initWeaponShaders() {
    this.initRaygunShaders();
    this.initExplosionShader();
  }

  initRaygunShaders() {
    // Generate procedural noise texture for electric effect
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size * 4; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    const noiseTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    noiseTexture.wrapS = THREE.RepeatWrapping;
    noiseTexture.wrapT = THREE.RepeatWrapping;
    noiseTexture.minFilter = THREE.LinearFilter;
    noiseTexture.magFilter = THREE.LinearFilter;
    noiseTexture.needsUpdate = true;
    this.raygunNoiseTexture = noiseTexture;

    // Electric beam shader
    this.raygunShaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        noiseTexture: { value: noiseTexture },
        color: { value: new THREE.Color(0x00ffff) },
        opacity: { value: 1.0 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vPosition;
        void main() {
          vUv = uv;
          vPosition = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vPosition;
        uniform float time;
        uniform vec3 color;
        uniform float opacity;
        uniform sampler2D noiseTexture;

        void main() {
          vec2 uv = vUv;
          // Scrolling noise for chaotic energy movement
          float n1 = texture2D(noiseTexture, uv * vec2(1.0, 0.5) + vec2(0.0, -time * 3.0)).r;
          float n2 = texture2D(noiseTexture, uv * vec2(2.0, 1.0) + vec2(0.0, -time * 5.0)).r;
          float n3 = texture2D(noiseTexture, uv * vec2(0.5, 2.0) + vec2(0.0, -time * 2.0)).r;
          
          float combinedNoise = (n1 + n2 + n3) / 3.0;
          
          // Core energy - higher noise values are brighter
          float alpha = smoothstep(0.15, 0.5, combinedNoise) * opacity;
          
          // Fade edges for volumetric feel
          float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
          alpha *= pow(edge, 1.5);
          
          // Energy pulsing/flicker
          alpha *= 0.7 + 0.3 * sin(time * 60.0);
          
          vec3 finalColor = color;
          // White-hot core
          if (combinedNoise > 0.7) {
            finalColor = mix(color, vec3(1.0, 1.0, 1.0), (combinedNoise - 0.7) * 3.3);
          }
          
          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
  }

  initExplosionShader() {
    // Shared noise texture for explosion (can reuse raygun's if compatible, but let's make a dedicated high-freq one)
    const size = 128;
    const data = new Uint8Array(size * size * 4);
    for (let i = 0; i < size * size * 4; i += 4) {
      const v = Math.floor(Math.random() * 255);
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
    const noiseTex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
    noiseTex.needsUpdate = true;

    this.explosionShaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        noiseTex: { value: noiseTex },
        progress: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        uniform float time;
        uniform float progress;
        uniform sampler2D noiseTex;

        void main() {
          vUv = uv;
          vNormal = normalize(normalMatrix * normal);
          
          // Noise displacement
          float n = texture2D(noiseTex, uv * 2.0 + time * 0.1).r;
          float displacement = n * 0.5 * (1.0 - progress);
          
          vec3 pos = position + normal * displacement;
          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          vViewPosition = -mvPosition.xyz;
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewPosition;
        uniform float time;
        uniform float progress;
        uniform sampler2D noiseTex;

        void main() {
          float n = texture2D(noiseTex, vUv * 3.0 - time * 0.2).r;
          
          // Heat gradient based on progress and noise
          float heat = max(0.0, (1.0 - progress) * 1.8 - n * 0.7);
          
          vec3 color;
          float alpha = 1.0;
          
          if (heat > 0.75) {
            color = mix(vec3(1.0, 0.2, 0.0), vec3(1.0, 0.6, 0.1), (heat - 0.75) * 4.0); // Brightest point is now saturated orange
          } else if (heat > 0.35) {
            color = mix(vec3(0.6, 0.0, 0.0), vec3(1.0, 0.2, 0.0), (heat - 0.35) * 2.5); // Rich blood red to orange
          } else if (heat > 0.05) {
            color = mix(vec3(0.01, 0.01, 0.01), vec3(0.6, 0.0, 0.0), (heat - 0.05) * 3.3); // Deepest red cooling to smoke
          } else {
            color = vec3(0.01, 0.01, 0.01); // Almost black smoke
            alpha = heat * 20.0;
          }
          
          // Dissipation
          alpha *= (1.0 - progress);
          
          // Rim lighting
          float rim = 1.0 - max(0.0, dot(normalize(vNormal), normalize(vViewPosition)));
          color += rim * 0.2 * (1.0 - progress);
          
          gl_FragColor = vec4(color, alpha);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false
    });
  }
}

