/**
 * Recognizer 接口：输入图像，返回 FEN
 * @typedef {Object} RecognizeResult
 * @property {string} fen - 当前局面的 FEN 字符串
 *
 * @param {ImageData|HTMLCanvasElement} image
 * @returns {Promise<RecognizeResult>}
 */

/** 开局 FEN，供外部使用 */
export const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * @param {'mock'|'tfjs'} type
 * @returns {Promise<{ recognize(image: ImageData|HTMLCanvasElement): Promise<{ fen: string }> }>}
 */
export function createRecognizer(type) {
  if (type === 'tfjs') {
    return import('./recognizerTfjs.js').then((m) => m.recognizerTfjs);
  }
  return import('./recognizerMock.js').then((m) => m.recognizerMock);
}
