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

    // Wallride properties
    this.isWallriding = false;
    this.wallrideTimer = 0;
    this.wallrideMaxTime = 2.5;
    this.wallrideNormal = new THREE.Vector3();
    this.wallrideSpeed = 10;
    this.wallrideEntryVelocity = new THREE.Vector3();
    this.wallJumpForce = 12;
    this.wallJumpLateralForce = 12;
    this.canWallride = true;
    this.wallrideCooldown = 0;
    this.cameraRoll = 0;
    this.targetRoll = 0;
    this.wallSide = 0; // -1 for left, 1 for right

    // Double jump properties
    this.canDoubleJump = true;
    this.doubleJumpForce = 9;
    this.hasDoubleJumped = false;

    // Dash properties
    this.isDashing = false;
    this.dashSpeed = 35;
    this.dashDuration = 0.15;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashCooldownTime = 1.0;
    this.dashDirection = new THREE.Vector3();

    this.keys = { forward: false, back: false, left: false, right: false, space: false, shift: false };
    this.shiftJustPressed = false;
    this.spaceJustPressed = false;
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

    this.weaponList = ['pistol', 'smg', 'sniper', 'shotgun', 'rocket', 'raygun', 'katana'];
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
      if (!this.keys.space) {
        this.spaceJustPressed = true;
      }
      this.keys.space = true;
    }
    if (e.code === 'KeyC') {
      this.isCrouching = true;
      this.onCrouchChange?.(true);
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      if (!this.keys.shift) {
        this.shiftJustPressed = true;
      }
      this.keys.shift = true;
    }

    if (e.code === 'Digit1') { this.currentWeaponIndex = 0; this.weaponSystem?.switchWeapon('pistol'); }
    if (e.code === 'Digit2') { this.currentWeaponIndex = 1; this.weaponSystem?.switchWeapon('smg'); }
    if (e.code === 'Digit3') { this.currentWeaponIndex = 2; this.weaponSystem?.switchWeapon('sniper'); }
    if (e.code === 'Digit4') { this.currentWeaponIndex = 3; this.weaponSystem?.switchWeapon('shotgun'); }
    if (e.code === 'Digit5') { this.currentWeaponIndex = 4; this.weaponSystem?.switchWeapon('rocket'); }
    if (e.code === 'Digit6') { this.currentWeaponIndex = 5; this.weaponSystem?.switchWeapon('raygun'); }
    if (e.code === 'Digit7') { this.currentWeaponIndex = 6; this.weaponSystem?.switchWeapon('katana'); }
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
    if (e.code === 'KeyT') {
      this.weaponSystem?.inspectWeapon();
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
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      this.keys.shift = false;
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

    this.updateDash(delta);
    this.updateMovement(delta);
    this.updateWallride(delta);
    this.updateCamera();
    this.checkJumpZones();

    // Reset just pressed flags at end of frame
    this.spaceJustPressed = false;
    this.shiftJustPressed = false;
  }

  updateDash(delta) {
    // Update dash cooldown
    if (this.dashCooldown > 0) {
      this.dashCooldown -= delta;
    }

    // Check for dash initiation
    if (this.shiftJustPressed && !this.isDashing && this.dashCooldown <= 0) {
      const forward = new THREE.Vector3(0, 0, -1);
      const right = new THREE.Vector3(1, 0, 0);
      forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
      right.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

      this.dashDirection.set(0, 0, 0);
      if (this.keys.forward) this.dashDirection.add(forward);
      if (this.keys.back) this.dashDirection.sub(forward);
      if (this.keys.right) this.dashDirection.add(right);
      if (this.keys.left) this.dashDirection.sub(right);

      // If no movement keys, dash forward
      if (this.dashDirection.length() === 0) {
        this.dashDirection.copy(forward);
      }
      this.dashDirection.normalize();

      this.isDashing = true;
      this.dashTimer = 0;
      this.dashCooldown = this.dashCooldownTime;
      this.onDash?.();
    }

    // Update dash timer
    if (this.isDashing) {
      this.dashTimer += delta;
      if (this.dashTimer >= this.dashDuration) {
        this.isDashing = false;
      }
    }
  }

  updateMovement(delta) {
    // Skip normal movement if wallriding
    if (this.isWallriding) {
      this.updateWallrideMovement(delta);
      return;
    }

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

    // Use dash speed if dashing
    let speed;
    if (this.isDashing) {
      speed = this.dashSpeed;
      this.velocity.x = this.dashDirection.x * speed;
      this.velocity.z = this.dashDirection.z * speed;
    } else {
      speed = this.isCrouching ? this.moveSpeed * 0.4 : this.moveSpeed;
      this.velocity.x = moveDir.x * speed;
      this.velocity.z = moveDir.z * speed;
    }

    // Jump logic with double jump
    if (this.spaceJustPressed) {
      if (this.isGrounded) {
        // First jump from ground
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
        this.hasDoubleJumped = false;
        this.canDoubleJump = true;
      } else if (this.canDoubleJump && !this.hasDoubleJumped && !this.isWallriding) {
        // Double jump in air
        this.velocity.y = this.doubleJumpForce;
        this.hasDoubleJumped = true;
        this.canDoubleJump = false;
        this.onDoubleJump?.();
      }
    }

    // Apply gravity
    if (!this.isGrounded) {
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
      this.canWallride = true;
      this.wallrideCooldown = 0;
      this.hasDoubleJumped = false;
      this.canDoubleJump = true;
    } else if (!collision.grounded) {
      this.isGrounded = false;
    }

    if (newPos.y < -50) {
      newPos.set(0, 10, 0);
      this.velocity.set(0, 0, 0);
    }

    this.position.copy(newPos);
  }

  updateWallride(delta) {
    // Update wallride cooldown
    if (this.wallrideCooldown > 0) {
      this.wallrideCooldown -= delta;
    }

    // Check for wallride initiation (in air, near wall, holding space or just jumped)
    if (!this.isWallriding && !this.isGrounded && this.canWallride && this.wallrideCooldown <= 0) {
      // Can start wallride either by holding space or by moving towards a wall
      const wallCheck = this.world.checkWallNearby(this.position, this.playerHeight, null);

      if (wallCheck.hasWall && this.keys.space) {
        this.startWallride(wallCheck.normal);
      }
    }

    // Handle wall jump during wallride (press space again)
    if (this.isWallriding && this.spaceJustPressed) {
      this.wallJump();
    }
  }

  startWallride(wallNormal) {
    this.isWallriding = true;
    this.wallrideTimer = 0;
    this.wallrideNormal.set(wallNormal.x, 0, wallNormal.z).normalize();

    // Preserve entry momentum
    this.wallrideEntryVelocity.copy(this.velocity);

    // Vertical velocity adjustment: bit more "sticky" at start
    this.velocity.y = Math.max(this.velocity.y * 0.2, 1.5);

    // Determine which side the wall is on for camera tilt
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    const wallVector = new THREE.Vector3(this.wallrideNormal.x, 0, this.wallrideNormal.z);
    const cross = new THREE.Vector3().crossVectors(forward, wallVector);

    this.wallSide = cross.y > 0 ? 1 : -1; // Wall on right if cross.y > 0
    this.targetRoll = -this.wallSide * 0.15; // Reversed tilt direction

    // Speed boost on initiation
    const currentHorizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    this.wallrideSpeed = Math.max(currentHorizontalSpeed * 1.2, this.moveSpeed * 1.3);

    // Trigger callback for visual effects
    this.onWallrideStart?.();
  }

  updateWallrideMovement(delta) {
    this.wallrideTimer += delta;

    // Check if still near wall
    const wallCheck = this.world.checkWallNearby(this.position, this.playerHeight, null);

    // End wallride conditions: time expired, or no wall nearby
    // Titanfall allows releasing space if you still have momentum, but let's keep it sticky if holding space
    if (this.wallrideTimer >= this.wallrideMaxTime || !wallCheck.hasWall) {
      this.endWallride();
      return;
    }

    // Update wall normal smoothly but keep it responsive to actual geometry
    if (wallCheck.normal) {
      const lerpFactor = delta * 10;
      this.wallrideNormal.x += (wallCheck.normal.x - this.wallrideNormal.x) * lerpFactor;
      this.wallrideNormal.z += (wallCheck.normal.z - this.wallrideNormal.z) * lerpFactor;
      this.wallrideNormal.normalize();
    }

    // Calculate wallride direction (perpendicular to wall normal, along player look direction)
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

    // Project forward onto wall plane
    const dot = forward.x * this.wallrideNormal.x + forward.z * this.wallrideNormal.z;
    const wallDir = new THREE.Vector3(
      forward.x - this.wallrideNormal.x * dot,
      0,
      forward.z - this.wallrideNormal.z * dot
    ).normalize();

    // If looking directly at wall, slide sideways based on previous momentum
    if (wallDir.length() < 0.1) {
      wallDir.set(-this.wallrideNormal.z, 0, this.wallrideNormal.x);
    }

    // Maintain speed with slight decay if not holding forward
    const decay = this.keys.forward ? 1.0 : 0.98;
    this.wallrideSpeed *= (1 - (1 - decay) * delta * 60);

    this.velocity.x = wallDir.x * this.wallrideSpeed;
    this.velocity.z = wallDir.z * this.wallrideSpeed;

    // Light gravity during wallride
    const wallrideGravity = this.gravity * 0.15;
    this.velocity.y += wallrideGravity * delta;
    this.velocity.y = Math.max(this.velocity.y, -3);

    // FIX CLIPPING: Proactive push-out to maintain distance
    const targetDist = 0.8;
    const currentDist = wallCheck.distance;

    if (currentDist < targetDist) {
      const pushMagnitude = (targetDist - currentDist) * 30;
      this.velocity.x += this.wallrideNormal.x * pushMagnitude;
      this.velocity.z += this.wallrideNormal.z * pushMagnitude;
    }

    // Update position
    const newPos = this.position.clone();
    newPos.x += this.velocity.x * delta;
    newPos.y += this.velocity.y * delta;
    newPos.z += this.velocity.z * delta;

    // Final safety check against wall penetration
    const finalWallCheck = this.world.checkWallNearby(newPos, this.playerHeight, null);
    if (finalWallCheck.hasWall && finalWallCheck.distance < 0.5) {
      const correction = 0.55 - finalWallCheck.distance;
      newPos.x += finalWallCheck.normal.x * correction;
      newPos.z += finalWallCheck.normal.z * correction;

      // Zero out velocity components towards the wall
      const dotVel = this.velocity.x * finalWallCheck.normal.x + this.velocity.z * finalWallCheck.normal.z;
      if (dotVel < 0) {
        this.velocity.x -= finalWallCheck.normal.x * dotVel;
        this.velocity.z -= finalWallCheck.normal.z * dotVel;
      }
    }

    // Check for ground collision
    const collision = this.world.checkCollision(newPos, this.playerHeight);

    if (collision.grounded && this.velocity.y <= 0) {
      newPos.y = collision.groundY + this.playerHeight / 2;
      this.endWallride();
      this.isGrounded = true;
      this.velocity.y = 0;
      this.hasDoubleJumped = false;
      this.canDoubleJump = true;
    }

    if (newPos.y < -50) {
      newPos.set(0, 10, 0);
      this.velocity.set(0, 0, 0);
      this.endWallride();
    }

    this.position.copy(newPos);
  }

  wallJump() {
    if (!this.isWallriding || !this.wallrideNormal) return;

    // Orientation for jump
    const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);

    // Strong jump away from wall + preserving forward momentum
    this.velocity.x = this.wallrideNormal.x * this.wallJumpLateralForce + forward.x * this.wallrideSpeed * 0.6;
    this.velocity.z = this.wallrideNormal.z * this.wallJumpLateralForce + forward.z * this.wallrideSpeed * 0.6;
    this.velocity.y = this.wallJumpForce;

    this.endWallride();
    this.canWallride = true;
    this.wallrideCooldown = 0.2; // Cooldown to re-attach

    // Reset double jump after wall jump
    this.hasDoubleJumped = false;
    this.canDoubleJump = true;

    // Trigger callback
    this.onWallJump?.();
  }

  endWallride() {
    if (!this.isWallriding) return;

    this.isWallriding = false;
    this.wallrideTimer = 0;
    this.targetRoll = 0;

    this.onWallrideEnd?.();
  }

  updateCamera() {
    const targetHeight = this.isCrouching ? this.crouchHeight : this.playerHeight;
    this.currentHeight += (targetHeight - this.currentHeight) * 0.2;

    this.camera.position.copy(this.position);
    this.camera.position.y += (this.currentHeight - this.playerHeight) + 0.4;

    // Smooth camera roll
    this.cameraRoll += (this.targetRoll - this.cameraRoll) * 0.1;

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = this.cameraRoll;
  }

  checkJumpZones() {
    const jumpZone = this.world.getJumpZoneAt(this.position);
    if (jumpZone && this.isGrounded) {
      this.velocity.y = jumpZone.force;
      this.isGrounded = false;
    }
  }

  setRotation(yaw, pitch = 0) {
    this.yaw = yaw;
    this.pitch = pitch;
    this.updateCamera();
  }
}

