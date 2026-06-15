class PowerUp {
  constructor(x, y, type = 'coin') {
    this.x = x;
    this.y = y;
    this.width = 30;
    this.height = 30;
    this.type = type;
    this.collected = false;
    
    this.bobOffset = 0;
    this.bobSpeed = 3;
    this.rotation = 0;
  }

  getBounds() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height
    };
  }

  getState() {
    return {
      x: this.x,
      y: this.y,
      width: this.width,
      height: this.height,
      type: this.type,
      collected: this.collected
    };
  }
}

module.exports = { PowerUp };
