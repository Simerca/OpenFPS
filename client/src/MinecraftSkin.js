import * as THREE from 'three';

const SKIN_WIDTH = 64;
const SKIN_HEIGHT = 64;

export class MinecraftSkin {
  constructor() {
    this.textureLoader = new THREE.TextureLoader();
    this.skinCache = new Map();
  }

  async loadSkinTexture(skinUrl) {
    if (this.skinCache.has(skinUrl)) {
      return this.skinCache.get(skinUrl);
    }

    return new Promise((resolve, reject) => {
      this.textureLoader.load(
        skinUrl,
        (texture) => {
          texture.magFilter = THREE.NearestFilter;
          texture.minFilter = THREE.NearestFilter;
          texture.generateMipmaps = false;
          this.skinCache.set(skinUrl, texture);
          resolve(texture);
        },
        undefined,
        reject
      );
    });
  }

  createUVMapping(x, y, w, h, texW = SKIN_WIDTH, texH = SKIN_HEIGHT) {
    const u0 = x / texW;
    const v0 = 1 - (y + h) / texH;
    const u1 = (x + w) / texW;
    const v1 = 1 - y / texH;
    return { u0, v0, u1, v1 };
  }

  setBoxUVs(geometry, front, back, top, bottom, right, left) {
    const uvAttr = geometry.attributes.uv;
    const faces = [right, left, top, bottom, front, back];

    let idx = 0;
    for (const face of faces) {
      uvAttr.setXY(idx++, face.u0, face.v1);
      uvAttr.setXY(idx++, face.u1, face.v1);
      uvAttr.setXY(idx++, face.u0, face.v0);
      uvAttr.setXY(idx++, face.u1, face.v0);
    }
    uvAttr.needsUpdate = true;
  }

