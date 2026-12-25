import { track } from './state.js';
import { moonSVG, dayMoon, icon } from './drawing.js';
import { button } from './ui.js';
import { bindDirectionPad, mapKeyDirection, MAP_VECTORS } from './map-controls.js';
import { pathDays, pathSections, pathGates, judgeDoor, finishPath, pathHelpAfter } from './moon-path.js';
import { lockOf } from './progression.js';

// Screen layer of "달빛 길 따라가기": start card, HUD, buttons, the card fallback and the reward.
// Both ways of playing (running in 3D, or pressing cards) hold a moon first, then ask judgeDoor() at the door.
// state.pathPassed keeps the gates already passed, so leaving and coming back goes on from there.
const idle = { x: 0, y: 0, jump: false };
const lookFirst = '‘내가 관측한 달’을 먼저 펴 봐요.';
const typing = target => !!target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');

/** The on-screen pad, the jump button and the keyboard become one steering state. */
function bindRunInput(root, blocked, signal) {
  const keys = new Map(), doc = root.ownerDocument, win = doc.defaultView;
  let touch = null, jump = false, tapped = null, tapUntil = 0;
  const release = () => { touch = null; };
  bindDirectionPad(root, '[data-run-dir]', item => item.dataset.runDir, {
    press: direction => { touch = direction; }, release, cancel: release, blocked, signal,
    // A keyboard or switch "click" on an arrow walks one short step.
    tap: direction => { tapped = direction; tapUntil = performance.now() + 380; },
  });
  const clear = () => { keys.clear(); touch = null; jump = false; tapped = null; };
  doc.addEventListener('keydown', event => {
    if (blocked() || event.isComposing || event.ctrlKey || event.altKey || event.metaKey || typing(event.target)) return;
    const direction = mapKeyDirection(event);
    if (direction) { keys.set(event.code || event.key, direction); event.preventDefault(); return; }
    // A focused button keeps Space for itself, so keyboard users can still press it.
    if (event.target?.closest?.('button,a,summary')) return;
    if (event.code === 'Space') { if (!event.repeat) jump = true; event.preventDefault(); }
  }, { signal });
  doc.addEventListener('keyup', event => { keys.delete(event.code || event.key); }, { signal });
  win.addEventListener('blur', clear, { signal });
  doc.addEventListener('visibilitychange', clear, { signal });
  const jumpButton = root.querySelector('[data-run="jump"]');
  jumpButton.addEventListener('pointerdown', event => { if (!blocked() && event.button <= 0) { jump = true; event.preventDefault(); } }, { signal });
  jumpButton.addEventListener('click', event => { if (!blocked() && event.detail === 0) jump = true; }, { signal });
  // After a tap the button gives focus back, so Space jumps instead of pressing it again.
  root.addEventListener('click', event => { const item = event.target.closest('.moon-run-pad button, .moon-run-jump, .moon-run-look summary'); if (item && event.detail > 0) root.querySelector('.moon-run-stage').focus({ preventScroll: true }); }, { signal });
  return {
    clear,
    read() {
      const steer = { x: 0, y: 0, jump };
      jump = false;
      if (blocked()) return idle;
      const held = new Set([...keys.values(), ...(touch ? [touch] : []), ...(tapped && performance.now() < tapUntil ? [tapped] : [])]);
      for (const direction of held) { steer.x += MAP_VECTORS[direction].x; steer.y -= MAP_VECTORS[direction].y; }
      return steer;
    },
  };
}

