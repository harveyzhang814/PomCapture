# ChessVision UI 重构实现计划（左棋盘右摄像头 + 瑞士风）

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 将当前单栏垂直布局改为「Header + 侧边栏 + 主内容区（左 50% 棋盘/列表 | 右 50% 摄像头）」的完整网页，并应用瑞士设计风格（字体、8px 网格、留白、扁平组件）。

**Architecture:** 保持现有 `gameState`、`recognizer`、`realtimeLoop`、`createBoardView`、`createMoveListView` 不变；在 `main.js` 中改为先构建壳结构（Header、侧栏、主内容两栏），再把棋盘/列表挂到左栏、摄像头与状态条挂到右栏。样式集中到独立 CSS 文件，采用 8px 基数与无衬线字体。

**Tech Stack:** 原生 JS（现有）、HTML5、单文件或模块化 CSS；无新依赖。

---

## Task 1：添加全局 CSS 与 8px 网格变量

**Files:**
- Create: `src/styles/global.css`

**Step 1：创建 CSS 文件并定义设计 token**

在 `src/styles/global.css` 中写入：

```css
:root {
  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-6: 48px;
  --header-height: 48px;
  --sidebar-width: 200px;
  --font-sans: system-ui, "Helvetica Neue", Arial, sans-serif;
  --color-bg: #fff;
  --color-bg-subtle: #f5f5f5;
  --color-text: #111;
  --color-text-muted: #666;
  --color-border: #e0e0e0;
  --color-accent: #0066cc;
  --color-error-bg: #ffebee;
  --color-error-text: #c62828;
}

* { box-sizing: border-box; }
body { margin: 0; font-family: var(--font-sans); color: var(--color-text); background: var(--color-bg-subtle); }
#app { min-height: 100vh; display: flex; flex-direction: column; }
```

**Step 2：在入口 HTML 中引入该 CSS**

- Modify: `index.html` — 在 `<head>` 内、`<title>` 后增加：`<link rel="stylesheet" href="/src/styles/global.css" />`

**Step 3：本地验证**

- 运行现有 dev 服务，打开页面，确认无报错且字体/背景生效（当前仍为单栏，仅全局样式生效）。

**Step 4：Commit**

```bash
git add src/styles/global.css index.html
git commit -m "style: add global CSS and Swiss design tokens"
```

---

## Task 2：构建页面壳结构（Header + 侧栏 + 主内容两栏）

**Files:**
- Modify: `src/main.js`（init 内 DOM 构建逻辑）

**Step 1：在 init 开头清空 app 并创建壳 DOM**

在 `app.innerHTML = ''` 之前（或替换原先一次性 append 的逻辑），先构建并挂载结构。在 `try` 块内、`app.innerHTML = ''` 之后，创建：

- `layout`: div，class `app-layout`，flex 列，占满 #app
- `header`: header 元素，class `app-header`，内放「ChessVision」文字（或占位 logo）
- `bodyWrap`: div，class `app-body`，flex 行，flex: 1，min-height: 0
- `sidebar`: aside，class `app-sidebar`，内放 ul > li「新对局」「设置」「关于」
- `main`: div，class `app-main`，flex 行，flex: 1，min-width: 0
- `leftCol`: div，class `app-left`，flex: 1，用于棋盘+列表
- `rightCol`: div，class `app-right`，flex: 1，用于摄像头+状态条

挂载顺序：`app` → `layout`；`layout` → `header`、`bodyWrap`；`bodyWrap` → `sidebar`、`main`；`main` → `leftCol`、`rightCol`。

**Step 2：将现有 boardContainer、listContainer 挂到 leftCol；video、msgEl 挂到 rightCol**

- 原 `app.appendChild(video)` 改为 `rightCol.appendChild(video)`；同理 `leftCol.appendChild(boardContainer)`、`leftCol.appendChild(listContainer)`；`rightCol.appendChild(msgEl)`（建议 msgEl 在 video 上方，即先 append msgEl 再 append video）。不再向 app 直接 append video/board/list/msg。

