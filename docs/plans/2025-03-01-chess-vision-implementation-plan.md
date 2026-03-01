# ChessVision 实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 实现一个 Web 应用：摄像头拍摄实体棋盘 → 实时识别 FEN 与走子序列 → 在网页电子棋盘展示，支持修正、撤销、导出 PGN；首版为前端 MVP，识别抽象层可切换后端。

**Architecture:** 采集层（getUserMedia + 抽帧）→ 棋盘检测与校正（首帧一次）→ 识别服务抽象（recognize(image) → FEN）→ 走子推断（prevFen + currFen）→ Game State（FEN + moves）→ UI（预览、电子棋盘、走子列表、导出）。详见 `docs/plans/2025-03-01-chess-vision-design.md`。

**Tech Stack:** 纯前端 MVP：HTML/CSS/JS 或 React；chess.js（棋规、PGN）；TensorFlow.js + ChessboardFenTensorflowJs 或先 Mock；摄像头 API；可选 OpenCV.js 做透视校正。

---

## Task 1: 项目脚手架与开发环境

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `src/main.js`
- Create: `.gitignore`

**Step 1: 初始化 package.json**

在项目根目录创建 `package.json`，包含：name `chess-vision`、type `module`、scripts 中 `dev` 用 Vite（或 `npx serve`）、依赖先留空或仅 `chess.js`。

**Step 2: 安装依赖并验证**

Run: `npm install`（若已加 chess.js 则 `npm install chess.js`）  
Run: `npm run dev`  
Expected: 本地可访问页面（Vite 默认 http://localhost:5173）

**Step 3: 创建入口 HTML 与空 main.js**

`index.html` 中：一个 `<div id="app">`，一个 `<script type="module" src="/src/main.js">`。  
`src/main.js` 中：`document.getElementById('app').textContent = 'ChessVision';`。

**Step 4: 验证页面**

刷新浏览器，页面显示 "ChessVision"。

**Step 5: Commit**

```bash
git add package.json index.html src/main.js .gitignore
git commit -m "chore: init ChessVision project with Vite and entry point"
```

---

## Task 2: 摄像头采集与预览

**Files:**
- Create: `src/camera.js`
- Modify: `src/main.js`
- Create: `index.html` 中预览区域（若尚未存在）

**Step 1: 写 camera 模块的失败测试（可选，若先做 TDD）**

在 `src/camera.js` 中导出 `startCamera()` 返回 `Promise<MediaStream>`，在 `main.js` 中调用并断言 stream 存在；或先实现后补测。

**Step 2: 实现 startCamera 与 stopCamera**

`src/camera.js`：`startCamera()` 使用 `navigator.mediaDevices.getUserMedia({ video: true })` 返回 stream；`stopCamera(stream)` 关闭所有 track。导出二者。

**Step 3: 在 main.js 中挂载预览**

`main.js`：创建 `<video>` 并 `srcObject = stream`，autoplay playsInline，挂到 `#app`；调用 `startCamera()` 并在页面上显示视频。处理权限错误时在控制台或 UI 提示。

**Step 4: 验证**

打开页面，允许摄像头后应看到实时画面。

**Step 5: Commit**

```bash
git add src/camera.js src/main.js index.html
git commit -m "feat: camera capture and video preview"
```

---

## Task 3: 识别服务抽象与 Mock 实现

**Files:**
- Create: `src/recognizer.js`
- Create: `src/recognizerMock.js`
- Modify: `src/main.js`（可选：仅当需要从 UI 触发识别时）

**Step 1: 定义 Recognizer 接口**

`src/recognizer.js`：导出接口说明（JSDoc 或注释）：`recognize(image: ImageData | HTMLCanvasElement) → Promise<{ fen: string }>`。导出工厂函数 `createRecognizer(type: 'mock'|'tfjs')`，当 type 为 'mock' 时返回 Mock 实现。

**Step 2: 实现 Mock Recognizer**

`src/recognizerMock.js`：`recognize(image)` 返回 `Promise.resolve({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' })`（初始局面）。用于不依赖 TF.js 即可跑通链路。

**Step 3: 在 main 中集成（可选）**

若本任务仅做抽象与 Mock，可在 main 中 `const recognizer = createRecognizer('mock')` 并导出或存到全局，供后续 Task 使用。

**Step 4: Commit**

```bash
git add src/recognizer.js src/recognizerMock.js
git commit -m "feat: recognizer abstraction and mock implementation"
```

---

## Task 4: 从视频帧截取图像

**Files:**
- Create: `src/frameCapture.js`
- Modify: `src/main.js`（或调用方）

**Step 1: 实现 captureFrame(videoElement)**

`src/frameCapture.js`：接收 `<video>`，创建 canvas 与 video 同尺寸，`drawImage(video, 0, 0)`，返回 `canvas.getContext('2d').getImageData(0, 0, w, h)` 或返回 canvas（视 recognizer 入参）。导出 `captureFrame(video)`。

**Step 2: 可选：抽帧间隔**