export function openMoonPath(quest, { state, dialog, persist, sound, reduced = false, showCompletedCard, loadStage = () => import('./moon-run-stage.js') }) {
  // Each moon drawing carries its own clip ids, so every place that shows the six moons draws them anew.
  const moons = () => pathDays.map(day => `<figure>${dayMoon(day)}<figcaption>${day}일째</figcaption></figure>`).join('');
  const arrows = [['up', '앞으로', '▲'], ['left', '왼쪽으로', '◀'], ['right', '오른쪽으로', '▶'], ['down', '뒤로', '▼']];
  const start = (label, mode, cls) => `<button type="button" class="btn ${cls}" data-run-start="${mode}">${label}</button>`;
  const body = `<div class="moon-run" data-view="intro">
    <section class="moon-run-intro">
      <img class="moon-run-art" src="/assets/generated/run-stage/start-card.webp" alt="" width="1280" height="720" decoding="async" draggable="false">
      <p class="bonus-lead"></p>
      <div class="moon-run-actions">${reduced ? start('달 카드로 문 열기', 'cards', 'primary') + start('3D 길로 달리기', 'run', 'secondary') : start('달빛 길 출발', 'run', 'primary') + start('달 카드로 문 열기', 'cards', 'secondary')}</div>
      <details class="moon-run-reference"><summary>내가 관측한 달</summary><div class="moon-run-record">${moons()}</div></details>
    </section>
    <section class="moon-run-game">
      <div class="moon-run-stage" tabindex="-1" aria-label="달빛 길 3D 화면. 방향키와 스페이스로 루미를 움직여요."><div class="moon-run-labels" aria-hidden="true"></div><p class="moon-run-loading">달빛 길을 준비하고 있어요…</p></div>
      <div class="moon-run-cards"></div>
      <div class="moon-run-hud">
        <ol class="moon-run-progress" aria-label="달 문 진행">${pathDays.map(day => `<li data-day="${day}"><span class="sr-only">${day}일째</span></li>`).join('')}</ol>
        <p class="moon-run-target"><span></span><b></b></p>
        <figure class="moon-run-prev" hidden><div></div><figcaption></figcaption></figure>
      </div>
      <p class="moon-run-tip" role="status" aria-live="polite"></p>
      <details class="moon-run-reference moon-run-look" hidden><summary>내가 관측한 달</summary><div class="moon-run-record">${moons()}</div></details>
      <div class="moon-run-pad" role="group" aria-label="루미 움직이기">${arrows.map(([direction, label, glyph]) => `<button type="button" data-run-dir="${direction}" aria-label="${label}">${glyph}</button>`).join('')}</div>
      <button type="button" class="moon-run-jump" data-run="jump" aria-label="점프">점프</button>
      <button type="button" class="btn secondary moon-run-switch" hidden>걷지 않고 달 고르기</button>
    </section>
    <section class="moon-run-done">
      <h3 tabindex="-1">관측소에 도착했어요!</h3>
      <div class="moon-run-record">${moons()}</div>
      <p>여섯 날의 달을 순서대로 지나왔어요. 밝은 부분은 오른쪽부터 차올랐다가, 왼쪽이 남으며 줄어들었어요.</p>
      <p class="moon-run-reward">${icon('spark', 20)} <span></span></p>
      <div class="moon-run-actions"><button type="button" class="btn secondary" data-run-again>처음부터 다시 하기</button>${button(state.scene === 's2b' ? '기록 완성하러 가기' : '닫기', 'close-modal', 'primary')}</div>
    </section>
  </div>`;
  dialog(quest.title, body, element => {
    element.classList.add('moon-run-dialog');
    const events = new AbortController(), signal = events.signal, root = element.querySelector('.moon-run'), find = selector => root.querySelector(selector);
    const host = find('.moon-run-stage'), cards = find('.moon-run-cards'), tipLine = find('.moon-run-tip'), switchButton = find('.moon-run-switch');
    // The start picture is decoration: if it cannot load, the card simply has none.
    find('.moon-run-art').addEventListener('error', event => event.target.remove(), { once: true });
    let gates = pathGates(), current = 0, held = -1, misses = 0, view = 'intro', stage = null, input = null, timer = 0, tipTimer = 0, lookTimer = 0, advice = '';
    // A wrong moon locks the lanterns until the child has opened the record of the six moons again (12-26).
    // Running the path once more after finishing it is review, so nothing locks then.
    const lock = lockOf(state, 'path'), record = find('.moon-run-look');
    function showLock() {
      root.toggleAttribute('data-locked', lock.locked);
      record.hidden = !lock.locked && !misses;
      if (record.hidden) record.open = false;
      cards.querySelectorAll('[data-moon]').forEach(item => item.setAttribute('aria-disabled', String(lock.locked)));
    }
    const show = next => { view = next; root.dataset.view = next; if (next === 'intro') find('.bonus-lead').textContent = state.pathPassed ? `지난번에 문을 ${state.pathPassed}개 열었어요. 거기서 이어 가요.` : '표지판 날짜와 같은 달을 들고 문으로 가요.'; };
    /** The goal lives once, in the target pill above. This line only carries hints and remarks: hints stay until
        the next event, passing remarks clear themselves after a few seconds. While the lanterns are locked it is
        never empty: it names the record that glows (12-26). */
    function tip(text, tone = 'hint', passing = false) {
      clearTimeout(tipTimer); tipLine.textContent = text || (lock.locked ? lookFirst : ''); tipLine.dataset.tone = tone;
      if (passing) tipTimer = setTimeout(() => { if (view === 'run') tip(''); }, 4200);
    }
    function hud() {
      root.querySelectorAll('.moon-run-progress li').forEach((item, index) => {
        item.dataset.state = index < current ? 'done' : index === current ? 'now' : '';
        if (index === current) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      });
      const gate = gates[current], target = find('.moon-run-target'), prev = find('.moon-run-prev');
      target.firstElementChild.textContent = gate ? `${pathSections[gate.section].name} · ${pathSections[gate.section].focus}` : '여섯 문을 모두 지났어요';
      target.lastElementChild.textContent = gate ? `다음 문 · ${gate.day}일째 달` : '관측소로 달려가요';
      prev.hidden = !current;
      if (current) { prev.firstElementChild.innerHTML = dayMoon(gates[current - 1].day); prev.lastElementChild.textContent = `지난 문 · ${gates[current - 1].day}일째`; }
    }
    /** Lumi takes a moon: from the path in 3D, or by pressing its card. False while the lanterns are locked. */
    function hold(index) {
      if (lock.locked) { if (tipLine.textContent !== lookFirst) tip(lookFirst); return false; }
      held = index; sound.play('place'); tip(advice || (current ? '' : '달을 들었어요. 이제 문으로 가요.'), 'hint', !advice);
      return true;
    }
    /** The one place a door is judged, for the 3D path and for the cards: only the moon in her hands counts. */
    function tryDoor(gateIndex) {
      const gate = gates[gateIndex];
      if (gateIndex !== current || !gate) return { ok: false };
      const result = judgeDoor(gate, held, misses);
      held = -1;
      if (result.reason === 'empty') tip(lock.locked ? lookFirst : result.hint);
      else if (result.ok) {
        current++; misses = 0; advice = ''; state.pathPassed = current; persist(); sound.play('discover'); switchButton.hidden = true; hud();
        tip(`${gate.day}일째 달의 문이 열렸어요!`, 'success', view === 'run');
      } else {
        misses++; track(state, 'retries'); persist(); sound.play('retry'); advice = result.hint;
        if (view === 'run' && misses >= pathHelpAfter) switchButton.hidden = false;
        // Left open from the last time, the record closes, so looking again is one press.
        if (state.bonus.path !== 'done') { lock.press('pick', { missed: true }); record.open = false; }
        tip(lock.locked ? '' : advice);
      }
      showLock();
      return result;
    }
    function stopRun() { stage?.dispose(); stage = null; input?.clear(); input = null; }
    function cleanup() { events.abort(); clearTimeout(timer); clearTimeout(tipTimer); clearTimeout(lookTimer); stopRun(); delete element.ownerDocument.defaultView.__moonRun; }
    function finish() {
      const fresh = finishPath(state, current);
      persist();
      stopRun(); sound.play('success'); show('done');
      find('.moon-run-reward span').textContent = fresh ? `${quest.reward}를 연구 키트에 담았어요.` : `${quest.reward}는 이미 연구 키트에 있어요.`;
      showCompletedCard?.();
      find('.moon-run-done h3').focus({ preventScroll: true });
    }
    function drawCards() {
      const gate = gates[current];
      cards.innerHTML = `<div class="moon-run-lanterns" role="group" aria-label="들고 갈 달 고르기">${gate.moons.map((moon, index) => `<button type="button" class="moon-run-lantern" data-moon="${index}" aria-pressed="false"><span class="sr-only">${index + 1}번 달 · </span>${moonSVG(moon.amount, moon.side)}</button>`).join('')}</div>
        <button type="button" class="moon-run-door" data-day="${gate.day}"><span class="moon-run-frame"></span><span class="moon-run-panel"></span><b>${gate.day}일째 문 열기</b></button>`;
    }
    const press = index => cards.querySelectorAll('[data-moon]').forEach((item, at) => item.setAttribute('aria-pressed', String(at === index)));
    function startCards(message = '') {
      stopRun(); held = -1; show('cards'); switchButton.hidden = true; hud();
      if (current >= gates.length) { finish(); return; }
      drawCards(); showLock();
      tip(lock.locked ? '' : message);
      cards.querySelector('button')?.focus({ preventScroll: true });
    }
    async function startRun() {
      show('run'); hud(); showLock(); host.dataset.ready = 'false'; tip('');
      sound.preload?.(); // footsteps, jump, splash and bump arrive before Lumi's first move
      try {
        const { createMoonRun } = await loadStage();
        if (signal.aborted || view !== 'run') return;
        const controls = bindRunInput(root, () => view !== 'run' || !stage || element.ownerDocument.hidden, signal);
        input = controls;
        const made = await createMoonRun({
          host, labels: find('.moon-run-labels'), gates, start: current, reduced,
          // If the dialog is replaced without a close event, the next frame notices and frees the 3D scene.
          read: () => { if (!root.isConnected) { queueMicrotask(cleanup); return idle; } return controls.read(); },
          // A closed door Lumi runs into: the same bump the map uses when a villain touches the hero, beside the retry tone.
          onDoor: gateIndex => { const result = tryDoor(gateIndex); if (!result.ok && gateIndex === current) sound.mapCue?.('contact'); return result; },
          onHold: (gateIndex, moonIndex) => hold(moonIndex),
          onNear: kind => tip(kind === 'jump' ? '개울은 점프로 건너요. 점프 버튼이나 스페이스를 눌러요.' : '턱은 점프로 올라가요.', 'hint', true),
          onFall: () => { sound.mapCue?.('splash'); tip('개울에 빠졌어요. 조금 앞에서 다시 달려요. 개울 앞에서 점프!', 'hint', true); },
          // Footsteps and the jump whoosh (sound.js stepCue, mapCues.jump).
          onCue: kind => { if (kind === 'step') sound.step?.(); else sound.mapCue?.(kind); },
          onArrive: () => { timer = setTimeout(finish, reduced ? 300 : 1500); },
          onLost: () => startCards('3D 화면 연결이 끊겨서 달 카드로 이어 가요.'),
        });
        if (signal.aborted || view !== 'run') { made.dispose(); return; }
        stage = made; host.dataset.ready = 'true';
        // Read-only handle for browser checks; it cannot change progress or the save.
        element.ownerDocument.defaultView.__moonRun = { get state() { return stage ? { ...stage.state, passed: stage.passed } : null; } };
        tip('');
        host.focus({ preventScroll: true });
      } catch {
        if (signal.aborted) return;
        startCards('이 기기에서는 3D 길을 열 수 없어요. 달 카드를 골라서 진행해요.');
      }
    }
    function begin(mode) {
      clearTimeout(timer); stopRun(); gates = pathGates(Math.random); current = state.pathPassed; held = -1; advice = '';
      misses = +lock.locked; // still locked from the last visit: the record stays on screen after it is opened
      if (mode === 'run') startRun(); else startCards();
    }
    root.addEventListener('click', event => {
      const starter = event.target.closest('[data-run-start]'), moon = event.target.closest('[data-moon]'), door = event.target.closest('.moon-run-door');
      if (starter) return begin(starter.dataset.runStart);
      if (event.target.closest('[data-run-again]')) { show('intro'); find('[data-run-start]').focus({ preventScroll: true }); return; }
      if (event.target.closest('.moon-run-switch')) return startCards('달 카드로 이어 가요. 지나온 문은 그대로예요.');
      if (view !== 'cards' || cards.dataset.opening) return;
      if (moon) { if (hold(+moon.dataset.moon)) press(held); return; }
      if (!door) return;
      const carried = cards.querySelector('[aria-pressed="true"]'), result = tryDoor(current);
      press(-1);
      if (!result.ok) { door.classList.remove('is-wrong'); carried?.classList.remove('is-wrong'); void door.offsetWidth; (carried || door).classList.add('is-wrong'); return; }
      // The moon hangs over the open door for a moment before the next gate comes.
      door.querySelector('.moon-run-frame').append(carried.querySelector('svg')); door.classList.add('is-open'); carried.classList.add('is-gone');
      cards.dataset.opening = 'true';
      timer = setTimeout(() => {
        delete cards.dataset.opening;
        if (current >= gates.length) finish(); else { drawCards(); cards.querySelector('button').focus({ preventScroll: true }); }
      }, reduced ? 500 : 900);
    }, { signal });
    // Either record opens the lock, on the start card or in the game. The lanterns wake once there was time to look,
    // and only then the line says what to compare. That stays until the door opens.
    root.addEventListener('toggle', event => {
      if (!event.target.open || !lock.locked) return;
      clearTimeout(lookTimer);
      lookTimer = setTimeout(() => { lock.press('look'); showLock(); if (view !== 'intro') tip(advice || '표지판 날짜와 같은 달을 찾아 들어요.'); }, 1300);
    }, { capture: true, signal });
    element.addEventListener('close', cleanup, { once: true });
    show('intro'); hud();
  }, button('닫기', 'close-modal', 'primary'));
}
