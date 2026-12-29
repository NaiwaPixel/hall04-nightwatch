import {Shift,rooms,roster,clockText,pad} from './shift.js';
import {lastNight,challengeNight,storageKey,readRecord,completeShift,markEnding} from './nights.js';
import {captions,cuts,runningTime} from './finale.js';
import {makeStatue} from './statue.js';
import {Foley} from './foley.js';
import {el,cams,say,loadPlates,view,arrange,drawGame,drawScare} from './console.js';
let raw=null;
try{raw=localStorage.getItem(storageKey)}catch{}
const prefs=readRecord(raw,matchMedia('(prefers-reduced-motion: reduce)').matches);
function save(){
 try{localStorage.setItem(storageKey,JSON.stringify(prefs));el('saveNotice').hidden=true}
 catch{el('saveNotice').hidden=false}
}
const fx=new Foley();
const drawPanel=()=>drawGame(g,prefs.calm,prefs.mute||fx.ctx?.state!=='running');
let screen='boot',dialog='',g,actor,now=0,stamp=0,last=0,current=0;
let px=null,py=null,resumeTarget,prevAudio='',shortcut=false;
let film='',cueIndex=0,tableau;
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
function show(mode){
  screen=mode;stamp=now;view(screen,g);el('smallLog').hidden=screen!=='title';
  if(g&&mode==='play')drawPanel();
  prevAudio='';
}
function close(){
  dialog='';el('veil').hidden=true;for(const k of ['titlePage','live','utilities','handoff','film'])el(k).inert=false;
  if(resumeTarget&&resumeTarget.isConnected&&screen==='title')resumeTarget.focus({preventScroll:true});
  else document.activeElement?.blur();
  last=performance.now();prevAudio='';
}
function menu(){
  shortcut=false;film='';close();show('title');current=prefs.night;night(0);
}
function night(d){
  current=(current+d+roster.length)%roster.length;const spec=roster[current];
  say('nightName',spec.name);say('nightTag',spec.tag);say('checked',prefs.done[current]?'✓':'');
  say('record','交班记录　'+prefs.done.filter(Boolean).length+' / '+roster.length);
  say('startLabel',current===lastNight&&prefs.pending?'继续交班':'开始值班');
  if(d){audible();fx.play('switch')}
}
function event(name,channel){
  fx.play(name,channel,g);
  if(name==='won'){
    drawPanel();
    completeShift(prefs,g.night,shortcut,!!g.handover?.proof);
    save();
    if(g.night===lastNight&&!shortcut){handoff();return}
    show('won');modal('won');
  }else if(name==='lost')show('scare');
}
function begin(index=current){
  current=index;
  if(!shortcut&&index===lastNight){
    if(prefs.pending){handoff();return}
    modal('brief');return;
  }
  start(index);
}
function start(index=current){
  close();current=index;if(!shortcut){prefs.night=index;save()}
  g=new Shift(index,event);audible();fx.play('boot');
  show('play');last=performance.now();
}
function archive(){
  el('entries').replaceChildren();
  for(const [i,spec] of roster.entries()){
    const row=document.createElement('div'),head=document.createElement('b'),copy=document.createElement('p');
    head.textContent=spec.name+'　'+spec.tag;
    copy.textContent=prefs.done[i]?spec.story:'尚未交班';
    row.className=prefs.done[i]?'recorded':'blank';
    row.append(head,copy);el('entries').append(row);
  }
  for(const [id,ending] of [['tapeA','returned'],['tapeB','unsealed']]){
    const known=prefs.endings[ending];
    el(id).disabled=!known;
    say(id,known?'▷　'+captions[ending].title:'未归档　'+(id==='tapeA'?'Ⅰ':'Ⅱ'));
  }
  el('resumeKey').hidden=!(prefs.pending||prefs.proof);
}
function handoff(){
  if(!prefs.done[lastNight])return;
  close();audible();film='';
  tableau=new Shift(lastNight,()=>{},()=>.53);tableau.cinematic=true;tableau.handover.proof=prefs.proof;
  show('handoff');
  el('openCase').disabled=!prefs.proof;
  say('sealNotice',prefs.proof?'交接匣上的封签，已经断了。':'封签完好。下次，先看看 04 的人指着哪边。');
  el('give').focus({preventScroll:true});
  fx.play('paper');last=performance.now();
}
function roll(id,replay=false){
  if(replay?!prefs.endings[id]:!markEnding(prefs,id))return;
  if(!replay)save();
  close();audible();film=id;cueIndex=0;
  tableau=new Shift(lastNight,()=>{},()=>.53);tableau.cinematic=true;tableau.handover.proof=prefs.proof;
  show('film');say('reelName','06:00　 /　交班室');
  el('skip').focus({preventScroll:true});last=performance.now();
}
function endFilm(){
  if(screen!=='film')return;
  show('won');modal('epilogue');
}
function filmFrame(t){
  const sequence=cuts[film];
  while(cueIndex<sequence.length&&sequence[cueIndex][0]<=t)fx.play(sequence[cueIndex++][1]);
  const album=film==='unsealed',print=album&&t>=4.25;
  document.body.dataset.print=print?'yes':'no';
  const name=print?(t<7.45?'01　中央展厅':'04　值班室'):!album&&t>1.94?'04　值班室':'交班室';
  say('reelName',(print?'05:59:58':'06:00')+'　 /　'+name);
  let blackout=0;
  for(const at of album?[4.25,7.45]:[1.94])blackout=Math.max(blackout,1-Math.abs(t-at)*4.8);
  el('blackout').style.opacity=Math.max(blackout*(prefs.calm?.26:.96),1-(runningTime[film]-t)*1.6,0);
  if(t>=runningTime[film])endFilm();
}
function modal(kind){
  if(!dialog)resumeTarget=document.activeElement;
  dialog=kind;prevAudio='';fx.setBed(false,g);
  if(screen==='play')drawPanel();
  el('veil').hidden=false;el('veil').scrollTop=0;
  for(const k of ['titlePage','live','utilities','handoff','film'])el(k).inert=true;
  const pause=kind==='pause',rules=kind==='guide'||pause,win=kind==='won',lost=kind==='lost';
  const log=kind==='archive',brief=kind==='brief',end=kind==='epilogue';
  const index=win||lost||pause?g.night:current;
  const spec=roster[index],next=win&&!shortcut&&index<lastNight;
  const summary=win||lost;
  const title=log?'交班记录':end?captions[film].title:brief?'值班室里多了一把椅子':rules?pause?'值班暂停':'值班守则':win?shortcut?'挑战完成':'天亮了':'信号中断';
  const line=log?'三只同场　'+prefs.practice+' 次完成　／　结局　'+Object.values(prefs.endings).filter(Boolean).length+' / 2':
    end?captions[film].text:brief?'昨晚捡到的钥匙放在桌上。交接簿里，已经有人替你签了名。':
    rules?'守到早上 06:00。'+spec.note:win?shortcut?'三只藏品都留在馆内。挑战单独计数，主线进度已保留。':spec.story:g.cause;
  say('case','HALL 04　 /　'+(log?'夜班档案':end?'结局　'+(film==='returned'?'Ⅰ':'Ⅱ'):shortcut?'三只同场 · 独立挑战':spec.name+' · '+spec.tag));
  say('dialogTitle',title);say('message',line);
  el('rules').children[3].hidden=spec.level<1;el('rules').children[4].hidden=spec.level<2;
  el('rules').children[5].hidden=!spec.handover;
  el('cornerTip').hidden=spec.level<1;
  el('cableTip').hidden=spec.level<2;
  el('rules').hidden=!rules;el('score').hidden=!summary;
  el('archive').hidden=!log;el('instructions').hidden=!brief;
  el('calmLine').hidden=log||end;
  if(log)archive();
  if(summary){
    el('score').replaceChildren();
    for(const [v,name] of [[clockText(g.time),'值守到'],[pad(g.blocks+g.visitors.saved),'成功阻拦'],[pad(g.recalled),'广播引回'],[Math.ceil(g.power)+'%','剩余电量']]){
      const d=document.createElement('div'),b=document.createElement('b');b.textContent=v;d.append(b,name);el('score').append(d);
    }
  }
  const resuming=kind==='guide'&&screen==='title'&&index===lastNight&&prefs.pending;
  say('accept',log?'返回':end?'回到标题':resuming?'继续交班':rules?pause?'继续值班':'开始值班':brief?'开始交班':win?next?'进入下一夜':'回到标题':'再来一班');
  say('secondary',end?'重看结局':rules||brief?'返回':win?'重玩本夜':'查看守则');
  el('secondary').hidden=pause||log;
  el('toMenu').hidden=!pause&&!lost&&!next;
  el('accept').focus({preventScroll:true});
}
function accept(){
  const d=dialog;
  if(d==='pause'||d==='archive')close();
  else if(d==='guide'&&screen==='title'&&current===lastNight&&prefs.pending)handoff();
  else if(d==='epilogue'||(d==='won'&&(shortcut||g.night===lastNight)))menu();
  else if(d==='won')begin(g.night+1);
  else start(current);
}
function secondary(){
  if(dialog==='epilogue'){roll(film,true);return}
  if(['guide','pause','brief','archive'].includes(dialog)){
   const back=screen;
   close();if(back==='lost')modal('lost');else if(back==='won')menu();
  }else if(dialog==='lost')modal('guide');else start(current);
}
function pause(){
  if(screen==='play'&&!dialog)modal('pause');
  else if(['pause','guide','brief','archive'].includes(dialog))secondary();
  else if(dialog==='won'||dialog==='lost'||dialog==='epilogue')menu();
}
function selectCam(i){if(screen==='play'&&!dialog)g.switchTo(i)}
function bind(){
  el('start').onclick=()=>begin();
  el('record').onclick=el('smallLog').onclick=()=>modal('archive');
  el('resumeKey').onclick=handoff;
  el('tapeA').onclick=()=>roll('returned',true);el('tapeB').onclick=()=>roll('unsealed',true);
  el('give').onclick=()=>roll('returned');el('openCase').onclick=()=>roll('unsealed');
  el('later').onclick=menu;el('skip').onclick=endFilm;
  el('prev').onclick=()=>night(-1);el('nextNight').onclick=()=>night(1);
  el('ensemble').onclick=()=>{shortcut=true;start(challengeNight)};
  el('guide').onclick=()=>modal('guide');el('soundToggle').onclick=toggleSound;
  el('calm').onchange=()=>{prefs.calm=el('calm').checked;settings()};
  el('accept').onclick=accept;el('secondary').onclick=secondary;el('toMenu').onclick=menu;el('pauseBtn').onclick=pause;
  el('fullscreen').hidden=!document.fullscreenEnabled;
  el('fullscreen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{el('fullscreen').hidden=true}
  };
  cams.forEach((e,i)=>e.onclick=()=>selectCam(i));

  const ready=()=>g&&screen==='play'&&!g.over&&!g.intruder&&!dialog;
  const aim=v=>{if(ready()&&!g.monitor&&g.mode!=='breach'){g.look=v;g.tilt=0}};
  const flip=()=>{if(ready())g.flip()};
  el('flip').onclick=flip;el('bell').onclick=()=>{if(ready())g.bell()};
  el('resetLook').onclick=()=>aim(0);
  for(let i=1;i<=2;i++){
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
  };
  drag.onpointermove=e=>{
   if(!ready()||g.monitor||g.mode==='breach')return;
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
    if(!ready()||g.monitor)return;
    if(h?.action==='monitor')flip();
    if(h?.action==='gate')g.gate(h.side);
  };
  drag.onlostpointercapture=()=>{swipe=null};
  drag.ondblclick=()=>aim(0);

  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const k=e.code;
    if(dialog){
      if(k==='Escape'&&!e.repeat){e.preventDefault();pause()}
      if(k==='KeyM'&&!e.repeat){toggleSound()}
      if(k==='Tab'){
        const controls=[...el('veil').querySelectorAll('input,button')].filter(x=>!x.disabled&&x.getClientRects().length);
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
      if(k==='Enter'&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();begin()}
      return;
    }
    if(screen==='handoff'||screen==='film'){
      if(k==='Escape'){e.preventDefault();if(screen==='film')endFilm();else menu()}
      return;
    }
    if(screen!=='play')return;
    if(k==='Escape'||k==='KeyP'){e.preventDefault();pause();return}
    if(/^(Digit|Numpad)[1-9]$/.test(k))selectCam(Number(k.at(-1))-1);
    else if(k==='Digit0'||k==='Numpad0')selectCam(9);
    else if(k==='Minus'||k==='NumpadSubtract')selectCam(10);

    if(k==='ArrowLeft'||k==='ArrowRight'){
     e.preventDefault();
     if(g.monitor)selectCam((g.cam+(k==='ArrowLeft'?rooms.length-1:1))%rooms.length);
     else aim(k==='ArrowLeft'?-1:1)
    }
    if(k==='KeyS'||k==='ArrowUp')aim(0);
    if(k==='Space')flip();
    if(k==='KeyR')g.bell();
    if(k==='KeyA'||k==='KeyD')aim(k==='KeyA'?-1:1);
    if(k==='KeyQ'||k==='KeyE')g.gate(k==='KeyQ'?1:2);
  });
  const track=e=>{
    if(e.isPrimary){px=e.clientX;py=e.clientY}
  };
  const forget=()=>{px=py=null};
  window.addEventListener('pointermove',track,{passive:true});
  window.addEventListener('pointerdown',track,{passive:true});
  document.documentElement.addEventListener('pointerleave',forget);
  window.addEventListener('blur',forget);
  const interrupt=()=>{if(screen==='play'&&!dialog)modal('pause')};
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
    if(screen==='play'){g.update(dt);if(screen==='play')drawPanel()}
    if(screen==='scare'){
      drawScare(now-stamp,prefs.calm);
      if(now-stamp>=1.6){show('lost');modal('lost')}
    }
    if(screen==='film')filmFrame(now-stamp);
    const scene=screen==='handoff'||screen==='film';
    if(scene)tableau.t+=dt;
    actor.budget(actual);actor.render({screen,run:scene?tableau:g,time:now,rel:now-stamp,px,py,film,dt,calm:prefs.calm});
  }
  const playing=!dialog&&screen==='play';
  const soundKey=playing?g.mode+g.monitor+(g.dist>9)+g.trip+g.cableFault+g.strained+g.overheated+(g.silence>0)+g.out+g.visitors.egg.phase:'idle';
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
  [actor]=await Promise.all([makeStatue(el('world'),pack.naiwa,fail,pack.enamel),loadPlates(pack)]);
  menu();bind();last=performance.now();frame(last);
}
boot().catch(e=>{console.error(e);fail()});
