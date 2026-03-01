/**
 * 获取摄像头媒体流
 * @returns {Promise<MediaStream>}
 */
export function startCamera() {
  return navigator.mediaDevices.getUserMedia({ video: true });
}

/**
 * 停止摄像头流，释放设备
 * @param {MediaStream} stream
 */
export function stopCamera(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
}
