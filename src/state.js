import { freshLightTrial, normalizeLightTrial, lightTrialReady } from './light-trial.js';
import { normalizeMapHits } from "./map-encounter-progress.js";
import { solarOrder, requiredPlanets, planets, bodies, labBodies, patternRegions, starNames } from "./data.js";
import { noteTry, normalizeAchievement } from "./achievement.js";
import { cloudyDays } from "./discovery-route.js";
import { moonSurfaceChoices, patternChoices, offPicture } from "./reflection-chips.js";

// Keep the existing key so an upgrade never starts a second, empty research log.
export const SAVE_KEY = "starlight-lab:v1";
export const stageKeys = ["", "moon", "phases", "planets", "classification", "pattern"];
const stageIds = [1, 2, 3, 4, 5];
const predictionDays = [14, 24];
const legacyBodyIds = ["sun", "sirius", "venus", "jupiter"];
const legacyPlanetIds = ["mars", "jupiter", "saturn"];
const prediction = (side = "right", amount = 35) => ({
  amount, side, original: null, revealed: false, overlay: false, reflection: "",
});
const patternCase = () => ({
  lines: [], original: null, compared: false, showReference: false, reflection: "",
});

// 5a 「놓인 모양」 문장이 생기기 전에 그 단계를 지난 저장에 넣는 표시(2026-12-01). 화면에는 보이지 않는다.
export const LEGACY_SHAPE = "이전 기록";
export const scenes = [
  "home", "map",
  ...stageIds.flatMap((n) => [`s${n}a`, `s${n}b`]),
  "core", "results",
];
export function freshState() {
  return {
    version: 2, mapRepairs: [], mapHits: {},
    name: "별빛 연구원",
    scene: "home",
    resume: "map",
    started: false,
    intro: false,
    // 인트로 영상(2026-11-21)을 한 번 띄웠는지. 다시 시작하면 바로 이야기 화면으로 간다.
    introFilm: false,
    settings: {
      muted: false, reducedMotion: false, adminUnlock: false,
      // 배경음 기본 50%(2026-12-05 9~16번 통일 기준: 대사보다 6~8 LU 작게). mix 1 = 이 기준으로 옮긴 저장.
      bgm: true, sfx: true, bgmVolume: 50, mix: 1,
      // 소리 3차(2026-11-20): 목소리 스위치(대사·내레이션·악당 음성·개념 자막 음성)와 효과음 크기(%, 100 = 이전과 같은 크기).
      voice: true, sfxVolume: 100,
    },
    visited: [],
    drafts: {
      moon: {
        x: 30, y: -20, zoom: 1, focus: 30,
        photos: [],
        // 두 배율 사진을 비교해 고른 문장(2026-11-30). 이 값이 없는 옛 저장의 진행은 그대로 열린다(progression.js zoomNotePending).
        zoomNote: "",
        comparisons: [{ spots: [], observation: "" }, { spots: [], observation: "" }],
      },
      // compare: 선택 활동 「두 날의 달 비교」(2026-11-30). 완료 조건에는 넣지 않는다.
      // cloudy: 구름에 가려 「관측 못함」으로 적은 날(2026-12-22). 없는 옛 저장은 빈 값으로 열리고 완료 조건에는 넣지 않는다.
      phases: { day: 3, captures: [], cloudy: [], predictions: { 14: prediction(), 24: prediction("left", 60) }, compare: { days: [], note: "" }, changeNote: "" },
      planets: {
        selected: "mercury", records: {}, feature: "", candidate: "",
        order: ['sun', ...Array(8).fill(null)], groups: {}, // the Sun is fixed in the middle of the orbit board
      },
      classification: { viewed: [], answers: {}, lightTrial: freshLightTrial() },
      pattern: {
        activeCase: "cassiopeia", observed: [],
        cases: { cassiopeia: patternCase(), dipper: patternCase() },
        // 북극성 찾기(2026-11-21): 북두칠성 국자 끝 두 별을 차례로 누른 기록과 북극성을 찾았는지.
        polaris: { pointers: [], found: false },
        // 별 무리마다 고른 「놓인 모양」 문장(2026-12-01). 이 값이 없는 옛 저장의 진행은 그대로 열린다(progression.js shapePending).
        shapes: { cassiopeia: "", dipper: "" },
      },
    },
    challengeAnswers: { 1: "", 2: "", 3: "", 4: "", 5: "" },
    // Behaviour counts only shape the non-ranking inquiry style on the certificate.
    stats: { observations: 0, reviews: 0, retries: 0, hints: 0 },
    // 나의 성취 기록(2026-12-01): 활동 id → { tries, help }. 단계는 achievement.js가 계산한다. 없는 옛 저장은 빈 값으로 열린다.
    achievement: {},
    // 1·3·5장 들어가기 전 「먼저 예상」(2026-12-01): 장 번호 → 고른 보기 번호. 정답이 없는 예상이라 판정하지 않는다.
    guesses: {},
    // 다시 도전 별(2026-12-05): 끝낸 장을 다시 해서 도움 없이 마친 장 번호 → true. 처음 기록·보상은 바꾸지 않는다.
    replayStars: {},
    // Optional bonus rewards. A save written before a key existed opens with that key empty.
    bonus: { cloudy: "", planet: "", path: "" },
    // 달빛 길에서 지나온 문 수(2026-12-25, 0~6). 나갔다 와도 이어서 하고, 다 지나면 0으로 돌아간다. 이 값이 없는 옛 저장은 0이다.
    pathPassed: 0,
    evidence: {},
    core: { connections: {}, angle: 15, restored: false, reportSeen: false },
    legacyV1: null,
    updatedAt: null,
  };
}
export const clone = (value) => structuredClone(value);
export function track(s, kind) {
  if (Object.hasOwn(s.stats, kind)) s.stats[kind] = Math.min(9999, (Number(s.stats[kind]) || 0) + 1);
  if (kind === "retries") noteTry(s);
}
export function completedCount(s) {
  return stageIds.filter((n) => !!s.evidence[n]).length;
}
export function stageOpen(s, n) {
  return stageIds.includes(n) && (s.settings.adminUnlock || n === 1 || !!s.evidence[n - 1]);
}
export function photoReady(m) {
  return !!m && ["x", "y", "zoom", "focus"].every((k) => Number.isFinite(m[k])) &&
    Math.abs(m.x) <= 12 && Math.abs(m.y) <= 12 &&
    m.zoom >= 1.3 && m.zoom <= 3 && Math.abs(m.focus - 72) <= 12;
}
const textReady = (v) => typeof v === "string" && v.trim().length >= 3;
export const validCaptureDays = (values) => [...new Set(
  (Array.isArray(values) ? values : []).filter((v) => Number.isInteger(v) && v >= 0 && v <= 29),
)];
const observedStars = (values) => [...new Set(
  (Array.isArray(values) ? values : []).filter((id) => Object.hasOwn(starNames, id)),
)];
const validSpots = (spots) => {
  const unique = new Map();
  for (const p of Array.isArray(spots) ? spots : []) {
    if (p && Number.isFinite(p.x) && Number.isFinite(p.y) && Math.hypot(p.x - 50, p.y - 50) < 49)
      unique.set(`${p.x}:${p.y}`, { x: p.x, y: p.y });
  }
  return [...unique.values()].slice(-2);
};
const validLines = (lines, allowed = Object.keys(starNames)) => {
  const unique = new Map();
  for (const line of Array.isArray(lines) ? lines : []) {
    if (Array.isArray(line) && line.length === 2 && line[0] !== line[1] && line.every((id) => allowed.includes(id)))
      unique.set([...line].sort().join(":"), [...line]);
  }
  return [...unique.values()].slice(0, 30);
};
const recordReady = (p, record) => record?.candidate === p.id && record?.feature === p.feature;
export function firstReady(s, n) {
  const d = s.drafts;
  switch (n) {
    case 1: {
      const photos = d.moon.photos.filter(photoReady);
      return photos.length >= 2 && new Set(photos.map((p) => Math.round(p.zoom * 10))).size >= 2;
    }
    case 2: {
      const days = validCaptureDays(d.phases.captures);
      return days.length >= 6 && days.some((day) => day < 15) && days.some((day) => day >= 15);
    }
    case 3:
      return requiredPlanets.every((id) => recordReady(planets.find((p) => p.id === id), d.planets.records[id]));
    case 4:
      return labBodies.every((b) => d.classification.viewed.includes(b.id)) && lightTrialReady(d.classification.lightTrial);
    case 5: {
      const observed = observedStars(d.pattern.observed);
      const regionStars = Object.values(patternRegions).flatMap((r) => r.stars);
      // 이미 두 번째 활동(별 패턴)을 시작한 옛 저장은 북극성 찾기 전이라도 그대로 연다(해금이 줄지 않게).
      const polarisDone = d.pattern.polaris?.found || Object.values(d.pattern.cases).some((c) => c?.original) ||
        Object.values(d.pattern.shapes || {}).includes(LEGACY_SHAPE);
      return observed.filter((id) => regionStars.includes(id)).length >= 6 &&
        Object.values(patternRegions).every((r) => observed.filter((id) => r.stars.includes(id)).length >= 2) && !!polarisDone;
    }
    default: return false;
  }
}
export function stageReady(s, n) {
  if (!firstReady(s, n)) return false;
  const d = s.drafts;
  switch (n) {
    case 1:
      return d.moon.comparisons.length >= 2 && d.moon.comparisons.slice(0, 2).every(
        (c) => validSpots(c.spots).length >= 2 && textReady(c.observation),
      );
    case 2:
      return predictionDays.every((day) => {
        const p = d.phases.predictions[day];
        return p && p.original && Number.isFinite(p.original.amount) && p.original.amount >= 0 && p.original.amount <= 100 &&
          ["left", "right"].includes(p.original.side) && p.revealed && p.overlay && textReady(p.reflection);
      });
    case 3:
      return solarOrder.every((id, i) => d.planets.order[i] === id);
    case 4:
      return bodies.every((b) => d.classification.answers[b.id]?.kind === b.kind &&
        d.classification.answers[b.id]?.reason === b.evidence);
    case 5:
      return Object.entries(patternRegions).every(([id, r]) => {
        const c = d.pattern.cases[id];
        return c && validLines(c.original, r.stars).length >= 2 && validLines(c.lines, r.stars).length >= 2 &&
          c.compared && textReady(c.reflection);
      });
    default: return false;
  }
}
export function canAccess(s, scene) {
  if (!scenes.includes(scene)) return false;
  if (["home", "map"].includes(scene) || s.settings.adminUnlock) return true;
  if (scene === "core") return completedCount(s) === 5;
  if (scene === "results") return s.core.restored && completedCount(s) === 5;
  const n = Number(scene[1]);
  return stageOpen(s, n) && (scene.endsWith("a") || firstReady(s, n) || !!s.evidence[n]);
}
export function coreReady(s, core = s.core) {
  return completedCount(s) === 5 &&
    stageIds.every((n) => Number(core.connections[n]) === n) && Math.abs(core.angle - 180) <= 10;
}
export function completeStage(s, n) {
  if (!stageReady(s, n)) return false;
  if (s.evidence[n]) return true; // Keep the first completed observation as evidence.
  s.evidence[n] = {
    data: clone(s.drafts[stageKeys[n]]),
    date: new Date().toISOString(),
    schemaVersion: 2,
    challengeAnswer: s.challengeAnswers[n] || "",
  };
  return true;
}

