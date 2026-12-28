import { pathToFileURL } from 'node:url';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { completedState } from './shot-fixture.mjs';
import { SAVE_KEY } from '../src/state.js';
const browser=await chromium.launch({executablePath:process.env.BROWSER_EXECUTABLE,headless:true});
const context=await browser.newContext(); const page=await context.newPage(); const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const base=process.env.TEST_URL||'http://127.0.0.1:5343';
const click=async a=>{const el=page.locator(`[data-action="${a}"]`).first(); if(a==='unlock') {const details=el.locator('xpath=ancestor::details'); for(const d of await details.all()) {if(await d.getAttribute('open')===null) await d.locator(':scope > summary').click();}} await el.click();};
const stored=()=>page.evaluate(k=>localStorage.getItem(k),SAVE_KEY);
await page.goto(base);
const s=completedState(1);s.scene='map';s.resume='map';
await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_KEY,s]);await page.reload();
const original=await stored();await click('settings');await click('unlock');await click('close-modal');await click('sound');
assert.equal(await stored(),original,'teacher toggles must not mutate student storage');
await page.reload();assert.equal(await page.locator('.preview-ribbon').count(),0);assert.equal(await stored(),original);
await click('settings');await click('unlock');await click('reset');assert.match(await page.locator('#toast').textContent(),/시연/);await click('unlock');await click('close-modal');
const foreign=await page.evaluate(k=>{let s=JSON.parse(localStorage.getItem(k));s.name='다른 탭의 기록';let raw=JSON.stringify(s);localStorage.setItem(k,raw);return raw},SAVE_KEY);
await click('sound');assert.equal(await stored(),foreign);await page.locator('#save-warning').waitFor();
assert.match(await page.locator('#save-warning').textContent(),/다른 창/);
await page.evaluate(k=>localStorage.setItem(k,'{broken'),SAVE_KEY);await page.reload();await click('sound');assert.equal(await stored(),'{broken');
// 12-26: 다시 도전을 한 번 더 해도 지난번에 고른 문장이 미리 눌려 있지 않다.
{const f=completedState(5);f.scene=f.resume='map';f.settings.reducedMotion=true;f.visited=[1,2,3,4,5];
await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_KEY,f]);await page.reload();
for(const time of [1,2]){
  await page.locator('.world-pin[data-site="2"]').click();await click('replay-2');
  for(const day of [3,7,10,13,17,21,25]){await page.locator(`[data-learning="seek-day-${day}"]:not([disabled])`).click();if(day===13)await page.locator('[data-learning="pick-cloud-none"]').click();}
  await page.locator('[data-learning="pick-change-wax-wane"]').waitFor();
  assert.equal(await page.locator('.sentence-chip[aria-pressed="true"]').count(),0,`replay ${time} starts with nothing chosen`);
  await page.locator('[data-learning="pick-change-wax-wane"]').click();await click('map');
}}
// 지난 관찰을 하루씩 더 살펴볼 때, 명시적으로 기록한 날만 추가한다.
{
  const f=completedState(2);
  f.scene=f.resume='s2a';f.settings.reducedMotion=true;
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_KEY,f]);
  await page.reload();
  await page.locator('[data-learning="day-4"]').click();
  assert.deepEqual(JSON.parse(await stored()).drafts.phases.captures,f.drafts.phases.captures,'browsing a day does not record it');
  await page.locator('#capture-phase').click();
  assert.equal(await page.locator('#capture-phase').isDisabled(),true);
  await page.reload();await page.locator('#capture-phase').waitFor();
  const saved=JSON.parse(await stored());
  assert.deepEqual([...saved.drafts.phases.captures].sort((a,b)=>a-b),[3,4,7,10,17,21,25]);
  assert.deepEqual(saved.evidence[2],f.evidence[2],'extra observations preserve the first completed lunar record');
  assert.equal(await page.locator('#capture-phase').isDisabled(),true);
}
await mkdir('.cache/series13',{recursive:true});
const sizes=[[1280,800],[1920,1080],[1024,768],[915,412],[830,515],[375,812]];
const measurements=[];
for(const [w,h] of sizes){await page.setViewportSize({width:w,height:h});for(const scene of ['map','s1a','s2b','s3a','s4b','s5b']){const f=completedState(5);f.scene=scene;f.resume=scene;await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[SAVE_KEY,f]);await page.reload();await page.waitForTimeout(350);const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);assert.equal(overflow,false,`${scene} ${w}x${h}`);measurements.push({scene,w,h,overflow});if(w===1280||w===915)await page.screenshot({path:`.cache/series13/${scene}-${w}x${h}.png`});}}
assert.deepEqual(errors,[]);await writeFile('.cache/series13/record-safety.json',JSON.stringify({checks:['teacher isolation','reload exit','teacher reset denied','conflict preserved','corrupt source preserved','moon replay clears picks','extra lunar observations preserve evidence'],measurements,errors},null,2));
await browser.close();console.log('PASS: teacher isolation, reset guard, conflict/corrupt original protection, 36 scene/viewports, zero page errors');
