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
const errors=[],checks=[],heard=new Set();
// 대사 28줄을 끝까지 들으면 3분이 넘는다. 서로 이어지지 않는 묶음은 창을 따로 열어 함께 돌린다.
async function session(name,run){
 const context=await browser.newContext({viewport:{width:1280,height:800},hasTouch:true}),page=await context.newPage();let line='';
 page.setDefaultNavigationTimeout(60000);
 await context.addInitScript(lines=>{
  const lineByPath=Object.fromEntries(lines.map(line=>[line.src,line.id]));
  window.qaVoices=[];window.qaAudioEvents=[];window.qaMaxVoices=0;
  // 배경음은 <audio>(src에 /bgm/) 하나고, 크기는 volume이 아니라 이어 붙인 GainNode로 바꾼다(src/media-gain.js).
  const gains=new WeakMap(),nativeSource=AudioContext.prototype.createMediaElementSource;
  AudioContext.prototype.createMediaElementSource=function(el){const source=nativeSource.call(this,el),connect=source.connect;source.connect=(to,...rest)=>{if(to instanceof GainNode)gains.set(el,to.gain);return connect.call(source,to,...rest);};return source;};
  window.qaBgm=()=>{const m=window.qaVoices.filter(a=>(a.src||'').includes('/bgm/')).at(-1);return m?{level:gains.get(m)?.value??m.volume,paused:m.paused}:null;};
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
 page.on('pageerror',e=>errors.push(`${name}: ${e.message}`));
 async function seed(scene,count=5,edit=()=>{}){
  const s=completedState(count);s.scene=scene;s.resume=scene;s.started=true;s.intro=true;Object.assign(s.settings,{muted:false,sfx:true,bgm:true,reducedMotion:true,adminUnlock:false});edit(s);if(s.core.restored){s.core.connections={1:1,2:2,3:3,4:4,5:5};s.core.angle=180;}
  await page.goto(base);await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[SAVE_KEY,s]);await page.reload();await page.locator('main').waitFor();await page.evaluate(()=>document.fonts.ready);
  if(scene==='map')await page.locator('#world-loading').waitFor({state:'detached',timeout:90000});
  await page.mouse.click(1,1);
 }
 const click=a=>page.locator(`[data-action="${a}"]`).first().click();
 // 배경음이 above보다 크고 더 변하지 않을 때의 크기.
 async function bgmLevel(above,why){
  await page.evaluate(()=>{window.qaLast=null;});
  const level=await page.waitForFunction(above=>{const b=window.qaBgm(),last=window.qaLast;window.qaLast=b&&!b.paused&&b.level>above+.002?b.level:null;return last!==null&&window.qaLast===last&&last;},above,{polling:150,timeout:5000}).catch(async()=>{throw Error(`${why}: ${JSON.stringify(await page.evaluate(()=>window.qaBgm()))}`);});
  return level.jsonValue();
 }
 async function listen(id){
  line=id;const control=page.locator(`[data-voice-id="${id}"]`);
  // 안내 목소리는 설정 창의 버튼 하나(대사 글을 화면에 쓰지 않음, welcome-voice.js). 재생·끝·덕킹만 본다.
  if(id==='welcome'){assert.match(await page.locator('.settings-welcome-voice button').textContent(),/안내 목소리/);}
  else{await control.waitFor();assert.ok((await page.locator('body').textContent()).includes(voiceLines.find(x=>x.id===id).text),'visible text matches '+id);}
  if(id!=='welcome'&&await control.getAttribute('data-state')==='error'){await control.locator('button').click();checks.push(id+' replay button recovered an unavailable autoplay attempt');}
  await page.waitForFunction(id=>window.qaAudioEvents.some(e=>e.id===id&&e.type==='playing'),id,{timeout:20000});
  // 대사 중 배경음은 멈추지 않고 평소의 0.8배로 줄었다가(src/sound.js musicLevel), 끝나면 돌아온다.
  const low=await bgmLevel(0,`BGM stopped during ${id}`);
  await page.waitForFunction(id=>window.qaAudioEvents.some(e=>e.id===id&&e.type==='ended'),id,{timeout:22000});
  const normal=await bgmLevel(low,`BGM not restored after ${id}`);
  assert.ok(Math.abs(low/normal-.8)<.02,`BGM ducked to ${(low/normal).toFixed(2)} of normal during ${id}, want 0.8`);
  assert.equal(await page.evaluate(()=>window.qaMaxVoices),1);heard.add(id);console.log('PASS',id);checks.push(id+' played to ended with matching text and BGM duck');line='';
 }
 // 안내 목소리는 설정 창 안 버튼이다(홈 화면 말풍선에서 옮겨 옴).
 const welcome=async()=>{await click('settings');await page.locator('.settings-welcome-voice button').click();};
 const speaking=()=>page.evaluate(()=>window.qaVoices.some(a=>!a.paused&&!a.ended&&a.src.includes('/voices/')));
 try{await run({page,seed,click,listen,welcome,speaking});}
 catch(error){await page.screenshot({path:`${out}/failure-${name}.png`}).catch(()=>{});throw Error(`${name}${line&&' '+line}: ${error.message}`);}
 finally{await context.close();}
}
const wrongFeature=`#planet-feature [data-learning="feature-${planets.findIndex(x=>x.id!=='mercury')}"]`;
const hints=scenes=>async({seed,click,listen})=>{for(const scene of scenes){await seed(scene);await click('hint');await click('more-hint');await listen('hint-'+scene);await click('close-modal');}};
const results=await Promise.allSettled([
 session('start',async({seed,click,listen,welcome})=>{
  await seed('home',0);await welcome();await listen('welcome');
  await seed('home',0,s=>{s.started=false;s.intro=false;});await click('new-start');await click('story-next-1-0');await listen('intro-fox');await click('story-next-2-0');await listen('intro-lumi');await click('story-done');
 }),
 session('map-retry',async({page,seed,click,listen})=>{
  await seed('map',0);await page.locator('#map-companion').click();await listen('map-1');await click('more-hint');await listen('map-2');await click('more-hint');await listen('map-3');await click('close-modal');
  await seed('s3a',2);await page.locator(wrongFeature).click();await listen('retry-planet');
  // 이름표 없는 행성: 특징이 모자랄 때와 틀렸을 때 다른 말이 나온다(12-25). 2D 그림에서 눌러 찾는다.
  await seed('s3a',2,s=>{const {mercury,venus,earth}=s.drafts.planets.records;s.drafts.planets.records={mercury,venus,earth};s.drafts.planets.selected='mars';});
  for(const a of ['toggle-three','clear-cloud','find-1','name-mars'])await page.locator(`[data-learning="${a}"]`).click();await listen('s3a-more');
  for(const a of ['find-0','name-earth'])await page.locator(`[data-learning="${a}"]`).click();await listen('s3a-mismatch');
  // 분류판: 두 번째로 틀리면 가림판을 다시 끼워 보자는 음성이 나온다(12-25).
  await seed('s4b',3,s=>{s.drafts.classification.answers={};});for(const id of ['venus','mars']){await page.locator(`[data-learning="sortpick-${id}"]`).click();await page.locator('[data-learning="sortbin-star"]').click();}await listen('retry-light');
 }),
 session('hint-1',hints(['s1a','s1b','s2a','s2b','s3a'])),
 session('hint-2',hints(['s3b','s4a','s4b','s5a','s5b'])),
 // 2장은 달빛 길까지 끝낸 기록이어야 완성 단추가 나온다.
 session('reward',async({seed,click,listen})=>{for(let n=1;n<=5;n++){await seed(`s${n}b`,n,s=>{delete s.evidence[n];(s.bonus||={}).path='done';});await click('complete');await listen('reward-'+n);await click('close-modal');}}),
 session('kit-ending',async({page,seed,click,listen})=>{
  // 연구 키트 버튼은 지도 화면 오른쪽 위에만 있다(2026-11-22 첫 화면 정리 뒤).
  for(const [id,count,restored] of [['kit-progress',0,false],['kit-ready',5,false],['kit-restored',5,true]]){await seed('map',count,s=>{s.core.restored=restored;});await click('kit');await listen(id);await click('close-modal');}
  await seed('core',5,s=>{s.core.restored=false;s.core.reportSeen=false;});await listen('report');await click('close-modal');
  await seed('results',5,s=>{s.core.restored=true;});await click('movie');for(let i=0;i<4;i++)await page.locator('#movie-skip').click();await listen('ending');await click('close-modal');
 }),
 session('stop',async({page,seed,click,welcome,speaking})=>{
  // A welcome line and dialog cannot overlap; Escape and failed-media recovery stay usable.
  await seed('map',0);await welcome();await page.waitForFunction(()=>window.qaAudioEvents.some(e=>e.id==='welcome'&&e.type==='playing'));await page.locator('.settings-shortcuts summary').click();await page.locator('dialog[open] .settings-shortcuts [data-action="kit"]').click();await page.waitForFunction(()=>window.qaAudioEvents.some(e=>e.id==='kit-progress'&&e.type==='playing'));assert.equal(await page.evaluate(()=>window.qaMaxVoices),1);await page.keyboard.press('Escape');assert.equal(await speaking(),false);
  // 대사 파일은 el- 접두어가 붙는다(voice-lines.js src).
  await page.route('**/voices/el-map-1.mp3',route=>route.abort());await seed('map',0);await page.locator('#map-companion').click();await page.locator('[data-voice-id="map-1"][data-state="error"]').waitFor();assert.match(await page.locator('[data-voice-id="map-1"]').textContent(),/글을 읽고 계속/);await click('more-hint');await page.waitForFunction(()=>window.qaAudioEvents.some(e=>e.id==='map-2'&&e.type==='playing'));await click('close-modal');await page.unroute('**/voices/el-map-1.mp3');
  checks.push('welcome-to-dialog overlap, Escape stop, failed media text fallback and next hint recovery');
  // Replay replacement, close, mute and hidden-page cancellation.
  await seed('map',5);await click('kit');await page.waitForTimeout(150);for(let i=0;i<6;i++)await page.locator('[data-voice-id] button').click();await click('close-modal');assert.equal(await speaking(),false);
  await click('sound');await click('kit');assert.equal(await speaking(),false);await page.locator('[data-voice-id] button').click();assert.match(await page.locator('[data-voice-id]').textContent(),/소리를 켜면/);await click('close-modal');
  await click('sound');await click('kit');await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await speaking(),false);await page.evaluate(()=>{delete document.hidden;});
  checks.push('rapid replay, dialog close, mute and hidden page stop active narration');
 }),
 session('controls',async({page,seed,click})=>{
  for(const [width,height] of [[1280,800],[1920,1080],[915,412],[360,740]]){
   await page.setViewportSize({width,height});await seed('s3a',2);await page.locator(wrongFeature).click();
   for(const kind of ['feedback','hint']){
    if(kind==='hint'){await click('hint');await click('more-hint');}
    // 특징 고르기는 select에서 버튼 묶음(#planet-feature [data-learning=feature-N])으로 바뀌었다.
    const issues=await page.locator(kind==='hint'?'dialog[open] .npc-dialogue-voice button':'.activity-footer button').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect(),top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {outside:r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight,covered:!top||!(top===n||n.contains(top))};}).filter(x=>x.outside||x.covered));assert.deepEqual(issues,[],`${width} ${kind} controls`);
    await page.screenshot({path:`${out}/${kind}-${width}.png`});
   }
  }
  checks.push('voice and activity buttons stay on screen and uncovered at four sizes');
 }),
]);
const failed=results.flatMap(result=>result.status==='rejected'?[result.reason.message]:[]);
// voice-lines.js에는 이 검사가 부르지 않는 대사(task-*, villain-*, 개념영상 자막 등)도 있다. 여기서 부르는 30줄이 모두 끝까지 나왔는지 본다.
if(!failed.length&&heard.size!==30)failed.push(`heard ${heard.size} of 30 lines: ${[...heard].join(', ')}`);
const report={lines:heard.size,checks,errors,failed,scope:'fixture-based line connections and actual playback, not a full learning completion or human listening assessment'};
await writeFile(out+'/result.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
// 크롬이 닫히기를 기다리지 않는다. 크롬이 켜고 20초쯤 뒤에 띄우는 업데이트 프로그램이 출력 통로를 쥐고 있으면 browser.close()가 몇 분씩 안 끝난다(2026-12-24). 크롬은 나갈 때 Playwright가 끈다.
process.exit(failed.length||errors.length?1:0);
