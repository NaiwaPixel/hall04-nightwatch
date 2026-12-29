// Build keyboard input traces from visible feed contents, indicator lights and
// sounds. No calls that mutate a creature or the power supply.
import {Shift} from '../src/shift.js';
import {observe,controller} from './controller.mjs';
export function trace(night,i,{inspectDesk=true,skipInterlock=false,wrong=false,step=.2,interval=3,record=false,touch=false}={}){
 const seed=Math.imul(i,0x9e3779b1)>>>0;
 const g=new Shift(night,()=>{},()=>seed/4294967296);
 const decide=controller(night===0?'reset07':night===1?'inspect':'inspect08',night);
 const plan=[],marks=[];
 let correcting=false,used=false,checked=0,hasPoint=0,round=0;
 for(let tick=0;!g.over&&tick<900;tick++){
  for(let j=0;j<interval;j++)g.update(step);
  const obs=observe(g,night!==0);
  const h=g.handover;
  let key;
  if(!g.over&&!g.out&&!g.intruder){
   if(h?.active&&!skipInterlock){
    if(h.round!==round){hasPoint=0;round=h.round}
    if(obs.cam===4&&obs.clear&&h.pointing)hasPoint+=step*interval;
    if(inspectDesk&&hasPoint<1.1)key=obs.cam===4?undefined:4;
    else if(!h.ready)key=obs.cam===6?undefined:6;
    else if(obs.cam)key='Space';
    // The bolt is the preview. Wait for the normal door cue to close it
    // rather than immediately unlocking a gate that was never held closed.
   }else{
    if(wrong&&!used&&obs.seen){used=true;obs.seen=3-obs.seen}
    key=decide(obs,tick);
    if(correcting){
     if(obs.cue==='inside'&&obs.cam===4&&obs.seen)checked=obs.seen;
     if(!['inside','pipe','grate'].includes(obs.cue))correcting=false;
     else if(!obs.lamp&&!obs.closed){
      if(!checked||obs.locked||!obs.cam)key=obs.cam===4?undefined:4;
      else key=obs.cam===9+checked?(obs.clear?'R':undefined):9+checked;
     }
    }
    if(wrong&&used&&!checked&&key==='R'&&obs.cam>=10)correcting=true;
   }
   // Touch needs two separate gestures: raise the CRT, then choose a feed.
   if(touch&&typeof key==='number'&&!g.monitor)key='Space';
   if(key==='Space')g.flip();
   else if(key==='R')g.bell();
   else if(key==='Q'||key==='E')g.gate(key==='Q'?1:2);
   else if(key)g.switchTo(key-1);
  }
  if(record){
   plan.push(key||'');
   if(h?.active)marks.push({at:plan.length,cam:obs.cam,round:h.round,clear:obs.clear,ready:h.ready,lamp:g.latchSide,key});
  }
 }
 return {g,seed,plan,marks};
}
