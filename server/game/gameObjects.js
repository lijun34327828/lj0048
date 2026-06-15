const collectibleTypes = {
  coin: {
    name: '金币',
    points: 50,
    color: '#ffd700'
  },
  health: {
    name: '生命药水',
    effect: 'heal',
    color: '#ff4444'
  },
  speed: {
    name: '速度增益',
    effect: 'speed',
    duration: 5,
    color: '#00aaff'
  },
  shield: {
    name: '护盾',
    effect: 'shield',
    duration: 8,
    color: '#aa44ff'
  }
};

const obstacleTypes = {
  spike: {
    name: '尖刺',
    damage: 1,
    color: '#888888'
  },
  box: {
    name: '箱子',
    damage: 1,
    color: '#8b4513'
  },
  fire: {
    name: '火焰陷阱',
    damage: 1,
    color: '#ff6600'
  }
};

const enemyTypes = {
  slime: {
    name: '史莱姆',
    health: 1,
    damage: 1,
    speed: 80,
    color: '#44dd44',
    stompable: true
  },
  bat: {
    name: '蝙蝠',
    health: 1,
    damage: 1,
    speed: 100,
    color: '#663366',
    stompable: false,
    flying: true
  },
  spikeBall: {
    name: '刺球',
    health: 2,
    damage: 1,
    speed: 60,
    color: '#555555',
    stompable: false
  }
};

module.exports = { collectibleTypes, obstacleTypes, enemyTypes };
