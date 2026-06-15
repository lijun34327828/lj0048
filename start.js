const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 启动游戏服务...\n');

const backendProcess = spawn('node', [path.join(__dirname, 'server', 'index.js')], {
  stdio: 'inherit'
});

const frontendProcess = spawn('node', [path.join(__dirname, 'server', 'clientServer.js')], {
  stdio: 'inherit'
});

backendProcess.on('close', (code) => {
  console.log(`后端服务退出，退出码: ${code}`);
  frontendProcess.kill();
  process.exit(code);
});

frontendProcess.on('close', (code) => {
  console.log(`前端服务退出，退出码: ${code}`);
  backendProcess.kill();
  process.exit(code);
});

process.on('SIGINT', () => {
  console.log('\n👋 正在关闭服务...');
  backendProcess.kill();
  frontendProcess.kill();
  process.exit(0);
});