function safe(v, depth = 0) {
  if (depth > 12) return null;
  if (typeof v === "string") return v.slice(0, 600);
  if (Array.isArray(v)) return v.slice(0, 40).map((x) => safe(x, depth + 1));
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v)
      .filter(([k]) => !["__proto__", "prototype", "constructor"].includes(k))
      .slice(0, 40).map(([k, x]) => [k, safe(x, depth + 1)]));
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  return typeof v === "boolean" || v === null ? v : null;
}
function clean(template, raw, depth = 0) {
  if (depth > 12 || raw === undefined || raw === null) return clone(template);
  if (Array.isArray(template)) return Array.isArray(raw) ? safe(raw, depth + 1) : clone(template);
  if (template && typeof template === "object")
    return Object.fromEntries(Object.entries(template).map(([k, v]) => [k, clean(v, raw?.[k], depth + 1)]));
  if (typeof template === "string") return typeof raw === "string" ? raw.slice(0, 600) : template;
  if (typeof template === "number") return Number.isFinite(raw) ? raw : template;
  if (typeof template === "boolean") return typeof raw === "boolean" ? raw : template;
  return safe(raw, depth + 1);
}
const bounded = (v, lo, hi, fallback) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : fallback;
function normalizePrediction(raw, side) {
  const p = clean(prediction(side), raw);
  p.amount = bounded(p.amount, 0, 100, 35);
  p.side = p.side === "left" ? "left" : "right";
  if (p.original) {
    p.original = Number.isFinite(p.original.amount) && ["left", "right"].includes(p.original.side)
      ? { amount: bounded(p.original.amount, 0, 100, 35), side: p.original.side } : null;
  }
  // 비교는 항상 original로 그린다. 예전 모형 조절값은 그대로 보존한다.
  if (p.original && p.revealed) {
    p.overlay = true;
    // 짧은 임시 메모가 완료되지 않은 답을 잠그지 않도록 한다.
    if (!textReady(p.reflection)) p.reflection = '';
  } else {
    p.revealed = false;
    p.overlay = false;
    p.reflection = '';
  }
  return p;
}
function normalizeDrafts(s, legacyShapes = false) {
  const d = s.drafts;
  for (const key of ["x", "y"]) d.moon[key] = bounded(d.moon[key], -80, 80, key === "x" ? 30 : -20);
  d.moon.zoom = bounded(d.moon.zoom, 1, 3, 1);
  d.moon.focus = bounded(d.moon.focus, 0, 100, 30);
  d.moon.photos = d.moon.photos.filter((p) => p && ["x", "y", "zoom", "focus"].every((k) => Number.isFinite(p[k]))).slice(0, 2);
  d.moon.comparisons = [0, 1].map((i) => {
    const c = d.moon.comparisons[i];
    return { spots: validSpots(c?.spots), observation: typeof c?.observation === "string" ? c.observation.slice(0, 600) : "" };
  });
  d.phases.day = Math.round(bounded(d.phases.day, 0, 29, 3));
  d.phases.captures = validCaptureDays(d.phases.captures);
  // 흐린 날만 받는다. 그날을 달 그림으로 담아 둔 옛 기록이 있으면 달 그림을 남긴다.
  d.phases.cloudy = validCaptureDays(d.phases.cloudy).filter((day) => cloudyDays.includes(day) && !d.phases.captures.includes(day));
  {
    const raw = d.phases.compare, days = validCaptureDays(raw?.days).filter((day) => d.phases.captures.includes(day)).slice(0, 2);
    d.phases.compare = { days, note: days.length === 2 && typeof raw?.note === "string" ? raw.note.slice(0, 600) : "" };
  }
  // 2a: 여섯 날을 담은 뒤 학생이 고른 「달라진 모습」 문장(2026-12-11). 없는 옛 저장은 progression.js changeNotePending이 다시 묻지 않는다.
  d.phases.changeNote = typeof d.phases.changeNote === "string" ? d.phases.changeNote.slice(0, 600) : "";
  for (const day of predictionDays) d.phases.predictions[day] = normalizePrediction(d.phases.predictions[day], day === 24 ? "left" : "right");
  if (!planets.some((p) => p.id === d.planets.selected)) d.planets.selected = "mars";
  // Keep an unfinished choice as a draft. Completion validates the observed feature separately.
  d.planets.records = Object.fromEntries(planets.filter((p) => d.planets.records?.[p.id] && typeof d.planets.records[p.id] === "object")
    .map((p) => [p.id, {
      candidate: planets.some((x) => x.id === d.planets.records[p.id].candidate) ? d.planets.records[p.id].candidate : "",
      feature: typeof d.planets.records[p.id].feature === "string" ? d.planets.records[p.id].feature.slice(0, 600) : "",
    }]));
  d.planets.order = Array.from({ length: 9 }, (_, i) => i === 0 ? 'sun' : solarOrder.includes(d.planets.order[i]) && d.planets.order[i] !== 'sun' ? d.planets.order[i] : null);
  // 선택 묶기는 두 무리(암석 / 기체)다. 예전 저장의 세 번째 무리(ice)는 기체 쪽으로 옮긴다(2026-12-01).
  d.planets.groups = Object.fromEntries(planets.filter((p) => ["rock", "gas", "ice"].includes(d.planets.groups?.[p.id]))
    .map((p) => [p.id, d.planets.groups[p.id] === "ice" ? "gas" : d.planets.groups[p.id]]));
  d.classification.lightTrial = normalizeLightTrial(d.classification.lightTrial);
  // 칸마다 까닭을 고르던 물음은 없앴다(12-25). 맞는 칸에 든 천체는 가림판으로 확인한 것을 까닭으로 적어, 고르던 중에 멈춘 옛 저장도 이어진다.
  d.classification.answers = Object.fromEntries(bodies.map((b) => {
    const kind = ["star", "planet"].find((k) => k === d.classification.answers?.[b.id]?.kind) || "";
    return [b.id, { kind, reason: kind === b.kind ? b.evidence : "" }];
  }));
  // 처음 보는 빛(12-25)은 칸에 넣은 것만 본 것으로 둔다. 예전에는 4a에서 여덟을 다 가려 봐서, 그대로 두면 4b에서 답이 먼저 보인다.
  d.classification.viewed = [...new Set(d.classification.viewed)].filter((id) => bodies.some((b) => b.id === id && (!b.mystery || d.classification.answers[id].reason)));
  d.pattern.observed = observedStars(d.pattern.observed);
  {
    const raw = d.pattern.polaris, steps = ["Merak", "Dubhe"];
    const given = Array.isArray(raw?.pointers) ? raw.pointers : [];
    const pointers = [];
    for (const id of given) { if (id !== steps[pointers.length]) break; pointers.push(id); }
    d.pattern.polaris = { pointers, found: raw?.found === true && pointers.length === 2 };
  }
  {
    // 모양 칸이 생기기 전의 저장(legacyShapes)에서 이미 북극성을 찾았거나 5장을 지났으면 「이전 기록」으로 채워 다시 묻지 않는다.
    const passed = legacyShapes && (d.pattern.polaris.found || !!s.evidence?.[5] || Object.values(d.pattern.cases || {}).some((c) => c?.original));
    d.pattern.shapes = Object.fromEntries(Object.keys(patternRegions).map((id) => {
      const text = typeof d.pattern.shapes?.[id] === "string" ? d.pattern.shapes[id].slice(0, 600) : "";
      return [id, text.trim().length >= 3 ? text : passed ? LEGACY_SHAPE : ""];
    }));
  }
  if (!Object.hasOwn(patternRegions, d.pattern.activeCase)) d.pattern.activeCase = "cassiopeia";
  for (const [id, r] of Object.entries(patternRegions)) {
    const c = clean(patternCase(), d.pattern.cases[id]);
    c.lines = validLines(c.lines, r.stars);
    c.original = validLines(c.original, r.stars);
    // 저장 단추는 선 두 개부터 눌린다. 그보다 적은 것은 옛 저장(v1)을 별 무리 둘로 나누며 생긴 빈 기록이라, 선만 남기고 아직 저장하지 않은 카드로 둔다.
    d.pattern.cases[id] = c.original.length >= 2 ? c : { ...patternCase(), lines: c.lines };
  }
  return s;
}

