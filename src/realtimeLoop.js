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
export function startRealtimeLoop({ video, recognizer, gameState, refreshUI, intervalMs = 2000 }) {
  let recognizing = false;

  const tick = async (canvas) => {
    if (recognizing) return;
    recognizing = true;
    try {
      const cropped = cropBoard(canvas);
      const { fen: newFen } = await recognizer.recognize(cropped);
      const prevFen = gameState.getState().fen;
      const move = inferMove(prevFen, newFen);
      if (move && gameState.applyMove(move)) {
        refreshUI();
      }
    } catch (e) {
      console.warn('Recognition tick failed', e);
    } finally {
      recognizing = false;
    }
  };

  return scheduleCapture(video, intervalMs, (canvas) => tick(canvas));
}
