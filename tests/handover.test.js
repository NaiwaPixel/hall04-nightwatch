import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Shift,roster} from '../src/shift.js';
import {readRecord,completeShift,markEnding,lastNight,challengeNight} from '../src/nights.js';
import {trace} from './shift-trace.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
const fresh=(n=lastNight)=>new Shift(n,()=>{},()=>.314);
const moveToWindow=(g,side)=>{
 g.setMode('window');g.exitSide=side;g.delay=5;g.bolt=false;g.update(.72);
};
test('three-night saves migrate without completion inflation or loss of settings',()=>{
 const r=readRecord(JSON.stringify({mute:true,calm:false,done:[true,false,true],night:2}),true);
 assert.deepEqual(r.done,[true,false,true,false]);
 assert.equal(r.night,2);assert.ok(r.mute&&!r.calm);
 assert.ok(!r.proof&&!r.pending&&!r.endings.returned);
 assert.ok(!markEnding(r,'returned'));assert.ok(!markEnding(r,'unsealed'));
 for(const text of ['invalid','null','[]','42','{}','{"done":"no","night":23,"pending":true,"proof":true}']){
  assert.deepEqual(readRecord(text),readRecord(null));
 }
});
test('challenge clears have a separate counter and never change a pending choice',()=>{
 const r=readRecord(null);completeShift(r,0);completeShift(r,challengeNight,true);
 assert.equal(r.practice,1);assert.deepEqual(r.done,[true,false,false,false]);assert.equal(r.night,1);
 completeShift(r,lastNight);completeShift(r,challengeNight,true,true);
 assert.equal(r.practice,2);assert.equal(r.proof,false);assert.equal(r.pending,true);
 assert.equal(readRecord(JSON.stringify(r)).night,lastNight);
 assert.ok(!markEnding(r,'unsealed'));assert.ok(!markEnding(r,'x'));assert.ok(r.pending);
 assert.ok(markEnding(r,'returned'));assert.ok(!r.pending);
 assert.deepEqual(r.endings,{returned:true,unsealed:false});
 completeShift(r,lastNight,false,true);
 const reloaded=readRecord(JSON.stringify(r));
 assert.ok(reloaded.pending&&reloaded.proof);
 assert.ok(markEnding(reloaded,'unsealed'));assert.ok(reloaded.endings.returned);
 completeShift(reloaded,lastNight,false,false);
 assert.ok(reloaded.proof&&reloaded.endings.unsealed);
});
test('the final shift carries all three exhibits and a single PA charge',()=>{
 assert.equal(roster.length,4);
 const g=fresh();assert.equal(g.charge,1);
 assert.equal(g.visitors.egg.phase,'shelf');assert.equal(g.visitors.mouse.phase,'studio');
 g.switchTo(8);g.visitors.egg.phase='belt';assert.ok(g.canReverse);
 g.bell();assert.equal(g.visitors.egg.phase,'reverse');
 assert.ok(!fresh(2).handover);
});
test('the first training relay leaves an extra two seconds of light, never a stale second signal',()=>{
 const g=fresh(0);moveToWindow(g,2);assert.equal(g.latchSide,2);
 g.setMode('near');g.update(1.96);assert.equal(g.latchSide,2);
 g.update(.06);assert.equal(g.latchSide,0);
 moveToWindow(g,1);assert.equal(g.latchSide,1);g.setMode('near');assert.equal(g.latchSide,0);
 const later=fresh(1);moveToWindow(later,1);later.setMode('near');assert.equal(later.latchSide,0);
});
test('a correct PA is audible as a retreat, a wrong one still spends the charge',()=>{
 for(const cam of [1,2]){
  const events=[],g=new Shift(0,k=>events.push(k),()=>.4);
  moveToWindow(g,2);g.switchTo(cam);g.bell();
  assert.equal(g.charge,2);assert.equal(events.includes('recede'),cam===2);
 }
});
function wrongSeal(g,run=1){
 g.delay=140;
 const v=g.visitors;
 v.sealedSide=0;v.sealLeft=0;
 Object.assign(v.mouse,{phase:'grate',side:2,runs:run,next:3,forced:false});
 g.switchTo(9);g.bell();g.update(.62);
 assert.equal(v.mouse.phase,'inside');assert.ok(g.strained);
}
test('only repeat mistakes on night two overheat, never during door pressure',()=>{
 const g=fresh(1);g.switchTo(9);g.bell();assert.equal(g.mistakes,0);
 wrongSeal(g);near(g.draw,.273+.195+1.32);assert.equal(g.mistakes,1);
 wrongSeal(g,2);near(g.draw,.273+.195+2.07);assert.ok(g.overheated);
 g.setMode('door');near(g.draw,.273+.195);assert.ok(!g.overheated);
 g.setMode('rest');g.visitors.reset(g.visitors.mouse);assert.ok(!g.overheated);
});
test('04 needs a clear picture, then covers half the first overloaded approach only',()=>{
 const g=fresh(2);wrongSeal(g);g.switchTo(3);g.update(.08);
 assert.ok(!g.assisting);g.update(.29);near(g.draw,.273+.195+.66);
 assert.equal(g.protectedRun,1);
 g.switchTo(4);g.update(.24);assert.ok(!g.assisting);
 g.switchTo(3);g.update(.25);assert.ok(g.assisting);
 wrongSeal(g,2);g.switchTo(3);g.update(.33);
 near(g.draw,.273+.195+1.32);assert.ok(!g.assisting);
});
test('the relief never starts during active pipe, belt, pressure or electrical trouble',()=>{
 for(const setup of [
  g=>Object.assign(g.visitors.mouse,{phase:'grate',next:5,side:2}),
  g=>Object.assign(g.visitors.egg,{phase:'belt',travel:8,progress:.2}),
  g=>Object.assign(g.visitors.egg,{phase:'edge',next:5,duration:5}),
  g=>g.fault(),g=>{g.setMode('door');g.wait=4}
 ]){
  const g=fresh();g.t=6.05;setup(g);g.update(.12);assert.ok(!g.handover.active);
 }
});
test('04 is honest first, the latch stays authoritative even when the hand lies',()=>{
 const g=fresh();g.update(6.15);const h=g.handover;
 assert.ok(h.active);assert.equal(h.claim,h.actual);
 const m=g.visitors.mouse.next,e=g.visitors.egg.next;
 g.switchTo(3);g.update(1.56);assert.ok(h.seen);
 g.switchTo(5);g.update(2.09);assert.equal(g.latchSide,h.actual);
 assert.ok(!h.ready);g.update(1);assert.ok(h.ready);
 assert.equal(g.auxiliaryGate,h.actual);
 near(g.visitors.mouse.next,m);near(g.visitors.egg.next,e);
 g.flip();g.gate(h.actual);near(g.draw,.273);
 g.gate(3-h.actual);near(g.draw,.273+1.32);
});
test('switching away from 06 interrupts synchronization and camping both gates still loses',()=>{
 const g=fresh();g.update(6.1);const h=g.handover;
 g.switchTo(5);g.update(h.click+.3);
 assert.ok(h.sync>0&&!h.ready);g.switchTo(3);g.update(.22);
 assert.equal(h.sync,0);g.flip();g.gate(1);g.gate(2);g.update(15);
 assert.ok(g.over&&h.missed);assert.match(g.cause,/06/);
});
test('proof requires a witnessed lie, verified relay and a complete correct block',()=>{
 for(const wrong of [false,true]){
  const g=fresh();const h=g.handover;
  h.round=1;h.start(g);assert.notEqual(h.actual,h.claim);
  g.switchTo(3);g.update(1.8);g.switchTo(5);g.update(2.84);
  assert.ok(h.ready&&h.sawLie);g.flip();
  if(wrong){g.gate(h.claim);g.gate(h.claim)}
  g.gate(h.actual);g.update(1.4);assert.equal(h.proof,false);
  g.update(4.85);assert.equal(g.blocks,1);assert.equal(h.proof,!wrong);
 }
});
test('whole fourth nights support both endings, but the two routes do not share evidence',()=>{
 for(const inspectDesk of [false,true]){
  for(let n=1;n<=12;n++){
   const {g}=trace(3,n,{inspectDesk});
   assert.equal(g.time,360);assert.equal(g.handover.proof,inspectDesk);
   assert.ok(g.handover.round>=2);
  }
 }
});
