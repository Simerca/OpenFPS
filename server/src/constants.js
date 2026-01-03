export const WEAPONS = {
  pistol: {
    name: 'Pistol',
    damage: 25,
    fireRate: 400,
    range: 100,
    ammo: 12,
    reloadTime: 1500
  },
  smg: {
    name: 'SMG',
    damage: 15,
    fireRate: 80,
    range: 120,
    ammo: 30,
    reloadTime: 2000
  },
  sniper: {
    name: 'Sniper',
    damage: 100,
    fireRate: 1500,
    range: 500,
    ammo: 5,
    reloadTime: 3000
  },
  shotgun: {
    name: 'Shotgun',
    damage: 15,
    fireRate: 900,
    range: 40,
    ammo: 6,
    reloadTime: 2500,
    pellets: 8,
    spread: 0.25
  },
  rocket: {
    name: 'Rocket Launcher',
    damage: 120,
    fireRate: 1800,
    range: 200,
    ammo: 4,
    reloadTime: 3500,
    explosionRadius: 8,
    projectileSpeed: 45
  },
  raygun: {
    name: 'Ray Gun',
    damage: 8,
    fireRate: 50,
    range: 30,
    ammo: 100,
    reloadTime: 0,
    isBeam: true,
    chargeTime: 3000,
    rechargeRate: 500
  },
  katana: {
    name: 'Katana',
    damage: 75,
    fireRate: 500,
    range: 5,
    ammo: 1,
    reloadTime: 0,
    isMelee: true
  }
};

export const WEAPON_RARITIES = {
  common: { multiplier: 1.0, color: 0x888888 },
  rare: { multiplier: 1.25, color: 0x4488ff },
  legendary: { multiplier: 1.5, color: 0xffaa00 }
};

export const SHOP_ITEMS = [
  { id: 'pistol_rare', type: 'pistol', rarity: 'rare', price: 100, name: 'Pistol Rare', category: 'weapon' },
  { id: 'pistol_legendary', type: 'pistol', rarity: 'legendary', price: 300, name: 'Pistol Legendary', category: 'weapon' },
  { id: 'smg_rare', type: 'smg', rarity: 'rare', price: 150, name: 'SMG Rare', category: 'weapon' },
  { id: 'smg_legendary', type: 'smg', rarity: 'legendary', price: 400, name: 'SMG Legendary', category: 'weapon' },
  { id: 'sniper_rare', type: 'sniper', rarity: 'rare', price: 250, name: 'Sniper Rare', category: 'weapon' },
  { id: 'sniper_legendary', type: 'sniper', rarity: 'legendary', price: 600, name: 'Sniper Legendary', category: 'weapon' },
  { id: 'shotgun_rare', type: 'shotgun', rarity: 'rare', price: 350, name: 'Shotgun Rare', category: 'weapon' },
  { id: 'shotgun_legendary', type: 'shotgun', rarity: 'legendary', price: 700, name: 'Shotgun Legendary', category: 'weapon' },
  { id: 'rocket_rare', type: 'rocket', rarity: 'rare', price: 500, name: 'Rocket Rare', category: 'weapon' },
  { id: 'rocket_legendary', type: 'rocket', rarity: 'legendary', price: 900, name: 'Rocket Legendary', category: 'weapon' },
  { id: 'ammo_pistol', type: 'pistol', price: 15, name: 'Pistol Ammo x24', amount: 24, category: 'ammo' },
  { id: 'ammo_smg', type: 'smg', price: 20, name: 'SMG Ammo x60', amount: 60, category: 'ammo' },
  { id: 'ammo_sniper', type: 'sniper', price: 25, name: 'Sniper Ammo x10', amount: 10, category: 'ammo' },
  { id: 'ammo_shotgun', type: 'shotgun', price: 30, name: 'Shotgun Ammo x12', amount: 12, category: 'ammo' },
  { id: 'ammo_rocket', type: 'rocket', price: 50, name: 'Rocket Ammo x8', amount: 8, category: 'ammo' }
];

