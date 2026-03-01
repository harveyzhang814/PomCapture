/**
 * TensorFlow.js 棋盘识别（占位实现）
 * 完整实现需：1) 安装 @tensorflow/tfjs 2) 使用 ChessboardFenTensorflowJs 的冻结模型
 * 将 256×256 棋盘图拆为 32×32 格、跑 13 类分类后拼成 FEN
 * 当前：模型未接入时返回开局 FEN，便于前端切换 'tfjs' 时应用不报错
 */
const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const recognizerTfjs = {
  async recognize(_image) {
    // TODO: 加载 TF.js 与模型，对 image 做 256x256 归一化与 64 格分类，拼 FEN
    return Promise.resolve({ fen: INITIAL_FEN });
  },
};
