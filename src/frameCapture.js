/**
 * 从 video 元素截取当前帧
 * @param {HTMLVideoElement} video
 * @returns {HTMLCanvasElement} 与 video 同尺寸的 canvas，已绘制当前帧
 */
export function captureFrame(video) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);
  return canvas;
}

/**
 * 按间隔定时截帧并回调
 * @param {HTMLVideoElement} video
 * @param {number} intervalMs
 * @param {(canvas: HTMLCanvasElement) => void} callback
 * @returns {() => void} 调用可停止定时
 */
export function scheduleCapture(video, intervalMs, callback) {
  const id = setInterval(() => {
    if (video.readyState < 2) return;
    const canvas = captureFrame(video);
    callback(canvas);
  }, intervalMs);
  return () => clearInterval(id);
}