**Step 3：在 global.css 中增加布局类**

在 `src/styles/global.css` 末尾追加：

```css
.app-layout { display: flex; flex-direction: column; flex: 1; min-height: 100vh; }
.app-header { height: var(--header-height); padding: 0 var(--space-3); display: flex; align-items: center; justify-content: space-between; background: var(--color-bg); border-bottom: 1px solid var(--color-border); font-weight: 600; }
.app-body { display: flex; flex: 1; min-height: 0; }
.app-sidebar { width: var(--sidebar-width); flex-shrink: 0; background: var(--color-bg); border-right: 1px solid var(--color-border); padding: var(--space-2) 0; }
.app-sidebar ul { list-style: none; margin: 0; padding: 0; }
.app-sidebar li { padding: var(--space-1) var(--space-3); cursor: pointer; }
.app-sidebar li:hover { background: var(--color-bg-subtle); }
.app-main { display: flex; flex: 1; min-width: 0; }
.app-left { flex: 1; display: flex; flex-direction: column; padding: var(--space-3); min-width: 0; overflow: auto; }
.app-right { flex: 1; display: flex; flex-direction: column; padding: var(--space-3); min-width: 0; }
.app-right .video-wrap { flex: 1; display: flex; align-items: center; justify-content: center; min-height: 0; }
.app-right video { max-width: 100%; max-height: 100%; object-fit: contain; display: block; }
```

若 video 需包一层以便右栏内正确伸缩，可在 rightCol 中包一层 div.video-wrap 再放 video。

**Step 4：验证**

- 刷新页面：应看到顶部 Header、左侧侧栏、右侧两大块（左棋盘+列表，右摄像头）；摄像头失败时错误信息仍在右栏显示。

**Step 5：Commit**

```bash
git add src/main.js src/styles/global.css
git commit -m "feat(ui): add layout shell header sidebar and 50-50 main columns"
```

---

## Task 3：左栏内棋盘与列表排布 + 右栏状态条样式

**Files:**
- Modify: `src/styles/global.css`
- Modify: `src/ui/board.js`（可选：为棋盘容器加 class，去掉内联 style）
- Modify: `src/ui/moveList.js`（可选：为 wrap 加 class，部分样式迁到 CSS）

**Step 1：左栏内棋盘居中、列表与按钮在下**

在 `global.css` 中为左栏内容添加类或子元素样式（若 board 容器已有 class `chess-board-wrap`、列表已有 `move-list-wrap`）：

```css
.app-left .chess-board-wrap { display: flex; justify-content: center; margin-bottom: var(--space-2); flex-shrink: 0; }
.app-left .move-list-wrap { flex: 1; min-height: 0; overflow: auto; margin-top: 0; }
.app-left .move-list-wrap + button { margin-right: var(--space-1); margin-top: var(--space-1); }
```

在 `main.js` 中给 boardContainer 加 class：`boardContainer.className = 'chess-board-wrap'`（若 board.js 把 table 直接放进 container，可对 container 设该类）。

**Step 2：右栏状态/错误提示条**

给 msgEl 设置 class：`msgEl.className = 'status-bar'`；在 global.css 中：

```css
.status-bar { padding: var(--space-1) var(--space-2); margin-bottom: var(--space-1); font-size: 14px; border-radius: 2px; min-height: 24px; }
.status-bar:not(:empty) { background: var(--color-error-bg); color: var(--color-error-text); }
```

保证 msgEl 在 rightCol 中位于 video 上方（先 append msgEl 再 append video）。

**Step 3：移除或替换 board.js / moveList.js 中与全局风格冲突的内联样式**

