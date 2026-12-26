// 아이 손끝은 누르면서 14px쯤 밀린다(12-26). 16px 안쪽은 누른 것, 넘으면 끌기로 본다.
export const SLIP = 16;
// 손짓을 여기서 처리한 뒤 브라우저가 뒤따라 보내는 click을 버린다. 안드로이드처럼 안 보낼 때도 있으니, 새로 누르면 바로 그만둔다.
function swallowClick() {
  const done = new AbortController(), once = { capture: true, signal: done.signal };
  document.addEventListener('click', event => { event.preventDefault(); event.stopImmediatePropagation(); }, once);
  document.addEventListener('pointerdown', () => done.abort(), once);
  setTimeout(() => done.abort(), 350);
}
// 안드로이드는 손끝이 8px 넘게 밀리면 click을 보내지 않는다(12-26). 16px 안쪽이면 처음 누른 자리를 대신 누른다.
// 얹어 둔 손바닥이 밀리며 떨어진 것은 뺀다: 다른 손가락이 먼저 닿아 있거나(isPrimary가 아님) 0.5초 넘게 댄 것은 브라우저도 누른 것으로 치지 않는다.
export function mountSlipTap(views, on) {
  let press = null;
  views.forEach(view => {
    on(view, 'pointerdown', event => { press = event.isPrimary && event.button === 0 && !view.disabled ? { id: event.pointerId, at: event.timeStamp, on: event.target, x: event.clientX, y: event.clientY, slip: 0 } : null; });
    on(view, 'pointermove', event => { if (press?.id === event.pointerId) press.slip = Math.max(press.slip, Math.hypot(event.clientX - press.x, event.clientY - press.y)); });
    on(view, 'pointerup', event => {
      const tap = press;
      if (tap?.id !== event.pointerId) return;
      press = null;
      if (tap.slip < 8 || tap.slip >= SLIP || event.timeStamp - tap.at > 500) return;
      tap.on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: tap.x, clientY: tap.y }));
      swallowClick();
    });
    on(view, 'pointercancel', event => { if (press?.id === event.pointerId) press = null; });
  });
}
// 손바닥이 먼저 닿아 있으면 브라우저는 다음 손가락(isPrimary가 아님)에 click을 보내지 않는다(12-27). 톡 누른 단추에 click을 한 번 넘기고, 브라우저가 뒤늦게 보내는 click은 버린다.
// 누르는 순간 스스로 처리하는 것(공격, 방향 단추, 점프, 선 잇는 손잡이)은 pointerdown을 막거나 멈추므로 여기 오지 않는다. 1초 넘게 닿은 것은 단추에 얹힌 손바닥이다.
export function bindPalmTap(doc) {
  const taps = new Map();
  let passedAt = -Infinity;
  doc.addEventListener('pointerdown', () => { passedAt = -Infinity; }, true);
  doc.addEventListener('pointerdown', event => { if (!event.isPrimary && event.pointerType !== 'mouse' && !event.defaultPrevented && event.target.closest?.('button,a[href],summary,label,[role="button"]')) taps.set(event.pointerId, event); });
  doc.addEventListener('pointercancel', event => taps.delete(event.pointerId), true);
  doc.addEventListener('pointerup', event => {
    const down = taps.get(event.pointerId), on = down?.target;
    taps.delete(event.pointerId);
    if (!on?.isConnected || on.closest(':disabled') || Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) >= SLIP || event.timeStamp - down.timeStamp > 1000) return;
    on.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: down.clientX, clientY: down.clientY }));
    passedAt = event.timeStamp;
  });
  doc.addEventListener('click', event => {
    if (!event.isTrusted || !event.detail || event.timeStamp - passedAt > 500) return;
    passedAt = -Infinity; event.preventDefault(); event.stopImmediatePropagation();
  }, true);
}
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
  // 손가락마다 따로 적는다(12-26): 손바닥이나 다른 손가락이 카드에 닿거나, 밀리거나, 떨어져도 끌던 카드는 끝까지 간다.
  const drags = new Map(), cards = root.querySelectorAll(sources);
  function end(id) { const drag = drags.get(id); drags.delete(id); drag?.ghost?.remove(); drag?.over?.classList.remove('drop-active'); return drag; }
  function targetAt(event) { const under = document.elementFromPoint(event.clientX, event.clientY); return under?.closest(targets) || near?.(under, event); }
  mountSlipTap(cards, on);
  cards.forEach(source => {
    on(source, 'dragstart', event => event.preventDefault());
    on(source, 'pointerdown', event => { if (event.button !== 0 || source.disabled) return; end(event.pointerId); drags.set(event.pointerId, { x: event.clientX, y: event.clientY }); source.setPointerCapture(event.pointerId); });
    on(source, 'pointermove', event => {
      const drag = drags.get(event.pointerId);
      if (!drag || !drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < SLIP) return;
      event.preventDefault();
      if (!drag.ghost) { drag.ghost = document.createElement('div'); drag.ghost.className = 'drag-ghost'; drag.ghost.innerHTML = source.innerHTML; document.body.append(drag.ghost); }
      drag.ghost.style.left = event.clientX + 'px'; drag.ghost.style.top = event.clientY + 'px';
      drag.over?.classList.remove('drop-active'); drag.over = targetAt(event); drag.over?.classList.add('drop-active');
    });
    on(source, 'pointerup', event => {
      const target = targetAt(event), drag = end(event.pointerId);
      if (!drag?.ghost) return;
      swallowClick(); if (target) onDrop(source, target);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) on(source, type, event => end(event.pointerId));
  });
  return () => [...drags.keys()].forEach(end);
}
// 망원경·돌림판처럼 손을 그대로 따라 움직이는 것(12-26): 손가락이 여럿이어도 하나만 따라간다. 누가 닿을 때마다 새로 정한다. 누가 8px 가면 가장 멀리 간 것을 고르고, 그 뒤로는 16px마다 다시 본다.
export function leadFinger() {
  const at = new Map(), told = new Set(), gap = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), went = id => at.has(id) ? gap(at.get(id).now, at.get(id).base) : 0;
  let lead = null, led = null, tap = null, need = 0; // led: 누가 닿기 전까지 끌던 손가락. 바로 떼도 끈 것으로 끝낸다. tap: 떼면 누른 것이 될 손가락. 누가 끌고 있으면 없다. need: 따라가는 것이 없을 때 이만큼 가면 따라간다.
  const mark = () => at.forEach((finger, id) => { finger.base = finger.now; finger.pulled = finger.far; if (id !== lead) finger.last = finger.now; }); // 모두 지금 자리부터 다시 잰다. 함께 밀린 만큼을 나중에 겹쳐 더하지 않는다.
  // 모두가 움직임을 한 번씩 알린 뒤, 누가 16px 넘게 갔으면 다시 고른다. 하나 알릴 때마다 고르면, 손 전체가 한 번에 16px 넘게 밀릴 때 둘이 번갈아 넘겨받아 두 배로 움직인다.
  const choose = () => {
    told.clear();
    const ids = [...[lead, led].filter(id => at.get(id)?.pulled), ...[...at.keys()].reverse()], most = Math.max(...ids.map(went));
    if (most < (lead === null ? need : SLIP)) return;
    const next = ids.find(id => went(id) * 1.25 >= most); // 비슷하게 갔으면, 이미 16px 넘게 끌던 것이 먼저고 그다음은 나중에 닿은 것이다(손바닥은 대개 먼저 닿는다).
    if (went(lead) < 8) lead = next; // 따라가던 것이 쉬고 있었으면 새로 고른 것이 그동안 간 만큼도 더하고, 함께 밀리던 중이면 지금부터만 더한다.
    mark(); lead = next;
  };
  return {
    down(event) {
      tap = [...at.values()].some(finger => finger.far) ? null : event;
      led = lead ?? led; lead = null;
      at.set(event.pointerId, { now: event, last: event });
      at.forEach(finger => { finger.landed = finger.now; });
      need = at.size > 1 ? 8 : 0; mark();
    },
    // 따라갈 손가락이면 지난번 따라간 자리를 돌려준다.
    move(event) {
      const id = event.pointerId, finger = at.get(id);
      if (!finger) return;
      if (told.has(id)) choose();
      told.add(id); finger.now = event;
      if (gap(event, finger.landed) >= SLIP) { finger.far = true; tap = null; }
      if (told.size === at.size) choose();
      if (lead !== id) return;
      const last = finger.last; finger.last = event;
      return last;
    },
    // 뗀 손가락이 누른 것이면 'tap', 끌던 것이면 'drag', 닿아만 있던 것이면 ''.
    up(event) {
      const id = event.pointerId, result = tap?.pointerId === id && gap(event, tap) < 8 ? 'tap' : (lead ?? led) === id ? 'drag' : '';
      at.delete(id); told.delete(id); tap = null;
      if (!result) return result;
      lead = led = null; need = 2 * SLIP; mark(); // 남은 것이 구르는 손바닥인지 이어서 끄는 손가락인지 모르니 32px를 가야 따라간다.
      return result;
    },
  };
}
// 먼저 닿은 손바닥이 15px 넘게 밀리면 브라우저가 화면 밀기로 보고 끌던 손가락까지 끊는다(12-26). 넘길 것이 없는 화면과 칸에서는 밀기를 끈다. 두 손가락 확대는 그대로다.
export function holdStill(screen, signal) {
  const boxes = [screen, ...screen.querySelectorAll('.toolbox, .experiment-zone')];
  const watch = new ResizeObserver(() => boxes.forEach(box => { const room = box === screen ? document.scrollingElement : box; box.style.touchAction = room.scrollHeight > room.clientHeight + 1 ? '' : 'pinch-zoom'; }));
  boxes.forEach(box => [box, ...box.children].forEach(part => watch.observe(part)));
  signal.addEventListener('abort', () => watch.disconnect());
}
