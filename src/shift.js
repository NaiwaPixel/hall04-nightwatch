import {Visitors,gatePressure} from './visitors.js';
import {roster} from './nights.js';
import {Handover} from './handover.js';
export {roster};
import {advance,atDoor,location,point,callHome,recallable,randomIn,approach} from './patrol.js';
export const pad=n=>String(n).padStart(2,'0');
export const limit=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const clockText=min=>pad(Math.floor(min/60))+':'+pad(Math.floor(min%60));
export const rooms=['中央展厅','西回廊','东回廊','值班室','修复室','转运间','配电室','典藏库','传送间','西拐角','东拐角'];
export const turn=4.6,corner=13.8;
export {approach};
export function route(side,s){
 const dir=side===1?-1:1;
 // Coordinates shared by the floor, the CCTV views, and the collision plane of the gates.
 const rad=.78,curve=rad*Math.PI/2,k1=turn-rad,k2=k1+curve,k3=k2+(corner-turn)-rad*2,k4=k3+curve;
 let x,z,a;
 if(s<k1){x=s;z=-9.9;a=Math.PI/2}
 else if(s<k2){let h=(s-k1)/rad;x=k1+rad*Math.sin(h);z=-9.9+rad*(1-Math.cos(h));a=Math.PI/2-h}
 else if(s<k3){x=turn;z=-9.9+rad+(s-k2);a=0}
 else if(s<k4){let h=(s-k3)/rad;x=turn-rad*(1-Math.cos(h));z=-.7-rad+rad*Math.sin(h);a=-h}
 else{x=turn-rad-(s-k4);z=-.7;a=-Math.PI/2}
 return {x:dir*x,z,yaw:dir*a};
}
export class Shift{
 constructor(night,emit=()=>{},random=Math.random){
  this.night=night;this.spec=roster[night];this.emit=emit;
  // Cosmetic noise and audio never change the patrol's route.
  let seed=(random()*4294967296)>>>0;
  this.level=this.spec.level;
  this.visitors=new Visitors(this.level,seed);this.intruder=null;
  this.handover=this.spec.handover?new Handover(seed):null;
  this.mistakes=0;this.protectedRun=null;
  this.firstLatch=false;this.afterLight=0;this.afterSide=0;
  this.rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  this.power=100;this.t=0;this.time=0;this.cam=0;this.mode='rest';this.age=0;
  this.delay=this.handover?8.4:randomIn(this,6.26,11.67)-this.level*1.24;this.door=[false,false];this.closed=[0,0];this.camTime=0;
  this.monitor=false;this.lift=0;this.static=0;this.side=1;this.dist=0;this.walk=0;this.lastStep=0;
  this.recalled=0;this.charge=this.spec.calls;this.cool=0;this.blocks=0;this.out=false;this.over=false;
  this.look=0;this.tilt=0;this.shake=0;this.returned=false;
  this.peek=0;this.retreats=0;this.cycle=0;this.reversing=false;this.exitSide=0;this.bolt=false;
  this.kind='';this.bag=[];this.trip=false;this.fixes=0;this.breathAt=0;this.wait=0;
  this.silence=0;this.watched=0;this.pose=0;this.version=0;this.turned=false;this.offset=0;
  this.pending=null;this.dropout=0;this.ambience=randomIn(this,4,10);this.cuts=0;
  this.failsafe=randomIn(this,4.65,8.34);
  let aux=seed^0xb3a42453;
  this.aux=()=>((aux=(Math.imul(aux,1664525)+1013904223)>>>0)/4294967296);
  this.faultCam=-1;this.faultAge=0;this.broadcast=-1;this.airtime=0;
  this.echoAt=this.night?22+this.aux()*18:Infinity;this.echoLeft=0;
 }
 get location(){return location(this)}
 get position(){return point(this)??route(this.side,this.dist)}
 get cut(){return limit(Math.min(.43-this.dropout,this.dropout)*8)}
 get lostSignal(){return this.trip&&this.cam===this.faultCam}
 get soundCue(){
  const {mouse:m,egg:e}=this.visitors;
  if(e.phase==='belt')return 'belt';
  if(m.phase==='pipe'||m.phase==='grate'||m.phase==='inside')return m.phase;
  if(e.noise&&(e.phase==='edge'||e.phase==='shelf'))return 'ceramic';
  return this.echoLeft>0?'pipe':'';
 }
 viewing(cam){return this.monitor&&!this.out&&!this.lostSignal&&this.cam===cam&&this.lift>.97&&!this.static&&!this.cut}
 fault(){
  if(this.trip)return;
  this.trip=true;this.faultAge=0;
  // Leave the emergency controls and the two final bends on the backup bus.
  const feeds=this.level>=2?[0,1,2,4,5,7]:[0,1,2,4,5];
  this.faultCam=feeds[Math.floor(this.aux()*feeds.length)];
  this.emit('signalLost');
 }
 get canSeal(){
  return this.level>0&&!this.handover?.active&&this.monitor&&(this.cam===9||this.cam===10)&&!this.out&&!this.over&&
   !this.intruder&&this.visitors.sealLeft<=0&&this.power>1;
 }
 get canReverse(){return this.monitor&&this.cam===8&&!this.out&&!this.over&&this.visitors.egg.phase==='belt'&&this.power>1}
 get canReset(){return this.monitor&&this.cam===6&&!this.out&&this.trip&&!this.over}
 get byGlass(){return this.mode==='window'}
 get latchSide(){
  if(this.out)return 0;
  if(this.handover?.active)return this.handover.openSide;
  return this.byGlass&&this.bolt?this.exitSide:this.afterLight>0?this.afterSide:0;
 }
 // The chair sits over the supply cable. No drain while another attack
 // forces the guard to leave the monitor, or on the mouse's training night.
 get cableFault(){return this.level>=2&&this.visitors.mouse.phase==='inside'&&!gatePressure(this)&&!this.out&&!this.intruder}
 // A cross-flow loads the actuator like a rolling shutter. A stalled motor
 // and a chewed lead share the circuit, so the two drains never stack.
 get strained(){return !!(this.visitors.sealedSide&&this.visitors.mouse.forced&&!gatePressure(this)&&!this.out&&!this.intruder)}
 get overheated(){return this.level===1&&this.mistakes>=2&&this.strained}
 get auxiliaryGate(){return this.handover?.reserve>0&&!this.out?this.handover.actual:0}
 get assisting(){
  const m=this.visitors.mouse;
  return this.level>=2&&this.strained&&this.viewing(3)&&m.phase==='inside'&&this.protectedRun===m.runs;
 }
 get draw(){
  return .273+(this.trip?.215+.4*limit((this.faultAge-6)/9):0)+(this.monitor?.195:0)+
   1.32*(+this.door[0]+ +this.door[1]-(this.auxiliaryGate&&this.door[this.auxiliaryGate-1]?1:0))+
   (this.strained?(this.assisting?.66:this.overheated?2.07:1.32):this.cableFault?.86:0);
 }
 get canRing(){
  return !this.pending&&!this.handover?.active&&this.monitor&&!this.out&&!this.over&&this.cam<=2&&!this.lostSignal&&
   this.charge>0&&this.cool<=0&&this.power>3&&(this.mode==='rest'||recallable(this));
 }
 setMode(m){
  if(this.level===0&&this.byGlass&&this.bolt&&!this.firstLatch){
   this.firstLatch=true;this.afterLight=2;this.afterSide=this.exitSide;
  }
  this.mode=m;this.age=0
 }
 flip(){
  if(this.out||this.over||this.mode==='breach'||this.intruder)return;
  this.monitor=!this.monitor;this.static=.14;this.emit(this.monitor?'up':'down');
  if(!this.monitor)this.handover?.drop(this);
 }
 switchTo(i){
  if(this.out||this.over||!Number.isInteger(i)||i<0||i>=rooms.length||this.mode==='breach'||this.intruder)return;
  if(!this.monitor)this.flip();
  if(i!==this.cam){this.cam=i;this.static=.18;this.emit('switch')}
 }
 gate(s){
  if(this.monitor||this.out||this.over||this.mode==='breach'||this.intruder)return;
  this.look=s===1?-1:1;this.tilt=0;this.door[s-1]=!this.door[s-1];this.handover?.gate(this,s);this.emit('gate',s);
 }
 bell(){
  if(this.canSeal){
   this.visitors.clamp(this,this.cam-8);this.power-=1;return;
  }
  if(this.canReverse){
   this.visitors.reverse();this.power-=1;this.emit('restore');return;
  }
  if(this.canReset){
   this.trip=false;this.faultCam=-1;this.faultAge=0;this.fixes++;
   this.emit('restore');this.emit('signalBack');this.static=.13;return;
  }
  if(!this.canRing||this.over)return;
  // All three loudspeakers share a battery. The button cannot identify the
  // correct wing for the player. A call on an empty line still spends a charge.
  const side=this.mode==='window'?this.exitSide:this.side;
  const heard=this.cam===0?this.mode==='far'||this.mode==='rest':
   this.mode!=='rest'&&this.cam===side;
  if(heard){
   if(this.mode==='rest')this.delay+=5;
   else if(callHome(this))this.emit('recede',side);
  }
  this.broadcast=this.cam;this.airtime=2.35;
  this.power-=3;this.charge--;this.cool=24;
  this.emit(this.cam?'page':'bell',this.cam);
 }
 knock(){
  this.hits--;this.shake=randomIn(this,.21,.396);this.emit('thud',this.side);
  this.hitAt=this.t+(this.hits?randomIn(this,.235,.644):.41)
 }
 fail(reason){
  this.over=true;this.cause=reason;this.emit('lost',this.side)
 }
 update(dt){
  // Resolve a gate in motion before checking an attack, even on a slow frame.
  while(dt>1e-8&&!this.over){const step=Math.min(1/60,dt);dt-=step;this.tick(step)}
 }
 tick(dt){
  const spec=this.spec;
  this.t+=dt;this.age+=dt;this.time=Math.min(360,this.t*360/spec.length);
  if(this.time>=360){this.over=true;this.emit('won');return}
  this.dropout=Math.max(0,this.dropout-dt);this.silence=Math.max(0,this.silence-dt);
  this.cool=Math.max(0,this.cool-dt);this.shake=Math.max(0,this.shake-dt);this.static=Math.max(0,this.static-dt);
  this.airtime=Math.max(0,this.airtime-dt);this.echoLeft=Math.max(0,this.echoLeft-dt);
  this.afterLight=Math.max(0,this.afterLight-dt);
  if(this.trip)this.faultAge+=dt;
  this.lift=limit(this.lift+(this.monitor?dt:-dt)*2.15);
  if(this.monitor)this.camTime+=dt;
  if(this.intruder){
   const west=this.visitors.mouse.side===1;
   if(this.age>1.48)this.fail(this.intruder==='mouse'?
    '奶鼠从'+(west?'西':'东')+'管钻了进来。看见眼睛就到 '+(west?'10 西':'11 东')+'拐角按 R 封管。错过格栅，去 04 看地板哪边掀开了。':
    '奶蛋从后墙的收件口进来了。听见滚轴转动就看 09，按 R 或点反转。');
   return;
  }
  if(this.level>=2&&this.protectedRun===null&&this.strained&&this.viewing(3)&&this.visitors.mouse.phase==='inside'){
   this.protectedRun=this.visitors.mouse.runs;
  }
  this.power=Math.max(0,this.power-this.draw*dt);
  if(!this.power&&!this.out){
   this.monitor=false;this.out=true;this.dropout=0;this.pending=null;this.trip=false;this.door.fill(false);this.setMode('dead');
   this.emit('drop')
  }
  for(let i=0;i<2;i++)this.closed[i]=limit(this.closed[i]+dt*(this.door[i]?1.95:-1.6));
  if(this.out){
   if(this.age>2.9&&!this.lastKnock){this.lastKnock=true;this.emit('thud',this.side)}
   if(this.age>=this.failsafe)this.fail(this.faultAge>6?'配电箱持续漏电，备用电池耗尽。红灯亮起就切到 07，按 R 复位。':'电源耗尽，两道闸门都失去了制动。听见它走远后就开闸。');
   return;
  }
  if(this.handover?.tick(this,dt))return;
  this.visitors.step(this,dt);
  if(this.intruder)return;
  if(this.t>=this.echoAt&&this.mode==='rest'&&this.delay-this.age>2.4&&!this.pending&&!this.trip&&
     !this.visitors.inDuct&&!this.visitors.channel&&this.visitors.egg.phase!=='edge'&&
     this.visitors.mouse.next>3&&this.visitors.egg.next>7){
   this.echoLeft=1.32;this.echoAt=this.t+40+this.aux()*26;this.emit('echo',this.aux()<.5?1:2);
  }
  if(this.t>this.ambience&&this.dist<10&&!this.byGlass){
   this.ambience=this.t+randomIn(this,10.6,23);
   if(this.rand()<.5){this.emit('drip',this.rand()<.5?1:2)}
   else{this.silence=randomIn(this,.86,1.84);this.emit('settle',0)}
  }
  if(this.mode==='sprint'){
   const push=this.reversing?limit((this.age-.14)/.24):1;
   const delta=Math.min(approach-this.dist,dt*(2.66+this.level*.24)*push);
   this.dist+=delta;this.walk+=delta;
   if(this.walk-this.lastStep>=.43){this.lastStep+=.43;this.emit('step',this.side)}
   if(this.dist>=approach-.0001)atDoor(this);
  }else if(this.mode==='door'){
   if(this.t>this.breathAt){this.emit('breath',this.side);this.breathAt=this.t+2.2}
   const sealed=this.closed[this.side-1]>.96;
   this.peek=sealed?this.peek+dt:0;
   if(this.age>=this.resist&&this.peek>.59){
    this.setMode('impact');
    this.hits=1+Math.floor(this.rand()*4);this.hitAt=0;this.knock();
   }else if(this.age>=this.wait&&!sealed){
    this.setMode('breach');this.monitor=false;this.door[this.side-1]=false;
    this.look=this.side===1?-1:1;this.tilt=0;this.emit('breach',this.side);
   }
  }else if(this.mode==='impact'&&!this.pending){
   // Let the sound decay. Opening a shutter while it is under pressure
   // brings the visitor back to the threshold with a short second chance.
   if(this.closed[this.side-1]<.61&&this.hits>0){
    this.setMode('door');this.wait=2.12;this.peek=0;this.emit('breath',this.side);
   }else if(this.t>=this.hitAt){
    if(this.hits)this.knock();else{this.blocks++;advance(this,dt)}
   }
  }else if(this.mode==='breach'){
   this.dist+=dt*(this.age<.45?1.02:3.52);
   if(this.age>1.05)this.fail(this.handover?.missed?'闸门被另一台值班机打开了。椅子响起时，切到 06，等门闩亮起、联锁接通，再放下监控关闸。':
    (this.side===1?'西闸':'东闸')+'没能及时合上。听到近处的呼吸声就放下监控，转向声音传来的门口，及时落闸。')
  }else advance(this,dt);
 }
}
