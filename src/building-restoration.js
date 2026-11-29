// Same map-space compositing contract across the science maps; each facade is traced on its own terrain art.
const facades = [[1, [[100,242],[101,199],[108,178],[130,166],[144,160],[174,150],[184,156],[180,170],[159,184],[169,202],[181,212],[184,235],[169,257],[123,261]], [[113,224,7,14],[124,221,6,13],[163,224,6,14]], [147,188,'beam']],
  [2, [[213,91],[213,50],[218,31],[226,20],[242,22],[254,34],[275,35],[311,54],[318,79],[310,96],[276,107],[233,100]], [[220,58,9,16],[281,76,9,12],[303,73,7,14]], [233,39,'clock']],
  [3, [[552,87],[550,34],[571,26],[598,7],[623,11],[642,27],[655,37],[652,47],[630,52],[632,86],[615,99],[566,103]], [[564,74,8,14],[601,73,7,15],[614,70,7,16]], [605,34,'orbit']],
  [4, [[691,182],[704,168],[731,158],[785,158],[816,172],[827,191],[821,216],[795,234],[741,249],[710,241],[696,222]], [[708,209,8,12],[728,225,8,14],[795,213,8,12]], [763,191,'stars']],
  [5, [[619,347],[624,303],[637,289],[628,278],[642,267],[660,259],[676,269],[684,287],[688,317],[678,343],[661,355],[633,358]], [[632,323,7,15],[647,329,7,12],[672,319,7,13]], [654,285,'beam']],
  [0, [[329,239],[340,167],[363,155],[389,128],[405,109],[428,99],[451,102],[472,116],[485,144],[519,160],[538,184],[537,219],[512,250],[457,268],[382,258]], [[411,195,8,20],[426,192,8,21],[449,193,8,20],[494,208,9,19],[515,199,8,17]], [441,132,'core']]];
const meeting = [438,222,false];
const clamp01 = value => Math.min(1, Math.max(0, value));

function halo(ctx,x,y,r,color,opacity) {
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,`rgba(${color},${opacity})`);g.addColorStop(1,`rgba(${color},0)`);
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}

// Only a newly recorded clear passed from the activity flow animates. Restored art itself is derived from the save.
export function buildingReveal(reduced, ids=[]) {
  let start;
  return now => {
    start ??= now;
    const eased=clamp01((now-start-120)/1150);
    return id=>!reduced&&ids.includes(id)?1-(1-eased)**3:1;
  };
}
export function paintRestoredBuildings(ctx,{width,height,completed,progress=()=>1}) {
  const count=facades.reduce((n,[id])=>n+(completed(id)?progress(id):0),0);
  ctx.save();ctx.scale(width/850,height/478);
  let active=0;
  // 창문 사각형과 선 장식은 지형 그림과 어긋나 떠 보여서 뺐다(2026-11-30). 복구된 건물은 따뜻한 불빛 번짐으로만 표시한다.
  for(const [id,shape,,[x,y]] of facades){
    const on=completed(id),amount=on?progress(id):0;
    ctx.save();ctx.beginPath();shape.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.clip();
    const shade=ctx.createLinearGradient(x,y-64,x,y+70);
    shade.addColorStop(0,`rgba(21,44,56,${.26*(1-amount)})`);
    shade.addColorStop(1,`rgba(27,43,48,${.38*(1-amount)})`);
    ctx.fillStyle=shade;ctx.fillRect(0,0,850,478);
    if(amount>0){
      ctx.globalAlpha=amount;
      halo(ctx,x,y+14,86,'255,211,114',.36);halo(ctx,x,y+18,40,'255,202,100',.24);
    }
    ctx.restore();
    if(on&&amount<1){ctx.save();const glow=Math.sin(amount*Math.PI);halo(ctx,x,y,64,'255,220,137',.52*glow);ctx.restore();}
    if(on&&amount<1)active=Math.max(active,Math.sin(amount*Math.PI));
  }
  // Light gathers in the common square as records accumulate, even when animation is disabled.
  if(count>0)halo(ctx,meeting[0],meeting[1],count===facades.length?130:Math.max(1,16*count),'255,222,141',.024*count+active*.14);
  ctx.restore();
}
