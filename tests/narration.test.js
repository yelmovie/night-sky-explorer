import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createNarration } from '../src/narration.js';
import { voiceLines, voiceForText } from '../src/voice-lines.js';
import { bodies } from '../src/data.js';
import { sortFeedback } from '../src/learning-flow.js';
function fixture(firstPlay) {
 const doc=new EventTarget(),page=new EventTarget();doc.hidden=false;
 let muted=false;const audios=[],duck=[];
 class FakeAudio extends EventTarget { play(){this.playing=true;return this.pending||Promise.resolve();} pause(){this.playing=false;} removeAttribute(){this.src='';} load(){} }
 const player=createNarration({doc,page,isMuted:()=>muted,duck:value=>duck.push(value),makeAudio:()=>{const a=new FakeAudio();if(!audios.length&&firstPlay)a.pending=firstPlay;audios.push(a);return a;}});
 return {player,doc,page,audios,duck,setMuted:value=>muted=value};
}
test('새 대사는 이전 음성을 멈추고 끝나면 배경음 억제를 해제한다', async()=>{
 const f=fixture();await f.player.play('intro-fox');assert.equal(f.audios[0].playing,true);assert.equal(f.duck.at(-1),true);
 await f.player.play('intro-lumi');assert.equal(f.audios[0].playing,false);assert.equal(f.audios[1].playing,true);
 f.audios[1].dispatchEvent(new Event('ended'));assert.equal(f.player.state.status,'idle');assert.equal(f.duck.at(-1),false);f.player.dispose();
});
test('음소거·숨긴 탭·화면 이동은 재생을 중단하고 새 재생도 막는다',async()=>{
 const f=fixture();f.setMuted(true);assert.equal(await f.player.play('map-1'),false);assert.equal(f.audios.length,0);
 f.setMuted(false);await f.player.play('map-1');f.doc.hidden=true;f.doc.dispatchEvent(new Event('visibilitychange'));assert.equal(f.audios[0].playing,false);assert.equal(await f.player.play('map-2'),false);
 f.doc.hidden=false;await f.player.play('map-2');f.setMuted(true);f.doc.dispatchEvent(new Event('change'));assert.equal(f.audios.at(-1).playing,false);
 f.setMuted(false);await f.player.play('map-3');f.page.dispatchEvent(new Event('pagehide'));assert.equal(f.audios.at(-1).playing,false);f.player.dispose();
});
test('늦은 play 완료와 실패는 새 대사의 상태를 덮어쓰지 않는다',async()=>{
 let resolve;const f=fixture(new Promise(r=>resolve=r));const first=f.player.play('intro-fox');
 const old=f.audios[0];await f.player.play('intro-lumi');resolve();assert.equal(await first,false);
 old.dispatchEvent(new Event('error'));assert.equal(f.player.state.id,'intro-lumi');assert.equal(f.player.state.status,'playing');f.player.dispose();
});
test('자동재생 차단은 오류 상태로 돌아오고 글의 진행을 막지 않는다',async()=>{
 const f=fixture(Promise.reject(new Error('NotAllowedError')));assert.equal(await f.player.play('intro-fox'),false);assert.equal(f.player.state.status,'error');assert.equal(f.duck.at(-1),false);f.player.dispose();
});
test('초상 말하기 상태는 실제 재생 시작과 버퍼링·일시정지를 따른다', async()=>{
 let resolve;const f=fixture(new Promise(r=>resolve=r));const pending=f.player.play('intro-fox');
 assert.equal(f.player.state.status,'loading');resolve();await pending;
 assert.equal(f.player.state.status,'playing');
 f.audios[0].dispatchEvent(new Event('waiting'));assert.equal(f.player.state.status,'loading');
 f.audios[0].dispatchEvent(new Event('playing'));assert.equal(f.player.state.status,'playing');
 f.audios[0].dispatchEvent(new Event('pause'));assert.equal(f.player.state.status,'paused');
 f.player.stop();f.audios[0].dispatchEvent(new Event('playing'));assert.equal(f.player.state.status,'idle');f.player.dispose();
});
test('모든 대사 음성 파일의 출처·SHA와 화면 대사 카탈로그가 일치한다',()=>{
 const read=name=>JSON.parse(readFileSync(new URL('../docs/'+name,import.meta.url),'utf8'));
 const fill=read('VOICE-FILL-20261118.json');
 const local=read('VOICE-LOCAL-20261123.json').lines;
 const older=[...read('VOICE-PROVENANCE-20261110.json').lines,...read('VOICE-PROVENANCE-20261112.json').lines,...read('NPC-DIALOGUE-20261112.json').lines,...read('VOICE-PROVENANCE-20261117.json').lines];
 const filled=new Set(fill.lines.map(line=>line.key));
 // 2026-12-01: 글이 바뀌어 같은 목소리로 다시 만든 줄은 새 출처 기록으로 확인한다(예전 파일은 남아 있지만 쓰지 않는다).
 // 2026-12-11: 개념영상 대사 4줄을 다시 만들고 3편 두 줄은 파일을 맞바꿨다(VOICE-PROVENANCE-20261211).
 const v1211=read('VOICE-PROVENANCE-20261211.json');
 // 2026-12-24: 3편 끝 대사에서 모형 안내 문장을 잘라 냈고(lines), 달 모형 안내 대사는 없앴다(retired).
 const v1224=read('VOICE-PROVENANCE-20261224.json');
 // 2026-12-25: 고도화로 글이 바뀌거나 새로 생긴 대사.
 const v1225=read('VOICE-PROVENANCE-20261225.json');
 // 같은 줄을 다시 만들면 나중 기록이 앞 기록을 대신한다(12-11 4b 힌트 2).
 const renewed=[...new Map([...read('VOICE-PROVENANCE-20261201.json').lines,...v1211.lines,...v1211.swapped,...v1224.lines,...v1225.lines].map(line=>[line.id,line])).values()].filter(line=>!v1224.retired.some(x=>x.id===line.id));
 for(const line of renewed){const wired=voiceLines.find(x=>x.id===line.id);assert.equal(wired.text,line.text,line.id);assert.equal('public'+wired.src,line.file,line.id);assert.equal(createHash('sha256').update(readFileSync(new URL('../'+line.file,import.meta.url))).digest('hex'),line.sha256,line.id);}
 const isRenewed=id=>renewed.some(line=>line.id===id);
 assert.equal(voiceLines.length,new Set(voiceLines.map(line=>line.id)).size);
 // 기존 ElevenLabs 대사와 새 모형 안내의 각 출처 기록을 확인한다.
 for(const line of voiceLines){const extra=!isRenewed(line.id)&&local.find(x=>x.id===line.id);if(extra){assert.equal('public'+line.src,extra.file);assert.equal(line.text,extra.text);assert.equal(createHash('sha256').update(readFileSync(new URL('../'+extra.file,import.meta.url))).digest('hex'),extra.sha256);}else assert.match(line.src,/\/assets\/audio\/voices\/el-[\w-]+\.mp3$/,line.id);readFileSync(new URL('../public'+line.src,import.meta.url));}
 for(const line of fill.lines.filter(line=>!isRenewed(line.key))){
  const data=readFileSync(new URL('../'+line.file,import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),line.sha256,line.key);
  const wired=voiceLines.find(x=>x.id===line.key);assert.equal(wired.text,line.text,line.key);assert.equal('public'+wired.src,line.file,line.key);
 }
 for(const line of older.filter(line=>!filled.has(line.id)&&voiceLines.some(x=>x.id===line.id&&x.src==='/'+String(line.target).replace(/^public\//,'')))){
  const data=readFileSync(new URL('../'+line.target,import.meta.url));
  assert.equal(createHash('sha256').update(data).digest('hex'),line.sha256,line.id);
 }
 for(const line of voiceLines)assert.equal(voiceForText('안내자 '+line.text)?.id,line.id,line.id);
});

test('지도 악당 음성은 말풍선 글과 정확히 같은 글이다', async()=>{
 const { encounterStage } = await import('../src/map-encounter-theme.js');
 const said=new Set([0,1,2,3,4].flatMap(i=>{const s=encounterStage(i,i+1,'',{x:0,y:0});return [...s.lines,...s.hit,s.finish];}));
 const villain=voiceLines.filter(line=>line.id.startsWith('villain-'));
 assert.ok(villain.length>0);
 for(const line of villain){assert.ok(said.has(line.text),line.id);assert.equal(line.speaker,'별빛 가림이');}
});

// 소리 2차(2026-11-19): 지도 악당 대사가 나오는 중에 온 안내 음성은 끊지 않고 그 뒤로(최대 2초) 미룬다.
test('안내 음성은 재생 중인 악당 대사를 끊지 않고 끝난 뒤에 나온다', async () => {
 const f=fixture();const villain=voiceLines.find(line=>line.id.startsWith('villain-'));
 await f.player.play(villain.id);const v=f.audios[0];assert.equal(v.playing,true);
 f.player.stop({spareVillain:true});assert.equal(v.playing,true,'창이 열려도 악당 대사는 계속');
 const guide=f.player.play('intro-fox');await new Promise(r=>setTimeout(r,20));
 assert.equal(v.playing,true);assert.equal(f.audios.length,1,'안내 음성은 아직 시작하지 않음');
 v.dispatchEvent(new Event('ended'));assert.equal(await guide,true);assert.equal(f.audios[1].playing,true);
 // 기다리는 동안 창을 닫으면(일반 stop) 미뤄 둔 안내 음성은 나오지 않는다.
 await f.player.play(villain.id);const late=f.player.play('intro-lumi');f.player.stop();assert.equal(await late,false);
 f.player.dispose();
});
test('4b 되묻기: 앞 목소리를 먼저 거두고, 다시 그리면서 튼 목소리는 건드리지 않는다',()=>{
 const learning=readFileSync(new URL('../src/learning.js',import.meta.url),'utf8');
 const drop=learning.slice(learning.indexOf('function dropSort('),learning.indexOf('function choosePlanet('));
 assert.ok(drop.indexOf('ctx.onFeedback?.()')>0&&drop.indexOf('ctx.onFeedback?.()')<drop.indexOf('sound?.'),'효과음·판정보다 먼저 거둔다');
 assert.doesNotMatch(learning,/redraw\(\);ctx\.onFeedback/,'다시 그린 뒤에 부르면 방금 튼 목소리가 꺼진다');
 assert.equal(voiceForText(sortFeedback(bodies[0],'planet',false,2).text)?.id,'retry-light','되묻는 글에 이어진 녹음이 있다');
});
