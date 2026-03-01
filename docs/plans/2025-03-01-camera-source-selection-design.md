# 摄像头来源选择 设计方案

**状态**：已通过分节评审（2025-03-01）

**目标**：支持在页面内选择摄像头来源，使用过程中可随时切换；典型场景为 Mac 端选择 iPhone（连续互通相机）作为摄像头。

---

## 1. 架构与职责

- **采集层（`camera.js`）**
  - 新增 `getVideoDevices()`：调用 `navigator.mediaDevices.enumerateDevices()`，过滤 `kind === 'videoinput'`，返回 `{ deviceId, label }[]`；无权限时 label 可能为空，用「摄像头 1/2」等占位。
  - 修改 `startCamera(deviceId?)`：有 `deviceId` 时使用 `getUserMedia({ video: { deviceId: { exact: deviceId } } })`，无则保持 `getUserMedia({ video: true })`。
  - `stopCamera(stream)` 保持不变。

- **应用层（`main.js`）**
  - 在页面内增加摄像头选择器（下拉）：用 `getVideoDevices()` 填充列表；用户选择时先 `stopCamera(当前 stream)`，再 `startCamera(选中 deviceId)`，将新 stream 赋给 `video.srcObject`。
  - 切换后不重置对局（FEN、走子列表保留）；识别循环继续使用同一 `video`，仅视频源变化。

- **识别/校正**
  - 切换摄像头后画面几何可能变化。若存在「首帧校正」缓存（homography/裁剪参数），切换时需清空，下一帧重新做棋盘检测与校正。当前实现为固定中央裁剪（`cropBoard`），无首帧缓存，无需额外重置；若后续引入透视校正与首帧缓存，需在切换时暴露并调用重置接口。

---

## 2. 接口约定与切换流程

### 接口

| 接口 | 说明 |
|------|------|
| `getVideoDevices(): Promise<Array<{ deviceId: string, label: string }>>` | 枚举视频输入设备；label 为空时用「摄像头 N」占位；不抛错，无设备时返回空数组。 |
| `startCamera(deviceId?: string): Promise<MediaStream>` | 无参则默认设备；有参则 `deviceId: { exact: deviceId }`。失败由调用方处理。 |
| `stopCamera(stream: MediaStream \| null): void` | 关闭 stream 所有 track，保持现有实现。 |

### 切换流程

1. 用户在下拉中选择新设备。
2. 调用 `stopCamera(当前 stream)`，再 `startCamera(新 deviceId)`。
3. 将返回的 `MediaStream` 赋给 `video.srcObject`；可选短暂显示「切换中」。
4. 若存在首帧校正缓存，通知识别/校正模块清空，下一帧按首帧重新检测。
5. 对局状态不变；识别循环不重启，继续用同一 `video`。

---

## 3. 错误处理与 UI

### 错误处理

- **枚举为空**：选择器显示「未检测到摄像头」或禁用，并在状态栏提示检查权限/设备。
- **切换时 getUserMedia 失败**：在状态栏提示原因（如「无法打开该摄像头」）；不关闭当前会话，保留当前 stream 与预览，下拉保持或选回原设备；不清空对局。
- **设备中途断开**（可选）：监听 track `ended`，状态栏提示「当前摄像头已断开，请重新选择」；首版可不做自动切换。

### UI

- **位置**：顶部 header 右侧，与「ChessVision」同行的摄像头下拉（`<select>` 或等价组件）。
- **内容**：选项来自 `getVideoDevices()`，显示 label，value 为 deviceId；可保留一项「默认摄像头」（value 为空）。
- **初次加载**：先用 `startCamera()` 默认设备；若可获取当前 stream 的 deviceId 则下拉选中对应项，否则显示「默认摄像头」。
- **切换中**：下拉可短暂 `disabled` 或显示「切换中…」，完成后恢复。

### 可选增强（非首版必做）

- 使用 `localStorage` 记住上次选中的 deviceId，下次优先使用并选中该项；不可用时回退默认。
- 监听 `navigator.mediaDevices.devicechange`，刷新设备列表与下拉选项。

---

## 4. 测试建议

- **单元**：`getVideoDevices()` 在无设备/无权限时返回空数组；`startCamera(deviceId)` 在合法/非法 id 下的行为。
- **集成**：选择新设备 → 切换 stream → 预览与识别使用新源；切换失败时保留原 stream 并提示。
- **手工**：Mac + iPhone 连续互通相机出现在列表中并可选用，切换后预览与识别正常。

---

## 相关文档

- 主设计：`docs/plans/2025-03-01-chess-vision-design.md`
- 实现计划：待由 writing-plans 生成（如 `docs/plans/2025-03-01-camera-source-selection-implementation-plan.md`）。
