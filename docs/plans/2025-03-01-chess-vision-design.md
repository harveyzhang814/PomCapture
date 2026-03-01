# ChessVision 设计方案：实体棋盘实时识别与电子棋盘同步

**状态**：已通过分节评审（2025-03-01）

---

## 1. 整体架构

**目标**：Web 端通过摄像头拍摄实体国际象棋棋盘，实时识别局面与走子序列，在网页电子棋盘上展示；支持手动修正、撤销上一步、导出 PGN。先做前端 MVP，架构上预留本机/后端识别扩展。

**分层**：

1. **采集层**：浏览器 `getUserMedia` 取摄像头流；按间隔抽帧（如 1–2 秒）或手动截图，供识别使用。
2. **识别抽象层**：统一接口「输入：图像；输出：当前 FEN（及可选棋盘朝向）」。MVP 由前端实现（如 ChessboardFenTensorflowJs + 棋盘检测/透视校正）；后续可替换为本机或后端 HTTP API。
3. **应用逻辑层**：首帧确定棋盘朝向（一局内不变）；持续识别时由「上一 FEN + 当前 FEN」推断走子并追加；维护当前 FEN、走子列表；支持撤销、手动修正（改/删某步或某格）。
4. **展示与交互层**：实时预览、电子棋盘、走子列表、修正/撤销、导出 PGN（及可选 FEN）。

**部署**：第一版为纯静态前端；扩展时同一前端可配置「识别服务 URL」调用本机或远端 API。

---

## 2. 核心模块与数据流

### 核心模块

| 模块 | 职责 |
|------|------|
| **Camera / Frame Source** | 获取摄像头流，按间隔抽帧或单次截图，输出图像供下游使用。 |
| **Board Detection & Rectification** | 输入一帧 → 裁切并透视校正为「正俯视棋盘图」；首帧可选输出朝向。一局内只做一次校正，后续复用变换。 |
| **Recognition Service** | 抽象接口 `recognize(image) → Promise<{ fen, orientation? }>`。前端实现（TF.js 等）或后端实现（POST /recognize）。 |
| **Move Inference** | 输入 prevFen、currFen、当前轮到谁；比较差异 + 棋规校验，输出唯一合法一步或 null。 |
| **Game State** | 维护 currentFen、moves、orientation、nextToMove；支持应用新步、撤销、修正（改/删步或改 FEN）。 |
| **UI** | 摄像头预览、电子棋盘、走子列表、修正/撤销、导出 PGN。 |

### 数据流

- **首帧**：帧 → 棋盘检测与校正 → 识别服务 → FEN + 朝向 → 初始化 Game State。
- **后续帧**：帧 → 同一校正变换 → 识别服务 → 新 FEN → Move Inference → 若得到一步则更新 Game State，否则保留上一 FEN。
- **用户修正/撤销**：直接修改 Game State，UI 从状态重绘。

---

## 3. 错误处理与边界情况

- **摄像头不可用**：提示检查权限/设备；可选提供「上传图片」降级。
- **单帧识别失败**：不更新局面；可静默重试或连续失败 N 次后轻提示。
- **识别服务超时**：短超时后丢弃本帧，下一帧继续；可选显示「连接慢」。
- **走子无法唯一推断**：不自动追加；用户可手动添加/修正。
- **推断出非法步**：本地棋规校验后丢弃，不写入状态。
- **首帧找不到棋盘**：提示调整角度/确保棋盘在画面内，继续重试。
- **撤销**：仅在有至少一步时可用；回退 FEN 与 moves。
- **修正**：编辑/删除某步后，保证 currentFen 与 moves 一致；导出以当前列表为准。
- **性能**：抽帧间隔可配置；识别进行中可跳过新帧，避免队列堆积；后端模式限制并发。

---

## 4. 技术栈与实现要点

### 前端（建议）

- **框架**：React / Vue / Svelte 或纯 HTML/JS。
- **棋规与棋盘**：chess.js（FEN、合法走子、PGN）；电子棋盘可用 chessboard.js、react-chessboard 或自绘。
- **识别 MVP**：TensorFlow.js + ChessboardFenTensorflowJs 模型；棋盘检测与透视校正用 OpenCV.js 或简单裁剪。
- **摄像头**：getUserMedia；抽帧用 requestAnimationFrame + 时间戳或 setInterval；帧绘到 canvas 再转 ImageData/Blob。

### 后端/本机（预留）

- API：POST /recognize，请求体为图片，响应 `{ fen [, orientation] }`。
- 实现可选：Python + FastAPI，调用 End-to-End Chess Recognition 或 linrock recognizer。

### 实现要点

- **识别接口统一**：前端定义 Recognizer 接口，实现 TFJsRecognizer 与 HttpRecognizer，通过配置切换。
- **走子推断**：用 chess.js 从 prevFen 生成合法走子，找到执行后等于 currFen 的一步；多解则需人工确认。
- **一局内朝向不变**：首帧得到 homography/裁剪参数后缓存，新局清空并重新首帧检测。
- **导出 PGN**：chess.js 从初始局面按 moves 回放生成 PGN。

### 测试

- 单元：走子推断（给定两 FEN 断言一步或 null）、FEN/列表与 PGN 一致性。
- 集成：Mock 识别服务，验证抽帧 → 状态更新 → 撤销 → 导出。
- 手工：真机 + 实体棋盘验证识别与修正/撤销。

---

## 相关文档

- 模型方案调研：`docs/plans/2025-03-01-chess-recognition-models-survey.md`
- 实现计划：`docs/plans/2025-03-01-chess-vision-implementation-plan.md`