导出 `scheduleCapture(video, intervalMs, callback)`：每 intervalMs 调用一次 callback(captureFrame(video))，返回 clear 函数。便于后续定时识别。

**Step 3: 在 main 或后续 Task 中接上**

确保有一处可「点击按钮或定时」调用 captureFrame 并把结果传给 recognizer。

**Step 4: Commit**

```bash
git add src/frameCapture.js
git commit -m "feat: capture frame from video for recognition"
```

---

## Task 5: Game State（FEN + moves + 撤销）

**Files:**
- Create: `src/gameState.js`
- Create: `tests/gameState.test.js`（或 `src/__tests__/gameState.test.js`）

**Step 1: 写失败测试**

测试：初始状态 currentFen 为开局 FEN；applyMove({ from:'e2', to:'e4' }) 后 currentFen 第二行包含 'e4'，moves 长度为 1；undo() 后 moves 长度为 0、currentFen 恢复开局。

**Step 2: 实现 gameState 模块**

`src/gameState.js`：使用 chess.js 的 Chess 实例。维护 `moves: []`、从 Chess 取 currentFen。`applyMove({ from, to, promotion })`：调用 `chess.move()`，成功则 push 到 moves 并返回 true。`undo()`：若 moves 非空则 pop 并重建 Chess 从开局重放 moves。导出 getState()（{ fen, moves, nextToMove }）、applyMove、undo、reset()。

**Step 3: 运行测试**

Run: `node --experimental-vm-modules node_modules/jest/bin/jest.js tests/gameState.test.js` 或项目采用的测试命令。  
Expected: PASS

**Step 4: Commit**

```bash
git add src/gameState.js tests/gameState.test.js
git commit -m "feat: game state with FEN, moves, applyMove, undo"
```

---

## Task 6: 走子推断（prevFen + currFen → move）

**Files:**
- Create: `src/moveInference.js`
- Create: `tests/moveInference.test.js`

**Step 1: 写失败测试**

用例：prevFen 开局，currFen 为 e2-e4 后的局面，推断结果应为 `{ from:'e2', to:'e4' }`。prevFen 与 currFen 相同应返回 null。非法变化（currFen 无法由 prevFen 一步得到）返回 null。

**Step 2: 实现 moveInference**

`src/moveInference.js`：用 chess.js，从 prevFen 生成 Chess，遍历所有合法走子，对每步执行后比较 FEN 与 currFen（可归一化比较）；若唯一匹配则返回该步的 { from, to, promotion }，否则返回 null。

**Step 3: 运行测试**

Run: 测试命令  
Expected: PASS

**Step 4: Commit**

```bash
git add src/moveInference.js tests/moveInference.test.js
git commit -m "feat: move inference from consecutive FENs"
```

---

## Task 7: 电子棋盘 UI（仅展示 FEN）

**Files:**
- Create: `src/ui/board.js` 或 `src/boardView.js`
- Modify: `src/main.js` 或挂载点

**Step 1: 渲染 8×8 棋盘与棋子**

根据 currentFen 解析每格棋子（可用 chess.js 或自行解析 FEN），用 DOM（table/div）或 canvas 绘制 8×8 格子和 K/Q/R/B/N/P 字符或图标。白方在下（a1 左下）或可配置 orientation。

**Step 2: 与 Game State 绑定**

从 gameState.getState().fen 读取并刷新棋盘；在 main 或上层在 state 变更时调用 board 的 update(fen)。

**Step 3: 验证**

Mock 识别或手动改 FEN，界面棋盘应随之变化。

**Step 4: Commit**

```bash
git add src/ui/board.js src/main.js
git commit -m "feat: electronic board UI bound to FEN"
```

---

## Task 8: 走子列表与撤销按钮

**Files:**
- Create: `src/ui/moveList.js`（或内联到 main）
- Modify: `src/main.js`

**Step 1: 显示 moves 列表**

根据 gameState.getState().moves 渲染编号步数（1. e4 e5 2. Nf3 ...）。可简单用 `<ol>` 或列表组件。

**Step 2: 撤销按钮**

点击「撤销」调用 gameState.undo()，刷新棋盘与走子列表。

**Step 3: 验证**

通过 Mock 识别或手动触发若干步后点撤销，列表与棋盘同步回退。

**Step 4: Commit**

```bash
git add src/ui/moveList.js src/main.js
git commit -m "feat: move list and undo button"
```

---

## Task 9: 定时识别并更新局面与走子

**Files:**
- Modify: `src/main.js` 或新建 `src/realtimeLoop.js`

**Step 1: 串联流程**

使用 scheduleCapture（或 setInterval）+ captureFrame → recognizer.recognize(image) → 得到 newFen。首帧：初始化 gameState 并设 orientation（若识别返回）；后续帧：moveInference(prevFen, newFen) → 若为一步则 gameState.applyMove(move)，否则不更新。更新 UI（棋盘、走子列表）。

**Step 2: 节流与状态**

识别进行中不发起新识别；抽帧间隔可配置（如 2000ms）。首帧成功后后续帧使用同一裁剪/校正（Task 10 若做棋盘检测则可接入）。

