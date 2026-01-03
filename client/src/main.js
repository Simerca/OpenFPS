import * as THREE from 'three';
import { Game } from './Game.js';
import { MAPS } from './MapData.js';

function populateMapSelector() {
  const mapCardsContainer = document.querySelector('.map-cards');
  const mapSelectInput = document.getElementById('map-select');
  if (!mapCardsContainer || !mapSelectInput) return;

  mapCardsContainer.innerHTML = '';

  const romanNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  let index = 0;
  let firstMapKey = null;

  for (const [key, mapData] of Object.entries(MAPS)) {
    if (!firstMapKey) firstMapKey = key;

    const card = document.createElement('div');
    card.className = 'map-card' + (index === 0 ? ' active' : '');
    card.dataset.map = key;

    const mode = mapData.mode || 'Classic';
    const modeClass = mode.toLowerCase();

    card.innerHTML = `
      <div class="map-icon ${modeClass}">${romanNumerals[index] || (index + 1)}</div>
      <div class="map-info">
        <span class="map-name">${mapData.name}</span>
        <span class="map-mode">${mode}</span>
      </div>
    `;

    card.addEventListener('click', () => {
      document.querySelectorAll('.map-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      mapSelectInput.value = key;
    });

    mapCardsContainer.appendChild(card);
    index++;
  }

  if (firstMapKey) {
    mapSelectInput.value = firstMapKey;
  }
}

document.addEventListener('DOMContentLoaded', populateMapSelector);

const game = new Game();
game.init();

// Fullscreen button
const fullscreenBtn = document.getElementById('fullscreen-btn');
if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        fullscreenBtn.textContent = '⛶ Exit Fullscreen';
        fullscreenBtn.classList.add('active');
      }).catch(err => {
        console.log('Fullscreen error:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        fullscreenBtn.textContent = '⛶ Fullscreen';
        fullscreenBtn.classList.remove('active');
      });
    }
  });

  // Update button state when fullscreen changes (e.g., pressing Escape)
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) {
      fullscreenBtn.textContent = '⛶ Exit Fullscreen';
      fullscreenBtn.classList.add('active');
    } else {
      fullscreenBtn.textContent = '⛶ Fullscreen';
      fullscreenBtn.classList.remove('active');
    }
  });
}

