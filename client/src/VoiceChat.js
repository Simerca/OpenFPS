export class VoiceChat {
  constructor(game) {
    this.game = game;
    this.api = null;
    this.isConnected = false;
    this.isMuted = false;
    this.isVideoEnabled = false;
    this.nearbyPlayers = new Map();
    this.proximityRadius = 20;
    this.roomName = null;
    this.playerName = '';
    this.jitsiDomain = 'meet.jit.si';
    
    this.container = null;
    this.videoContainer = null;
    this.connectionFailed = false;
    this.createUI();
  }
  
  createUI() {
    this.container = document.createElement('div');
    this.container.id = 'voice-chat-container';
    this.container.innerHTML = `
      <div id="voice-controls">
        <button id="voice-toggle" class="voice-btn" title="Toggle Voice (V)">
          <span class="icon">🎤</span>
        </button>
        <button id="video-toggle" class="voice-btn" title="Toggle Video (B)">
          <span class="icon">📷</span>
        </button>
        <div id="voice-status">Off</div>
        <button id="voice-close" class="voice-btn voice-close" title="Hide">✕</button>
      </div>
      <div id="nearby-videos"></div>
      <div id="jitsi-container" style="display:none;"></div>
    `;
    document.body.appendChild(this.container);
    
    const style = document.createElement('style');
    style.textContent = `
      #voice-chat-container {
        position: fixed;
        top: 10px;
        right: 10px;
        z-index: 1000;
        pointer-events: auto;
      }
      
      #voice-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        background: rgba(0, 0, 0, 0.7);
        padding: 8px 12px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      
      .voice-btn {
        width: 36px;
        height: 36px;
        border: none;
        border-radius: 50%;
        background: rgba(60, 60, 60, 0.8);
        color: white;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }
      
      .voice-btn:hover {
        background: rgba(80, 80, 80, 0.9);
        transform: scale(1.1);
      }
      
      .voice-btn.active {
        background: #22cc66;
      }
      
      .voice-btn.muted {
        background: #cc4444;
      }
      
      .voice-close {
        width: 24px;
        height: 24px;
        font-size: 12px;
        background: rgba(80, 40, 40, 0.8);
      }
      
      .voice-btn .icon {
        font-size: 16px;
      }
      
      #voice-status {
        color: #888;
        font-size: 12px;
        font-family: monospace;
        min-width: 80px;
      }
      
      #voice-status.connected {
        color: #22cc66;
      }
      
      #nearby-videos {
        display: flex;
        flex-direction: column;
        gap: 8px;
        margin-top: 8px;
        max-height: 300px;
        overflow-y: auto;
      }
      
      .nearby-player-video {
        width: 150px;
        height: 100px;
        background: rgba(0, 0, 0, 0.8);
        border-radius: 8px;
        overflow: hidden;
        position: relative;
        border: 2px solid rgba(255, 255, 255, 0.2);
      }
      
      .nearby-player-video video {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      
      .nearby-player-video .player-name {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: rgba(0, 0, 0, 0.7);
        color: white;
        font-size: 11px;
        padding: 4px 8px;
        text-align: center;
        font-family: monospace;
      }
      
      .nearby-player-video .distance-indicator {
        position: absolute;
        top: 4px;
        right: 4px;
        background: rgba(0, 0, 0, 0.6);
        color: #00ffcc;
        font-size: 10px;
        padding: 2px 6px;
        border-radius: 4px;
        font-family: monospace;
      }
      
      .nearby-player-video .speaking-indicator {
        position: absolute;
        top: 4px;
        left: 4px;
        width: 12px;
        height: 12px;
        background: #22cc66;
        border-radius: 50%;
        opacity: 0;
        transition: opacity 0.2s;
      }
      
      .nearby-player-video.speaking .speaking-indicator {
        opacity: 1;
        animation: pulse 0.5s infinite;
      }
      
      @keyframes pulse {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.3); opacity: 0.7; }
      }
      
      #jitsi-container {
        position: fixed;
        bottom: 0;
        right: 0;
        width: 300px;
        height: 200px;
        opacity: 0.01;
        pointer-events: none;
        z-index: -1;
      }
      
      #jitsi-container iframe {
        width: 100% !important;
        height: 100% !important;
      }
    `;
    document.head.appendChild(style);
    
    document.getElementById('voice-toggle').addEventListener('click', () => this.toggleVoice());
    document.getElementById('video-toggle').addEventListener('click', () => this.toggleVideo());
    document.getElementById('voice-close').addEventListener('click', () => this.hide());
    
    document.addEventListener('keydown', (e) => {
      if (e.code === 'KeyV' && !e.repeat && document.pointerLockElement) {
        this.toggleVoice();
      }
      if (e.code === 'KeyB' && !e.repeat && document.pointerLockElement) {
        this.toggleVideo();
      }
    });
  }
  
  init(playerName, roomId) {
    this.playerName = playerName;
    this.roomName = `mmofpsproximitychat2026${roomId}`;
    this.loadJitsiScript();
  }
  
  loadJitsiScript() {
    if (window.JitsiMeetExternalAPI) {
      console.log('Jitsi API already loaded');
      this.connectToRoom();
      return;
    }
    
    document.getElementById('voice-status').textContent = 'Loading...';
    
    const script = document.createElement('script');
    script.src = 'https://meet.jit.si/external_api.js';
    script.onload = () => {
      console.log('Jitsi API loaded');
      setTimeout(() => this.connectToRoom(), 500);
    };
    script.onerror = () => {
      console.error('Failed to load Jitsi API');
      document.getElementById('voice-status').textContent = 'Unavailable';
      this.connectionFailed = true;
    };
    document.head.appendChild(script);
  }
  
  connectToRoom() {
    if (this.api) {
      this.api.dispose();
    }
    
    const container = document.getElementById('jitsi-container');
    container.style.cssText = 'position:fixed;bottom:0;right:0;width:300px;height:200px;opacity:0.01;pointer-events:none;z-index:-1;';
    
    document.getElementById('voice-status').textContent = 'Connecting...';
    
    try {
      this.api = new window.JitsiMeetExternalAPI(this.jitsiDomain, {
        roomName: this.roomName,
        parentNode: container,
        width: 300,
        height: 200,
        configOverwrite: {
          startWithAudioMuted: true,
          startWithVideoMuted: true,
          prejoinPageEnabled: false,
          prejoinConfig: { enabled: false },
          disableDeepLinking: true,
          enableWelcomePage: false,
          enableClosePage: false,
          disableInviteFunctions: true,
          toolbarButtons: [],
          hideConferenceSubject: true,
          hideConferenceTimer: true,
          disableRemoteMute: true,
          remoteVideoMenu: { disableKick: true },
          disableProfile: true,
          enableNoisyMicDetection: false,
          enableNoAudioDetection: false,
          resolution: 180,
          disableSimulcast: true,
          enableLayerSuspension: true,
          p2p: { enabled: false },
          constraints: {
            video: {
              height: { ideal: 180, max: 180 },
              width: { ideal: 240, max: 240 }
            }
          }
        },
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          SHOW_BRAND_WATERMARK: false,
          TOOLBAR_BUTTONS: [],
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
          HIDE_INVITE_MORE_HEADER: true,
          MOBILE_APP_PROMO: false,
          SHOW_CHROME_EXTENSION_BANNER: false,
          DISABLE_PRESENCE_STATUS: true,
          DISABLE_TRANSCRIPTION_SUBTITLES: true
        },
        userInfo: {
          displayName: this.playerName
        }
      });
      
      this.api.addListener('videoConferenceJoined', () => {
        console.log('Jitsi: Conference joined');
        this.isConnected = true;
        this.isMuted = true;
        this.updateStatus();
      });
      
      this.api.addListener('videoConferenceLeft', () => {
        console.log('Jitsi: Conference left');
        this.isConnected = false;
        this.updateStatus();
      });
      
      this.api.addListener('participantJoined', (data) => {
        console.log('Jitsi: Participant joined', data);
        this.onParticipantJoined(data);
      });
      
      this.api.addListener('participantLeft', (data) => {
        this.onParticipantLeft(data);
      });
      
      this.api.addListener('dominantSpeakerChanged', (data) => {
        this.onDominantSpeakerChanged(data);
      });
      
      this.api.addListener('readyToClose', () => {
        console.log('Jitsi: Ready to close');
      });
      
      this.api.addListener('browserSupport', (data) => {
        console.log('Jitsi: Browser support', data);
      });
      
      this.api.addListener('errorOccurred', (data) => {
        console.error('Jitsi error:', data);
        if (data.error === 'conference.connectionError.membersOnly') {
          document.getElementById('voice-status').textContent = 'Room locked';
          this.connectionFailed = true;
        }
      });
      
      setTimeout(() => {
        if (!this.isConnected) {
          document.getElementById('voice-status').textContent = 'Unavailable';
          this.connectionFailed = true;
        }
      }, 10000);
      
    } catch (e) {
      console.error('Jitsi initialization error:', e);
      document.getElementById('voice-status').textContent = 'Error';
    }
  }
  
  toggleVoice() {
    if (this.connectionFailed) {
      this.connectionFailed = false;
      document.getElementById('voice-status').textContent = 'Reconnecting...';
      this.connectToRoom();
      return;
    }
    
    if (!this.api || !this.isConnected) {
      document.getElementById('voice-status').textContent = 'Not ready...';
      return;
    }
    
    this.isMuted = !this.isMuted;
    this.api.executeCommand('toggleAudio');
    
    const btn = document.getElementById('voice-toggle');
    btn.classList.toggle('active', !this.isMuted);
    btn.classList.toggle('muted', this.isMuted);
    btn.querySelector('.icon').textContent = this.isMuted ? '🔇' : '🎤';
    
    this.updateStatus();
  }
  
  toggleVideo() {
    if (!this.api || !this.isConnected) return;
    
    this.isVideoEnabled = !this.isVideoEnabled;
    this.api.executeCommand('toggleVideo');
    
    const btn = document.getElementById('video-toggle');
    btn.classList.toggle('active', this.isVideoEnabled);
    btn.querySelector('.icon').textContent = this.isVideoEnabled ? '📹' : '📷';
  }
  
  updateStatus() {
    const status = document.getElementById('voice-status');
    if (!this.isConnected) {
      status.textContent = 'Offline';
      status.classList.remove('connected');
    } else {
      status.textContent = this.isMuted ? 'Ready (V)' : 'LIVE 🔴';
      status.classList.toggle('connected', !this.isMuted);
    }
  }
  
  onParticipantJoined(data) {
    const participantId = data.id;
    const displayName = data.displayName || 'Unknown';
    
    this.nearbyPlayers.set(participantId, {
      id: participantId,
      name: displayName,
      distance: 0,
      volume: 1,
      isSpeaking: false
    });
  }
  
  onParticipantLeft(data) {
    const participantId = data.id;
    this.nearbyPlayers.delete(participantId);
    
    const videoEl = document.getElementById(`video-${participantId}`);
    if (videoEl) videoEl.remove();
  }
  
  onDominantSpeakerChanged(data) {
    this.nearbyPlayers.forEach((player, id) => {
      player.isSpeaking = (id === data.id);
      const videoEl = document.getElementById(`video-${id}`);
      if (videoEl) {
        videoEl.classList.toggle('speaking', player.isSpeaking);
      }
    });
  }
  
  updateProximity(localPosition, remotePlayers) {
    if (!this.api || !this.isConnected) return;
    
    remotePlayers.forEach((playerMesh, playerId) => {
      if (!playerMesh.visible || playerMesh.userData.isDead) return;
      
      const playerName = playerMesh.userData.name;
      const distance = localPosition.distanceTo(playerMesh.position);
      
      let jitsiParticipant = null;
      this.nearbyPlayers.forEach((p, id) => {
        if (p.name === playerName) {
          jitsiParticipant = { id, data: p };
        }
      });
      
      if (jitsiParticipant) {
        const { id, data } = jitsiParticipant;
        data.distance = distance;
        
        if (distance <= this.proximityRadius) {
          const volume = Math.max(0, 1 - (distance / this.proximityRadius));
          data.volume = volume;
          
          this.setParticipantVolume(id, volume);
          this.updateVideoUI(id, data, playerMesh);
          
          if (playerMesh.userData.voiceIndicator) {
            playerMesh.userData.voiceIndicator.visible = data.volume > 0.1;
            const pulse = 1 + Math.sin(Date.now() / 200) * (data.isSpeaking ? 0.3 : 0.1);
            playerMesh.userData.voiceIndicator.scale.setScalar(0.4 * pulse);
            playerMesh.userData.voiceIndicator.material.opacity = data.isSpeaking ? 1 : 0.6;
          }
        } else {
          data.volume = 0;
          this.setParticipantVolume(id, 0);
          this.removeVideoUI(id);
          
          if (playerMesh.userData.voiceIndicator) {
            playerMesh.userData.voiceIndicator.visible = false;
          }
        }
      } else {
        if (playerMesh.userData.voiceIndicator) {
          playerMesh.userData.voiceIndicator.visible = false;
        }
      }
    });
    
    this.nearbyPlayers.forEach((data, id) => {
      if (data.distance > this.proximityRadius) {
        this.removeVideoUI(id);
      }
    });
  }
  
  setParticipantVolume(participantId, volume) {
    if (!this.api) return;
    
    try {
      this.api.executeCommand('setParticipantVolume', participantId, volume);
    } catch (e) {}
  }
  
  updateVideoUI(participantId, playerData, playerMesh) {
    const container = document.getElementById('nearby-videos');
    let videoEl = document.getElementById(`video-${participantId}`);
    
    if (!videoEl) {
      videoEl = document.createElement('div');
      videoEl.id = `video-${participantId}`;
      videoEl.className = 'nearby-player-video';
      videoEl.innerHTML = `
        <div class="speaking-indicator"></div>
        <div class="player-name">${playerData.name}</div>
        <div class="distance-indicator">${Math.round(playerData.distance)}m</div>
      `;
      container.appendChild(videoEl);
    }
    
    const distEl = videoEl.querySelector('.distance-indicator');
    if (distEl) {
      distEl.textContent = `${Math.round(playerData.distance)}m`;
    }
    
    videoEl.classList.toggle('speaking', playerData.isSpeaking);
    
    const volumePercent = Math.round(playerData.volume * 100);
    videoEl.style.borderColor = `rgba(34, 204, 102, ${playerData.volume})`;
  }
  
  removeVideoUI(participantId) {
    const videoEl = document.getElementById(`video-${participantId}`);
    if (videoEl) videoEl.remove();
  }
  
  disconnect() {
    if (this.api) {
      this.api.dispose();
      this.api = null;
    }
    this.isConnected = false;
    this.nearbyPlayers.clear();
    document.getElementById('nearby-videos').innerHTML = '';
    this.updateStatus();
  }
  
  hide() {
    this.disconnect();
    this.container.style.display = 'none';
  }
}

