// The route reads existing observations, so old research logs remain valid.
export const discoveryDays=[3,7,10,17,21,25];
// 12-22: 구름에 가려 달이 보이지 않는 날. 달 그림을 담지 않고 「관측 못함」으로 적는다. 13일째는 날짜 길에서 꼭 지나고, 27일째는 막대로 찾아가면 만난다.
// 이 날을 이미 달 그림으로 담아 둔 옛 저장은 그 기록을 그대로 쓴다(맑은 날로 본다).
export const cloudyDays=[13,27];
export const routeDays=[3,7,10,13,17,21,25];
export const isCloudy=(phases,day)=>cloudyDays.includes(day)&&!phases.captures.includes(day);
export const discoveryStopLabel = (day, found, cloudy = false) => `${day}일째 · ${cloudy ? '관측 못함으로 기록' : found ? '사진 확보' : '달 관측해 담기'}`;
// cloudy(관측 못함으로 적은 날)를 넘기면 흐린 날까지 차례에 넣는다. 넘기지 않으면 예전처럼 달 그림 여섯 날만 센다.
export function discoveryProgress(captures=[],cloudy){const found=discoveryDays.filter(d=>captures.includes(d)),done=[...captures,...(cloudy||[])];return {found,next:(cloudy?routeDays:discoveryDays).find(d=>!done.includes(d)),complete:found.length===discoveryDays.length};}
export function discoveryRoute(captures = [], currentDay = null, cloudy = []) {
  const stops = routeDays.map(day => {
    const found = captures.includes(day), missed = cloudy.includes(day);
    return `<button data-learning="seek-day-${day}" class="${found || missed ? 'discovered' : ''}${missed ? ' is-cloudy' : ''}" aria-label="${discoveryStopLabel(day, found, missed)}" aria-pressed="${day === currentDay}"><span aria-hidden="true">${missed ? '☁' : found ? '✓' : '◌'}</span><b>${day}일째</b></button>`;
  }).join('');
  return `<div class="discovery-route" role="group" aria-label="관측 날짜"><div class="discovery-stops">${stops}</div></div>`;
}
