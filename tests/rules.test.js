import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Shift,route,approach} from '../src/shift.js';

function game(n=0,seed=.2){return new Shift(n,()=>{},()=>seed)}
function until(g,predicate){
 for(let i=0;!predicate(g)&&!g.over&&i<5000;i++)g.update(1/30);
 assert.ok(predicate(g),g.mode+' at '+g.t);
}
test('arrival starts on the gallery floor and stops outside the corresponding gate',()=>{
 for(const side of [1,2]){
  const d=side===1?-1:1;
  for(let s=0;s<=approach;s+=.01){
   let {x,z}=route(side,s);assert.ok(x*d>=0&&x*d<=5.1);if(z>-7.9)assert.ok(x*d>3.5);
   if(s>.01){let a=route(side,s-.01);assert.ok(Math.hypot(x-a.x,z-a.z)<.011)}
  }
  assert.ok(route(side,approach).x*d>3.6);
 }
});
test('a patrol holds its pose and changes stations during a signal cut',()=>{
 const g=game();const start=g.position;
 until(g,q=>q.pending);
 assert.deepEqual(g.position,start);assert.equal(g.mode,'rest');
 until(g,q=>q.mode==='far');assert.equal(g.cut,1);assert.notDeepEqual(g.position,start);
 const fixed=g.position;g.update(1.1);assert.deepEqual(g.position,fixed);
 assert.equal(g.cut,0);
});
test('all feeds work, watching buys a short reprieve and locks the gate controls',()=>{
 const a=game(),b=game();
 for(let i=0;i<11;i++){a.switchTo(i);assert.equal(a.cam,i)}
 for(const bad of [-1,11,1.5,NaN]){a.switchTo(bad);assert.equal(a.cam,10)}
 a.switchTo(0);a.gate(1);assert.equal(a.door[0],false);
 a.update(b.delay+.31);b.update(b.delay+.31);
 assert.equal(a.mode,'rest');assert.equal(b.mode,'far');assert.ok(a.power<b.power);
 a.update(1);assert.equal(a.mode,'far');
});
test('both turns show a retreat and a return rush before the full gate window',()=>{
 for(const [seed,side] of [[23,2],[27,1]]){
  const history=[],g=new Shift(0,(id,s)=>history.push([id,s]),()=>((Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function reach(mode){
   for(let i=0;i<260&&g.mode!==mode&&!g.over;i++)g.update(.25);
   assert.equal(g.mode,mode,'seed '+seed+' at '+g.t);
  }
  reach('near');assert.equal(g.location,side+8);
  reach('door');g.gate(side);reach('back');g.gate(side);
  assert.equal(g.blocks,1);
  reach('near');g.switchTo(side+8);
  assert.equal(g.cam,g.location);reach('feint');
  assert.equal(g.location,side);assert.ok(!g.door[side-1]);
  g.switchTo(side);reach('sprint');assert.ok(g.reversing);
  assert.ok(history.some(([id,s])=>id==='move'&&s===side));
  assert.equal(g.location,side);
  until(g,x=>x.location===side+8);
  assert.equal(g.mode,'sprint');assert.ok(g.dist<approach);
  g.switchTo(side+8);until(g,x=>x.mode==='door');
  assert.equal(g.side,side);assert.ok(g.wait>4.9&&g.age<.04);
  assert.ok(history.some(([id,s])=>id==='breath'&&s===side));
  g.flip();g.update(1);g.gate(side);reach('back');
  assert.equal(g.blocks,2);assert.ok(!g.over);
 }
});
test('a bell can recall a feint before the charge is underway',()=>{
 const g=game();g.setMode('feint');g.dist=7.85;g.side=2;g.delay=2;
 g.switchTo(2);g.bell();assert.equal(g.recalled,1);
 until(g,x=>x.mode==='rest');assert.equal(g.blocks,0);assert.equal(g.dist,0);
});
test('a local announcement can miss; a transfer follows the lit bolt, not the entry',()=>{
 for(const cam of [0,1,2]){
  const g=game(1);g.setMode('window');g.side=1;g.exitSide=2;g.bolt=true;g.delay=5;
  g.switchTo(cam);g.update(.61);assert.equal(g.canRing,true);
  const battery=g.power;g.bell();g.bell();
  assert.equal(g.charge,2);assert.equal(g.power,battery-3);
  assert.equal(g.recalled,cam===2?1:0);assert.equal(g.broadcast,cam);
  assert.equal(g.cool,24);assert.equal(g.canRing,false);
 }
});
test('local camera failures spare emergency equipment and never count as observation',()=>{
 const cams=new Set();
 for(let seed=1;seed<=60;seed++){
   const g=game(2,seed/61);g.delay=100;g.fault();cams.add(g.faultCam);
   assert.ok(![3,6,8,9,10].includes(g.faultCam));
   g.switchTo(g.faultCam);g.update(.8);
   assert.equal(g.viewing(g.cam),false);assert.equal(g.canRing,false);
   g.switchTo(6);g.bell();assert.equal(g.fixes,1);g.update(.5);
   assert.ok(g.viewing(6));assert.equal(g.faultAge,0);
 }
 assert.ok(cams.size>=5);
});
test('looking at either door is free, shutters, monitor and faults still draw power',()=>{
 const g=game();
 for(const look of [-1,1,0]){
  g.look=look;g.update(1);assert.equal(g.draw,.273);
 }
 assert.ok(Math.abs(g.power-(100-3*.273))<1e-8);
 g.gate(1);assert.equal(g.draw,.273+1.32);
 g.gate(2);assert.equal(g.draw,.273+2*1.32);
 g.flip();assert.equal(g.draw,.273+.195+2*1.32);
 g.trip=true;assert.equal(g.draw,.273+.215+.195+2*1.32);
});
test('no door, the wrong door and an unfinished shutter all fail',()=>{
 for(let side of [0,1,2]){
  const g=game();until(g,a=>a.mode==='door');
  g.update(g.wait-.16);
  if(side)g.gate(side===1?g.side:3-g.side);
  g.update(2);assert.equal(g.over,true);assert.ok(g.cause)
 }
});
test('the bell recalls early visitors and has a cooldown, but cannot prevent a breach',()=>{
 const g=game();until(g,q=>q.mode==='far');g.switchTo(0);g.bell();
 assert.equal(g.recalled,1);g.bell();assert.equal(g.charge,2);
 until(g,q=>q.mode==='rest');assert.equal(g.dist,0);
 const h=game();until(h,q=>q.mode==='door');h.switchTo(0);h.bell();assert.equal(h.charge,3);h.update(8);assert.ok(h.over);
});
test('a sprint never burns the last bell or starts a cooldown',()=>{
 const g=game(2,3/4294967296);g.switchTo(0);until(g,q=>q.mode==='sprint');
 const power=g.power;
 assert.equal(g.charge,1);assert.equal(g.canRing,false);g.bell();
 assert.equal(g.power,power);assert.equal(g.cool,0);assert.equal(g.charge,1);
 assert.equal(g.recalled,0);until(g,q=>q.mode==='door');
});
test('intercepting a first approach works in either corner but not on a return',()=>{
 for(const side of [1,2])for(const folded of [false,true]){
  const g=game(1);g.cycle=1;g.folded=folded;g.side=side;
  g.setMode('near');g.delay=2.3;g.dist=11.53;g.switchTo(8+side);
  g.update(2.23);assert.equal(g.mode,folded?'near':'back');
  assert.equal(g.blocks,folded?0:1);
  if(folded){until(g,x=>x.mode==='door');assert.ok(g.wait>4)}
  else {until(g,x=>x.mode==='rest');assert.equal(g.charge,3)}
 }
});
test('holding both gates trips power and releases them',()=>{
 const g=game();g.gate(1);g.gate(2);g.update(36);
 assert.ok(g.out);assert.deepEqual(g.closed,[0,0]);assert.equal(g.power,0);g.update(8);assert.match(g.cause,/电源/)
});
test('two service rooms on opposite ends, transfers both ways, variable impacts and fair nights',()=>{
 const changes=new Set(),knocks=new Set(),appeared=new Set();
 for(let n=0;n<3;n++)for(let i=1;i<=40;i++){
  let hits=0;
  const g=new Shift(n,name=>{if(name==='thud')hits++},()=>i/41);
  let windowSide=0,was='';let leaks=0;
  while(!g.over){
   if(was!==g.mode){
    was=g.mode;appeared.add(was);
   if(was==='window'){windowSide=g.side;assert.ok([1,2].includes(g.exitSide))}
   if(was==='near'&&windowSide){
    assert.equal(g.side,g.exitSide);assert.equal(g.bolt,true);
    changes.add(windowSide+'>'+g.side);windowSide=0
   }
    if(was==='repair')assert.ok(g.position.z<-8.5&&g.position.x<-6);
    if(was==='relay'){leaks++;assert.ok(g.position.z>-5&&g.position.x>6)}
    if(was==='back'){assert.ok(hits>0&&hits<=4);knocks.add(hits);hits=0}
   }
  if(g.mode==='back'&&g.door[g.side-1]&&g.monitor)g.flip();
   if(g.mode==='back'&&g.door[g.side-1])g.gate(g.side);
   if((g.visitors.mouse.phase==='grate'||g.visitors.channel===4)&&!['door','impact','sprint'].includes(g.mode)){
    g.switchTo(8+g.visitors.mouse.side);if(g.viewing(g.cam))g.bell();
   }else if(g.visitors.channel===9&&g.mode!=='door'&&g.mode!=='impact'&&g.mode!=='sprint'){
    g.switchTo(8);if(g.lift===1&&g.static===0)g.bell();
   }else if(g.trip){
    if(!g.monitor){assert.equal(g.canReset,false);g.switchTo(6)}
    else if(g.cam!==6)g.switchTo(6);
    else if(g.lift===1){assert.ok(g.canReset);g.bell();assert.equal(g.trip,false)}
   }else if(g.mode==='far'||g.mode==='window')g.switchTo(g.location);
   else if(g.monitor)g.flip();
   if(g.mode==='door'&&g.age>.76&&!g.door[g.side-1])g.gate(g.side);
   g.update(.1);
  }
  assert.ok(leaks-g.fixes<=1);assert.equal(g.time,360,'night '+n+' seed '+i+' '+g.cause);
  assert.ok(g.power>0);assert.ok(g.blocks>=3);
 }
 assert.equal(changes.size,4);assert.equal(knocks.size,4);
 for(const m of ['sprint','relay','repair','window','back','near','door'])assert.ok(appeared.has(m),m);
});
test('the booth reveals the entry but only the matching lock drives the mouse out',()=>{
 const g=game(1);g.delay=300;g.visitors.mouse.next=0;until(g,q=>q.visitors.channel===4);g.switchTo(4);g.update(2.1);
 assert.equal(g.visitors.channel,4);assert.equal(g.visitors.mouse.focus,0);
 g.switchTo(3);g.update(.97);assert.ok(g.visitors.mouse.wave>.6);
 g.flip();g.update(.2);assert.equal(g.visitors.mouse.focus,0);
 g.switchTo(3);g.update(2.2);assert.equal(g.visitors.channel,4);
 g.switchTo(8+g.visitors.mouse.side);g.bell();g.update(.1);
 assert.equal(g.visitors.channel,0);assert.equal(g.visitors.saved,1);
});
test('shelf observation costs no extra charge and the belt cannot be reversed twice',()=>{
 const g=game(2),e=g.visitors.egg;e.next=0;g.switchTo(7);g.update(2.33);
 assert.equal(e.phase,'shelf');assert.equal(g.visitors.saved,1);
 e.next=0;g.visitors.gap=0;g.flip();g.update(.02);e.next=0;g.update(.05);
 assert.equal(g.visitors.channel,9);g.switchTo(6);g.bell();assert.equal(e.phase,'belt');
 g.switchTo(8);g.update(.61);const energy=g.power;g.bell();g.bell();
 assert.equal(g.power,energy-1);assert.equal(e.phase,'reverse');g.update(1.71);
 assert.equal(e.phase,'shelf');assert.equal(g.visitors.saved,2);
});
test('bypassing the gates is fatal and an attack locks controls',()=>{
 for(const who of ['mouse','egg']){
  const g=game(2);g.delay=100;g.visitors[who].next=0;g.gate(1);g.gate(2);g.update(.03);
  if(who==='egg'){g.visitors.egg.next=0;g.visitors.mouse.next=90}
  until(g,q=>!!q.visitors.channel);assert.equal(g.visitors.channel,who==='mouse'?4:9);
  until(g,q=>!!q.intruder);g.switchTo(8);g.gate(1);
  assert.equal(g.intruder,who);assert.equal(g.monitor,false);assert.deepEqual(g.door,[true,true]);
  g.update(2);assert.ok(g.over);assert.match(g.cause,who==='mouse'?/奶鼠/:/奶蛋/);
 }
});
test('the belt stops while a visitor is at the door and during an outage',()=>{
 const g=game(2);const e=g.visitors.egg;
 e.phase='belt';e.travel=9;e.progress=.84;
 g.setMode('door');g.wait=5;g.update(1.1);assert.equal(e.progress,.84);
 g.power=.01;g.update(3);assert.ok(g.out);assert.equal(e.progress,.84);
 g.bell();assert.ok(!g.canReverse);
});
test('new visitors are absent, not just idle, until their own night',()=>{
 for(const night of [0,1,2]){
  const g=game(night);g.delay=300;
  for(let i=0;i<600&&!g.over;i++){
   const {mouse,egg,channel}=g.visitors;
   assert.equal(mouse.phase==='absent',night<1);
   assert.equal(egg.phase==='absent',night<2);
   if(channel===4){g.switchTo(8+mouse.side);g.bell()}else if(channel===9){g.switchTo(8);g.bell()}else if(g.monitor)g.flip();
   g.update(.2);
  }
  assert.equal(g.over,false);assert.equal(g.visitors.saved>0,night>0);
 }
});
