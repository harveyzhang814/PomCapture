/**
 * 从走子列表生成 PGN 字符串（仅棋步部分）
 * @param {Array<{ san: string }>} moves
 * @returns {string}
 */
export function getPgnString(moves) {
  let s = '';
  let num = 1;
  for (let i = 0; i < moves.length; i++) {
    if (i % 2 === 0) s += num + '. ';
    s += moves[i].san + ' ';
    if (i % 2 === 1) num++;
  }
  return s.trim();
}
