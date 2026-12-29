// Offline WebGL visual smoke test. Only the private browser context contains
// a pre-existing save. See campaign.cjs for the empty-save four-night run.
const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url'),assert=require('node:assert/strict');
const exe=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dir=path.resolve(process.env.HALL_SHOTS||'tests/frames');
const url=pathToFileURL(path.resolve(process.argv[2]||'dist/Hall04.html')).href;
fs.mkdirSync(dir,{recursive:true});
function setup(){
 let queue=[],ms=0;
 window.requestAnimationFrame=f=>queue.push(f);
 Object.defineProperty(performance,'now',{value:()=>ms});
 window.forward=n=>{for(let i=0;i<n;i++){const callbacks=queue;queue=[];ms+=100;callbacks.forEach(f=>f(ms))}};
 localStorage.setItem('naiwa.hall04.watch.settings',JSON.stringify({night:3,calm:false,mute:true,pending:true,done:[true,true,true,true],proof:true}));
}
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--enable-gpu']});
 try{
  const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,650))});
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,420))});
  await p.addInitScript(setup);await p.goto(url);
  await p.waitForFunction(()=>document.body.dataset.screen==='title',null,{polling:100,timeout:30000});
  const go=n=>p.evaluate(n=>window.forward(n),n);
  const click=id=>p.evaluate(id=>{const node=document.getElementById(id);if(!node.getClientRects().length||node.disabled)throw Error('hidden/disabled '+id);node.click()},id);
  const shot=async(name,advance=0)=>{
   await go(advance);
   await p.waitForTimeout(120);
   await p.screenshot({path:path.join(dir,name+'.jpg'),quality:91,animations:'disabled',timeout:10000});
   console.log(name,await p.evaluate(()=>document.body.dataset.screen));
  };
  const size=async(w,h)=>{
   await p.setViewportSize({width:w,height:h});
   await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
   await p.waitForTimeout(60);
  };
  const state=()=>p.evaluate(()=>document.body.dataset.screen);
  const inView=async ids=>{
   for(const id of ids){
    const b=await p.locator('#'+id).boundingBox(),v=p.viewportSize();
    assert.ok(b&&b.y>=0&&b.y+b.height<=v.height&&b.x>=0&&b.x+b.width<=v.width,
      id+' must be in view on '+v.width+'x'+v.height+': '+JSON.stringify(b));
   }
  };
  const tap=async id=>{
   const coords=await p.evaluate(id=>{
    const button=document.getElementById(id);
    button.scrollIntoView({block:'center',behavior:'instant'});
    const r=button.getBoundingClientRect(),x=Math.round(r.x+r.width/2),y=Math.round(r.y+r.height/2);
    if(!r.width||!r.height||button.disabled||!button.contains(document.elementFromPoint(x,y)))throw Error('unreachable '+id+' at '+innerWidth+' x '+innerHeight);
    return [x,y];
   },id);
   await p.touchscreen.tap(...coords);await go(1);
  };
  await shot('title',2);
  await click('start');await shot('choice',3);
  assert.equal(await state(),'handoff');
  if(!process.env.QUICK){
   await size(390,844);await shot('choice390',2);
   await size(568,320);await shot('choice568',2);
   await size(1280,720);await go(1);
  }
  await click('give');
  await shot('key1',6);await shot('guard1',20);await shot('guard2',14);await shot('guard3',17);await shot('guard4',9);
  await shot('dawn1',23);assert.equal(await state(),'won');
  await click('accept');await go(2);await click('record');await shot('archive');
  await click('resumeKey');await go(2);await click('openCase');
  await shot('key2',12);await shot('box',19);await shot('box2',9);
  await shot('print1',17);await shot('print2',28);await shot('print3',19);
  await shot('dawn2',14);assert.equal(await state(),'won');
  await click('accept');await go(2);await click('record');await shot('both');
  await click('accept');
  if(!process.env.QUICK){
   for(const [w,h] of [[320,568],[568,320]]){
    await size(w,h);await go(1);
    const log=w===320?'record':'smallLog';
    await tap(log);await shot('archive'+w);
    await inView(['tapeA','tapeB','resumeKey','accept']);
    await tap('tapeB');await shot('box'+w,38);
    await shot('photograph'+w,21);await shot('shadow'+w,31);
    await tap('skip');assert.equal(await state(),'won');
    await tap('accept');await tap(log);await tap('tapeA');await shot('guard'+w,64);
    await tap('skip');await tap('accept');await tap('start');
    await shot('brief'+w);await inView(['accept','secondary']);
    await tap('secondary');assert.equal(await state(),'title');
   }
   await size(1280,720);await go(1);
  }
  await click('start');await shot('brief');
  await p.evaluate(()=>{
   const old=Math.random;Math.random=()=>.31;
   try{document.getElementById('accept').click()}finally{Math.random=old}
  });
  await shot('desk',4);await shot('call',60);
  await click('flip');await p.locator('[data-cam="3"]').evaluate(e=>e.click());
  await shot('officer',10);
  if(!process.env.QUICK){
   for(const [w,h] of [[390,844],[320,568],[812,375]]){
    await size(w,h);await shot('officer'+w,1);
   }
   await size(1280,720);await go(1);
  }
  await click('flip');await shot('seat',6);
  await p.keyboard.press('6');await shot('lamp',15);
  if(!process.env.QUICK){
   for(const [w,h] of [[390,844],[320,568],[812,375]]){
    await size(w,h);await shot('lamp'+w,1);
   }
   await size(1280,720);await go(1);
  }
  await shot('relay',6);await click('flip');await shot('desk2',5);
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
