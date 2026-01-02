import * as THREE from 'three';
import { Game } from './Game.js';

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

