import {advance,atDoor,location,point,callHome,randomIn,approach} from './patrol.js';
export const pad=n=>String(n).padStart(2,'0');
export const limit=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const clockText=min=>pad(Math.floor(min/60))+':'+pad(Math.floor(min%60));
export const roster=[
 {name:'第一夜',tag:'玻璃那边',length:142,wait:5.45,note:'西廊和东廊在玻璃后面相通。听见呼吸，照门口。玻璃上的敲击不用关闸。',story:'05:59，西廊传来第二个人的脚步。白班说，四号馆只配了一个人。'},
 {name:'第二夜',tag:'逆向脚步',length:162,wait:4.58,note:'它会折返，甚至横穿转运间。听见继电器响，查 07 的电路。',story:'相机拍到了交接班的人。两个人穿着同一件制服。'},
 {name:'第三夜',tag:'最后的钟',length:181,wait:3.95,note:'报时器只剩一次机会。天亮以前，别让两道闸门一起落下太久。',story:'封条和玻璃都完好无损。展台下多了一把钥匙，刻着你的工号。'}
];
export const rooms=['中央展厅','西回廊','东回廊','值班室','修复室','转运间','配电室'];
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
  this.rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  this.power=100;this.t=0;this.time=0;this.cam=0;this.mode='rest';this.age=0;
  this.delay=randomIn(this,6.26,11.67)-night*1.24;this.door=[false,false];this.closed=[0,0];this.light=0;this.camTime=0;
  this.monitor=false;this.lift=0;this.static=0;this.side=1;this.dist=0;this.walk=0;this.lastStep=0;
  this.recalled=0;this.charge=night===2?1:3;this.cool=0;this.blocks=0;this.out=false;this.over=false;
  this.look=0;this.tilt=0;this.shake=0;this.returned=false;
  this.peek=0;this.retreats=0;this.cycle=0;
  this.kind='';this.bag=[];this.trip=false;this.fixes=0;this.breathAt=0;this.wait=0;
  this.silence=0;this.watched=0;this.pose=0;this.version=0;this.turned=false;this.offset=0;
  this.pending=null;this.dropout=0;this.ambience=randomIn(this,4,10);this.cuts=0;
  this.failsafe=randomIn(this,4.65,8.34);
 }
 get location(){return location(this)}
 get position(){return point(this)??route(this.side,this.dist)}
 get cut(){return limit(Math.min(.43-this.dropout,this.dropout)*8)}
 get canReset(){return this.monitor&&this.cam===6&&!this.out&&this.trip&&!this.over}
 get byGlass(){return this.mode==='window'}
 get draw(){return .273+(this.trip?.215:0)+(this.monitor?.195:0)+(this.light?.62:0)+1.32*(+this.door[0]+ +this.door[1])}
 get canRing(){return !this.pending&&this.monitor&&!this.out&&this.cam===0&&this.charge>0&&this.cool<=0&&this.power>3}
 setMode(m){this.mode=m;this.age=0}
 release(){this.light=0}
 flip(){
  if(this.out||this.over||this.mode==='breach')return;
  this.monitor=!this.monitor;this.release();this.static=.14;this.emit(this.monitor?'up':'down');
 }
 switchTo(i){
  if(this.out||this.over||i<0||i>=rooms.length||this.mode==='breach')return;
  if(!this.monitor)this.flip();
  if(i!==this.cam){this.cam=i;this.static=.18;this.emit('switch')}
 }
 lamp(s){
  if(this.monitor||this.out||this.over||this.mode==='breach')return;
  this.look=s===1?-1:1;this.tilt=0;this.light=s;this.emit('lamp',s)
 }
 gate(s){
  if(this.monitor||this.out||this.over||this.mode==='breach')return;
  this.look=s===1?-1:1;this.tilt=0;this.door[s-1]=!this.door[s-1];this.emit('gate',s);
 }
 bell(){
  if(this.canReset){
   this.trip=false;this.fixes++;this.emit('restore');this.static=.13;return;
  }
  if(!this.canRing||this.over)return;
  this.power-=3;this.charge--;this.cool=30;this.emit('bell');
  if(this.mode==='rest')this.delay+=5;
  else callHome(this);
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
  this.lift=limit(this.lift+(this.monitor?dt:-dt)*2.15);
  if(this.monitor)this.camTime+=dt;
  this.power=Math.max(0,this.power-this.draw*dt);
  if(!this.power&&!this.out){
   this.release();this.monitor=false;this.out=true;this.dropout=0;this.pending=null;this.trip=false;this.door.fill(false);this.setMode('dead');
   this.emit('drop')
  }
  for(let i=0;i<2;i++)this.closed[i]=limit(this.closed[i]+dt*(this.door[i]?1.95:-1.6));
  if(this.out){
   if(this.age>2.9&&!this.lastKnock){this.lastKnock=true;this.emit('thud',this.side)}
   if(this.age>=this.failsafe)this.fail('电源耗尽，两道闸门都失去了制动。听见它走远后就开闸。');
   return;
  }
  if(this.t>this.ambience&&this.dist<10&&!this.byGlass){
   this.ambience=this.t+randomIn(this,10.6,23);
   if(this.rand()<.5){this.emit('drip',this.rand()<.5?1:2)}
   else{this.silence=randomIn(this,.86,1.84);this.emit('settle',0)}
  }
  if(this.mode==='sprint'){
   const delta=Math.min(approach-this.dist,dt*(2.66+this.night*.24));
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
    this.setMode('breach');this.monitor=false;this.release();this.door[this.side-1]=false;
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
   if(this.age>1.05)this.fail((this.side===1?'西闸':'东闸')+'没能及时合上。听到近处的呼吸声就放下监控，照亮门口，及时落闸。')
  }else advance(this,dt);
 }
}
