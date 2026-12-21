import {limit,rooms,clockText} from './shift.js';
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

  const game=mode==='play'||mode==='scare',height=game?h:Math.max(h,Math.min(w*.5625,h*1.25));
  const width=game?w:Math.max(height*16/9,w);
  Object.assign(el('world').style,{width:width+'px',height:height+'px'});
}
export function view(screen,g){
 document.body.dataset.screen=screen;
 el('startup').hidden=screen!=='boot';el('titlePage').hidden=screen!=='title';el('live').hidden=screen!=='play';
 el('utilities').hidden=!['play','title'].includes(screen);el('pauseBtn').hidden=screen!=='play';
 document.body.classList.remove('feed');
 if(shot)layers[shot].hidden=true;
 shot=screen==='title'?'corridor':screen==='won'?'dawn':screen==='lost'?'booth':'';
 if(shot)layers[shot].hidden=false;
 for(const id of ['blackout','flare','snow'])el(id).style.opacity=0;
 arrange()
}
export function drawGame(g,calm){
 const up=g.monitor,shut=g.out,screen=g.lift>.96;
 document.body.classList.toggle('feed',screen);
 el('display').hidden=!up||shut;el('office').hidden=up||shut;
 el('display').style.opacity=limit((g.lift-.8)*5);
 el('office').style.opacity=limit(1-3*g.lift);
 el('flip').hidden=shut;el('resetLook').hidden=Math.abs(g.look)<.08&&Math.abs(g.tilt)<.08;
 el('flip').querySelector('span').textContent=up?'放下监控':'查看监控';
 say('code','CAM 0'+(1+g.cam));say('location',rooms[g.cam]);say('nightId',g.spec.name);say('now',clockText(g.time));
 el('elapsed').style.width=(100*g.time/360)+'%';say('power',Math.ceil(g.power)+'%');
 el('battery').classList.toggle('low',g.power<18);el('cells').firstElementChild.style.width=g.power+'%';
 el('amps').lastElementChild.textContent='▰'.repeat(shut?0:Math.ceil(g.draw/.54));
 el('amps').classList.toggle('hot',g.draw>2);
 el('fault').hidden=!g.trip;
 el('map').classList.toggle('west',g.closed[0]>.9);
 el('map').classList.toggle('east',g.closed[1]>.9);
 cams[6].classList.toggle('fault',g.trip);
 const relay=g.cam===6;
 el('bell').disabled=!(g.canRing||g.canReset);
 say('radio',relay?'备用配电箱':'展台报时器');
 el('bell').querySelector('span').textContent=relay?'电路复位':'鸣钟引回';
 el('bell').querySelector('use').setAttribute('href',relay?'#bolt':'#sound');
 say('count',relay?(g.trip?'漏电 · 请复位':'线路正常'):g.cam!==0?'切至 01 使用':g.charge===0?'报时器没电了':g.cool>0?'冷却 '+Math.ceil(g.cool)+' s':'可用 '+g.charge+' 次　−3%');
 for(let i=1;i<=2;i++){
   const a=el('gate'+i);
   const near=g.mode==='door'&&g.side===i&&el('soundToggle').getAttribute('aria-pressed')==='false';
   el('lamp'+i).classList.toggle('listen',near);a.setAttribute('aria-pressed',String(g.door[i-1]));
   a.querySelector('span').textContent=(i===1?'西':'东')+'闸'+(g.door[i-1]?' · 关':'');
   el('lamp'+i).setAttribute('aria-pressed',String(g.light===i))
 }
 cams.forEach((c,i)=>c.setAttribute('aria-pressed',String(g.cam===i)));
 el('snow').style.opacity=(calm?.04:.22)*limit(g.static*6)+(screen?.034+g.cut*(calm?.09:.43):0);
 el('blackout').style.opacity=g.out?.84:g.cut*(screen?1:g.byGlass||g.pending?.node==='window'?(calm?.12:.67):0);
 el('flare').style.opacity=calm?0:.072*limit(g.shake*3)
}
export function drawScare(t,calm){
 el('snow').style.opacity=calm?.04:Math.max(0,.36-t)*.84+.08;
 el('blackout').style.opacity=limit((t-1.06)*2.8);
 el('flare').style.opacity=calm?0:.085*limit(1-Math.abs(t-.43)*13)
}
