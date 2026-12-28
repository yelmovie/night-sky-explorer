import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, restore, completeStage } from '../src/state.js';
import { moonDay, chooseMoon, moonOptions, comparisonText, clueDays, observedShapeChoices } from '../src/moon-observation.js';
import { predictionRecord } from '../src/observation-records.js';
import { phase } from '../src/drawing.js';
import { recordPhase, recordCloudy } from '../src/learning-flow.js';
import { composeReflection } from '../src/reflection-chips.js';
import { getLearningGuide, getStageAction } from '../src/progression.js';
import { moonLab } from '../src/moon-lab.js';
import { hints } from '../src/companion.js';
import { learningUI } from '../src/learning-ui.js';

test('구름 낀 날짜에서 실험으로 옮겨도 현재 실험에 맞는 힌트를 준다', () => {
  const s=freshState(), prev=learningUI.moonMode;
  s.scene='s2a'; s.drafts.phases.day=13;
  try {
    for (const [mode,term] of [['night','새벽'],['light','태양']]) {
      learningUI.moonMode=mode;
      assert.equal(hints(s)[0], getLearningGuide(s,learningUI).text);
      assert.ok(hints(s)[1].includes(term));
    }
  } finally { learningUI.moonMode=prev; }
});

test('짧은 임시 메모를 불러오면 원래 예상을 보존하고 답을 다시 고를 수 있다', () => {
  const s=freshState(), p=s.drafts.phases.predictions[14];
  chooseMoon(p,14,1);
  p.reflection='음';
  const q=restore(JSON.parse(JSON.stringify(s))).drafts.phases.predictions[14];
  assert.deepEqual(q.original,p.original);
  assert.equal(q.reflection,'');
  assert.ok(q.revealed && q.overlay);
});

test('삭부터 다시 삭 무렵까지 보이는 쪽과 관찰 시각을 구분한다', () => {
  for (const day of [0, 1, 29]) assert.match(moonDay(day).shape, /거의 보이지/);
  for (const [day, name, shape, sky] of [[3,'초승','오른쪽','서쪽'],[7,'상현','오른쪽 반','남쪽'],[15,'보름','둥글게','동쪽'],[22,'하현','왼쪽 반','남쪽'],[26,'그믐','왼쪽','동쪽']]) {
    const info = moonDay(day);
    assert.ok(info.name.includes(name) && info.sky.includes(sky) && info.shape.includes(shape), JSON.stringify(info));
  }
  assert.ok(phase(14).amount > 98 && phase(24).side === 'left' && phase(24).amount < 40);
  assert.ok(moonDay(24).sky.includes('해 뜨기 전'));
});

test('보름달은 밤새 같은 모양, 우주 모형에서 햇빛 방향은 고정된다', () => {
  for (const step of [0,1,2]) {
    const night = moonLab('night',step), light = moonLab('light',step);
    assert.ok(night.includes(['저녁에는 보름달이 동쪽','한밤중에는 보름달이 남쪽','새벽에는 보름달이 서쪽'][step]));
    assert.ok(light.includes(['반사','월식','달의 밤'][step]));
    assert.ok(light.includes('오른쪽에서 햇빛'));
    assert.ok(light.includes(['오른쪽 반이 밝아요','둥글게 보여요','왼쪽 반이 밝아요'][step]));
    for(const markup of [night,light]){
      assert.equal(markup.match(/data-learning="lab-step-/g)?.length,3);
      assert.equal(markup.match(/aria-pressed="true"/g)?.length,1);
    }
  }
});

test('날짜를 섞어 골라도 구름과 중복은 달 사진에 포함되지 않는다', () => {
  const s = freshState(), p = s.drafts.phases;
  s.scene='s2a';
  for(const d of [25, 17, 3, 21, 10, 7]) {
    assert.equal(recordPhase(p,d),true);
    assert.equal(recordPhase(p,d),false);
  }
  assert.equal(recordPhase(p,13), false);
  assert.equal(getStageAction(s).disabled, true);
  assert.equal(recordCloudy(p,13),true);
  assert.equal(getLearningGuide(s,{}).target,'.reflection-choices');
  assert.deepEqual(clueDays(p.captures,14),[10,17]);
  assert.deepEqual(clueDays(p.captures,24),[21,25]);
  assert.deepEqual(clueDays([7,1,4,14],14),[4,7]);
  assert.deepEqual(p.captures,[25,17,3,21,10,7]);
});

test('예상 9가지 조합 모두 오답부터 재시도하고 저장·복원·기록 완성까지 진행한다', () => {
  for (let a=0;a<3;a++) for(let b=0;b<3;b++) {
    const s = freshState(), p = s.drafts.phases;
    s.started=true; s.scene='s2b';
    Object.assign(p,{captures:[3,7,10,17,21,25], cloudy:[13],changeNote:'밝은 부분이 커졌다가 작아졌어요.'});
    for(const [round,day,index,wrong,right] of [[0,14,a,'half','round'],[1,24,b,'right','left']]){
      const q = p.predictions[day];
      assert.equal(chooseMoon(q,day,index),true);
      assert.equal(chooseMoon(q,day,(index+1)%3),false);
      assert.equal(q.original.amount,moonOptions[day][index].amount);
      assert.equal(q.original.side,moonOptions[day][index].side);
      assert.equal(getLearningGuide(s,{round}).target,'.reflection-choices');
      const groups=observedShapeChoices(day);
      assert.equal(groups.length,1);
      assert.equal(composeReflection(groups,{shape:wrong}),'');
      assert.equal(getStageAction(s,round).disabled,true);
      q.reflection=composeReflection(groups,{shape:right});
      assert.ok(q.reflection);
      assert.equal(getStageAction(s,round).action,round?'bonus-path':'activity-round-1');
      if(day===14||q.original.amount===100)assert.doesNotMatch(comparisonText(day,q.original),/방향/);
    }
    const log=predictionRecord(p);
    assert.equal((log.match(/<figure>/g)||[]).length,4);
    assert.match(log,/커졌다가/);
    assert.equal(completeStage(s,2),true);
    const saved=restore(JSON.parse(JSON.stringify(s)));
    assert.deepEqual(saved.drafts.phases.predictions,p.predictions);
    assert.deepEqual(saved.evidence[2].data,s.evidence[2].data);
  }
});

test('예전 모형에서 바꾼 값이 있어도 원래 예상으로 그리고, 유실된 예상은 다시 고른다', () => {
  const s=freshState(), p=s.drafts.phases;
  chooseMoon(p.predictions[14],14,0);
  p.predictions[14].amount=100;
  Object.assign(p.predictions[24],{revealed:true,overlay:true,reflection:'불완전 기록'});
  const saved=restore(JSON.parse(JSON.stringify(s))).drafts.phases;
  assert.equal(saved.predictions[14].amount,100);
  assert.equal(saved.predictions[14].original.amount,50);
  assert.match(predictionRecord(saved),/밝은 부분 약 50%/);
  assert.equal(saved.predictions[24].revealed,false);
  assert.equal(chooseMoon(saved.predictions[24],24,2),true);
});
