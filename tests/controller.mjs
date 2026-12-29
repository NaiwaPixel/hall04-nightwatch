function observe(g,inspect){
 const cam=g.monitor?g.cam+1:0;
 const clear=!!cam&&g.viewing(g.cam);
 const {mouse}=g.visitors;
 const cue=g.soundCue;
 const lamp=g.mode==='door'&&!g.door[g.side-1]?g.side:0;
 let seen=0;
 if(inspect&&clear){
  if(mouse.phase==='pipe'&&cam===1+mouse.side)seen=cam-1;
  if(cue==='grate'&&cam===9+mouse.side)seen=cam-9;
  if(cue==='inside'&&cam===4)seen=mouse.side;
 }
 return {cam,clear,cue,lamp,seen,trip:g.trip,offline:g.lostSignal,
  closed:g.door.indexOf(true)+1,locked:!!cam&&g.visitors.sealedSide!==0};
}

function controller(policy,night){
 let reopen=0,side=0,retry=0;
 return (s,tick)=>{
  // Gate reactions and opening times are identical for every policy.
  if(!s.cue||s.cue==='belt'||s.cue==='ceramic'){side=0;retry=0}
  if(s.seen)side=s.seen;
  if(s.lamp){
   if(s.cam)return 'Space';
   reopen=tick+4;
   return s.lamp===1?'Q':'E';
  }
  if(s.closed&&tick>=reopen-1){
   if(s.cam)return 'Space';
   if(tick>=reopen)return s.closed===1?'Q':'E';
   return;
  }
  if(policy==='doors')return;
  const use=n=>s.cam!==n?n:s.clear?'R':undefined;
  const idle=()=>s.cam?'Space':undefined;
  const watch=n=>s.cam===n?undefined:n;
  if(policy==='reset07')return s.trip?use(7):idle();
  if(s.cue==='belt')return use(9);
  if(policy==='legacy'){
   // The old strategy relied on staring at a single camera.
   const feed=night===1&&s.cue==='inside'?4:night===2&&s.cue==='grate'?10:0;
   if(feed)return watch(feed);
   return s.trip&&night===2?use(7):idle();
  }
  if(s.trip)return use(7);
  if(s.cue==='ceramic')return policy==='inspect08'?watch(8):idle();
  if(!s.cue)return idle();
  // Stronger blind baseline: hold 04 while the wrong latch is still locked,
  // then switch to the other side. This policy never reads a rendered frame.
  if(policy==='blindSwap04'&&side===2&&(tick<retry||s.locked))return watch(4);
  if(tick<retry)return idle();
  if(policy.startsWith('inspect')&&!side){
   if(s.cue==='inside')return watch(4);
   // Check the opposite feed only after a clear, empty picture or signal loss.
   const first=s.cue==='pipe'?2:10;
   if(s.cam!==first&&s.cam!==first+1)return first;
   if(s.clear||s.offline)return s.cam===first?first+1:first;
   return;
  }
  const target=policy==='west'?10:policy==='east'?11:9+(side||1);
  if(s.cam===target&&s.locked)return;
  const key=use(target);
  if(key==='R'){
   retry=tick+14; // First attempt after 8 seconds. Busy periods can delay release.
   if(policy.startsWith('blindSwap'))side=target===10?2:1;
  }
  return key;
 };
}

export {observe,controller};