  createBodyPart(w, h, d, texture, uvData, isSlim = false) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.FrontSide
    });

    this.setBoxUVs(
      geometry,
      this.createUVMapping(uvData.front.x, uvData.front.y, uvData.front.w, uvData.front.h),
      this.createUVMapping(uvData.back.x, uvData.back.y, uvData.back.w, uvData.back.h),
      this.createUVMapping(uvData.top.x, uvData.top.y, uvData.top.w, uvData.top.h),
      this.createUVMapping(uvData.bottom.x, uvData.bottom.y, uvData.bottom.w, uvData.bottom.h),
      this.createUVMapping(uvData.right.x, uvData.right.y, uvData.right.w, uvData.right.h),
      this.createUVMapping(uvData.left.x, uvData.left.y, uvData.left.w, uvData.left.h)
    );

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  async createPlayerModel(skinUrl, scale = 1.0) {
    const texture = await this.loadSkinTexture(skinUrl);
    const group = new THREE.Group();
    const s = scale * 0.0625;

    // Head (8x8x8)
    const headUV = {
      front:  { x: 8,  y: 8,  w: 8, h: 8 },
      back:   { x: 24, y: 8,  w: 8, h: 8 },
      top:    { x: 8,  y: 0,  w: 8, h: 8 },
      bottom: { x: 16, y: 0,  w: 8, h: 8 },
      right:  { x: 0,  y: 8,  w: 8, h: 8 },
      left:   { x: 16, y: 8,  w: 8, h: 8 }
    };
    const head = this.createBodyPart(8 * s, 8 * s, 8 * s, texture, headUV);
    head.position.y = 28 * s;
    head.userData.isHead = true;

    const headPivot = new THREE.Group();
    headPivot.position.y = 24 * s;
    head.position.y = 4 * s;
    headPivot.add(head);
    group.add(headPivot);

    // Hat overlay (slightly larger)
    const hatUV = {
      front:  { x: 40, y: 8,  w: 8, h: 8 },
      back:   { x: 56, y: 8,  w: 8, h: 8 },
      top:    { x: 40, y: 0,  w: 8, h: 8 },
      bottom: { x: 48, y: 0,  w: 8, h: 8 },
      right:  { x: 32, y: 8,  w: 8, h: 8 },
      left:   { x: 48, y: 8,  w: 8, h: 8 }
    };
    const hat = this.createBodyPart(9 * s, 9 * s, 9 * s, texture, hatUV);
    hat.position.y = 4 * s;
    headPivot.add(hat);

    // Body (8x12x4)
    const bodyUV = {
      front:  { x: 20, y: 20, w: 8, h: 12 },
      back:   { x: 32, y: 20, w: 8, h: 12 },
      top:    { x: 20, y: 16, w: 8, h: 4 },
      bottom: { x: 28, y: 16, w: 8, h: 4 },
      right:  { x: 16, y: 20, w: 4, h: 12 },
      left:   { x: 28, y: 20, w: 4, h: 12 }
    };
    const body = this.createBodyPart(8 * s, 12 * s, 4 * s, texture, bodyUV);
    body.position.y = 18 * s;
    group.add(body);

    // Body overlay
    const bodyOverlayUV = {
      front:  { x: 20, y: 36, w: 8, h: 12 },
      back:   { x: 32, y: 36, w: 8, h: 12 },
      top:    { x: 20, y: 32, w: 8, h: 4 },
      bottom: { x: 28, y: 32, w: 8, h: 4 },
      right:  { x: 16, y: 36, w: 4, h: 12 },
      left:   { x: 28, y: 36, w: 4, h: 12 }
    };
    const bodyOverlay = this.createBodyPart(8.5 * s, 12.5 * s, 4.5 * s, texture, bodyOverlayUV);
    bodyOverlay.position.y = 18 * s;
    group.add(bodyOverlay);

    // Right Arm (4x12x4)
    const rightArmUV = {
      front:  { x: 44, y: 20, w: 4, h: 12 },
      back:   { x: 52, y: 20, w: 4, h: 12 },
      top:    { x: 44, y: 16, w: 4, h: 4 },
      bottom: { x: 48, y: 16, w: 4, h: 4 },
      right:  { x: 40, y: 20, w: 4, h: 12 },
      left:   { x: 48, y: 20, w: 4, h: 12 }
    };
    const rightArm = this.createBodyPart(4 * s, 12 * s, 4 * s, texture, rightArmUV);
    rightArm.position.y = -6 * s;

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(-6 * s, 22 * s, 0);
    rightArmPivot.add(rightArm);
    group.add(rightArmPivot);

    // Right Arm overlay
    const rightArmOverlayUV = {
      front:  { x: 44, y: 36, w: 4, h: 12 },
      back:   { x: 52, y: 36, w: 4, h: 12 },
      top:    { x: 44, y: 32, w: 4, h: 4 },
      bottom: { x: 48, y: 32, w: 4, h: 4 },
      right:  { x: 40, y: 36, w: 4, h: 12 },
      left:   { x: 48, y: 36, w: 4, h: 12 }
    };
    const rightArmOverlay = this.createBodyPart(4.5 * s, 12.5 * s, 4.5 * s, texture, rightArmOverlayUV);
    rightArmOverlay.position.y = -6 * s;
    rightArmPivot.add(rightArmOverlay);

    // Left Arm (4x12x4)
    const leftArmUV = {
      front:  { x: 36, y: 52, w: 4, h: 12 },
      back:   { x: 44, y: 52, w: 4, h: 12 },
      top:    { x: 36, y: 48, w: 4, h: 4 },
      bottom: { x: 40, y: 48, w: 4, h: 4 },
      right:  { x: 32, y: 52, w: 4, h: 12 },
      left:   { x: 40, y: 52, w: 4, h: 12 }
    };
    const leftArm = this.createBodyPart(4 * s, 12 * s, 4 * s, texture, leftArmUV);
    leftArm.position.y = -6 * s;

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(6 * s, 22 * s, 0);
    leftArmPivot.add(leftArm);
    group.add(leftArmPivot);

    // Left Arm overlay
    const leftArmOverlayUV = {
      front:  { x: 52, y: 52, w: 4, h: 12 },
      back:   { x: 60, y: 52, w: 4, h: 12 },
      top:    { x: 52, y: 48, w: 4, h: 4 },
      bottom: { x: 56, y: 48, w: 4, h: 4 },
      right:  { x: 48, y: 52, w: 4, h: 12 },
      left:   { x: 56, y: 52, w: 4, h: 12 }
    };
    const leftArmOverlay = this.createBodyPart(4.5 * s, 12.5 * s, 4.5 * s, texture, leftArmOverlayUV);
    leftArmOverlay.position.y = -6 * s;
    leftArmPivot.add(leftArmOverlay);

    // Right Leg (4x12x4)
    const rightLegUV = {
      front:  { x: 4,  y: 20, w: 4, h: 12 },
      back:   { x: 12, y: 20, w: 4, h: 12 },
      top:    { x: 4,  y: 16, w: 4, h: 4 },
      bottom: { x: 8,  y: 16, w: 4, h: 4 },
      right:  { x: 0,  y: 20, w: 4, h: 12 },
      left:   { x: 8,  y: 20, w: 4, h: 12 }
    };
    const rightLeg = this.createBodyPart(4 * s, 12 * s, 4 * s, texture, rightLegUV);
    rightLeg.position.y = -6 * s;

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(-2 * s, 12 * s, 0);
    rightLegPivot.add(rightLeg);
    group.add(rightLegPivot);

    // Right Leg overlay
    const rightLegOverlayUV = {
      front:  { x: 4,  y: 36, w: 4, h: 12 },
      back:   { x: 12, y: 36, w: 4, h: 12 },
      top:    { x: 4,  y: 32, w: 4, h: 4 },
      bottom: { x: 8,  y: 32, w: 4, h: 4 },
      right:  { x: 0,  y: 36, w: 4, h: 12 },
      left:   { x: 8,  y: 36, w: 4, h: 12 }
    };
    const rightLegOverlay = this.createBodyPart(4.5 * s, 12.5 * s, 4.5 * s, texture, rightLegOverlayUV);
    rightLegOverlay.position.y = -6 * s;
    rightLegPivot.add(rightLegOverlay);

    // Left Leg (4x12x4)
    const leftLegUV = {
      front:  { x: 20, y: 52, w: 4, h: 12 },
      back:   { x: 28, y: 52, w: 4, h: 12 },
      top:    { x: 20, y: 48, w: 4, h: 4 },
      bottom: { x: 24, y: 48, w: 4, h: 4 },
      right:  { x: 16, y: 52, w: 4, h: 12 },
      left:   { x: 24, y: 52, w: 4, h: 12 }
    };
    const leftLeg = this.createBodyPart(4 * s, 12 * s, 4 * s, texture, leftLegUV);
    leftLeg.position.y = -6 * s;

    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(2 * s, 12 * s, 0);
    leftLegPivot.add(leftLeg);
    group.add(leftLegPivot);

    // Left Leg overlay
    const leftLegOverlayUV = {
      front:  { x: 4,  y: 52, w: 4, h: 12 },
      back:   { x: 12, y: 52, w: 4, h: 12 },
      top:    { x: 4,  y: 48, w: 4, h: 4 },
      bottom: { x: 8,  y: 48, w: 4, h: 4 },
      right:  { x: 0,  y: 52, w: 4, h: 12 },
      left:   { x: 8,  y: 52, w: 4, h: 12 }
    };
    const leftLegOverlay = this.createBodyPart(4.5 * s, 12.5 * s, 4.5 * s, texture, leftLegOverlayUV);
    leftLegOverlay.position.y = -6 * s;
    leftLegPivot.add(leftLegOverlay);

    group.userData.pivots = {
      head: headPivot,
      rightArm: rightArmPivot,
      leftArm: leftArmPivot,
      rightLeg: rightLegPivot,
      leftLeg: leftLegPivot
    };

    group.userData.animTime = 0;

    return group;
  }

  static updateAnimation(playerGroup, delta, isMoving, isCrouching = false) {
    if (!playerGroup.userData.pivots) return;

    const pivots = playerGroup.userData.pivots;
    playerGroup.userData.animTime = (playerGroup.userData.animTime || 0) + delta;
    const t = playerGroup.userData.animTime;

    if (isMoving) {
      const speed = 8;
      const amplitude = 0.8;
      const armSwing = Math.sin(t * speed) * amplitude;
      const legSwing = Math.sin(t * speed) * amplitude;

      pivots.rightArm.rotation.x = -armSwing - 0.3;
      pivots.leftArm.rotation.x = armSwing - 0.3;
      pivots.rightLeg.rotation.x = legSwing;
      pivots.leftLeg.rotation.x = -legSwing;
      pivots.head.rotation.y = Math.sin(t * 2) * 0.05;
    } else {
      const idleSpeed = 2;
      const idleAmplitude = 0.03;
      pivots.rightArm.rotation.x = Math.sin(t * idleSpeed) * idleAmplitude - 0.1;
      pivots.leftArm.rotation.x = Math.sin(t * idleSpeed + Math.PI) * idleAmplitude - 0.1;
      pivots.rightLeg.rotation.x = 0;
      pivots.leftLeg.rotation.x = 0;
      pivots.head.rotation.y = Math.sin(t * 0.5) * 0.02;
    }

    if (isCrouching) {
      playerGroup.position.y -= 0.3;
      pivots.head.rotation.x = 0.3;
    }
  }

  static setAimPose(playerGroup, pitch = 0) {
    if (!playerGroup.userData.pivots) return;
    const pivots = playerGroup.userData.pivots;

    pivots.rightArm.rotation.x = -Math.PI / 2 + pitch * 0.5;
    pivots.rightArm.rotation.z = 0.3;
    pivots.leftArm.rotation.x = -Math.PI / 2 + pitch * 0.5;
    pivots.leftArm.rotation.z = -0.5;
  }
}

export const minecraftSkinManager = new MinecraftSkin();

