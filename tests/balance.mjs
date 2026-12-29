import {trace} from './shift-trace.mjs';
const n=Number(process.argv[2]||300);
if(!Number.isSafeInteger(n)||n<1)throw new TypeError('seed count');
const rows=[];
for(const [night,options,policy] of [
 [1,{wrong:true},'one correction'],[2,{wrong:true},'one correction'],
 [3,{},'compare'],[3,{inspectDesk:false},'relay only'],[3,{skipInterlock:true},'doors without relay'],
 [1,{touch:true},'touch'],[2,{touch:true},'touch'],[3,{touch:true},'touch compare'],
 [3,{touch:true,inspectDesk:false},'touch relay only']
]){
 const counts={night:night+1,policy,wins:0,proof:0,emptyAtDawn:0,power:0,breach:0,mouse:0,egg:0};
 let sum=0;
 for(let i=1;i<=n;i++){
  const {g}=trace(night,i,options);
  if(g.time===360){counts.wins++;if(g.handover?.proof)counts.proof++;sum+=g.power;if(g.out)counts.emptyAtDawn++}
  else counts[g.out?'power':g.intruder||'breach']++;
 }
 counts.avgPower=counts.wins?+(sum/counts.wins).toFixed(2):null;
 rows.push(counts);
}
console.table(rows);
