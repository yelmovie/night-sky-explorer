import { observedMoonSVG } from './drawing.js';

// 달 관측 기록 띠(2026-12-22): 날짜 차례대로 놓고, 구름에 가려 관측 못한 날은 달 그림 대신 구름 칸으로 보여 준다.
export function moonRecordStrip(days, cloudy = []) {
  const tiles = [...days.map(day => [day, false]), ...cloudy.map(day => [day, true])].sort((first, second) => first[0] - second[0]);
  return `<div class="record-strip" style="--tiles:${Math.max(6, tiles.length)}">${tiles.map(([day, missed]) => missed
    ? `<div class="is-cloudy"><span class="moon-art cloud-mark" aria-hidden="true"></span><small>${day}일째<b>관측 못함</b></small></div>`
    : `<div>${observedMoonSVG(day)}<small>${day}일째</small></div>`).join('')}</div>`;
}

// Keep the whole observed time span visible without changing saved evidence.
export function representativeDays(days, limit = 6) {
  const ordered = [...new Set(days.filter(day => Number.isInteger(day) && day >= 0 && day <= 29))].sort((a, b) => a - b);
  if (ordered.length <= limit) return ordered;
  return Array.from({ length: limit }, (_, i) => ordered[Math.round(i * (ordered.length - 1) / (limit - 1))]);
}
export const recordCountLabel = days => `관측 기록 ${new Set(days).size}개 보기`;
