// 손끝이 자리에서 조금 벗어나도 가장 가까운 자리를 찾는다(12-26). 54px까지는 태블릿에서 이웃한 두 자리의 둘레가 겹치지 않는다(1024×768에서 간격 110px).
export function nearestSlot(slots, { clientX, clientY }, reach = 54) {
  let nearest;
  for (const slot of slots) {
    const box = slot.getBoundingClientRect(), gap = Math.hypot(box.left + box.width / 2 - clientX, box.top + box.height / 2 - clientY);
    if (gap <= reach) { reach = gap; nearest = slot; }
  }
  return nearest;
}
// near(손끝 아래 요소, event): 놓을 곳 바로 위가 아닐 때 대신 받을 자리
export function mountTouchDrag(root, { sources, targets, near, onDrop, on }) {
  let drag, ghost, highlighted, suppressUntil = 0;
  function clear() { ghost?.remove(); highlighted?.classList.remove('drop-active'); ghost = null; highlighted = null; drag = null; }
  function targetAt(event) { const under = document.elementFromPoint(event.clientX, event.clientY); return under?.closest(targets) || near?.(under, event); }
  root.querySelectorAll(sources).forEach(source => {
    on(source, 'dragstart', event => event.preventDefault());
    on(source, 'pointerdown', event => { if (event.button !== 0 || source.disabled) return; drag = { source, x: event.clientX, y: event.clientY, moved: false }; source.setPointerCapture(event.pointerId); });
    on(source, 'pointermove', event => {
      if (!drag || drag.source !== source) return;
      if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8) return;
      event.preventDefault(); drag.moved = true;
      if (!ghost) { ghost = document.createElement('div'); ghost.className = 'drag-ghost'; ghost.innerHTML = source.innerHTML; document.body.append(ghost); }
      ghost.style.left = event.clientX + 'px'; ghost.style.top = event.clientY + 'px';
      const target = targetAt(event); highlighted?.classList.remove('drop-active'); highlighted = target; target?.classList.add('drop-active');
    });
    on(source, 'pointerup', event => {
      if (!drag || drag.source !== source) return;
      const moved = drag.moved, target = targetAt(event); clear();
      if (moved) { suppressUntil = performance.now() + 350; if (target) onDrop(source, target); }
    });
    on(source, 'pointercancel', clear);
    on(source, 'lostpointercapture', clear);
  });
  const suppress = event => { if (performance.now() < suppressUntil) { event.preventDefault(); event.stopImmediatePropagation(); } };
  document.addEventListener('click', suppress, true);
  return () => { clear(); setTimeout(() => document.removeEventListener('click', suppress, true), 60); };
}
