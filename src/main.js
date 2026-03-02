import { startCamera, getVideoDevices, stopCamera } from './camera.js';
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
  boardContainer.className = 'chess-board-wrap';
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

  const msgEl = document.createElement('div');
  msgEl.className = 'status-bar';
  msgEl.setAttribute('aria-live', 'polite');

  let currentStream = null;
  try {
    const stream = await startCamera();
    currentStream = stream;
    video.srcObject = stream;
    app.innerHTML = '';

    const layout = document.createElement('div');
    layout.className = 'app-layout';
    const header = document.createElement('header');
    header.className = 'app-header';
    const titleEl = document.createElement('span');
    titleEl.textContent = 'ChessVision';
    header.appendChild(titleEl);
    const cameraSelect = document.createElement('select');
    cameraSelect.id = 'camera-select';
    cameraSelect.className = 'camera-select';
    const initialOpt = document.createElement('option');
    initialOpt.value = '';
    initialOpt.textContent = '加载中…';
    cameraSelect.appendChild(initialOpt);
    header.appendChild(cameraSelect);

    async function refreshCameraOptions(preferredDeviceId) {
      const devices = await getVideoDevices();
      cameraSelect.innerHTML = '';
      if (devices.length === 0) {
        const noCamOpt = document.createElement('option');
        noCamOpt.textContent = '未检测到摄像头';
        cameraSelect.appendChild(noCamOpt);
        cameraSelect.disabled = true;
        msgEl.textContent = '未检测到摄像头，请检查权限或连接设备';
        return;
      }
      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = '默认摄像头';
      cameraSelect.appendChild(defaultOpt);
      const deviceIds = new Set(devices.map((d) => d.deviceId));
      const selectedId = preferredDeviceId && deviceIds.has(preferredDeviceId) ? preferredDeviceId : '';
      devices.forEach((d) => {
        const opt = document.createElement('option');
        opt.value = d.deviceId;
        opt.textContent = d.label;
        if (opt.value === selectedId) opt.selected = true;
        cameraSelect.appendChild(opt);
      });
      if (!selectedId) cameraSelect.options[0].selected = true;
      cameraSelect.disabled = false;
      msgEl.textContent = '';
    }

    await refreshCameraOptions(null);

    navigator.mediaDevices.addEventListener('devicechange', async () => {
      const currentId = cameraSelect.value || null;
      await refreshCameraOptions(currentId);
    });

    cameraSelect.addEventListener('change', async () => {
      const deviceId = cameraSelect.value;
      cameraSelect.disabled = true;
      stopCamera(currentStream);
      try {
        const newStream = await startCamera(deviceId || undefined);
        video.srcObject = newStream;
        currentStream = newStream;
        msgEl.textContent = '';
      } catch {
        msgEl.textContent = '无法打开该摄像头，请重试';
        try {
          const fallbackStream = await startCamera();
          video.srcObject = fallbackStream;
          currentStream = fallbackStream;
          msgEl.textContent = '';
          cameraSelect.value = '';
        } catch {
          // 保留 msgEl 提示
        }
      }
      cameraSelect.disabled = false;
    });

    const bodyWrap = document.createElement('div');
    bodyWrap.className = 'app-body';
    const sidebar = document.createElement('aside');
    sidebar.className = 'app-sidebar';
    const sidebarList = document.createElement('ul');
    const sidebarItems = ['新对局', '设置', '关于'];
    sidebarItems.forEach((label) => {
      const li = document.createElement('li');
      li.textContent = label;
      li.dataset.action = label;
      sidebarList.appendChild(li);
    });
    sidebar.appendChild(sidebarList);
    sidebarList.addEventListener('click', (e) => {
      const action = e.target.closest('li')?.dataset.action;
      if (action === '新对局') {
        if (gameState.getState().moves.length > 0 && !confirm('确定开始新对局？')) return;
        gameState.reset();
        refreshBoard();
        moveListView.update();
      } else if (action === '设置') {
        alert('设置功能预留');
      } else if (action === '关于') {
        alert('ChessVision v0.1');
      }
    });
    const main = document.createElement('div');
    main.className = 'app-main';
    const leftCol = document.createElement('div');
    leftCol.className = 'app-left';
    const rightCol = document.createElement('div');
    rightCol.className = 'app-right';

    app.appendChild(layout);
    layout.appendChild(header);
    layout.appendChild(bodyWrap);
    bodyWrap.appendChild(sidebar);
    bodyWrap.appendChild(main);
    main.appendChild(leftCol);
    main.appendChild(rightCol);

    rightCol.appendChild(msgEl);
    const videoWrap = document.createElement('div');
    videoWrap.className = 'video-wrap';
    videoWrap.appendChild(video);
    rightCol.appendChild(videoWrap);
    leftCol.appendChild(boardContainer);
    leftCol.appendChild(listContainer);

    const recognizerType = new URLSearchParams(location.search).get('recognizer') || 'mock';
    const recognizer = await createRecognizer(recognizerType);
    startRealtimeLoop({
      video,
      recognizer,
      gameState,
      refreshUI,
      intervalMs: 2000,
      onConsecutiveFailures: (count) => {
        msgEl.textContent = count >= 3 ? '当前画面无法识别，请调整棋盘位置或光线' : '';
      },
      onSuccess: () => {
        msgEl.textContent = '';
      },
    });
  } catch (err) {
    console.error('Camera error:', err);
    const name = err.name || '';
    const msg = err.message || '';
    let hint = '请检查：1) 是否已授权摄像头 2) 设备是否连接 3) 其他应用是否占用摄像头';
    if (name === 'NotAllowedError' || msg.includes('Permission')) hint = '摄像头权限被拒绝，请在浏览器设置中允许访问摄像头';
    if (name === 'NotFoundError') hint = '未检测到摄像头设备';
    app.textContent = `无法使用摄像头：${msg || '未知错误'}。${hint}`;
    return;
  }
}

init();
