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
    range: 60,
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
  }
};

export const SPAWN_POINTS = [
  { x: 0, y: 2, z: 0 },
  { x: 30, y: 2, z: 30 },
  { x: -30, y: 2, z: 30 },
  { x: 30, y: 2, z: -30 },
  { x: -30, y: 2, z: -30 },
  { x: 0, y: 12, z: 0 }
];

export const JUMP_ZONES = [
  { x: 15, y: 0.5, z: 15, radius: 3, force: 25 },
  { x: -15, y: 0.5, z: -15, radius: 3, force: 25 },
  { x: 15, y: 0.5, z: -15, radius: 3, force: 20 },
  { x: -15, y: 0.5, z: 15, radius: 3, force: 20 }
];

