import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

class MapEditor {
  constructor() {
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.transformControls = null;
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    this.gridHelper = null;
    this.ground = null;
    this.snapValue = 1;
    
    this.elements = {
      platforms: [],
      walls: [],
      towers: [],
      ramps: [],
      wallrides: [],
      wallridePlatforms: [],
      pillars: [],
      lights: [],
      decorations: [],
      spawns: [],
      jumpZones: [],
      teleporters: [],
      healthPickups: [],
      monsterSpawns: [],
      shopZone: null
    };
    
    this.selectedElement = null;
    this.currentTool = 'select';
    this.idCounter = 0;
    
    this.mapSettings = {
      name: 'arena_new',
      displayName: 'New Arena',
      mode: '',
      ground: { sizeX: 160, sizeZ: 160, color: 0x3a3a4a }
    };
    
    this.materials = this.createMaterials();
    this.init();
  }

  createMaterials() {
    return {
      platform: new THREE.MeshStandardMaterial({ color: 0x4a5568, metalness: 0.4, roughness: 0.6 }),
      wall: new THREE.MeshStandardMaterial({ color: 0x5a6a7a, metalness: 0.3, roughness: 0.6 }),
      tower: new THREE.MeshStandardMaterial({ color: 0x6a7a8a, metalness: 0.4, roughness: 0.5 }),
      ramp: new THREE.MeshStandardMaterial({ color: 0x2a3a4a, metalness: 0.4, roughness: 0.7 }),
      wallride: new THREE.MeshStandardMaterial({ color: 0x3a4a5a, emissive: 0x00ffcc, emissiveIntensity: 0.1, metalness: 0.5, roughness: 0.4 }),
      pillar: new THREE.MeshStandardMaterial({ color: 0x3a4a5a, emissive: 0x00ffcc, emissiveIntensity: 0.1, metalness: 0.5, roughness: 0.4 }),
      decoration: new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00ffcc, emissiveIntensity: 1, metalness: 0.8, roughness: 0.2 }),
      spawn: new THREE.MeshStandardMaterial({ color: 0x44ff44, emissive: 0x22ff22, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }),
      spawnRed: new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xff2222, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }),
      spawnBlue: new THREE.MeshStandardMaterial({ color: 0x4444ff, emissive: 0x2222ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }),
      jumpZone: new THREE.MeshStandardMaterial({ color: 0xff3366, emissive: 0xff3366, emissiveIntensity: 0.8, transparent: true, opacity: 0.8 }),
      teleporter: new THREE.MeshStandardMaterial({ color: 0x44ffaa, emissive: 0x22aa66, emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }),
      healthPickup: new THREE.MeshStandardMaterial({ color: 0xff6666, emissive: 0xff3333, emissiveIntensity: 0.5, transparent: true, opacity: 0.8 }),
      monsterSpawn: new THREE.MeshStandardMaterial({ color: 0x8844ff, emissive: 0x6622ff, emissiveIntensity: 0.5, transparent: true, opacity: 0.7 }),
      shopZone: new THREE.MeshStandardMaterial({ color: 0x44ffaa, emissive: 0x22aa66, emissiveIntensity: 0.5, transparent: true, opacity: 0.6 }),
      selected: new THREE.MeshStandardMaterial({ color: 0xffff00, emissive: 0xffff00, emissiveIntensity: 0.3 }),
      ground: new THREE.MeshStandardMaterial({ color: 0x3a3a4a, metalness: 0.3, roughness: 0.7 })
    };
  }

  init() {
    const container = document.getElementById('canvas-container');
    
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a15);
    this.scene.fog = new THREE.Fog(0x0a0a15, 100, 500);
    
    this.camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
    this.camera.position.set(80, 60, 80);
    
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.shadowMap.enabled = true;
    container.appendChild(this.renderer.domElement);
    
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.1;
    this.controls.target.set(0, 5, 0);
    
    this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
    this.transformControls.addEventListener('dragging-changed', (e) => {
      this.controls.enabled = !e.value;
    });
    this.transformControls.addEventListener('objectChange', () => {
      this.updatePropertyEditor();
      this.syncElementData();
    });
    this.scene.add(this.transformControls);
    
    this.setupLights();
    this.createGround();
    this.createGrid();
    this.setupEventListeners();
    this.animate();
  }

  setupLights() {
    const ambient = new THREE.AmbientLight(0x404050, 0.6);
    this.scene.add(ambient);
    
    const dirLight = new THREE.DirectionalLight(0xffffff, 1);
    dirLight.position.set(50, 100, 50);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 300;
    dirLight.shadow.camera.left = -150;
    dirLight.shadow.camera.right = 150;
    dirLight.shadow.camera.top = 150;
    dirLight.shadow.camera.bottom = -150;
    this.scene.add(dirLight);
    
    const hemiLight = new THREE.HemisphereLight(0x88aaff, 0x444422, 0.4);
    this.scene.add(hemiLight);
  }

  createGround() {
    if (this.ground) {
      this.scene.remove(this.ground);
      this.ground.geometry.dispose();
    }
    
    const { sizeX, sizeZ, color } = this.mapSettings.ground;
    const geom = new THREE.BoxGeometry(sizeX, 1, sizeZ);
    this.materials.ground.color.setHex(color);
    this.ground = new THREE.Mesh(geom, this.materials.ground);
    this.ground.position.y = -0.5;
    this.ground.receiveShadow = true;
    this.ground.userData.isGround = true;
    this.scene.add(this.ground);
  }

  createGrid() {
    if (this.gridHelper) {
      this.scene.remove(this.gridHelper);
    }
    
    const size = Math.max(this.mapSettings.ground.sizeX, this.mapSettings.ground.sizeZ);
    this.gridHelper = new THREE.GridHelper(size, size / 2, 0x00ffcc, 0x334455);
    this.gridHelper.position.y = 0.01;
    this.scene.add(this.gridHelper);
  }

  setupEventListeners() {
    window.addEventListener('resize', () => this.onResize());
    this.renderer.domElement.addEventListener('click', (e) => this.onClick(e));
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => this.switchTab(tab.dataset.panel));
    });
    
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => this.setTool(btn.dataset.tool));
    });
    
    document.querySelectorAll('[data-add]').forEach(btn => {
      btn.addEventListener('click', () => this.addElement(btn.dataset.add));
    });
    
    document.getElementById('show-grid').addEventListener('change', (e) => {
      this.gridHelper.visible = e.target.checked;
      document.getElementById('grid-status').textContent = e.target.checked ? 'ON' : 'OFF';
    });
    
    document.getElementById('snap-value').addEventListener('change', (e) => {
      this.snapValue = parseFloat(e.target.value);
      document.getElementById('snap-status').textContent = this.snapValue.toFixed(1);
      this.transformControls.setTranslationSnap(this.snapValue);
      this.transformControls.setRotationSnap(THREE.MathUtils.degToRad(15));
    });
    
    document.getElementById('apply-ground').addEventListener('click', () => {
      this.mapSettings.ground.sizeX = parseFloat(document.getElementById('ground-size-x').value);
      this.mapSettings.ground.sizeZ = parseFloat(document.getElementById('ground-size-z').value);
      this.mapSettings.ground.color = parseInt(document.getElementById('ground-color').value.replace('#', ''), 16);
      this.createGround();
      this.createGrid();
    });
    
    document.getElementById('map-name').addEventListener('input', (e) => {
      this.mapSettings.name = e.target.value;
    });
    
    document.getElementById('map-display-name').addEventListener('input', (e) => {
      this.mapSettings.displayName = e.target.value;
    });
    
    document.getElementById('map-mode').addEventListener('change', (e) => {
      this.mapSettings.mode = e.target.value;
    });
    
    document.getElementById('btn-export').addEventListener('click', () => this.showExport());
    document.getElementById('btn-export-zip').addEventListener('click', () => this.exportAsZip());
    document.getElementById('btn-import').addEventListener('click', () => this.showImport());
    document.getElementById('btn-clear').addEventListener('click', () => this.clearAll());
    
    this.transformControls.setTranslationSnap(this.snapValue);
  }

  switchTab(panel) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelector(`[data-panel="${panel}"]`).classList.add('active');
    document.getElementById(`panel-${panel}`).classList.add('active');
  }

  setTool(tool) {
    this.currentTool = tool;
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`[data-tool="${tool}"]`).classList.add('active');
    
    if (tool === 'select') {
      this.transformControls.detach();
    } else if (this.selectedElement) {
      this.transformControls.attach(this.selectedElement.mesh);
      this.transformControls.setMode(tool === 'translate' ? 'translate' : tool === 'rotate' ? 'rotate' : 'scale');
    }
  }

  onClick(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    const meshes = [];
    Object.values(this.elements).forEach(arr => {
      if (Array.isArray(arr)) {
        arr.forEach(el => el.mesh && meshes.push(el.mesh));
      } else if (arr && arr.mesh) {
        meshes.push(arr.mesh);
      }
    });
    
    const intersects = this.raycaster.intersectObjects(meshes, true);
    
    if (intersects.length > 0) {
      let target = intersects[0].object;
      while (target.parent && !target.userData.elementId) {
        target = target.parent;
      }
      
      if (target.userData.elementId) {
        this.selectElement(target.userData.elementId);
      }
    } else {
      this.deselectElement();
    }
  }

  onKeyDown(event) {
    if (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA') return;
    
    switch (event.key.toLowerCase()) {
      case 'v': this.setTool('select'); break;
      case 'g': this.setTool('translate'); break;
      case 'r': this.setTool('rotate'); break;
      case 's': this.setTool('scale'); break;
      case 'delete':
      case 'backspace':
        if (this.selectedElement) {
          this.deleteElement(this.selectedElement.id);
        }
        break;
      case 'd':
        if (event.shiftKey && this.selectedElement) {
          this.duplicateElement(this.selectedElement);
        }
        break;
    }
  }

  onResize() {
    const container = document.getElementById('canvas-container');
    this.camera.aspect = container.clientWidth / container.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(container.clientWidth, container.clientHeight);
  }

  generateId() {
    return `el_${Date.now()}_${this.idCounter++}`;
  }

  addElement(type) {
    const id = this.generateId();
    let element = null;
    
    switch (type) {
      case 'platform':
        element = this.createPlatform(id, { pos: [0, 5, 0], size: [10, 1, 10] });
        this.elements.platforms.push(element);
        break;
      case 'wall':
        element = this.createWall(id, { pos: [0, 2, 10], size: [1, 4, 6] });
        this.elements.walls.push(element);
        break;
      case 'tower':
        element = this.createTower(id, { pos: [20, 4, 20], size: [4, 8, 4] });
        this.elements.towers.push(element);
        break;
      case 'ramp':
        element = this.createRamp(id, { pos: [10, 2.5, 0], rot: [0, 0, -0.4], size: [8, 0.5, 4] });
        this.elements.ramps.push(element);
        break;
      case 'wallride':
        element = this.createWallride(id, { pos: [30, 5, 15], size: [1, 10, 20], stripe: true });
        this.elements.wallrides.push(element);
        break;
      case 'wallridePlatform':
        element = this.createWallridePlatform(id, { pos: [30, 9, 28], size: [8, 1, 6] });
        this.elements.wallridePlatforms.push(element);
        break;
      case 'pillar':
        element = this.createPillar(id, { pos: [15, 7, 40], size: [3, 14, 3], top: true, rings: 3 });
        this.elements.pillars.push(element);
        break;
      case 'light':
        element = this.createLight(id, { pos: [0, 20, 0], color: 0xffffff, intensity: 20, distance: 80 });
        this.elements.lights.push(element);
        break;
      case 'decoration':
        element = this.createDecoration(id, { pos: [15, 0.25, 15] });
        this.elements.decorations.push(element);
        break;
      case 'spawn':
        element = this.createSpawn(id, { x: 0, y: 2, z: 0 });
        this.elements.spawns.push(element);
        break;
      case 'jumpZone':
        element = this.createJumpZone(id, { x: 12, y: 0.5, z: 0, radius: 3, force: 25 });
        this.elements.jumpZones.push(element);
        break;
      case 'teleporter':
        element = this.createTeleporter(id, { id: `tp_${this.idCounter}`, x: 0, y: 0.5, z: -35, radius: 2, destX: 0, destY: 3.5, destZ: -100 });
        this.elements.teleporters.push(element);
        break;
      case 'healthPickup':
        element = this.createHealthPickup(id, { id: `health_${this.idCounter}`, x: 20, y: 1, z: 20, healAmount: 50, respawnTime: 15000 });
        this.elements.healthPickups.push(element);
        break;
      case 'monsterSpawn':
        element = this.createMonsterSpawn(id, { x: 35, z: 35 });
        this.elements.monsterSpawns.push(element);
        break;
      case 'shopZone':
        if (this.elements.shopZone) {
          this.scene.remove(this.elements.shopZone.mesh);
        }
        element = this.createShopZone(id, { x: 0, y: 2, z: -100, radius: 10 });
        this.elements.shopZone = element;
        break;
    }
    
    if (element) {
      this.scene.add(element.mesh);
      this.updateElementLists();
      this.updateElementCount();
      this.selectElement(id);
    }
  }

  createPlatform(id, data) {
    const geom = new THREE.BoxGeometry(...data.size);
    const mesh = new THREE.Mesh(geom, this.materials.platform.clone());
    mesh.position.set(...data.pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { elementId: id, type: 'platform' };
    return { id, type: 'platform', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createWall(id, data) {
    const geom = new THREE.BoxGeometry(...data.size);
    const mesh = new THREE.Mesh(geom, this.materials.wall.clone());
    mesh.position.set(...data.pos);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { elementId: id, type: 'wall' };
    return { id, type: 'wall', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createTower(id, data) {
    const group = new THREE.Group();
    
    const baseGeom = new THREE.BoxGeometry(...data.size);
    const baseMesh = new THREE.Mesh(baseGeom, this.materials.tower.clone());
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    group.add(baseMesh);
    
    const topGeom = new THREE.BoxGeometry(data.size[0] + 2, 1, data.size[2] + 2);
    const topMesh = new THREE.Mesh(topGeom, this.materials.tower.clone());
    topMesh.position.y = data.size[1] / 2 + 0.5;
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);
    
    group.position.set(...data.pos);
    group.userData = { elementId: id, type: 'tower' };
    
    return { id, type: 'tower', data: { ...data }, mesh: group, originalMaterial: this.materials.tower.clone() };
  }

  createRamp(id, data) {
    const geom = new THREE.BoxGeometry(...data.size);
    const mesh = new THREE.Mesh(geom, this.materials.ramp.clone());
    mesh.position.set(...data.pos);
    if (data.rot) mesh.rotation.set(...data.rot);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { elementId: id, type: 'ramp' };
    return { id, type: 'ramp', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createWallride(id, data) {
    const group = new THREE.Group();
    
    const geom = new THREE.BoxGeometry(...data.size);
    const mesh = new THREE.Mesh(geom, this.materials.wallride.clone());
    mesh.castShadow = true;
    group.add(mesh);
    
    if (data.stripe) {
      const stripeGeom = new THREE.BoxGeometry(data.size[0] + 0.1, 0.3, data.size[2]);
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00ffcc, emissiveIntensity: 0.8 });
      const stripe = new THREE.Mesh(stripeGeom, stripeMat);
      group.add(stripe);
    }
    
    if (data.multiStripe) {
      for (let i = 0; i < 4; i++) {
        const stripeGeom = new THREE.BoxGeometry(data.size[0] + 0.1, 0.2, data.size[2]);
        const stripeMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00ffcc, emissiveIntensity: 0.8 });
        const stripe = new THREE.Mesh(stripeGeom, stripeMat);
        stripe.position.y = -data.size[1] / 2 + (i + 1) * (data.size[1] / 5);
        group.add(stripe);
      }
    }
    
    group.position.set(...data.pos);
    group.userData = { elementId: id, type: 'wallride' };
    
    return { id, type: 'wallride', data: { ...data }, mesh: group, originalMaterial: this.materials.wallride.clone() };
  }

  createWallridePlatform(id, data) {
    const geom = new THREE.BoxGeometry(...data.size);
    const mesh = new THREE.Mesh(geom, this.materials.wallride.clone());
    mesh.position.set(...data.pos);
    mesh.castShadow = true;
    mesh.userData = { elementId: id, type: 'wallridePlatform' };
    return { id, type: 'wallridePlatform', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createPillar(id, data) {
    const group = new THREE.Group();
    
    const geom = new THREE.BoxGeometry(...data.size);
    const mesh = new THREE.Mesh(geom, this.materials.pillar.clone());
    mesh.castShadow = true;
    group.add(mesh);
    
    if (data.top) {
      const topGeom = new THREE.BoxGeometry(data.size[0] + 2, 0.5, data.size[2] + 2);
      const topMesh = new THREE.Mesh(topGeom, this.materials.pillar.clone());
      topMesh.position.y = data.size[1] / 2 + 0.25;
      topMesh.castShadow = true;
      group.add(topMesh);
    }
    
    if (data.rings) {
      const ringMat = new THREE.MeshStandardMaterial({ color: 0x00ffcc, emissive: 0x00ffcc, emissiveIntensity: 0.8 });
      for (let i = 0; i < data.rings; i++) {
        const ringGeom = new THREE.BoxGeometry(data.size[0] + 0.2, 0.2, data.size[2] + 0.2);
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.position.y = -data.size[1] / 2 + 3 + i * 4;
        group.add(ring);
      }
    }
    
    group.position.set(...data.pos);
    group.userData = { elementId: id, type: 'pillar' };
    
    return { id, type: 'pillar', data: { ...data }, mesh: group, originalMaterial: this.materials.pillar.clone() };
  }

  createLight(id, data) {
    const group = new THREE.Group();
    
    const sphereGeom = new THREE.SphereGeometry(1, 16, 16);
    const sphereMat = new THREE.MeshBasicMaterial({ color: data.color });
    const sphere = new THREE.Mesh(sphereGeom, sphereMat);
    group.add(sphere);
    
    const light = new THREE.PointLight(data.color, data.intensity, data.distance);
    group.add(light);
    
    const helper = new THREE.PointLightHelper(light, 2);
    group.add(helper);
    
    group.position.set(...data.pos);
    group.userData = { elementId: id, type: 'light', light };
    
    return { id, type: 'light', data: { ...data }, mesh: group, originalMaterial: sphereMat, light };
  }

  createDecoration(id, data) {
    const geom = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const mesh = new THREE.Mesh(geom, this.materials.decoration.clone());
    mesh.position.set(...data.pos);
    mesh.userData = { elementId: id, type: 'decoration' };
    return { id, type: 'decoration', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createSpawn(id, data) {
    const group = new THREE.Group();
    
    const mat = data.team === 'red' ? this.materials.spawnRed.clone() :
                data.team === 'blue' ? this.materials.spawnBlue.clone() :
                this.materials.spawn.clone();
    
    const baseGeom = new THREE.CylinderGeometry(1, 1, 0.2, 16);
    const base = new THREE.Mesh(baseGeom, mat);
    group.add(base);
    
    const arrowGeom = new THREE.ConeGeometry(0.4, 1.5, 8);
    const arrow = new THREE.Mesh(arrowGeom, mat);
    arrow.position.y = 1;
    arrow.rotation.x = Math.PI;
    group.add(arrow);
    
    group.position.set(data.x, data.y, data.z);
    if (data.rotY) group.rotation.y = data.rotY;
    group.userData = { elementId: id, type: 'spawn' };
    
    return { id, type: 'spawn', data: { ...data }, mesh: group, originalMaterial: mat };
  }

  createJumpZone(id, data) {
    const geom = new THREE.CylinderGeometry(data.radius, data.radius, 0.3, 16);
    const mesh = new THREE.Mesh(geom, this.materials.jumpZone.clone());
    mesh.position.set(data.x, data.y, data.z);
    mesh.userData = { elementId: id, type: 'jumpZone' };
    return { id, type: 'jumpZone', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createTeleporter(id, data) {
    const group = new THREE.Group();
    
    const padGeom = new THREE.CylinderGeometry(data.radius, data.radius, 0.3, 16);
    const pad = new THREE.Mesh(padGeom, this.materials.teleporter.clone());
    group.add(pad);
    
    const portalGeom = new THREE.CylinderGeometry(data.radius * 0.8, data.radius * 0.8, 3, 16, 1, true);
    const portalMat = new THREE.MeshBasicMaterial({ color: 0x44ffaa, transparent: true, opacity: 0.15, side: THREE.DoubleSide });
    const portal = new THREE.Mesh(portalGeom, portalMat);
    portal.position.y = 1.5;
    group.add(portal);
    
    group.position.set(data.x, data.y, data.z);
    group.userData = { elementId: id, type: 'teleporter' };
    
    return { id, type: 'teleporter', data: { ...data }, mesh: group, originalMaterial: this.materials.teleporter.clone() };
  }

  createHealthPickup(id, data) {
    const group = new THREE.Group();
    
    const crossMat = this.materials.healthPickup.clone();
    
    const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.3, 0.3), crossMat);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 0.3), crossMat);
    group.add(bar1, bar2);
    
    group.position.set(data.x, data.y, data.z);
    group.userData = { elementId: id, type: 'healthPickup' };
    
    return { id, type: 'healthPickup', data: { ...data }, mesh: group, originalMaterial: crossMat };
  }

  createMonsterSpawn(id, data) {
    const geom = new THREE.OctahedronGeometry(1, 0);
    const mesh = new THREE.Mesh(geom, this.materials.monsterSpawn.clone());
    mesh.position.set(data.x, 1, data.z);
    mesh.userData = { elementId: id, type: 'monsterSpawn' };
    return { id, type: 'monsterSpawn', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  createShopZone(id, data) {
    const geom = new THREE.CylinderGeometry(data.radius, data.radius, 0.5, 32);
    const mesh = new THREE.Mesh(geom, this.materials.shopZone.clone());
    mesh.position.set(data.x, data.y, data.z);
    mesh.userData = { elementId: id, type: 'shopZone' };
    return { id, type: 'shopZone', data: { ...data }, mesh, originalMaterial: mesh.material };
  }

  selectElement(id) {
    this.deselectElement();
    
    let element = null;
    for (const [key, arr] of Object.entries(this.elements)) {
      if (Array.isArray(arr)) {
        element = arr.find(el => el.id === id);
        if (element) break;
      } else if (arr && arr.id === id) {
        element = arr;
        break;
      }
    }
    
    if (!element) return;
    
    this.selectedElement = element;
    
    if (element.mesh.children.length > 0) {
      element.mesh.traverse(child => {
        if (child.isMesh) {
          child.userData.savedMaterial = child.material;
          child.material = this.materials.selected.clone();
        }
      });
    } else if (element.mesh.isMesh) {
      element.mesh.userData.savedMaterial = element.mesh.material;
      element.mesh.material = this.materials.selected.clone();
    }
    
    if (this.currentTool !== 'select') {
      this.transformControls.attach(element.mesh);
      this.transformControls.setMode(this.currentTool === 'translate' ? 'translate' : 
                                       this.currentTool === 'rotate' ? 'rotate' : 'scale');
    }
    
    document.querySelectorAll('.element-item').forEach(item => {
      item.classList.toggle('selected', item.dataset.id === id);
    });
    
    document.getElementById('selected-info').textContent = `${element.type} (${id.slice(-8)})`;
    this.showPropertyEditor(element);
  }

  deselectElement() {
    if (!this.selectedElement) return;
    
    const el = this.selectedElement;
    
    if (el.mesh.children.length > 0) {
      el.mesh.traverse(child => {
        if (child.isMesh && child.userData.savedMaterial) {
          child.material = child.userData.savedMaterial;
          delete child.userData.savedMaterial;
        }
      });
    } else if (el.mesh.isMesh && el.mesh.userData.savedMaterial) {
      el.mesh.material = el.mesh.userData.savedMaterial;
      delete el.mesh.userData.savedMaterial;
    }
    
    this.transformControls.detach();
    this.selectedElement = null;
    
    document.querySelectorAll('.element-item').forEach(item => item.classList.remove('selected'));
    document.getElementById('selected-info').textContent = 'None';
    document.getElementById('property-editor').style.display = 'none';
  }

  deleteElement(id) {
    for (const [key, arr] of Object.entries(this.elements)) {
      if (Array.isArray(arr)) {
        const idx = arr.findIndex(el => el.id === id);
        if (idx !== -1) {
          this.scene.remove(arr[idx].mesh);
          arr.splice(idx, 1);
          break;
        }
      } else if (arr && arr.id === id) {
        this.scene.remove(arr.mesh);
        this.elements[key] = null;
        break;
      }
    }
    
    this.deselectElement();
    this.updateElementLists();
    this.updateElementCount();
  }

  duplicateElement(element) {
    const newId = this.generateId();
    const newData = JSON.parse(JSON.stringify(element.data));
    
    if (newData.pos) {
      newData.pos[0] += 5;
      newData.pos[2] += 5;
    } else if (newData.x !== undefined) {
      newData.x += 5;
      newData.z += 5;
    }
    
    let newElement = null;
    
    switch (element.type) {
      case 'platform': newElement = this.createPlatform(newId, newData); this.elements.platforms.push(newElement); break;
      case 'wall': newElement = this.createWall(newId, newData); this.elements.walls.push(newElement); break;
      case 'tower': newElement = this.createTower(newId, newData); this.elements.towers.push(newElement); break;
      case 'ramp': newElement = this.createRamp(newId, newData); this.elements.ramps.push(newElement); break;
      case 'wallride': newElement = this.createWallride(newId, newData); this.elements.wallrides.push(newElement); break;
      case 'wallridePlatform': newElement = this.createWallridePlatform(newId, newData); this.elements.wallridePlatforms.push(newElement); break;
      case 'pillar': newElement = this.createPillar(newId, newData); this.elements.pillars.push(newElement); break;
      case 'light': newElement = this.createLight(newId, newData); this.elements.lights.push(newElement); break;
      case 'decoration': newElement = this.createDecoration(newId, newData); this.elements.decorations.push(newElement); break;
      case 'spawn': newElement = this.createSpawn(newId, newData); this.elements.spawns.push(newElement); break;
      case 'jumpZone': newElement = this.createJumpZone(newId, newData); this.elements.jumpZones.push(newElement); break;
      case 'teleporter': newElement = this.createTeleporter(newId, newData); this.elements.teleporters.push(newElement); break;
      case 'healthPickup': newElement = this.createHealthPickup(newId, newData); this.elements.healthPickups.push(newElement); break;
      case 'monsterSpawn': newElement = this.createMonsterSpawn(newId, newData); this.elements.monsterSpawns.push(newElement); break;
    }
    
    if (newElement) {
      this.scene.add(newElement.mesh);
      this.updateElementLists();
      this.updateElementCount();
      this.selectElement(newId);
    }
  }

  syncElementData() {
    if (!this.selectedElement) return;
    
    const el = this.selectedElement;
    const pos = el.mesh.position;
    const rot = el.mesh.rotation;
    const scale = el.mesh.scale;
    
    if (el.data.pos) {
      el.data.pos = [pos.x, pos.y, pos.z];
    } else if (el.data.x !== undefined) {
      el.data.x = pos.x;
      el.data.y = pos.y !== undefined ? pos.y : el.data.y;
      el.data.z = pos.z;
    }
    
    if (el.data.rot) {
      el.data.rot = [rot.x, rot.y, rot.z];
    } else if (el.data.rotY !== undefined) {
      el.data.rotY = rot.y;
    }
    
    if (el.data.size && el.type !== 'tower' && el.type !== 'pillar') {
      const baseSize = el.mesh.geometry?.parameters;
      if (baseSize) {
        el.data.size = [baseSize.width * scale.x, baseSize.height * scale.y, baseSize.depth * scale.z];
      }
    }
  }

  showPropertyEditor(element) {
    const editor = document.getElementById('property-editor');
    const fields = document.getElementById('property-fields');
    editor.style.display = 'block';
    
    let html = '';
    const d = element.data;
    
    switch (element.type) {
      case 'platform':
      case 'wall':
      case 'wallridePlatform':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="0.5"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Width</label><input type="number" data-prop="size.0" value="${d.size[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Height</label><input type="number" data-prop="size.1" value="${d.size[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Depth</label><input type="number" data-prop="size.2" value="${d.size[2]}" step="0.5"></div>
          </div>`;
        break;
      
      case 'tower':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="0.5"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Width</label><input type="number" data-prop="size.0" value="${d.size[0]}" step="1"></div>
            <div class="form-group"><label class="form-label">Height</label><input type="number" data-prop="size.1" value="${d.size[1]}" step="1"></div>
            <div class="form-group"><label class="form-label">Depth</label><input type="number" data-prop="size.2" value="${d.size[2]}" step="1"></div>
          </div>`;
        break;
      
      case 'ramp':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="0.5"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Rot X</label><input type="number" data-prop="rot.0" value="${d.rot[0]}" step="0.1"></div>
            <div class="form-group"><label class="form-label">Rot Y</label><input type="number" data-prop="rot.1" value="${d.rot[1]}" step="0.1"></div>
            <div class="form-group"><label class="form-label">Rot Z</label><input type="number" data-prop="rot.2" value="${d.rot[2]}" step="0.1"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Width</label><input type="number" data-prop="size.0" value="${d.size[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Height</label><input type="number" data-prop="size.1" value="${d.size[1]}" step="0.1"></div>
            <div class="form-group"><label class="form-label">Depth</label><input type="number" data-prop="size.2" value="${d.size[2]}" step="0.5"></div>
          </div>`;
        break;
      
      case 'wallride':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="0.5"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Width</label><input type="number" data-prop="size.0" value="${d.size[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Height</label><input type="number" data-prop="size.1" value="${d.size[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Depth</label><input type="number" data-prop="size.2" value="${d.size[2]}" step="0.5"></div>
          </div>
          <div class="checkbox-group"><input type="checkbox" data-prop="stripe" ${d.stripe ? 'checked' : ''}><label>Stripe</label></div>
          <div class="checkbox-group"><input type="checkbox" data-prop="multiStripe" ${d.multiStripe ? 'checked' : ''}><label>Multi-Stripe</label></div>
          <div class="checkbox-group"><input type="checkbox" data-prop="arrow" ${d.arrow ? 'checked' : ''}><label>Arrow</label></div>
          <div class="checkbox-group"><input type="checkbox" data-prop="topAccent" ${d.topAccent ? 'checked' : ''}><label>Top Accent</label></div>
          <div class="form-group"><label class="form-label">Label</label><input type="text" data-prop="label" value="${d.label || ''}"></div>`;
        break;
      
      case 'pillar':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="0.5"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Width</label><input type="number" data-prop="size.0" value="${d.size[0]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Height</label><input type="number" data-prop="size.1" value="${d.size[1]}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Depth</label><input type="number" data-prop="size.2" value="${d.size[2]}" step="0.5"></div>
          </div>
          <div class="checkbox-group"><input type="checkbox" data-prop="top" ${d.top ? 'checked' : ''}><label>Has Top Platform</label></div>
          <div class="form-group"><label class="form-label">Rings</label><input type="number" data-prop="rings" value="${d.rings || 0}" min="0" max="10"></div>`;
        break;
      
      case 'light':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="1"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="1"></div>
          </div>
          <div class="form-group"><label class="form-label">Color</label><input type="color" data-prop="color" value="#${d.color.toString(16).padStart(6, '0')}"></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Intensity</label><input type="number" data-prop="intensity" value="${d.intensity}" step="1" min="1"></div>
            <div class="form-group"><label class="form-label">Distance</label><input type="number" data-prop="distance" value="${d.distance}" step="10" min="10"></div>
          </div>`;
        break;
      
      case 'decoration':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="pos.0" value="${d.pos[0]}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="pos.1" value="${d.pos[1]}" step="0.25"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="pos.2" value="${d.pos[2]}" step="1"></div>
          </div>`;
        break;
      
      case 'spawn':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="x" value="${d.x}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="y" value="${d.y}" step="1"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="z" value="${d.z}" step="1"></div>
          </div>
          <div class="form-group">
            <label class="form-label">Team</label>
            <select data-prop="team">
              <option value="" ${!d.team ? 'selected' : ''}>None (FFA)</option>
              <option value="red" ${d.team === 'red' ? 'selected' : ''}>Red</option>
              <option value="blue" ${d.team === 'blue' ? 'selected' : ''}>Blue</option>
            </select>
          </div>
          <div class="form-group"><label class="form-label">Rotation Y</label><input type="number" data-prop="rotY" value="${d.rotY || 0}" step="0.1"></div>`;
        break;
      
      case 'jumpZone':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="x" value="${d.x}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="y" value="${d.y}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="z" value="${d.z}" step="1"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Radius</label><input type="number" data-prop="radius" value="${d.radius}" step="0.5" min="1"></div>
            <div class="form-group"><label class="form-label">Force</label><input type="number" data-prop="force" value="${d.force}" step="1" min="10" max="50"></div>
          </div>`;
        break;
      
      case 'teleporter':
        html = `
          <div class="form-group"><label class="form-label">ID</label><input type="text" data-prop="id" value="${d.id}"></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="x" value="${d.x}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="y" value="${d.y}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="z" value="${d.z}" step="1"></div>
          </div>
          <div class="form-group"><label class="form-label">Radius</label><input type="number" data-prop="radius" value="${d.radius}" step="0.5" min="1"></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Dest X</label><input type="number" data-prop="destX" value="${d.destX}" step="1"></div>
            <div class="form-group"><label class="form-label">Dest Y</label><input type="number" data-prop="destY" value="${d.destY}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Dest Z</label><input type="number" data-prop="destZ" value="${d.destZ}" step="1"></div>
          </div>`;
        break;
      
      case 'healthPickup':
        html = `
          <div class="form-group"><label class="form-label">ID</label><input type="text" data-prop="id" value="${d.id}"></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="x" value="${d.x}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="y" value="${d.y}" step="0.5"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="z" value="${d.z}" step="1"></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Heal Amount</label><input type="number" data-prop="healAmount" value="${d.healAmount}" step="5" min="5"></div>
            <div class="form-group"><label class="form-label">Respawn (ms)</label><input type="number" data-prop="respawnTime" value="${d.respawnTime}" step="1000" min="5000"></div>
          </div>`;
        break;
      
      case 'monsterSpawn':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="x" value="${d.x}" step="1"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="z" value="${d.z}" step="1"></div>
          </div>`;
        break;
      
      case 'shopZone':
        html = `
          <div class="form-row">
            <div class="form-group"><label class="form-label">X</label><input type="number" data-prop="x" value="${d.x}" step="1"></div>
            <div class="form-group"><label class="form-label">Y</label><input type="number" data-prop="y" value="${d.y}" step="1"></div>
            <div class="form-group"><label class="form-label">Z</label><input type="number" data-prop="z" value="${d.z}" step="1"></div>
          </div>
          <div class="form-group"><label class="form-label">Radius</label><input type="number" data-prop="radius" value="${d.radius}" step="1" min="5"></div>`;
        break;
    }
    
    fields.innerHTML = html;
    
    fields.querySelectorAll('input, select').forEach(input => {
      input.addEventListener('change', (e) => this.onPropertyChange(e, element));
    });
  }

  onPropertyChange(event, element) {
    const prop = event.target.dataset.prop;
    let value = event.target.type === 'checkbox' ? event.target.checked :
                event.target.type === 'number' ? parseFloat(event.target.value) :
                event.target.type === 'color' ? parseInt(event.target.value.replace('#', ''), 16) :
                event.target.value;
    
    if (prop.includes('.')) {
      const [arr, idx] = prop.split('.');
      element.data[arr][parseInt(idx)] = value;
    } else {
      element.data[prop] = value;
    }
    
    this.rebuildElement(element);
  }

  rebuildElement(element) {
    const pos = element.mesh.position.clone();
    this.scene.remove(element.mesh);
    
    let newElement = null;
    const id = element.id;
    const data = element.data;
    
    switch (element.type) {
      case 'platform': newElement = this.createPlatform(id, data); break;
      case 'wall': newElement = this.createWall(id, data); break;
      case 'tower': newElement = this.createTower(id, data); break;
      case 'ramp': newElement = this.createRamp(id, data); break;
      case 'wallride': newElement = this.createWallride(id, data); break;
      case 'wallridePlatform': newElement = this.createWallridePlatform(id, data); break;
      case 'pillar': newElement = this.createPillar(id, data); break;
      case 'light': newElement = this.createLight(id, data); break;
      case 'decoration': newElement = this.createDecoration(id, data); break;
      case 'spawn': newElement = this.createSpawn(id, data); break;
      case 'jumpZone': newElement = this.createJumpZone(id, data); break;
      case 'teleporter': newElement = this.createTeleporter(id, data); break;
      case 'healthPickup': newElement = this.createHealthPickup(id, data); break;
      case 'monsterSpawn': newElement = this.createMonsterSpawn(id, data); break;
      case 'shopZone': newElement = this.createShopZone(id, data); break;
    }
    
    if (!newElement) return;
    
    this.scene.add(newElement.mesh);
    
    for (const [key, arr] of Object.entries(this.elements)) {
      if (Array.isArray(arr)) {
        const idx = arr.findIndex(el => el.id === id);
        if (idx !== -1) {
          arr[idx] = newElement;
          break;
        }
      } else if (arr && arr.id === id) {
        this.elements[key] = newElement;
        break;
      }
    }
    
    this.selectedElement = newElement;
    
    newElement.mesh.traverse(child => {
      if (child.isMesh) {
        child.userData.savedMaterial = child.material;
        child.material = this.materials.selected.clone();
      }
    });
    
    if (this.currentTool !== 'select') {
      this.transformControls.attach(newElement.mesh);
    }
  }

  updatePropertyEditor() {
    if (!this.selectedElement) return;
    
    const fields = document.getElementById('property-fields');
    const d = this.selectedElement.data;
    const pos = this.selectedElement.mesh.position;
    const rot = this.selectedElement.mesh.rotation;
    
    if (d.pos) {
      d.pos = [pos.x, pos.y, pos.z];
    } else if (d.x !== undefined) {
      d.x = pos.x;
      if (d.y !== undefined) d.y = pos.y;
      d.z = pos.z;
    }
    
    if (d.rot) {
      d.rot = [rot.x, rot.y, rot.z];
    }
    
    fields.querySelectorAll('input[data-prop]').forEach(input => {
      const prop = input.dataset.prop;
      let value;
      
      if (prop.includes('.')) {
        const [arr, idx] = prop.split('.');
        value = d[arr][parseInt(idx)];
      } else {
        value = d[prop];
      }
      
      if (input.type === 'checkbox') {
        input.checked = !!value;
      } else if (input.type === 'color') {
        input.value = '#' + value.toString(16).padStart(6, '0');
      } else {
        input.value = typeof value === 'number' ? value.toFixed(2) : value;
      }
    });
  }

  updateElementLists() {
    const lists = {
      platforms: 'list-platforms',
      walls: 'list-walls',
      towers: 'list-towers',
      ramps: 'list-ramps',
      wallrides: 'list-wallrides',
      wallridePlatforms: 'list-wallridePlatforms',
      pillars: 'list-pillars',
      lights: 'list-lights',
      decorations: 'list-decorations',
      spawns: 'list-spawns',
      jumpZones: 'list-jumpZones',
      teleporters: 'list-teleporters',
      healthPickups: 'list-healthPickups',
      monsterSpawns: 'list-monsterSpawns'
    };
    
    for (const [key, listId] of Object.entries(lists)) {
      const listEl = document.getElementById(listId);
      if (!listEl) continue;
      
      const arr = this.elements[key];
      if (!arr || arr.length === 0) {
        listEl.innerHTML = '<div class="empty-state">No elements</div>';
        continue;
      }
      
      listEl.innerHTML = arr.map(el => {
        let info = '';
        if (el.data.pos) info = `${el.data.pos[0].toFixed(0)}, ${el.data.pos[1].toFixed(0)}, ${el.data.pos[2].toFixed(0)}`;
        else if (el.data.x !== undefined) info = `${el.data.x.toFixed(0)}, ${el.data.z.toFixed(0)}`;
        
        let badge = '';
        if (el.data.team === 'red') badge = '<span class="badge badge-red">RED</span>';
        else if (el.data.team === 'blue') badge = '<span class="badge badge-blue">BLUE</span>';
        
        return `
          <div class="element-item ${this.selectedElement?.id === el.id ? 'selected' : ''}" data-id="${el.id}">
            <span class="element-info">${el.id.slice(-8)} (${info})${badge}</span>
            <div class="element-actions">
              <button class="icon-btn" data-action="focus" data-id="${el.id}" title="Focus">O</button>
              <button class="icon-btn delete" data-action="delete" data-id="${el.id}" title="Delete">X</button>
            </div>
          </div>`;
      }).join('');
      
      listEl.querySelectorAll('.element-item').forEach(item => {
        item.addEventListener('click', (e) => {
          if (e.target.closest('.icon-btn')) return;
          this.selectElement(item.dataset.id);
        });
      });
      
      listEl.querySelectorAll('[data-action="delete"]').forEach(btn => {
        btn.addEventListener('click', () => this.deleteElement(btn.dataset.id));
      });
      
      listEl.querySelectorAll('[data-action="focus"]').forEach(btn => {
        btn.addEventListener('click', () => this.focusElement(btn.dataset.id));
      });
    }
    
    const shopList = document.getElementById('list-shopZone');
    if (shopList) {
      if (this.elements.shopZone) {
        const el = this.elements.shopZone;
        const d = el.data;
        shopList.innerHTML = `
          <div class="element-item ${this.selectedElement?.id === el.id ? 'selected' : ''}" data-id="${el.id}">
            <span class="element-info">${d.x.toFixed(0)}, ${d.y.toFixed(0)}, ${d.z.toFixed(0)} (r=${d.radius})</span>
            <div class="element-actions">
              <button class="icon-btn" data-action="focus" data-id="${el.id}" title="Focus">O</button>
              <button class="icon-btn delete" data-action="delete" data-id="${el.id}" title="Delete">X</button>
            </div>
          </div>`;
        
        shopList.querySelector('.element-item').addEventListener('click', (e) => {
          if (e.target.closest('.icon-btn')) return;
          this.selectElement(el.id);
        });
        
        shopList.querySelector('[data-action="delete"]').addEventListener('click', () => this.deleteElement(el.id));
        shopList.querySelector('[data-action="focus"]').addEventListener('click', () => this.focusElement(el.id));
      } else {
        shopList.innerHTML = '<div class="empty-state">Not set</div>';
      }
    }
  }

  focusElement(id) {
    this.selectElement(id);
    if (!this.selectedElement) return;
    
    const pos = this.selectedElement.mesh.position;
    this.controls.target.set(pos.x, pos.y, pos.z);
    
    const offset = new THREE.Vector3(20, 15, 20);
    this.camera.position.copy(pos).add(offset);
  }

  updateElementCount() {
    let count = 0;
    for (const arr of Object.values(this.elements)) {
      if (Array.isArray(arr)) count += arr.length;
      else if (arr) count++;
    }
    document.getElementById('element-count').textContent = count;
  }

  showExport() {
    const mapData = this.exportMapData();
    const constants = this.exportConstants();
    
    document.getElementById('export-mapdata').value = mapData;
    document.getElementById('export-constants').value = constants;
    document.getElementById('modal-export').classList.add('active');
  }

  exportMapData() {
    const map = {
      name: this.mapSettings.displayName,
      ground: { 
        size: [this.mapSettings.ground.sizeX, 1, this.mapSettings.ground.sizeZ], 
        color: this.mapSettings.ground.color 
      },
      platforms: this.elements.platforms.map(el => ({ pos: el.data.pos, size: el.data.size })),
      walls: this.elements.walls.map(el => ({ pos: el.data.pos, size: el.data.size })),
      towers: this.elements.towers.map(el => ({ pos: el.data.pos, size: el.data.size })),
      ramps: this.elements.ramps.map(el => {
        const d = { pos: el.data.pos, size: el.data.size };
        if (el.data.rot && (el.data.rot[0] !== 0 || el.data.rot[1] !== 0 || el.data.rot[2] !== 0)) {
          d.rot = el.data.rot;
        }
        return d;
      }),
      wallrides: this.elements.wallrides.map(el => {
        const d = { pos: el.data.pos, size: el.data.size };
        if (el.data.stripe) d.stripe = true;
        if (el.data.multiStripe) d.multiStripe = true;
        if (el.data.arrow) d.arrow = true;
        if (el.data.topAccent) d.topAccent = true;
        if (el.data.label) d.label = el.data.label;
        return d;
      }),
      wallridePlatforms: this.elements.wallridePlatforms.map(el => ({ pos: el.data.pos, size: el.data.size })),
      pillars: this.elements.pillars.map(el => {
        const d = { pos: el.data.pos, size: el.data.size };
        if (el.data.top) d.top = true;
        if (el.data.rings) d.rings = el.data.rings;
        return d;
      }),
      decorations: {
        positions: this.elements.decorations.map(el => el.data.pos),
        lights: this.elements.lights.map(el => ({
          pos: el.data.pos,
          color: el.data.color,
          intensity: el.data.intensity,
          distance: el.data.distance
        }))
      }
    };
    
    if (this.mapSettings.mode) {
      map.mode = this.mapSettings.mode;
    }
    
    return `${this.mapSettings.name}: ${JSON.stringify(map, null, 2)}`;
  }

  exportConstants() {
    const data = {
      SPAWN_POINTS: this.elements.spawns.map(el => {
        const sp = { x: el.data.x, y: el.data.y, z: el.data.z };
        if (el.data.team) sp.team = el.data.team;
        if (el.data.rotY) sp.rotY = el.data.rotY;
        return sp;
      }),
      JUMP_ZONES: this.elements.jumpZones.map(el => ({
        x: el.data.x, y: el.data.y, z: el.data.z,
        radius: el.data.radius, force: el.data.force
      })),
      SHOP_ZONE: this.elements.shopZone ? {
        x: this.elements.shopZone.data.x,
        y: this.elements.shopZone.data.y,
        z: this.elements.shopZone.data.z,
        radius: this.elements.shopZone.data.radius
      } : null,
      TELEPORTERS: this.elements.teleporters.map(el => ({
        id: el.data.id,
        x: el.data.x, y: el.data.y, z: el.data.z,
        radius: el.data.radius,
        destX: el.data.destX, destY: el.data.destY, destZ: el.data.destZ
      })),
      HEALTH_PICKUPS: this.elements.healthPickups.map(el => ({
        id: el.data.id,
        x: el.data.x, y: el.data.y, z: el.data.z,
        healAmount: el.data.healAmount,
        respawnTime: el.data.respawnTime
      })),
      MONSTER_SPAWNS: this.elements.monsterSpawns.map(el => ({
        x: el.data.x, z: el.data.z
      }))
    };
    
    return `${this.mapSettings.name}: ${JSON.stringify(data, null, 2)}`;
  }

  exportAsZip() {
    const mapData = this.getMapDataObject();
    const gameplayData = this.getGameplayDataObject();
    
    const fullMapData = {
      id: this.mapSettings.name,
      name: this.mapSettings.displayName,
      version: '1.0',
      author: 'Map Editor',
      description: `Custom map: ${this.mapSettings.displayName}`,
      mode: this.mapSettings.mode || 'deathmatch',
      map: mapData,
      gameplay: gameplayData
    };
    
    const zip = new JSZip();
    zip.file('map.json', JSON.stringify(fullMapData, null, 2));
    
    const readme = `# ${this.mapSettings.displayName}

Custom map for MMOFPS

## Installation
1. Extract this ZIP file
2. Place the map.json file in the /public/maps folder
3. Restart the game or refresh the browser

## Map Info
- ID: ${this.mapSettings.name}
- Mode: ${this.mapSettings.mode || 'Deathmatch'}
- Ground Size: ${this.mapSettings.ground.sizeX}x${this.mapSettings.ground.sizeZ}
`;
    zip.file('README.txt', readme);
    
    zip.generateAsync({ type: 'blob' }).then(blob => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.mapSettings.name}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  getMapDataObject() {
    const map = {
      name: this.mapSettings.displayName,
      ground: { 
        size: [this.mapSettings.ground.sizeX, 1, this.mapSettings.ground.sizeZ], 
        color: this.mapSettings.ground.color 
      },
      platforms: this.elements.platforms.map(el => ({ pos: el.data.pos, size: el.data.size })),
      walls: this.elements.walls.map(el => ({ pos: el.data.pos, size: el.data.size })),
      towers: this.elements.towers.map(el => ({ pos: el.data.pos, size: el.data.size })),
      ramps: this.elements.ramps.map(el => {
        const d = { pos: el.data.pos, size: el.data.size };
        if (el.data.rot && (el.data.rot[0] !== 0 || el.data.rot[1] !== 0 || el.data.rot[2] !== 0)) {
          d.rot = el.data.rot;
        }
        return d;
      }),
      wallrides: this.elements.wallrides.map(el => {
        const d = { pos: el.data.pos, size: el.data.size };
        if (el.data.stripe) d.stripe = true;
        if (el.data.multiStripe) d.multiStripe = true;
        if (el.data.arrow) d.arrow = true;
        if (el.data.topAccent) d.topAccent = true;
        if (el.data.label) d.label = el.data.label;
        return d;
      }),
      wallridePlatforms: this.elements.wallridePlatforms.map(el => ({ pos: el.data.pos, size: el.data.size })),
      pillars: this.elements.pillars.map(el => {
        const d = { pos: el.data.pos, size: el.data.size };
        if (el.data.top) d.top = true;
        if (el.data.rings) d.rings = el.data.rings;
        return d;
      }),
      decorations: {
        positions: this.elements.decorations.map(el => el.data.pos),
        lights: this.elements.lights.map(el => ({
          pos: el.data.pos,
          color: el.data.color,
          intensity: el.data.intensity,
          distance: el.data.distance
        }))
      }
    };
    
    if (this.mapSettings.mode) {
      map.mode = this.mapSettings.mode;
    }
    
    return map;
  }

  getGameplayDataObject() {
    return {
      SPAWN_POINTS: this.elements.spawns.map(el => {
        const sp = { x: el.data.x, y: el.data.y, z: el.data.z };
        if (el.data.team) sp.team = el.data.team;
        if (el.data.rotY) sp.rotY = el.data.rotY;
        return sp;
      }),
      JUMP_ZONES: this.elements.jumpZones.map(el => ({
        x: el.data.x, y: el.data.y, z: el.data.z,
        radius: el.data.radius, force: el.data.force
      })),
      SHOP_ZONE: this.elements.shopZone ? {
        x: this.elements.shopZone.data.x,
        y: this.elements.shopZone.data.y,
        z: this.elements.shopZone.data.z,
        radius: this.elements.shopZone.data.radius
      } : null,
      TELEPORTERS: this.elements.teleporters.map(el => ({
        id: el.data.id,
        x: el.data.x, y: el.data.y, z: el.data.z,
        radius: el.data.radius,
        destX: el.data.destX, destY: el.data.destY, destZ: el.data.destZ
      })),
      HEALTH_PICKUPS: this.elements.healthPickups.map(el => ({
        id: el.data.id,
        x: el.data.x, y: el.data.y, z: el.data.z,
        healAmount: el.data.healAmount,
        respawnTime: el.data.respawnTime
      })),
      MONSTER_SPAWNS: this.elements.monsterSpawns.map(el => ({
        x: el.data.x, z: el.data.z
      }))
    };
  }

  showImport() {
    document.getElementById('import-mapdata').value = '';
    document.getElementById('import-constants').value = '';
    document.getElementById('modal-import').classList.add('active');
  }

  clearAll() {
    if (!confirm('Clear all elements?')) return;
    
    for (const [key, arr] of Object.entries(this.elements)) {
      if (Array.isArray(arr)) {
        arr.forEach(el => this.scene.remove(el.mesh));
        this.elements[key] = [];
      } else if (arr) {
        this.scene.remove(arr.mesh);
        this.elements[key] = null;
      }
    }
    
    this.deselectElement();
    this.updateElementLists();
    this.updateElementCount();
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}

const editor = new MapEditor();

window.closeModal = (id) => {
  document.getElementById(id).classList.remove('active');
};

window.copyExport = (type) => {
  const textarea = document.getElementById(type === 'mapdata' ? 'export-mapdata' : 'export-constants');
  navigator.clipboard.writeText(textarea.value);
  alert('Copied to clipboard!');
};

window.doImport = () => {
  const mapDataStr = document.getElementById('import-mapdata').value.trim();
  const constantsStr = document.getElementById('import-constants').value.trim();
  
  if (!mapDataStr && !constantsStr) {
    alert('Please paste at least one data source.');
    return;
  }
  
  try {
    if (mapDataStr) {
      let json = mapDataStr;
      if (json.includes(':')) {
        json = json.substring(json.indexOf(':') + 1).trim();
      }
      const mapData = JSON.parse(json);
      importMapData(mapData);
    }
    
    if (constantsStr) {
      let json = constantsStr;
      if (json.includes(':')) {
        json = json.substring(json.indexOf(':') + 1).trim();
      }
      const constants = JSON.parse(json);
      importConstants(constants);
    }
    
    editor.updateElementLists();
    editor.updateElementCount();
    closeModal('modal-import');
    
  } catch (e) {
    alert('Parse error: ' + e.message);
  }
};

function importMapData(data) {
  if (data.name) {
    editor.mapSettings.displayName = data.name;
    document.getElementById('map-display-name').value = data.name;
  }
  
  if (data.mode) {
    editor.mapSettings.mode = data.mode;
    document.getElementById('map-mode').value = data.mode;
  }
  
  if (data.ground) {
    editor.mapSettings.ground.sizeX = data.ground.size[0];
    editor.mapSettings.ground.sizeZ = data.ground.size[2];
    editor.mapSettings.ground.color = data.ground.color;
    document.getElementById('ground-size-x').value = data.ground.size[0];
    document.getElementById('ground-size-z').value = data.ground.size[2];
    document.getElementById('ground-color').value = '#' + data.ground.color.toString(16).padStart(6, '0');
    editor.createGround();
    editor.createGrid();
  }
  
  if (data.platforms) {
    data.platforms.forEach(p => {
      const el = editor.createPlatform(editor.generateId(), p);
      editor.elements.platforms.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.walls) {
    data.walls.forEach(w => {
      const el = editor.createWall(editor.generateId(), w);
      editor.elements.walls.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.towers) {
    data.towers.forEach(t => {
      const el = editor.createTower(editor.generateId(), t);
      editor.elements.towers.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.ramps) {
    data.ramps.forEach(r => {
      if (!r.rot) r.rot = [0, 0, 0];
      const el = editor.createRamp(editor.generateId(), r);
      editor.elements.ramps.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.wallrides) {
    data.wallrides.forEach(w => {
      const el = editor.createWallride(editor.generateId(), w);
      editor.elements.wallrides.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.wallridePlatforms) {
    data.wallridePlatforms.forEach(p => {
      const el = editor.createWallridePlatform(editor.generateId(), p);
      editor.elements.wallridePlatforms.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.pillars) {
    data.pillars.forEach(p => {
      const el = editor.createPillar(editor.generateId(), p);
      editor.elements.pillars.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.decorations) {
    if (data.decorations.positions) {
      data.decorations.positions.forEach(pos => {
        const el = editor.createDecoration(editor.generateId(), { pos });
        editor.elements.decorations.push(el);
        editor.scene.add(el.mesh);
      });
    }
    if (data.decorations.lights) {
      data.decorations.lights.forEach(l => {
        const el = editor.createLight(editor.generateId(), { pos: l.pos, color: l.color, intensity: l.intensity, distance: l.distance });
        editor.elements.lights.push(el);
        editor.scene.add(el.mesh);
      });
    }
  }
}

function importConstants(data) {
  if (data.SPAWN_POINTS) {
    data.SPAWN_POINTS.forEach(sp => {
      const el = editor.createSpawn(editor.generateId(), sp);
      editor.elements.spawns.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.JUMP_ZONES) {
    data.JUMP_ZONES.forEach(jz => {
      const el = editor.createJumpZone(editor.generateId(), jz);
      editor.elements.jumpZones.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.SHOP_ZONE) {
    const el = editor.createShopZone(editor.generateId(), data.SHOP_ZONE);
    editor.elements.shopZone = el;
    editor.scene.add(el.mesh);
  }
  
  if (data.TELEPORTERS) {
    data.TELEPORTERS.forEach(tp => {
      const el = editor.createTeleporter(editor.generateId(), tp);
      editor.elements.teleporters.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.HEALTH_PICKUPS) {
    data.HEALTH_PICKUPS.forEach(hp => {
      const el = editor.createHealthPickup(editor.generateId(), hp);
      editor.elements.healthPickups.push(el);
      editor.scene.add(el.mesh);
    });
  }
  
  if (data.MONSTER_SPAWNS) {
    data.MONSTER_SPAWNS.forEach(ms => {
      const el = editor.createMonsterSpawn(editor.generateId(), ms);
      editor.elements.monsterSpawns.push(el);
      editor.scene.add(el.mesh);
    });
  }
}

