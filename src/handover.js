// The fourth watch interrupts a patrol only between encounters. It does not
// spend a player's recovery time, consume patrol RNG, or move a live threat.
const clamp=x=>Math.max(0,Math.min(1,x));
export class Handover {
 constructor(seed){
  let r=seed^0x391eab87;
  this.roll=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296);
  // The first call introduces the desk. Later calls slip between patrols
  // and cannot be timed from the previous night's clock.
  this.windows=[6,55+15*((seed>>>16)/65536),115+20*((seed&65535)/65536)];
  this.round=0;this.active=false;this.proof=false;this.age=0;this.reserve=0;
  this.spin=0;this.seen=false;this.wasThere=false;this.sawLie=false;
  this.sync=0;this.awaiting=false;this.missed=false;
 }
 get ready(){return this.sync>=1}
 get left(){return Math.max(0,this.limit-this.age)}
 get pointing(){return this.active&&this.age>=.65}
 get lamp(){return this.active&&this.age>=this.click}
 get prompt(){return this.active&&!this.ready}
 get openSide(){return this.lamp?this.actual:0}
 start(g){
  this.round++;
  this.active=true;this.awaiting=false;this.missed=false;
  this.actual=this.roll()<.5?1:2;
  // The first hand teaches. At least one subsequent answer is a lie.
  const falseLead=this.round===2||(this.round>2&&(!this.proof||this.roll()<.48));
  this.claim=falseLead?3-this.actual:this.actual;
  this.age=0;this.sync=0;this.looked=0;this.seen=false;this.wasThere=false;this.spin=0;
  this.click=3.1+this.roll()*.65;this.limit=this.click+[9,7.8,6.9][this.round-1];
  this.badClose=g.door[2-this.actual];this.sawLie=false;this.exitAt=Infinity;
  g.setMode('window');g.bolt=false;g.offset=0;g.version++;g.exitSide=this.actual;g.side=this.actual;g.dist=7.89;
  g.static=.14;g.silence=1.2;g.echoLeft=0;
  g.emit('chair');g.emit('glass');
 }
 gate(g,side){
  if((this.active||this.awaiting)&&side!==this.actual&&g.door[side-1])this.badClose=true;
 }
 drop(g){
  if(!this.active||!this.wasThere)return;
  this.wasThere=false;this.spin=.001;
  if(this.round===1||g.cam===3){g.look=.91;g.tilt=-.95}
  g.emit('swivel',2);
 }
 tick(g,dt){
  this.reserve=Math.max(0,this.reserve-dt);
  if(this.spin>0){this.spin+=dt;if(this.spin>2.8)this.spin=0}
  if(this.awaiting){
   if(g.mode==='impact'&&g.pending?.node==='back'){
    this.awaiting=false;
    if(!this.proof&&this.sawLie&&!this.badClose&&!g.door[2-this.actual]){
     this.proof=true;g.emit('proof');
    }
   }else if(g.mode==='breach')this.awaiting=false;
  }
  if(!this.active){
   if(this.round>=this.windows.length||g.t<this.windows[this.round]||g.spec.length-g.t<18)return false;
   const v=g.visitors;
   if(g.mode!=='rest'||g.pending||g.cut||g.trip||v.channel||v.inDuct||v.egg.phase!=='shelf'||v.egg.noise)return false;
   this.start(g);
  }
  this.age+=dt;
  if(g.viewing(3)){
   this.wasThere=true;
   if(this.pointing&&!this.ready){
    this.looked+=dt;
    if(this.looked>=.38)this.seen=true;
   }
  }
  if(this.lamp&&!g.bolt){g.bolt=true;g.emit('bolt',this.actual)}
  if(this.lamp&&!this.ready){
   if(g.viewing(5)){
    this.sync=clamp(this.sync+dt/.72);
    if(this.ready){
     this.sawLie=this.seen&&this.actual!==this.claim;
     this.exitAt=this.age+1.35;
     // The relay's own capacitor carries only the confirmed gate. Cross-
     // checking the other desk first gives enough charge for a slower hand.
     this.reserve=this.seen?5.8:4.8;
     g.emit('transfer',this.actual);
    }
   }else this.sync=0;
  }
  if(this.ready&&this.age>=this.exitAt){
   this.active=false;this.awaiting=true;
   g.side=this.actual;g.folded=true;g.returned=true;
   g.pending={node:'door',side:this.actual};g.dropout=.43;g.cuts++;
   if(g.monitor)g.emit('tune');
  }else if(!this.ready&&this.age>=this.limit){
   // A relay still controlled from the other desk physically releases the
   // shutter. The normal breach sequence then gives a specific postmortem.
   this.active=false;this.missed=true;g.monitor=false;
   g.side=this.actual;g.door[this.actual-1]=false;g.dist=13.38;
   g.look=this.actual===1?-1:1;g.tilt=0;g.setMode('breach');g.emit('breach',this.actual);
  }
  return true;
 }
}
