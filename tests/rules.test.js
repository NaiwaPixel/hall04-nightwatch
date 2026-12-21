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
test('all feeds work, watching buys a short reprieve and releases the lamp',()=>{
 const a=game(),b=game();
 for(let i=0;i<7;i++){a.switchTo(i);assert.equal(a.cam,i)}
 a.switchTo(7);assert.equal(a.cam,6);
 a.flip();a.lamp(1);a.switchTo(0);assert.equal(a.light,0);a.gate(1);assert.equal(a.door[0],false);
 a.update(b.delay+.31);b.update(b.delay+.31);
 assert.equal(a.mode,'rest');assert.equal(b.mode,'far');assert.ok(a.power<b.power);
 a.update(1);assert.equal(a.mode,'far');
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
 const h=game();until(h,q=>q.mode==='door');h.switchTo(0);h.bell();h.update(8);assert.ok(h.over);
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
    if(was==='window')windowSide=g.side;
    if(was==='near'&&windowSide){changes.add(windowSide+'>'+g.side);windowSide=0}
    if(was==='repair')assert.ok(g.position.z<-8.5&&g.position.x<-6);
    if(was==='relay'){leaks++;assert.ok(g.position.z>-5&&g.position.x>6)}
    if(was==='back'){assert.ok(hits>0&&hits<=4);knocks.add(hits);hits=0}
   }
   if(g.trip){
    if(!g.monitor){assert.equal(g.canReset,false);g.switchTo(6)}
    else if(g.cam!==6)g.switchTo(6);
    else if(g.lift===1){assert.ok(g.canReset);g.bell();assert.equal(g.trip,false)}
   }else if(g.mode==='far'||g.mode==='window')g.switchTo(g.location);
   else if(g.monitor)g.flip();
   if(g.mode==='door'&&g.age<.57)g.lamp(g.side);else g.release();
   if(g.mode==='door'&&g.age>.76&&!g.door[g.side-1])g.gate(g.side);
   if(g.mode==='back'&&g.door[g.side-1])g.gate(g.side);
   g.update(.1);
  }
  assert.ok(leaks-g.fixes<=1);assert.equal(g.time,360,'night '+n+' seed '+i+' '+g.cause);
  assert.ok(g.power>0);assert.ok(g.blocks>=3);
 }
 assert.equal(changes.size,4);assert.equal(knocks.size,4);
 for(const m of ['sprint','relay','repair','window','back','near','door'])assert.ok(appeared.has(m),m);
});
