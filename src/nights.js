export const roster=[
 {name:'第一夜',tag:'玻璃那边',length:142,wait:5.45,level:0,calls:3,
  note:'今夜只有奶蛙。敲窗后看 06 的门闩灯。西边亮就去 02，东边亮就去 03，广播能把它引走。',
  story:'05:59，西廊传来第二个人的脚步。白班说，四号馆只配了一个人。'},
 {name:'第二夜',tag:'逆向脚步',length:162,wait:4.58,level:1,calls:3,
  note:'奶鼠来了。看清格栅里的眼睛再封管。再次封错，马达会过热。',
  story:'相机拍到了交接班的人。两个人穿着同一件制服。'},
 {name:'第三夜',tag:'最后的钟',length:181,wait:3.95,level:2,calls:1,
  note:'瓷器轻响时看 08 的货架。封错管后，第一次在 04 盯住进屋的奶鼠能减轻过载。今晚只剩一次广播。',
  story:'封条和玻璃都完好无损。展台下多了一把钥匙，刻着你的工号。'},
 {name:'第四夜',tag:'交接班',length:195,wait:3.95,level:2,calls:1,handover:true,
  note:'椅子响时先看 04 的手势，再看 06。等门闩灯亮、联锁接通，放下监控，只关亮灯的一侧。',
  story:'06:00。交接槽开了。有人在等你交出钥匙。'}
];
export const lastNight=roster.length-1;
export const challengeNight=roster.findIndex(n=>n.level===2);
export const storageKey='naiwa.hall04.watch.settings';

// Keep the original key. Positional saves from the three-night build are
// upgraded without awarding a fourth shift or discarding the selected night.
export function readRecord(raw,calm=false){
 let old;
 try{old=JSON.parse(raw)}catch{}
 if(!old||typeof old!=='object')old={};
 const done=roster.map((_,i)=>Array.isArray(old.done)&&old.done[i]===true);
 const cleared=done[lastNight];
 const endings={
  returned:cleared&&old.endings?.returned===true,
  unsealed:cleared&&old.endings?.unsealed===true
 };
 const pending=cleared&&old.pending===true;
 const night=pending?lastNight:Number.isInteger(old.night)&&roster[old.night]?old.night:0;
 return {mute:old.mute===true,calm:typeof old.calm==='boolean'?old.calm:calm,done,night,
  pending,proof:cleared&&(old.proof===true||endings.unsealed),endings,
  practice:Number.isSafeInteger(old.practice)&&old.practice>0?old.practice:0};
}
export function completeShift(record,night,practice=false,proof=false){
 if(practice){record.practice++;return}
 record.done[night]=true;
 record.night=Math.min(lastNight,night+1);
 if(night===lastNight){record.pending=true;record.proof||=proof}
}
export function markEnding(record,id){
 if(!record.done[lastNight]||!['returned','unsealed'].includes(id))return false;
 if(id==='unsealed'&&!record.proof)return false;
 record.endings[id]=true;record.pending=false;
 return true;
}
