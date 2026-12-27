import { freshLightTrial, predictLight, observeLight } from './light-trial.js';
import { nearestStar } from './star-hit.js';
import { chapters,planets,solarOrder,bodies,planetGroups } from './data.js';
import { photoReady,clone,track } from './state.js';
import { noteHelp } from './achievement.js';
import { lunarPhaseSVG, observedMoonSVG, litWord, plantFlag } from './drawing.js';
import { button,esc,icon,nextLabel,token } from './ui.js';
import { learningUI } from './learning-ui.js';
import { mountLessonViewport } from './stage-viewport.js';
import { SLIP, leadFinger, mountSlipTap, mountTouchDrag, nearestSlot } from './touch-drag.js';
import { getStageAction, stageNext, getLearningGuide, changeNotePending, cloudAsking, lockOf, questionLock } from './progression.js';
import { pageConcepts } from './curriculum.js';
import { phaseIllumination, phaseRecordCollection, phaseRecordStrip, renderMoonStage, cloudReadout, captureLabel } from './moon-stages.js';
import { renderSpaceStage, orbitPoint, orbitPeriod } from './space-stages.js';
import { planetSpots, spotsLeft, isUnnamed, suspects, judgeName } from './planet-spots.js';
import { moonSurfaceChoices, numberSpots, phaseChoices, patternChoices, zoomChoices, phaseChangeChoices, cloudChoices, dayCompareChoices, shapeChoices, lightChoices, composeReflection, choiceMarkup, keepRight, offPicture } from './reflection-chips.js';
import { mountFogWipe, mountShieldDrag, snapDay } from './stage-gestures.js';
import { routeDays, isCloudy, discoveryStopLabel, discoveryProgress } from './discovery-route.js';
import { recordPhase, recordCloudy, recordPlanet, nextPlanet, classificationFeedback, nextBody, solarFeedback, connectStars ,sortBody,sortFeedback,bodyName,needsShield} from './learning-flow.js';
import './activity-design.css';

const round=()=>learningUI.round;
const regions=['cassiopeia','dipper'];
// NASA GSFC Planetary Fact Sheet, mean distance from the Sun in million km.
// The reading order follows neither distance nor the order in the placement tray.
const planetDistances = [
  ['earth', 149.6], ['uranus', 2867], ['mercury', 57.9], ['jupiter', 778.5],
  ['venus', 108.2], ['neptune', 4515], ['saturn', 1432], ['mars', 228],
];
const distanceFormat = new Intl.NumberFormat('ko-KR');
// Time for one trip around the Sun. NASA GSFC Planetary Fact Sheet: 88.0, 224.7, 365.2, 687.0 days; 11.9, 29.4, 83.7 years; Neptune about 165 years (NASA Science).
const planetYears = { mercury: '88일', venus: '225일', earth: '365일', mars: '687일', jupiter: '약 12년', saturn: '약 29년', uranus: '약 84년', neptune: '약 165년' };
// 이름표 없는 행성(12-25)의 겉모습은 글로만 알려 준다. 그림이 있으면 견주어 보지 않고도 이름을 알 수 있다.
const planetLooks = {
  mercury: '회색 땅에 구덩이가 아주 많아요.', venus: '노르스름한 구름이 두껍게 덮고 있어요.', earth: '푸른 바다와 육지, 흰 구름이 보여요.', mars: '땅이 붉고, 극에 흰 얼음이 있어요.',
  jupiter: '줄무늬가 또렷하고, 커다란 붉은 소용돌이가 있어요.', saturn: '넓고 뚜렷한 고리를 두르고 있어요.', uranus: '옅은 청록색이고, 고리는 가늘고 희미해요.', neptune: '짙은 푸른색이에요.',
};
const referenceToken = (id, records) => isUnnamed(id, records) ? `<span class="slot-plus" aria-hidden="true">?</span><strong>${planets.find(planet => planet.id === id).name}</strong>` : token(id);
// The same numbers as the table, said the way a child would: everyday units and Earth as the yardstick.
// It leaves out what the activities ask for (look, order from the Sun, rock or gas); the look appears only once the child has recorded it.
function planetInfo(id, records) {
  const planet = planets.find(item => item.id === id), distance = planetDistances.find(([key]) => key === id)[1], earth = id === 'earth';
  const man = Math.round(distance * 100), far = distance / 149.6, minutes = Math.round(distance * 1e6 / 299792.458 / 60);
  const km = `${man >= 10000 ? Math.floor(man / 10000) + '억 ' : ''}${man % 10000 ? distanceFormat.format(man % 10000) + '만 ' : ''}km`;
  const rows = [
    ...(isUnnamed(id, records) ? [['겉모습', planetLooks[id]]] : []),
    ['태양까지', `태양에서 ${km} 떨어져 있어요. 표의 ${distanceFormat.format(distance)}백만 km와 같은 거리예요. ${earth ? '다른 행성의 거리를 견줄 때 지구가 기준이 돼요.' : far < 1 ? `지구보다 태양에 가까워요. 지구까지 거리의 약 ${far.toFixed(1)}배예요.` : `지구보다 약 ${far < 10 ? far.toFixed(1) : Math.round(far)}배 멀어요.`}`],
    ['빛으로 가면', `태양 빛이 ${planet.name}까지 오는 데 약 ${minutes < 60 ? '' : Math.floor(minutes / 60) + '시간 '}${minutes % 60}분이 걸려요.`],
    ['크기', earth ? '지름이 약 1만 3천 km예요. 다른 행성의 크기를 견줄 때 지구가 기준이 돼요.' : `지름이 지구의 ${planet.size}배예요. ${planet.size < .8 ? '지구보다 작아요.' : planet.size < 1 ? '지구보다 조금 작아요.' : `지구 ${Math.round(planet.size)}개를 한 줄로 늘어놓은 너비와 비슷해요.`}`],
    ['한 해', `태양 둘레를 한 바퀴 도는 데 ${planetYears[id]}이 걸려요.${earth ? '' : ' 지구는 365일이 걸려요.'}`],
    ...(records[id] ? [['내가 찾은 특징', esc(records[id].feature)]] : []),
  ];
  return `<h3>${referenceToken(id, records)}</h3><dl>${rows.map(([name, text]) => `<div><dt>${name}</dt><dd>${text}</dd></div>`).join('')}</dl>`;
}
const planetInfoTip = '<p class="planet-info-tip">행성 이름을 누르면 쉬운 풀이가 나와요.</p>';
function mountPlanetInfo(element, records) {
  const panel = element.querySelector('#planet-info'), buttons = [...element.querySelectorAll('[data-planet-info]')];
  for (const button of buttons) button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    for (const other of buttons) other.setAttribute('aria-expanded', String(open && other === button));
    panel.innerHTML = open ? planetInfo(button.dataset.planetInfo, records) : planetInfoTip;
    if (open) panel.scrollIntoView({ block: 'nearest' });
  });
}
function solarReference(records, selected) {
  const distanceRows = planetDistances.map(([id, distance]) => `<button type="button" class="distance-row" data-planet-info="${id}" aria-expanded="false" aria-controls="planet-info">${referenceToken(id, records)}<b>${distanceFormat.format(distance)}</b></button>`).join('');
  const writtenRecords = Object.entries(records).map(([id, record]) => `<p><b>${planets.find(planet => planet.id === id)?.name}</b> · ${esc(record.feature)}</p>`).join('');
  // 이름을 맞히는 동안에는 단추에 남은 이름의 겉모습이 거리보다 먼저 나온다.
  const looks = isUnnamed(selected, records) ? `<div class="planet-info"><h3>남은 이름의 겉모습</h3><dl>${suspects(selected, learningUI.spots[selected]).map(id => `<div><dt>${planets.find(planet => planet.id === id).name}</dt><dd>${planetLooks[id]}</dd></div>`).join('')}</dl></div>` : '';
  return `${looks}<p>태양에서 떨어진 거리(백만 km) · 숫자가 작을수록 태양과 가까워요</p><div class="distance-rows">${distanceRows}</div>
    <div class="planet-info" id="planet-info" aria-live="polite">${planetInfoTip}</div>
    <p class="data-source"><a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener noreferrer">자료 출처 · NASA</a></p>
    <details><summary>크기와 겉모습</summary><p>지름을 지구와 비교하면 ${planets.map(planet => `${planet.name} ${planet.size}배`).join(', ')}예요.</p>${planetGroups.map(group => `<p><b>${group.name}</b> · ${group.info}</p>`).join('')}</details>
    ${writtenRecords ? `<details><summary>직접 조사한 근거</summary>${writtenRecords}</details>` : ''}`;
}
const tabs=(names,done=[])=>`<div class="case-tabs" role="group" aria-label="활동 묶음">${names.map((n,i)=>`<button class="case-tab ${round()===i?'active':''}" data-learning="round-${i}" aria-pressed="${round()===i}">${n} ${done[i]?'✓':''}</button>`).join('')}</div>`;
const title=t=>`<h2 class="tool-title">${t}</h2>`;
const feedback=(id,status)=>`<p id="${id}" class="inline-feedback" role="status" data-tone="${status.tone}">${status.text}</p>`;
function content(s,scene){const i=round(),helpers={tabs,title,feedback,token};return renderMoonStage(s,scene,i,learningUI,helpers)||renderSpaceStage(s,scene,i,learningUI,helpers);}
export function learningView(s,chrome=''){
  // 12-21 실플레이: 새로고침 뒤 1a가 「전체 모습」 칸으로 열려 첫 사진을 덮어썼다. 첫 사진만 있으면 「다른 배율」 칸으로 연다.
  if(s.scene==='s1a'&&!learningUI.enteredS1a){learningUI.enteredS1a=true;if(s.drafts.moon.photos[0]&&!s.drafts.moon.photos[1])learningUI.round=1;}
  const n=+s.scene[1],part=s.scene.at(-1),c=chapters[n-1],v=content(s,s.scene),next=stageNext(s,learningUI);
  const concept=pageConcepts[s.scene],guide=getLearningGuide(s,learningUI);
  const stepName=c.steps[part==='a'?0:1];
  const tools=v.tools ? `<aside class="toolbox" aria-label="실험 조작">${v.tools}</aside>` : '';
  return `<main class="experience learning-v2" data-scene="${s.scene}" aria-label="${stepName}" data-standard="${concept.standard}"><div class="room-bg"></div>${chrome}
    <div class="activity-heading"><p class="lesson-concept"><span>${stepName}</span></p>
      <h1 id="screen-title" tabindex="-1" aria-live="polite"><span ${s.scene==='s5a'&&round()===2?'id="star-observation"':''} class="activity-instruction">${guide.text}</span></h1>
    </div>
    <div class="activity-layout ${tools?'':'single-stage'}"><section class="experiment-zone" aria-label="${v.instruction}">${v.main}</section>${tools}</div>
    <footer class="activity-footer"><div class="lesson-help">${button('힌트','hint','ghost')}${button(`${icon('book',18)} 기록`,'kit','ghost')}</div>
      <div class="activity-action">${button(nextLabel(next),next.action,'primary',`id="stage-next" aria-disabled="${next.disabled}"`)}</div>
    </footer></main>`;
}