- `src/ui/board.js`：保留 table 的 class `chess-board`，将 td 的边框/背景/字号等移到 `global.css` 的 `.chess-board` 规则中（8px 倍数），去掉内联 style。
- `src/ui/moveList.js`：为 wrap 加 class `move-list-wrap`（若尚未有），将 margin/button 等间距改为使用 CSS 类，与 global 的 8px 一致。

**Step 4：验证**

- 左栏：棋盘在上、居中；列表可滚动；撤销/导出在列表下。右栏：状态条有内容时呈浅红条，摄像头在下。

**Step 5：Commit**

```bash
git add src/styles/global.css src/ui/board.js src/ui/moveList.js src/main.js
git commit -m "style(ui): left column board and list layout, right column status bar"
```

---

## Task 4：侧栏菜单行为（新对局、设置、关于占位）

**Files:**
- Modify: `src/main.js`（为侧栏项绑定点击）
- Create: `src/ui/sidebar.js`（可选，用于封装侧栏创建与回调）

**Step 1：新对局**

- 侧栏「新对局」点击时：若 gameState 已有步数，先 `confirm('确定开始新对局？')`；确认后调用 `gameState.reset()`（若尚无 reset，则在 gameState 中实现：清空 moves、恢复初始 FEN），然后 `refreshBoard()`、`moveListView.update()`。realtimeLoop 若依赖首帧检测，新对局后下一帧会重新识别，无需改 loop。

**Step 2：gameState 增加 reset（若缺失）**

- 在 `src/gameState.js` 中增加 `reset()`：将内部 state 恢复为初始 FEN 与空 moves，并保持与现有 getState/undo/deleteMove 一致。

**Step 3：设置 / 关于**

- 「设置」点击：暂时 `alert('设置功能预留')` 或打开一个空的 modal/抽屉占位。
- 「关于」点击：`alert('ChessVision v0.1')` 或简单 modal。

**Step 4：验证**

- 走几步后点「新对局」并确认，棋盘与列表应清空；设置/关于有反馈。

**Step 5：Commit**

```bash
git add src/gameState.js src/main.js
git commit -m "feat(ui): sidebar New Game reset, Settings and About placeholders"
```

---

## Task 5：瑞士风组件细节与响应式断点

**Files:**
- Modify: `src/styles/global.css`

**Step 1：棋盘表格样式迁入 CSS**

- 在 global.css 中为 `.chess-board` 设置：border-collapse、table-layout、单元格宽高（如 40px 或 8px 倍数）、边框 1px solid var(--color-border)、背景交替色（浅米/深棕或浅灰/深灰）、字体大小、无圆角。

**Step 2：按钮统一**

- 为 moveList 中的按钮及后续可能的主按钮添加 class（如 `.btn`, `.btn-secondary`）：扁平、小圆角（2px）、主按钮用 var(--color-accent) 背景，次要描边或文字色。

**Step 3：窄屏断点**

- 在 `@media (max-width: 768px)` 中：`.app-body { flex-direction: column; }`；`.app-main { flex-direction: column; }`；`.app-sidebar` 可设为固定高度一行并横向排列，或隐藏并通过 Header 汉堡菜单显示（本任务仅做 column 堆叠：上摄像头、下棋盘+列表）；侧栏可暂时保持显示或收窄为图标行。

**Step 4：验证**

- 桌面下布局与设计说明一致；缩小窗口至 768px 以下，主内容区变为上下排列。

**Step 5：Commit**

```bash
git add src/styles/global.css
git commit -m "style(ui): Swiss component styles and responsive breakpoint"
```

---

## 执行方式说明

计划已保存至 `docs/plans/2025-03-01-chess-vision-ui-implementation-plan.md`。

**两种执行方式：**

1. **本会话内按任务驱动** — 使用 subagent-driven-development，每项任务由子 agent 执行，你在任务间做代码审查与验收。
2. **另开会话** — 在新会话中打开本项目（或对应 worktree），使用 executing-plans 技能按任务逐条执行，在检查点做验证。

请选择其一，或直接说「开始执行」由我按方式 1 推进。
