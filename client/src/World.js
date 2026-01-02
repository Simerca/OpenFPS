import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.jumpZones = [];
    this.jumpPadMeshes = [];
    this.shopZone = null;
    this.shopMeshes = [];
    this.teleporters = [];
    this.teleporterMeshes = [];
    this.teleportCooldown = 0;

    this.buildWorld();
  }

  buildWorld() {
    this.createGround();
    this.createPlatforms();
    this.createWalls();
    this.createTowers();
    this.createRamps();
    this.createWallrideStructures();
    this.createDecorations();
  }

  createGround() {
    const groundGeom = new THREE.BoxGeometry(160, 1, 160);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x3a3a4a,
      metalness: 0.3,
      roughness: 0.7
    });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const gridHelper = new THREE.GridHelper(160, 80, 0x00ffcc, 0x334455);
    gridHelper.position.y = 0.01;
    this.scene.add(gridHelper);
  }

  createPlatforms() {
    const platformMat = new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      metalness: 0.4,
      roughness: 0.6
    });

    const platforms = [
      { pos: [0, 5, 0], size: [12, 1, 12] },
      { pos: [0, 10, 0], size: [6, 1, 6] },
      { pos: [25, 3, 25], size: [10, 1, 10] },
      { pos: [-25, 3, 25], size: [10, 1, 10] },
      { pos: [25, 3, -25], size: [10, 1, 10] },
      { pos: [-25, 3, -25], size: [10, 1, 10] },
      { pos: [25, 6, 25], size: [5, 1, 5] },
      { pos: [-25, 6, -25], size: [5, 1, 5] },
      { pos: [0, 3, 30], size: [8, 1, 8] },
      { pos: [0, 3, -30], size: [8, 1, 8] },
      { pos: [30, 3, 0], size: [8, 1, 8] },
      { pos: [-30, 3, 0], size: [8, 1, 8] },
      { pos: [50, 3, 50], size: [12, 1, 12] },
      { pos: [-50, 3, 50], size: [12, 1, 12] },
      { pos: [50, 3, -50], size: [12, 1, 12] },
      { pos: [-50, 3, -50], size: [12, 1, 12] },
      { pos: [60, 5, 0], size: [10, 1, 10] },
      { pos: [-60, 5, 0], size: [10, 1, 10] },
      { pos: [0, 5, 60], size: [10, 1, 10] },
      { pos: [0, 5, -55], size: [10, 1, 10] },
      { pos: [50, 7, 50], size: [6, 1, 6] },
      { pos: [-50, 7, -50], size: [6, 1, 6] },
    ];

    platforms.forEach(p => {
      const geom = new THREE.BoxGeometry(...p.size);
      const mesh = new THREE.Mesh(geom, platformMat);
      mesh.position.set(...p.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
    });
  }

  createWalls() {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x5a6a7a,
      metalness: 0.3,
      roughness: 0.6
    });

    const walls = [
      { pos: [10, 2, 10], size: [1, 4, 6] },
      { pos: [-10, 2, 10], size: [1, 4, 6] },
      { pos: [10, 2, -10], size: [1, 4, 6] },
      { pos: [-10, 2, -10], size: [1, 4, 6] },
      { pos: [20, 1.5, 0], size: [1, 3, 10] },
      { pos: [-20, 1.5, 0], size: [1, 3, 10] },
      { pos: [0, 1.5, 20], size: [10, 3, 1] },
      { pos: [0, 1.5, -20], size: [10, 3, 1] },
      { pos: [45, 2.5, 45], size: [1, 5, 8] },
      { pos: [-45, 2.5, 45], size: [1, 5, 8] },
      { pos: [45, 2.5, -45], size: [1, 5, 8] },
      { pos: [-45, 2.5, -45], size: [1, 5, 8] },
      { pos: [55, 1.5, 0], size: [1, 3, 12] },
      { pos: [-55, 1.5, 0], size: [1, 3, 12] },
      { pos: [0, 1.5, 55], size: [12, 3, 1] },
    ];

    walls.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
    });
  }

  createTowers() {
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x6a7a8a,
      metalness: 0.4,
      roughness: 0.5
    });

    const towers = [
      { pos: [40, 4, 40], size: [4, 8, 4] },
      { pos: [-40, 4, 40], size: [4, 8, 4] },
      { pos: [40, 4, -40], size: [4, 8, 4] },
      { pos: [-40, 4, -40], size: [4, 8, 4] },
      { pos: [70, 5, 70], size: [5, 10, 5] },
      { pos: [-70, 5, 70], size: [5, 10, 5] },
      { pos: [70, 5, -70], size: [5, 10, 5] },
      { pos: [-70, 5, -70], size: [5, 10, 5] },
    ];

    towers.forEach(t => {
      const geom = new THREE.BoxGeometry(...t.size);
      const mesh = new THREE.Mesh(geom, towerMat);
      mesh.position.set(...t.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      const topGeom = new THREE.BoxGeometry(6, 1, 6);
      const top = new THREE.Mesh(topGeom, towerMat);
      top.position.set(t.pos[0], 8.5, t.pos[2]);
      top.castShadow = true;
      top.receiveShadow = true;
      this.scene.add(top);
      this.colliders.push({ mesh: top, box: new THREE.Box3().setFromObject(top) });
    });
  }

  createRamps() {
    const rampMat = new THREE.MeshStandardMaterial({
      color: 0x2a3a4a,
      metalness: 0.4,
      roughness: 0.7
    });

    const ramps = [
      { pos: [6, 2.5, 0], rot: [0, 0, -0.4], size: [8, 0.5, 4] },
      { pos: [-6, 2.5, 0], rot: [0, 0, 0.4], size: [8, 0.5, 4] },
      { pos: [0, 2.5, 6], rot: [0.4, 0, 0], size: [4, 0.5, 8] },
      { pos: [0, 2.5, -6], rot: [-0.4, 0, 0], size: [4, 0.5, 8] },
      { pos: [50, 1.5, 44], rot: [0.3, 0, 0], size: [6, 0.5, 6] },
      { pos: [-50, 1.5, 44], rot: [0.3, 0, 0], size: [6, 0.5, 6] },
      { pos: [50, 1.5, -44], rot: [-0.3, 0, 0], size: [6, 0.5, 6] },
      { pos: [-50, 1.5, -44], rot: [-0.3, 0, 0], size: [6, 0.5, 6] },
      { pos: [66, 2.5, 0], rot: [0, 0, -0.35], size: [6, 0.5, 4] },
      { pos: [-66, 2.5, 0], rot: [0, 0, 0.35], size: [6, 0.5, 4] },
    ];

    ramps.forEach(r => {
      const geom = new THREE.BoxGeometry(...r.size);
      const mesh = new THREE.Mesh(geom, rampMat);
      mesh.position.set(...r.pos);
      mesh.rotation.set(...r.rot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    });
  }

  createWallrideStructures() {
    // Material for wallride-friendly surfaces (cyan accent)
    const wallrideMat = new THREE.MeshStandardMaterial({
      color: 0x3a4a5a,
      emissive: 0x00ffcc,
      emissiveIntensity: 0.1,
      metalness: 0.5,
      roughness: 0.4
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0x00ffcc,
      emissive: 0x00ffcc,
      emissiveIntensity: 0.8,
      metalness: 0.7,
      roughness: 0.3
    });

    // === WALLRIDE CORRIDOR 1 (East side) ===
    // Two parallel tall walls for chaining wallrides
    const corridor1Walls = [
      { pos: [35, 5, 15], size: [1, 10, 20] },
      { pos: [42, 5, 15], size: [1, 10, 20] }
    ];
    corridor1Walls.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      // Accent stripe
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.3, w.size[2]),
        accentMat
      );
      stripe.position.set(w.pos[0] + (w.size[0] > 1 ? 0 : 0.5), 3, w.pos[2]);
      this.scene.add(stripe);
    });

    // Reward platform at the end (high, only reachable by wallride)
    const corridor1Platform = new THREE.Mesh(
      new THREE.BoxGeometry(8, 1, 6),
      wallrideMat
    );
    corridor1Platform.position.set(38.5, 9, 28);
    corridor1Platform.castShadow = true;
    this.scene.add(corridor1Platform);
    this.colliders.push({ mesh: corridor1Platform, box: new THREE.Box3().setFromObject(corridor1Platform) });

    // === WALLRIDE CORRIDOR 2 (West side, mirrored) ===
    const corridor2Walls = [
      { pos: [-35, 5, -15], size: [1, 10, 20] },
      { pos: [-42, 5, -15], size: [1, 10, 20] }
    ];
    corridor2Walls.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.3, w.size[2]),
        accentMat
      );
      stripe.position.set(w.pos[0] - 0.5, 3, w.pos[2]);
      this.scene.add(stripe);
    });

    const corridor2Platform = new THREE.Mesh(
      new THREE.BoxGeometry(8, 1, 6),
      wallrideMat
    );
    corridor2Platform.position.set(-38.5, 9, -28);
    corridor2Platform.castShadow = true;
    this.scene.add(corridor2Platform);
    this.colliders.push({ mesh: corridor2Platform, box: new THREE.Box3().setFromObject(corridor2Platform) });

    // === VERTICAL PILLARS (for spiral wallrides) ===
    const pillars = [
      { pos: [15, 7, 40], size: [3, 14, 3] },
      { pos: [-15, 7, -40], size: [3, 14, 3] },
      { pos: [60, 6, 30], size: [2.5, 12, 2.5] },
      { pos: [-60, 6, -30], size: [2.5, 12, 2.5] }
    ];

    pillars.forEach(p => {
      const geom = new THREE.BoxGeometry(...p.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...p.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      // Top platform
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(p.size[0] + 2, 0.5, p.size[2] + 2),
        wallrideMat
      );
      top.position.set(p.pos[0], p.pos[1] + p.size[1] / 2 + 0.25, p.pos[2]);
      this.scene.add(top);
      this.colliders.push({ mesh: top, box: new THREE.Box3().setFromObject(top) });

      // Accent rings
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(
          new THREE.BoxGeometry(p.size[0] + 0.2, 0.2, p.size[2] + 0.2),
          accentMat
        );
        ring.position.set(p.pos[0], p.pos[1] - p.size[1] / 2 + 3 + i * 4, p.pos[2]);
        this.scene.add(ring);
      }
    });

    // === WALL GAP CHALLENGE (jump between walls) ===
    const gapChallenge = [
      { pos: [0, 6, 45], size: [1, 12, 8] },
      { pos: [6, 6, 45], size: [1, 12, 8] },
      { pos: [12, 6, 45], size: [1, 12, 8] }
    ];

    gapChallenge.forEach((w, i) => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      // Number indicator
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#00ffcc';
      ctx.font = 'bold 48px Arial';
      ctx.textAlign = 'center';
      ctx.fillText((i + 1).toString(), 32, 48);
      const texture = new THREE.CanvasTexture(canvas);
      const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
      label.position.set(w.pos[0], w.pos[1] + 4, w.pos[2] + 4.5);
      label.scale.set(2, 2, 1);
      this.scene.add(label);
    });

    // Final platform for gap challenge
    const gapPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(6, 1, 6),
      wallrideMat
    );
    gapPlatform.position.set(18, 11, 45);
    gapPlatform.castShadow = true;
    this.scene.add(gapPlatform);
    this.colliders.push({ mesh: gapPlatform, box: new THREE.Box3().setFromObject(gapPlatform) });

    // === L-SHAPED WALLRIDE CORNER ===
    const cornerWalls = [
      { pos: [-15, 5, 50], size: [1, 10, 15] },
      { pos: [-22, 5, 57], size: [15, 10, 1] }
    ];

    cornerWalls.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
    });

    // Corner platform (reward)
    const cornerPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(5, 1, 5),
      wallrideMat
    );
    cornerPlatform.position.set(-28, 9, 57);
    cornerPlatform.castShadow = true;
    this.scene.add(cornerPlatform);
    this.colliders.push({ mesh: cornerPlatform, box: new THREE.Box3().setFromObject(cornerPlatform) });

    // === ASCENDING WALL STAIRCASE ===
    const stairWalls = [
      { pos: [55, 3, -15], size: [1, 6, 8], height: 3 },
      { pos: [55, 5, -25], size: [1, 6, 8], height: 5 },
      { pos: [55, 7, -35], size: [1, 6, 8], height: 7 },
      { pos: [55, 9, -45], size: [1, 6, 8], height: 9 }
    ];

    stairWalls.forEach((w, i) => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      // Arrow indicator pointing up
      const arrow = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.8, 4),
        accentMat
      );
      arrow.position.set(w.pos[0] + 0.6, w.pos[1], w.pos[2]);
      arrow.rotation.z = -Math.PI / 2;
      this.scene.add(arrow);
    });

    // Top reward platform
    const stairPlatform = new THREE.Mesh(
      new THREE.BoxGeometry(8, 1, 8),
      wallrideMat
    );
    stairPlatform.position.set(60, 13, -50);
    stairPlatform.castShadow = true;
    this.scene.add(stairPlatform);
    this.colliders.push({ mesh: stairPlatform, box: new THREE.Box3().setFromObject(stairPlatform) });

    // === CENTRAL ARENA PILLARS (for combat wallrides) ===
    const arenaPillars = [
      { pos: [8, 4, 0], size: [2, 8, 2] },
      { pos: [-8, 4, 0], size: [2, 8, 2] },
      { pos: [0, 4, 8], size: [2, 8, 2] },
      { pos: [0, 4, -8], size: [2, 8, 2] }
    ];

    arenaPillars.forEach(p => {
      const geom = new THREE.BoxGeometry(...p.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...p.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      // Glowing top accent
      const topAccent = new THREE.Mesh(
        new THREE.BoxGeometry(p.size[0] + 0.2, 0.3, p.size[2] + 0.2),
        accentMat
      );
      topAccent.position.set(p.pos[0], p.pos[1] + p.size[1] / 2 - 0.15, p.pos[2]);
      this.scene.add(topAccent);
    });

    // === HALFPIPE WALLS (for back-and-forth wallrides) ===
    const halfpipeWalls = [
      { pos: [-55, 5, 20], size: [1, 10, 25] },
      { pos: [-65, 5, 20], size: [1, 10, 25] }
    ];

    halfpipeWalls.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      this.scene.add(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      // Multiple accent stripes
      for (let i = 0; i < 4; i++) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, 0.2, w.size[2]),
          accentMat
        );
        stripe.position.set(
          w.pos[0] + (w.pos[0] < -60 ? -0.55 : 0.55),
          1 + i * 2.5,
          w.pos[2]
        );
        this.scene.add(stripe);
      }
    });

    // Halfpipe entrance ramp
    const halfpipeRamp = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.5, 8),
      wallrideMat
    );
    halfpipeRamp.position.set(-60, 1.5, 5);
    halfpipeRamp.rotation.x = 0.25;
    this.scene.add(halfpipeRamp);

    // Halfpipe top platform
    const halfpipeTop = new THREE.Mesh(
      new THREE.BoxGeometry(12, 1, 6),
      wallrideMat
    );
    halfpipeTop.position.set(-60, 9, 35);
    halfpipeTop.castShadow = true;
    this.scene.add(halfpipeTop);
    this.colliders.push({ mesh: halfpipeTop, box: new THREE.Box3().setFromObject(halfpipeTop) });
  }

  createDecorations() {
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x00ffcc,
      emissive: 0x00ffcc,
      emissiveIntensity: 1,
      metalness: 0.8,
      roughness: 0.2
    });

    const decorPositions = [
      [15, 0.25, 15], [-15, 0.25, 15], [15, 0.25, -15], [-15, 0.25, -15],
      [35, 0.25, 0], [-35, 0.25, 0], [0, 0.25, 35], [0, 0.25, -35],
      [55, 0.25, 55], [-55, 0.25, 55], [55, 0.25, -55], [-55, 0.25, -55],
      [70, 0.25, 0], [-70, 0.25, 0], [0, 0.25, 70], [0, 0.25, -55]
    ];

    const sharedGeom = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    decorPositions.forEach((pos, i) => {
      const mesh = new THREE.Mesh(sharedGeom, glowMat);
      mesh.position.set(...pos);
      this.scene.add(mesh);

      if (i % 6 === 0) { // Reduced light frequency from % 3 to % 6
        const light = new THREE.PointLight(0x00ffcc, 6, 15);
        light.position.set(pos[0], pos[1] + 1, pos[2]);
        this.scene.add(light);
      }
    });

    const areaLights = [
      { pos: [0, 18, 0], color: 0xffffff, intensity: 20, distance: 80 },
      { pos: [50, 15, 50], color: 0x88aaff, intensity: 15, distance: 60 },
      { pos: [-50, 15, -50], color: 0xffaa88, intensity: 15, distance: 60 },
    ];

    areaLights.forEach(l => {
      const light = new THREE.PointLight(l.color, l.intensity, l.distance);
      light.position.set(...l.pos);
      this.scene.add(light);
    });
  }

  setJumpZones(zones) {
    this.jumpZones = zones;

    const jumpMat = new THREE.MeshStandardMaterial({
      color: 0xff3366,
      emissive: 0xff3366,
      emissiveIntensity: 0.8,
      metalness: 0.7,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9
    });

    zones.forEach(zone => {
      const geom = new THREE.CylinderGeometry(zone.radius, zone.radius, 0.3, 16);
      const mesh = new THREE.Mesh(geom, jumpMat);
      mesh.position.set(zone.x, zone.y, zone.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.jumpPadMeshes.push(mesh);

      const ringGeom = new THREE.RingGeometry(zone.radius - 0.2, zone.radius, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xff3366,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(zone.x, zone.y + 0.2, zone.z);
      this.scene.add(ring);
      this.jumpPadMeshes.push(ring);

      // REMOVED PointLight from jump zones for performance
    });
  }

  setShopZone(zone) {
    this.shopZone = zone;

    const groundGeom = new THREE.BoxGeometry(40, 2, 40);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x2a3a3a,
      metalness: 0.3,
      roughness: 0.7
    });
    const shopGround = new THREE.Mesh(groundGeom, groundMat);
    shopGround.position.set(zone.x, zone.y - 1, zone.z);
    shopGround.receiveShadow = true;
    this.scene.add(shopGround);
    this.colliders.push({ mesh: shopGround, box: new THREE.Box3().setFromObject(shopGround) });

    this.shopGroundY = zone.y;

    const floorGeom = new THREE.CylinderGeometry(zone.radius, zone.radius, 0.2, 32);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x44ffaa,
      emissive: 0x22aa66,
      emissiveIntensity: 0.5,
      metalness: 0.6,
      roughness: 0.4,
      transparent: true,
      opacity: 0.8
    });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.position.set(zone.x, zone.y + 0.1, zone.z);
    this.scene.add(floor);
    this.shopMeshes.push(floor);

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x336655,
      emissive: 0x22aa66,
      emissiveIntensity: 0.3,
      metalness: 0.7,
      roughness: 0.3
    });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const px = zone.x + Math.cos(angle) * (zone.radius - 1);
      const pz = zone.z + Math.sin(angle) * (zone.radius - 1);

      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6, 0.8), pillarMat);
      pillar.position.set(px, zone.y + 3, pz);
      pillar.castShadow = true;
      this.scene.add(pillar);
      this.shopMeshes.push(pillar);
    }

    const roofGeom = new THREE.ConeGeometry(zone.radius + 2, 4, 6);
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x44aa77,
      emissive: 0x22aa66,
      emissiveIntensity: 0.2,
      metalness: 0.5,
      roughness: 0.5,
      transparent: true,
      opacity: 0.8
    });
    const roof = new THREE.Mesh(roofGeom, roofMat);
    roof.position.set(zone.x, zone.y + 8, zone.z);
    this.scene.add(roof);
    this.shopMeshes.push(roof);

    const shopLight = new THREE.PointLight(0x44ffaa, 15, 30);
    shopLight.position.set(zone.x, zone.y + 5, zone.z);
    this.scene.add(shopLight);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, 512, 128);
    ctx.font = 'bold 64px Orbitron';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#44ffaa';
    ctx.fillText('ARMORY', 256, 85);

    const texture = new THREE.CanvasTexture(canvas);
    const signMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sign = new THREE.Sprite(signMat);
    sign.scale.set(8, 2, 1);
    sign.position.set(zone.x, zone.y + 10, zone.z);
    this.scene.add(sign);
    this.shopMeshes.push(sign);

    const borderMat = new THREE.MeshStandardMaterial({
      color: 0x225544,
      emissive: 0x113322,
      emissiveIntensity: 0.2
    });
    const borderGeom = new THREE.BoxGeometry(32, 2, 1);
    const borders = [
      { x: zone.x, z: zone.z - 15.5 },
      { x: zone.x, z: zone.z + 15.5 }
    ];
    borders.forEach(b => {
      const border = new THREE.Mesh(borderGeom, borderMat);
      border.position.set(b.x, zone.y + 1, b.z);
      this.scene.add(border);
    });
    const sideBorderGeom = new THREE.BoxGeometry(1, 2, 30);
    const sideBorders = [
      { x: zone.x - 15.5, z: zone.z },
      { x: zone.x + 15.5, z: zone.z }
    ];
    sideBorders.forEach(b => {
      const border = new THREE.Mesh(sideBorderGeom, borderMat);
      border.position.set(b.x, zone.y + 1, b.z);
      this.scene.add(border);
    });
  }

  setTeleporters(teleporters) {
    this.teleporters = teleporters;

    teleporters.forEach(tp => {
      const isToShop = tp.id === 'to_shop';
      const color = isToShop ? 0x44ffaa : 0xff6644;

      const padGeom = new THREE.CylinderGeometry(tp.radius, tp.radius, 0.3, 16);
      const padMat = new THREE.MeshStandardMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.8,
        metalness: 0.7,
        roughness: 0.3,
        transparent: true,
        opacity: 0.9
      });
      const pad = new THREE.Mesh(padGeom, padMat);
      pad.position.set(tp.x, tp.y, tp.z);
      this.scene.add(pad);
      this.teleporterMeshes.push(pad);

      const ringGeom = new THREE.RingGeometry(tp.radius - 0.3, tp.radius, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.6
      });
      const ring = new THREE.Mesh(ringGeom, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(tp.x, tp.y + 0.2, tp.z);
      this.scene.add(ring);
      this.teleporterMeshes.push(ring);

      const portalGeom = new THREE.CylinderGeometry(tp.radius * 0.8, tp.radius * 0.8, 3, 16, 1, true);
      const portalMat = new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide
      });
      const portal = new THREE.Mesh(portalGeom, portalMat);
      portal.position.set(tp.x, tp.y + 1.5, tp.z);
      this.scene.add(portal);
      this.teleporterMeshes.push(portal);

      const light = new THREE.PointLight(color, 5, 10);
      light.position.set(tp.x, tp.y + 2, tp.z);
      this.scene.add(light);

      const labelText = isToShop ? 'SHOP' : 'ARENA';
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.font = 'bold 24px Orbitron';
      ctx.textAlign = 'center';
      ctx.fillStyle = isToShop ? '#44ffaa' : '#ff6644';
      ctx.fillText(labelText, 64, 40);

      const labelTex = new THREE.CanvasTexture(canvas);
      const labelMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true });
      const label = new THREE.Sprite(labelMat);
      label.scale.set(2, 1, 1);
      label.position.set(tp.x, tp.y + 3.5, tp.z);
      this.scene.add(label);
      this.teleporterMeshes.push(label);
    });
  }

  checkTeleporter(position) {
    if (this.teleportCooldown > 0) return null;

    for (const tp of this.teleporters) {
      const dx = position.x - tp.x;
      const dz = position.z - tp.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist < tp.radius && Math.abs(position.y - tp.y - 1) < 2) {
        return tp;
      }
    }
    return null;
  }

  triggerTeleportCooldown() {
    this.teleportCooldown = 1.5;
  }

  isInShopZone(position) {
    if (!this.shopZone) return false;
    const dx = position.x - this.shopZone.x;
    const dz = position.z - this.shopZone.z;
    const dist = Math.sqrt(dx * dx + dz * dz);
    const yCheck = Math.abs(position.y - this.shopZone.y - 1) < 3;
    return dist < this.shopZone.radius && yCheck;
  }

  update(delta) {
    this.jumpPadMeshes.forEach((mesh, i) => {
      if (mesh.geometry.type === 'CylinderGeometry') {
        mesh.rotation.y += delta * 0.5;
      }
    });

    this.shopMeshes.forEach(mesh => {
      if (mesh.geometry?.type === 'CylinderGeometry') {
        mesh.rotation.y += delta * 0.3;
      }
    });

    this.teleporterMeshes.forEach(mesh => {
      if (mesh.geometry?.type === 'CylinderGeometry' && mesh.geometry?.parameters?.openEnded) {
        mesh.rotation.y += delta * 2;
      }
    });

    if (this.teleportCooldown > 0) {
      this.teleportCooldown -= delta;
    }
  }

  checkCollision(position, height) {
    const result = {
      grounded: false,
      groundY: 0,
      blocked: false,
      blockedX: false,
      blockedZ: false
    };

    const playerRadius = 0.4;
    const feetY = position.y - height / 2;
    const headY = position.y + height / 2;

    for (const collider of this.colliders) {
      const box = collider.box;

      const overlapX = Math.min(position.x + playerRadius, box.max.x) - Math.max(position.x - playerRadius, box.min.x);
      const overlapZ = Math.min(position.z + playerRadius, box.max.z) - Math.max(position.z - playerRadius, box.min.z);
      const overlapY = Math.min(headY, box.max.y) - Math.max(feetY, box.min.y);

      const inX = overlapX > 0;
      const inZ = overlapZ > 0;
      const inY = overlapY > 0;

      if (inX && inZ) {
        if (feetY <= box.max.y + 0.2 && feetY >= box.max.y - 0.5) {
          result.grounded = true;
          result.groundY = Math.max(result.groundY, box.max.y);
        }

        if (inY && feetY < box.max.y - 0.2) {
          result.blocked = true;
          if (overlapX < overlapZ) {
            result.blockedX = true;
          } else {
            result.blockedZ = true;
          }
        }
      }
    }

    if (feetY <= 0.1 && position.x > -80 && position.x < 80 && position.z > -80 && position.z < 80) {
      result.grounded = true;
      result.groundY = Math.max(result.groundY, 0);
    }

    if (this.shopZone && this.shopGroundY !== undefined) {
      const shopX = this.shopZone.x;
      const shopZ = this.shopZone.z;
      if (position.x > shopX - 20 && position.x < shopX + 20 &&
        position.z > shopZ - 20 && position.z < shopZ + 20) {
        if (feetY <= this.shopGroundY + 0.2 && feetY >= this.shopGroundY - 1) {
          result.grounded = true;
          result.groundY = Math.max(result.groundY, this.shopGroundY);
        }
      }
    }

    return result;
  }

  getJumpZoneAt(position) {
    for (const zone of this.jumpZones) {
      const dx = position.x - zone.x;
      const dz = position.z - zone.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      if (distance < zone.radius && Math.abs(position.y - zone.y - 1) < 1) {
        return zone;
      }
    }
    return null;
  }

  checkWallNearby(position, height, direction) {
    const wallCheckDist = 1.5; // Increased range for better initiation
    const headY = position.y + height / 2;
    const feetY = position.y - height / 2;

    let closestWall = null;
    let closestDist = wallCheckDist;
    let closestNormal = new THREE.Vector3();
    let tempPoint = new THREE.Vector3();

    for (const collider of this.colliders) {
      const box = collider.box;

      // Basic vertical overlap check
      if (feetY > box.max.y || headY < box.min.y) continue;

      // Only wallride on tall objects
      if (box.max.y - box.min.y < 1.5) continue;

      // Find closest point on box to the player (constrained to same height)
      const checkPos = new THREE.Vector3(position.x, Math.max(box.min.y, Math.min(box.max.y, position.y)), position.z);
      box.clampPoint(checkPos, tempPoint);

      const dx = checkPos.x - tempPoint.x;
      const dz = checkPos.z - tempPoint.z;
      const distSq = dx * dx + dz * dz;
      const dist = Math.sqrt(distSq);

      // Handle both being outside and deep inside (overlapping)
      if (dist < closestDist) {
        // If dist is near 0, we are inside or on the edge
        if (dist < 0.01) {
          const dMinX = Math.abs(position.x - box.min.x);
          const dMaxX = Math.abs(position.x - box.max.x);
          const dMinZ = Math.abs(position.z - box.min.z);
          const dMaxZ = Math.abs(position.z - box.max.z);
          const faces = [
            { d: dMinX, n: { x: -1, z: 0 } },
            { d: dMaxX, n: { x: 1, z: 0 } },
            { d: dMinZ, n: { x: 0, z: -1 } },
            { d: dMaxZ, n: { x: 0, z: 1 } }
          ];
          faces.sort((a, b) => a.d - b.d);

          closestDist = -faces[0].d; // Negative for "inside"
          closestNormal.set(faces[0].n.x, 0, faces[0].n.z);
        } else {
          closestDist = dist;
          closestNormal.set(dx, 0, dz).normalize();
        }

        closestWall = box;
      }
    }

    if (closestWall) {
      return {
        hasWall: true,
        normal: { x: closestNormal.x, z: closestNormal.z },
        wallBox: closestWall,
        distance: closestDist
      };
    }

    return { hasWall: false, normal: null, wallBox: null };
  }
}

