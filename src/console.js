import {limit,rooms,clockText,pad} from './shift.js';
export const el=id=>document.getElementById(id);
export const cams=[...document.querySelectorAll('[data-cam]')];
export const say=(id,txt)=>{const e=el(id);if(e.textContent!==txt)e.textContent=txt};
const layers={};
let shot='',portrait=false;
export async function loadPlates(pack){
  const grain=document.createElement('canvas');grain.width=grain.height=192;
  const ctx=grain.getContext('2d'),result=ctx.createImageData(192,192);
  for(let i=0;i<result.data.length;i+=4){
    const v=255*Math.random();result.data.set([v,v,v,255],i);
  }
  ctx.putImageData(result,0,0);
  el('dust').style.backgroundImage=el('snow').style.backgroundImage='url('+grain.toDataURL()+')';
  await Promise.all(['corridor','booth','dawn'].map(async k=>{
    const a=layers[k]=new Image();a.alt='';a.src=pack[k];a.hidden=true;
    a.style.cssText='position:absolute;inset:0;width:100%;height:100%';
    el('plate').append(a);await a.decode();
  }));
}
export function arrange(){
  const w=innerWidth,h=innerHeight,mode=document.body.dataset.screen;
  portrait=matchMedia('(max-aspect-ratio:1/1),(max-width:740px) and (min-height:581px)').matches;

  const game=['play','scare','handoff','film'].includes(mode),height=game?h:Math.max(h,Math.min(w*.5625,h*1.25));
  const width=game?w:Math.max(height*16/9,w);
  Object.assign(el('world').style,{width:width+'px',height:height+'px'});
}
export function view(screen,g){
 document.body.dataset.screen=screen;
 el('startup').hidden=screen!=='boot';el('titlePage').hidden=screen!=='title';el('live').hidden=screen!=='play';
 el('handoff').hidden=screen!=='handoff';el('film').hidden=screen!=='film';
 el('utilities').hidden=!['play','title','handoff','film'].includes(screen);el('pauseBtn').hidden=screen!=='play';
 document.body.classList.remove('feed','signalOut');
 if(shot)layers[shot].hidden=true;
 shot=screen==='title'?'corridor':screen==='won'?'dawn':screen==='lost'?'booth':'';
 if(shot)layers[shot].hidden=false;
 for(const id of ['blackout','flare','snow'])el(id).style.opacity=0;
 document.body.removeAttribute('data-print');
 arrange()
}
const soundMarks={
 pipe:['pipeSound','管道里传来刮擦声'],grate:['grateSound','金属格栅正在晃动'],ceramic:['vessel','瓷器轻响'],
 inside:['chairSound','身后的椅子响了'],belt:['belt','滚轴正在转动']
};
export function drawGame(g,calm,visualAudio){
 const up=g.monitor,shut=g.out||!!g.intruder,screen=g.lift>.96;
 document.body.classList.toggle('feed',screen);
 document.body.classList.toggle('signalOut',screen&&g.lostSignal);
 say('rec',g.lostSignal?'LOSS':'REC');
 el('display').hidden=!up||shut;el('office').hidden=up||shut;
 el('display').style.opacity=limit((g.lift-.8)*5);
 el('office').style.opacity=limit(1-3*g.lift);
 el('flip').hidden=shut;el('resetLook').hidden=Math.abs(g.look)<.08&&Math.abs(g.tilt)<.08;
 el('flip').querySelector('span').textContent=up?'放下监控':'查看监控';
 say('code','CAM '+pad(g.cam+1));say('location',rooms[g.cam]);say('nightId',g.spec.name);say('now',clockText(g.time));
 el('elapsed').style.width=(100*g.time/360)+'%';say('power',Math.ceil(g.power)+'%');
 el('battery').classList.toggle('low',g.power<18||g.cableFault||g.strained);el('cells').firstElementChild.style.width=g.power+'%';
 el('amps').lastElementChild.textContent='▰'.repeat(shut?0:Math.ceil(g.draw/.54));
 el('amps').classList.toggle('hot',g.draw>2);
 el('fault').hidden=!g.trip;
 el('map').classList.toggle('west',g.closed[0]>.9);
 el('map').classList.toggle('east',g.closed[1]>.9);
 cams[6].classList.toggle('fault',g.trip);
 const {egg,sealedSide,sealLeft}=g.visitors;
 const cue=g.soundCue,mark=soundMarks[cue];
 const service=el('service'),map=el('map');
 service.hidden=shut||!visualAudio||!mark;
 if(!service.hidden&&service.dataset.cue!==cue){
  service.dataset.cue=cue;
  service.querySelector('use').setAttribute('href','#'+mark[0]);
  service.setAttribute('aria-label',mark[1]);
 }
 map.classList.toggle('rattle',!shut&&(cue==='pipe'||cue==='grate'));
 map.classList.toggle('sealW',sealedSide===1);
 map.classList.toggle('sealE',sealedSide===2);
 map.classList.toggle('hasDuct',g.level>0);
 map.classList.toggle('hasBelt',g.level>=2);
 map.classList.toggle('convey',!shut&&(egg.phase==='belt'||egg.phase==='reverse'));
 map.classList.toggle('reversing',egg.phase==='reverse');
 const relay=g.cam===6,belt=g.cam===8&&g.level>=2,vent=g.cam>=9&&g.level>0;
 const pa=g.cam<=2;
 el('bell').disabled=!(g.canRing||g.canReset||g.canReverse||g.canSeal);
 el('bell').classList.toggle('active',g.canReverse);
 say('radio',vent?'管道联锁':belt?'送件控制器':relay?'备用配电箱':pa?'馆内广播':'');
 el('bell').hidden=!(belt||relay||vent||pa);
 el('bell').querySelector('span').textContent=vent?(g.cam===9?'封西管':'封东管'):
  belt?'反转传送带':relay?'电路复位':['展厅鸣钟','西廊广播','东廊广播'][g.cam]||'';
 el('bell').querySelector('use').setAttribute('href',vent?'#grateSound':belt?'#belt':relay?'#bolt':'#sound');
 let status='';
 if(g.lostSignal)status='信号中断 · 07 复位';
 else if(vent)status=sealLeft>0?(sealedSide===1?'西':'东')+'管锁定 '+Math.ceil(sealLeft)+' s':g.power>1?'联锁 8 s　−1%':'电量不足';
 else if(belt)status=g.canReverse?'反转　−1%':egg.phase==='reverse'?'正在退回':egg.phase==='belt'?'电量不足':'待机';
 else if(relay)status=g.trip?'漏电 · 请复位':'线路正常';
 else if(pa){
  status=g.airtime>0?'播送中 · '+pad(g.broadcast+1):g.charge===0?'广播已用尽':g.cool>0?'冷却 '+Math.ceil(g.cool)+' s':
   g.power<=3?'电量不足':!g.canRing?'占线':'剩 '+g.charge+' 次　−3%';
 }
 say('count',status);
 const h=g.handover,transfer=!!h?.active&&!shut;
 const linked=transfer&&h.ready;
 const monitorLight=transfer?(linked?'✓':h.lamp?'06':'04'):!shut&&g.byGlass&&g.level===0?'06':'';
 const signal=el('interlock');
 signal.hidden=!transfer;
 if(transfer){
  signal.classList.toggle('linked',linked);
  signal.classList.toggle('last',!linked&&h.left<3);
  say('linkLamp',linked?'✓  '+(h.actual===1?'西  W':'E  东'):h.lamp?'06　联锁':'04　交班');
  say('linkTime',linked?'已接通':Math.ceil(h.left)+' s');
  el('linkMeter').style.width=(100*(linked?1:g.viewing(5)&&h.lamp?h.sync:h.left/h.limit))+'%';
 }
 say('pilot',monitorLight);
 el('pilot').hidden=up||transfer||!monitorLight||!el('resetLook').hidden;
 cams[3].classList.toggle('calling',transfer&&!h.lamp);
 cams[5].classList.toggle('calling',transfer?h.lamp&&!linked:!!monitorLight);
 el('amps').classList.toggle('stall',g.overheated);
 el('amps').classList.toggle('assist',g.assisting);
 if(transfer&&g.cam===5){
  say('radio','门闩联锁');
  say('count',linked?'已接通':h.lamp?'正在接通':'等待门闩');
 }
 for(let i=1;i<=2;i++){
   const a=el('gate'+i);
   const near=visualAudio&&g.mode==='door'&&g.side===i&&!g.door[i-1];
   a.classList.toggle('listen',near);
   a.classList.toggle('auxiliary',g.auxiliaryGate===i);
   map.classList.toggle(i===1?'listenW':'listenE',near);
   a.setAttribute('aria-pressed',String(g.door[i-1]));
   a.querySelector('span').textContent=(i===1?'西':'东')+'闸'+(g.door[i-1]?' · 关':'');
 }
 cams.forEach((c,i)=>{
  c.setAttribute('aria-pressed',String(g.cam===i));
  c.classList.toggle('offline',g.trip&&g.faultCam===i);
  c.classList.toggle('speaking',g.airtime>0&&g.broadcast===i);
 });
 // Reserve interference for actual signal changes. Keep the grate and conveyor legible.
 el('snow').style.opacity=screen&&g.lostSignal?(calm?.085:.23):
  (calm?.022:.14)*limit(g.static*6)+(screen?(calm?.002:.008)+g.cut*(calm?.04:.22):0);
 el('blackout').style.opacity=g.out?.84:g.cut*(screen?1:g.byGlass||g.pending?.node==='window'?(calm?.12:.67):0);
 el('flare').style.opacity=calm?0:.072*limit(g.shake*3)
}
export function drawScare(t,calm){
 el('snow').style.opacity=calm?.04:Math.max(0,.36-t)*.84+.08;
 el('blackout').style.opacity=limit((t-1.06)*2.8);
 el('flare').style.opacity=calm?0:.085*limit(1-Math.abs(t-.43)*13)
}
