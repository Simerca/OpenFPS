export class GameState {
  constructor() {
    this.players = new Map();
  }

  addPlayer(player) {
    this.players.set(player.id, player);
  }

  removePlayer(id) {
    this.players.delete(id);
  }

  getPlayer(id) {
    return this.players.get(id);
  }

  getPlayers() {
    return Object.fromEntries(this.players);
  }

  getPlayerCount() {
    return this.players.size;
  }

  updatePlayer(id, updates) {
    const player = this.players.get(id);
    if (player) {
      Object.assign(player, updates);
    }
  }
}


