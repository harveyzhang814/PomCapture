/**
 * 走子列表 + 撤销 + 每步删除 + 导出 PGN
 * @param {HTMLElement} container
 * @param {{ getMoves: () => Array<{ san: string }>, onUndo: () => void, onDeleteMove?: (index: number) => void, getPgnString?: () => string }}
 */
export function createMoveListView(container, { getMoves, onUndo, onDeleteMove, getPgnString }) {
  const wrap = document.createElement('div');
  wrap.className = 'move-list-wrap';

  const list = document.createElement('div');
  list.style.marginTop = '8px';

  const undoBtn = document.createElement('button');
  undoBtn.textContent = '撤销';
  undoBtn.type = 'button';
  undoBtn.style.marginRight = '8px';
  undoBtn.style.marginTop = '8px';

  const exportBtn = document.createElement('button');
  exportBtn.textContent = '导出 PGN';
  exportBtn.type = 'button';
  exportBtn.style.marginTop = '8px';

  function render() {
    const moves = getMoves();
    list.innerHTML = '';
    let num = 1;
    for (let i = 0; i < moves.length; i++) {
      const span = document.createElement('span');
      span.style.marginRight = '8px';
      if (i % 2 === 0) {
        span.textContent = `${num}. ${moves[i].san}`;
      } else {
        span.textContent = moves[i].san;
        num++;
      }
      list.appendChild(span);
      if (onDeleteMove) {
        const del = document.createElement('button');
        del.textContent = '删';
        del.type = 'button';
        del.style.marginRight = '8px';
        del.style.fontSize = '12px';
        del.addEventListener('click', () => {
          onDeleteMove(i);
          render();
        });
        list.appendChild(del);
      }
    }
    undoBtn.disabled = moves.length === 0;
  }

  undoBtn.addEventListener('click', () => {
    onUndo();
    render();
  });

  if (getPgnString) {
    exportBtn.addEventListener('click', () => {
      const pgn = getPgnString();
      if (pgn) {
        navigator.clipboard.writeText(pgn).then(() => alert('PGN 已复制到剪贴板')).catch(() => {
          const a = document.createElement('a');
          a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(pgn);
          a.download = 'game.pgn';
          a.click();
        });
      } else {
        alert('暂无走子可导出');
      }
    });
  }

  wrap.appendChild(list);
  wrap.appendChild(undoBtn);
  if (getPgnString) wrap.appendChild(exportBtn);
  container.appendChild(wrap);

  return { update: render };
}
