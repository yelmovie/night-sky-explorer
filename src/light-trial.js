// Observation evidence, separate from the planet/star classification answer.
export const lightPredictions = { darker: '행성이 어두워질 거예요.', same: '행성이 그대로 밝을 거예요.' };
export const freshLightTrial = () => ({ prediction: '', observations: [], blocked: false });
export function normalizeLightTrial(raw) {
  // Only saves from before this activity use null; do not invent observations for them.
  if (raw === null) return null;
  const trial = freshLightTrial();
  if (!Object.hasOwn(lightPredictions, raw?.prediction)) return trial;
  trial.prediction = raw.prediction;
  if (Array.isArray(raw?.observations) && raw.observations.includes('covered')) {
    trial.observations.push('covered');
    if (raw.observations.includes('uncovered')) trial.observations.push('uncovered');
  }
  trial.blocked = trial.observations.length > 0 && raw.blocked === true;
  // 실험 뒤 학생이 고른 결론 문장(2026-12-11). 없는 옛 저장은 그대로 두고, 진행은 progression.js lightConclusionPending이 판단한다.
  if (typeof raw?.conclusion === 'string' && trial.observations.includes('uncovered')) trial.conclusion = raw.conclusion.slice(0, 120);
  return trial;
}
export const lightTrialReady = trial => trial === null || !!trial?.prediction &&
  trial.observations.includes('covered') && trial.observations.includes('uncovered');
export function predictLight(trial, prediction) {
  if (!trial || trial.observations.length || !Object.hasOwn(lightPredictions, prediction)) return false;
  trial.prediction = prediction;
  return true;
}
export function observeLight(trial, blocked) {
  if (!trial?.prediction) return false;
  trial.blocked = blocked;
  const observation = blocked ? 'covered' : 'uncovered';
  if ((blocked || trial.observations.includes('covered')) && !trial.observations.includes(observation)) trial.observations.push(observation);
  return true;
}

const josa = (word, pair) => pair[(word.charCodeAt(word.length - 1) - 0xac00) % 28 > 0 ? 0 : 1];
// 가림판 실험에서 본 것만 말한다. 「스스로 빛난다」「반사」 같은 결론은 실험을 마친 뒤에 붙인다.
export const lightObservation = (body, blocked) => body.id === 'sun'
  ? `태양${blocked ? '은 가림판과 상관없이 밝게 빛나요.' : '이 밝게 빛나요.'}`
  : body.kind === 'star'
    ? `${body.name}${blocked ? `${josa(body.name, ['은', '는'])} 태양빛을 가려도 그대로 빛나요.` : `${josa(body.name, ['이', '가'])} 밝게 빛나요.`}`
    : `${body.name}${blocked ? `${josa(body.name, ['이', '가'])} 어두워졌어요.` : `${josa(body.name, ['이', '가'])} 밝게 보여요.`}`;
