import { Chess } from 'chess.js';
import { INITIAL_FEN } from './recognizer.js';

/**
 * 对局状态：FEN + 走子列表，支持应用步、撤销、重置
 */
export function createGameState() {
  let chess = new Chess(INITIAL_FEN);
  const moves = [];

  return {
    getState() {
      return {
        fen: chess.fen(),
        moves: [...moves],
        nextToMove: chess.turn(),
      };
    },

    /**
     * @param {{ from: string, to: string, promotion?: string }} move
     * @returns {boolean}
     */
    applyMove(move) {
      const result = chess.move(move);
      if (result) {
        moves.push(result);
        return true;
      }
      return false;
    },

    undo() {
      if (moves.length === 0) return false;
      moves.pop();
      chess = new Chess(INITIAL_FEN);
      for (const m of moves) chess.move(m);
      return true;
    },

    /** 删除第 index 步及之后的所有步（0-based） */
    deleteMove(index) {
      if (index < 0 || index >= moves.length) return false;
      moves.splice(index);
      chess = new Chess(INITIAL_FEN);
      for (const m of moves) chess.move(m);
      return true;
    },

    reset() {
      chess = new Chess(INITIAL_FEN);
      moves.length = 0;
    },

    /** 直接设置当前 FEN（修正局面时用），并清空后续走子 */
    setFen(fen) {
      try {
        chess.load(fen);
        moves.length = 0;
        return true;
      } catch {
        return false;
      }
    },
  };
}
