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
      shotgun: { current: 6, reserve: 24 }
    };
    
    this.defaultFOV = 75;
    this.aimFOV = { pistol: 65, smg: 60, sniper: 25, shotgun: 55 };
    this.currentFOV = this.defaultFOV;
    this.targetFOV = this.defaultFOV;
    
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 500;
    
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
      headshot: new Audio('/src/Sound/headshot.wav'),
      monsterkill: new Audio('/src/Sound/monsterkill.wav'),
      reload: new Audio('/src/Sound/reload.wav')
    };
    
    Object.values(this.sounds).forEach(sound => {
      sound.volume = 0.4;
    });
    this.sounds.headshot.volume = 0.6;
    this.sounds.monsterkill.volume = 0.7;
    this.sounds.reload.volume = 0.5;
    
    this.audioContext = null;
    this.initAudioContext();
    
    this.reloadAnimProgress = 0;
    this.reloadAnimDuration = 1.5;
    this.weaponBasePos = { x: 0.25, y: -0.2, z: -0.5 };
    this.weaponBaseRot = { x: 0, y: 0, z: 0 };
    
    this.currentRarity = 'common';
    this.inventory = [
      { type: 'pistol', rarity: 'common' },
      { type: 'smg', rarity: 'common' },
      { type: 'sniper', rarity: 'common' },
      { type: 'shotgun', rarity: 'common' }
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
      shotgun: 0
    };
    
    this.isCastingSpell = false;
    this.spellCastProgress = 0;
    this.spellCastDuration = 0.6;
    this.spellCastCallback = null;
    
    this.createWeaponModel();
    this.createSpellHand();
    this.createKillCounter();
    this.updateAmmoHUD();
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
      shotgun: '/src/Sound/shotgun.mp3'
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
    
    const bodyGeom = new THREE.BoxGeometry(0.08, 0.12, 0.4);
    this.weaponMat = new THREE.MeshStandardMaterial({
      color: 0x333344,
      metalness: 0.8,
      roughness: 0.3
    });
    this.weaponBody = new THREE.Mesh(bodyGeom, this.weaponMat);
    this.weaponGroup.add(this.weaponBody);
    
    const barrelGeom = new THREE.BoxGeometry(0.04, 0.04, 0.3);
    this.barrel = new THREE.Mesh(barrelGeom, this.weaponMat);
    this.barrel.position.z = -0.35;
    this.weaponGroup.add(this.barrel);
    
    this.rarityGlow = new THREE.PointLight(0x888888, 0, 2);
    this.rarityGlow.position.set(0, 0, -0.2);
    this.weaponGroup.add(this.rarityGlow);
    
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
    if (this.isCastingSpell || this.isReloading) return false;
    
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
    this.killScreen.position.set(0, 0.075, -0.1);
    this.killScreen.rotation.x = -Math.PI / 2 + 0.7;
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
    if (!this.weapons[type] || this.isReloading) return;
    
    const hasWeapon = this.inventory.some(w => w.type === type);
    if (!hasWeapon && type !== 'pistol') return;
    
    this.stopAiming();
    this.currentWeapon = type;
    this.currentRarity = this.getBestRarity(type);
    this.network.sendWeaponSwitch({ type: type, rarity: this.currentRarity });
    this.updateHUD();
    this.updateWeaponModel();
    this.updateAmmoHUD();
    this.updateRarityVisuals();
    this.updateKillCounter();
  }

  updateRarityVisuals() {
    const color = this.rarityColors[this.currentRarity];
    
    if (this.currentRarity === 'common') {
      this.weaponMat.color.setHex(0x333344);
      this.weaponMat.emissive.setHex(0x000000);
      this.weaponMat.emissiveIntensity = 0;
      this.rarityGlow.intensity = 0;
    } else if (this.currentRarity === 'rare') {
      this.weaponMat.color.setHex(0x334466);
      this.weaponMat.emissive.setHex(color);
      this.weaponMat.emissiveIntensity = 0.2;
      this.rarityGlow.color.setHex(color);
      this.rarityGlow.intensity = 1;
    } else if (this.currentRarity === 'legendary') {
      this.weaponMat.color.setHex(0x443322);
      this.weaponMat.emissive.setHex(color);
      this.weaponMat.emissiveIntensity = 0.4;
      this.rarityGlow.color.setHex(color);
      this.rarityGlow.intensity = 2;
    }
  }

  reload() {
    if (this.isReloading) return;
    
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
      shotgun: { current: 6, reserve: 24 }
    };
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
    const scales = {
      pistol: { x: 1, y: 1, z: 1 },
      smg: { x: 1.2, y: 0.9, z: 1.5 },
      sniper: { x: 0.8, y: 0.8, z: 2.5 },
      shotgun: { x: 1.4, y: 1.2, z: 1.8 }
    };
    
    const scale = scales[this.currentWeapon] || { x: 1, y: 1, z: 1 };
    this.weaponGroup.scale.set(scale.x, scale.y, scale.z);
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
        (i === 3 && this.currentWeapon === 'shotgun')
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
    if (this.isShooting && !this.isCastingSpell) {
      this.tryShoot();
    }
    
    this.updateAiming(delta);
    this.updateTracers(delta);
    this.updateMuzzleFlashes(delta);
    this.updateWeaponSway(delta);
    this.updateImpacts(delta);
    this.updateLegendaryEffect(delta);
    this.updateHitParticles(delta);
    this.updateSpellCast(delta);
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
  }

  tryShoot() {
    if (this.isReloading) return;
    
    const weapon = this.weapons[this.currentWeapon];
    if (!weapon) return;
    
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
    this.playSound();
    this.shoot();
  }

  playSound(name) {
    const soundName = name || this.currentWeapon;
    const sound = this.sounds[soundName];
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  }

  playHeadshotSound() {
    this.playSound('headshot');
  }

  playMonsterkillSound() {
    this.playSound('monsterkill');
  }

  shoot() {
    const weapon = this.weapons[this.currentWeapon];
    const pellets = weapon?.pellets || 1;
    const spread = weapon?.spread || 0;
    
    const origin = this.camera.position.clone();
    
    const remotePlayers = this.network.game.getRemotePlayers();
    const playerMeshes = Array.from(remotePlayers.values());
    
    const hitTargets = [];
    playerMeshes.forEach(mesh => {
      mesh.traverse(child => {
        if (child.isMesh) {
          hitTargets.push(child);
        }
      });
    });
    
    const monsterMeshes = Array.from(this.network.game.monsters.values());
    const monsterTargets = [];
    monsterMeshes.forEach(mesh => {
      if (mesh.visible) {
        mesh.children.forEach(child => {
          if (child.isMesh) monsterTargets.push(child);
        });
      }
    });
    
    const bossTargets = [];
    if (this.network.game.bossMesh && this.network.game.bossMesh.visible) {
      this.network.game.bossMesh.children.forEach(child => {
        if (child.isMesh) bossTargets.push(child);
      });
    }

    const worldObjects = this.scene.children.filter(obj => 
      obj.isMesh && !playerMeshes.includes(obj) && obj !== this.camera
    );
    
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
      
      const playerIntersects = this.raycaster.intersectObjects(hitTargets, false);
      const monsterIntersects = this.raycaster.intersectObjects(monsterTargets, false);
      const bossIntersects = this.raycaster.intersectObjects(bossTargets, false);
      
      const playerDist = playerIntersects.length > 0 ? playerIntersects[0].distance : Infinity;
      const monsterDist = monsterIntersects.length > 0 ? monsterIntersects[0].distance : Infinity;
      const bossDist = bossIntersects.length > 0 ? bossIntersects[0].distance : Infinity;
      
      const minDist = Math.min(playerDist, monsterDist, bossDist);
      
      if (minDist === playerDist && playerIntersects.length > 0) {
        const hitObject = playerIntersects[0].object;
        
        if (hitObject.userData?.isHead) {
          isHeadshot = true;
        }
        
        let parent = hitObject;
        while (parent && !parent.userData?.id) {
          parent = parent.parent;
        }
        if (parent?.userData?.id) {
          hitPlayerId = parent.userData.id;
          pelletHits++;
          this.createHitEffect(playerIntersects[0].point, isHeadshot ? 0xffcc00 : 0xff4444);
        }
      } else if (minDist === bossDist && bossIntersects.length > 0) {
        hitBoss = true;
        pelletHits++;
        const hitObject = bossIntersects[0].object;
        if (hitObject.userData?.isBossWeakSpot) {
          hitBossWeakSpot = true;
        }
        this.createHitEffect(bossIntersects[0].point, hitBossWeakSpot ? 0xffff00 : 0xff4400);
      } else if (monsterIntersects.length > 0) {
        let hitObj = monsterIntersects[0].object;
        while (hitObj.parent && !hitObj.userData?.id) {
          hitObj = hitObj.parent;
        }
        if (hitObj.userData?.id) {
          hitMonsterId = hitObj.userData.id;
          pelletHits++;
          this.createHitEffect(monsterIntersects[0].point, 0x442244);
        }
      }
      
      const worldIntersects = this.raycaster.intersectObjects(worldObjects, false);
      if (worldIntersects.length > 0 && minDist === Infinity) {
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
      direction: { x: 0, y: 0, z: -1 },
      hitPlayerId,
      isHeadshot,
      pelletHits: pellets > 1 ? pelletHits : undefined
    });
    
    this.createMuzzleFlash();
    this.applyRecoil();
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
      shotgun: { weapon: 0.15, camera: 0.025, horizontal: 0.008 }
    };
    
    const config = recoilConfig[this.currentWeapon] || recoilConfig.pistol;
    
    this.weaponGroup.rotation.x -= config.weapon;
    this.weaponGroup.position.z += 0.04;
    this.weaponGroup.rotation.z += (Math.random() - 0.5) * config.horizontal * 2;
    
    if (this.network?.game?.player) {
      const player = this.network.game.player;
      player.pitch += config.camera;
      player.yaw += (Math.random() - 0.5) * config.horizontal;
      player.pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, player.pitch));
    }
  }

  updateWeaponSway(delta) {
    if (isNaN(this.weaponGroup.rotation.x)) this.weaponGroup.rotation.x = 0;
    if (isNaN(this.weaponGroup.rotation.z)) this.weaponGroup.rotation.z = 0;
    if (isNaN(this.weaponGroup.position.x)) this.weaponGroup.position.x = this.weaponBasePos.x;
    if (isNaN(this.weaponGroup.position.y)) this.weaponGroup.position.y = this.weaponBasePos.y;
    if (isNaN(this.weaponGroup.position.z)) this.weaponGroup.position.z = this.weaponBasePos.z;
    
    if (this.isReloading) {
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
}

