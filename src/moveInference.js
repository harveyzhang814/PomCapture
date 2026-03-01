import { Chess } from 'chess.js';

/**
 * 比较两 FEN 是否表示同一局面（仅棋子与轮到谁，忽略 castling/ep/clock）
 */
function fenPositionEqual(a, b) {
  const parts = (f) => f.split(' ').slice(0, 2).join(' ');
  return parts(a) === parts(b);
}

/**
 * 从前后两帧 FEN 推断唯一合法走子
 * @param {string} prevFen
 * @param {string} currFen
 * @returns {{ from: string, to: string, promotion?: string } | null}
 */
export function inferMove(prevFen, currFen) {
  if (fenPositionEqual(prevFen, currFen)) return null;
  let chess;
  try {
    chess = new Chess(prevFen);
  } catch {
    return null;
  }
  const legalMoves = chess.moves({ verbose: true });
  let found = null;
  for (const m of legalMoves) {
    const c = new Chess(prevFen);
    c.move(m);
    if (fenPositionEqual(c.fen(), currFen)) {
      if (found) return null;
      found = { from: m.from, to: m.to, promotion: m.promotion };
    }
  }
  return found;
}
