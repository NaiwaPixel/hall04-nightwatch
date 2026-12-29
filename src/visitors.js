// Separate random sequence so an extra exhibit never rerolls the main patrol.
// At most one rush at a time. Door encounters suspend active deadlines.
function ease(x){
 x=Math.min(1,Math.max(0,x));
 return x*x*(3-2*x);
}
export const gatePressure=g=>['door','breach','sprint','impact'].includes(g.mode)||g.cut>0;

// Only remember the last six deliberate checks of this shift. Cycling
// through cameras or a burst of static on a held feed is not another visit.
function routine(m,g,dt,visible){
 const cam=g.monitor?g.cam:-1;
 if(m.cam!==cam){m.cam=cam;m.dwell=0}
 if(cam<0||!visible(cam))return false;
 const start=m.dwell;
 m.dwell+=dt;
 if(start<.48&&m.dwell>=.48){
  m.checks.push(cam);
  if(m.checks.length>6)m.checks.shift();
  m.familiar=m.checks.filter(i=>i===cam).length>=3;
 }
 return m.dwell>=.82&&m.familiar;
}

export class Visitors{
 constructor(night,seed){
  this.night=night;
  let v=seed^0x75cacf72;
  this.wait=(base,span)=>base+span*((v=(Math.imul(v,22695477)+1)>>>0)/4294967296);
  // Branch choice and patrol timing use independent streams. Let the first two
  // crossings teach both routes, then prevent runs of three on the same side.
  let branch=seed^0x46c9b57a;
  this.rollSide=()=>((branch=(Math.imul(branch,1664525)+1013904223)>>>0)>>>31)+1;
  this.sealedSide=0;this.sealLeft=0;
  this.mouse={phase:night>0?'studio':'absent',side:0,runs:0,streak:0,next:this.wait(night===1?30:14,6),focus:0,wave:0,
   listen:0,cam:-1,dwell:0,familiar:false,checks:[],traced:false};
  this.egg={phase:night===2?'shelf':'absent',next:this.wait(30,7),focus:0,progress:0,pose:0,creep:0};
  this.gap=0;this.saved=0;
 }
 get channel(){return this.mouse.phase==='inside'?4:this.egg.phase==='belt'?9:0}
 get inDuct(){return this.mouse.phase==='pipe'||this.mouse.phase==='grate'}
 clamp(g,side){
  if(this.sealLeft>0||this.night===0||![1,2].includes(side))return;
  this.sealedSide=side;this.sealLeft=8;g.emit('clamp',side);
  // Closing the empty branch pushes air through the occupied one. It is
  // still possible to recover by keeping the floor register in sight.
  const m=this.mouse;
  if((this.inDuct||m.phase==='inside')&&m.side!==side){
   g.mistakes++;
   m.forced=true;
   if(g.overheated)g.emit('overload',side);
   if(m.phase==='inside')m.deadline=Math.min(m.deadline,5.6);
   else m.next=Math.min(m.next,.55);
  }
 }
 branch(){
  const m=this.mouse;
  const side=m.runs===1||m.streak>=2?3-m.side:this.rollSide();
  m.streak=side===m.side?m.streak+1:1;m.side=side;m.runs++;
 }
 reset(who){
  const egg=who===this.egg;
  const sleeping=egg&&who.phase!=='reverse';
  who.phase=egg?'shelf':'studio';
  who.focus=0;who.progress=0;
  if(egg){who.pose=0;who.creep=0;who.noise=false}else{who.listen=0;who.traced=false;who.forced=false}
  who.next=this.wait((egg?29:32)-5*this.night,12)+(sleeping?16:0);
  this.gap=5-this.night*.9;
 }
 reverse(){
  this.egg.phase='reverse';this.egg.start=this.egg.progress;this.egg.back=0;
  this.saved++;
 }
 change(g,from,to){
  if(g.monitor&&(g.cam===from||g.cam===to)){g.static=.24;g.emit('switch')}
 }
 strike(g,who){
  g.intruder=who;g.pending=null;g.dropout=0;g.monitor=false;g.look=0;g.tilt=0;
  g.setMode('intrusion');g.emit('breach');
 }
 step(g,dt){
  const m=this.mouse,e=this.egg;
  if(this.night===0)return;
  const speed=1+.21*Math.max(0,g.time/120-1)*.5;
  const busy=gatePressure(g);
  const visible=i=>g.viewing(i);
  if(this.sealLeft>0&&!busy){
   this.sealLeft=Math.max(0,this.sealLeft-dt);
   if(!this.sealLeft){g.emit('unclamp',this.sealedSide);this.sealedSide=0}
  }
  this.gap=Math.max(0,this.gap-dt);
  const atRest=!busy&&!this.channel&&!this.inDuct&&this.gap<=0;
  if(this.sealedSide&&this.sealedSide===m.side&&(this.inDuct||m.phase==='inside')){
   const from=m.phase==='inside'?3:m.phase==='pipe'?m.side:8+m.side;
   this.saved++;this.reset(m);this.change(g,from,4);g.emit('latch',m.side);
  }else if(m.phase==='studio'){
   // Watching the workbench pins it there. The booth can't see into the pipe.
   const distracted=routine(m,g,dt,visible);
   const lead=this.night===1?4:5.5;
   m.next=Math.max(0,m.next-dt*speed);
   m.listen=ease(1-m.next/(lead+2.5));
   const opening=m.next<=0||(distracted&&m.next<=lead);
   if(opening&&atRest&&!visible(4)&&e.phase!=='reverse'&&e.phase!=='edge'){
    this.branch();m.phase='pipe';m.next=this.wait(this.night===1?4.5:3.5,1.65);m.focus=0;
    m.listen=0;m.cam=-1;m.dwell=0;
    g.emit('pipe',m.side);this.change(g,4,m.side);
   }
  }else if(m.phase==='pipe'){
   if(visible(m.side))m.focus+=dt;
   // Reading either upstream cover buys two extra seconds at its elbow.
   if(m.focus>=.64)m.traced=true;
   if(!busy&&(m.next-=dt)<=0){
    m.phase='grate';m.focus=0;m.next=this.wait(this.night===1?4.7:3.6,1.05)+(m.traced?2:0);
    if(m.forced)m.next=.55;
    if(this.sealedSide!==m.side)g.emit('grate',m.side);
    this.change(g,m.side,8+m.side);
   }
  }else if(m.phase==='grate'){
   if(!busy&&(m.next-=dt)<=0){
    m.phase='inside';m.focus=0;m.deadline=this.wait(this.night===1?8.5:6.5,1.75);
    if(m.forced)m.deadline=5.6;
    m.reminded=false;g.emit('skitter',0);this.change(g,8+m.side,3);
   }
  }else if(m.phase==='inside'){
   // The chair camera shows which register lifted. It slows the intruder
   // just enough for a second look, but only closing that line drives it out.
   if(!busy){
    m.deadline-=dt*(visible(3)?.45:1);
    if(!m.reminded&&m.deadline<3.3){m.reminded=true;g.emit('skitter',0)}
    if(m.deadline<=0){this.strike(g,'mouse');return}
   }
  }
  const looking=(m.phase==='studio'&&visible(4))||(m.phase==='inside'&&visible(3));
  m.wave=Math.max(0,Math.min(1,m.wave+dt*(looking?.97:-1.92)));
  if(e.phase==='shelf'){
   if(visible(7)&&e.next<=6){
    e.focus+=dt;
    if(e.focus>=1.48){this.saved++;this.reset(e);this.change(g,7,7);return}
   }else{
    if(!g.monitor||g.cam!==7)e.focus=0;
    e.next-=dt*speed;
   }
   // Remain absolutely still until the last few seconds. The first cue
   // is an eye movement, followed by a slow turn towards the lens.
   e.pose=.6*ease(1-e.next/6);
   if(!e.noise&&e.next<=6){e.noise=true;g.emit('ceramic',1)}
   if(e.next<=0){e.phase='edge';e.next=e.duration=this.wait(9-1.8*this.night,4)}
  }else if(e.phase==='edge'){
   if(visible(7))e.focus+=dt;else if(!g.monitor||g.cam!==7)e.focus=0;
   if(e.focus>=1.48){this.saved++;this.reset(e);this.change(g,7,7)}
   else if(atRest&&!visible(7)){
    e.next-=dt*speed;
    const t=1-e.next/e.duration;
    e.pose=.6+.4*ease(t/.56);
    e.creep=ease(t/.78);
    if(e.next<=0){
     e.phase='belt';e.travel=this.wait(14-2.2*this.night,3);
     e.progress=0;e.reminded=false;g.emit('roller',1);this.change(g,7,8);
    }
   }
  }else if(e.phase==='belt'){
   if(!busy)e.progress=Math.min(1,e.progress+dt/e.travel);
   if(!e.reminded&&e.progress>=.6){e.reminded=true;g.emit('roller',0)}
   if(e.progress>=1)this.strike(g,'egg');
  }else if(e.phase==='reverse'){
   e.back=Math.min(1,e.back+dt/1.65);
   e.progress=e.start-(e.start+.34)*e.back*e.back;
   if(e.back>=1)this.reset(e);
  }
 }
}
