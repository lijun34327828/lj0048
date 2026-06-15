class GameClient {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.apiBase = 'http://localhost:9768/api';
    
    this.gameId = null;
    this.gameState = null;
    this.isRunning = false;
    this.isPaused = false;
    this.selectedLevel = 1;
    this.levels = [];
    
    this.inputs = {
      left: false,
      right: false,
      jump: false,
      dash: false
    };
    
    this.lastTime = 0;
    this.deltaTime = 0;
    this.accumulator = 0;
    this.fixedTimeStep = 1000 / 60;
    
    this.particles = [];
    this.screenShake = 0;
    
    this.init();
  }

  init() {
    this.setupCanvas();
    this.setupEventListeners();
    this.loadLevels();
    this.setupUI();
    this.showStartScreen();
  }

  setupCanvas() {
    const resize = () => {
      const container = document.getElementById('game-container');
      const rect = container.getBoundingClientRect();
      const scale = Math.min(rect.width / 960, rect.height / 540);
      this.canvas.style.transform = `scale(${scale})`;
      this.canvas.style.transformOrigin = 'top left';
    };
    resize();
    window.addEventListener('resize', resize);
  }

  setupEventListeners() {
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));
    
    this.canvas.addEventListener('touchstart', (e) => this.handleTouchStart(e));
    this.canvas.addEventListener('touchend', (e) => this.handleTouchEnd(e));
    
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    if (isMobile || window.innerWidth < 960) {
      this.setupMobileControls();
    }
    
    document.getElementById('start-btn').addEventListener('click', () => this.startGame());
    document.getElementById('resume-btn').addEventListener('click', () => this.resumeGame());
    document.getElementById('restart-btn').addEventListener('click', () => this.restartGame());
    document.getElementById('menu-btn').addEventListener('click', () => this.showStartScreen());
    document.getElementById('retry-btn').addEventListener('click', () => this.restartGame());
    document.getElementById('gameover-menu-btn').addEventListener('click', () => this.showStartScreen());
    document.getElementById('next-level-btn').addEventListener('click', () => this.nextLevel());
    document.getElementById('victory-menu-btn').addEventListener('click', () => this.showStartScreen());
  }

  setupMobileControls() {
    const btnLeft = document.getElementById('btn-left');
    const btnRight = document.createElement('button');
    const btnJump = document.getElementById('btn-jump');
    const btnDash = document.getElementById('btn-dash');
    
    btnLeft.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.inputs.left = true;
    });
    btnLeft.addEventListener('touchend', (e) => {
      e.preventDefault();
      this.inputs.left = false;
    });
    
    btnJump.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.jump();
    });
    
    btnDash.addEventListener('touchstart', (e) => {
      e.preventDefault();
      this.dash();
    });
  }

  handleKeyDown(e) {
    switch (e.code) {
      case 'Space':
      case 'KeyW':
      case 'ArrowUp':
        e.preventDefault();
        if (!e.repeat) this.jump();
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
      case 'KeyJ':
        e.preventDefault();
        if (!e.repeat) this.dash();
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.inputs.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.inputs.right = true;
        break;
      case 'Escape':
        if (this.isRunning && !this.isPaused) {
          this.pauseGame();
        } else if (this.isPaused) {
          this.resumeGame();
        }
        break;
    }
  }

  handleKeyUp(e) {
    switch (e.code) {
      case 'KeyA':
      case 'ArrowLeft':
        this.inputs.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.inputs.right = false;
        break;
    }
  }

  handleTouchStart(e) {
    e.preventDefault();
    if (this.isRunning && !this.isPaused) {
      const touch = e.touches[0];
      const rect = this.canvas.getBoundingClientRect();
      const x = (touch.clientX - rect.left) / rect.width * this.canvas.width;
      
      if (x < this.canvas.width / 3) {
        this.inputs.left = true;
      } else if (x > this.canvas.width * 2 / 3) {
        this.inputs.right = true;
      }
      
      this.jump();
    }
  }

  handleTouchEnd(e) {
    e.preventDefault();
    this.inputs.left = false;
    this.inputs.right = false;
  }

  jump() {
    if (!this.isRunning || this.isPaused) return;
    fetch(`${this.apiBase}/game/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: this.gameId, action: 'jump' })
    });
  }

  dash() {
    if (!this.isRunning || this.isPaused) return;
    fetch(`${this.apiBase}/game/action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameId: this.gameId, action: 'dash' })
    });
  }

  async loadLevels() {
    try {
      const response = await fetch(`${this.apiBase}/levels`);
      this.levels = await response.json();
      this.renderLevelSelect();
    } catch (error) {
      console.error('加载关卡失败:', error);
      this.levels = [
        { id: 1, name: '绿野仙踪', unlocked: true, highScore: 0 },
        { id: 2, name: '沙漠迷途', unlocked: false, highScore: 0 },
        { id: 3, name: '雪山危机', unlocked: false, highScore: 0 },
        { id: 4, name: '火山地狱', unlocked: false, highScore: 0 }
      ];
      this.renderLevelSelect();
    }
  }

  renderLevelSelect() {
    const levelList = document.getElementById('level-list');
    levelList.innerHTML = '';
    
    this.levels.forEach(level => {
      const div = document.createElement('div');
      div.className = `level-item ${level.id === this.selectedLevel ? 'selected' : ''} ${level.unlocked ? '' : 'locked'}`;
      
      if (level.unlocked) {
        div.innerHTML = `
          <div class="level-name">${level.name}</div>
          <div class="level-highscore">最高分: ${level.highScore || 0}</div>
        `;
        div.addEventListener('click', () => {
          this.selectedLevel = level.id;
          this.renderLevelSelect();
        });
      } else {
        div.innerHTML = `
          <div class="level-lock-icon">🔒</div>
          <div class="level-name">${level.name}</div>
        `;
      }
      
      levelList.appendChild(div);
    });
  }

  setupUI() {
    this.updateHealth(3, 3);
    this.updateScore(0);
    this.updateProgress(0);
  }

  updateHealth(current, max) {
    const hearts = document.getElementById('hearts');
    hearts.innerHTML = '';
    for (let i = 0; i < max; i++) {
      const heart = document.createElement('span');
      heart.className = `heart ${i < current ? '' : 'empty'}`;
      heart.textContent = '❤️';
      hearts.appendChild(heart);
    }
  }

  updateScore(score) {
    document.getElementById('score-value').textContent = score;
  }

  updateProgress(progress) {
    document.getElementById('progress-bar').style.width = `${progress}%`;
    document.getElementById('progress-text').textContent = `${progress}%`;
  }

  updateLevelName(name) {
    document.getElementById('level-name').textContent = name;
  }

  updatePowerUpIndicators(player) {
    const container = document.getElementById('power-up-indicators');
    container.innerHTML = '';
    
    if (player.speedBoost > 0) {
      const indicator = document.createElement('div');
      indicator.className = 'power-up-indicator';
      indicator.innerHTML = '💨 加速中';
      container.appendChild(indicator);
    }
    
    if (player.shielded) {
      const indicator = document.createElement('div');
      indicator.className = 'power-up-indicator';
      indicator.innerHTML = '🛡️ 护盾';
      container.appendChild(indicator);
    }
    
    if (player.invincible && !player.isDashing) {
      const indicator = document.createElement('div');
      indicator.className = 'power-up-indicator';
      indicator.innerHTML = '✨ 无敌';
      container.appendChild(indicator);
    }
  }

  async startGame() {
    try {
      const response = await fetch(`${this.apiBase}/game/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ level: this.selectedLevel })
      });
      
      this.gameState = await response.json();
      this.gameId = this.gameState.gameId;
      this.isRunning = true;
      this.isPaused = false;
      
      this.hideAllOverlays();
      this.updateLevelName(this.gameState.levelName);
      
      this.lastTime = performance.now();
      this.gameLoop();
    } catch (error) {
      console.error('开始游戏失败:', error);
      alert('连接游戏服务器失败，请确保后端服务已启动');
    }
  }

  pauseGame() {
    this.isPaused = true;
    document.getElementById('pause-screen').classList.remove('hidden');
  }

  resumeGame() {
    this.isPaused = false;
    this.lastTime = performance.now();
    document.getElementById('pause-screen').classList.add('hidden');
    this.gameLoop();
  }

  restartGame() {
    this.hideAllOverlays();
    this.startGame();
  }

  nextLevel() {
    const nextLevel = this.selectedLevel + 1;
    if (this.levels.some(l => l.id === nextLevel && l.unlocked)) {
      this.selectedLevel = nextLevel;
      this.hideAllOverlays();
      this.startGame();
    } else {
      this.showStartScreen();
    }
  }

  showStartScreen() {
    this.isRunning = false;
    this.isPaused = false;
    this.hideAllOverlays();
    document.getElementById('start-screen').classList.remove('hidden');
    this.loadLevels();
  }

  hideAllOverlays() {
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('pause-screen').classList.add('hidden');
    document.getElementById('gameover-screen').classList.add('hidden');
    document.getElementById('victory-screen').classList.add('hidden');
  }

  showGameOver() {
    this.isRunning = false;
    document.getElementById('final-score').textContent = this.gameState.finalScore;
    document.getElementById('final-distance').textContent = `${this.gameState.distance}m`;
    document.getElementById('final-progress').textContent = `${this.gameState.progress}%`;
    document.getElementById('gameover-screen').classList.remove('hidden');
  }

  showVictory() {
    this.isRunning = false;
    document.getElementById('victory-score').textContent = this.gameState.finalScore;
    document.getElementById('victory-health').textContent = this.gameState.player.health;
    
    const unlockInfo = document.getElementById('unlock-info');
    const nextLevel = this.levels.find(l => l.id === this.selectedLevel + 1);
    if (nextLevel) {
      unlockInfo.textContent = `🎉 解锁新关卡: ${nextLevel.name}`;
      unlockInfo.style.display = 'block';
    } else {
      unlockInfo.style.display = 'none';
    }
    
    document.getElementById('victory-screen').classList.remove('hidden');
  }

  async gameLoop() {
    if (!this.isRunning || this.isPaused) return;
    
    const currentTime = performance.now();
    const frameTime = currentTime - this.lastTime;
    this.lastTime = currentTime;
    
    this.accumulator += frameTime;
    
    while (this.accumulator >= this.fixedTimeStep) {
      await this.updateGame(this.fixedTimeStep);
      this.accumulator -= this.fixedTimeStep;
    }
    
    this.render();
    
    requestAnimationFrame(() => this.gameLoop());
  }

  async updateGame(deltaTime) {
    try {
      const response = await fetch(`${this.apiBase}/game/update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: this.gameId,
          deltaTime: deltaTime,
          inputs: this.inputs
        })
      });
      
      this.gameState = await response.json();
      
      if (this.gameState.status === 'lost') {
        this.showGameOver();
      } else if (this.gameState.status === 'won') {
        this.showVictory();
      }
      
      this.updateUI();
    } catch (error) {
      console.error('更新游戏失败:', error);
    }
  }

  updateUI() {
    if (!this.gameState) return;
    
    this.updateHealth(this.gameState.player.health, this.gameState.player.maxHealth);
    this.updateScore(this.gameState.score);
    this.updateProgress(this.gameState.progress);
    this.updatePowerUpIndicators(this.gameState.player);
  }

  render() {
    if (!this.gameState) return;
    
    const ctx = this.ctx;
    const state = this.gameState;
    const cameraX = state.cameraX;
    
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    this.renderBackground(cameraX);
    this.renderGround(cameraX, state.groundY);
    
    ctx.save();
    ctx.translate(-cameraX, 0);
    
    this.renderObstacles(state.obstacles);
    this.renderPowerUps(state.powerUps);
    this.renderEnemies(state.enemies);
    this.renderPlayer(state.player);
    this.renderParticles(state.particles);
    
    this.renderGoal(state.worldWidth, state.groundY);
    
    ctx.restore();
  }

  renderBackground(cameraX) {
    const ctx = this.ctx;
    
    const gradient = ctx.createLinearGradient(0, 0, 0, this.canvas.height);
    gradient.addColorStop(0, '#87ceeb');
    gradient.addColorStop(0.6, '#b0e0e6');
    gradient.addColorStop(1, '#e0f7fa');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 300 - cameraX * 0.3) % (this.canvas.width + 200)) - 100;
      const y = 50 + i * 30;
      this.drawCloud(x, y, 60 + i * 10);
    }
    
    ctx.fillStyle = 'rgba(100, 149, 237, 0.3)';
    for (let i = 0; i < 8; i++) {
      const x = ((i * 200 - cameraX * 0.5) % (this.canvas.width + 300)) - 150;
      this.drawMountain(x, 350, 200, 150);
    }
    
    ctx.fillStyle = 'rgba(34, 139, 34, 0.4)';
    for (let i = 0; i < 12; i++) {
      const x = ((i * 150 - cameraX * 0.7) % (this.canvas.width + 200)) - 100;
      this.drawTree(x, 400, 40, 80);
    }
  }

  drawCloud(x, y, size) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(x, y, size * 0.5, 0, Math.PI * 2);
    ctx.arc(x + size * 0.4, y - size * 0.2, size * 0.4, 0, Math.PI * 2);
    ctx.arc(x + size * 0.8, y, size * 0.45, 0, Math.PI * 2);
    ctx.arc(x + size * 0.4, y + size * 0.15, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMountain(x, y, width, height) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + width / 2, y - height);
    ctx.lineTo(x + width, y);
    ctx.closePath();
    ctx.fill();
  }

  drawTree(x, y, width, height) {
    const ctx = this.ctx;
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(x + width * 0.4, y - height * 0.3, width * 0.2, height * 0.3);
    
    ctx.fillStyle = 'rgba(34, 139, 34, 0.5)';
    ctx.beginPath();
    ctx.moveTo(x, y - height * 0.3);
    ctx.lineTo(x + width / 2, y - height);
    ctx.lineTo(x + width, y - height * 0.3);
    ctx.closePath();
    ctx.fill();
  }

  renderGround(cameraX, groundY) {
    const ctx = this.ctx;
    
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(0, groundY, this.canvas.width, this.canvas.height - groundY);
    
    ctx.fillStyle = '#228b22';
    ctx.fillRect(0, groundY, this.canvas.width, 15);
    
    ctx.fillStyle = 'rgba(0, 100, 0, 0.3)';
    for (let i = 0; i < 30; i++) {
      const x = ((i * 50 - cameraX) % this.canvas.width + this.canvas.width) % this.canvas.width;
      ctx.fillRect(x, groundY + 5, 3, 10);
    }
  }

  renderObstacles(obstacles) {
    const ctx = this.ctx;
    
    obstacles.forEach(obs => {
      if (obs.destroyed) return;
      
      if (obs.type === 'spike') {
        ctx.fillStyle = '#666';
        const spikes = Math.floor(obs.width / 20);
        for (let i = 0; i < spikes; i++) {
          ctx.beginPath();
          ctx.moveTo(obs.x + i * 20, obs.y + obs.height);
          ctx.lineTo(obs.x + i * 20 + 10, obs.y);
          ctx.lineTo(obs.x + i * 20 + 20, obs.y + obs.height);
          ctx.closePath();
          ctx.fill();
        }
        
        ctx.fillStyle = '#888';
        ctx.fillRect(obs.x, obs.y + obs.height - 5, obs.width, 5);
      } else {
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        
        ctx.strokeStyle = '#5d2e0c';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      }
    });
  }

  renderEnemies(enemies) {
    const ctx = this.ctx;
    
    enemies.forEach(enemy => {
      if (!enemy.alive) return;
      
      if (enemy.type === 'slime') {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(
          enemy.x + enemy.width / 2,
          enemy.y + enemy.height * 0.6,
          enemy.width / 2,
          enemy.height * 0.4,
          0, 0, Math.PI * 2
        );
        ctx.fill();
        
        ctx.fillStyle = 'white';
        const eyeOffsetX = enemy.direction > 0 ? 8 : -8;
        ctx.beginPath();
        ctx.arc(enemy.x + enemy.width / 2 - 8 + eyeOffsetX, enemy.y + enemy.height * 0.4, 6, 0, Math.PI * 2);
        ctx.arc(enemy.x + enemy.width / 2 + 8 + eyeOffsetX, enemy.y + enemy.height * 0.4, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(enemy.x + enemy.width / 2 - 8 + eyeOffsetX + 2, enemy.y + enemy.height * 0.4, 3, 0, Math.PI * 2);
        ctx.arc(enemy.x + enemy.width / 2 + 8 + eyeOffsetX + 2, enemy.y + enemy.height * 0.4, 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (enemy.type === 'bat') {
        ctx.fillStyle = '#663366';
        
        ctx.beginPath();
        ctx.ellipse(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, 15, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        
        const wingFlap = Math.sin(Date.now() / 100) * 0.3;
        ctx.beginPath();
        ctx.moveTo(enemy.x + enemy.width / 2 - 10, enemy.y + enemy.height / 2);
        ctx.quadraticCurveTo(
          enemy.x - 10,
          enemy.y + enemy.height / 2 - 20 + wingFlap * 20,
          enemy.x + 5,
          enemy.y + enemy.height / 2 + 10
        );
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(enemy.x + enemy.width / 2 + 10, enemy.y + enemy.height / 2);
        ctx.quadraticCurveTo(
          enemy.x + enemy.width + 10,
          enemy.y + enemy.height / 2 - 20 + wingFlap * 20,
          enemy.x + enemy.width - 5,
          enemy.y + enemy.height / 2 + 10
        );
        ctx.fill();
        
        ctx.fillStyle = 'red';
        ctx.beginPath();
        ctx.arc(enemy.x + enemy.width / 2 - 5, enemy.y + enemy.height / 2 - 3, 3, 0, Math.PI * 2);
        ctx.arc(enemy.x + enemy.width / 2 + 5, enemy.y + enemy.height / 2 - 3, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  renderPowerUps(powerUps) {
    const ctx = this.ctx;
    
    powerUps.forEach(pu => {
      if (pu.collected) return;
      
      const bobY = Math.sin(Date.now() / 200 + pu.x) * 5;
      const y = pu.y + bobY;
      
      ctx.save();
      ctx.shadowColor = this.getPowerUpGlowColor(pu.type);
      ctx.shadowBlur = 15;
      
      if (pu.type === 'coin') {
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(pu.x + pu.width / 2, y + pu.height / 2, pu.width / 2, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#ffed4a';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('$', pu.x + pu.width / 2, y + pu.height / 2);
      } else if (pu.type === 'health') {
        ctx.fillStyle = '#ff4444';
        ctx.fillRect(pu.x + 5, y + 10, pu.width - 10, pu.height - 15);
        ctx.fillStyle = '#ff6b6b';
        ctx.fillRect(pu.x + 8, y + 5, pu.width - 16, 8);
        
        ctx.fillStyle = 'white';
        ctx.fillRect(pu.x + pu.width / 2 - 3, y + 12, 6, 12);
        ctx.fillRect(pu.x + pu.width / 2 - 6, y + 15, 12, 6);
      } else if (pu.type === 'speed') {
        ctx.fillStyle = '#00aaff';
        ctx.beginPath();
        ctx.moveTo(pu.x + pu.width / 2, y);
        ctx.lineTo(pu.x + pu.width, y + pu.height / 2);
        ctx.lineTo(pu.x + pu.width / 2 + 5, y + pu.height / 2);
        ctx.lineTo(pu.x + pu.width / 2, y + pu.height);
        ctx.lineTo(pu.x, y + pu.height / 2);
        ctx.lineTo(pu.x + pu.width / 2 - 5, y + pu.height / 2);
        ctx.closePath();
        ctx.fill();
      } else if (pu.type === 'shield') {
        ctx.fillStyle = '#aa44ff';
        ctx.beginPath();
        ctx.moveTo(pu.x + pu.width / 2, y);
        ctx.lineTo(pu.x + pu.width, y + pu.height * 0.3);
        ctx.lineTo(pu.x + pu.width / 2, y + pu.height);
        ctx.lineTo(pu.x, y + pu.height * 0.3);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = '#d8b4fe';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      
      ctx.restore();
    });
  }

  getPowerUpGlowColor(type) {
    const colors = {
      coin: '#ffd700',
      health: '#ff4444',
      speed: '#00aaff',
      shield: '#aa44ff'
    };
    return colors[type] || '#ffffff';
  }

  renderPlayer(player) {
    const ctx = this.ctx;
    const x = player.x;
    const y = player.y;
    const w = player.width;
    const h = player.height;
    
    ctx.save();
    
    if (player.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.5;
    }
    
    if (player.shielded) {
      ctx.strokeStyle = '#aa44ff';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#aa44ff';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(x + w / 2, y + h / 2, w * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    
    if (player.isDashing) {
      ctx.globalAlpha = 0.3;
      for (let i = 1; i <= 3; i++) {
        const offsetX = player.facingRight ? -i * 15 : i * 15;
        this.drawCharacter(x + offsetX, y, w, h, player);
      }
      ctx.globalAlpha = player.invincible ? 0.5 : 1;
    }
    
    this.drawCharacter(x, y, w, h, player);
    
    ctx.restore();
  }

  drawCharacter(x, y, w, h, player) {
    const ctx = this.ctx;
    
    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(x + 5, y + 20, w - 10, h - 30);
    
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(x + w / 2, y + 15, 15, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'white';
    const eyeOffset = player.facingRight ? 3 : -3;
    ctx.beginPath();
    ctx.arc(x + w / 2 - 5 + eyeOffset, y + 12, 4, 0, Math.PI * 2);
    ctx.arc(x + w / 2 + 5 + eyeOffset, y + 12, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(x + w / 2 - 5 + eyeOffset + 1, y + 12, 2, 0, Math.PI * 2);
    ctx.arc(x + w / 2 + 5 + eyeOffset + 1, y + 12, 2, 0, Math.PI * 2);
    ctx.fill();
    
    const legOffset = player.isGrounded ? Math.sin(player.animFrame * Math.PI / 2) * 5 : 0;
    
    ctx.fillStyle = '#4a90d9';
    ctx.fillRect(x + 8, y + h - 15, 8, 15 + legOffset);
    ctx.fillRect(x + w - 16, y + h - 15, 8, 15 - legOffset);
    
    if (player.speedBoost > 0) {
      ctx.strokeStyle = '#00aaff';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(x - 10, y + h / 2);
      ctx.lineTo(x - 30, y + h / 2 - 10);
      ctx.moveTo(x - 10, y + h / 2 + 10);
      ctx.lineTo(x - 30, y + h / 2 + 10);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  renderParticles(particles) {
    const ctx = this.ctx;
    
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    
    ctx.globalAlpha = 1;
  }

  renderGoal(worldWidth, groundY) {
    const ctx = this.ctx;
    const x = worldWidth - 80;
    
    ctx.fillStyle = '#8b4513';
    ctx.fillRect(x, groundY - 200, 8, 200);
    
    ctx.fillStyle = '#ff4444';
    ctx.beginPath();
    ctx.moveTo(x + 8, groundY - 200);
    ctx.lineTo(x + 60, groundY - 180);
    ctx.lineTo(x + 8, groundY - 160);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('终点', x + 30, groundY - 178);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new GameClient();
});