**Step 3: 验证**

打开页面，对准实体棋盘或任意画面，Mock 识别应每 2 秒「走一步」固定开局步（或保持不动），界面棋盘与列表随之更新。

**Step 4: Commit**

```bash
git add src/main.js src/realtimeLoop.js
git commit -m "feat: periodic recognition and auto-update board and moves"
```

---

## Task 10: 棋盘检测与透视校正（简化版）

**Files:**
- Create: `src/boardDetection.js`
- Modify: `src/main.js` 或 recognizer 调用链

**Step 1: 简化裁剪**

首帧：若暂不接入 OpenCV.js，可先用「固定区域」或简单比例裁剪（如取画面中央 80% 作为棋盘区），输出裁剪后的 canvas/ImageData 供 recognizer。若使用 OpenCV.js：检测棋盘四角、计算 homography、warp 到 400×400 或 256×256。

**Step 2: 一局内复用**

首帧得到「裁剪参数」或 homography 后存起来，后续帧用同一参数生成裁剪图再送识别。

**Step 3: 接入 main 流程**

在调用 recognizer.recognize 前，先对当前帧做 boardDetection.crop(frame) 或 rectify(frame)，再 recognize(cropped)。

**Step 4: Commit**

```bash
git add src/boardDetection.js src/main.js
git commit -m "feat: board detection and rectification (simplified or OpenCV.js)"
```

---

## Task 11: 接入 TensorFlow.js 识别（替换 Mock）

**Files:**
- Create: `src/recognizerTfjs.js`
- Modify: `src/recognizer.js`（createRecognizer 的 'tfjs' 分支）
- 若用 ChessboardFenTensorflowJs：复制或引用其模型与棋盘检测逻辑

**Step 1: 集成 ChessboardFenTensorflowJs 或等价模型**

加载 TF.js 与冻结模型；输入为校正后的棋盘图（如 256×256），输出 64 格 13 类，拼成 FEN。处理异步加载与错误（模型加载失败时回退到 Mock 或提示）。

**Step 2: 与 recognizer 工厂对接**

`createRecognizer('tfjs')` 返回使用 TF 模型的实现，接口与 Mock 一致：`recognize(image) → Promise<{ fen }>`。

**Step 3: 配置切换**

通过 URL 参数或环境变量选择 'mock' | 'tfjs'，便于开发与演示。

**Step 4: 验证**

选择 tfjs，对准棋盘或测试图，确认返回的 FEN 合理（可与 Mock 对比界面行为）。

**Step 5: Commit**

```bash
git add src/recognizerTfjs.js src/recognizer.js
git commit -m "feat: TensorFlow.js recognizer integration"
```

---

## Task 12: 手动修正与导出 PGN

**Files:**
- Create: `src/ui/correct.js` 或集成到 main
- Modify: `src/gameState.js`（若需 deleteMove(index)、setFen 等）
- Modify: `src/main.js`

**Step 1: 修正能力**

支持「删除某一步」：从 moves 中移除该步并重算 currentFen（从开局重放剩余 moves）。可选：支持「编辑某格」直接 setFen 并清空后续 moves 或仅更新 FEN 供导出。

**Step 2: 导出 PGN**

用 chess.js 从初始局面按 moves 回放，生成 PGN 字符串；提供「下载 PGN」按钮或复制到剪贴板。

**Step 3: UI**

走子列表每步旁增加「删除」；页面增加「导出 PGN」按钮。

**Step 4: Commit**

```bash
git add src/gameState.js src/ui/correct.js src/main.js
git commit -m "feat: manual correction and PGN export"
```

---

## Task 13: 错误处理与基础体验

**Files:**
- Modify: `src/main.js`、`src/camera.js`、`src/recognizer*.js`

**Step 1: 摄像头错误**

getUserMedia 失败时在页面显示明确提示（无权限/无设备），并可选「上传图片」触发单次识别。

**Step 2: 识别失败与超时**

单帧识别失败不更新状态；连续失败 3 次可轻提示「当前画面无法识别」。若为 HttpRecognizer，设置 5–10s 超时。

**Step 3: 走子推断为 null**

不追加步，保持上一 FEN；不在 UI 报错，仅日志（可选）。

**Step 4: Commit**

```bash
git add src/main.js src/camera.js src/recognizer.js
git commit -m "fix: camera and recognition error handling"
```

---

## 执行方式说明

**计划已保存至 `docs/plans/2025-03-01-chess-vision-implementation-plan.md`。**

**两种执行方式：**

1. **本会话内子 agent 驱动（Subagent-Driven）**：按任务逐个派发子 agent，每任务后你做 review，迭代快。  
2. **独立会话并行执行（Parallel Session）**：在新会话中打开本项目（或 worktree），使用 executing-plans 技能按任务批量执行，在检查点做评审。

**你选哪种？** 若选 1，我将使用 subagent-driven-development 在本会话内按 Task 1 → Task 2 → … 推进；若选 2，我会说明如何在新会话中用 executing-plans 从 Task 1 开始执行。