export const MAPS = {
  arena_1: {
    SPAWN_POINTS: [
      { x: 0, y: 2, z: 0 },
      { x: 30, y: 2, z: 30 },
      { x: -30, y: 2, z: 30 },
      { x: 30, y: 2, z: -30 },
      { x: -30, y: 2, z: -30 },
      { x: 0, y: 12, z: 0 }
    ],
    JUMP_ZONES: [
      { x: 12, y: 0.5, z: 0, radius: 3, force: 25 },
      { x: -12, y: 0.5, z: 0, radius: 3, force: 25 },
      { x: 0, y: 0.5, z: 12, radius: 3, force: 20 },
      { x: 0, y: 0.5, z: -12, radius: 3, force: 20 },
      { x: 35, y: 0.5, z: 35, radius: 3, force: 28 },
      { x: -35, y: 0.5, z: -35, radius: 3, force: 28 },
      { x: 35, y: 0.5, z: -35, radius: 3, force: 25 },
      { x: -35, y: 0.5, z: 35, radius: 3, force: 25 },
      { x: 60, y: 0.5, z: 25, radius: 3, force: 22 },
      { x: -60, y: 0.5, z: -25, radius: 3, force: 22 },
      { x: 25, y: 0.5, z: 60, radius: 3, force: 22 },
      { x: -25, y: 0.5, z: -60, radius: 3, force: 22 }
    ],
    SHOP_ZONE: { x: 0, y: 2, z: -120, radius: 10 },
    TELEPORTERS: [
      { id: 'to_shop', x: 0, y: 0.5, z: -35, radius: 2, destX: 0, destY: 3.5, destZ: -120 },
      { id: 'from_shop', x: 0, y: 2.5, z: -110, radius: 2, destX: 0, destY: 2, destZ: -30 }
    ],
    HEALTH_PICKUPS: [
      { id: 'health_1', x: 20, y: 1, z: 20, healAmount: 50, respawnTime: 15000 },
      { id: 'health_2', x: -20, y: 1, z: 20, healAmount: 50, respawnTime: 15000 },
      { id: 'health_3', x: 20, y: 1, z: -20, healAmount: 50, respawnTime: 15000 },
      { id: 'health_4', x: -20, y: 1, z: -20, healAmount: 50, respawnTime: 15000 },
      { id: 'health_5', x: 50, y: 1, z: 0, healAmount: 25, respawnTime: 10000 },
      { id: 'health_6', x: -50, y: 1, z: 0, healAmount: 25, respawnTime: 10000 },
      { id: 'health_7', x: 0, y: 1, z: 50, healAmount: 25, respawnTime: 10000 },
      { id: 'health_8', x: 0, y: 1, z: -50, healAmount: 25, respawnTime: 10000 }
    ],
    MONSTER_SPAWNS: [
      { x: 35, z: 35 }, { x: -35, z: 35 }, { x: 35, z: -35 }, { x: -35, z: -35 },
      { x: 0, z: 40 }, { x: 0, z: -40 }, { x: 40, z: 0 }, { x: -40, z: 0 },
      { x: 20, z: 20 }, { x: -20, z: 20 }, { x: 20, z: -20 }, { x: -20, z: -20 },
      { x: 55, z: 55 }, { x: -55, z: 55 }, { x: 55, z: -55 }, { x: -55, z: -55 },
      { x: 0, z: 60 }, { x: 0, z: -60 }, { x: 60, z: 0 }, { x: -60, z: 0 }
    ]
  },
  arena_2: {
    SPAWN_POINTS: [
      { x: 50, y: 2, z: 50 },
      { x: -50, y: 2, z: 50 },
      { x: 50, y: 2, z: -50 },
      { x: -50, y: 2, z: -50 },
      { x: 0, y: 32, z: 0 }
    ],
    JUMP_ZONES: [
      { x: 20, y: 0.5, z: 20, radius: 3, force: 30 },
      { x: -20, y: 0.5, z: 20, radius: 3, force: 30 },
      { x: 20, y: 0.5, z: -20, radius: 3, force: 30 },
      { x: -20, y: 0.5, z: -20, radius: 3, force: 30 },
      { x: 0, y: 0.5, z: 30, radius: 4, force: 35 },
      { x: 0, y: 0.5, z: -30, radius: 4, force: 35 }
    ],
    SHOP_ZONE: { x: 0, y: 2, z: -150, radius: 15 },
    TELEPORTERS: [
      { id: 'to_shop', x: 0, y: 0.5, z: -60, radius: 3, destX: 0, destY: 3.5, destZ: -150 },
      { id: 'from_shop', x: 0, y: 2.5, z: -130, radius: 3, destX: 0, destY: 2, destZ: -50 }
    ],
    HEALTH_PICKUPS: [
      { id: 'health_1', x: 30, y: 5, z: 30, healAmount: 50, respawnTime: 15000 },
      { id: 'health_2', x: -30, y: 5, z: 30, healAmount: 50, respawnTime: 15000 },
      { id: 'health_3', x: 30, y: 5, z: -30, healAmount: 50, respawnTime: 15000 },
      { id: 'health_4', x: -30, y: 5, z: -30, healAmount: 50, respawnTime: 15000 },
      { id: 'health_5', x: 60, y: 9, z: 60, healAmount: 75, respawnTime: 20000 },
      { id: 'health_6', x: -60, y: 9, z: -60, healAmount: 75, respawnTime: 20000 },
      { id: 'health_center', x: 0, y: 11, z: 0, healAmount: 100, respawnTime: 30000 }
    ],
    MONSTER_SPAWNS: [
      { x: 60, z: 60 }, { x: -60, z: 60 }, { x: 60, z: -60 }, { x: -60, z: -60 },
      { x: 30, z: 0 }, { x: -30, z: 0 }, { x: 0, z: 30 }, { x: 0, z: -30 },
      { x: 75, z: 25 }, { x: -75, z: 25 }, { x: 75, z: -25 }, { x: -75, z: -25 }
    ]
  },
  arena_3: {
    SPAWN_POINTS: [
      { x: 180, y: 6, z: 0, team: 'red', rotY: -Math.PI / 2 },
      { x: 180, y: 6, z: 25, team: 'red', rotY: -Math.PI / 2 },
      { x: 180, y: 6, z: -25, team: 'red', rotY: -Math.PI / 2 },
      { x: 170, y: 6, z: 40, team: 'red', rotY: -Math.PI / 2 },
      { x: -180, y: 6, z: 0, team: 'blue', rotY: Math.PI / 2 },
      { x: -180, y: 6, z: 25, team: 'blue', rotY: Math.PI / 2 },
      { x: -180, y: 6, z: -25, team: 'blue', rotY: Math.PI / 2 },
      { x: -170, y: 6, z: -40, team: 'blue', rotY: Math.PI / 2 }
    ],
    JUMP_ZONES: [
      { x: 120, y: 0.5, z: 40, radius: 3, force: 25 },
      { x: -120, y: 0.5, z: -40, radius: 3, force: 25 },
      { x: 60, y: 0.5, z: -30, radius: 3, force: 28 },
      { x: -60, y: 0.5, z: 30, radius: 3, force: 28 },
      { x: 0, y: 0.5, z: 50, radius: 4, force: 30 },
      { x: 0, y: 0.5, z: -50, radius: 4, force: 30 },
      { x: 90, y: 0.5, z: 0, radius: 3, force: 22 },
      { x: -90, y: 0.5, z: 0, radius: 3, force: 22 }
    ],
    SHOP_ZONE: { x: 0, y: 8, z: 60, radius: 10 },
    TELEPORTERS: [
      { id: 'flank_red', x: 150, y: 0.5, z: 50, radius: 2, destX: 80, destY: 12, destZ: -40 },
      { id: 'flank_blue', x: -150, y: 0.5, z: -50, radius: 2, destX: -80, destY: 12, destZ: 40 }
    ],
    HEALTH_PICKUPS: [
      { id: 'h_center', x: 0, y: 9, z: 0, healAmount: 100, respawnTime: 30000 },
      { id: 'h_red_1', x: 140, y: 6, z: 30, healAmount: 50, respawnTime: 15000 },
      { id: 'h_red_2', x: 100, y: 8, z: -20, healAmount: 50, respawnTime: 15000 },
      { id: 'h_blue_1', x: -140, y: 6, z: -30, healAmount: 50, respawnTime: 15000 },
      { id: 'h_blue_2', x: -100, y: 8, z: 20, healAmount: 50, respawnTime: 15000 },
      { id: 'h_mid_1', x: 50, y: 10, z: 40, healAmount: 75, respawnTime: 20000 },
      { id: 'h_mid_2', x: -50, y: 10, z: -40, healAmount: 75, respawnTime: 20000 },
      { id: 'h_sniper_1', x: 0, y: 15, z: 35, healAmount: 25, respawnTime: 12000 },
      { id: 'h_sniper_2', x: 0, y: 15, z: -35, healAmount: 25, respawnTime: 12000 }
    ],
    MONSTER_SPAWNS: [
      { x: 0, z: 70 }, { x: 0, z: -70 },
      { x: 80, z: 50 }, { x: -80, z: -50 },
      { x: 40, z: 60 }, { x: -40, z: -60 }
    ],
    PAYLOAD_PATHS: {
      red: [
        { x: 170, y: 6, z: 0 },
        { x: 150, y: 5, z: 15 },
        { x: 130, y: 4, z: 30 },
        { x: 110, y: 4, z: 35 },
        { x: 90, y: 5, z: 25 },
        { x: 70, y: 6, z: 10 },
        { x: 50, y: 7, z: -10 },
        { x: 30, y: 8, z: -20 },
        { x: 10, y: 9, z: -10 },
        { x: 0, y: 10, z: 0 }
      ],
      blue: [
        { x: -170, y: 6, z: 0 },
        { x: -150, y: 5, z: -15 },
        { x: -130, y: 4, z: -30 },
        { x: -110, y: 4, z: -35 },
        { x: -90, y: 5, z: -25 },
        { x: -70, y: 6, z: -10 },
        { x: -50, y: 7, z: 10 },
        { x: -30, y: 8, z: 20 },
        { x: -10, y: 9, z: 10 },
        { x: 0, y: 10, z: 0 }
      ]
    }
  },
  arena_new: {
    "SPAWN_POINTS": [
      {
        "x": 49,
        "y": 2,
        "z": -22
      },
      {
        "x": 0,
        "y": 2,
        "z": -48
      }
    ],
    "JUMP_ZONES": [],
    "SHOP_ZONE": {
      "x": 64,
      "y": 2,
      "z": -61,
      "radius": 10
    },
    "TELEPORTERS": [],
    "HEALTH_PICKUPS": [
      {
        "id": "health_12",
        "x": 65,
        "y": 1,
        "z": -15,
        "healAmount": 50,
        "respawnTime": 15000
      },
      {
        "id": "health_13",
        "x": 59,
        "y": 1,
        "z": 20,
        "healAmount": 50,
        "respawnTime": 15000
      }
    ],
    "MONSTER_SPAWNS": [
      {
        "x": 35,
        "z": 49
      },
      {
        "x": 35,
        "z": -42
      }
    ]
  }
};

