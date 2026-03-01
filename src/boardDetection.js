/**
 * 简化版棋盘区域裁剪：取画面中央正方形区域，供识别使用
 * @param {HTMLCanvasElement} source
 * @param {{ size?: number, ratio?: number }} options - size 为输出边长；ratio 为相对短边的比例 (0~1)，默认 0.8
 * @returns {HTMLCanvasElement}
 */
export function cropBoard(source, options = {}) {
  const { ratio = 0.8 } = options;
  const w = source.width;
  const h = source.height;
  const side = Math.min(w, h) * ratio;
  const sx = (w - side) / 2;
  const sy = (h - side) / 2;

  const out = document.createElement('canvas');
  out.width = side;
  out.height = side;
  const ctx = out.getContext('2d');
  ctx.drawImage(source, sx, sy, side, side, 0, 0, side, side);
  return out;
}
