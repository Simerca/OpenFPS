import * as THREE from 'three';
import { MAPS } from './MapData.js';

export class World {
  constructor(scene, mapId = 'arena_1') {
    this.scene = scene;
    this.mapId = mapId;
    this.config = MAPS[mapId] || MAPS['arena_1'];
    this.colliders = [];
    this.jumpZones = [];
    this.jumpPadMeshes = [];
    this.shopZone = null;
    this.shopMeshes = [];
    this.teleporters = [];
    this.teleporterMeshes = [];
    this.teleportCooldown = 0;
    this.meshes = []; // Track all meshes for cleanup
    this.payloads = { red: null, blue: null };

    this.buildWorld();
  }

  cleanup() {
    this.meshes.forEach(m => {
      this.scene.remove(m);
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) {
          m.material.forEach(mat => mat.dispose());
        } else {
          m.material.dispose();
        }
      }
    });
    this.meshes = [];
    this.colliders = [];
    this.jumpPadMeshes = [];
    this.shopMeshes = [];
    this.teleporterMeshes = [];
  }

  buildWorld() {
    this.createGround();
    this.createPlatforms();
    this.createWalls();
    this.createTowers();
    this.createRamps();
    this.createWallrideStructures();
    this.createDecorations();

    if (this.config.mode === 'payload') {
      this.createPayloadTracks();
      this.createPayloads();
    }
  }

  createGround() {
    const { size, color } = this.config.ground;
    const groundGeom = new THREE.BoxGeometry(...size);
    const groundMat = new THREE.MeshStandardMaterial({
      color: color || 0x3a3a4a,
      metalness: 0.3,
      roughness: 0.7
    });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.position.y = -size[1] / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.meshes.push(ground);

    const gridHelper = new THREE.GridHelper(size[0], size[0] / 2, 0x00ffcc, 0x334455);
    gridHelper.position.y = 0.01;
    this.scene.add(gridHelper);
    this.meshes.push(gridHelper);
  }

  createPlatforms() {
    const platformMat = new THREE.MeshStandardMaterial({
      color: 0x4a5568,
      metalness: 0.4,
      roughness: 0.6
    });

    this.config.platforms.forEach(p => {
      const geom = new THREE.BoxGeometry(...p.size);
      const mesh = new THREE.Mesh(geom, platformMat);
      mesh.position.set(...p.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.updateMatrixWorld(true);
      this.scene.add(mesh);
      this.meshes.push(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
    });
  }

  createWalls() {
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x5a6a7a,
      metalness: 0.3,
      roughness: 0.6
    });

    this.config.walls.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.updateMatrixWorld(true);
      this.scene.add(mesh);
      this.meshes.push(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
    });
  }

  createTowers() {
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x6a7a8a,
      metalness: 0.4,
      roughness: 0.5
    });

    this.config.towers.forEach(t => {
      const geom = new THREE.BoxGeometry(...t.size);
      const mesh = new THREE.Mesh(geom, towerMat);
      mesh.position.set(...t.pos);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.updateMatrixWorld(true);
      this.scene.add(mesh);
      this.meshes.push(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      const topGeom = new THREE.BoxGeometry(t.size[0] + 2, 1, t.size[2] + 2);
      const top = new THREE.Mesh(topGeom, towerMat);
      top.position.set(t.pos[0], t.pos[1] + t.size[1] / 2 + 0.5, t.pos[2]);
      top.updateMatrixWorld(true);
      top.castShadow = true;
      top.receiveShadow = true;
      this.scene.add(top);
      this.meshes.push(top);
      this.colliders.push({ mesh: top, box: new THREE.Box3().setFromObject(top) });
    });
  }

  createRamps() {
    const rampMat = new THREE.MeshStandardMaterial({
      color: 0x2a3a4a,
      metalness: 0.4,
      roughness: 0.7
    });

    this.config.ramps.forEach(r => {
      const geom = new THREE.BoxGeometry(...r.size);
      const mesh = new THREE.Mesh(geom, rampMat);
      mesh.position.set(...r.pos);
      if (r.rot) mesh.rotation.set(...r.rot);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.updateMatrixWorld(true);
      this.scene.add(mesh);
      this.meshes.push(mesh);
      // Ramps are usually for movement, but let's add them to colliders if they are big enough
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
    });
  }

  createWallrideStructures() {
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

    this.config.wallrides.forEach(w => {
      const geom = new THREE.BoxGeometry(...w.size);
      const mesh = new THREE.Mesh(geom, wallrideMat);
      mesh.position.set(...w.pos);
      mesh.castShadow = true;
      mesh.updateMatrixWorld(true);
      this.scene.add(mesh);
      this.meshes.push(mesh);
      this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

      if (w.stripe) {
        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(w.size[0] + 0.1, 0.3, w.size[2]),
          accentMat
        );
        stripe.position.set(w.pos[0], w.pos[1], w.pos[2]);
        this.scene.add(stripe);
        this.meshes.push(stripe);
      }

      if (w.multiStripe) {
        for (let i = 0; i < 4; i++) {
          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(w.size[0] + 0.1, 0.2, w.size[2]),
            accentMat
          );
          stripe.position.set(w.pos[0], w.pos[1] - w.size[1] / 2 + (i + 1) * (w.size[1] / 5), w.pos[2]);
          this.scene.add(stripe);
          this.meshes.push(stripe);
        }
      }

      if (w.topAccent) {
        const topAccent = new THREE.Mesh(
          new THREE.BoxGeometry(w.size[0] + 0.2, 0.3, w.size[2] + 0.2),
          accentMat
        );
        topAccent.position.set(w.pos[0], w.pos[1] + w.size[1] / 2 - 0.15, w.pos[2]);
        this.scene.add(topAccent);
        this.meshes.push(topAccent);
      }

      if (w.label) {
        const canvas = document.createElement('canvas');
        canvas.width = 64; canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#00ffcc';
        ctx.font = 'bold 48px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(w.label, 32, 48);
        const texture = new THREE.CanvasTexture(canvas);
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
        label.position.set(w.pos[0], w.pos[1] + w.size[1] / 2 - 1, w.pos[2] + w.size[2] / 2 + 0.5);
        label.scale.set(2, 2, 1);
        this.scene.add(label);
        this.meshes.push(label);
      }

      if (w.arrow) {
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 4), accentMat);
        arrow.position.set(w.pos[0] + w.size[0] / 2 + 0.1, w.pos[1], w.pos[2]);
        arrow.rotation.z = -Math.PI / 2;
        this.scene.add(arrow);
        this.meshes.push(arrow);
      }
    });

    if (this.config.wallridePlatforms) {
      this.config.wallridePlatforms.forEach(p => {
        const geom = new THREE.BoxGeometry(...p.size);
        const mesh = new THREE.Mesh(geom, wallrideMat);
        mesh.position.set(...p.pos);
        mesh.castShadow = true;
        mesh.updateMatrixWorld(true);
        this.scene.add(mesh);
        this.meshes.push(mesh);
        this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });
      });
    }

    if (this.config.pillars) {
      this.config.pillars.forEach(p => {
        const geom = new THREE.BoxGeometry(...p.size);
        const mesh = new THREE.Mesh(geom, wallrideMat);
        mesh.position.set(...p.pos);
        mesh.updateMatrixWorld(true);
        this.scene.add(mesh);
        this.meshes.push(mesh);
        this.colliders.push({ mesh, box: new THREE.Box3().setFromObject(mesh) });

        if (p.top) {
          const top = new THREE.Mesh(
            new THREE.BoxGeometry(p.size[0] + 2, 0.5, p.size[2] + 2),
            wallrideMat
          );
          top.position.set(p.pos[0], p.pos[1] + p.size[1] / 2 + 0.25, p.pos[2]);
          top.updateMatrixWorld(true);
          this.scene.add(top);
          this.meshes.push(top);
          this.colliders.push({ mesh: top, box: new THREE.Box3().setFromObject(top) });
        }

        if (p.rings) {
          for (let i = 0; i < p.rings; i++) {
            const ring = new THREE.Mesh(
              new THREE.BoxGeometry(p.size[0] + 0.2, 0.2, p.size[2] + 0.2),
              accentMat
            );
            ring.position.set(p.pos[0], p.pos[1] - p.size[1] / 2 + 3 + i * 4, p.pos[2]);
            this.scene.add(ring);
            this.meshes.push(ring);
          }
        }
      });
    }
  }

  createDecorations() {
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x00ffcc,
      emissive: 0x00ffcc,
      emissiveIntensity: 1,
      metalness: 0.8,
      roughness: 0.2
    });

    this.config.decorations.positions.forEach((pos, i) => {
      const sharedGeom = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      const mesh = new THREE.Mesh(sharedGeom, glowMat);
      mesh.position.set(...pos);
      this.scene.add(mesh);
      this.meshes.push(mesh);

      if (i % 6 === 0) {
        const light = new THREE.PointLight(0x00ffcc, 6, 15);
        light.position.set(pos[0], pos[1] + 1, pos[2]);
        this.scene.add(light);
        this.meshes.push(light);
      }
    });

    if (this.config.decorations.lights) {
      this.config.decorations.lights.forEach(l => {
        const light = new THREE.PointLight(l.color, l.intensity, l.distance);
        light.position.set(...l.pos);
        this.scene.add(light);
        this.meshes.push(light);
      });
    }
  }

  createPayloadTracks() {
    // These paths match the server's PAYLOAD_PATHS for arena_3
    const paths = {
      red: [
        [170, 5.5, 0], [150, 4.5, 15], [130, 3.5, 30], [110, 3.5, 35],
        [90, 4.5, 25], [70, 5.5, 10], [50, 6.5, -10], [30, 7.5, -20],
        [10, 8.5, -10], [0, 9.5, 0]
      ],
      blue: [
        [-170, 5.5, 0], [-150, 4.5, -15], [-130, 3.5, -30], [-110, 3.5, -35],
        [-90, 4.5, -25], [-70, 5.5, -10], [-50, 6.5, 10], [-30, 7.5, 20],
        [-10, 8.5, 10], [0, 9.5, 0]
      ]
    };

    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x444444,
      metalness: 0.8,
      roughness: 0.2
    });

    Object.entries(paths).forEach(([team, points]) => {
      for (let i = 0; i < points.length - 1; i++) {
        const start = new THREE.Vector3(...points[i]);
        const end = new THREE.Vector3(...points[i + 1]);
        const direction = new THREE.Vector3().subVectors(end, start);
        const length = direction.length();

        const geom = new THREE.BoxGeometry(0.8, 0.2, length);
        const mesh = new THREE.Mesh(geom, trackMat);

        mesh.position.addVectors(start, end).multiplyScalar(0.5);
        mesh.lookAt(end);

        this.scene.add(mesh);
        this.meshes.push(mesh);

        // Visual indicators on tracks
        const glow = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.1, 1),
          new THREE.MeshBasicMaterial({ color: team === 'red' ? 0xff3333 : 0x3333ff })
        );
        glow.position.copy(mesh.position);
        glow.rotation.copy(mesh.rotation);
        this.scene.add(glow);
        this.meshes.push(glow);
      }
    });
  }

  createPayloads() {
    const payloadGeom = new THREE.BoxGeometry(3, 3, 3);

    // Red Payload
    const redMat = new THREE.MeshStandardMaterial({
      color: 0xff3333,
      emissive: 0xff0000,
      emissiveIntensity: 0.2,
      metalness: 0.5,
      roughness: 0.5
    });
    const redPayload = new THREE.Mesh(payloadGeom, redMat);
    redPayload.position.set(170, 7, 0);
    this.scene.add(redPayload);
    this.meshes.push(redPayload);
    this.payloads.red = redPayload;

    // Blue Payload
    const blueMat = new THREE.MeshStandardMaterial({
      color: 0x3333ff,
      emissive: 0x0000ff,
      emissiveIntensity: 0.2,
      metalness: 0.5,
      roughness: 0.5
    });
    const bluePayload = new THREE.Mesh(payloadGeom, blueMat);
    bluePayload.position.set(-170, 7, 0);
    this.scene.add(bluePayload);
    this.meshes.push(bluePayload);
    this.payloads.blue = bluePayload;
  }

  updatePayloadPositions(data) {
    if (!this.payloads.red || !this.payloads.blue) return;

    if (data.red && data.red.position) {
      const p = data.red.position;
      this.payloads.red.position.set(p.x, p.y + 1.5, p.z);
    }
    if (data.blue && data.blue.position) {
      const p = data.blue.position;
      this.payloads.blue.position.set(p.x, p.y + 1.5, p.z);
    }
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
      this.meshes.push(mesh);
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
      this.meshes.push(ring);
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
    this.meshes.push(shopGround);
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
    this.meshes.push(floor);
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
      this.meshes.push(pillar);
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
    this.meshes.push(roof);
    this.shopMeshes.push(roof);

    const shopLight = new THREE.PointLight(0x44ffaa, 15, 30);
    shopLight.position.set(zone.x, zone.y + 5, zone.z);
    this.scene.add(shopLight);
    this.meshes.push(shopLight);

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
    this.meshes.push(sign);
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
      this.meshes.push(border);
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
      this.meshes.push(border);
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
      this.meshes.push(pad);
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
      this.meshes.push(ring);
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
      this.meshes.push(portal);
      this.teleporterMeshes.push(portal);

      const light = new THREE.PointLight(color, 5, 10);
      light.position.set(tp.x, tp.y + 2, tp.z);
      this.scene.add(light);
      this.meshes.push(light);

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
      this.meshes.push(label);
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
        // More generous grounding check (0.4 units instead of 0.2)
        if (feetY <= box.max.y + 0.4 && feetY >= box.max.y - 0.6) {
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

    const groundHalfWidth = this.config.ground.size[0] / 2;
    const groundHalfDepth = this.config.ground.size[2] / 2;

    if (feetY <= 0.1 && position.x > -groundHalfWidth && position.x < groundHalfWidth &&
      position.z > -groundHalfDepth && position.z < groundHalfDepth) {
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

