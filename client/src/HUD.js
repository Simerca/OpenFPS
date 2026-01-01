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

  showHitmarker(isHeadshot = false) {
    this.hitmarker.classList.remove('active', 'headshot');
    void this.hitmarker.offsetWidth;
    this.hitmarker.classList.add('active');
    if (isHeadshot) {
      this.hitmarker.classList.add('headshot');
    }
  }

  updateHealth(health) {
    const clampedHealth = Math.max(0, Math.min(100, health));
    this.healthBar.style.width = `${clampedHealth}%`;
    this.healthValue.textContent = Math.round(clampedHealth);
    
    if (clampedHealth < 30) {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff0033, #ff3366)';
    } else if (clampedHealth < 60) {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff6600, #ffaa00)';
    } else {
      this.healthBar.style.background = 'linear-gradient(90deg, #ff3366, #ff6b35)';
    }
  }

  showDamageIndicator() {
    const indicator = document.createElement('div');
    indicator.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      background: radial-gradient(transparent 30%, rgba(255, 0, 0, 0.3) 100%);
      animation: damageFlash 0.3s ease-out forwards;
      z-index: 99;
    `;
    
    const style = document.createElement('style');
    style.textContent = `
      @keyframes damageFlash {
        0% { opacity: 1; }
        100% { opacity: 0; }
      }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(indicator);
    setTimeout(() => indicator.remove(), 300);
  }

  addKillFeed(killerName, victimName, isHeadshot = false) {
    const entry = document.createElement('div');
    entry.className = 'kill-entry';
    if (isHeadshot) entry.classList.add('headshot');
    
    const hsText = isHeadshot ? ' [HEADSHOT]' : '';
    entry.textContent = `${killerName} eliminated ${victimName}${hsText}`;
    
    this.killFeed.insertBefore(entry, this.killFeed.firstChild);
    
    setTimeout(() => entry.remove(), 4000);
    
    while (this.killFeed.children.length > 5) {
      this.killFeed.lastChild.remove();
    }
  }

  showDeathScreen() {
    this.deathScreen.style.display = 'flex';
  }

  hideDeathScreen() {
    this.deathScreen.style.display = 'none';
  }

  updatePlayerCount(count) {
    this.playerCount.textContent = `Players: ${count}`;
  }
}

