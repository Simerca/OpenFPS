# MMOFPS

Browser-based multiplayer first-person shooter built with Three.js and Socket.io.

---

## Overview

Real-time multiplayer arena combat game featuring:
- Fast-paced FPS gameplay with movement abilities
- Multiple arenas with unique layouts
- 7 weapons with rarity system
- PvE elements: AI monsters and World Boss
- Progression system with XP, levels, and coins
- In-game shop for weapon upgrades
- Payload game mode with team-based objectives
- Built-in map editor
- Minecraft-style player skins

---

## Tech Stack

| Component | Technology |
|-----------|------------|
| Rendering | Three.js |
| Networking | Socket.io |
| Bundler | Vite |
| Server | Node.js |
| Player Models | skinview3d |

---

## Quick Start

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:3001
- Admin Panel: http://localhost:3001/admin

---

## Project Structure

```
MMOFPS/
├── client/
│   ├── src/
│   │   ├── Game.js           # Main game controller
│   │   ├── Player.js         # Player entity logic
│   │   ├── WeaponSystem.js   # Weapons, projectiles, effects
│   │   ├── World.js          # Map rendering
│   │   ├── HUD.js            # UI components
│   │   ├── Network.js        # Socket.io client
│   │   ├── MapData.js        # Arena definitions
│   │   ├── MapLoader.js      # Custom map loader
│   │   ├── MinecraftSkin.js  # Player skin renderer
│   │   ├── VoiceChat.js      # Jitsi voice integration
│   │   ├── Graphics/         # Textures and assets
│   │   ├── Sound/            # Audio files
│   │   └── editor/
│   │       └── MapEditor.js  # Visual map editor
│   ├── public/
│   │   └── maps/             # Custom map files
│   ├── index.html            # Game client
│   └── editor.html           # Map editor
├── server/
│   └── src/
│       ├── index.js          # Game server
│       ├── GameState.js      # State management
│       └── constants.js      # Weapons, maps, shop config
└── package.json              # Workspace config
```

---

## Weapons

| Weapon | Damage | Fire Rate | Type |
|--------|--------|-----------|------|
| Pistol | 25 | 400ms | Hitscan |
| SMG | 15 | 80ms | Hitscan |
| Sniper | 100 | 1500ms | Hitscan + Scope |
| Shotgun | 15x8 | 900ms | Spread |
| Rocket | 120 | 1800ms | Projectile + AOE |
| Ray Gun | 8/tick | Continuous | Beam |
| Katana | 75 | 500ms | Melee |

Rarity multipliers:
- Common: 1.0x
- Rare: 1.25x
- Legendary: 1.5x

---

## Arenas

| Arena | Mode | Features |
|-------|------|----------|
| Hyper-Arena | Classic | Multi-level platforms, wallride corridors |
| Neo-Citadel | Classic | Vertical combat, central obelisk |
| Nexus-Crossing | Payload | Team spawns, dual payload tracks |

---

## Controls

| Action | Key |
|--------|-----|
| Move | ZQSD / WASD |
| Aim | Mouse |
| Shoot | Left Click |
| Zoom (Sniper) | Right Click |
| Jump | Space |
| Dash | Shift |
| Reload | R |
| Spell (AOE) | F |
| Shop | E |
| Scoreboard | Tab |
| Weapons | 1-7 |

---

## Game Systems

### Progression
- Gain XP from kills and monster elimination
- Level up to increase max health (+20 per level)
- Earn coins to spend in the shop

### World Boss
- Spawns periodically (3 minute intervals)
- 2000 HP, multiple attack patterns
- Fireballs: targeted, spread, barrage, spiral
- Rewards distributed to all alive players

### Airdrops
- Spawn every 2 minutes
- Contain legendary weapons
- 60 second ground timeout

### Payload Mode (arena_3)
- Two teams: Red and Blue
- Push payload to center to win
- Proximity-based pushing
- Auto team balancing

---

## Map Editor

Access at `http://localhost:5173/editor.html`

Features:
- Visual placement of all map elements
- Transform controls (move, rotate, scale)
- Snap-to-grid system
- Export to JSON format
- Load/save functionality

Element types:
- Platforms, walls, towers
- Ramps, wallrides, pillars
- Spawn points, teleporters
- Health pickups, monster spawns
- Jump zones, shop zone

---

## Admin Panel

Access at `http://localhost:3001/admin`

Capabilities:
- Server status monitoring
- Boss spawn/kill control
- Map switching
- Broadcast admin messages

Default key: `mmofps-admin-2026` (configurable via `ADMIN_KEY` env var)

---

## Configuration

### Server

| Variable | Default | Description |
|----------|---------|-------------|
| `ADMIN_KEY` | `mmofps-admin-2026` | Admin API authentication |
| Port | 3001 | Server port (hardcoded) |
| Tick Rate | 60 | Server update frequency |

### Game Settings

| Setting | Value |
|---------|-------|
| Round Duration | 5 minutes |
| Intermission | 30 seconds |
| Boss Interval | 3 minutes |
| Airdrop Interval | 2 minutes |
| Monster Respawn | 30 seconds |

---

## Custom Maps

Place JSON files in `client/public/maps/` and register in `client/public/maps/index.json`.

Map format:
```json
{
  "_meta": {
    "author": "Author Name",
    "version": "1.0"
  },
  "name": "Map Name",
  "mode": "classic",
  "ground": { "size": [160, 1, 160], "color": 3816010 },
  "platforms": [],
  "walls": [],
  "towers": [],
  "ramps": [],
  "wallrides": [],
  "wallridePlatforms": [],
  "pillars": [],
  "decorations": { "positions": [], "lights": [] }
}
```

---

## Network Protocol

### Client Events
- `playerUpdate` - Position, rotation, velocity
- `shoot` - Weapon fire with hit detection
- `meleeAttack` - Katana attacks
- `shootMonster` / `shootBoss` - PvE damage
- `rocketExplosion` - AOE damage calculation
- `castSpell` - AOE spell placement
- `switchWeapon` - Weapon selection
- `buyItem` - Shop purchases

### Server Events
- `gameState` - Full state broadcast (60 Hz)
- `playerHit` / `playerDeath` - Damage events
- `monsterHit` / `monsterDeath` - PvE events
- `bossSpawn` / `bossHit` / `bossDeath` - Boss events
- `airdropSpawn` / `airdropCollected` - Airdrop events
- `roundTimer` / `roundEnd` / `roundStart` - Round lifecycle
- `mapChange` - Arena transitions

---

## Scripts

```bash
# Development (client + server)
npm run dev

# Client only
npm run dev:client

# Server only
npm run dev:server

# Production build
npm run build
```

---

## Skybox

Default skybox located at `client/src/Graphics/sky_17_2k/sky_17_cubemap_2k/`.

Faces: `px.png`, `nx.png`, `py.png`, `ny.png`, `pz.png`, `nz.png`

---

## Audio

Sound effects in `client/src/Sound/`:
- Weapon sounds per type
- Impact sounds (bullet, fireball, punch)
- Kill streak announcements
- Ambient (insects)
- Music tracks (1-6)

---

## License

Private project.

