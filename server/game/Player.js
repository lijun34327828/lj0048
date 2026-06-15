class Player {
  constructor(x, y, game) {
    this.game = game;
    this.x = x;
    this.y = y;
    this.width = 40;
    this.height = 60;
    this.vx = 0;
    this.vy = 0;
    
    this.speed = 300;
    this.jumpForce = -700;
    this.isGrounded = false;
    this.canDoubleJump = true;
    
    this.health = 3;
    this.maxHealth = 3;
    this.invincible = false;
    this.invincibleTime = 0;
    
    this.isDashing = false;
    this.dashTime = 0;
    this.dashCooldown = 0;
    this.dashSpeed = 800;
    
    this.speedBoost = 0;
    this.speedBoostTime = 0;
    
    this.shielded = false;
    this.shieldTime = 0;
    
    this.facingRight = true;
    this.animFrame = 0;
    this.animTimer = 0;
  }

  update(dt, inputs, gravity, groundY) {
    this.updateTimers(dt);
    
    let moveSpeed = this.speed + this.speedBoost * 50;
    
    if (this.isDashing) {
      this.vx = this.facingRight ? this.dashSpeed : -this.dashSpeed;
      this.vy = 0;
    } else {
      this.vx = moveSpeed;
      this.vy += gravity * dt;
      
      if (inputs && inputs.left) {
        this.vx = -moveSpeed * 0.5;
        this.facingRight = false;
      }
      if (inputs && inputs.right) {
        this.vx = moveSpeed;
        this.facingRight = true;
      }
    }
    
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    
    if (this.y + this.height >= groundY) {
      this.y = groundY - this.height;
      this.vy = 0;
      this.isGrounded = true;
      this.canDoubleJump = true;
    } else {
      this.isGrounded = false;
    }
    
    if (this.x < 0) this.x = 0;
    
    this.animTimer += dt;
    if (this.animTimer > 0.1) {
      this.animTimer = 0;
      this.animFrame = (this.animFrame + 1) % 4;
    }
  }

  updateTimers(dt) {
    if (this.invincible) {
      this.invincibleTime -= dt;
      if (this.invincibleTime <= 0) {
        this.invincible = false;
      }
    }
    
    if (this.isDashing) {
      this.dashTime -= dt;
      if (this.dashTime <= 0) {
        this.isDashing = false;
        this.dashCooldown = 1;
      }
    }
    
    if (this.dashCooldown > 0) {
      this.dashCooldown -= dt;
    }
    
    if (this.speedBoostTime > 0) {
      this.speedBoostTime -= dt;
      if (this.speedBoostTime <= 0) {
        this.speedBoost = 0;
      }
    }
    
    if (this.shieldTime > 0) {
      this.shieldTime -= dt;
      if (this.shieldTime <= 0) {
        this.shielded = false;
      }
    }
  }

  jump() {
    if (this.isGrounded) {
      this.vy = this.jumpForce;
      this.isGrounded = false;
      return true;
    } else if (this.canDoubleJump) {
      this.vy = this.jumpForce * 0.85;
      this.canDoubleJump = false;
      return true;
    }
    return false;
  }

  dash() {
    if (this.dashCooldown <= 0 && !this.isDashing) {
      this.isDashing = true;
      this.dashTime = 0.2;
      this.invincible = true;
      this.invincibleTime = 0.25;
      return true;
    }
    return false;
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
      vx: this.vx,
      vy: this.vy,
      health: this.health,
      maxHealth: this.maxHealth,
      isGrounded: this.isGrounded,
      isDashing: this.isDashing,
      invincible: this.invincible,
      shielded: this.shielded,
      speedBoost: this.speedBoost,
      facingRight: this.facingRight,
      animFrame: this.animFrame,
      dashCooldown: this.dashCooldown
    };
  }
}

module.exports = { Player };
