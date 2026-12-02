import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {mkdir,writeFile} from 'node:fs/promises';
import {completedState} from './shot-fixture.mjs';
import {SAVE_KEY} from '../src/state.js';
import {planets,bodies} from '../src/data.js';
import {voiceLines} from '../src/voice-lines.js';
if(!process.env.PLAYWRIGHT_MODULE)throw Error('Set PLAYWRIGHT_MODULE to the installed Playwright index.mjs.');
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const base=process.env.TEST_URL||'http://127.0.0.1:5213',out=process.env.VOICE_QA_DIR||'.tmp/voice-qa';await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true}),page=await context.newPage(),errors=[],checks=[],heard=new Set();
page.setDefaultNavigationTimeout(60000);
await context.addInitScript(lines=>{
 const lineByPath=Object.fromEntries(lines.map(line=>[line.src,line.id]));
 window.qaVoices=[];window.qaAudioEvents=[];window.qaMaxVoices=0;
 // 배경음은 <audio>(src에 /bgm/) 하나다. 대사 동안 멈추지 않고 평소의 1/4로 0.2초에 걸쳐 줄인다(src/sound.js musicLevel·glide).
 window.qaBgm=()=>{const m=window.qaVoices.filter(a=>(a.src||'').includes('/bgm/')).at(-1);return m?{volume:m.volume,paused:m.paused}:null;};
 const Native=window.Audio;
 window.Audio=class extends Native{
  constructor(...args){
   super(...args);
   window.qaVoices.push(this);
   for(const type of ['playing','ended','error'])this.addEventListener(type,()=>{
    if((this.src||'').includes('/bgm/'))return;const id=lineByPath[new URL(this.src).pathname];
    if(id)window.qaAudioEvents.push({type,id,time:this.currentTime});
    const playing=window.qaVoices.filter(a=>!a.paused&&!a.ended&&a.src.includes('/voices/')).length;
    window.qaMaxVoices=Math.max(window.qaMaxVoices,playing);
   });
  }
 };
},voiceLines.map(({id,src})=>({id,src})));
page.on('pageerror',e=>errors.push(e.message));
async function seed(scene,count=5,edit=()=>{}){
 const s=completedState(count);s.scene=scene;s.resume=scene;s.started=true;s.intro=true;Object.assign(s.settings,{muted:false,sfx:true,bgm:true,reducedMotion:true,adminUnlock:false});edit(s);if(s.core.restored){s.core.connections={1:1,2:2,3:3,4:4,5:5};s.core.angle=180;}
 await page.goto(base);await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[SAVE_KEY,s]);await page.reload();await page.locator('main').waitFor();await page.evaluate(()=>document.fonts.ready);
 if(scene==='map')await page.locator('#world-loading').waitFor({state:'detached',timeout:90000});
 await page.mouse.click(1,1);
}
const click=a=>page.locator(`[data-action="${a}"]`).first().click();
async function listen(id){
 const line=voiceLines.find(x=>x.id===id),control=page.locator(`[data-voice-id="${id}"]`);
 // 안내 목소리는 설정 창의 버튼 하나(대사 글을 화면에 쓰지 않음, welcome-voice.js). 재생·끝·덕킹만 본다.
 if(id==='welcome'){assert.match(await page.locator('.settings-welcome-voice button').textContent(),/안내 목소리/);}
 else{await control.waitFor();assert.ok((await page.locator('body').textContent()).includes(line.text),'visible text matches '+id);}
 if(id!=='welcome'&&await control.getAttribute('data-state')==='error'){await control.locator('button').click();checks.push(id+' replay button recovered an unavailable autoplay attempt');}
 await page.waitForFunction(id=>window.qaAudioEvents.some(e=>e.id===id&&e.type==='playing'),id,{timeout:20000});
 // 평소 크기 = 설정 배경음 크기 × 1.2(최대 1). 대사 중에는 그 1/4, 멈추지 않는다.
 const normal=await page.evaluate(key=>Math.min(1,(JSON.parse(localStorage.getItem(key)).settings.bgmVolume??25)/100*1.2),SAVE_KEY),low=normal*.25;
 await page.waitForFunction(low=>{const b=window.qaBgm();return b&&!b.paused&&Math.abs(b.volume-low)<.002;},low,{timeout:3000}).catch(async()=>{throw Error(`BGM not ducked to 1/4 for ${id}: ${JSON.stringify(await page.evaluate(()=>window.qaBgm()))} want ${low}`);});
 await page.waitForFunction(id=>window.qaAudioEvents.some(e=>e.id===id&&e.type==='ended'),id,{timeout:22000});
 // 끝나면 줄인 크기에서 다시 올라간다(다음 대사가 바로 이어지면 다시 줄어들 수 있어 '올라간 적이 있는지'만 본다).
 await page.waitForFunction(low=>{const b=window.qaBgm();return b&&!b.paused&&b.volume>low+.002;},low,{timeout:4000}).catch(async()=>{throw Error(`BGM not restored after ${id}: ${JSON.stringify(await page.evaluate(()=>window.qaBgm()))}`);});
 assert.equal(await page.evaluate(()=>window.qaMaxVoices),1);heard.add(id);console.log('PASS',id);checks.push(id+' played to ended with matching text and BGM duck');
}
// 안내 목소리는 설정 창 안 버튼이다(홈 화면 말풍선에서 옮겨 옴).
const welcome=async()=>{await click('settings');await page.locator('.settings-welcome-voice button').click();};
try{
 await seed('home',0);await welcome();await listen('welcome');
 await seed('home',0,s=>{s.started=false;s.intro=false;});await click('new-start');await click('story-next-1-0');await listen('intro-fox');await click('story-next-2-0');await listen('intro-lumi');await click('story-done');
 await seed('map',0);await page.locator('#map-companion').click();await listen('map-1');await click('more-hint');await listen('map-2');await click('more-hint');await listen('map-3');await click('close-modal');
 for(const scene of Array.from({length:5},(_,i)=>[`s${i+1}a`,`s${i+1}b`]).flat()){
  await seed(scene);await click('hint');await click('more-hint');await listen('hint-'+scene);await click('close-modal');
 }
 await seed('s3a',2);await page.locator(`#planet-feature [data-learning="feature-${planets.findIndex(x=>x.id!=='mercury')}"]`).click();await listen('retry-planet');
 await seed('s4b',3,s=>{s.drafts.classification.answers={};});await page.locator(`[data-learning="kind-${bodies[0].kind==='star'?'planet':'star'}"]`).click();await page.locator('[data-learning="reason-bright"]').click();await listen('retry-light');
 // 2026-12-01: 같은 천체에서 두 번째로 틀리면 도움말이 다음 단계(음성 없는 「관측 기록」 안내)로 바뀐다. 이름표만 맞고 근거가 겉모습인 첫 오답은 새로 열어 확인한다.
 await seed('s4b',3,s=>{s.drafts.classification.answers={};});await page.locator(`[data-learning="kind-${bodies[0].kind}"]`).click();await page.locator('[data-learning="reason-bright"]').click();await listen('retry-half');
 for(let n=1;n<=5;n++){await seed(`s${n}b`,n,s=>{delete s.evidence[n];});await click('complete');await listen('reward-'+n);await click('close-modal');}
 // 연구 키트 버튼은 지도 화면 오른쪽 위에만 있다(2026-11-22 첫 화면 정리 뒤).
 for(const [id,count,restored] of [['kit-progress',0,false],['kit-ready',5,false],['kit-restored',5,true]]){await seed('map',count,s=>{s.core.restored=restored;});await click('kit');await listen(id);await click('close-modal');}
 await seed('core',5,s=>{s.core.restored=false;s.core.reportSeen=false;});await listen('report');await click('close-modal');
 await seed('results',5,s=>{s.core.restored=true;});await click('movie');for(let i=0;i<4;i++)await page.locator('#movie-skip').click();await listen('ending');await click('close-modal');
 // voice-lines.js에는 이 검사가 부르지 않는 대사(task-*, villain-*, 개념영상 자막 등)가 늘었다. 여기서는 부른 대사가 모두 실제 대사 목록에 있고 끝까지 재생됐는지만 본다.
 assert.ok(heard.size>=29&&[...heard].every(id=>voiceLines.some(x=>x.id===id)),'heard lines '+[...heard].join(','));
 // A welcome line and dialog cannot overlap; Escape and failed-media recovery stay usable.
 await seed('map',0);await welcome();await page.waitForFunction(()=>window.qaAudioEvents.some(e=>e.id==='welcome'&&e.type==='playing'));await page.locator('.settings-shortcuts summary').click();await page.locator('dialog[open] .settings-shortcuts [data-action="kit"]').click();await page.waitForFunction(()=>window.qaAudioEvents.some(e=>e.id==='kit-progress'&&e.type==='playing'));assert.equal(await page.evaluate(()=>window.qaMaxVoices),1);await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.qaVoices.some(a=>!a.paused&&!a.ended&&a.src.includes('/voices/'))),false);
 // 대사 파일은 el- 접두어가 붙는다(voice-lines.js src).
 await page.route('**/voices/el-map-1.mp3',route=>route.abort());await seed('map',0);await page.locator('#map-companion').click();await page.locator('[data-voice-id="map-1"][data-state="error"]').waitFor();assert.match(await page.locator('[data-voice-id="map-1"]').textContent(),/글을 읽고 계속/);await click('more-hint');await page.waitForFunction(()=>window.qaAudioEvents.some(e=>e.id==='map-2'&&e.type==='playing'));await click('close-modal');await page.unroute('**/voices/el-map-1.mp3');
 checks.push('welcome-to-dialog overlap, Escape stop, failed media text fallback and next hint recovery');
 // Replay replacement, close, mute and hidden-page cancellation.
 await seed('map',5);await click('kit');await page.waitForTimeout(150);for(let i=0;i<6;i++)await page.locator('[data-voice-id] button').click();await click('close-modal');assert.equal(await page.evaluate(()=>window.qaVoices.some(a=>!a.paused&&!a.ended&&a.src.includes('/voices/'))),false);
 await click('sound');await click('kit');assert.equal(await page.evaluate(()=>window.qaVoices.some(a=>!a.paused&&!a.ended&&a.src.includes('/voices/'))),false);await page.locator('[data-voice-id] button').click();assert.match(await page.locator('[data-voice-id]').textContent(),/소리를 켜면/);await click('close-modal');
 await click('sound');await click('kit');await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await page.evaluate(()=>window.qaVoices.some(a=>!a.paused&&!a.ended&&a.src.includes('/voices/'))),false);await page.evaluate(()=>{delete document.hidden;});
 checks.push('rapid replay, dialog close, mute and hidden page stop active narration');
 for(const [width,height] of [[1280,800],[1920,1080],[915,412],[360,740]]){
  await page.setViewportSize({width,height});await seed('s3a',2);await page.locator(`#planet-feature [data-learning="feature-${planets.findIndex(x=>x.id!=='mercury')}"]`).click();
  for(const kind of ['feedback','hint']){
   if(kind==='hint'){await click('hint');await click('more-hint');}
   // 특징 고르기는 select에서 버튼 묶음(#planet-feature [data-learning=feature-N])으로 바뀌었다.
   const issues=await page.locator(kind==='hint'?'dialog[open] .npc-dialogue-voice button':'.activity-footer button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {outside:r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight,covered:!top||!(top===n||n.contains(top))};}).filter(x=>x.outside||x.covered));assert.deepEqual(issues,[],`${width} ${kind} controls`);
   await page.screenshot({path:`${out}/${kind}-${width}.png`});
  }
 }
 assert.deepEqual(errors,[]);await writeFile(out+'/result.json',JSON.stringify({lines:heard.size,checks,errors,scope:'fixture-based line connections and actual playback, not a full learning completion or human listening assessment'},null,2));console.log(JSON.stringify({lines:heard.size,checks,errors},null,2));
}catch(error){await page.screenshot({path:out+'/failure.png'});await writeFile(out+'/failure.json',JSON.stringify({heard:[...heard],checks,errors,error:String(error)},null,2));throw error;}finally{await browser.close();}
