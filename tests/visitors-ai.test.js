import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Shift} from '../src/shift.js';

function watch(night,seed=.2){
 const cues=[];
 const g=new Shift(night,(event,side)=>cues.push([event,side]),()=>seed);
 // Keep the main patrol on its plinth while testing the two other roles.
 g.delay=300;
 return {g,cues,...g.visitors};
}

test('05 learns repeated checks of one feed without changing the response window',()=>{
 const repeated=watch(1),varied=watch(1);
 for(const [run,sequence] of [[repeated,[1,2,1,2,1]],[varied,[1,2,5,2,1]]]){
  run.mouse.next=9.85;
  for(const i of sequence){run.g.switchTo(i);run.g.update(1.35)}
 }
 assert.equal(repeated.mouse.phase,'pipe');
 assert.equal(varied.mouse.phase,'studio');
 assert.ok(varied.mouse.listen>0&&varied.mouse.listen<1);
 varied.g.update(3.35);
 assert.equal(varied.mouse.phase,'pipe');
 assert.equal(repeated.cues.filter(([event])=>event==='pipe').length,1);
 repeated.g.update(repeated.mouse.next+.1);
 assert.equal(repeated.mouse.phase,'grate');
 repeated.g.update(repeated.mouse.next+.1);
 assert.equal(repeated.mouse.phase,'inside');
 assert.ok(repeated.mouse.deadline>=8);
 assert.equal(repeated.cues.filter(([event])=>event==='skitter').length,1);
 repeated.g.switchTo(3);repeated.g.update(2);
 assert.equal(repeated.mouse.phase,'inside');
 repeated.g.switchTo(8+repeated.mouse.side);repeated.g.bell();repeated.g.update(.1);
 assert.equal(repeated.g.visitors.saved,1);
});

test('static and rapid cycling do not teach a routine, and memory expires',()=>{
 const {g,mouse}=watch(1);
 g.switchTo(1);g.update(1.3);
 g.static=.21;g.update(1.3);
 for(const i of [2,1,2,1,2]){g.switchTo(i);g.update(.29)}
 assert.deepEqual(mouse.checks,[1]);
 for(const i of [5,6,0,2,5,6]){g.switchTo(i);g.update(.92)}
 assert.deepEqual(mouse.checks,[5,6,0,2,5,6]);
 assert.deepEqual(watch(1).mouse.checks,[]);
});

test('05 keeps it in the workshop; the gate pauses all three approach timers',()=>{
 const {g,mouse}=watch(1);
 mouse.next=1.7;g.switchTo(4);g.update(4);
 assert.equal(mouse.phase,'studio');assert.equal(mouse.listen,1);
 g.flip();g.update(.1);
 for(const phase of ['pipe','grate','inside']){
  assert.equal(mouse.phase,phase);
  const key=phase==='inside'?'deadline':'next',remaining=mouse[key];
  g.setMode('door');g.wait=5;g.update(1.2);
  assert.equal(mouse[key],remaining);
  g.setMode('rest');g.delay=300;
  if(phase!=='inside')g.update(remaining+.1);
 }
 assert.equal(g.visitors.channel,4);
});
test('the correct upstream camera buys two seconds for the corresponding corner lock',()=>{
 const early=watch(1),late=watch(1);
 for(const x of [early,late]){
  x.mouse.next=0;x.g.update(.1);
  x.g.switchTo(x===early?x.mouse.side:3-x.mouse.side);x.g.update(x.mouse.next+.25);
  assert.equal(x.mouse.phase,'grate');
 }
 assert.ok(Math.abs(early.mouse.next-late.mouse.next-2)<.001);
 early.g.switchTo(8+early.mouse.side);early.g.update(1.6);
 assert.equal(early.mouse.phase,'grate');early.g.bell();early.g.update(.1);
 assert.equal(early.mouse.phase,'studio');assert.equal(early.g.visitors.saved,1);
 assert.deepEqual(early.cues.map(([s])=>s).filter(s=>['pipe','grate','latch','skitter'].includes(s)),['pipe','grate','latch']);
 late.g.update(late.mouse.next+.1);assert.equal(late.g.visitors.channel,4);
});

