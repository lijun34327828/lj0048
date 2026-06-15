class Enemy {
  constructor(x, y, width, height, type = 'slime') {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.type = type;
    this.alive = true;
    
    this.vx = 0;
    this.vy = 0;
    this.direction = -1;
    this.speed = 80;
    this.patrolRange = 150;
    this.startX = x;
    
    this.animFrame = 0;
    this.animTimer = 0;
  }

  update(dt, groundY) {
    if (!this.alive) return;
    
    this.animTimer += dt;
    if (this.animTimer > 0.15) {
      this.animTimer = 0;
      this.animFrame = (this.animFrame + 1) % 2;
    }
    
    if (this.type === 'slime') {
      this.x += this.speed * this.direction * dt;
      
      if (this.x < this.startX - this.patrolRange) {
        this.direction = 1;
      } else if (this.x > this.startX + this.patrolRange) {
        this.direction = -1;
      }
      
      this.vy += 600 * dt;
      this.y += this.vy * dt;
      
      if (this.y + this.height >= groundY) {
        this.y = groundY - this.height;
        this.vy = 0;
      }
    } else if (this.type === 'bat') {
      this.x += this.speed * 0.8 * this.direction * dt;
      this.y += Math.sin(Date.now() / 300) * 0.5;
      
      if (this.x < this.startX - this.patrolRange * 1.5) {
        this.direction = 1;
      } else if (this.x > this.startX + this.patrolRange * 1.5) {
        this.direction = -1;
      }
    }
  }

  getBounds() {
    return {
      x: this.x + 5,
      y: this.y + 5,
      width: this.width - 10,
      height: this.height - 10
    };
  }

  getState() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      type: this.type,
      alive: this.alive,
      direction: this.direction,
      animFrame: this.animFrame
    };
  }
}

module.exports = { Enemy };
