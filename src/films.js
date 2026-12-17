import { setMediaLevel } from './media-gain.js';
// 인트로·엔딩 영상(2026-11-21): 구글 플로우(Veo) 장면 3개를 교차 페이드로 잇고 일레븐랩스 대사·자막을 입힌 24초 영상.
// 대사와 자막은 영상 안에 들어 있어 따로 재생하지 않는다. 영상이 나오는 동안 배경음은 멈춘다(2026-12-05, 소리 규칙과 같음).
export const films = {
  intro: {
    title: '프롤로그 · 별빛 관측 연구소',
  },
  final: {
    title: '엔딩 · 연구소 복구',
  },
};

const base = name => `/assets/films/${name}`;

export function filmMarkup(name) {
  const film = films[name];
  return [
    `<div class="film-picture"><video playsinline preload="auto" poster="${base(name)}.webp" aria-label="${film.title} 영상 · 대사 자막 포함">`,
    `<source src="${base(name)}.webm" type="video/webm"><source src="${base(name)}.mp4" type="video/mp4"></video>`,
    '<button class="btn primary film-play" type="button" hidden>영상 재생</button></div>',
  ].join('');
}

// host 안의 영상을 재생한다. audible이 false(음소거·목소리 끔)면 소리 없이 자막만 본다.
export function mountFilm(host, { audible = true, volume = 1, sound, onEnd } = {}) {
  const video = host.querySelector('video'), play = host.querySelector('.film-play');
  let ended = false, disposed = false;
  video.muted = !audible;
  setMediaLevel(video, volume); // iPad에서도 크기가 먹도록 GainNode를 거친다(media-gain.js)
  sound?.setDucked(true, 'film');
  const finish = () => { if (ended || disposed) return; ended = true; onEnd?.(); };
  const start = async () => {
    try { await video.play(); play.hidden = true; }
    catch {
      // 자동 재생이 막히면 소리를 끄고 다시 시도하고, 그래도 안 되면 재생 버튼을 보인다.
      if (!video.muted) { video.muted = true; try { await video.play(); return; } catch {} }
      play.hidden = false; play.focus({ preventScroll: true });
    }
  };
  play.addEventListener('click', () => { play.hidden = true; video.play().catch(() => { play.hidden = false; }); });
  video.addEventListener('ended', finish);
  // 영상 파일을 못 받으면 멈추지 않고 다음 화면으로 넘어간다.
  video.addEventListener('error', finish, true);
  video.querySelectorAll('source').forEach(source => source.addEventListener('error', () => { if (source === video.querySelector('source:last-of-type')) finish(); }));
  const hidden = () => { if (document.hidden) video.pause(); };
  document.addEventListener('visibilitychange', hidden);
  start();
  return {
    skip() { if (!ended) { video.pause(); finish(); } },
    dispose() {
      disposed = true;
      document.removeEventListener('visibilitychange', hidden);
      video.pause(); video.removeAttribute('src'); video.querySelectorAll('source').forEach(source => source.remove()); video.load();
      sound?.setDucked(false, 'film');
    },
  };
}
