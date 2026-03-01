import { startCamera } from './camera.js';

const app = document.getElementById('app');

async function init() {
  const video = document.createElement('video');
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;
  video.style.maxWidth = '100%';
  video.style.display = 'block';

  try {
    const stream = await startCamera();
    video.srcObject = stream;
    app.innerHTML = '';
    app.appendChild(video);
  } catch (err) {
    console.error('Camera error:', err);
    app.textContent = `无法使用摄像头：${err.message || '请检查权限或设备'}`;
  }
}

init();
