import {Shift,roster,clockText,pad} from './shift.js';
import {makeStatue} from './statue.js';
import {Foley} from './foley.js';
import {el,cams,say,loadPlates,view,arrange,drawGame,drawScare} from './console.js';
const prefs={mute:false,calm:matchMedia('(prefers-reduced-motion: reduce)').matches,done:[false,false,false],night:0};
try{
  const old=JSON.parse(localStorage.getItem('naiwa.hall04.watch.settings')||'{}');
  if(Array.isArray(old.done)&&old.done.length===3)prefs.done=old.done.map(Boolean);
  if([0,1,2].includes(old.night))prefs.night=old.night;
  for(const k of ['calm','mute'])if(typeof old[k]==='boolean')prefs[k]=old[k];
}catch{}
function save(){try{localStorage.setItem('naiwa.hall04.watch.settings',JSON.stringify(prefs))}catch{}}
const fx=new Foley();
let screen='boot',dialog='',g,actor,now=0,stamp=0,last=0,owner='',current=0;
let px=null,py=null,resumeTarget,prevAudio='';
const audible=()=>{if(!prefs.mute)fx.start()};
function settings(){
  fx.set(prefs.mute,prefs.calm);
  el('soundToggle').setAttribute('aria-pressed',String(!prefs.mute));
  el('soundToggle').title=(prefs.mute?'开启声音':'关闭声音')+'  M';
  el('soundToggle').querySelector('use').setAttribute('href',prefs.mute?'#silent':'#sound');
  document.body.classList.toggle('calm',prefs.calm);el('calm').checked=prefs.calm;
  save();
}
function toggleSound(){prefs.mute=!prefs.mute;settings();audible();fx.play('switch')}
function release(){g?.release();owner=''}
function show(mode){
  release();screen=mode;stamp=now;view(screen,g);
  if(g&&mode==='play')drawGame(g,prefs.calm);
  prevAudio='';
}
function close(){
  dialog='';el('veil').hidden=true;for(const k of ['titlePage','live','utilities'])el(k).inert=false;
  if(resumeTarget&&resumeTarget.isConnected&&screen==='title')resumeTarget.focus({preventScroll:true});
  else document.activeElement?.blur();
  last=performance.now();prevAudio='';
}
function menu(){
  close();show('title');current=prefs.night;night(0);
}
function night(d){
  current=(current+d+3)%3;const spec=roster[current];
  say('nightName',spec.name);say('nightTag',spec.tag);say('checked',prefs.done[current]?'✓':'');
  say('record','交班记录　'+prefs.done.filter(Boolean).length+' / 3');
  if(d){audible();fx.play('switch')}
}
function event(name,channel){
  fx.play(name,channel);
  if(name==='won'){
    drawGame(g,prefs.calm);
    prefs.done[g.night]=true;prefs.night=Math.min(2,g.night+1);save();
    show('won');modal('won');
  }else if(name==='lost')show('scare');
}
function start(index=current){
  close();current=index;prefs.night=index;save();g=new Shift(index,event);audible();fx.play('boot');
  show('play');last=performance.now();
}
function modal(kind){
  if(!dialog)resumeTarget=document.activeElement;
  release();dialog=kind;prevAudio='';fx.setBed(false,g);
  if(screen==='play')drawGame(g,prefs.calm);
  el('veil').hidden=false;el('veil').scrollTop=0;
  for(const k of ['titlePage','live','utilities'])el(k).inert=true;
  const rules=kind==='guide'||kind==='pause',pause=kind==='pause',index=rules&&!pause?current:g.night;
  const spec=roster[index],win=kind==='won',next=win&&index<2;
  say('case','HALL 04   /   '+spec.name+' · '+spec.tag);
  say('dialogTitle',rules?pause?'值班暂停':'值班守则':win?index===2?'最后一班结束':'天亮了':'信号中断');
  say('message',rules?'守到早上 06:00。'+spec.note:win?spec.story:g.cause);
  el('rules').hidden=!rules;el('score').hidden=rules;
  if(!rules){
    el('score').replaceChildren();
    for(const [v,name] of [[clockText(g.time),'值守到'],[pad(g.blocks),'成功阻拦'],[pad(g.recalled),'报时引回'],[Math.ceil(g.power)+'%','剩余电量']]){
      const d=document.createElement('div'),b=document.createElement('b');b.textContent=v;d.append(b,name);el('score').append(d);
    }
  }
  say('accept',rules?pause?'继续值班':'开始值班':win?next?'进入下一夜':'回到标题':'再来一班');
  say('secondary',rules?'返回':win?'重玩本夜':'查看守则');
  el('secondary').hidden=pause;el('toMenu').hidden=kind==='guide'||(win&&!next);
  el('accept').focus({preventScroll:true});
}
function accept(){
  const d=dialog;
  if(d==='pause')close();
  else if(d==='won'&&g.night===2)menu();
  else start(d==='won'?g.night+1:current);
}
function secondary(){
  if(dialog==='guide'||dialog==='pause'){close();if(screen==='lost')modal('lost')}
  else if(dialog==='lost')modal('guide');else start(current);
}
function pause(){
  if(screen==='play'&&!dialog)modal('pause');
  else if(dialog==='pause'||dialog==='guide')secondary();
  else if(dialog==='won'||dialog==='lost')menu();
}
function selectCam(i){if(screen==='play'&&!dialog)g.switchTo(i)}
function press(kind,key){
  if(owner||screen!=='play'||dialog||g.monitor)return;
  owner=key;g.lamp(kind);
}
function bindHold(id,kind){
  const e=el(id);
  e.addEventListener('pointerdown',evt=>{
    if(evt.button!==0||owner)return;
    evt.preventDefault();e.setPointerCapture(evt.pointerId);press(kind,evt.pointerId);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])e.addEventListener(type,evt=>{
    if(owner===evt.pointerId)release();
  });
  e.addEventListener('contextmenu',evt=>evt.preventDefault());
}
function bind(){
  el('start').onclick=()=>start();el('prev').onclick=()=>night(-1);el('nextNight').onclick=()=>night(1);
  el('guide').onclick=()=>modal('guide');el('soundToggle').onclick=toggleSound;
  el('calm').onchange=()=>{prefs.calm=el('calm').checked;settings()};
  el('accept').onclick=accept;el('secondary').onclick=secondary;el('toMenu').onclick=menu;el('pauseBtn').onclick=pause;
  el('fullscreen').hidden=!document.fullscreenEnabled;
  el('fullscreen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{el('fullscreen').hidden=true}
  };
  cams.forEach((e,i)=>e.onclick=()=>selectCam(i));

  const ready=()=>g&&screen==='play'&&!g.over&&!dialog;
  const aim=v=>{if(ready()&&!g.monitor){g.look=v;g.tilt=0}};
  const flip=()=>{if(ready()){release();g.flip()}};
  el('flip').onclick=flip;el('bell').onclick=()=>{if(ready())g.bell()};
  el('resetLook').onclick=()=>aim(0);
  for(let i=1;i<=2;i++){
    bindHold('lamp'+i,i);
    el('turn'+i).onclick=()=>aim(i===1?-1:1);
    el('gate'+i).onclick=()=>{if(ready())g.gate(i)}
  }
  const drag=el('drag');
  let swipe=null;
  drag.onpointerdown=e=>{
   if(e.button!==0||!ready()||g.monitor)return;
   drag.setPointerCapture(e.pointerId);
   const hit=actor.pick(e.clientX,e.clientY);
   swipe={id:e.pointerId,x:e.clientX,y:e.clientY,look:g.look,tilt:g.tilt,hit};
   if(hit?.action==='lamp')press(hit.side,e.pointerId)
  };
  drag.onpointermove=e=>{
   if(!ready()||g.monitor||owner||g.mode==='breach')return;
   if(swipe?.id===e.pointerId){
    const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
    if(Math.hypot(dx,dy)>5)swipe.hit=null;
    g.look=Math.max(-1,Math.min(1,swipe.look-dx*2.3/innerWidth));
    g.tilt=Math.max(-1,Math.min(1,swipe.tilt+dy*3.35/innerHeight));
   }else if(e.pointerType==='mouse'){
    const p=e.clientX/innerWidth;
    if(p<.092||p>.908)aim(p<.092?-1:1);
    drag.style.cursor=actor.pick(e.clientX,e.clientY)?'pointer':'grab'
   }
  };
  drag.onpointerup=e=>{
    if(swipe?.id!==e.pointerId)return;
    const h=swipe.hit;swipe=null;
    if(e.pointerId===owner)release();
    if(!ready()||g.monitor)return;
    if(h?.action==='monitor')flip();
    if(h?.action==='gate')g.gate(h.side);
  };
  drag.onlostpointercapture=e=>{if(e.pointerId===owner)release();swipe=null};
  drag.ondblclick=()=>aim(0);

  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const k=e.code;
    if(dialog){
      if(k==='Escape'&&!e.repeat){e.preventDefault();pause()}
      if(k==='KeyM'&&!e.repeat){toggleSound()}
      if(k==='Tab'){
        const controls=[...el('veil').querySelectorAll('input,button')].filter(x=>!x.hidden);
        const a=controls.indexOf(document.activeElement);
        if(e.shiftKey&&a<=0){controls.at(-1).focus();e.preventDefault()}
        else if(!e.shiftKey&&a===controls.length-1){controls[0].focus();e.preventDefault()}
      }
      return;
    }
    if(screen==='boot'||screen==='scare')return;
    if(k==='Space'&&screen==='play')e.preventDefault();
    if(e.repeat)return;
    if(k==='KeyM'){toggleSound();return}
    if(k==='KeyF'){if(!el('fullscreen').hidden)el('fullscreen').click();return}
    if(screen==='title'){
      if(k==='ArrowLeft'||k==='ArrowRight')night(k==='ArrowLeft'?-1:1);
      if(k==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();start()}
      return;
    }
    if(screen!=='play')return;
    if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();return}
    if(/^(Digit|Numpad)[1-7]$/.test(k))selectCam(Number(k.at(-1))-1);

    if(k==='ArrowLeft'||k==='ArrowRight'){
     e.preventDefault();
     if(g.monitor)selectCam((g.cam+(k==='ArrowLeft'?6:1))%7);
     else aim(k==='ArrowLeft'?-1:1)
    }
    if(k==='KeyS'||k==='ArrowUp')aim(0);
    if(k==='Space')flip();
    if(k==='KeyR')g.bell();
    if(k==='KeyA'||k==='KeyD')press(k==='KeyA'?1:2,k);
    if(k==='KeyQ'||k==='KeyE')g.gate(k==='KeyQ'?1:2);
  });
  window.addEventListener('keyup',e=>{if(owner===e.code)release()});
  const track=e=>{
    if(e.isPrimary){px=e.clientX;py=e.clientY}
  };
  const forget=()=>{px=py=null};
  window.addEventListener('pointermove',track,{passive:true});
  window.addEventListener('pointerdown',track,{passive:true});
  document.documentElement.addEventListener('pointerleave',forget);
  window.addEventListener('blur',forget);
  const interrupt=()=>{release();if(screen==='play'&&!dialog)modal('pause')};
  window.addEventListener('blur',interrupt);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){interrupt();fx.ctx?.suspend().catch(()=>{})}
    else{last=performance.now();fx.ctx?.resume().catch(()=>{})}
  });
  window.addEventListener('resize',()=>{arrange();actor.resize();if(dialog&&screen==='play')actor.render({screen,run:g,time:now,calm:prefs.calm})});
}
function frame(ts){
  const actual=Math.max(0,(ts-last)/1e3);last=ts;
  if(!dialog||screen==='title'){
    const dt=Math.min(actual,.25);
    now+=dt;
    if(screen==='play'){g.update(dt);if(screen==='play')drawGame(g,prefs.calm)}
    if(screen==='scare'){
      drawScare(now-stamp,prefs.calm);
      if(now-stamp>=1.6){show('lost');modal('lost')}
    }
    actor.budget(actual);actor.render({screen,run:g,time:now,rel:now-stamp,px,py,dt,calm:prefs.calm});
  }
  const playing=!dialog&&screen==='play';
  const soundKey=playing?g.mode+g.monitor+(g.dist>9)+g.trip+(g.silence>0):'idle';
  if(soundKey!==prevAudio){prevAudio=soundKey;fx.setBed(playing,g)}
  requestAnimationFrame(frame);
}
function fail(){
  screen='boot';el('startup').hidden=false;el('startup').style.zIndex='15';
  el('startup').querySelector('i').hidden=true;
  say('loading','无法显示 3D 画面。请在开启硬件加速的 Edge 或 Chrome 里重新打开本文件。');
}
async function boot(){
  const data=el('data'),pack=JSON.parse(data.textContent);data.remove();
  settings();arrange();
  [actor]=await Promise.all([makeStatue(el('world'),pack.naiwa,fail),loadPlates(pack)]);
  menu();bind();last=performance.now();frame(last);
}
boot().catch(e=>{console.error(e);fail()});
