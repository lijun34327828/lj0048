const express = require('express');
const cors = require('cors');
const http = require('http');
const { GameManager } = require('./game/GameManager');

const app = express();
const server = http.createServer(app);
const PORT = 9768;

app.use(cors());
app.use(express.json());

const gameManager = new GameManager();

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '游戏逻辑服务运行中' });
});

app.post('/api/game/start', (req, res) => {
  const { level = 1, playerName = 'Player' } = req.body;
  const gameState = gameManager.startGame(level, playerName);
  res.json(gameState);
});

app.post('/api/game/update', (req, res) => {
  const { gameId, deltaTime, inputs } = req.body;
  const gameState = gameManager.updateGame(gameId, deltaTime, inputs);
  res.json(gameState);
});

app.post('/api/game/action', (req, res) => {
  const { gameId, action, value } = req.body;
  const result = gameManager.handleAction(gameId, action, value);
  res.json(result);
});

app.get('/api/game/:gameId', (req, res) => {
  const { gameId } = req.params;
  const gameState = gameManager.getGameState(gameId);
  if (gameState) {
    res.json(gameState);
  } else {
    res.status(404).json({ error: '游戏不存在' });
  }
});

app.get('/api/levels', (req, res) => {
  const levels = gameManager.getLevels();
  res.json(levels);
});

server.listen(PORT, () => {
  console.log(`🎮 游戏逻辑服务运行在 http://localhost:${PORT}`);
});
