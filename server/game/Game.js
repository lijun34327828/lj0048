const { Player } = require('./Player');
const { Obstacle } = require('./Obstacle');
const { Enemy } = require('./Enemy');
const { PowerUp } = require('./PowerUp');
const { collectibleTypes, obstacleTypes, enemyTypes } = require('./gameObjects');

class Game {
  constructor(id, level, playerName) {
    this.id = id;
    this.level = level;
    this.playerName = playerName;
    this.status = 'playing';
    this.score = 0;
    this.distance = 0;
    this.cameraX = 0;
    this.bonusScore = 0;
    
    this.gravity = 1800;
    this.groundY = 450;
    this.worldWidth = level.length || 5000;
    
    this.player = new Player(100, this.groundY - 60, this);
    
    this.obstacles = [];
    this.enemies = [];
    this.powerUps = [];
    this.particles = [];
    
    this.generateLevel();
    
    this.lastSpawnX = 0;
    this.spawnInterval = 400;
  }

  generateLevel() {
    const levelData = this.level;
    let x = 500;
    
    if (levelData.obstacles) {
      levelData.obstacles.forEach(obs => {
        this.obstacles.push(new Obstacle(obs.x, this.groundY - obs.height, obs.width, obs.height, obs.type));
      });
    }
    
    if (levelData.enemies) {
      levelData.enemies.forEach(enemy => {
        this.enemies.push(new Enemy(enemy.x, this.groundY - enemy.height, enemy.width, enemy.height, enemy.type));
      });
    }
    
    if (levelData.powerUps) {
      levelData.powerUps.forEach(pu => {
        this.powerUps.push(new PowerUp(pu.x, pu.y, pu.type));
      });
    }
    
    if (!levelData.obstacles && !levelData.enemies && !levelData.powerUps) {
      this.generateProceduralLevel();
    }
  }

  generateProceduralLevel() {
    let x = 600;
    const endX = this.worldWidth - 500;
    
    while (x < endX) {
      const rand = Math.random();
      
      if (rand < 0.35) {
        const height = 40 + Math.random() * 60;
        const width = 30 + Math.random() * 40;
        this.obstacles.push(new Obstacle(x, this.groundY - height, width, height, 'spike'));
        x += 200 + Math.random() * 200;
      } else if (rand < 0.6) {
        const enemyType = Math.random() < 0.5 ? 'slime' : 'bat';
        const y = enemyType === 'bat' ? this.groundY - 150 - Math.random() * 100 : this.groundY - 45;
        this.enemies.push(new Enemy(x, y, 50, 45, enemyType));
        x += 250 + Math.random() * 200;
      } else if (rand < 0.85) {
        const puType = ['coin', 'health', 'speed', 'shield'][Math.floor(Math.random() * 4)];
        const y = this.groundY - 100 - Math.random() * 150;
        this.powerUps.push(new PowerUp(x, y, puType));
        x += 150 + Math.random() * 150;
      } else {
        x += 100 + Math.random() * 100;
      }
    }
  }

  update(deltaTime, inputs) {
    if (this.status !== 'playing') return;
    
    const dt = deltaTime / 1000;
    
    this.player.update(dt, inputs, this.gravity, this.groundY);
    
    this.distance = Math.max(this.distance, this.player.x);
    this.cameraX = Math.max(0, this.player.x - 300);
    
    this.enemies.forEach(enemy => {
      enemy.update(dt, this.groundY);
    });
    
    this.particles = this.particles.filter(p => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 300 * dt;
      return p.life > 0;
    });
    
