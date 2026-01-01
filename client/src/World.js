import * as THREE from 'three';

export class World {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.jumpZones = [];
    this.jumpPadMeshes = [];
    
    this.buildWorld();
  }

  buildWorld() {
    this.createGround();
    this.createPlatforms();
    this.createWalls();
    this.createTowers();
    this.createRamps();
    this.createDecorations();
  }

  createGround() {
    const groundGeom = new THREE.BoxGeometry(100, 1, 100);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x3a3a4a,
      metalness: 0.3,
      roughness: 0.7
    });
    const ground = new THREE.Mesh(groundGeom, groundMat);
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.scene.add(ground);
    
    const gridHelper = new THREE.GridHelper(100, 50, 0x00ffcc, 0x334455);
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
      [35, 0.25, 0], [-35, 0.25, 0], [0, 0.25, 35], [0, 0.25, -35]
    ];
    
    decorPositions.forEach(pos => {
      const geom = new THREE.BoxGeometry(0.5, 0.5, 0.5);
      const mesh = new THREE.Mesh(geom, glowMat);
      mesh.position.set(...pos);
      this.scene.add(mesh);
      
      const light = new THREE.PointLight(0x00ffcc, 8, 20);
      light.position.set(pos[0], pos[1] + 1, pos[2]);
      this.scene.add(light);
    });
    
    const areaLights = [
      { pos: [0, 15, 0], color: 0xffffff, intensity: 15, distance: 60 },
      { pos: [30, 10, 30], color: 0x88aaff, intensity: 10, distance: 40 },
      { pos: [-30, 10, 30], color: 0x88aaff, intensity: 10, distance: 40 },
      { pos: [30, 10, -30], color: 0xffaa88, intensity: 10, distance: 40 },
      { pos: [-30, 10, -30], color: 0xffaa88, intensity: 10, distance: 40 },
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
      
      const light = new THREE.PointLight(0xff3366, 3, 8);
      light.position.set(zone.x, zone.y + 1, zone.z);
      this.scene.add(light);
    });
  }

  update(delta) {
    this.jumpPadMeshes.forEach((mesh, i) => {
      if (mesh.geometry.type === 'CylinderGeometry') {
        mesh.rotation.y += delta * 0.5;
      }
    });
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
    
    if (feetY <= 0.1 && position.x > -50 && position.x < 50 && position.z > -50 && position.z < 50) {
      result.grounded = true;
      result.groundY = Math.max(result.groundY, 0);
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
}

