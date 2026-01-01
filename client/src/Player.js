import * as THREE from 'three';

export class Player {
  constructor(camera, scene, world) {
    this.camera = camera;
    this.scene = scene;
    this.world = world;
    
    this.id = null;
    this.position = new THREE.Vector3(0, 2, 0);
    this.velocity = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    
    this.health = 100;
    this.isAlive = true;
    this.isShopOpen = false;
    
    this.moveSpeed = 12;
    this.jumpForce = 10;
    this.gravity = -30;
    this.isGrounded = false;
    this.playerHeight = 1.8;
    this.crouchHeight = 1.0;
    this.isCrouching = false;
    this.currentHeight = this.playerHeight;
    
    this.keys = { forward: false, back: false, left: false, right: false, space: false };
    this.weaponSystem = null;
    this.sensitivity = 0.002;
    
    this.setupControls();
  }

  setupControls() {
    document.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('keyup', (e) => this.onKeyUp(e));
    document.addEventListener('mousemove', (e) => this.onMouseMove(e));
    document.addEventListener('mousedown', (e) => this.onMouseDown(e));
    document.addEventListener('mouseup', (e) => this.onMouseUp(e));
    document.addEventListener('wheel', (e) => this.onWheel(e));
    
    this.weaponList = ['pistol', 'smg', 'sniper', 'shotgun', 'rocket'];
    this.currentWeaponIndex = 0;
  }

  onWheel(e) {
    if (!this.isAlive || !this.weaponSystem) return;
    
    e.preventDefault();
    
    if (e.deltaY > 0) {
      this.currentWeaponIndex = (this.currentWeaponIndex + 1) % this.weaponList.length;
    } else {
      this.currentWeaponIndex = (this.currentWeaponIndex - 1 + this.weaponList.length) % this.weaponList.length;
    }
    
    this.weaponSystem.switchWeapon(this.weaponList[this.currentWeaponIndex]);
  }

  onKeyDown(e) {
    if (e.code === 'KeyW' || e.code === 'KeyZ') this.keys.forward = true;
    if (e.code === 'KeyS') this.keys.back = true;
    if (e.code === 'KeyA' || e.code === 'KeyQ') this.keys.left = true;
    if (e.code === 'KeyD') this.keys.right = true;
    if (e.code === 'Space') {
      e.preventDefault();
      this.keys.space = true;
    }
    if (e.code === 'KeyC') {
      this.isCrouching = true;
      this.onCrouchChange?.(true);
    }
    
    if (e.code === 'Digit1') { this.currentWeaponIndex = 0; this.weaponSystem?.switchWeapon('pistol'); }
    if (e.code === 'Digit2') { this.currentWeaponIndex = 1; this.weaponSystem?.switchWeapon('smg'); }
    if (e.code === 'Digit3') { this.currentWeaponIndex = 2; this.weaponSystem?.switchWeapon('sniper'); }
    if (e.code === 'Digit4') { this.currentWeaponIndex = 3; this.weaponSystem?.switchWeapon('shotgun'); }
    if (e.code === 'Digit5') { this.currentWeaponIndex = 4; this.weaponSystem?.switchWeapon('rocket'); }
    if (e.code === 'KeyR') this.weaponSystem?.reload();
    if (e.code === 'Tab') {
      e.preventDefault();
      this.onTabDown?.();
    }
    if (e.code === 'KeyE') {
      this.onInteract?.();
    }
    if (e.code === 'KeyF') {
      this.onCastSpell?.();
    }
  }

  onKeyUp(e) {
    if (e.code === 'KeyW' || e.code === 'KeyZ') this.keys.forward = false;
    if (e.code === 'KeyS') this.keys.back = false;
    if (e.code === 'KeyA' || e.code === 'KeyQ') this.keys.left = false;
    if (e.code === 'KeyD') this.keys.right = false;
    if (e.code === 'Space') this.keys.space = false;
    if (e.code === 'KeyC') {
      this.isCrouching = false;
      this.onCrouchChange?.(false);
    }
    if (e.code === 'Tab') {
      e.preventDefault();
      this.onTabUp?.();
    }
  }


  onMouseMove(e) {
    if (!document.pointerLockElement) return;
    
    this.yaw -= e.movementX * this.sensitivity;
    this.pitch -= e.movementY * this.sensitivity;
    this.pitch = Math.max(-Math.PI / 2 + 0.1, Math.min(Math.PI / 2 - 0.1, this.pitch));
  }

  onMouseDown(e) {
    if (this.isShopOpen) return;
    
    if (e.button === 0 && this.isAlive) {
      this.weaponSystem?.startShooting();
    }
    if (e.button === 2 && this.isAlive) {
      this.weaponSystem?.startAiming();
    }
  }

  onMouseUp(e) {
    if (e.button === 0) {
      this.weaponSystem?.stopShooting();
    }
    if (e.button === 2) {
      this.weaponSystem?.stopAiming();
    }
  }

  update(delta) {
    if (!this.isAlive) return;
    
    this.updateMovement(delta);
    this.updateCamera();
    this.checkJumpZones();
  }

  updateMovement(delta) {
    const forward = new THREE.Vector3(0, 0, -1);
    const right = new THREE.Vector3(1, 0, 0);
    
    forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    right.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    
    const moveDir = new THREE.Vector3();
    
    if (this.keys.forward) moveDir.add(forward);
    if (this.keys.back) moveDir.sub(forward);
    if (this.keys.right) moveDir.add(right);
    if (this.keys.left) moveDir.sub(right);
    
    if (moveDir.length() > 0) {
      moveDir.normalize();
    }
    
    const speed = this.isCrouching ? this.moveSpeed * 0.4 : this.moveSpeed;
    this.velocity.x = moveDir.x * speed;
    this.velocity.z = moveDir.z * speed;
    
    if (this.keys.space && this.isGrounded) {
      this.velocity.y = this.jumpForce;
      this.isGrounded = false;
    } else {
      this.velocity.y += this.gravity * delta;
    }
    
    const newPos = this.position.clone();
    newPos.x += this.velocity.x * delta;
    newPos.y += this.velocity.y * delta;
    newPos.z += this.velocity.z * delta;
    
    const collision = this.world.checkCollision(newPos, this.playerHeight);
    
    if (collision.blocked) {
      if (collision.blockedX) newPos.x = this.position.x;
      if (collision.blockedZ) newPos.z = this.position.z;
    }
    
    if (collision.grounded && this.velocity.y <= 0) {
      newPos.y = collision.groundY + this.playerHeight / 2;
      this.velocity.y = 0;
      this.isGrounded = true;
    } else if (!collision.grounded) {
      this.isGrounded = false;
    }
    
    if (newPos.y < -50) {
      newPos.set(0, 10, 0);
      this.velocity.set(0, 0, 0);
    }
    
    this.position.copy(newPos);
  }

  updateCamera() {
    const targetHeight = this.isCrouching ? this.crouchHeight : this.playerHeight;
    this.currentHeight += (targetHeight - this.currentHeight) * 0.2;
    
    this.camera.position.copy(this.position);
    this.camera.position.y += (this.currentHeight - this.playerHeight) + 0.4;
    
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  checkJumpZones() {
    const jumpZone = this.world.getJumpZoneAt(this.position);
    if (jumpZone && this.isGrounded) {
      this.velocity.y = jumpZone.force;
      this.isGrounded = false;
    }
  }
}

