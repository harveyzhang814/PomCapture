# 摄像头来源选择 实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 在页面内提供摄像头下拉选择器，支持使用过程中随时切换摄像头来源（含 Mac 端选择 iPhone 连续互通相机）。

**Architecture:** 采集层扩展 `getVideoDevices()` 与 `startCamera(deviceId?)`；main.js 在 header 右侧挂载下拉，切换时 stopCamera → startCamera(新 id) → video.srcObject = 新 stream，对局状态与识别循环不变。详见 `docs/plans/2025-03-01-camera-source-selection-design.md`。

**Tech Stack:** 现有栈（原生 JS、getUserMedia、无框架）；`navigator.mediaDevices.enumerateDevices()` / `getUserMedia({ video: { deviceId } })`。

---

## Task 1: 采集层 — getVideoDevices 与 startCamera(deviceId?)

**Files:**
- Modify: `src/camera.js`
- Test: `tests/camera.test.js`（可选，若项目有测试运行器）

**Step 1: 实现 getVideoDevices**

在 `src/camera.js` 中新增：

```js
/**
 * 枚举视频输入设备
 * @returns {Promise<Array<{ deviceId: string, label: string }>>}
 */
export async function getVideoDevices() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter((d) => d.kind === 'videoinput')
    .map((d, i) => ({
      deviceId: d.deviceId,
      label: d.label || `摄像头 ${i + 1}`,
    }));
}
```

不抛错：若 `enumerateDevices()` 失败则 catch 并返回空数组。

**Step 2: 修改 startCamera 支持 deviceId**

将现有 `startCamera()` 改为：

```js
/**
 * 获取摄像头媒体流
 * @param {string} [deviceId] - 可选，指定设备 ID；不传则使用默认设备
 * @returns {Promise<MediaStream>}
 */
export function startCamera(deviceId) {
  const constraints = {
    video: deviceId ? { deviceId: { exact: deviceId } } : true,
  };
  return navigator.mediaDevices.getUserMedia(constraints);
}
```

保留 `stopCamera(stream)` 不变。

**Step 3: 验证**

在浏览器控制台或临时脚本中：`import { getVideoDevices, startCamera } from './src/camera.js'; const d = await getVideoDevices(); console.log(d); const s = await startCamera(d[0]?.deviceId); console.log(s.getVideoTracks());` 确认列表与 stream 正常。

**Step 4: Commit**

```bash
git add src/camera.js
git commit -m "feat(camera): add getVideoDevices and startCamera(deviceId)"
```

---

## Task 2: UI 摄像头下拉与切换流程

**Files:**
- Modify: `src/main.js`（header 区域、初始化与切换逻辑）

**Step 1: 在 header 右侧添加摄像头下拉**

在 `main.js` 中，在 `header.className = 'app-header'` 且 `header.textContent = 'ChessVision'` 之后，改为：header 内左侧保留标题「ChessVision」，右侧添加一个 `<select>` 作为摄像头选择器，并给该 select 一个稳定 id 或 className（如 `camera-select`）。初始 option 可为一个「默认摄像头」或占位「加载中…」。

**Step 2: 填充设备列表**

在成功 `startCamera()` 并设置 `video.srcObject = stream` 之后：  
调用 `getVideoDevices()`，将返回的数组渲染为 `<option value="${deviceId}">${label}</option>`；若需「默认」项则插入 `<option value="">默认摄像头</option>`。若列表为空，则下拉显示「未检测到摄像头」并禁用，并在 `msgEl` 中提示检查权限/设备。

**Step 3: 实现切换逻辑**

为摄像头 `<select>` 绑定 `change`：  
- 读取当前选中的 `deviceId`（空字符串表示默认）。  
- 将 select 设为 `disabled` 或显示「切换中…」。  
- 调用 `stopCamera(当前 stream)`。  
- `await startCamera(deviceId || undefined)`；若失败，在 `msgEl` 显示「无法打开该摄像头」等提示，并尝试 `startCamera()` 恢复默认设备，最后恢复 select 的 `disabled` 与选项，不清空对局。  
- 若成功，将新 stream 赋给 `video.srcObject`，保存当前 stream 引用供下次 stopCamera 使用，恢复 select。

**Step 4: 保存当前 stream 引用**

在 init 中维护一个变量（如 `let currentStream`），在每次成功 `startCamera` 后更新；切换时用该引用调用 `stopCamera(currentStream)`。

**Step 5: 验证**

打开页面，确认下拉列出本机摄像头（含连接后的 iPhone 连续互通相机）；切换设备后预览与识别均使用新源；切换失败时保留原画面并看到提示。

**Step 6: Commit**

```bash
git add src/main.js
git commit -m "feat(ui): camera source selector in header with switch flow"
```

---

## Task 3: 错误与边界（可选首版收紧）

**Files:**
- Modify: `src/main.js`

**Step 1: 枚举为空时的提示**

若 `getVideoDevices()` 返回 `[]`，下拉仅保留「未检测到摄像头」并 `disabled`，`msgEl` 显示「未检测到摄像头，请检查权限或连接设备」。

**Step 2: 设备变更时刷新列表（可选）**

监听 `navigator.mediaDevices.devicechange`，重新调用 `getVideoDevices()` 并更新下拉选项（保留当前选中 deviceId 若仍在列表中）。若当前无实现计划可留注释，后续再做。

**Step 3: Commit**

```bash
git add src/main.js
git commit -m "fix(ui): handle empty device list and optional devicechange"
```

---

## 执行选项

计划已保存至 `docs/plans/2025-03-01-camera-source-selection-implementation-plan.md`。两种执行方式：

1. **本会话子 agent 驱动**：按任务派发子 agent，每任务后你做代码审查与合并。  
2. **并行会话**：在新会话中打开该计划，使用 executing-plans 按任务批量执行并在检查点暂停。

你选哪种？
