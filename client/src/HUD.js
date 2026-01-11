export class HUD {
  constructor() {
    this.healthBar = document.querySelector('#health-bar .bar-fill');
    this.healthValue = document.getElementById('health-value');
    this.killFeed = document.getElementById('kill-feed');
    this.deathScreen = document.getElementById('death-screen');
    this.playerCount = document.getElementById('player-count');
    this.hitmarker = document.getElementById('hitmarker');
    this.scoreboard = document.getElementById('scoreboard');
    this.scoreboardBody = document.getElementById('scoreboard-body');
    this.scores = [];
    this.xpBar = document.querySelector('#xp-bar .bar-fill');
    this.levelDisplay = document.getElementById('level-display');
    this.coinsDisplay = document.getElementById('coins-value');
    this.shopCoins = document.getElementById('shop-coins');
    this.shopUI = document.getElementById('shop-ui');
    this.shopItems = document.getElementById('shop-items');
    this.shopHint = document.getElementById('shop-hint');
    this.coins = 0;
    this.shopData = [];
    this.inventory = [];
    this.onBuyCallback = null;
    this.mapDisplay = document.getElementById('map-display');
    this.payloadContainer = document.getElementById('payload-container');
    this.payloadRed = document.getElementById('payload-red');
    this.payloadBlue = document.getElementById('payload-blue');
    this.createHpRing();
  }

  createHpRing() {
    this.hpRing = document.createElement('div');
    this.hpRing.id = 'hp-ring';
    this.hpRing.innerHTML = `
      <svg viewBox="0 0 100 100">
        <circle class="ring-bg" cx="50" cy="50" r="42" />
        <circle class="ring-fill" cx="50" cy="50" r="42" />
      </svg>
    `;
    document.getElementById('hud').appendChild(this.hpRing);

    this.createLowHealthVignette();
  }

  createLowHealthVignette() {
    this.lowHealthVignette = document.createElement('div');
    this.lowHealthVignette.id = 'low-health-vignette';
    this.lowHealthVignette.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 50;
      opacity: 0;
      transition: opacity 0.3s ease;
      background: radial-gradient(ellipse at center, 
        transparent 40%, 
        rgba(180, 0, 0, 0.15) 60%, 
        rgba(120, 0, 0, 0.4) 80%, 
        rgba(80, 0, 0, 0.7) 100%);
    `;
    document.body.appendChild(this.lowHealthVignette);

    // Pulsing animation style
    if (!document.getElementById('vignette-pulse-style')) {
      const style = document.createElement('style');
      style.id = 'vignette-pulse-style';
      style.textContent = `
        @keyframes vignettePulse {
          0%, 100% { opacity: var(--vignette-base-opacity); }
          50% { opacity: calc(var(--vignette-base-opacity) * 1.3); }
        }
        #low-health-vignette.pulsing {
          animation: vignettePulse 1s ease-in-out infinite;
        }
      `;
      document.head.appendChild(style);
    }
  }

  updateLowHealthVignette(healthPercent) {
    if (!this.lowHealthVignette) return;

    if (healthPercent <= 50) {
      // Calculate intensity: 0 at 50%, max at 0%
      const intensity = 1 - (healthPercent / 50);
      const baseOpacity = Math.min(1, intensity * 0.9);

      this.lowHealthVignette.style.setProperty('--vignette-base-opacity', baseOpacity);
      this.lowHealthVignette.style.opacity = baseOpacity;

      // Add pulsing when very low health (< 25%)
      if (healthPercent <= 25) {
        this.lowHealthVignette.classList.add('pulsing');
      } else {
        this.lowHealthVignette.classList.remove('pulsing');
      }
    } else {
      this.lowHealthVignette.style.opacity = 0;
      this.lowHealthVignette.classList.remove('pulsing');
    }
  }

  updateXp(xp, level, gained) {
    const xpForLevel = level * 100;
    const percent = (xp / xpForLevel) * 100;
    if (this.xpBar) this.xpBar.style.width = `${percent}%`;
    if (this.levelDisplay) this.levelDisplay.textContent = `LVL ${level}`;

    this.showXpGain(gained);
  }

  showXpGain(amount) {
    const popup = document.createElement('div');
    popup.className = 'xp-popup';
    popup.textContent = `+${amount} XP`;
    document.getElementById('hud').appendChild(popup);

    setTimeout(() => popup.remove(), 1500);
  }

  showLevelUp(level) {
    const popup = document.createElement('div');
    popup.className = 'level-up-popup';
    popup.textContent = `LEVEL UP! ${level}`;
    document.getElementById('hud').appendChild(popup);

    setTimeout(() => popup.remove(), 3000);
  }

  updateHealth(health, maxHealth = 100) {
    const clampedHealth = Math.max(0, Math.min(maxHealth, health));
    const percent = (clampedHealth / maxHealth) * 100;
    this.healthBar.style.width = `${percent}%`;
    this.healthValue.textContent = Math.round(clampedHealth);

    if (percent < 30) {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff0033, #ff3366)';
    } else if (percent < 60) {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff6600, #ffaa00)';
    } else {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff3366, #ff6b35)';
    }

    this.updateLowHealthVignette(percent);
  }

  showHealEffect(amount) {
    const healText = document.createElement('div');
    healText.className = 'heal-popup';
    healText.textContent = `+${amount}`;
    healText.style.cssText = `
      position: fixed;
      left: 50%;
      top: 40%;
      transform: translateX(-50%);
      font-family: 'Orbitron', sans-serif;
      font-size: 2.5em;
      font-weight: bold;
      color: #00ff44;
      text-shadow: 0 0 20px #00ff44, 0 0 40px #00ff22;
      pointer-events: none;
      z-index: 100;
      animation: healFloat 1.5s ease-out forwards;
    `;
    document.body.appendChild(healText);

    if (!document.getElementById('heal-style')) {
      const style = document.createElement('style');
      style.id = 'heal-style';
      style.textContent = `
        @keyframes healFloat {
          0% { opacity: 1; transform: translateX(-50%) translateY(0) scale(1); }
          100% { opacity: 0; transform: translateX(-50%) translateY(-50px) scale(1.5); }
        }
      `;
      document.head.appendChild(style);
    }

    setTimeout(() => healText.remove(), 1500);

    const flash = document.createElement('div');
    flash.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: radial-gradient(circle, rgba(0, 255, 68, 0.2) 0%, transparent 70%);
      pointer-events: none;
      z-index: 99;
      animation: healFlash 0.5s ease-out forwards;
    `;
    document.body.appendChild(flash);

    if (!document.getElementById('heal-flash-style')) {
      const style = document.createElement('style');
      style.id = 'heal-flash-style';
      style.textContent = `
        @keyframes healFlash {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    setTimeout(() => flash.remove(), 500);
  }

  showScoreboard() {
    this.scoreboard?.classList.add('active');
  }

  hideScoreboard() {
    this.scoreboard?.classList.remove('active');
  }

  updateScoreboard(data) {
    this.scores = data;
    if (!this.scoreboardBody) return;

    this.scoreboardBody.innerHTML = '';
    data.forEach((player, index) => {
      const row = document.createElement('div');
      row.className = 'score-row';

      const kd = player.deaths > 0 ? (player.kills / player.deaths).toFixed(2) : player.kills.toFixed(2);
      const displayName = player.name || player.id.substring(0, 8);

      row.innerHTML = `
        <span class="score-rank">${index + 1}</span>
        <span class="score-name">${displayName}</span>
        <span class="score-kills">${player.kills}</span>
        <span class="score-deaths">${player.deaths}</span>
        <span class="score-hs">${player.headshots}</span>
        <span class="score-kd">${kd}</span>
      `;

      this.scoreboardBody.appendChild(row);
    });
  }

  showHitmarker(isHeadshot = false, hpPercent = null) {
    this.hitmarker.classList.remove('active', 'headshot');
    void this.hitmarker.offsetWidth;
    this.hitmarker.classList.add('active');
    if (isHeadshot) {
      this.hitmarker.classList.add('headshot');
    }

    if (hpPercent !== null && this.hpRing) {
      this.showHpRing(hpPercent);
    }
  }

  showHpRing(percent) {
    const ring = this.hpRing.querySelector('.ring-fill');
    const circumference = 2 * Math.PI * 42;
    const offset = circumference * (1 - percent / 100);

    ring.style.strokeDasharray = `${circumference}`;
    ring.style.strokeDashoffset = `${offset}`;

    if (percent <= 0) {
      ring.style.stroke = '#ff0000';
    } else if (percent < 30) {
      ring.style.stroke = '#ff3333';
    } else if (percent < 60) {
      ring.style.stroke = '#ffaa00';
    } else {
      ring.style.stroke = '#44ff44';
    }

    this.hpRing.classList.remove('active');
    void this.hpRing.offsetWidth;
    this.hpRing.classList.add('active');
  }


  showDamageIndicator(angle = null) {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      background: radial-gradient(transparent 30%, rgba(255, 0, 0, 0.2) 100%);
      animation: damageFlash 0.3s ease-out forwards;
      z-index: 99;
    `;

    if (angle !== null) {
      const indicator = document.createElement('div');
      const size = 80;
      const distance = Math.min(window.innerWidth, window.innerHeight) * 0.35;

      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const x = centerX + Math.sin(angle) * distance - size / 2;
      const y = centerY - Math.cos(angle) * distance - size / 2;

      indicator.style.cssText = `
        position: fixed;
        left: ${x}px;
        top: ${y}px;
        width: ${size}px;
        height: ${size}px;
        pointer-events: none;
        z-index: 100;
        animation: damageArrowFade 0.8s ease-out forwards;
      `;

      const arrow = document.createElement('div');
      // Arrow points inward (toward center/player) - add 180 degrees to point toward damage source
      const rotationDeg = (angle * (180 / Math.PI)) + 180;
      arrow.style.cssText = `
        width: 100%;
        height: 100%;
        background: transparent;
        position: relative;
        transform: rotate(${rotationDeg}deg);
      `;

      arrow.innerHTML = `
        <svg viewBox="0 0 100 100" style="width:100%;height:100%;filter:drop-shadow(0 0 8px rgba(255,0,0,0.8));">
          <polygon points="50,10 20,70 50,55 80,70" fill="rgba(255,50,50,0.9)" stroke="rgba(255,100,100,1)" stroke-width="2"/>
        </svg>
      `;

      indicator.appendChild(arrow);
      document.body.appendChild(indicator);

      setTimeout(() => indicator.remove(), 800);
    }

    const style = document.createElement('style');
    style.id = 'damage-indicator-style';
    if (!document.getElementById('damage-indicator-style')) {
      style.textContent = `
        @keyframes damageFlash {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
        @keyframes damageArrowFade {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.1); }
          100% { opacity: 0; transform: scale(0.8); }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(overlay);
    setTimeout(() => overlay.remove(), 300);
  }

  addKillFeed(killerName, victimName, isHeadshot = false, weapon = 'pistol') {
    const entry = document.createElement('div');
    entry.className = 'kill-entry';
    if (isHeadshot) entry.classList.add('headshot');

    const weaponIcons = {
      pistol: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M7 5h10v2H7z"/><path d="M5 7h14v4H5z"/><path d="M7 11h2v6H7z"/><path d="M17 9h2v2h-2z"/></svg>',
      smg: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M4 8h16v3H4z"/><path d="M6 11h2v5H6z"/><path d="M18 9h3v2h-3z"/><path d="M4 9h2v2H4z"/></svg>',
      sniper: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M2 11h20v2H2z"/><path d="M8 9h2v6H8z"/><path d="M18 10h4v1h-4z"/><circle cx="15" cy="12" r="2"/></svg>',
      shotgun: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M3 10h18v4H3z"/><path d="M6 14h3v4H6z"/><path d="M19 11h3v2h-3z"/></svg>',
      rocket: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M2 11h14v2H2z"/><path d="M14 8l6 4-6 4z"/><path d="M4 13h2v4H4z"/></svg>',
      raygun: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M4 10h12v4H4z"/><circle cx="18" cy="12" r="3"/><path d="M6 14h2v3H6z"/></svg>',
      katana: '<svg class="weapon-icon" viewBox="0 0 24 24"><path d="M4 4l2 2 12 12-2 2z"/><path d="M3 19l2 2 2-2-2-2z"/></svg>',
      spell: '<svg class="weapon-icon spell" viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
      monster: '<svg class="weapon-icon monster" viewBox="0 0 24 24"><path d="M12 4c-4 0-7 3-7 7 0 5 7 9 7 9s7-4 7-9c0-4-3-7-7-7z"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="10" r="1.5"/></svg>',
      boss: '<svg class="weapon-icon boss" viewBox="0 0 24 24"><path d="M12 2L4 7v6c0 5 8 9 8 9s8-4 8-9V7z"/><path d="M8 10h8v2H8z"/><path d="M10 14h4v2h-4z"/></svg>',
      fireball: '<svg class="weapon-icon fire" viewBox="0 0 24 24"><path d="M12 2c-3 4-6 6-6 10 0 4 3 7 6 7s6-3 6-7c0-4-3-6-6-10z"/></svg>',
      fire: '<svg class="weapon-icon fire" viewBox="0 0 24 24"><path d="M12 2c-3 4-6 6-6 10 0 4 3 7 6 7s6-3 6-7c0-4-3-6-6-10z"/></svg>'
    };

    const icon = weaponIcons[weapon] || weaponIcons.pistol;
    const hsIndicator = isHeadshot ? '<span class="hs-badge">HS</span>' : '';

    entry.innerHTML = `
      <span class="killer-name">${killerName}</span>
      ${icon}
      ${hsIndicator}
      <span class="victim-name">${victimName}</span>
    `;

    this.killFeed.insertBefore(entry, this.killFeed.firstChild);

    setTimeout(() => entry.remove(), 4000);

    while (this.killFeed.children.length > 5) {
      this.killFeed.lastChild.remove();
    }
  }

  showDeathScreen(killerName, weapon = 'pistol', isHeadshot = false) {
    this.deathScreen.style.display = 'flex';

    if (this.lowHealthVignette) {
      this.lowHealthVignette.style.opacity = 0;
      this.lowHealthVignette.classList.remove('pulsing');
    }

    const weaponIcons = {
      pistol: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M7 5h10v2H7z"/><path d="M5 7h14v4H5z"/><path d="M7 11h2v6H7z"/><path d="M17 9h2v2h-2z"/></svg>',
      smg: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M4 8h16v3H4z"/><path d="M6 11h2v5H6z"/><path d="M18 9h3v2h-3z"/><path d="M4 9h2v2H4z"/></svg>',
      sniper: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M2 11h20v2H2z"/><path d="M8 9h2v6H8z"/><path d="M18 10h4v1h-4z"/><circle cx="15" cy="12" r="2"/></svg>',
      shotgun: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M3 10h18v4H3z"/><path d="M6 14h3v4H6z"/><path d="M19 11h3v2h-3z"/></svg>',
      rocket: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M2 11h14v2H2z"/><path d="M14 8l6 4-6 4z"/><path d="M4 13h2v4H4z"/></svg>',
      raygun: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M4 10h12v4H4z"/><circle cx="18" cy="12" r="3"/><path d="M6 14h2v3H6z"/></svg>',
      katana: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M4 4l2 2 12 12-2 2z"/><path d="M3 19l2 2 2-2-2-2z"/></svg>',
      spell: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>',
      monster: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M12 4c-4 0-7 3-7 7 0 5 7 9 7 9s7-4 7-9c0-4-3-7-7-7z"/><circle cx="9" cy="10" r="1.5"/><circle cx="15" cy="10" r="1.5"/></svg>',
      boss: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M12 2L4 7v6c0 5 8 9 8 9s8-4 8-9V7z"/><path d="M8 10h8v2H8z"/><path d="M10 14h4v2h-4z"/></svg>',
      fireball: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M12 2c-3 4-6 6-6 10 0 4 3 7 6 7s6-3 6-7c0-4-3-6-6-10z"/></svg>',
      fire: '<svg class="killcam-weapon-icon" viewBox="0 0 24 24"><path d="M12 2c-3 4-6 6-6 10 0 4 3 7 6 7s6-3 6-7c0-4-3-6-6-10z"/></svg>'
    };

    const weaponNames = {
      pistol: 'Pistol', smg: 'SMG', sniper: 'Sniper', shotgun: 'Shotgun',
      rocket: 'Rocket', raygun: 'Raygun', katana: 'Katana', spell: 'Fireball',
      monster: 'Monster', boss: 'World Boss', fireball: 'Fireball', fire: 'Fire'
    };

    let killcamContainer = this.deathScreen.querySelector('.killcam-container');
    if (!killcamContainer) {
      killcamContainer = document.createElement('div');
      killcamContainer.className = 'killcam-container';
      this.deathScreen.insertBefore(killcamContainer, this.deathScreen.firstChild);
    }

    const icon = weaponIcons[weapon] || weaponIcons.pistol;
    const weaponName = weaponNames[weapon] || weapon.toUpperCase();
    const hsHtml = isHeadshot ? '<div class="killcam-hs">HEADSHOT</div>' : '';

    killcamContainer.innerHTML = `
      <div class="killcam-title">KILLED BY</div>
      <div class="killcam-killer">
        <div class="killcam-weapon">
          ${icon}
          <span class="killcam-weapon-name">${weaponName}</span>
        </div>
        <div class="killcam-killer-name">${killerName || 'Unknown'}</div>
      </div>
      ${hsHtml}
    `;

    let spectateInfo = this.deathScreen.querySelector('.spectate-info');
    if (!spectateInfo) {
      spectateInfo = document.createElement('div');
      spectateInfo.className = 'spectate-info';
      this.deathScreen.appendChild(spectateInfo);
    }
    spectateInfo.innerHTML = `<span class="spectate-label">SPECTATING</span><span class="spectate-name">${killerName || 'Unknown'}</span>`;
  }

  updateSpectating(name) {
    const spectateInfo = this.deathScreen.querySelector('.spectate-info');
    if (spectateInfo) {
      spectateInfo.querySelector('.spectate-name').textContent = name || 'Unknown';
    }
  }

  updateSpellCooldown(current, max) {
    const spellUI = document.getElementById('spell-cooldown');
    if (!spellUI) return;

    const fill = spellUI.querySelector('.spell-fill');
    const text = spellUI.querySelector('.ability-text');
    const icon = spellUI.querySelector('.ability-icon');

    const percent = ((max - current) / max) * 100;
    if (fill) fill.style.width = `${percent}%`;

    if (current > 0) {
      if (text) {
        text.textContent = current.toFixed(1) + 's';
        text.classList.add('cooldown');
      }
      if (icon) icon.classList.add('on-cooldown');
    } else {
      if (text) {
        text.textContent = 'READY';
        text.classList.remove('cooldown');
      }
      if (icon) icon.classList.remove('on-cooldown');
    }
  }

  hideDeathScreen() {
    this.deathScreen.style.display = 'none';
    // Reset vignette on respawn
    if (this.lowHealthVignette) {
      this.lowHealthVignette.style.opacity = 0;
      this.lowHealthVignette.classList.remove('pulsing');
    }
  }

  updateMapName(name) {
    if (this.mapDisplay) this.mapDisplay.textContent = name;
    if (name === 'Nexus-Crossing') {
      this.setPayloadMode(true);
    } else {
      this.setPayloadMode(false);
    }
  }

  setPayloadMode(active) {
    if (this.payloadContainer) {
      this.payloadContainer.style.display = active ? 'flex' : 'none';
    }
  }

  updatePayloadProgress(state) {
    if (!this.payloadRed || !this.payloadBlue) return;
    if (state.red) {
      this.payloadRed.style.width = `${state.red.progress * 100}%`;
    }
    if (state.blue) {
      this.payloadBlue.style.width = `${state.blue.progress * 100}%`;
    }
  }

  updatePlayerCount(count) {
    this.playerCount.textContent = `Players: ${count}`;
  }

  updateCoins(coins, gained) {
    this.coins = coins;
    if (this.coinsDisplay) this.coinsDisplay.textContent = coins;
    if (this.shopCoins) this.shopCoins.textContent = coins;

    if (gained) {
      this.showCoinGain(gained);
    }
  }

  showCoinGain(amount) {
    const popup = document.createElement('div');
    popup.className = 'coin-popup';
    popup.textContent = `+${amount}`;
    document.getElementById('hud').appendChild(popup);
    setTimeout(() => popup.remove(), 1500);
  }

  setShopData(items, inventory) {
    this.shopData = items;
    this.inventory = inventory || [];
  }

  updateInventory(inventory) {
    this.inventory = inventory;
    this.renderShopItems();
  }

  showShopHint(show) {
    if (this.shopHint) {
      this.shopHint.classList.toggle('hidden', !show);
    }
  }

  toggleShop(show) {
    if (this.shopUI) {
      this.shopUI.classList.toggle('active', show);
      if (show) {
        this.renderShopItems();
      }
    }
  }

  isShopOpen() {
    return this.shopUI?.classList.contains('active');
  }

  renderShopItems() {
    if (!this.shopItems) return;

    this.shopItems.innerHTML = '';

    const weapons = this.shopData.filter(i => i.category === 'weapon');
    const ammo = this.shopData.filter(i => i.category === 'ammo');

    if (weapons.length > 0) {
      const header = document.createElement('div');
      header.className = 'shop-section-header';
      header.textContent = 'WEAPONS';
      this.shopItems.appendChild(header);
    }

    weapons.forEach(item => {
      const owned = this.inventory.some(w => w.type === item.type && w.rarity === item.rarity);
      const canAfford = this.coins >= item.price;

      const div = document.createElement('div');
      div.className = `shop-item ${item.rarity}`;
      if (owned) div.classList.add('owned');
      if (!canAfford && !owned) div.classList.add('cant-afford');

      div.innerHTML = `
        <div class="item-name ${item.rarity}">${item.name}</div>
        <div class="item-rarity ${item.rarity}">${item.rarity.toUpperCase()}</div>
        <div class="item-price">${item.price}</div>
      `;

      if (!owned && canAfford) {
        div.addEventListener('click', () => {
          if (this.onBuyCallback) {
            this.onBuyCallback(item.id);
          }
        });
      }

      this.shopItems.appendChild(div);
    });

    if (ammo.length > 0) {
      const header = document.createElement('div');
      header.className = 'shop-section-header';
      header.textContent = 'AMMUNITION';
      this.shopItems.appendChild(header);
    }

    ammo.forEach(item => {
      const canAfford = this.coins >= item.price;

      const div = document.createElement('div');
      div.className = 'shop-item ammo';
      if (!canAfford) div.classList.add('cant-afford');

      div.innerHTML = `
        <div class="item-name ammo">${item.name}</div>
        <div class="item-rarity ammo">CONSUMABLE</div>
        <div class="item-price">${item.price}</div>
      `;

      if (canAfford) {
        div.addEventListener('click', () => {
          if (this.onBuyCallback) {
            this.onBuyCallback(item.id);
          }
        });
      }

      this.shopItems.appendChild(div);
    });
  }

  onBuy(callback) {
    this.onBuyCallback = callback;
  }

  showBossHealth(health, maxHealth) {
    let container = document.getElementById('boss-health-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'boss-health-container';
      container.innerHTML = `
        <div class="boss-name">WORLD BOSS</div>
        <div class="boss-health-bar">
          <div class="boss-health-fill"></div>
        </div>
        <div class="boss-health-text"></div>
      `;
      document.getElementById('hud').appendChild(container);
    }

    container.style.display = 'block';
    const fill = container.querySelector('.boss-health-fill');
    const text = container.querySelector('.boss-health-text');
    const percent = Math.max(0, (health / maxHealth) * 100);
    fill.style.width = `${percent}%`;
    text.textContent = `${Math.ceil(health)} / ${maxHealth}`;
  }

  hideBossHealth() {
    const container = document.getElementById('boss-health-container');
    if (container) container.style.display = 'none';
  }

  updateBossTimer(seconds) {
    let timerEl = document.getElementById('boss-timer');

    if (seconds === null) {
      if (timerEl) timerEl.style.display = 'none';
      return;
    }

    if (!timerEl) {
      timerEl = document.createElement('div');
      timerEl.id = 'boss-timer';
      document.getElementById('hud').appendChild(timerEl);
    }

    timerEl.style.display = 'block';

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    timerEl.innerHTML = `
      <div class="timer-label">BOSS SPAWN</div>
      <div class="timer-value">${mins}:${secs.toString().padStart(2, '0')}</div>
    `;

    if (seconds <= 30) {
      timerEl.classList.add('warning');
    } else {
      timerEl.classList.remove('warning');
    }
  }

  showBossAlert(message) {
    let alertEl = document.getElementById('boss-alert');
    if (!alertEl) {
      alertEl = document.createElement('div');
      alertEl.id = 'boss-alert';
      document.getElementById('hud').appendChild(alertEl);
    }

    alertEl.textContent = message;
    alertEl.classList.add('show');

    setTimeout(() => {
      alertEl.classList.remove('show');
    }, 3000);
  }

  showAdminMessage(message, type = 'info') {
    let container = document.getElementById('admin-messages');
    if (!container) {
      container = document.createElement('div');
      container.id = 'admin-messages';
      document.getElementById('hud').appendChild(container);
    }

    const msgEl = document.createElement('div');
    msgEl.className = `admin-msg admin-msg-${type}`;
    msgEl.innerHTML = `<span class="admin-tag">ADMIN</span> ${message}`;
    container.appendChild(msgEl);

    setTimeout(() => {
      msgEl.classList.add('fade-out');
      setTimeout(() => msgEl.remove(), 500);
    }, 8000);
  }

  showServerAlert(data) {
    let container = document.getElementById('server-alerts');
    if (!container) {
      container = document.createElement('div');
      container.id = 'server-alerts';
      container.style.cssText = `
        position: fixed;
        top: 25%;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 10px;
        z-index: 1000;
        pointer-events: none;
      `;
      document.getElementById('hud').appendChild(container);
    }

    // For airdrop_warning, update existing element instead of creating new
    if (data.type === 'airdrop_warning') {
      let existingWarning = document.getElementById('airdrop-warning-alert');
      if (existingWarning) {
        existingWarning.innerHTML = `🪂 ${data.message} 🪂`;
        return;
      }
    }

    // Limit max alerts to 3
    while (container.children.length >= 3) {
      container.removeChild(container.firstChild);
    }

    const alertEl = document.createElement('div');

    // Add ID for airdrop_warning so we can update it
    if (data.type === 'airdrop_warning') {
      alertEl.id = 'airdrop-warning-alert';
    }

    let bgColor, textColor, borderColor, icon;
    switch (data.type) {
      case 'headshot':
        bgColor = 'rgba(255, 50, 50, 0.9)';
        textColor = '#fff';
        borderColor = '#ff0000';
        icon = '🎯';
        break;
      case 'doublekill':
        bgColor = 'rgba(255, 165, 0, 0.9)';
        textColor = '#fff';
        borderColor = '#ffa500';
        icon = '⚡';
        break;
      case 'triplekill':
        bgColor = 'rgba(255, 100, 0, 0.9)';
        textColor = '#fff';
        borderColor = '#ff6400';
        icon = '🔥';
        break;
      case 'ultrakill':
        bgColor = 'rgba(200, 0, 255, 0.9)';
        textColor = '#fff';
        borderColor = '#c800ff';
        icon = '💀';
        break;
      case 'monsterkill':
        bgColor = 'rgba(255, 0, 0, 0.95)';
        textColor = '#ffff00';
        borderColor = '#ff0000';
        icon = '👹';
        break;
      case 'airdrop_warning':
        bgColor = 'rgba(255, 170, 0, 0.9)';
        textColor = '#fff';
        borderColor = '#ffaa00';
        icon = '🪂';
        break;
      case 'airdrop':
        bgColor = 'rgba(255, 200, 0, 0.95)';
        textColor = '#000';
        borderColor = '#ffcc00';
        icon = '📦';
        break;
      default:
        bgColor = 'rgba(0, 200, 255, 0.9)';
        textColor = '#fff';
        borderColor = '#00c8ff';
        icon = '⭐';
    }

    alertEl.style.cssText = `
      background: ${bgColor};
      color: ${textColor};
      padding: 12px 30px;
      border-radius: 6px;
      border: 2px solid ${borderColor};
      font-family: 'Rajdhani', sans-serif;
      font-size: 24px;
      font-weight: bold;
      text-transform: uppercase;
      text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
      box-shadow: 0 0 20px ${borderColor}, 0 0 40px ${borderColor}40;
      animation: serverAlertPop 0.3s ease-out, serverAlertShake 0.5s ease-in-out 0.3s;
      opacity: 0;
    `;

    alertEl.innerHTML = `${icon} ${data.message} ${icon}`;
    container.appendChild(alertEl);

    requestAnimationFrame(() => {
      alertEl.style.opacity = '1';
    });

    const style = document.createElement('style');
    style.textContent = `
      @keyframes serverAlertPop {
        0% { transform: scale(0.5); opacity: 0; }
        70% { transform: scale(1.1); }
        100% { transform: scale(1); opacity: 1; }
      }
      @keyframes serverAlertShake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }
    `;
    if (!document.getElementById('server-alert-styles')) {
      style.id = 'server-alert-styles';
      document.head.appendChild(style);
    }

    // Different display times based on type
    let displayTime = 3000;
    if (data.type === 'airdrop_warning') {
      displayTime = 1500; // Shorter for countdown updates
    } else if (data.type === 'airdrop') {
      displayTime = 4000; // Longer for airdrop announcements
    }

    setTimeout(() => {
      alertEl.style.transition = 'opacity 0.5s, transform 0.5s';
      alertEl.style.opacity = '0';
      alertEl.style.transform = 'scale(0.8) translateY(-20px)';
      setTimeout(() => alertEl.remove(), 500);
    }, displayTime);
  }

  showBurnEffect(active) {
    let overlay = document.getElementById('burn-overlay');

    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'burn-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 50;
        opacity: 0;
        transition: opacity 0.3s;
        background: radial-gradient(ellipse at center, transparent 50%, rgba(255, 100, 0, 0.4) 100%);
        box-shadow: inset 0 0 100px rgba(255, 50, 0, 0.5);
      `;
      document.getElementById('hud').appendChild(overlay);

      const style = document.createElement('style');
      style.textContent = `
        @keyframes burnPulse {
          0%, 100% { opacity: 0.6; box-shadow: inset 0 0 100px rgba(255, 50, 0, 0.5); }
          50% { opacity: 0.8; box-shadow: inset 0 0 150px rgba(255, 80, 0, 0.7); }
        }
      `;
      document.head.appendChild(style);
    }

    if (active) {
      overlay.style.opacity = '1';
      overlay.style.animation = 'burnPulse 0.5s ease-in-out infinite';
    } else {
      overlay.style.opacity = '0';
      overlay.style.animation = 'none';
    }
  }

  showWallrideIndicator(active) {
    let indicator = document.getElementById('wallride-indicator');

    if (!indicator) {
      indicator = document.createElement('div');
      indicator.id = 'wallride-indicator';
      indicator.style.cssText = `
        position: fixed;
        bottom: 150px;
        left: 50%;
        transform: translateX(-50%);
        padding: 8px 20px;
        background: linear-gradient(135deg, rgba(0, 255, 200, 0.3), rgba(0, 150, 255, 0.3));
        border: 2px solid #00ffcc;
        border-radius: 4px;
        font-family: 'Orbitron', monospace;
        font-size: 14px;
        color: #00ffcc;
        text-transform: uppercase;
        letter-spacing: 2px;
        pointer-events: none;
        z-index: 60;
        opacity: 0;
        transition: opacity 0.15s;
        text-shadow: 0 0 10px #00ffcc;
        box-shadow: 0 0 20px rgba(0, 255, 200, 0.3);
      `;
      indicator.textContent = 'WALLRIDE';
      document.getElementById('hud').appendChild(indicator);
    }

    indicator.style.opacity = active ? '1' : '0';
  }

  updateRoundTimer(timeRemaining, phase) {
    let timerEl = document.getElementById('round-timer');

    if (!timerEl) {
      timerEl = document.createElement('div');
      timerEl.id = 'round-timer';
      document.getElementById('hud').appendChild(timerEl);
    }

    timerEl.style.display = 'block';

    const mins = Math.floor(timeRemaining / 60);
    const secs = timeRemaining % 60;

    if (phase === 'intermission') {
      timerEl.innerHTML = `
        <div class="round-timer-label">NEXT ROUND</div>
        <div class="round-timer-value intermission">${secs}</div>
      `;
      timerEl.classList.add('intermission');
    } else {
      timerEl.innerHTML = `
        <div class="round-timer-label">TIME LEFT</div>
        <div class="round-timer-value">${mins}:${secs.toString().padStart(2, '0')}</div>
      `;
      timerEl.classList.remove('intermission');

      if (timeRemaining <= 30) {
        timerEl.classList.add('ending');
      } else {
        timerEl.classList.remove('ending');
      }
    }
  }

  showRoundEnd(rankings) {
    let screen = document.getElementById('round-end-screen');

    if (!screen) {
      screen = document.createElement('div');
      screen.id = 'round-end-screen';
      document.getElementById('hud').appendChild(screen);
    }

    const winner = rankings[0];
    const podium = rankings.slice(0, 3);

    let rankingsHtml = '';
    rankings.forEach((player, index) => {
      const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
      rankingsHtml += `
        <div class="ranking-row ${index < 3 ? 'top-three' : ''}">
          <span class="ranking-pos">${index + 1}</span>
          <span class="ranking-medal">${medal}</span>
          <span class="ranking-name">${player.name}</span>
          <span class="ranking-kills">${player.kills} K</span>
          <span class="ranking-deaths">${player.deaths} D</span>
          <span class="ranking-score">${player.score}</span>
        </div>
      `;
    });

    screen.innerHTML = `
      <div class="round-end-overlay"></div>
      <div class="round-end-content">
        <h1 class="round-end-title">ROUND OVER</h1>
        <div class="round-winner">
          <div class="winner-label">WINNER</div>
          <div class="winner-name">${winner?.name || 'N/A'}</div>
          <div class="winner-stats">${winner?.kills || 0} KILLS | ${winner?.score || 0} POINTS</div>
        </div>
        <div class="rankings-container">
          <div class="rankings-header">
            <span>#</span>
            <span></span>
            <span>PLAYER</span>
            <span>K</span>
            <span>D</span>
            <span>SCORE</span>
          </div>
          <div class="rankings-body">
            ${rankingsHtml}
          </div>
        </div>
        <div class="next-round-info">
          <span>Next round starting soon...</span>
        </div>
      </div>
    `;

    screen.style.display = 'flex';
  }

  hideRoundEnd() {
    const screen = document.getElementById('round-end-screen');
    if (screen) {
      screen.style.display = 'none';
    }
  }

  showRoundStart() {
    let popup = document.getElementById('round-start-popup');

    if (!popup) {
      popup = document.createElement('div');
      popup.id = 'round-start-popup';
      document.getElementById('hud').appendChild(popup);
    }

    popup.innerHTML = `
      <div class="round-start-text">ROUND START</div>
      <div class="round-start-sub">Fight!</div>
    `;
    popup.classList.add('show');

    setTimeout(() => {
      popup.classList.remove('show');
    }, 3000);
  }
}

