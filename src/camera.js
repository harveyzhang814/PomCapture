/**
 * 获取可用视频输入设备列表
 * @returns {Promise<Array<{ deviceId: string, label: string }>>}
 */
export function getVideoDevices() {
  return navigator.mediaDevices
    .enumerateDevices()
    .then((devices) => {
      const videoInputs = devices.filter((d) => d.kind === 'videoinput');
      return videoInputs.map((d, i) => ({
        deviceId: d.deviceId,
        label: d.label || `摄像头 ${i + 1}`,
      }));
    })
    .catch(() => []);
}

/**
 * 获取摄像头媒体流
 * @param {string} [deviceId] 可选，指定设备 ID；不传则使用默认摄像头
 * @returns {Promise<MediaStream>}
 */
export function startCamera(deviceId) {
  const videoConstraints = deviceId
    ? { video: { deviceId: { exact: deviceId } } }
    : { video: true };
  return navigator.mediaDevices.getUserMedia(videoConstraints);
}

/**
 * 停止摄像头流，释放设备
 * @param {MediaStream} stream
 */
export function stopCamera(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => track.stop());
}
