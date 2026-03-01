import { startCamera } from './camera.js';
import { createRecognizer } from './recognizer.js';
import { createGameState } from './gameState.js';
import { getPgnString } from './pgnExport.js';
import { createBoardView } from './ui/board.js';
import { createMoveListView } from './ui/moveList.js';
import { startRealtimeLoop } from './realtimeLoop.js';

const app = document.getElementById('app');

async function init() {
  const video = document.createElement('video');
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;
  video.style.maxWidth = '100%';
  video.style.display = 'block';

  const gameState = createGameState();
  const boardContainer = document.createElement('div');
  const boardView = createBoardView(boardContainer);
  boardView.update(gameState.getState().fen);

  const listContainer = document.createElement('div');
  const refreshBoard = () => boardView.update(gameState.getState().fen);
  const refreshUI = () => {
    refreshBoard();
    moveListView.update();
  };
  const moveListView = createMoveListView(listContainer, {
    getMoves: () => gameState.getState().moves,
    onUndo: () => {
      gameState.undo();
      refreshBoard();
    },
    onDeleteMove: (index) => {
      gameState.deleteMove(index);
      refreshBoard();
    },
    getPgnString: () => getPgnString(gameState.getState().moves),
  });
  moveListView.update();

  try {
    const stream = await startCamera();
    video.srcObject = stream;
    app.innerHTML = '';
    app.appendChild(video);
    app.appendChild(boardContainer);
    app.appendChild(listContainer);

    const recognizerType = new URLSearchParams(location.search).get('recognizer') || 'mock';
    const recognizer = await createRecognizer(recognizerType);
    startRealtimeLoop({
      video,
      recognizer,
      gameState,
      refreshUI,
      intervalMs: 2000,
    });
  } catch (err) {
    console.error('Camera error:', err);
    app.textContent = `无法使用摄像头：${err.message || '请检查权限或设备'}`;
    return;
  }
}

init();
