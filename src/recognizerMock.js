const INITIAL_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const recognizerMock = {
  /**
   * @param {ImageData|HTMLCanvasElement} _image
   * @returns {Promise<{ fen: string }>}
   */
  async recognize(_image) {
    return Promise.resolve({ fen: INITIAL_FEN });
  },
};
