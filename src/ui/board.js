const PIECE_SYMBOLS = {
  K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

/**
 * 将 FEN 第一段解析为 8x8 数组（[rank0..rank7]，每 rank 为 8 格，白在下即 rank7 为第 1 行）
 * FEN 从第 8 行到第 1 行，/ 分隔，小写黑大写白
 */
function fenToGrid(fen) {
  const placement = fen.split(' ')[0];
  const grid = [];
  for (const row of placement.split('/')) {
    const line = [];
    for (const ch of row) {
      if (/\d/.test(ch)) {
        for (let i = 0; i < +ch; i++) line.push(null);
      } else {
        line.push(ch);
      }
    }
    grid.push(line);
  }
  return grid; // grid[0]=rank8, grid[7]=rank1
}

/**
 * 创建电子棋盘 DOM，白方在下（a1 左下）
 * @param {HTMLElement} container
 * @returns {{ update(fen: string): void }}
 */
export function createBoardView(container) {
  const table = document.createElement('table');
  table.setAttribute('aria-label', '棋盘');
  table.className = 'chess-board';
  table.style.borderCollapse = 'collapse';
  table.style.tableLayout = 'fixed';

  for (let r = 7; r >= 0; r--) {
    const tr = document.createElement('tr');
    for (let c = 0; c < 8; c++) {
      const td = document.createElement('td');
      td.dataset.rank = String(r + 1);
      td.dataset.file = String.fromCharCode(97 + c);
      td.style.width = td.style.height = '40px';
      td.style.border = '1px solid #888';
      td.style.textAlign = 'center';
      td.style.verticalAlign = 'middle';
      td.style.fontSize = '28px';
      td.style.backgroundColor = (r + c) % 2 === 0 ? '#f0d9b5' : '#b58863';
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  container.appendChild(table);

  const cells = [];
  const rows = table.querySelectorAll('tr');
  for (let i = 0; i < rows.length; i++) {
    cells.push(...rows[i].querySelectorAll('td'));
  }

  return {
    update(fen) {
      const grid = fenToGrid(fen);
      // DOM 行顺序：第一行 = rank1 = grid[7]，最后一行 = rank8 = grid[0]
      for (let idx = 0; idx < 64; idx++) {
        const gridRow = 7 - (idx >> 3);
        const gridCol = idx % 8;
        const piece = grid[gridRow][gridCol];
        cells[idx].textContent = piece ? PIECE_SYMBOLS[piece] || piece : '';
      }
    },
  };
}
