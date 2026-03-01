/**
 * 走子列表 + 撤销按钮
 * @param {HTMLElement} container
 * @param {{ getMoves: () => Array<{ san: string }>, onUndo: () => void }}
 */
export function createMoveListView(container, { getMoves, onUndo }) {
  const wrap = document.createElement('div');
  wrap.className = 'move-list-wrap';

  const list = document.createElement('ol');
  list.style.marginTop = '8px';
  list.style.paddingLeft = '24px';

  const undoBtn = document.createElement('button');
  undoBtn.textContent = '撤销';
  undoBtn.type = 'button';
  undoBtn.style.marginTop = '8px';
  undoBtn.addEventListener('click', () => {
    onUndo();
    render();
  });

  function render() {
    const moves = getMoves();
    list.innerHTML = '';
    let line = '';
    let num = 1;
    for (let i = 0; i < moves.length; i++) {
      if (i % 2 === 0) {
        line = `${num}. ${moves[i].san}`;
      } else {
        line += ` ${moves[i].san}`;
        const li = document.createElement('li');
        li.textContent = line;
        list.appendChild(li);
        num++;
      }
    }
    if (moves.length % 2 === 1) {
      const li = document.createElement('li');
      li.textContent = line;
      list.appendChild(li);
    }
    undoBtn.disabled = moves.length === 0;
  }

  wrap.appendChild(list);
  wrap.appendChild(undoBtn);
  container.appendChild(wrap);

  return { update: render };
}
