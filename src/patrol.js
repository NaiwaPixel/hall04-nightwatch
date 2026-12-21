import {extension} from './plan.js';
// Each stop is a real place in the hall. The camera loses sync before a
// cut, never while the figure is charging or the shutters are closing.
export const approach=13.38;
export const randomIn=(g,lo,hi)=>lo+(hi-lo)*g.rand();
const stops={
 rest:[0,0],far:[null,5.98],repair:[4,7.89],window:[5,7.89],
 relay:[6,7.89],near:[null,10.25],back:[null,7.9]
};
export function location(g){
 if(g.mode==='sprint')return g.side;
 return stops[g.mode]?.[0]??(stops[g.mode]?g.side:3);
}
export function point(g){
 if(g.mode==='window')return {x:g.offset,z:-4.16,yaw:-g.offset*.21};
 if(g.mode==='repair')return {x:-8.45+g.offset,z:-6.31+extension(-1),yaw:-.72};
 if(g.mode==='relay')return {x:8.54+g.offset,z:-6.49+extension(1),yaw:.73};
}
function choose(g){
 g.cycle++;g.returned=false;g.folded=false;
 // A shuffled deck gives every watch a glass encounter and both service rooms.
 if(!g.bag.length){
  const west=g.rand()<.5;
  g.bag=[west?'relay':'repair','direct','window',west?'repair':'relay'];
  if(g.rand()<.5)[g.bag[2],g.bag[3]]=[g.bag[3],g.bag[2]];
  if(g.rand()<.5)[g.bag[0],g.bag[1]]=[g.bag[1],g.bag[0]];
 }
 g.kind=g.bag.pop();
 const side=g.kind==='repair'?1:g.kind==='relay'?2:g.rand()<.5?1:2;
 cutTo(g,'far',side);
}
function cutTo(g,node,side=g.side){
 g.pending={node,side};
 g.dropout=.43;g.cuts++;if(g.monitor)g.emit('tune');
}
export function callHome(g){
 if(!['far','near','repair','window','relay'].includes(g.mode)||g.pending||g.returned)return false;
 g.returned=true;g.recalled++;cutTo(g,'back');return true;
}
function arrive(g,node,side){
 const hold=(lo,hi)=>randomIn(g,lo,hi)*(1-.101*g.night)*(1-g.time*.00033);
 g.setMode(node);g.side=side;g.version++;g.offset=randomIn(g,-.32,.32);
 g.dist=stops[node]?.[1]??g.dist;
 g.pose=g.rand()*4.45;g.watched=0;g.turned=false;
 switch(node){
 case 'rest':
  g.retreats++;g.delay=hold(3.28,8.24);break;
 case 'far':
  g.delay=hold(2.73,5.42);g.emit('far',side);break;
 case 'repair':
  g.delay=hold(4.06,7.12);g.emit('curtain',side);break;
 case 'relay':
  g.delay=hold(3.11,6.09);g.trip=true;g.emit('trip',side);break;
 case 'window':
  g.delay=hold(3.61,6.32);g.silence=1.43;g.emit('glass');break;
 case 'near':
  g.delay=hold(1.77,4.36);g.emit('step',side);break;
 case 'back':
  g.delay=hold(1.93,4.14);g.emit('scuff',side);break;
 }
}
export function atDoor(g){
 g.dist=approach;g.setMode('door');g.version++;
 g.emit('breath',g.side);g.peek=0;g.silence=.54;
 g.wait=randomIn(g,g.spec.wait-.48,g.spec.wait+.78);
 g.resist=randomIn(g,.96,1.61);g.breathAt=g.t+2.15;
}
export function advance(g,dt){
 if(g.pending){
  if(g.dropout<=.244){
   const {node,side}=g.pending;g.pending=null;
   if(node==='door')atDoor(g);else arrive(g,node,side);
  }
  return;
 }
 if(g.mode==='impact'){
  cutTo(g,'back');
  return;
 }
 // Watching buys a little time, not permanent control. Sometimes it stares
 // into the lens as the rest of the room falls silent.
 if(g.monitor&&g.lift>.97&&g.cam===g.location){
  g.watched+=dt;
  if(g.watched<1.58)g.delay+=dt*.52;
  if(!g.turned&&g.watched>1.05&&g.pose>1.82&&g.mode!=='window'){
   g.turned=true;g.silence=.76;g.emit('settle');
  }
 }
 if(g.age<g.delay)return;
 switch(g.mode){
 case 'rest': choose(g);break;
 case 'far': cutTo(g,g.kind==='direct'?'near':g.kind);break;
 case 'window': cutTo(g,'near',g.rand()<.68?3-g.side:g.side);break;
 case 'repair': case 'relay':
  if(g.night>0&&g.rand()<.38)cutTo(g,'window');else cutTo(g,'near');
  break;
 case 'near':
  if(!g.folded&&g.rand()<.1+.09*g.night){
   g.folded=true;cutTo(g,g.rand()<.53?'window':g.side===1?'repair':'relay');
  }else if(g.night>0&&g.rand()<.29){
   g.setMode('sprint');g.walk=0;g.lastStep=0;g.emit('move',g.side);
  }else cutTo(g,'door');
  break;
 case 'back':
  if(g.night>0&&!g.returned&&!g.folded&&g.rand()<.14*g.night){
   g.folded=true;cutTo(g,'window')
  }else cutTo(g,'rest');
  break;
 }
}
