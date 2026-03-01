# 国际象棋棋盘识别模型方案调研

**目的**：为「实体棋盘 → 实时 FEN/走子序列」的 Web 方案选型，从**前端轻量**、**本机**、**后端重型**三类中筛选可行方案，并从适用性、性能消耗、配置开发难度三方面评估。

**结论摘要**：  
- **前端 MVP**：优先用 **ChessboardFenTensorflowJs** 或 **YOLOv8n→TF.js 浏览器版** 做首版；若需更好鲁棒性再考虑自训/导出 ONNX 的「单图→FEN」小模型。  
- **本机/可选后端**：**End-to-End Chess Recognition (ChessReD)** 或 **YOLOv8 + 透视校正** 管道，适合做本地服务或后续后端 API。  
- **后端重型**：同一管道部署到 GPU 服务器，或采用 YOLOv11 + 时序滤波的完整实时方案。

---

## 一、前端轻量方案（浏览器内推理）

### 1.1 ChessboardFenTensorflowJs（Elucidation）

| 维度 | 说明 |
|------|------|
| **来源** | [GitHub](https://github.com/Elucidation/ChessboardFenTensorflowJs)，基于 [tensorflow_chessbot](https://github.com/Elucidation/tensorflow_chessbot) 的冻结模型 |
| **流程** | 输入图像 → 简单棋盘检测（Sobel 边缘，要求棋盘基本居中、对齐）→ 裁成 256×256 → 拆 32×32 格 → TF.js 模型逐格 13 类分类 → 拼 FEN |
| **适用性** | 针对**截图/单帧**设计；棋盘需**基本填满画面、对齐较好**；**任意朝向**需自行在前端做透视校正后再送入，否则易失败。实时视频可做「定时抽帧」再识别。 |
| **性能消耗** | 模型在浏览器内运行，体量属轻量级；中端桌面可接近实时，**低端/老旧手机可能卡顿**；依赖 TF.js（WebGL）。 |
| **配置/开发难度** | **低**。无后端，开箱即用；集成到现有前端即可。棋盘检测较弱，需在你这侧补**透视校正**（如用 OpenCV.js 或简单 homography）才能支持「任意角度」。 |

**小结**：适合作为**前端 MVP 的首选**，但要接受「先做一次棋盘检测+校正」的约定（可与「一局内朝向不变」结合：首帧做校正，后续用同一变换）。

---

### 1.2 浏览器内 YOLOv8（chessboard-detection-in-browser）

| 维度 | 说明 |
|------|------|
| **来源** | [GitHub](https://github.com/truekendor/chessboard-detection-in-browser)，YOLOv8n 自定义数据集训练后导出 **TensorFlow.js** |
| **流程** | 图像 → YOLOv8n(TF.js) 检测棋盘/棋子框 → 后处理得到格子与棋子类别；需自行从 bbox 反推 8×8 格子归属并生成 FEN。 |
| **适用性** | 可做**实时视频**；对**角度和构图**比 1.1 更宽容；若训练数据包含多角度，则更贴近「任意朝向」。当前仓库成熟度一般（星少），需验证在你的棋盘/棋子样式上的表现。 |
| **性能消耗** | YOLOv8n 相对轻，但在**手机**上仍可能 1–3 秒/帧或更慢；桌面 Chrome 可到数 FPS。 |
| **配置/开发难度** | **中**。需自己实现「检测框 → 格子映射 → FEN」的管道；若用 ONNX Runtime Web 替代 TF.js，可考虑 [Hyuto/yolov8-onnxruntime-web](https://github.com/Hyuto/yolov8-onnxruntime-web) 的解析逻辑。 |

**小结**：适合作为**前端方案 B**，在 1.1 对角度/构图不够稳时尝试；或作为「棋盘+棋子同时检测」的起点，再叠透视校正。

---

### 1.3 自训「单图→FEN」小模型 + ONNX Runtime Web

| 维度 | 说明 |
|------|------|
| **思路** | 用 [End-to-End Chess Recognition](https://github.com/tmasouris/end-to-end-chess-recognition) 或类似工作在本机/服务器上训练「整图→FEN」或「整图→64 格标签」的小型 CNN，再导出 **ONNX**，在浏览器用 **ONNX Runtime Web（WebGPU/WASM）** 推理。 |
| **适用性** | 若训练数据包含多角度（如 ChessReD），可较好支持**任意朝向**；输入为**已裁好的棋盘图**时效果最佳，故前端仍需「棋盘检测 + 透视校正」把画面裁成标准视角。 |
| **性能消耗** | 模型可控在较小规模（几 MB 级），**桌面/中端手机**在 WebGPU 下有望 1–2 秒内/帧；低端机用 WASM 回退，会更慢。 |
| **配置/开发难度** | **高**。需完成：数据准备 → 训练/微调 → ONNX 导出 → 前端预处理（裁棋盘、归一化）与推理对接；opset 与算子要兼容 ONNX Runtime Web。 |

**小结**：适合在**验证完 1.1/1.2 后**，对准确率或速度有更高要求时，作为前端「第二代」方案。

---

## 二、本机方案（电脑上跑 Python 或本地服务）

### 2.1 End-to-End Chess Recognition（ChessReD + PyTorch）

| 维度 | 说明 |
|------|------|
| **来源** | [GitHub](https://github.com/tmasouris/end-to-end-chess-recognition)，[论文](https://arxiv.org/abs/2310.04086)，[ChessReD 数据集](https://data.4tu.nl/datasets/99b5c721-280b-450b-b058-b2900b69a90f) |
| **流程** | **整图 → 模型 → 棋盘配置**（端到端，无需显式网格划分）；官方提供 [预训练权重](https://drive.google.com/file/d/1sEkIj5MrFncGnmHQt66o_huKjqoMkNQ3/view)。输入为**已包含棋盘的图像**（可先做一次棋盘检测+裁剪）。 |
| **适用性** | 针对**真实手机拍摄、多角度**的 ChessReD 训练，**任意朝向**支持好；适合「首帧/按需」识别或 1–2 秒一帧的准实时。实时视频可抽帧调用。 |
| **性能消耗** | 需 **Python 3.8+、PyTorch**；CPU 可跑但较慢，**有 GPU 更佳**；内存占用中等。 |
| **配置/开发难度** | **中**。克隆仓库、下权重、装依赖即可推理；若要给 Web 用，需再包一层 **HTTP 服务**（如 FastAPI），前端发图收 FEN。适合作为「本机/后端可插拔」的识别实现。 |

**小结**：非常适合作为**本机或后端**的「高准确率、多角度」方案；与前端组合时，前端负责摄像头、棋盘裁剪（可选）和展示，本机/后端只做「图→FEN」。

---

### 2.2 传统管道：OpenCV 棋盘检测 + 每格分类（含 linrock/chessboard-recognizer）

| 维度 | 说明 |
|------|------|
| **来源** | 如 [linrock/chessboard-recognizer](https://github.com/linrock/chessboard-recognizer)（约 140 star）：Python + TensorFlow 2，棋盘定位 → 切 32×32 格 → CNN 每格分类 → FEN；提供 [nn.zip 预训练](https://github.com/linrock/chessboard-recognizer/releases) 与 [训练图集](https://github.com/linrock/chessboard-recognizer/releases/download/v0.4/training-images.zip)。 |
| **流程** | 图像 → 棋盘检测与透视 → 8×8 裁剪 → 每格分类 → FEN。 |
| **适用性** | 对**棋盘对齐、光照**有一定要求；多角度需依赖棋盘检测质量。适合**桌面脚本或本地服务**，实时性取决于检测+分类速度。 |
| **性能消耗** | 中等；TF2 在 CPU 上可跑，GPU 更快。 |
| **配置/开发难度** | **中**。文档清晰，易跑通；若要服务化需自写 HTTP 封装。 |

**小结**：本机方案中**实现成本较低**的一种，适合作为「后端/本机」的备选或与 2.1 对比。

---

### 2.3 YOLOv8 / YOLOv11 棋盘+棋子检测 + 透视校正（研究/工程实现）

| 维度 | 说明 |
|------|------|
| **来源** | 如 [SurawutK/chess-move-tracking-yolo11](https://github.com/SurawutK/chess-move-tracking-yolo11)、[Roboflow 博客](https://blog.roboflow.com/automated-chess-game-recording-computer-vision) 等：先 **YOLO 检测棋盘角点/棋子**，再做 **homography 透视校正** → 标准化俯视图 → 格子归属 → FEN；部分实现带**时序滤波**与**棋规校验**以稳定走子序列。 |
| **流程** | 视频帧 → 棋盘定位/角点 → 透视变换 → 棋子检测（12/13 类）→ 格子映射 → FEN → 前后帧差分 + 规则校验 → 走子。 |
| **适用性** | **实时视频**友好（文献中有 30+ FPS on GPU）；可处理**斜拍、遮挡**等；与「一局内朝向不变」契合（首帧定 homography，后续复用）。 |
| **性能消耗** | **GPU 明显更优**（如 T4 上 30+ FPS）；CPU 上会慢不少。 |
| **配置/开发难度** | **高**。管道长（检测、校正、映射、时序、规则）；需要 YOLO 训练/微调或选用现成权重；适合作为**后端或桌面端**的「完整实时方案」。 |

**小结**：适合作为**本机或后端**的「高实时性、高鲁棒性」方案，开发量较大，可与 2.1 二选一或组合（例如 2.1 做首帧/校准，YOLO 做连续帧）。

---

## 三、后端重型方案（服务器 GPU）

| 方案 | 适用性 | 性能消耗 | 配置/开发难度 |
|------|--------|----------|----------------|
| **End-to-End (2.1) 上云** | 多角度、高准确率；适合按帧/按请求的 API | 单张图推理量小，GPU 可高并发 | 中：容器化 + 负载均衡 + 上传/下载带宽 |
| **YOLOv8/11 管道 (2.3) 上云** | 实时流或高帧率视频；可返回 FEN 或走子序列 | 高：需 GPU，显存与批大小相关 | 高：管道复杂，需考虑流式与延迟 |
| **CVChess 风格管道** | 与 2.1/2.3 类似：homography + 残差 CNN 每格分类；论文报告约 98.93% 格准确率 | 中等；可批处理多张图 | 高：需自实现或复现论文管道 |

**小结**：后端在「模型」层面与 2.1/2.3 复用即可，差异主要在**部署、扩展性、成本**；建议先定「前端 + 本机/后端接口」，再按需选 2.1 或 2.3 作为后端实现。

---

## 四、综合对比与推荐

| 类型 | 方案 | 适用性 | 性能消耗 | 配置/开发难度 | 推荐场景 |
|------|------|--------|----------|----------------|----------|
| **前端** | ChessboardFenTensorflowJs | 中（需补透视） | 低–中 | 低 | **MVP 首选** |
| **前端** | YOLOv8n 浏览器 (truekendor) | 中–高 | 中 | 中 | MVP 备选 / 多角度 |
| **前端** | 自训小模型 + ONNX Web | 高 | 中 | 高 | 迭代优化 |
| **本机** | End-to-End ChessReD | 高 | 中（建议 GPU） | 中 | **本机/后端首选** |
| **本机** | linrock recognizer | 中 | 中 | 中 | 本机备选 |
| **本机/后端** | YOLOv8/11 + 透视+时序 | 高 | 高（GPU） | 高 | 实时视频/后端 |
| **后端** | 同上，部署到云 GPU | 高 | 高 | 高 | 生产级实时服务 |

- **前端 MVP**：以 **ChessboardFenTensorflowJs** 为主，在前端增加**一次性棋盘检测与透视校正**（与「一局内朝向不变」一致）；若效果不足再试 **YOLOv8n 浏览器版** 或规划自训 ONNX 小模型。
- **本机/可选后端**：用 **End-to-End Chess Recognition** 提供「图→FEN」API，与前端通过统一抽象对接；若后续要强实时再引入 **YOLOv8/11 + 透视+时序** 管道。
- **扩展性**：前端抽象出「识别服务接口」（输入：图像或裁剪图；输出：FEN），便于从「纯前端」平滑切换到「本机/后端」而不改业务逻辑（走子推断、修正、撤销、PGN 导出）。

---

## 五、参考文献与链接

- [ChessboardFenTensorflowJs](https://github.com/Elucidation/ChessboardFenTensorflowJs)
- [chessboard-detection-in-browser](https://github.com/truekendor/chessboard-detection-in-browser)
- [End-to-End Chess Recognition (ChessReD)](https://github.com/tmasouris/end-to-end-chess-recognition) / [论文](https://arxiv.org/abs/2310.04086)
- [linrock/chessboard-recognizer](https://github.com/linrock/chessboard-recognizer)
- [ChessReD 数据集](https://data.4tu.nl/datasets/99b5c721-280b-450b-b058-b2900b69a90f)
- [ONNX Runtime Web](https://onnxruntime.ai/docs/get-started/with-javascript/web.html)
- [Real-Time Chessboard State Recognition Using YOLOv8](https://matjournals.net/engineering/index.php/JOIPAI/article/view/1317)
- [SurawutK/chess-move-tracking-yolo11](https://github.com/SurawutK/chess-move-tracking-yolo11)