// v1 had shorter activities. Validate against those original requirements, then
// retain their real completed records without pretending the extra v2 work was done.
function legacyReady(data, n) {
  if (!data || typeof data !== "object") return false;
  // Match the old validator exactly: v1 did not deduplicate marks or lines.
  const oldSpots = (spots) => (Array.isArray(spots) ? spots : []).filter((p) =>
    p && typeof p.x === "number" && typeof p.y === "number" && Math.hypot(p.x - 50, p.y - 50) < 49,
  );
  const oldLines = (lines) => (Array.isArray(lines) ? lines : []).filter((line) =>
    Array.isArray(line) && line.length === 2 && line[0] !== line[1] && line.every((id) => Object.hasOwn(starNames, id)),
  );
  switch (n) {
    case 1: return photoReady(data.photo) && oldSpots(data.spots).length >= 2 && textReady(data.observation);
    case 2: return validCaptureDays(data.captures).length >= 3 && Number.isFinite(data.original?.amount) &&
      ["left", "right"].includes(data.original?.side) && data.revealed === true && textReady(data.reflection);
    case 3: return legacyPlanetIds.every((id) => recordReady(planets.find((p) => p.id === id), data.records?.[id])) &&
      solarOrder.every((id, i) => data.order?.[i] === id);
    case 4: return legacyBodyIds.every((id) => {
      const b = bodies.find((x) => x.id === id);
      return Array.isArray(data.viewed) && data.viewed.includes(id) && data.answers?.[id]?.kind === b.kind && data.answers?.[id]?.reason === b.evidence;
    });
    case 5: return observedStars(data.observed).length >= 3 && oldLines(data.original).length >= 2 &&
      oldLines(data.lines).length >= 2 && data.compared === true && textReady(data.reflection);
    default: return false;
  }
}
function migrateV1(raw) {
  const s = clean(freshState(), raw);
  s.version = 2;
  s.legacyV1 = { drafts: safe(raw.drafts || {}) };
  const old = raw.drafts || {};
  if (old.moon?.photo) s.drafts.moon.photos = [safe(old.moon.photo)];
  s.drafts.moon.comparisons[0] = {
    spots: safe(old.moon?.spots || []), observation: old.moon?.observation || "",
  };
  s.drafts.phases.predictions[14] = normalizePrediction(old.phases, "right");
  if (old.pattern) {
    for (const [id, r] of Object.entries(patternRegions)) {
      const c = clean(patternCase(), old.pattern);
      c.lines = validLines(old.pattern.lines, r.stars);
      c.original = old.pattern.original ? validLines(old.pattern.original, r.stars) : null;
      s.drafts.pattern.cases[id] = c;
    }
  }
  return s;
}
function restoreDictionaries(s, raw) {
  s.drafts.planets.records = safe(raw.drafts?.planets?.records || {});
  s.drafts.planets.groups = safe(raw.drafts?.planets?.groups || {});
  s.drafts.classification.answers = safe(raw.drafts?.classification?.answers || {});
  s.drafts.classification.lightTrial = normalizeLightTrial(raw.drafts?.classification?.lightTrial ?? null);
  s.core.connections = Object.fromEntries(stageIds.filter((n) => stageIds.includes(Number(raw.core?.connections?.[n])))
    .map((n) => [n, Number(raw.core.connections[n])]));
}
export function restore(raw) {
  if (!raw || ![1, 2].includes(raw.version)) return freshState();
  const s = raw.version === 1 ? migrateV1(raw) : clean(freshState(), raw);
  restoreDictionaries(s, raw);
 s.mapRepairs=Array.isArray(raw.mapRepairs)?[...new Set(raw.mapRepairs.filter(n=>Number.isInteger(n)&&n>=0&&n<5))]:[];
  normalizeDrafts(s, raw.drafts?.pattern?.shapes === undefined);
  s.settings.bgmVolume = bounded(s.settings.bgmVolume, 0, 100, 50);
  // 통일 기준 전 저장: 옛 기본값 25%였으면 새 기본값 50%로 옮긴다. 학생이 직접 바꾼 다른 값은 그대로 둔다.
  if (raw.settings?.mix !== 1 && s.settings.bgmVolume === 25) s.settings.bgmVolume = 50;
  s.settings.mix = 1;
  // 3차 전 저장에는 목소리 값이 없다. 그때까지 목소리는 효과음 스위치를 따랐으므로 그 값을 이어받는다.
  if (typeof raw.settings?.voice !== "boolean") s.settings.voice = s.settings.sfx;
  s.settings.sfxVolume = Math.round(bounded(s.settings.sfxVolume, 0, 100, 100) / 5) * 5;
  s.evidence = {};
  for (const n of stageIds) {
    const ev = raw.evidence?.[n];
    if (!ev?.data || typeof ev.date !== "string" || Number.isNaN(Date.parse(ev.date))) continue;
    if (raw.version === 1 || (ev.schemaVersion === 1 && ev.grandfathered === true)) {
      if (legacyReady(ev.data, n)) s.evidence[n] = {
        data: safe(ev.data), date: ev.date, schemaVersion: 1, grandfathered: true,
      };
      continue;
    }
    const probe = freshState(), key = stageKeys[n];
    probe.drafts[key] = clean(probe.drafts[key], ev.data);
    if (n === 3) {
      probe.drafts.planets.records = safe(ev.data.records || {});
      probe.drafts.planets.groups = safe(ev.data.groups || {});
    }
    if (n === 4) {
      probe.drafts.classification.answers = safe(ev.data.answers || {});
      probe.drafts.classification.lightTrial = normalizeLightTrial(ev.data.lightTrial ?? null);
    }
    normalizeDrafts(probe);
    if (stageReady(probe, n)) s.evidence[n] = {
      data: clone(probe.drafts[key]), date: ev.date, schemaVersion: 2,
      challengeAnswer: typeof ev.challengeAnswer === "string" ? ev.challengeAnswer.slice(0, 600) : "",
    };
  }
  // 12-26 전에는 맞힌 뒤에 곳이나 선을 바꿔도 문장이 남았다. 하다 만 장의 어긋난 문장은 비워 다시 묻는다. 마친 장은 처음 기록을 쓰니 그대로 둔다.
  if (!s.evidence[1]) for (const c of s.drafts.moon.comparisons) if (offPicture(moonSurfaceChoices(c.spots), c.observation)) c.observation = "";
  if (!s.evidence[5]) for (const [id, c] of Object.entries(s.drafts.pattern.cases)) if (offPicture(patternChoices(id, c.lines), c.reflection)) c.reflection = "";
  s.mapHits = normalizeMapHits(raw.mapHits,stageIds.filter(n=>s.evidence[n]).map(String));
  s.core.angle = bounded(s.core.angle, 0, 360, 15);
  s.achievement = normalizeAchievement(raw.achievement);
  s.guesses = Object.fromEntries(Object.entries(raw.guesses || {}).filter(([n, i]) => ["1", "3", "5"].includes(n) && (i === 0 || i === 1)));
  s.replayStars = Object.fromEntries(stageIds.filter((n) => raw.replayStars?.[n] === true && s.evidence[n]).map((n) => [n, true]));
  for (const key of Object.keys(s.stats)) s.stats[key] = Math.round(bounded(s.stats[key], 0, 9999, 0));
  for (const key of Object.keys(s.bonus)) s.bonus[key] = s.bonus[key] === "done" ? "done" : "";
  if (![1, 2, 3, 4, 5, 6].includes(s.pathPassed)) s.pathPassed = 0;
  s.core.restored = !!s.core.restored && coreReady(s);
  s.visited = [...new Set(s.visited.filter((n) => stageIds.includes(n)))];
  s.name = s.name.trim().slice(0, 20) || "별빛 연구원";
  if (!canAccess(s, s.scene)) s.scene = "map";
  if (!canAccess(s, s.resume)) s.resume = "map";
  return s;
}
export function load(storage) {
  try {
    const value = storage.getItem(SAVE_KEY);
    if (!value) return { state: freshState(), warning: "" };
    const raw = JSON.parse(value);
    // A syntactically valid JSON value can still be an unreadable save. Keep it
    // recoverable before the next automatic save replaces the main key.
    if (!raw || typeof raw !== "object" || ![1, 2].includes(raw.version))
      throw Error("Unsupported research log");
    return { state: restore(raw), warning: "" };
  } catch {
    try {
      const old = storage.getItem(SAVE_KEY);
      if (old) storage.setItem(`${SAVE_KEY}:recovery`, old);
    } catch {}
    return {
      state: freshState(),
      warning: "저장된 기록을 읽지 못했어요. 가능한 원본은 복구용으로 보관했어요. 새 연구는 계속할 수 있어요.",
    };
  }
}
export function save(storage, s) {
  s.updatedAt = new Date().toISOString();
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch { return false; }
}

