import stars from "./stars.json" with { type: "json" };
import { starNames, referenceLines } from "./data.js";
import { conceptArt } from "./concept-assets.js";
import { lunarPhaseAngle } from "./lunar-model.js";
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function icon(name, size = 22) {
  const paths = {
    hand: "M8 13V6a1.5 1.5 0 0 1 3 0v6m0-6V4a1.5 1.5 0 0 1 3 0v8m0-5V6a1.5 1.5 0 0 1 3 0v7m0-3a1.5 1.5 0 0 1 3 0v5a7 7 0 0 1-7 7h-1c-2 0-4-1-5-3l-4-4a1.5 1.5 0 0 1 2-2l3 2",
    fit: "M8 3H3v5m13-5h5v5M3 16v5h5m8 0h5v-5M8 8h8v8H8z",
    home: "M3 11 12 3l9 8M5 10v11h5v-7h4v7h5V10",
    back: "m14 5-7 7 7 7M7 12h14",
    sound: "M4 9h4l5-4v14l-5-4H4zM17 8q5 4 0 8M19 4q9 8 0 16",
    mute: "M4 9h4l5-4v14l-5-4H4zM17 9l5 6m0-6-5 6",
    settings:
      "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
    moon: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4v5l4 2",
    planet: "M5 8a8 8 0 1 1 12 11M3 17c-5-4 15-16 19-11S7 22 3 17",
    spark: "m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
    stars: "m4 16 5-9 7 4 4-7M4 16h0M9 7h0m7 4h0m4-7h0",
    book: "M12 5Q6 1 3 5v15q4-3 9 0 5-3 9 0V5q-3-4-9 0v15",
    check: "m5 12 4 4L20 5",
    lock: "M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3",
    arrow: "M4 12h16m-6-6 6 6-6 6",
    camera: "M3 7h5l2-3h4l2 3h5v14H3zM12 10a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
    close: "m6 6 12 12M6 18 18 6",
    download: "M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
    map: "m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16",
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.spark}"/></svg>`;
}
let uid = 0;
// The generated surface stays fixed; only the mathematical illumination mask changes.
// moonHref lets offline renderers embed the same asset without fetching a browser URL.
export function moonSVG(amount = 100, side = "right", cls = "", extra = "", { surface = conceptArt.moon, moonHref = surface.src, nightSide = true, label } = {}) {
  const id = `moon${uid++}`,
    f = Math.max(0, Math.min(1, amount / 100)),
    k = 2 * f - 1;
  const pts = [];
  for (let y = -48; y <= 48; y += 1) {
    const x = Math.sqrt(Math.max(0, 48 * 48 - y * y));
    pts.push([50 + x, 50 + y]);
  }
  for (let y = 48; y >= -48; y -= 1) {
    const x = Math.sqrt(Math.max(0, 48 * 48 - y * y));
    pts.push([50 - k * x, 50 + y]);
  }
  const path =
    pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1]}`).join(" ") +
    "Z";
  const mirror = side === "left" ? ' transform="translate(100 0) scale(-1 1)"' : "";
  const description = label ?? `밝은 부분 ${Math.round(f * 100)}%, ${side === "right" ? "오른쪽" : "왼쪽"} 달 학습 모형`;
  const darkDisk = nightSide ? `<circle cx="50" cy="50" r="49" fill="#202b46"/>` : '';
  const darkSurface = nightSide ? `<use href="#${id}surface" opacity=".1"/>` : '';
  const litSurface = f > 0 ? `<g clip-path="url(#${id}light)"><use href="#${id}surface"/></g>` : '';
  return `<svg class="moon-art ${cls}" viewBox="0 0 100 100" role="img" aria-label="${esc(description)}" ${extra}><defs><clipPath id="${id}disk"><circle cx="50" cy="50" r="48"/></clipPath><clipPath id="${id}light"><path d="${path}"${mirror}/></clipPath><svg id="${id}surface" x="2" y="2" width="96" height="96" viewBox="${surface.viewBox}" preserveAspectRatio="none"><image href="${esc(moonHref)}" width="${surface.width}" height="${surface.height}"/></svg></defs>${darkDisk}<g clip-path="url(#${id}disk)">${darkSurface}${litSurface}</g></svg>`;
}
export function phase(day) {
  const angle = lunarPhaseAngle(day);
  return {
    amount: (1 - Math.cos(angle)) * 50,
    side: day <= 14.765 ? "right" : "left",
  };
}
// 밝은 부분의 크기를 3~4학년 말로 말한다(백분율은 6학년 수학).
export function litWord(amount) {
  return amount < 3 ? '거의 안 보여요' : amount < 25 ? '가늘어요' : amount < 45 ? '반보다 작아요' : amount <= 55 ? '반쯤이에요' : amount < 95 ? '반보다 커요' : '거의 둥글어요';
}
export function litPercentage(amount) {
  if (amount === 0 || amount === 100) return `${amount}%`;
  return amount < 1 ? '1% 미만' : `약 ${Math.round(amount)}%`;
}

const lunarNearSide = {
  src: '/assets/generated/lunar-observation/near-side.webp', width: 768, height: 768, viewBox: '0 0 768 768',
};
export function lunarPhaseSVG(amount, side) {
  const label = amount === 0 ? '밝은 부분 0%, 삭 때의 달 학습 모형' : `밝은 부분 ${litPercentage(amount)}, ${side === 'right' ? '오른쪽' : '왼쪽'} 달 학습 모형`;
  return moonSVG(amount, side, '', '', { surface: lunarNearSide, nightSide: false, label });
}
export function observedMoonSVG(day) {
  const { amount, side } = phase(day);
  return lunarPhaseSVG(amount, side);
}
export function dayMoon(day, cls = "", options = {}) {
  const p = phase(day);
  return moonSVG(p.amount, p.side, cls, "", options);
}
const project = (s) => {
  const r = (90 - s.dec) * 4.45,
    a = (s.ra / 24) * Math.PI * 2;
  return { ...s, x: 300 + Math.sin(a) * r, y: 220 - Math.cos(a) * r };
};
export const projectedStars = stars.map(project);
// 북극성 찾기에서만 보이는 실제 주변 별(작은곰자리). 북극성만 혼자 있으면 방법 없이도 찾혀서(12-21 실플레이)
// 코카브처럼 북극성만큼 밝은 별도 함께 둔다. 위치·밝기: Hipparcos(J2000) 값, 별 이름은 화면에 보이지 않는다.
// 북극성 바로 옆의 어두운 일둔(4.4등급)은 국자 끝 선에서 북극성과 같은 거리라 늘이기 판정이 갈리지 않아 넣지 않았다.
export const polarisNeighbors = [
  { id: "Kochab", hip: 72607, ra: 14.8451, dec: 74.1555, mag: 2.08 },
  { id: "Pherkad", hip: 75097, ra: 15.3455, dec: 71.834, mag: 3.05 },
  { id: "EpsilonUMi", hip: 82080, ra: 16.7662, dec: 82.0373, mag: 4.21 },
  { id: "ZetaUMi", hip: 77055, ra: 15.7343, dec: 77.7945, mag: 4.32 },
].map(project);
// 구역 확대 지도에는 북극성이 화면 밖에 있으므로, 테두리 안쪽에 북극성 방향 표시만 둔다.
function polarisPointer(group) {
  const pole = projectedStars.find((s) => s.id === "Polaris");
  const xs = group.map((s) => s.x), ys = group.map((s) => s.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const hw = (Math.max(...xs) - Math.min(...xs)) / 2 + 18, hh = (Math.max(...ys) - Math.min(...ys)) / 2 + 18;
  const dx = pole.x - cx, dy = pole.y - cy, t = Math.min(hw / Math.abs(dx || 1e-9), hh / Math.abs(dy || 1e-9));
  const x = cx + dx * t, y = cy + dy * t, angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const below = dy > 0;
  return `<g class="polaris-pointer" aria-label="이 방향 화면 밖에 북극성이 있어요"><path d="M-4 -2L1 -2L1 -4L5 0L1 4L1 2L-4 2Z" fill="#ffd771" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)})"/><text x="${x.toFixed(1)}" y="${(y + (below ? -6 : 9)).toFixed(1)}" text-anchor="middle" fill="#ffd771" style="font-size:4.5px">북극성 쪽</text></g>`;
}
/** 짐작한 자리가 북극성에서 몇 칸(국자 끝 두 별 사이) 떨어져 있는지. */
export function polarisGap(guess) {
  const [merak, dubhe, pole] = ["Merak", "Dubhe", "Polaris"].map((id) => projectedStars.find((s) => s.id === id));
  return Math.round(Math.hypot(guess.x - pole.x, guess.y - pole.y) / Math.hypot(dubhe.x - merak.x, dubhe.y - merak.y));
}
/** 누른 자리에 그대로 꽂는다. 하늘판의 위쪽 끝에서는 깃대를 눕히고 오른쪽 끝에서는 깃발을 왼쪽으로 날려, 그림(높이 50)이 잘리지 않게 한다. */
export function plantFlag(x, y, sky) {
  const room = Math.max(0, y - sky.top - 5);
  return { x: Math.round(x), y: Math.round(y), lean: room < 50 ? Math.round(Math.acos(room / 50) * 180 / Math.PI) : 0, flip: x > sky.right - 57 };
}
// 내가 짐작한 자리의 깃발(12-25). 찾은 뒤에는 북극성까지 몇 칸 차이인지 점선과 눈금으로 보여 준다.
function guessFlag(guess, found) {
  const pole = projectedStars.find((s) => s.id === "Polaris"), gap = found ? polarisGap(guess) : 0;
  const dx = pole.x - guess.x, dy = pole.y - guess.y, along = (k) => `${(guess.x + dx * k).toFixed(1)}" cy="${(guess.y + dy * k).toFixed(1)}`;
  // 글자는 점선의 가운데 오른쪽, 점선이 기울어 올라가면 아래에 내려가면 위에 두어 점선을 밟지 않는다.
  const ruler = gap ? `<line x1="${guess.x}" y1="${guess.y}" x2="${pole.x.toFixed(1)}" y2="${pole.y.toFixed(1)}" class="gap-line"/>${Array.from({ length: gap }, (_, k) => `<circle cx="${along((k + 1) / gap)}" r="3" class="gap-step"/>`).join("")}<text x="${(guess.x + dx / 2 + 9).toFixed(1)}" y="${(guess.y + dy / 2 + (dx * dy > 0 ? -8 : 19)).toFixed(1)}" class="gap-count">${gap}칸 차이</text>` : "";
  return `<g class="polaris-guess" aria-hidden="true">${ruler}<g transform="translate(${guess.x} ${guess.y}) scale(${guess.flip ? -1 : 1} 1) rotate(${guess.lean || 0})"><image class="guess-flag" href="/assets/generated/guess-flag.webp" x="-2.9" y="-50" width="28.5" height="50"/></g></g>`;
}
// Connect the two established landmarks and show one spacing unit. The student estimates the remaining distance.
// nudge: 세 번 틀리면 국자 끝 두 별을 가리킨다. steps: 두 번 틀리면 한 칸이 아니라 다섯 칸 눈금을 모두 보여 준다.
function polarisGuide(pointers, found, nudge = false, steps = 1, guess = null) {
  const at = (id) => projectedStars.find((s) => s.id === id);
  const merak = at("Merak"), dubhe = at("Dubhe"), pole = at("Polaris");
  if (found) steps = 5; // 찾은 뒤에는 다섯 칸 눈금을 다 보여 줘 「약 5배」를 눈으로 확인한다
  let out = pointers.map((id) => `<circle cx="${at(id).x}" cy="${at(id).y}" r="13" class="pointer-mark"/>`).join("");
  if (nudge && pointers.length < 2) out += [merak, dubhe].filter((s) => !pointers.includes(s.id)).map((s) => `<circle cx="${s.x}" cy="${s.y}" r="13" class="pointer-mark pointer-nudge"/>`).join("");
  if (pointers.length === 2) {
    const dx = dubhe.x - merak.x, dy = dubhe.y - merak.y;
    out += `<line x1="${merak.x}" y1="${merak.y}" x2="${dubhe.x}" y2="${dubhe.y}" class="pointer-line"/>`;
    // 12-25: 어디쯤일지 깃발을 꽂기 전에는 자도, 방향을 보여 주는 점선도 내지 않는다.
    if (!found && !guess) return `<g class="polaris-guide" aria-hidden="true">${out}</g>`;
    out += `<line x1="${dubhe.x}" y1="${dubhe.y}" x2="${(dubhe.x + dx * steps).toFixed(1)}" y2="${(dubhe.y + dy * steps).toFixed(1)}" class="pointer-extend"/>`;
    for (let step = 1; step <= steps; step++) out += `<circle cx="${(dubhe.x + dx * step).toFixed(1)}" cy="${(dubhe.y + dy * step).toFixed(1)}" r="2.4" class="pointer-step"/>`;
    // 2차(12-22): 점선 끝 손잡이를 끌어 두 별 간격만큼씩 늘인다. 놓은 곳의 별이 답이 된다(learning.js).
    if (!found) out += `<g class="polaris-stretch" data-unit="${Math.hypot(dx, dy).toFixed(2)}"><line id="polaris-stretch-line" x1="${dubhe.x}" y1="${dubhe.y}" x2="${(dubhe.x + dx * steps).toFixed(1)}" y2="${(dubhe.y + dy * steps).toFixed(1)}" class="pointer-extend is-live"/><g id="polaris-stretch-ticks"></g><text id="polaris-stretch-count" x="${(dubhe.x + dx * steps + 14).toFixed(1)}" y="${(dubhe.y + dy * steps).toFixed(1)}" class="stretch-count"></text><circle id="polaris-handle" cx="${(dubhe.x + dx * steps).toFixed(1)}" cy="${(dubhe.y + dy * steps).toFixed(1)}" r="13" class="stretch-handle"/></g>`;
  }
  if (found) out += `<circle cx="${pole.x}" cy="${pole.y}" r="16" class="polaris-found"/>`;
  return `<g class="polaris-guide" aria-hidden="true">${out}</g>`;
}
export function starChart({
  lines = [],
  reference = false,
  observed = [],
  selected = "",
  interactive = true,
  region = "all",
  starHref = conceptArt.star.src,
  pointers = null,
  polarisFound = false,
  nudge = false,
  steps = 1,
  guess = null,
  starScale = 1, // 기록 카드처럼 작게 그릴 때 별이 점으로 사라지지 않게 키운다.
} = {}) {
  const imageId = `starLight${uid++}`;
  const group = projectedStars.filter((s) =>
    region === "cassiopeia"
      ? ["Caph", "Schedar", "Cih", "Ruchbah", "Segin"].includes(s.id)
      : !["Caph", "Schedar", "Cih", "Ruchbah", "Segin", "Polaris"].includes(
          s.id,
        ),
  );
  // 북극성 찾기에서는 별이 모인 가운데 부분만 크게 보여 준다(출처 문구는 다른 지도에 있음).
  // 북극성을 가운데 둔 원은 찾은 뒤에만 그린다. 먼저 그리면 원의 한가운데가 답을 알려 준다(12-25).
  const bounds = pointers
    ? "140 32 320 376"
    : region === "all"
      ? "0 0 600 440"
      : `${Math.min(...group.map((s) => s.x)) - 30} ${Math.min(...group.map((s) => s.y)) - 30} ${Math.max(...group.map((s) => s.x)) - Math.min(...group.map((s) => s.x)) + 60} ${Math.max(...group.map((s) => s.y)) - Math.min(...group.map((s) => s.y)) + 60}`;
  const line = ([a, b], cls) => {
    const x = projectedStars.find((s) => s.id === a),
      y = projectedStars.find((s) => s.id === b);
    return x && y
      ? `<line x1="${x.x}" y1="${x.y}" x2="${y.x}" y2="${y.y}" class="${cls}"/>`
      : "";
  };
  return `<svg viewBox="${bounds}" class="star-chart" style="overflow:hidden" aria-label="북극성 주변 별 관측 지도"><defs><symbol id="${imageId}" viewBox="0 0 ${conceptArt.star.width} ${conceptArt.star.height}"><image href="${esc(starHref)}" width="${conceptArt.star.width}" height="${conceptArt.star.height}"/></symbol></defs>${pointers && !polarisFound ? "" : `<circle cx="300" cy="220" r="190" fill="none" stroke="#33445e" stroke-dasharray="3 8"/><circle cx="300" cy="220" r="100" fill="none" stroke="#26334c"/>`}${reference ? referenceLines.map((l) => line(l, "reference-line")).join("") : ""}${lines.map((l) => line(l, "my-line")).join("")}${pointers ? polarisGuide(pointers, polarisFound, nudge, steps, guess) : ""}${[...projectedStars, ...(pointers ? polarisNeighbors : [])]
    .filter((s) => region === "all" || group.includes(s) || (pointers && polarisNeighbors.includes(s)))
    .map((s, _i, all) => {
      const number = projectedStars.includes(s) ? projectedStars.indexOf(s) + 1 : projectedStars.length + polarisNeighbors.indexOf(s) + 1;
      // 북극성 찾기에서는 눌러야 할 별에 이름표를 붙이지 않는다(답이 보이지 않게). 찾은 뒤에도 북극성만 이름을 보인다.
      const undiscovered = pointers && !(polarisFound && s.id === "Polaris");
      const label = undiscovered ? `${number}번 별` : starNames[s.id];
      // 북극성 찾기 지도는 넓게 보여 줘서 별이 점처럼 작아진다. 태블릿에서 국자 모양이 보이고 손가락으로 누를 수 있게 키운다.
      const wide = !!pointers, size = (s.id === "Polaris" && !undiscovered ? 7 : Math.max(3, 7 - s.mag)) * 4 * (wide ? 3.2 : starScale);
      const observedHere = observed.includes(s.id) && !undiscovered;
      // 찾은 북극성의 이름은 고리(반지름 16) 밖, 내 깃발의 반대쪽에 적는다.
      const named = pointers && !undiscovered, left = named && guess?.x > s.x, gap = named ? 21 : region === "all" ? 8 : 4;
      return `<g ${interactive ? `role="button" tabindex="0" data-star="${s.id}" aria-label="${label} 관찰"` : ""} class="star-node ${selected === s.id ? "selected" : ""}"><circle cx="${s.x}" cy="${s.y}" r="${wide ? 14 : 10}" fill="transparent"/><use href="#${imageId}" x="${s.x - size / 2}" y="${s.y - size / 2}" width="${size}" height="${size}" pointer-events="none" aria-hidden="true"/><circle cx="${s.x}" cy="${s.y}" r="${wide ? 11 : 8}" fill="none" stroke="${selected === s.id ? "#ffd771" : observedHere ? "#80e0c577" : "transparent"}"/><text x="${s.x + (left ? -gap : gap)}" y="${s.y - (region === "all" ? 8 : 4)}" class="star-label" text-anchor="${left ? "end" : "start"}" style="font-size:${named ? 13 : region === "all" ? 12 : 5}px">${named ? label : s.id === "Polaris" && !pointers ? "북극성" : pointers ? "" : number}</text></g>`;
    })
    .join(
      "",
    )}${region === "all" ? '' : polarisPointer(group)}${pointers?.length === 2 && guess ? guessFlag(guess, polarisFound) : ""}</svg>`;
}
