// Play the packaged file through the same key and clickable controls as a
// human. Time and the initial RNG draw are deterministic in a clean profile.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const exe=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url=pathToFileURL(path.resolve(process.argv[2]||'dist/Hall04.html')).href;
const dir=path.resolve(process.env.HALL_SHOTS||'tests/frames');
fs.mkdirSync(dir,{recursive:true});
function init(){
 let ms=0,callbacks=[];
 window.requestAnimationFrame=f=>callbacks.push(f);
 Object.defineProperty(performance,'now',{value:()=>ms});
 window.advance=n=>{
  for(let i=0;i<n;i++){const jobs=callbacks;callbacks=[];ms+=200;jobs.forEach(f=>f(ms))}
 };
 window.simulate=({actions,touch})=>{
  for(const key of actions){
   advance(3);
   if(!key||document.body.dataset.screen!=='play')continue;
   if(touch){
    const id={Space:'flip',Q:'gate1',E:'gate2',R:'bell'}[key];
    const btn=id?document.getElementById(id):document.querySelector('[data-cam="'+(key-1)+'"]');
    const r=btn.getBoundingClientRect();
    const x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);
    if(btn.disabled||!r.width||!r.height||!btn.contains(document.elementFromPoint(x,y))){
     throw Error('occluded or disabled control '+key+' at '+document.getElementById('now').textContent);
    }
    return ['play',x,y];
   }else{
    const code=key==='Space'?'Space':typeof key==='number'?(key===11?'Minus':'Digit'+(key%10)):'Key'+key;
    dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));
   }
  }
  return [document.body.dataset.screen,document.getElementById('now').textContent,document.getElementById('message').textContent];
 };
}
(async()=>{
 const {trace}=await import('./shift-trace.mjs');
 const b=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu']});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:1120,height:630}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  await p.addInitScript(init);
  const title=async()=>{await p.waitForFunction(()=>document.body.dataset.screen==='title',null,{polling:100,timeout:32000});await step(2)};
  const state=()=>p.evaluate(()=>document.body.dataset.screen);
  const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('naiwa.hall04.watch.settings')));
  const step=n=>p.evaluate(n=>window.advance(n),n);
  const click=id=>p.evaluate(id=>{
   const el=document.getElementById(id);
   if(!el.getClientRects().length||el.disabled)throw Error(id+' unavailable');
   el.click();
  },id);
  const shot=async name=>{await p.waitForTimeout(100);await p.screenshot({path:path.join(dir,'campaign-'+name+'.jpg'),quality:90,animations:'disabled'})};
  const start=async(id,seed)=>p.evaluate(({id,seed})=>{
   const normal=Math.random;
   let next=true;
   Math.random=()=>{if(next){next=false;return seed/4294967296}return normal()};
   try{document.getElementById(id).click()}finally{Math.random=normal}
  },{id,seed});
  const play=async(n,seed,id,options={})=>{
   const {g,plan,marks,seed:roll}=trace(n,seed,{...options,record:true});
   assert.equal(g.time,360);await start(id,roll);
   assert.equal(await state(),'play');
   const frames=marks.filter(s=>s.round===2&&s.clear&&(s.cam===4||s.cam===6&&s.lamp));
   const show=new Set([frames.find(s=>s.cam===4)?.at,frames.find(s=>s.cam===6)?.at]);
   let i=0;
   while(i<plan.length){
    const next=options.touch?plan.findIndex((k,j)=>j>=i&&!!k):-1;
    const at=Math.min(plan.length,i+22,next<0?Infinity:next+1,...[...show].filter(s=>s>i));
    const info=await p.evaluate(args=>simulate(args),{actions:plan.slice(i,at),touch:!!options.touch});
    if(options.touch&&typeof info[1]==='number')await p.touchscreen.tap(info[1],info[2]);
    i=at;
    if(show.has(i))await shot((options.touch?'control':'proof')+'-'+i);
    if(info[0]!=='play'&&i<plan.length)throw Error('Unexpected end '+JSON.stringify(info));
   }
   console.log('night',n+1,'touch',!!options.touch,'elapsed',await p.locator('#now').textContent(),'screen',await state(),'power',await p.locator('#power').textContent());
  };
  await p.goto(url);await title();
  assert.deepEqual((await saved()).done,[false,false,false,false]);
  await click('soundToggle');
  for(let n=0;n<4;n++){
   if(n===3){
    await click('accept');
    assert.ok(await p.locator('#instructions').isVisible());
   }
   await play(n,n+1,n?'accept':'start');
   assert.equal(await state(),n===3?'handoff':'won');await shot(n+1);
   assert.equal((await saved()).done.filter(Boolean).length,n+1);
  }
  assert.ok((await saved()).proof);assert.ok((await saved()).pending);
  await p.reload();await title();assert.match(await p.locator('#record').textContent(),/4\s*\/\s*4/);
  assert.equal(await p.locator('#startLabel').textContent(),'继续交班');
  await click('start');await step(2);await click('later');await step(2);
  await click('guide');assert.equal(await p.locator('#accept').textContent(),'继续交班');
  await click('accept');await step(2);assert.equal(await state(),'handoff');
  await click('openCase');await step(60);
  assert.ok((await saved()).endings.unsealed);
  await click('accept');await step(1);await click('record');await click('resumeKey');await step(2);
  await click('give');await step(46);
  assert.deepEqual((await saved()).endings,{unsealed:true,returned:true});
  await p.reload();await title();await click('record');await shot('records');
  assert.ok(await p.locator('#tapeA').isEnabled()&&await p.locator('#tapeB').isEnabled());
  await click('tapeA');await step(12);await click('skip');await click('accept');await step(1);
  await p.setViewportSize({width:812,height:375});
  // A second context in the same sandbox: pre-upgrade record with three
  // nights finished but no fourth, no relief evidence and no archived tapes.
  await p.evaluate(()=>localStorage.setItem('naiwa.hall04.watch.settings',JSON.stringify({done:[true,true,true],night:2,calm:true,mute:true})));
  await p.reload();await title();
  assert.deepEqual((await saved()).done,[true,true,true,false]);
  assert.equal(await p.locator('#nightName').textContent(),'第三夜');
  if(process.env.HALL_SHORT!=='1'){
   await play(2,10,'ensemble',{touch:true});
   assert.equal(await state(),'won');assert.equal((await saved()).practice,1);
   assert.equal((await saved()).night,2);
   await click('accept');await step(2);
  }
  await click('nextNight');await click('start');
  await play(3,7,'accept',{inspectDesk:false,touch:true});await step(2);
  assert.equal(await state(),'handoff');assert.ok(await p.locator('#openCase').isDisabled());
  await shot('no-proof');await click('give');await step(46);await click('accept');
  await p.reload();await title();assert.equal((await saved()).endings.returned,true);
  assert.equal((await saved()).endings.unsealed,false);assert.equal((await saved()).proof,false);
  assert.deepEqual(errors,[]);console.log('OK: four nights, saves, practice and both handover branches');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
