import { scheduleCapture } from './frameCapture.js';
import { cropBoard } from './boardDetection.js';
import { inferMove } from './moveInference.js';

/**
 * 启动定时识别并更新局面与走子
 * @param {{
 *   video: HTMLVideoElement,
 *   recognizer: { recognize(image: HTMLCanvasElement): Promise<{ fen: string }> },
 *   gameState: { getState(): { fen: string }, applyMove(move: object): boolean },
 *   refreshUI: () => void,
 *   intervalMs?: number,
 * }}
 */
export function startRealtimeLoop({ video, recognizer, gameState, refreshUI, intervalMs = 2000, onConsecutiveFailures, onSuccess }) {
  let recognizing = false;
  let failCount = 0;

  const tick = async (canvas) => {
    if (recognizing) return;
    recognizing = true;
    try {
      const cropped = cropBoard(canvas);
      const { fen: newFen } = await recognizer.recognize(cropped);
      const prevFen = gameState.getState().fen;
      const move = inferMove(prevFen, newFen);
      if (move && gameState.applyMove(move)) {
        failCount = 0;
        if (onSuccess) onSuccess();
        refreshUI();
      } else {
        failCount++;
        if (onConsecutiveFailures && failCount >= 3) onConsecutiveFailures(failCount);
      }
    } catch (e) {
      failCount++;
      console.warn('Recognition tick failed', e);
      if (onConsecutiveFailures && failCount >= 3) onConsecutiveFailures(failCount);
    } finally {
      recognizing = false;
    }
  };

  return scheduleCapture(video, intervalMs, (canvas) => tick(canvas));
}
