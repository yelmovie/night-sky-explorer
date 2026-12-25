// Remove only generated macOS metadata from this repository's dist directory.
// Source assets and user files outside dist are never visited.
import { readdir, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
const dist = resolve(import.meta.dirname, '../dist');
let removed = 0;
async function clean(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isFile() && (entry.name.startsWith('._') || entry.name === '.DS_Store')) {
      await rm(path); removed++;
    } else if (entry.isDirectory()) await clean(path);
  }
}
await clean(dist);
// Also guard against exFAT sidecars being regenerated after the build.
// The large PNG originals and the Jua font are never requested (the app loads the WebP copies and NanumSquareNeo),
// so they stay out of the upload.
const unusedOriginals = [
  // 공개용 안내로 교체한 macOS Yuna 검수 음성은 배포 목록에서 제외한다.
  'assets/audio/voices/local-model-phase-scope.mp3', 'assets/observatory.png', 'assets/logo.png', 'assets/rabbit.png', 'assets/fox.png', 'assets/fonts/jua-*.woff2',
  // 앱이 부르지 않는 옛 파일(2026-11-21 D6 전수 검색): 합성음으로 바뀐 .ogg 효과음, 예전 환영 음성, 다시 녹음 전 힌트 음성,
  // v4로 바뀐 달 표면, -redraw로 바뀐 지도 인물 그림. 이름을 조합해 쓰는 경로(stage-N, card-·thumb-, badge-, 행성 id)는 넣지 않았다.
  'assets/audio/*.ogg', 'assets/audio/npc-welcome.m4a', 'assets/audio/voices/hint-s1a-v2.mp3', 'assets/audio/voices/hint-s2a-v2.mp3', 'assets/audio/voices/hint-s2a-v3.mp3',
  'assets/generated/moon-surface-v3.webp', 'assets/map-encounters/ally.png', 'assets/map-encounters/hero.png', 'assets/map-encounters/villain-left.png',
  // 2026-11-21: el- 대사로 바뀌기 전 옛 음성 29개(2026-11-10). 앱은 voice-lines.js의 el-*.mp3만 부른다.
  ...['ending.mp3', 'hint-s1a.mp3', 'hint-s1b.mp3', 'hint-s2a.mp3', 'hint-s2b.mp3', 'hint-s3a.mp3', 'hint-s3b.mp3', 'hint-s4a.mp3', 'hint-s4b.mp3', 'hint-s5a.mp3', 'hint-s5b.mp3', 'intro-fox.mp3', 'intro-lumi.mp3', 'kit-progress.mp3', 'kit-ready.mp3', 'kit-restored.mp3', 'map-1.mp3', 'map-2.mp3', 'map-3.mp3', 'report.mp3', 'retry-half.mp3', 'retry-light.mp3', 'retry-planet.mp3', 'reward-1.mp3', 'reward-2.mp3', 'reward-3.mp3', 'reward-4.mp3', 'reward-5.mp3', 'welcome.mp3',
    // 2026-12-24: 모형 안내를 설정으로 모으며 더는 부르지 않는 대사.
    'el-model-phase-scope.mp3', 'el-model-phase-scope-v2.mp3', 'el-concept-3-4.mp3',
    // 2026-12-25: 4장 물음을 줄이고, 5장에 깃발 꽂기를, 달빛 길에 달 들기를, 코어에 틀린 말 바로잡기를 넣으며 다시 녹음한 대사의 앞 판.
    'el-retry-light-v2.mp3', 'el-hint-s4a-2-v2.mp3',
    'el-task-s5a-polaris.mp3', 'el-hint-s5a-polaris.mp3', 'el-hint-s5a-polaris-2.mp3',
    'el-task-s2b-path.mp3', 'el-hint-s2b-path.mp3', 'el-hint-s2b-path-2.mp3', 'el-report.mp3',
    // 같은 날 말투를 존댓말로 맞추며 다시 녹음한 대사의 앞 판.
    'el-retry-planet.mp3'].map(name => `assets/audio/voices/${name}`)];
await writeFile(join(dist, '.assetsignore'), ['**/._*', '**/.DS_Store', ...unusedOriginals].join('\n') + '\n');
console.log(`Build metadata: ${removed} generated sidecars removed; deployment exclusions written.`);
