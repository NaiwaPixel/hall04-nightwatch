import {Shift} from '../src/shift.js';

// node tests/strategies.mjs [seeds]. Same seeds, 600 ms between inputs,
// one key per decision. This measures policies, not human success rates.
const trials=Number(process.argv[2]??300);
if(!Number.isSafeInteger(trials)||trials<1)throw Error('Expected a positive seed count');
const policies=['doors','reset07','legacy','west','east','blindSwap','blindSwap04','inspect','inspect08'];

// Translate game state into player-visible observations. Camera numbers here
// start at 01, like the desk controls. Neither timers nor unobserved positions
// are available to the decision function.
import {observe,controller} from './controller.mjs';
function play(policy,night,seed){
 const g=new Shift(night,()=>{},()=>seed/4294967296);
 const decide=controller(policy,night);
 for(let tick=0;!g.over;tick++){
  g.update(.6);
  if(g.over||g.out||g.intruder)continue;
  const key=decide(observe(g,policy.startsWith('inspect')),tick);
  if(key==='Space')g.flip();
  else if(key==='R')g.bell();
  else if(key==='Q'||key==='E')g.gate(key==='Q'?1:2);
  else if(key)g.switchTo(key-1);
 }
 return g;
}

const rows=[];
for(let night=0;night<3;night++)for(const policy of policies){
 if(night===0&&!['doors','reset07'].includes(policy))continue;
 if(night>0&&policy==='reset07'||night<2&&policy==='inspect08')continue;
 const outcomes={wins:0,frog:0,mouse:0,egg:0,power:0};
 let energy=0,screen=0;
 for(let i=1;i<=trials;i++){
  const g=play(policy,night,Math.imul(i,0x9e3779b1)>>>0);
  if(g.time===360){
   outcomes.wins++;energy+=100-g.power;screen+=g.camTime;
  }else outcomes[g.out?'power':g.intruder||'frog']++;
 }
 const mean=v=>outcomes.wins?Number((v/outcomes.wins).toFixed(1)):'-';
 rows.push({night:night+1,policy,trials,...outcomes,usedOnWin:mean(energy),camSecOnWin:mean(screen)});
}
console.table(rows);