    this.checkCollisions();
    this.updateScore();
    this.checkWinCondition();
  }

  checkCollisions() {
    const player = this.player;
    const playerBox = player.getBounds();
    
    this.obstacles.forEach(obs => {
      if (this.isVisible(obs.x) && this.rectCollision(playerBox, obs.getBounds())) {
        if (player.isDashing) {
          this.destroyObstacle(obs);
        } else if (!player.invincible && !player.shielded) {
          this.playerHit();
        }
      }
    });
    
    this.enemies.forEach(enemy => {
      if (!enemy.alive) return;
      if (this.isVisible(enemy.x) && this.rectCollision(playerBox, enemy.getBounds())) {
        if (player.vy > 200 && player.y + player.height < enemy.y + enemy.height / 2) {
          this.stompEnemy(enemy);
        } else if (player.isDashing) {
          this.destroyEnemy(enemy);
        } else if (!player.invincible && !player.shielded) {
          this.playerHit();
        }
      }
    });
    
    this.powerUps.forEach(pu => {
      if (!pu.collected && this.isVisible(pu.x) && this.rectCollision(playerBox, pu.getBounds())) {
        this.collectPowerUp(pu);
      }
    });
  }

  playerHit() {
    this.player.health--;
    this.player.invincible = true;
    this.player.invincibleTime = 1.5;
    
    this.spawnParticles(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, '#ff4444', 10);
    
    if (this.player.health <= 0) {
      this.status = 'lost';
    }
  }

  stompEnemy(enemy) {
    enemy.alive = false;
    this.score += 100;
    this.player.vy = -600;
    this.spawnParticles(enemy.x + enemy.width / 2, enemy.y, '#44ff44', 8);
  }

  destroyEnemy(enemy) {
    enemy.alive = false;
    this.score += 150;
    this.spawnParticles(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ffaa00', 12);
  }

  destroyObstacle(obs) {
    obs.destroyed = true;
    this.score += 50;
    this.spawnParticles(obs.x + obs.width / 2, obs.y + obs.height / 2, '#888888', 8);
  }

  collectPowerUp(pu) {
    pu.collected = true;
    
    switch (pu.type) {
      case 'coin':
        this.score += 50;
        break;
      case 'health':
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
        break;
      case 'speed':
        this.player.speedBoost = 5;
        this.player.speedBoostTime = 5;
        break;
      case 'shield':
        this.player.shielded = true;
        this.player.shieldTime = 8;
        break;
    }
    
    this.spawnParticles(pu.x, pu.y, this.getPowerUpColor(pu.type), 6);
  }

  getPowerUpColor(type) {
    const colors = {
      coin: '#ffd700',
      health: '#ff4444',
      speed: '#00aaff',
      shield: '#aa44ff'
    };
    return colors[type] || '#ffffff';
  }

  spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 300,
        vy: -Math.random() * 300 - 100,
        color,
        size: 3 + Math.random() * 5,
        life: 0.5 + Math.random() * 0.5
      });
    }
  }

  updateScore() {
    this.score = Math.floor(this.distance / 10) + this.bonusScore;
  }

  checkWinCondition() {
    if (this.player.x >= this.worldWidth - 100) {
      this.status = 'won';
      this.finalScore = this.score + this.player.health * 100;
    }
  }

  handleAction(action, value) {
    switch (action) {
      case 'jump':
        this.player.jump();
        break;
      case 'dash':
        this.player.dash();
        break;
      case 'restart':
        return this.restart();
    }
    return { success: true };
  }

  restart() {
    this.status = 'playing';
    this.score = 0;
    this.distance = 0;
    this.cameraX = 0;
    this.bonusScore = 0;
    this.player = new Player(100, this.groundY - 60, this);
    this.obstacles = [];
    this.enemies = [];
    this.powerUps = [];
    this.particles = [];
    this.generateLevel();
    return this.getState();
  }

  isVisible(x) {
    return x > this.cameraX - 200 && x < this.cameraX + 1200;
  }

  rectCollision(a, b) {
    return a.x < b.x + b.width &&
           a.x + a.width > b.x &&
           a.y < b.y + b.height &&
           a.y + a.height > b.y;
  }

  getState() {
    return {
      gameId: this.id,
      status: this.status,
      level: this.level.id,
      levelName: this.level.name,
      score: this.score,
      distance: Math.floor(this.distance),
      progress: Math.min(100, Math.floor((this.player.x / this.worldWidth) * 100)),
      worldWidth: this.worldWidth,
      cameraX: this.cameraX,
      groundY: this.groundY,
      player: this.player.getState(),
      obstacles: this.obstacles.filter(o => !o.destroyed && this.isVisible(o.x)).map(o => o.getState()),
      enemies: this.enemies.filter(e => e.alive && this.isVisible(e.x)).map(e => e.getState()),
      powerUps: this.powerUps.filter(p => !p.collected && this.isVisible(p.x)).map(p => p.getState()),
      particles: this.particles,
      finalScore: this.finalScore || this.score
    };
  }
}

module.exports = { Game };
