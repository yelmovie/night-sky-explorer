// Focused delivery regressions; every seeded fixture is separate from a user's browser.
// PLAYWRIGHT_MODULE=<index.mjs> BROWSER_EXECUTABLE=<Chrome> TEST_URL=<local preview>
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { freshState, SAVE_KEY } from '../src/state.js';
import { completedState } from './shot-fixture.mjs';
import { labBodies, patternRegions } from '../src/data.js';
import { patternChoices } from '../src/reflection-chips.js';
const output=resolve(process.env.DELIVERY_QA_DIR||'.cache/review13-after/regressions');
await mkdir(join(output,'browser-tmp'),{recursive:true});
process.env.TMPDIR=join(output,'browser-tmp');
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base=process.env.TEST_URL||'http://127.0.0.1:5193';
const results=[],errors=[],httpErrors=[];
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true,args:['--mute-audio','--disable-webgl']});
async function seed(page,scene,count,edit=()=>{}){
  const s=completedState(count);Object.assign(s,{scene,resume:scene});
  Object.assign(s.settings,{muted:true,bgm:false,sfx:false,reducedMotion:true});s.core.reportSeen=true;edit(s);
  await page.goto(base);await page.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[SAVE_KEY,s]);await page.reload();
  await page.locator({core:'.core-v3',map:'#world'}[scene]??`[data-scene="${scene}"]`).waitFor();
}
const stored=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),SAVE_KEY);
const learn=(page,action)=>page.locator(`[data-learning="${action}"]`).click();
const marks=page=>page.locator('.case-tab').evaluateAll(tabs=>tabs.map(tab=>tab.textContent.includes('✓')));
const chosen=page=>page.locator('.sentence-chip[aria-pressed="true"]').evaluateAll(chips=>chips.map(chip=>chip.dataset.learning));
async function input(page,id,value){await page.locator('#'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
try{
  for(const [width,height] of [[1280,800],[1024,768]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:true});const page=await context.newPage();page.setDefaultTimeout(12000);
    page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)httpErrors.push({url:r.url(),status:r.status()});});
    await seed(page,'s1b',0,s=>s.drafts.moon.comparisons=freshState().drafts.moon.comparisons);
    const boxes=await page.locator('.surface-targets button').evaluateAll(els=>els.map(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};}));
    assert.equal(boxes.length,4);for(const b of boxes){assert.ok(b.width>=44&&b.height>=44);assert.equal(b.hit,true);}
    const first=boxes[0];await page.touchscreen.tap(first.x+first.width/2,first.y+first.height/2);
    // 12-26: 번호와 확대 그림은 두 곳을 다 고른 뒤에 함께 나온다.
    assert.equal(await page.locator('.spot-marker').innerText(),'');assert.equal(await page.locator('.surface-crop .moon-art').count(),0);
    await page.locator('[data-learning="spot-67-29"]').focus();await page.keyboard.press('Enter');
    const observations=(await stored(page)).stats.observations;
    await learn(page,'spot-67-29');assert.equal((await stored(page)).stats.observations,observations);assert.match(await page.locator('#toast').innerText(),/다른 표면/);
    assert.equal(await page.locator('.surface-crop .moon-art').count(),2);assert.equal(await page.locator('.spot-marker').count(),2);
    await page.screenshot({path:join(output,`surface-buttons-${width}.png`)});
    results.push({width,test:'44px unobscured surface buttons, emulated touch, keyboard, duplicate rejection',boxes});
    // 12-26: 글 읽는 차례로 누르고 늘 ①번만 고르면 둘째 비교에서 멈춘다. 확대 그림을 다시 보고 ②번을 고르면 끝난다.
    await learn(page,'pick-dark-first');await page.locator('[data-learning="round-1"][aria-pressed="true"]').waitFor();
    await learn(page,'spot-32-68');await learn(page,'spot-69-65');await learn(page,'pick-dark-first');
    assert.deepEqual((await stored(page)).drafts.moon.comparisons.map(card=>card.observation.slice(0,2)),['①번','']);
    await page.locator('.comparison-grid').click();await page.locator('[data-learning="pick-dark-second"]:not([disabled],[aria-disabled="true"])').waitFor();await learn(page,'pick-dark-second');
    assert.deepEqual((await stored(page)).drafts.moon.comparisons.map(card=>card.observation.slice(0,2)),['①번','②번']);assert.equal(await page.locator('#stage-next').isEnabled(),true);
    // 틀린 뒤 다른 곳을 고르면 앞서 누른 보기가 지워진다(답이 저절로 초록색으로 켜지지 않는다).
    await seed(page,'s1b',0,s=>{s.drafts.moon.comparisons=freshState().drafts.moon.comparisons;s.drafts.moon.comparisons[0].spots=[{x:69,y:65},{x:26,y:27}];});
    await learn(page,'pick-dark-first');assert.equal(await page.locator('.sentence-chip.is-wrong').count(),1);await learn(page,'spot-67-29');assert.equal(await page.locator('.sentence-chip[aria-pressed="true"]').count(),0);
    results.push({width,test:'one number never passes both comparisons, a new place clears the earlier pick'});
    // 맞힌 뒤 고른 곳을 바꿔 답이 달라지면 ✓와 문장이 지워지고 다시 묻는다.
    await seed(page,'s1b',0,s=>{s.drafts.moon.comparisons=[{spots:[{x:26,y:27},{x:69,y:65}],observation:'①번 쪽이 더 어두웠어요.'},{spots:[{x:67,y:29},{x:32,y:68}],observation:'두 곳의 밝기가 비슷했어요.'}];});
    await learn(page,'round-1');const moon=await page.locator('#surface-moon').boundingBox();await page.locator('#surface-moon').click({position:{x:moon.width*.46,y:moon.height*.86}});
    assert.deepEqual([await marks(page),await chosen(page),(await stored(page)).drafts.moon.comparisons[1].observation],[[true,false],[],'']);assert.equal(await page.locator('#stage-next').getAttribute('aria-disabled'),'true');
    results.push({width,test:'a new place that changes the answer asks again'});

    await seed(page,'s2b',1,s=>{s.drafts.phases.predictions=freshState().drafts.phases.predictions;});
    // 두 그림을 동시에 봐야 한다. 틀린 답을 눌러도 그림이 합쳐지거나 잠기면 안 된다.
    for(const [round,day,guess,wrong,right] of [[0,14,0,'half','round'],[1,24,1,'right','left']]){
      assert.equal(await page.locator('[data-learning="round-'+round+'"]').getAttribute('aria-pressed'),'true');
      const predict=page.locator('[data-learning="guess-'+guess+'"]');
      const target=await predict.boundingBox();
      assert.ok(target && target.width>=44 && target.height>=44, 'large touch target');
      await predict.tap();
      const prediction=(await stored(page)).drafts.phases.predictions[day];
      assert.ok(prediction.revealed && prediction.overlay && prediction.original);
      await learn(page,'pick-shape-'+wrong);
      assert.equal((await stored(page)).drafts.phases.predictions[day].reflection,'');
      const chips=page.locator('[data-learning="pick-shape-'+right+'"]');
      assert.equal(await chips.isEnabled(),true,'retry immediately');
      const [mine,actual]=await Promise.all(['#prediction-moon','.prediction-evidence'].map(selector=>page.locator(selector+' svg.moon-art').boundingBox()));
      assert.ok(mine?.width>0 && actual?.width>0 && mine.x+mine.width<=actual.x+1,'predicted and observed moons are side by side');
      assert.ok(Math.abs(mine.width-actual.width)<2 && Math.abs(mine.height-actual.height)<2,'same visual scale for both moons');
      await chips.tap();
      await page.waitForTimeout(1700);
      assert.equal(await page.locator('[data-learning="round-'+round+'"]').getAttribute('aria-pressed'),'true');
      assert.equal(await chips.getAttribute('aria-pressed'),'true');
      const record=(await stored(page)).drafts.phases.predictions[day];
      assert.deepEqual(record.original,prediction.original);
      assert.ok(record.reflection.length>=3);
      await page.screenshot({path:join(output,`phase-comparison-${day}-${width}.png`)});
      if(!round)await page.locator('#stage-next').click();
    }
    results.push({width,test:'tap to predict, side-by-side comparison, immediate retry and explicit next'});
    await seed(page,'s2b',1,s=>{s.drafts.phases.predictions[14].original=null;s.drafts.phases.predictions[14].reflection='이전의 부분 기록';});
    assert.equal(await page.locator('.sentence-chip[aria-pressed="true"]').count(),0,'partial legacy prediction has no fabricated comparison');
    assert.equal(await page.locator('[data-learning^="guess-"]').count(),3,'missing prediction can be made again');

    await seed(page,'s3a',2,s=>{s.drafts.planets.records={};s.drafts.planets.selected='earth';});
    assert.match(await page.locator('.planet-exhibit .model-note').innerText(),/여섯 개/);
    // 2026-11-30부터 입체 모형이 기본이다. WebGL이 꺼진 기기에서는 누르지 않아도 같은 행성 그림으로 바뀌고 구름 없이 바로 보인다.
    await page.locator('.planet-portrait').waitFor();assert.equal(await page.locator('.planet-fog').count(),0);
    assert.match(await page.locator('.planet-portrait').getAttribute('alt'),/지구/);
    await input(page,'planet-zoom',1.4);await input(page,'planet-rotation',45);
    assert.match(await page.locator('.planet-portrait').getAttribute('style'),/scale\(1.4\) rotate\(45deg\)/);
    await page.screenshot({path:join(output,`webgl-fallback-${width}.png`)});
    await learn(page,'feature-2');assert.equal((await stored(page)).drafts.planets.records.earth.mode,'illustration');
    // 이름표 없는 행성(12-25): 그림으로 바뀌어도 이름이 새지 않고, 누를 자리 셋이 그림과 함께 커지고 돌아간다.
    await seed(page,'s3a',2,s=>{const {mercury,venus,earth}=s.drafts.planets.records;s.drafts.planets.records={mercury,venus,earth};s.drafts.planets.selected='mars';});
    await page.locator('.planet-marks .planet-spot').first().waitFor();assert.equal(await page.locator('.planet-marks .planet-spot').count(),3);
    assert.match(await page.locator('.planet-portrait').getAttribute('alt'),/이름 모를 행성/);
    await input(page,'planet-zoom',1.4);await input(page,'planet-rotation',45);
    assert.match(await page.locator('.planet-marks .planet-spots').getAttribute('style'),/scale\(1.4\) rotate\(45deg\)/);
    await learn(page,'find-0');await learn(page,'name-mars');assert.equal((await stored(page)).drafts.planets.records.mars.mode,'illustration');
    results.push({width,test:'WebGL disabled same-planet 2D fallback without fog, view controls, observation saved'});

    await seed(page,'s4a',3,s=>s.drafts.classification=freshState().drafts.classification);
    // 2026-12-01: 가리지 않은 채 누른 천체는 기록되지 않고, 가린 채로 여섯 천체를 놓아 본 뒤 치워야 끝난다.
    for(const b of labBodies)await learn(page,'body-'+b.id);
    assert.deepEqual((await stored(page)).drafts.classification.viewed,[]);
    assert.equal(await page.locator('#stage-next').isDisabled(),true);
    await page.locator('[data-shield]').focus();await page.keyboard.press('Enter');
    assert.deepEqual((await stored(page)).drafts.classification.lightTrial.observations,[]);
    await learn(page,'predict-light-same');await page.locator('[data-shield]').focus();await page.keyboard.press(' ');
    assert.deepEqual((await stored(page)).drafts.classification.lightTrial.observations,['covered']);
    await page.reload();await page.locator('[data-shield][aria-pressed="true"]').waitFor();
    assert.equal(await page.locator('#stage-next').isDisabled(),true);
    for(const b of labBodies)await learn(page,'body-'+b.id);
    assert.equal((await stored(page)).drafts.classification.viewed.length,6);
    assert.equal(await page.locator('#stage-next').isDisabled(),true);
    await page.locator('[data-shield]').focus();await page.keyboard.press('Enter');
    assert.deepEqual((await stored(page)).drafts.classification.lightTrial.observations,['covered','uncovered']);
    assert.equal((await stored(page)).drafts.classification.lightTrial.prediction,'same');
    assert.equal(await page.locator('#stage-next').isDisabled(),true);
    await page.reload();await page.locator('.light-lab .reflection-choices').waitFor();
    await learn(page,'pick-lit-self');await learn(page,'pick-dim-sun');
    assert.equal(await page.locator('#stage-next').isEnabled(),true);
    assert.match(await page.locator('.light-conclusion').innerText(),/반사/);
    await page.screenshot({path:join(output,`light-comparison-${width}.png`)});
    results.push({width,test:'prediction before cover, both observations, reload midway, first prediction preserved'});

    await seed(page,'s5b',4,s=>{s.drafts.pattern.polaris={pointers:['Merak','Dubhe'],found:true};for(const [key,region] of Object.entries(patternRegions)){const a=region.stars;s.drafts.pattern.cases[key]={lines:[[a[0],a[1]],[a[1],a[2]],[a[2],a[3]]],original:null,compared:false,showReference:false,reflection:''};}});
    for(const [i,region] of Object.keys(patternRegions).entries()){
      await learn(page,'round-'+i);await learn(page,'undo-line');await learn(page,'compare-pattern');await learn(page,'toggle-reference');
      const card=(await stored(page)).drafts.pattern.cases[region];
      for(const group of patternChoices(region,card.lines))await learn(page,`pick-${group.key}-${group.options.find(x=>x.ok).id}`);
      assert.deepEqual((await stored(page)).drafts.pattern.cases[region].original,(await stored(page)).drafts.pattern.cases[region].lines);
    }
    assert.equal(await page.locator('#stage-next').isEnabled(),true);
    results.push({width,test:'undo and reference hide remain, both initial comparisons complete without reconnection'});
    // 맞힌 뒤 선을 더 이어도 답이 같으면 그대로 두고, 달라지면 그 물음만 다시 묻는다. 기록장에는 서로 맞는 그림과 문장이 실린다.
    await learn(page,'round-0');for(const star of ['Cih','Ruchbah'])await page.locator(`[data-star="${star}"]`).click();
    assert.deepEqual([await marks(page),await chosen(page)],[[true,true],['pick-match-all','pick-idea-stay']]);
    await page.locator('[data-star="Caph"]').click();assert.deepEqual([await marks(page),await chosen(page)],[[false,true],['pick-idea-stay']]);
    await learn(page,'pick-match-some');assert.deepEqual(await marks(page),[true,true]);await page.locator('#stage-next').click();await page.locator('dialog[open]').waitFor();
    const {lines,reflection}=(await stored(page)).evidence[5].data.cases.cassiopeia;assert.deepEqual([lines.length,reflection],[4,'일부 선은 같고 일부는 달랐어요. 선이 달라도 별의 위치는 그대로예요.']);
    results.push({width,test:'a line that changes the answer asks only that question, the record matches its picture'});
    // 다 마친 아이가 다시 열어 선만 바꾸고 다른 탭을 보아도 저절로 되돌려지지 않고, 마친 기록도 그대로다.
    const finished=await stored(page);await seed(page,'s5b',5,s=>Object.assign(s,{drafts:finished.drafts,evidence:finished.evidence}));
    await learn(page,'round-0');await learn(page,'undo-line');assert.deepEqual(await marks(page),[false,true]);
    await learn(page,'round-1');await page.waitForTimeout(1700);assert.equal(await page.locator('[data-learning="round-1"]').getAttribute('aria-pressed'),'true');assert.deepEqual((await stored(page)).evidence[5],finished.evidence[5]);
    results.push({width,test:'a finished chapter stays on the tab the child opened'});
    await seed(page,'s5b',4,s=>{const a=patternRegions.cassiopeia.stars,lines=[[a[0],a[1]],[a[1],a[2]],[a[0],a[4]]];s.drafts.pattern.cases.cassiopeia={lines,original:lines,compared:true,showReference:true,reflection:''};});
    await learn(page,'round-0');await learn(page,'pick-match-all');assert.equal(await page.locator('.sentence-chip.is-wrong').count(),1);await learn(page,'undo-line');assert.equal(await page.locator('.sentence-chip[aria-pressed="true"]').count(),0);
    results.push({width,test:'a changed line clears the earlier pick'});

    // 12-26 태블릿 손: 끄는 중에 손바닥이 닿았다 떨어져도 잇던 선, 망원경의 달, 돌림판의 바늘은 끄는 손가락만 따라간다. 얹어 둔 손바닥(rest)은 손가락을 뗀 뒤 밀리며 떨어져도 아무것도 바꾸지 않는다. 12px 밀린 탭은 처음 누른 것을 누른 것이다.
    const cdp=await context.newCDPSession(page),live=new Map();
    const touch=(type,id,[x,y]=live.get(id))=>{if(type==='touchEnd')live.delete(id);else live.set(id,[x,y]);return cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?live.size?[{id,x,y}]:[]:[...live].map(([id,[x,y]])=>({id,x,y}))});};
    const centre=async css=>{const box=await page.locator(css).first().boundingBox();return [box.x+box.width/2,box.y+box.height/2];};
    const roll=async([x,y])=>{await touch('touchMove',2,[x+5,y+4]);await touch('touchMove',2,[x+9,y+8]);await touch('touchEnd',2);};
    const drag=async(from,to,palm,rest)=>{const at=t=>from.map((v,i)=>v+(to[i]-v)*t);await touch('touchStart',1,from);for(const t of [.2,.4])await touch('touchMove',1,at(t));await touch('touchStart',2,palm);if(!rest)await touch('touchEnd',2);for(const t of [.6,.8,1])await touch('touchMove',1,at(t));await touch('touchEnd',1);if(rest)await roll(palm);await page.waitForTimeout(150);};
    await seed(page,'s5b',4,s=>s.drafts.pattern.cases.cassiopeia=freshState().drafts.pattern.cases.cassiopeia);
    const star=id=>centre(`[data-star="${id}"] circle`);await drag(await star('Caph'),await star('Schedar'),await star('Cih'));
    assert.deepEqual((await stored(page)).drafts.pattern.cases.cassiopeia.lines.map(line=>[...line].sort()),[['Caph','Schedar']]);
    await seed(page,'s1a',0,s=>s.drafts.moon=freshState().drafts.moon);
    const lens=await page.locator('#scope-drag').boundingBox(),mid=await centre('#scope-drag'),was=(await stored(page)).drafts.moon;await drag(mid,[mid[0]+60,mid[1]+36],[lens.x+lens.width*.78,lens.y+lens.height*.78],true);
    const moved=(await stored(page)).drafts.moon;assert.ok(Math.abs(moved.x-was.x-6000/lens.width)<.5&&Math.abs(moved.y-was.y-3600/lens.height)<.5,`moon follows one finger: ${moved.x-was.x}, ${moved.y-was.y}`);
    await seed(page,'s3b',2,s=>s.drafts.planets.order=freshState().drafts.planets.order);
    // 안드로이드는 8px 넘게 밀리거나 0.5초 넘게 댄 손끝에 click을 보내지 않으니, 브라우저가 보내는 click을 막고 본다.
    const noClick=ms=>page.evaluate(ms=>addEventListener('click',event=>{if(event.isTrusted){event.preventDefault();event.stopImmediatePropagation();}},{capture:true,signal:AbortSignal.timeout(ms)}),ms);
    const slip=async([x,y])=>{await noClick(400);await touch('touchStart',1,[x,y]);await touch('touchMove',1,[x+9,y+8]);await touch('touchEnd',1);await page.waitForTimeout(450);};
    await slip(await centre('[data-piece="mars"]'));assert.equal(await page.locator('[data-piece="mars"]').getAttribute('aria-pressed'),'true');await slip(await centre('[data-slot="4"]'));assert.equal((await stored(page)).drafts.planets.order[4],'mars');
    // 먼저 닿은 손바닥이 머리글이나 도구 상자 위에서 40px 밀려도 브라우저가 화면 밀기로 보고 끌기를 끊지 않는다.
    for(const [slot,id,css] of [[1,'mercury','#screen-title'],[2,'venus','.toolbox']]){const box=await page.locator(css).first().boundingBox(),palm=[box.x+box.width/2,box.y+box.height-6],from=await centre(`[data-piece="${id}"]`),to=await centre(`[data-slot="${slot}"]`);await touch('touchStart',2,palm);for(let i=1;i<=8;i++){await touch('touchMove',2,[palm[0]+i*3,palm[1]-i*4]);await page.waitForTimeout(16);}
      await touch('touchStart',1,from);for(const t of [.2,.4,.6,.8,1])await touch('touchMove',1,from.map((v,i)=>v+(to[i]-v)*t));await touch('touchEnd',1);await touch('touchEnd',2);await page.waitForTimeout(200);assert.equal((await stored(page)).drafts.planets.order[slot],id,`palm slid on ${css}`);}
    await seed(page,'s3b',2,s=>s.drafts.planets.groups={});await learn(page,'round-1');await slip(await centre('[data-piece="mars"]'));await slip(await centre('[data-group="rock"]'));assert.equal((await stored(page)).drafts.planets.groups.mars,'rock');
    await seed(page,'s4b',3,s=>s.drafts.classification.answers=freshState().drafts.classification.answers);await slip(await centre('[data-sort-body="mars"]'));await slip(await centre('[data-sort-bin="planet"]'));assert.equal((await stored(page)).drafts.classification.answers.mars?.kind,'planet');
    await seed(page,'s5a',4,s=>s.drafts.pattern.observed=[]);await slip(await star('Cih'));assert.deepEqual((await stored(page)).drafts.pattern.observed,['Cih']);
    await seed(page,'s1b',0,s=>s.drafts.moon.comparisons=freshState().drafts.moon.comparisons);const face=await centre('#surface-moon'),spots=async()=>(await stored(page)).drafts.moon.comparisons[0].spots.length;await slip(face);assert.equal(await spots(),1);const palm=[face[0],face[1]+90];await noClick(1500);await touch('touchStart',2,palm);await page.waitForTimeout(700);await roll(palm);await page.waitForTimeout(150);assert.equal(await spots(),1);
    await seed(page,'core',5,s=>s.core.connections={1:1,2:2,3:3,4:4,5:5});
    const ring=await page.locator('#calibration').boundingBox(),[x,y]=await centre('#calibration'),r=ring.width*.35,needle=async()=>+await page.locator('#calibration').getAttribute('aria-valuenow'),north=await needle();
    await drag([x+r,y],[x,y+r],[x-r,y],true);assert.equal((await needle()-north+360)%360,90);assert.equal((await stored(page)).core.angle,await needle());
    // 지도는 한 손가락으로 끝까지 밀린다. 지도가 손끝을 넘겨받을 때 안쪽 그림이 보내는 lostpointercapture를 손 뗀 것으로 읽으면 첫 걸음에서 멈춘다.
    await seed(page,'map',2,s=>s.mapHits={1:3,2:3,3:3,4:3,5:3});await page.waitForTimeout(600);const land=await page.evaluate(()=>{for(const fy of [.5,.6,.4])for(const fx of [.6,.5,.7])if(document.elementFromPoint(innerWidth*fx,innerHeight*fy)?.tagName==='CANVAS')return [innerWidth*fx,innerHeight*fy];}),pinned=async()=>(await centre('.world-pin[data-site="1"]'))[0],from=await pinned();
    await touch('touchStart',1,land);for(const dx of [20,60,100,140])await touch('touchMove',1,[land[0]-dx,land[1]]);await touch('touchEnd',1);await page.waitForTimeout(150);assert.ok(Math.abs(from-await pinned()-140)<2,`the map followed one finger for ${from-await pinned()} of 140 px`);
    results.push({width,test:'a palm that lands mid-drag neither cuts the line nor throws the moon or the needle, a palm at rest presses nothing, a palm that slid first does not cut a drag, a slipped tap counts where it was pressed, and the map follows one finger all the way'});

    await seed(page,'s5a',4,s=>{s.drafts.pattern.polaris={pointers:[],found:false};s.drafts.pattern.shapes={cassiopeia:'별들이 지그재그로 꺾여 놓여 있어요.',dipper:'별들이 국자 모양으로 놓여 있어요.'};});
    await learn(page,'round-2');assert.match(await page.locator('#star-observation').innerText(),/국자 모양.*끝의 두 별/); // 2026-12-01: 별 이름 없이 스스로 찾는다
    assert.match(await page.locator('[data-star="Polaris"]').getAttribute('aria-label'), /^\d+번 별 관찰$/);
    await page.locator('[data-star="Alkaid"]').focus();await page.keyboard.press('Enter');assert.match(await page.locator('#star-observation').innerText(),/손잡이가 아니라/);
    for(const id of ['Dubhe','Merak']){await page.locator(`[data-star="${id}"]`).focus();await page.keyboard.press('Enter');}
    assert.deepEqual((await stored(page)).drafts.pattern.polaris.pointers,['Merak','Dubhe']);
    assert.match(await page.locator('#star-observation').innerText(),/깃발을 꽂아요/); // 12-25: 깃발을 꽂기 전에는 자도 점선도 없다
    assert.equal(await page.locator('#polaris-handle, .pointer-extend').count(), 0);
    await page.locator('[data-star="Caph"]').focus();await page.keyboard.press('Enter');
    assert.match(await page.locator('#star-observation').innerText(),/노란 손잡이/);assert.equal(await page.locator('#polaris-handle').count(),1);
    assert.equal(await page.locator('.pointer-tick').count(), 0);
    results.push({width,test:'unlabelled pointer stars in either order, a flag before the ruler, and no clue that exposes the target star'});
    await context.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
  await writeFile(join(output,'report.json'),JSON.stringify({results,errors,httpErrors},null,2));
  console.log(JSON.stringify({checks:results.length,errors,httpErrors,output}));
}finally{await browser.close();}
// Real WebGL context loss follows the same fallback, in a separately launched browser.
const gpu=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true,args:['--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const p=await gpu.newPage({viewport:{width:1280,height:800}});
  await seed(p,'s3a',2,s=>{s.drafts.planets.records={};s.drafts.planets.selected='earth';});await p.locator('#planet-viewer canvas').waitFor();
  await p.locator('#planet-viewer canvas').evaluate(canvas=>canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await p.locator('.planet-portrait').waitFor();assert.match(await p.locator('.planet-portrait').getAttribute('alt'),/지구/);
  await writeFile(join(output,'context-loss.json'),JSON.stringify({samePlanet2D:true,selected:(await stored(p)).drafts.planets.selected}));
  console.log('PASS real WebGL context loss -> same-planet 2D');
}finally{await gpu.close();}
