// iPad 사파리는 HTMLMediaElement.volume을 무시한다(2026-12-06). 배경음·영상은 공용 AudioContext 하나의 GainNode로 크기를 바꾼다.
// 연결은 요소마다 한 번, 같은 출처 파일이고 AudioContext가 이미 돌고 있을 때만 한다(멈춘 context에 물리면 소리가 사라진다).
// 그 밖에는(AudioContext 없음·연결 실패·다른 출처) 지금처럼 el.volume을 쓴다.
let context = null, failed = false;
const links = new WeakMap(), targets = new WeakMap();
function shared() {
  if (context || failed) return context;
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  try { context = Context ? new Context() : null; } catch { context = null; }
  if (!context) { failed = true; return null; }
  // 첫 터치·클릭·키 입력과 화면 복귀 때 깨운다(iOS는 입력 전이나 화면을 떠났다 오면 멈춰 있다).
  const wake = () => { if (context.state !== 'running' && !globalThis.document?.hidden) context.resume?.().catch?.(() => {}); };
  for (const type of ['pointerdown', 'touchend', 'keydown']) globalThis.addEventListener?.(type, wake, { capture: true, passive: true });
  globalThis.document?.addEventListener?.('visibilitychange', wake);
  wake();
  return context;
}
function sameOrigin(el) {
  const sources = [el.currentSrc, el.getAttribute?.('src'), el.src, ...[...(el.querySelectorAll?.('source') || [])].map(item => item.getAttribute('src') || item.src)].filter(Boolean);
  try { const here = globalThis.location?.href; return sources.every(src => new URL(src, here).origin === new URL(here).origin); } catch { return false; }
}
function link(el) {
  if (links.has(el)) return links.get(el);
  let gain = null;
  try {
    const ctx = sameOrigin(el) ? shared() : null;
    if (ctx && ctx.state === 'running') {
      const source = ctx.createMediaElementSource(el); gain = ctx.createGain();
      gain.gain.value = el.volume; targets.set(el, el.volume); el.volume = 1; source.connect(gain); gain.connect(ctx.destination);
    }
  } catch { gain = null; }
  // 연결하지 못한 요소는 다음 호출에서 다시 시도한다(첫 입력 전에 만들어진 배경음도 나중에 gain으로 옮겨 간다).
  if (gain) links.set(el, gain);
  return gain;
}
/** Current loudness of a media element (its GainNode when linked, else el.volume). */
export function mediaLevel(el) { return links.has(el) ? targets.get(el) : el.volume; }
/** Set a media element's loudness, through a GainNode when possible (iPad), else el.volume. Steps of a fade call this every 25 ms. */
export function setMediaLevel(el, level, rampSeconds = .025) {
  const value = Math.max(0, Math.min(1, level)), fresh = !links.has(el), gain = link(el);
  if (!gain) { el.volume = value; return 'volume'; }
  const param = gain.gain, now = gain.context?.currentTime ?? 0;
  targets.set(el, value);
  // 방금 연결한 새 요소는 첫 크기를 바로 정한다(새 요소의 volume 1에서 미끄러져 내려오며 잠깐 크게 들리지 않게).
  if (fresh) { param.value = value; return 'gain'; }
  try { param.cancelScheduledValues(now); param.setValueAtTime(param.value, now); param.linearRampToValueAtTime(value, now + rampSeconds); } catch { param.value = value; }
  return 'gain';
}