export function mountLearning(root,ctx){const {state:s,save,render,notify,dialog,on,refresh,sound}=ctx,d=s.drafts,scene=s.scene;const gestures=new AbortController();let viewer=null,disposed=false,advanceTimer=null,roundTimer=null,advancing=false,touchCleanup=()=>{};
  const releaseViewport=mountLessonViewport(root.querySelector('.learning-v2'));
  // 새로 누르면 앞서 띄운 안내 띠를 먼저 걷는다(이미 해결한 일을 계속 말하지 않게). 이번 조작이 다시 막히면 새 안내가 뜬다.
  for(const type of['pointerdown','keydown'])root.addEventListener(type,event=>{if(event.type==='pointerdown'||event.key==='Enter'||event.key===' ')ctx.quiet?.();},{capture:true,signal:gestures.signal});
  const $=selector=>root.querySelector(selector),$$=selector=>[...root.querySelectorAll(selector)];
  function commit(){save();refresh();guide();}
  const redraw=()=>{
    const active=document.activeElement,attribute=['learning','star','piece','slot','group'].find(key=>active?.hasAttribute('data-'+key));
    const selector=active?.id?`#${active.id}`:attribute?`[data-${attribute}="${active.dataset[attribute]}"]`:null;
    commit();render();
    if(selector){const target=root.querySelector(selector);if(target&&!target.disabled)target.focus({preventScroll:true});if(document.activeElement!==target)$('#screen-title')?.focus({preventScroll:true});}
  };
  // 틀리게 고르면 잠기는 물음(12-26, progression.js lookAgain). 근거를 다시 보면 열리고, 그림을 볼 틈(1.3초) 뒤에 보기가 켜진다.
  const lock=questionLock(s,round()),look=()=>{if(lock?.press('look')==='open')learningUI.rest=Date.now()+1300;};
  const lookFirst=()=>notify(getLearningGuide(s,learningUI).text);
  // 고른 곳이나 이은 선은 여기서만 바꾼다(12-26). 답이 달라진 물음만 다시 묻고, 기록장에 서로 어긋난 그림과 문장이 실리지 않게 적어 둔 문장도 비운다.
  const changePicture=change=>{
    const {groups,obj,key}=reflectionTarget(),store=(learningUI.picks||={}),id=scene+'-'+round();
    if(change()===false)return false;
    const after=reflectionTarget().groups;
    store[id]=keepRight(groups,after,store[id],obj[key]);
    if(offPicture(after,obj[key]))obj[key]='';
    return true;
  };
  const day=()=>round()===0?14:24;
  const prediction=()=>d.phases.predictions[day()];
  const pattern=()=>d.pattern.cases[regions[round()]];
  const link=(from,to)=>{if(changePicture(()=>connectStars(pattern(),from,to)))sound?.play('place');};
  const selectedBody=()=>bodies.slice(round()*4,round()*4+4)[learningUI.body%4];
  function updateScope(){
    const m=d.moon,same=m.photos.some((p,j)=>j!==round()&&Math.abs(p.zoom-m.zoom)<.09);
    const ready=photoReady(m)&&!same&&(round()===0||!!m.photos[0]);
    $('#scope-moon').style.cssText=`transform:translate(${m.x}%,${m.y}%) scale(${m.zoom*.65});filter:blur(${Math.abs(m.focus-72)/9}px)`;
    // 정렬 성공은 가운데 원과 렌즈 테두리로도 알린다(안내 글·읽어 주는 이름과 같은 기준 12).
    const aligned=Math.abs(m.x)<=12&&Math.abs(m.y)<=12,scope=$('#scope-drag');
    scope.classList.toggle('is-aligned',aligned);
    scope.setAttribute('aria-label',`망원경 시야: 드래그나 방향키로 달 이동, 누르면 누른 곳이 가운데로${aligned?' · 가운데에 맞았어요':''}`);
    const shot=$('#capture-moon');if(shot)shot.disabled=!ready; // 비교 질문이 떠 있는 동안에는 촬영 버튼이 없다
  }
  function pan(dx,dy){d.moon.x=Math.max(-80,Math.min(80,d.moon.x+dx));d.moon.y=Math.max(-80,Math.min(80,d.moon.y+dy));updateScope();commit();}
  function spot(x,y){const c=d.moon.comparisons[round()];if(Math.hypot(x-50,y-50)>48)return;if(d.moon.comparisons.some(other=>other.spots.some(p=>Math.hypot(x-p.x,y-p.y)<10)))return notify('앞서 고른 곳과 조금 떨어진 다른 표면을 골라 봐요.');changePicture(()=>{c.spots=numberSpots([...c.spots.slice(-1),{x,y}],d.moon.comparisons[1-round()]);});track(s,'observations');look();redraw();}
  // 같은 곳에서 틀린 횟수. 1번째 다시 볼 곳 → 2번째 비교할 단서 → 3번째 절반을 함께 푼다(벌점 없음).
  const miss=key=>{const m=(learningUI.misses||={}),n=m[key]=(m[key]||0)+1;noteHelp(s,n);return n;};
  const lightBlocked=()=>d.classification.lightTrial?.blocked??learningUI.lightBlocked;
  // 4a: 가림판을 놓거나 치운다. 끌기·누르기·키보드와 마지막 단계의 「가림판 치우기」 버튼이 모두 이 한 곳을 쓴다.
  function setShield(value,byKey){if(d.classification.lightTrial&&!observeLight(d.classification.lightTrial,value))return notify('가리기 전에 금성이 어떻게 보일지 먼저 예상해 봐요.');learningUI.lightBlocked=value;sound?.mapCue?.(value?'shieldIn':'shieldOut');track(s,'reviews');observeBody();look();redraw();if(byKey)document.querySelector('.light-lab-art [data-shield]')?.focus({preventScroll:true});}
  // 4a: 태양빛을 가린 채 빛의 길에 놓아 본 천체만 관찰 기록에 넣는다.
  function observeBody(){const id=learningUI.inspectedBody||(learningUI.inspectedBody=learningUI.lightTarget||'venus');if(!lightBlocked()||d.classification.viewed.includes(id))return;d.classification.viewed.push(id);sound?.play('discover');track(s,'observations');}
  function answer(){const id=selectedBody().id;return d.classification.answers[id]||=( {kind:'',reason:''} );}
  function showFeedback(id,status){const element=$('#'+id);if(element){element.textContent=status.text;element.dataset.tone=status.tone;ctx.onFeedback?.(element);}}
  function queueNext(kind,id,wait=900){learningUI.pendingAdvance={scene,kind,id,wait};redraw();}
  function judgeClassification(){const body=selectedBody(),status=classificationFeedback(body,answer());if(!status.correct&&answer().kind&&answer().reason){track(s,'retries');miss('body-'+body.id);}if(status.correct){sound?.play('success');if(nextBody(d.classification.answers,body.id)!==-1)return queueNext('body',body.id);}else if(answer().kind&&answer().reason)sound?.play('retry');redraw();}
  // 4b 분류판: 칸에 놓으면 그 천체로 가림판 실험을 한 번 더 보여 주고, 맞는 칸이면 남고 아니면 돌아온다. 가운데 「가림판」 자리에서는 칸에 넣기 전에 가려 볼 수 있다.
  function dropSort(id,kind){
    if(advancing)return;
    const c=d.classification,body=bodies.find(item=>item.id===id),sortLock=lockOf(s,'s4b-'+id);if(!body)return;
    ctx.onFeedback?.(); // 되묻기 목소리는 redraw()가 튼다. 앞 목소리는 여기서 먼저 거둬야 효과음이 묻히지 않고, 같은 되묻기도 처음부터 다시 나온다.
    if(kind==='shield'){sortLock.press('look');learningUI.sortPick=learningUI.shieldTest=id;learningUI.sortTest=learningUI.sortFeedback=null;sound?.mapCue?.('shieldIn');if(!c.viewed.includes(id)){c.viewed.push(id);track(s,'observations');}redraw();return;}
    // 처음 보는 빛과 방금 틀린 천체는 가림판 자리에 먼저 놓아야 칸이 열린다.
    if(needsShield(c,body)||sortLock.locked){learningUI.sortPick=id;learningUI.sortTest={id,ok:false};learningUI.sortFeedback=sortLock.locked?sortFeedback(body,kind,false,2):null;sound?.play('retry');redraw();return;}
    const {ok}=sortBody(c.answers,id,kind),n=ok?0:miss('sort');if(!ok){track(s,'retries');if(!s.evidence[4])sortLock.press('pick',{missed:true});}
    learningUI.sortPick=ok?null:id;learningUI.shieldTest=null;learningUI.sortTest={id,ok};learningUI.sortStreak=ok?(learningUI.sortStreak||0)+1:0;learningUI.sortFeedback=sortFeedback(body,kind,ok,n);sound?.play(ok?'place':'retry');redraw();
  }
  function choosePlanet(id){d.planets.selected=id;d.planets.feature=d.planets.records[id]?.feature||'';d.planets.candidate=id;learningUI.zoom=1;learningUI.rotation=0;}
  function chooseFeature(value){
    if(advancing)return;
    const correct=recordPlanet(d.planets,value,{rotation:learningUI.rotation,zoom:learningUI.zoom},learningUI.three?'3d':'illustration');
    if(!correct){track(s,'retries');sound?.play('retry');const n=miss('planet-'+d.planets.selected);redraw();showFeedback('planet-feedback',{tone:'hint',text:n>=3?'보기를 절반으로 줄였어요. 남은 것 가운데에서 골라 봐요.':n===2?(learningUI.three?'행성을 돌려 찾은 곳을 다시 자세히 봐요.':'행성의 색과 겉모습을 보기와 하나씩 견주어 봐요.'):'무늬·표면·고리를 그림과 다시 비교해 봐요.'});return;}
    sound?.play('discover');
    if(nextPlanet(d.planets))queueNext('planet',d.planets.selected);else redraw();
  }
  // 특징을 하나 찾을 때. 다시 그리면 입체 모형이 처음부터 다시 뜨므로, 바뀌는 곳만 그 자리에서 고친다.
  function findSpot(index){
    const id=d.planets.selected,found=learningUI.spots[id]||=[],spots=planetSpots[id];
    if(found.includes(index)||d.planets.records[id])return;
    found.push(index);sound?.mapCue?.('spotFound');track(s,'observations');
    if(isUnnamed(id,d.planets.records)){
      const left=suspects(id,found);
      $$('.clue-slot').forEach((slot,order)=>{if(order<found.length){slot.textContent=spots[found[order]].title;slot.classList.add('is-on');}});
      $$('#planet-names button').forEach(button=>button.disabled=!left.includes(button.dataset.learning.slice(5)));
      showFeedback('planet-feedback',{tone:'hint',text:''});
    }else{
      $$('.spot-progress i').forEach((dot,order)=>dot.classList.toggle('is-on',order<found.length));
      if(!spotsLeft(id,found)){$('.spot-progress')?.setAttribute('hidden','');$('#planet-feature')?.removeAttribute('hidden');}
    }
    guide();
  }
  function chooseName(pick){
    const id=d.planets.selected,planet=planets.find(item=>item.id===id);
    if(advancing||!isUnnamed(id,d.planets.records))return;
    const said=judgeName(id,pick,learningUI.spots[id]);
    if(!said.correct){
      // 특징이 모자란 것은 틀린 것이 아니라서 다시 하기로 세지 않는다.
      if(said.waiting)sound?.play('click');else{track(s,'retries');sound?.play('retry');miss('planet-'+id);}
      showFeedback('planet-feedback',{tone:'hint',text:said.text});return;
    }
    recordPlanet(d.planets,planet.feature,{rotation:learningUI.rotation,zoom:learningUI.zoom},learningUI.three?'3d':'illustration');
    sound?.play('success');learningUI.justNamed=id;
    if(nextPlanet(d.planets))queueNext('planet',id,2600);else redraw();
    learningUI.justNamed='';
    showFeedback('planet-feedback',{tone:'success',text:`‘${planetSpots[id].find(spot=>spot.proof).title}’ 덕분에 알았어요. ${planet.name}이에요!`});
  }
  function reflectionTarget(){
    if(scene==='s1a')return {groups:zoomChoices(),obj:d.moon,key:'zoomNote'};
    if(scene==='s2a')return cloudAsking(d.phases)?{groups:cloudChoices(),obj:{},key:'cloud',cloud:true}:{groups:phaseChangeChoices(),obj:d.phases,key:'changeNote'};
    if(scene==='s4a'&&d.classification.lightTrial)return {groups:lightChoices(),obj:d.classification.lightTrial,key:'conclusion'};
    if(scene==='s1b')return {groups:moonSurfaceChoices(d.moon.comparisons[round()].spots),obj:d.moon.comparisons[round()],key:'observation'};
    if(scene==='s5a'&&round()<2)return {groups:shapeChoices(regions[round()]),obj:(d.pattern.shapes||={}),key:regions[round()]};
    if(scene==='s2b')return {groups:phaseChoices(day(),prediction().original),obj:prediction(),key:'reflection'};
    if(scene==='s5b')return {groups:patternChoices(regions[round()],pattern().lines),obj:pattern(),key:'reflection'};
    return null;
  }
  function pickSentence(value){
    const target=reflectionTarget();if(!target)return;
    if(lock?.locked)return lookFirst();
    const [group,...rest]=value.split('-'),id=rest.join('-'),store=(learningUI.picks||={}),key=scene+'-'+round();
    // 새로 연 화면에서는 고른 것이 아직 없다. 적어 둔 문장에서 켜진 초록 답을 이어받아야, 하나를 다시 눌러도 문장이 지워지지 않는다(12-27).
    const picks=store[key]=Object.keys(store[key]||{}).length?store[key]:keepRight(target.groups,target.groups,{},target.obj[target.key]);
    picks[group]=id;
    const option=target.groups.find(item=>item.key===group)?.options.find(item=>item.id===id);
    if(option&&!option.ok){
      track(s,'retries');sound?.play('retry');
      if(!lock)learningUI.rest=Date.now()+2500; // 다 마친 뒤 복습
      // 겹친 그림과 기준선은 걷어 둔다. 다시 겹쳐 보면 열린다.
      else{lock.press('pick',{missed:true});learningUI.overlayVisible=false;if(scene==='s5b')pattern().showReference=false;}
    }
    const sentence=composeReflection(target.groups,picks);
    target.obj[target.key]=sentence;
    if(sentence){sound?.play('success');track(s,'reviews');learningUI.tapGuard=Date.now()+400;}
    // 흐린 날: 「관측 못함」을 고르면 그날을 관측 못함으로 적고 담는 도구로 돌아간다.
    if(sentence&&target.cloud){delete picks.cloud;writeCloudy(d.phases.day,true);}
    redraw();
  }
  function captureDay(day){
    // 달은 날짜 차례대로 관측한다: 빛나는 날짜보다 뒤의 관측일은 모습만 보여 주고 담지 않는다(아무 날짜나 연타해 넘기지 않게, Q4).
    const next=discoveryProgress(d.phases.captures,d.phases.cloudy).next;
    if(routeDays.includes(day)&&!d.phases.captures.includes(day)&&!d.phases.cloudy.includes(day)&&day!==next){
      updateDay();commit();notify(`달은 날짜 차례대로 관측해요. ${next}일째부터 담아 봐요.`);
      learningUI.rest=Date.now()+2500;restChoices();return;
    }
    // 흐린 날: 달 그림을 담지 않는다. 처음에는 어떻게 적을지 묻는 문장이 도구 자리에 나오고(다시 그림), 그다음부터는 바로 적는다.
    if(isCloudy(d.phases,day)){if(!cloudAsking(d.phases))writeCloudy(day);return redraw();}
    const captureButton = $('#capture-phase');
    const restoreFocus = document.activeElement === captureButton;
    if (recordPhase(d.phases, day)) {
      sound?.play('capture');
      track(s, 'observations');
      $('#capture-strip').innerHTML = phaseRecordCollection(d.phases.captures, d.phases.cloudy);
      const stop = $(`[data-learning="seek-day-${day}"]`);
      if (stop) {
        stop.classList.add('discovered');
        stop.setAttribute('aria-label', discoveryStopLabel(day, true));
        stop.querySelector('span').textContent = '✓';
      }
    }
    updateDay();
    commit();
    // 여섯 날을 다 담으면 담는 도구 자리에 「달라진 모습」 고르기가 나오도록 다시 그린다(2026-12-11).
    if (changeNotePending(s)) return redraw();
    if (restoreFocus && captureButton.disabled) $('#screen-title').focus({ preventScroll: true });
  }
  // chimed: 맞는 문장을 골라 적는 때는 정답 차임이 이미 울렸다. 같은 순간 담기 소리를 또 내면 차임이 끊긴다(12-22 소리 겹침 점검).
  function writeCloudy(day,chimed=false){if(!recordCloudy(d.phases,day))return;if(!chimed)sound?.play('capture');track(s,'observations');notify(`${day}일째는 관측 못함으로 적었어요.`);}
  // 선택 활동(+1): 담아 둔 달 그림 두 장을 골라 같은 점·달라진 점을 하나씩 고르면 관측일지에 남는다. 완료 조건은 바꾸지 않는다.
  function openPhaseCompare(){
    const c=d.phases.compare;let picks={};
    const body=()=>`<p>담아 둔 달 그림 가운데 날짜가 다른 두 장을 골라요.</p>
      <div class="phase-compare-days" role="group" aria-label="비교할 날짜 두 개">${[...d.phases.captures].sort((x,y)=>x-y).map(day=>`<button type="button" class="btn chip" data-compare-day="${day}" aria-pressed="${c.days.includes(day)}">${observedMoonSVG(day)}<small>${day}일째</small></button>`).join('')}</div>
      ${c.days.length===2?choiceMarkup(dayCompareChoices(c.days),picks,c.note,{compact:true}):''}
      <p class="inline-feedback" role="status" data-tone="success" ${c.note?'':'hidden'}>관측일지에 남겼어요.</p>`;
    dialog('+1 · 두 날의 달 비교',`<div id="phase-compare-host">${body()}</div>`,element=>{
      const host=element.querySelector('#phase-compare-host');
      on(host,'click',event=>{
        const dayButton=event.target.closest('[data-compare-day]'),chip=event.target.closest('[data-learning^="pick-"]');
        if(!dayButton&&!chip)return;
        if(dayButton){
          const value=+dayButton.dataset.compareDay;
          c.days=c.days.includes(value)?c.days.filter(x=>x!==value):[...c.days,value].slice(-2);
          c.note='';picks={};sound?.play('click');
        }else{
          const [group,id]=chip.dataset.learning.slice(5).split('-'),groups=dayCompareChoices(c.days);
          picks[group]=id;
          if(!groups.find(item=>item.key===group)?.options.find(item=>item.id===id)?.ok){track(s,'retries');sound?.play('retry');}
          c.note=composeReflection(groups,picks);
          if(c.note){sound?.play('success');track(s,'reviews');}
        }
        const focus=dayButton?`[data-compare-day="${dayButton.dataset.compareDay}"]`:`[data-learning="${chip.dataset.learning}"]`;
        host.innerHTML=body();host.querySelector(focus)?.focus({preventScroll:true});
        commit();
        const opener=$('#phase-compare');if(opener)opener.textContent=`+1 두 날 비교${c.note?' ✓':''}`;
      });
    });
  }
  const compareLine=()=>{const c=d.phases.compare;return c.note?`<p><b>+1 두 날 비교</b> · ${[...c.days].sort((x,y)=>x-y).join('일째와 ')}일째 · ${esc(c.note)}</p>`:'';};
  function guide(){
    const next=getLearningGuide(s,learningUI);
    const target=$(next.target);
    $$('.is-next').filter(element=>element!==target).forEach(element=>element.classList.remove('is-next'));
    target?.classList.add('is-next');
    const instruction=$('.activity-instruction');
    if(instruction.textContent!==next.text)instruction.textContent=next.text;
  }
  function action(a){
    if(advancing&&(a.startsWith('kind-')||a.startsWith('reason-')))return;
    if(a!=='capture-phase'&&!a.startsWith('day-'))sound?.play(a.startsWith('capture-')?'capture':a.startsWith('record-')?'discover':'click');
    if(a.startsWith('round-')){learningUI.round=+a.at(-1);learningUI.body=0;learningUI.selectedStar=null;learningUI.inspectedBody=null;learningUI.piece=null;learningUI.overlayVisible=false;redraw();return;}
    if(a.startsWith('pan-')){pan(...{up:[0,-8],down:[0,8],left:[-8,0],right:[8,0]}[a.slice(4)]);return;}
    if(a==='capture-moon'){const m=d.moon;if(!photoReady(m))return;if(round()===1&&!m.photos[0])return notify('먼저 전체 모습 사진을 한 장 담아요.');if(m.photos.some((p,j)=>j!==round()&&Math.abs(p.zoom-m.zoom)<.09))return notify('이번에는 배율을 조금 바꾸어서 찍어요.');m.photos[round()]={x:m.x,y:m.y,zoom:m.zoom,focus:m.focus};track(s,'observations');if(round()===0)learningUI.round=1;redraw();return;}
    if(a.startsWith('spot-')){const [,x,y]=a.split('-');spot(+x,+y);return;}
    if(a.startsWith('seek-day-')){const value=Number(a.split('-').at(-1));d.phases.day=value;captureDay(value);return;}
    if(a.startsWith('day-')){d.phases.day=Number(a.split('-').at(-1));redraw();return;}
    if(a==='capture-phase'){captureDay(d.phases.day);return;}
    if(a.startsWith('side-')){
      prediction().side=a.slice(5);
      (learningUI.predictionAdjusted||={})[round()]=true;
      redraw();return;
    }
    if(a==='reveal-phase'){const p=prediction();p.original||={amount:p.amount,side:p.side};p.revealed=true;p.overlay=true;learningUI.overlayVisible=false;redraw();return;}
    if(a==='overlay-phase'){prediction().overlay=true;track(s,'reviews');learningUI.overlayVisible=!learningUI.overlayVisible;look();redraw();return;}
    if(a.startsWith('planet-')){choosePlanet(a.slice(7));track(s,'observations');redraw();return;}
    if(a==='clear-cloud'){learningUI.revealed[d.planets.selected]=true;sound?.play('discover');redraw();return;}
    if(a==='toggle-three'){learningUI.three=!learningUI.three;learningUI.threeUnavailable=false;if(learningUI.three)track(s,'observations');commit();render();return;}
    if(a==='phase-note'){const p=prediction();dialog(scene==='s2b'?'앞선 달 관측 기록':'모은 달 관측 기록',`${phaseRecordStrip(d.phases.captures,d.phases.cloudy)}${scene==='s2b'&&p.original?`<p>내 예상: 밝은 부분이 ${litWord(p.original.amount)} · ${p.original.side==='right'?'오른쪽':'왼쪽'}이 밝아요</p>`:''}${compareLine()}`);return;}
    if(a==='phase-compare'){openPhaseCompare();return;}
    if(a==='body-note'){
      // 4a 가림판 실험에서 내가 본 것을 한 번에 보여 준다(분류판의 근거).
      dialog('가림판 실험 · 관측 기록',`<ul class="light-record">${bodies.map(body=>`<li><b>${bodyName(body,d.classification.answers)}</b> · ${d.classification.viewed.includes(body.id)?(body.id==='sun'?'그대로 빛났어요':body.kind==='star'?'가려도 그대로 빛났어요':'가리니 어두워졌어요'):'아직 안 가려 봤어요'}</li>`).join('')}</ul><p>‘밝게 보인다’는 점과 빛이 어디서 오는지를 따로 생각해 봐요.</p>`);
      return;
    }
    if(a==='solar-note'){track(s,'reviews');look();$$('[data-piece]').forEach(piece=>piece.removeAttribute('aria-disabled'));commit();dialog('태양계 조사 자료',solarReference(d.planets.records,d.planets.selected),element=>mountPlanetInfo(element,d.planets.records));return;}
    if(a.startsWith('name-')){chooseName(a.slice(5));return;}
    if(a.startsWith('find-')){
      const index=+a.slice(5),spot=planetSpots[d.planets.selected][index],caption=$('.planet-marks .spot-caption');
      $(`[data-learning="${a}"]`).classList.add('is-found');
      caption.innerHTML=`<strong>${spot.title}</strong><span>${spot.text}</span>`;caption.classList.add('is-shown');
      findSpot(index);return;
    }
    if(a.startsWith('feature-')){chooseFeature(planets[+a.slice(8)].feature);return;}
    if(a.startsWith('pick-')){pickSentence(a.slice(5));return;}
    if(a==='lift-shield'){setShield(false);return;}
    if(a.startsWith('predict-light-')){d.classification.lightTrial ||= freshLightTrial();predictLight(d.classification.lightTrial,a.slice(14));redraw();return;}
    if(a.startsWith('body-')){const id=a.slice(5);learningUI.inspectedBody=id;if(id!=='sun')learningUI.lightTarget=id;observeBody();if(lightBlocked())look();redraw();return;}
    if(a.startsWith('sortpick-')){learningUI.sortPick=a.slice(9);learningUI.sortTest=null;redraw();return;}
    if(a.startsWith('sortbin-')){if(!learningUI.sortPick)return notify('아래에서 천체를 먼저 골라요.');dropSort(learningUI.sortPick,a.slice(8));return;}
    if(a.startsWith('bodytab-')){const index=+a.slice(8);learningUI.round=Math.floor(index/4);learningUI.body=index%4;render();return;}
    if(a.startsWith('kind-')){answer().kind=a.slice(5);judgeClassification();return;}
    if(a.startsWith('reason-')){answer().reason=a.slice(7);judgeClassification();return;}
    if(a==='undo-line'){changePicture(()=>{pattern().lines.pop();});track(s,'retries');learningUI.selectedStar=null;redraw();return;}
    if(a==='cancel-line'){learningUI.selectedStar=null;render();return;}
    if(a==='compare-pattern'){const c=pattern();if(c.lines.length<2)return;c.original||=clone(c.lines);c.compared=true;c.showReference=true;learningUI.selectedStar=null;redraw();return;}
    if(a==='toggle-reference'){pattern().showReference=!pattern().showReference;track(s,'reviews');if(pattern().showReference)look();redraw();return;}
    if(a==='look'){const {target}=getLearningGuide(s,learningUI);look();redraw();$(target)?.classList.add('is-looked');return;}
  }
  // 잠긴 동안에는 보기를 흐리게 두고, 다시 볼 그림을 누를 수 있게 한다. 볼 그림이 화면에 없으면 잠그지 않는다(막다른 길 없음).
  if(lock?.locked){
    const spot=getLearningGuide(s,learningUI),picture=$(spot.target);
    if(!picture)lock.press('look');
    else{
      $$('.sentence-chip,[data-piece]').forEach(item=>item.setAttribute('aria-disabled','true'));
      if(spot.still){
        picture.dataset.learning='look';picture.tabIndex=0;picture.setAttribute('role','button');picture.setAttribute('aria-label',spot.text);
        on(picture,'keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();action('look');}});
      }
    }
  }
  $$('[data-learning]').forEach(el=>on(el,'click',()=>action(el.dataset.learning)));
  const text=(id,obj,key)=>on($(id),'input',e=>{obj[key]=e.target.value.slice(0,240);commit();});
  if(scene==='s1a'){updateScope();for(const [id,key,unit]of[['moon-zoom','zoom','×'],['moon-focus','focus','']])on($('#'+id),'input',e=>{d.moon[key]=+e.target.value;$('#'+id+'-value').textContent=e.target.value+unit;updateScope();commit();});const hand=leadFinger();on($('#scope-drag'),'pointerdown',e=>{hand.down(e);e.currentTarget.setPointerCapture(e.pointerId);});on($('#scope-drag'),'pointermove',e=>{const last=hand.move(e);if(!last)return;const r=e.currentTarget.getBoundingClientRect();pan((e.clientX-last.clientX)/r.width*100,(e.clientY-last.clientY)/r.height*100);});// 끌기 대체 입력(12-22): 끌지 않고 한 번 누르면 누른 곳이 가운데로 온다. 끌기가 어려운 손도 달을 눌러 가운데에 놓을 수 있다.
    on($('#scope-drag'),'pointerup',e=>{if(hand.up(e)==='tap'){const r=$('.scope-lens').getBoundingClientRect(),moon=$('#scope-moon');pan((r.left+r.width/2-e.clientX)/moon.offsetWidth*100,(r.top+r.height/2-e.clientY)/moon.offsetHeight*100);}});on($('#scope-drag'),'pointercancel',e=>hand.up(e));on($('#scope-drag'),'keydown',e=>{const v={ArrowUp:[0,-8],ArrowDown:[0,8],ArrowLeft:[-8,0],ArrowRight:[8,0]}[e.key];if(v){e.preventDefault();pan(...v);}});}
  mountSlipTap($$('#surface-moon,#star-view,.orbit-board,.group-targets,.sort-bins'),on);
  if(scene==='s1b'){on($('#surface-moon'),'click',e=>{const r=e.currentTarget.getBoundingClientRect();spot((e.clientX-r.left)/r.width*100,(e.clientY-r.top)/r.height*100);});}
  function updateDay(){
    const day = d.phases.day;
    const cloudy = isCloudy(d.phases, day);
    const illumination = cloudy ? cloudReadout : phaseIllumination(day);
    const slider = $('#phase-day');
    // 여섯 날을 다 담고 문장을 고르는 동안에는 담는 도구(막대·기록 단추)가 없다.
    if (slider) {
      slider.value = day;
      slider.setAttribute('aria-valuetext', `${day}일째, ${illumination}`);
      $('#phase-day-value').textContent = day + '일째';
    }
    $('#day-label').textContent = day + '일째';
    $('#phase-count').textContent = illumination;
    $('#phase-moon-image').innerHTML = observedMoonSVG(day);
    $('#phase-moon').classList.toggle('is-cloudy', cloudy);
    viewer?.setDay(day);
    const capture = $('#capture-phase');
    if (capture) { capture.disabled = d.phases.captures.includes(day) || d.phases.cloudy.includes(day); capture.querySelector('span').textContent = captureLabel(cloudy && d.phases.cloudy.length > 0); } // 처음 만난 흐린 날에는 답(관측 못함)을 단추에 먼저 쓰지 않는다
    if ($('#phase-compare')) $('#phase-compare').disabled = d.phases.captures.length < 2;
    $$('.discovery-stops button').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.learning===`seek-day-${day}`)));
  }
  if(scene==='s2a'){
    updateDay();
    import('./lunar-globe.js').then(({mountLunarGlobe})=>{
      if(!disposed) viewer = mountLunarGlobe($('#phase-moon'), d.phases.day);
    }).catch(()=>{});
    on($('#phase-day'),'input',e=>{d.phases.day=+e.target.value;updateDay();commit();});
    on($('#phase-day'),'change',e=>{
      const target=snapDay(+e.target.value,routeDays,[...d.phases.captures,...d.phases.cloudy]);
      if(target!==undefined){d.phases.day=target;captureDay(target);}
      else if(cloudAsking(d.phases))redraw(); // 막대를 흐린 날에 놓으면 어떻게 적을지 묻는다
    });
  }
  if(scene==='s3a'&&$('.planet-fog')){const id=d.planets.selected;requestAnimationFrame(()=>{if(!disposed)mountFogWipe($('.planet-fog'),{signal:gestures.signal,onReveal(){if(disposed||d.planets.selected!==id)return;learningUI.revealed[id]=true;sound?.play('discover');redraw();}});});}
  if(scene==='s4a')mountShieldDrag($('.light-lab-art'),{blocked:lightBlocked(),signal:gestures.signal,onChange:setShield});
  if(scene==='s2b'){
    const adjustment=$('.prediction-disclosure');
    if(adjustment){
      adjustment.open=learningUI.predictionDisclosure===day();
      on(adjustment,'toggle',()=>learningUI.predictionDisclosure=adjustment.open?day():null);
    }
    on($('#prediction-amount'),'input',e=>{
      prediction().amount=+e.target.value;
      (learningUI.predictionAdjusted||={})[round()]=true;
      $('#prediction-amount-value').textContent=litWord(+e.target.value);
      $('#prediction-moon').innerHTML=lunarPhaseSVG(prediction().amount,prediction().side);
      $('[data-learning="reveal-phase"]')?.removeAttribute('disabled');
      commit();
    });
  }
  if(scene==='s3a'){
    // 이름표 없는 목성은 줄무늬가 앞에 오게 세운다. 소용돌이가 앞에 있으면 특징 하나로 끝나서 「하나 더」 찾아볼 일이 없다.
    const facing=()=>learningUI.rotation+(d.planets.selected==='jupiter'&&isUnnamed('jupiter',d.planets.records)?120:0);
    const fallback=()=>{if(disposed)return;learningUI.three=false;learningUI.threeUnavailable=true;learningUI.revealed[d.planets.selected]=true;redraw();notify('같은 행성의 그림으로 바꿨어요. 관찰과 기록을 계속할 수 있어요.');};
    if(learningUI.three)import('./planet.js').then(({mountPlanet})=>{if(disposed)return;{const id=d.planets.selected,all=planetSpots[id],found=d.planets.records[id]?all.map((_,index)=>index):learningUI.spots[id]||[],planet=planets.find(v=>v.id===id),unnamed=isUnnamed(id,d.planets.records);viewer=mountPlanet($('#planet-viewer'),unnamed?{...planet,name:'이름 모를 행성'}:planet,{spots:all,found,reveal:unnamed||!!d.planets.records[id],onUnavailable:fallback,onFind(index){if(!disposed)findSpot(index);}});}if(!viewer.available)return fallback();viewer.setView(facing(),learningUI.zoom);}).catch(fallback);
    // 그림 보기에서는 눌러 볼 자리도 그림과 함께 커지고 돌아간다.
    const turnPicture=()=>$$('.planet-portrait,.planet-marks .planet-spots').forEach(part=>part.style.transform=`scale(${learningUI.zoom}) rotate(${learningUI.rotation}deg)`);
    on($('#planet-zoom'),'input',event=>{learningUI.zoom=+event.target.value;$('#planet-zoom-value').textContent=event.target.value+'×';if(viewer)viewer.setView(facing(),learningUI.zoom,true);else turnPicture();});
    on($('#planet-rotation'),'input',event=>{learningUI.rotation=+event.target.value;$('#planet-rotation-value').textContent=event.target.value+'°';if(viewer)viewer.setView(facing(),learningUI.zoom,true);else turnPicture();});
  }
  if(scene==='s3b'){
    function selectPiece(id) {
      if (lock?.locked) return lookFirst();
      if (id && id !== learningUI.piece) sound?.mapCue?.('piecePick');
      learningUI.piece = id;
      $$('[data-piece]').forEach(element => {
        const selected = element.dataset.piece === id;
        element.classList.toggle('selected', selected);
        element.setAttribute('aria-pressed', selected);
      });
      // 카드를 고를 때는 화면을 다시 그리지 않으므로 배치할 때와 같은 기준으로 이름만 갱신한다.
      if (round() === 1) {
        const status = $('#solar-feedback');
        const { text } = solarFeedback(d.planets, round(), id);
        if (status.textContent !== text) status.textContent = text;
      }
      guide();
    }
    function place(slot,group){
      if(!learningUI.piece){if(slot!==undefined){d.planets.order[slot]=null;redraw();}else notify('아래에서 행성을 먼저 골라요.');return;}
      if(lock?.locked){learningUI.piece=null;return lookFirst();}
      const id=learningUI.piece;
      if(group)d.planets.groups[id]=group;else{d.planets.order=d.planets.order.map(value=>value===id?null:value);d.planets.order[slot]=id;}
      const correct=group?planets.find(p=>p.id===id).group===group:solarOrder[slot]===id;
      learningUI.piece=group?(correct?planets.find(p=>!d.planets.groups[p.id])?.id||null:id):null;
      if(!correct){track(s,'retries');lock?.press('pick',{missed:true});}
      if(correct)sound?.mapCue?.('pieceDrop');else sound?.play('retry');learningUI.lastSlot=slot;redraw();learningUI.lastSlot=null;
      if(!group&&!correct){
        const n=miss('order'),name=planets.find(p=>p.id===id).name;
        if(n>=3)showFeedback('solar-feedback',{tone:'hint',text:`조사 자료에서 ${name}보다 숫자가 작은 행성이 몇 개인지 세어 봐요. 그다음 자리예요.`});
        else if(n===2)showFeedback('solar-feedback',{tone:'hint',text:'‘조사 자료’를 열어 봐요. 숫자가 작을수록 태양과 가까워요.'});
      }
    }
    // A planet on its right ring travels along it. Each start time lives in learningUI, so a redraw does not snap the planet back.
    const starts=learningUI.orbitStart||={},movers=$$('.orbit-slot.is-correct');
    for(const index of Object.keys(starts))if(d.planets.order[index]!==solarOrder[index])delete starts[index];
    if(movers.length&&!s.settings.reducedMotion&&!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(function spin(now){
      if(disposed||!movers[0].isConnected)return;
      for(const slot of movers){const index=+slot.dataset.slot,[x,y]=orbitPoint(index,(now-(starts[index]??=now))/1000*360/orbitPeriod(index));slot.style.left=x+'%';slot.style.top=y+'%';slot.style.zIndex=Math.round(y);}
      requestAnimationFrame(spin);
    });
    // 「특징 묶기」는 다음 행성을 저절로 골라 준다. 그 카드를 아이가 또 눌러도 고른 채로 둔다(12-27).
    $$('[data-piece]').forEach(element=>on(element,'click',()=>selectPiece(learningUI.piece===element.dataset.piece&&round()===0?null:element.dataset.piece)));
    $$('[data-slot],[data-group]').forEach(element=>on(element,'click',()=>place(element.hasAttribute('data-slot')?+element.dataset.slot:undefined,element.dataset.group)));
    // 자리 바로 옆에 놓거나 눌러도 가장 가까운 자리가 받는다. 맞게 놓여 도는 행성은 단추가 아니라서 빠진다.
    const near=(under,event)=>under?.closest('.orbit-board')&&nearestSlot($$('button[data-slot]'),event);
    on($('.orbit-board'),'click',event=>{const slot=learningUI.piece&&!event.target.closest('[data-slot]')&&near(event.target,event);if(slot)place(+slot.dataset.slot);});
    touchCleanup=mountTouchDrag(root,{sources:'[data-piece]',targets:'[data-slot],[data-group]',near,on,onDrop(source,target){learningUI.piece=source.dataset.piece;place(target.hasAttribute('data-slot')?+target.dataset.slot:undefined,target.dataset.group);}});
  }
  if(scene==='s4b')$$('[data-sort-bin]').forEach(element=>on(element,'keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();action(element.dataset.learning);}}));
  if(scene==='s4b')touchCleanup=mountTouchDrag(root,{sources:'[data-sort-body]',targets:'[data-sort-bin]',on,onDrop(source,target){dropSort(source.dataset.sortBody,target.dataset.sortBin);}});
  if(scene==='s5a'||scene==='s5b'){
    // 북극성 찾기: 국자 끝 두 별(메라크 → 두베)을 차례로 누른 뒤, 그 선을 다섯 배쯤 늘인 곳의 북극성을 누른다. 틀리면 방법을 다시 알려 준다.
    const polarisPick=id=>{
      const p=d.pattern.polaris;if(p.found)return;
      if(regions.some(region=>!(d.pattern.shapes?.[region]||'').trim())){learningUI.polarisHint='먼저 위쪽과 아래쪽 별 무리를 살펴보고 모양을 골라요.';return;}
      if(p.pointers.length<2){
        // 국자 끝 두 별은 어느 쪽부터 눌러도 된다. 저장은 기존 형식(메라크 → 두베)을 지킨다.
        const first=learningUI.polarisFirst||p.pointers[0];
        if(['Merak','Dubhe'].includes(id)){
          if(first&&first!==id){p.pointers=['Merak','Dubhe'];learningUI.polarisFirst=learningUI.polarisGuess=null;}
          else{learningUI.polarisFirst=id;p.pointers=id==='Merak'?['Merak']:[];}
          sound?.play('place');track(s,'observations');learningUI.polarisHint='';return;
        }
        if(id==='Polaris'){sound?.play('retry');learningUI.polarisHint='먼저 국자 끝 두 별을 찾아요. 그 두 별이 북극성으로 가는 길을 알려 줘요.';return;}
        track(s,'retries');sound?.play('retry');const n=miss('pointers');
        learningUI.polarisHint=n>=3?'빛나는 두 별이에요. 차례로 눌러요.':n===2?'국자에서 물을 담는 네모난 쪽을 봐요. 손잡이에서 가장 먼 두 별이에요.':'국자의 손잡이가 아니라 반대쪽 끝을 살펴봐요.';return;
      }
      if(id==='Polaris'){p.found=true;learningUI.polarisHint='';if(!d.pattern.observed.includes(id))d.pattern.observed.push(id);sound?.mapCue?.('starFound');track(s,'observations');}
      else{track(s,'retries');sound?.play('retry');const n=miss('polaris');learningUI.polarisHint=n>=2?'점선 눈금을 하나씩 따라가 봐요. 선 위에 있는 별은 어느 별일까요?':'점선이 가리키는 쪽에서 벗어난 별이에요. 선을 따라가 봐요.';}
    };
    const pointerStar=event=>{
      const stars=$$('[data-star]'),id=nearestStar(stars.map(star=>{const r=star.querySelector('circle').getBoundingClientRect();return {id:star.dataset.star,x:r.x+r.width/2,y:r.y+r.height/2,radius:r.width/2};}),event.clientX,event.clientY);
      return stars.find(star=>star.dataset.star===id);
    };
    // 12-25: 자를 늘이기 전에 북극성이 있을 것 같은 자리에 깃발을 꽂는다. 맞고 틀림이 없고, 어디에 꽂아도 다음으로 간다.
    const guessing=()=>scene==='s5a'&&round()===2&&d.pattern.polaris.pointers.length===2&&!d.pattern.polaris.found&&!learningUI.polarisGuess;
    const plant=(x,y)=>{const svg=$('#star-view svg'),box=svg.getBoundingClientRect(),corner=(clientX,clientY)=>toSvg(svg,{clientX,clientY});learningUI.polarisGuess=plantFlag(x,y,{top:corner(box.left,box.top).y,right:corner(box.right,box.bottom).x});learningUI.polarisHint='';sound?.play('place');track(s,'observations');redraw();$('.guess-flag')?.classList.add('is-planted');};
    const toSvg=(svg,event)=>{const point=svg.createSVGPoint();point.x=event.clientX;point.y=event.clientY;return point.matrixTransform(svg.getScreenCTM().inverse());};
    function pickId(id){
      if(!id)return;
      if(guessing()){const spot=$(`[data-star="${id}"] circle`);return plant(+spot.getAttribute('cx'),+spot.getAttribute('cy'));}
      if(scene==='s5a'&&round()===2){polarisPick(id);learningUI.selectedStar=id;}
      else if(scene==='s5a'){if(!d.pattern.observed.includes(id)){d.pattern.observed.push(id);sound?.play('discover');track(s,'observations');}learningUI.selectedStar=id;look();}
      else{link(learningUI.selectedStar,id);learningUI.selectedStar=learningUI.selectedStar===id?null:id;}
      redraw();
    }
    $$('[data-star]').forEach(element=>{
      const pick=event=>pickId((event?.detail ? pointerStar(event) : element)?.dataset.star);
      on(element,'click',event=>{event.stopPropagation();pick(event);});on(element,'keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();pick();}});
    });
    // 12-22: 작은 화면(915×412)에서 별 누름 원이 서로 겹치지 않게 줄였으므로, 원 밖 빈 하늘을 눌러도 손가락 반경(24px) 안의 가장 가까운 별을 고른다.
    on($('#star-view'),'click',event=>{if(!event.detail||event.target.closest?.('[data-star],.polaris-stretch'))return;if(guessing()){const p=toSvg($('#star-view svg'),event);return plant(p.x,p.y);}const id=nearestStar($$('[data-star]').map(star=>{const r=star.querySelector('circle').getBoundingClientRect();return {id:star.dataset.star,x:r.x+r.width/2,y:r.y+r.height/2,radius:24};}),event.clientX,event.clientY);if(id)pickId(id);});
    // 2차(12-22): 국자 끝 두 별을 고른 뒤에는 점선 끝 손잡이를 끌어 두 별 간격만큼씩 늘인다. 놓은 곳에서 가장 가까운 별을 고른 것으로 본다.
    const stretch=$('.polaris-stretch');
    if(scene==='s5a'&&round()===2&&stretch){
      const svg=stretch.ownerSVGElement;svg.append(stretch);
      const handle=$('#polaris-handle'),line=$('#polaris-stretch-line'),ticks=$('#polaris-stretch-ticks'),count=$('#polaris-stretch-count');
      const x1=+line.getAttribute('x1'),y1=+line.getAttribute('y1'),unit=+stretch.dataset.unit,ux=(+line.getAttribute('x2')-x1),uy=(+line.getAttribute('y2')-y1),len=Math.hypot(ux,uy)||1,dirx=ux/len,diry=uy/len;
      let pulling=null,t=len;
      const draw=()=>{const x=x1+dirx*t,y=y1+diry*t;line.setAttribute('x2',x.toFixed(1));line.setAttribute('y2',y.toFixed(1));handle.setAttribute('cx',x.toFixed(1));handle.setAttribute('cy',y.toFixed(1));const n=Math.floor(t/unit+.15);ticks.innerHTML=Array.from({length:n},(_,k)=>`<circle cx="${(x1+dirx*unit*(k+1)).toFixed(1)}" cy="${(y1+diry*unit*(k+1)).toFixed(1)}" r="3" class="pointer-step"/>`).join('');count.setAttribute('x',(x+22).toFixed(1));count.setAttribute('y',(y+5).toFixed(1));count.textContent=n?`${n}칸`:'';};
      on(handle,'pointerdown',event=>{event.preventDefault();event.stopPropagation();pulling=event.pointerId;handle.setPointerCapture?.(event.pointerId);});
      on(handle,'pointermove',event=>{if(pulling!==event.pointerId)return;const p=toSvg(svg,event);t=Math.max(unit*.5,Math.min(unit*7.5,(p.x-x1)*dirx+(p.y-y1)*diry));const n=Math.floor(t/unit+.15);if(n!==learningUI.stretchSteps){learningUI.stretchSteps=n;sound?.play('place');}draw();});
      const release=event=>{if(pulling!==event.pointerId)return;pulling=null;
        // 손을 뗀 끝에서 가장 가까운 별(두 별 간격의 0.6배 안). 없으면 늘이기만 남기고 안내한다.
        const x=x1+dirx*t,y=y1+diry*t;let best=null,gap=unit*.6;
        for(const star of $$('[data-star]')){const c=star.querySelector('circle'),dd=Math.hypot(+c.getAttribute('cx')-x,+c.getAttribute('cy')-y);if(dd<gap){gap=dd;best=star.dataset.star;}}
        const click=e=>{e.preventDefault();e.stopImmediatePropagation();document.removeEventListener('click',click,true);};document.addEventListener('click',click,true);setTimeout(()=>document.removeEventListener('click',click,true),120);
        if(best){polarisPick(best);learningUI.selectedStar=best;redraw();}
        else{learningUI.polarisHint=`${Math.floor(t/unit+.15)}칸 늘였어요. 선 끝을 별 위에 맞춰 놓아요.`;guide();}
      };
      on(handle,'pointerup',release);on(handle,'pointercancel',event=>{if(pulling===event.pointerId)pulling=null;});
      draw();
    }
    if(scene==='s5b'){
      const drags=new Map(); // 손가락마다 따로 적는다(12-26): 나중에 닿은 손바닥이 선을 끊거나 다른 별에서 시작하게 하지 않는다.
      on($('#star-view'),'pointerdown',event=>{const source=pointerStar(event);if(source&&event.button===0)drags.set(event.pointerId,{id:source.dataset.star,x:event.clientX,y:event.clientY});});
      on($('#star-view'),'pointerup',event=>{
        const target=pointerStar(event),start=drags.get(event.pointerId);drags.delete(event.pointerId);
        if(start&&target&&target.dataset.star!==start.id&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>=SLIP){
          // The pointer's click arrives after redraw, so suppress just that click across mounts.
          const suppress=click=>{click.preventDefault();click.stopImmediatePropagation();document.removeEventListener('click',suppress,true);};
          document.addEventListener('click',suppress,true);setTimeout(()=>document.removeEventListener('click',suppress,true),100);
          link(start.id,target.dataset.star);learningUI.selectedStar=target.dataset.star;redraw();
        }
      });
      on($('#star-view'),'pointercancel',event=>drags.delete(event.pointerId));
    }
  }
  const pending=learningUI.pendingAdvance;learningUI.pendingAdvance=null;
  if(pending?.scene===scene){
    advancing=true;$('.learning-v2').classList.add('is-advancing');
    const controls=pending.kind==='planet'?$$('.feature-choices button'):$$('[data-claim],.reason-choices button');controls.forEach(element=>element.disabled=true);
    const advance=()=>{
      if(disposed||s.scene!==scene)return;
      if(document.hidden||document.querySelector('dialog[open]')){advanceTimer=setTimeout(advance,200);return;}
      if(pending.kind==='planet'&&d.planets.selected===pending.id){const id=nextPlanet(d.planets);if(id)choosePlanet(id);}
      if(pending.kind==='body'&&selectedBody().id===pending.id){const index=nextBody(d.classification.answers,pending.id);if(index>=0){learningUI.round=Math.floor(index/4);learningUI.body=index%4;}}
      advancing=false;redraw();$('#screen-title')?.focus({preventScroll:true});
    };
    advanceTimer=setTimeout(advance,pending.wait);
  }
  let starResize;
  if($('#star-view')){starResize=new ResizeObserver(()=>{const svg=$('#star-view svg'),scale=svg?.getScreenCTM()?.a;if(!scale)return;const stars=$$('[data-star]').map(star=>{const c=star.querySelector('circle');return {c,x:+c.getAttribute('cx'),y:+c.getAttribute('cy')};});for(const star of stars){const gap=Math.min(...stars.filter(o=>o!==star).map(o=>Math.hypot(o.x-star.x,o.y-star.y)));star.c.setAttribute('r',Math.min(Math.max(10,24/Math.abs(scale)),gap/2));}});starResize.observe($('#star-view'));}
  const autoRound=getStageAction(s,round());
  // 다 마친 장을 다시 볼 때는 저절로 옮기지 않는다(12-26). 선을 바꿔 보고 답하지 않은 탭이 있으면, 다른 탭을 열 때마다 되돌려졌다.
  if(autoRound&&autoRound.round!==undefined&&scene!=='s3b'&&scene!=='s2b'&&!advancing&&!s.evidence[+scene[1]]){
    roundTimer=setTimeout(()=>{if(disposed||s.scene!==scene||document.querySelector('dialog[open]'))return;action('round-'+autoRound.round);},1300);
  }
  guide();
  // 힌트를 읽거나 근거를 다시 보는 동안 고르기 단추가 잠시 쉰다. 벌점·기록 없음(Q4 연타 방지).
  function restChoices(){const left=(learningUI.rest||0)-Date.now(),buttons=$$('.sentence-chip,.discovery-stops button');if(left<=0)return;buttons.forEach(b=>b.disabled=true);setTimeout(()=>{if(!disposed)buttons.forEach(b=>b.disabled=false);},left);}
  restChoices();
  // 연타 보호(12-22): 문장을 맞게 고른 직후 0.4초는 도구 칸이 눌리지 않는다. 고르기 단추 자리에 새로 나온 날짜·기록 단추가 두 번째 누름을 받아 넘어가지 않게.
  {const left=(learningUI.tapGuard||0)-Date.now(),box=$('.toolbox');if(left>0&&box){box.style.pointerEvents='none';setTimeout(()=>{if(!disposed)box.style.pointerEvents='';},left);}}
  return ()=>{disposed=true;gestures.abort();clearTimeout(roundTimer);releaseViewport();clearTimeout(advanceTimer);starResize?.disconnect();touchCleanup();viewer?.dispose();};
}