test('the office cable only drains on night 3 and pauses during a gate emergency',()=>{
 for(const night of [1,2]){
  const {g,mouse}=watch(night);mouse.next=0;
  g.update(.1);g.update(mouse.next+.1);g.update(mouse.next+.1);
  assert.equal(mouse.phase,'inside');assert.equal(g.cableFault,night===2);
  assert.equal(g.draw,night===2?.273+.86:.273);
  g.setMode('door');g.wait=5;g.update(.8);
  assert.equal(g.draw,.273);
  g.setMode('rest');g.switchTo(3);g.update(2.4);
  assert.equal(mouse.phase,'inside');g.switchTo(8+mouse.side);g.bell();g.update(.1);
  assert.equal(g.cableFault,false);assert.equal(mouse.phase,'studio');
 }
});
test('08 stays still, turns to the lens and reaches the edge before the 09 transfer',()=>{
 const durations=new Set();
 for(const seed of [.15,.37,.68]){
  const {g,mouse,egg,cues}=watch(2,seed);
  mouse.next=120;
  g.update(20);
  assert.equal(egg.pose,0);assert.equal(egg.creep,0);
  g.update(egg.next-3);
  assert.ok(Math.abs(egg.pose-.3)<.01);
  assert.equal(egg.creep,0);
  g.update(3.02);
  assert.equal(egg.phase,'edge');
  durations.add(egg.duration);
  g.update(egg.duration*.4);
  assert.ok(egg.pose>.6&&egg.pose<1);
  assert.ok(egg.creep>.4&&egg.creep<.6);
  g.update(egg.next-.15);
  assert.equal(egg.pose,1);assert.equal(egg.creep,1);
  assert.equal(g.visitors.channel,0);
  g.update(.18);
  assert.equal(g.visitors.channel,9);
  assert.ok(egg.progress<.01);
  assert.equal(cues.filter(([event])=>event==='roller').length,1);
  g.switchTo(8);g.update(.56);g.bell();g.update(1.7);
  assert.equal(egg.phase,'shelf');assert.equal(egg.pose,0);assert.equal(egg.creep,0);
 }
 assert.equal(durations.size,3);
});

test('an empty pipe echo never leaks a position or starts an attack',()=>{
 const {g,mouse,cues}=watch(1);g.echoAt=0;g.update(.1);
 assert.equal(g.soundCue,'pipe');assert.equal(mouse.phase,'studio');assert.equal(mouse.side,0);
 assert.ok(cues.some(([id])=>id==='echo'));
 g.update(1.36);assert.equal(g.soundCue,'');assert.equal(g.visitors.inDuct,false);
});

test('both branches have distinct controls, only one can be sealed at a time',()=>{
 const {g,mouse}=watch(1),seen=new Set();
 for(let i=0;i<5;i++){
  mouse.next=0;g.update(.1);assert.equal(mouse.phase,'pipe');
  const side=mouse.side;seen.add(side);
  g.switchTo(side);g.update(1.33);assert.equal(mouse.traced,true);
  g.switchTo(8+side);g.update(.38);assert.ok(g.canSeal);
  const watts=g.power;
  g.bell();g.switchTo(8+3-side);g.bell();
  assert.equal(g.power,watts-1);assert.equal(g.visitors.sealedSide,side);
  g.update(.03);assert.equal(g.visitors.saved,i+1);assert.equal(mouse.phase,'studio');
  g.flip();g.update(8);assert.equal(g.visitors.sealedSide,0);
 }
 assert.deepEqual(seen,new Set([1,2]));
});

test('a wrong lock accelerates the crossing; a sustained look at 04 allows recovery',()=>{
 for(const recovery of [false,true]){
  const {g,mouse}=watch(1);mouse.next=0;g.update(.1);
  g.switchTo(8+3-mouse.side);g.bell();g.update(1.22);
  assert.equal(mouse.phase,'inside');assert.equal(g.soundCue,'inside');
  assert.ok(g.strained);assert.equal(g.draw,.273+.195+1.32);
  if(recovery)g.switchTo(3);
  g.update(6.95);
  if(!recovery){assert.equal(g.intruder,'mouse');continue}
  assert.equal(g.intruder,null);assert.equal(g.visitors.sealedSide,0);assert.equal(g.strained,false);
  g.switchTo(8+mouse.side);g.update(.31);g.bell();g.update(.1);
  assert.equal(g.visitors.saved,1);assert.equal(mouse.phase,'studio');
 }
});

test('a failed feed cannot calm the egg, 07 restores the picture and stops the leak',()=>{
 const {g,egg}=watch(2);g.fault();g.faultCam=7;egg.next=5.5;g.switchTo(7);g.update(2);
 assert.ok(g.lostSignal);assert.equal(g.soundCue,'ceramic');assert.equal(egg.focus,0);
 g.switchTo(6);g.bell();assert.equal(g.trip,false);assert.equal(g.faultCam,-1);
 g.switchTo(7);g.update(2);assert.equal(egg.pose,0);assert.equal(g.visitors.saved,1);
 assert.equal(g.soundCue,'');assert.equal(g.faultAge,0);
});

test('an egg already at the edge gets the belt before a waiting mouse can cross',()=>{
 const {g,mouse,egg}=watch(2);
 egg.next=0;g.update(.05);
 mouse.next=0;g.update(.45);
 assert.equal(mouse.phase,'studio');assert.equal(egg.phase,'edge');
 g.update(egg.next+.5);
 assert.equal(g.visitors.channel,9);
 g.switchTo(8);g.update(.55);g.bell();g.update(2.1);
 assert.equal(g.visitors.channel,0);
 g.update(4);assert.equal(mouse.phase,'pipe');
 g.update(mouse.next+.1);assert.equal(mouse.phase,'grate');
 g.update(mouse.next+.1);assert.equal(g.visitors.channel,4);
});
