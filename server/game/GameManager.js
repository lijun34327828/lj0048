const { Game } = require('./Game');
const { LEVELS } = require('./levels');

class GameManager {
  constructor() {
    this.games = new Map();
    this.unlockedLevels = new Set([1]);
    this.highScores = {};
  }

  startGame(levelId, playerName) {
    const level = LEVELS.find(l => l.id === levelId) || LEVELS[0];
    const gameId = this.generateId();
    const game = new Game(gameId, level, playerName);
    this.games.set(gameId, game);
    return game.getState();
  }

  updateGame(gameId, deltaTime, inputs) {
    const game = this.games.get(gameId);
    if (!game) {
      return { error: '游戏不存在' };
    }
    game.update(deltaTime, inputs);
    const state = game.getState();
    
    if (state.status === 'won') {
      this.unlockNextLevel(state.level);
      this.saveHighScore(state.level, game.playerName, state.finalScore);
    }
    
    return state;
  }

  handleAction(gameId, action, value) {
    const game = this.games.get(gameId);
    if (!game) {
      return { error: '游戏不存在' };
    }
    return game.handleAction(action, value);
  }

  getGameState(gameId) {
    const game = this.games.get(gameId);
    return game ? game.getState() : null;
  }

  getLevels() {
    return LEVELS.map(level => ({
      ...level,
      unlocked: this.unlockedLevels.has(level.id),
      highScore: this.highScores[level.id] || 0
    }));
  }

  unlockNextLevel(currentLevelId) {
    const nextLevelId = currentLevelId + 1;
    if (LEVELS.some(l => l.id === nextLevelId)) {
      this.unlockedLevels.add(nextLevelId);
    }
  }

  saveHighScore(levelId, playerName, score) {
    if (!this.highScores[levelId] || score > this.highScores[levelId]) {
      this.highScores[levelId] = score;
    }
  }

  generateId() {
    return 'game_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
}

module.exports = { GameManager };
