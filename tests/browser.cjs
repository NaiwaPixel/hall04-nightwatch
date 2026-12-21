const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const url=pathToFileURL(path.resolve(process.argv[2]||'dist/Hall04.html')).href;
const exe=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
function install(){
 let queue=[],t=0;
 window.requestAnimationFrame=f=>queue.push(f);
 Object.defineProperty(window.performance,'now',{value:()=>t});
 let seed=98;
 Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const base=Math.random;
 window.newNight=()=>{Math.random=()=>((Math.imul(1,1664525)+1013904223)>>>0)/4294967296;document.getElementById('start').click();Math.random=base};
 window.tick=(n)=>{for(let i=0;i<n;i++){const callbacks=queue;queue=[];t+=100;callbacks.forEach(f=>f(t))}}
}
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--enable-gpu']});
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:720}});
 const errors=[];
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,1500))});
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
 await p.addInitScript(install);await p.goto(url);
 await p.waitForFunction(()=>document.body.dataset.screen==='title',null,{polling:100,timeout:17000});
 const tick=n=>p.evaluate(n=>tick(n),n);
 const click=id=>p.evaluate(id=>document.getElementById(id).click(),id);
 const tap=k=>p.keyboard.press(k);
 const snap=async name=>{await p.screenshot({path:'tests/'+name+'.jpg',quality:92});console.log(name,await p.evaluate(()=>[document.body.dataset.screen,document.querySelector('#now').textContent]))};
 await tick(3);await snap('title');
 const title=await p.screenshot({clip:{x:720,y:16,width:420,height:368}});
 await tap('m');await tap('m');await p.evaluate(()=>newNight());
 const plan=[[2.7,"Digit1"],[10.38,"Digit2"],[13.13,"Digit5"],[15.31,"Digit6"],[17.8,"Space"],[21.5,"Digit3"],[24.8,"Space"],[25,"KeyD",1],[26.95,"KeyE"],[27.63,"KeyD",0],[30.13,"KeyE"],[31.1,"KeyS"],[32,"Digit4"],[34.62,"Digit1"],[37.93,"Digit3"],[43.18,"Digit7"],[45.36,"KeyR"],[48.67,"Digit3"],[53.2,"Space"],[53.9,"KeyA",1],[55.22,"KeyA",0],[55.56,"KeyD",1],[57.97,"KeyD",0]];
 let at=0;
 for(const [time,k,pressed] of plan){
  const next=Math.round(time*10);await tick(next-at);at=next;
  assert.equal(await p.evaluate(()=>document.querySelector('#line')===null),true);
  if(k==='KeyE'&&time<28)await snap('sight');
  if(k==='KeyE'&&time>=28)await snap('blocked');
  if(k==='Space'&&time<20)await snap('crossing');
  if(k==='KeyR'){
   await snap('reclaim');assert.equal(await p.locator('#bell').isEnabled(),true);
   for(const [width,height] of [[320,568],[390,844],[812,375],[1600,900],[1280,720]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
    const pad=await p.evaluate(()=>document.getElementById('station').getBoundingClientRect().top-document.getElementById('fault').getBoundingClientRect().bottom);
    assert.ok(pad>=0,'fault vs camera station overlap at '+width+' by '+pad);
   }
  }
  if(k==='Digit3'&&time>47)assert.equal(await p.locator('#fault').isVisible(),false);
  if(pressed==null)await tap(k);
  else if(pressed)await p.keyboard.down(k);
  else await p.keyboard.up(k);
 }
 await tick(53);await snap('after');
 assert.equal(await p.evaluate(()=>document.body.dataset.screen),'lost');
 assert.match(await p.locator('#score').textContent(),/01成功阻拦/);
 await click('toMenu');await tick(3);await snap('returned');
 assert.equal(await p.evaluate(()=>document.body.dataset.screen),'title');
 await p.mouse.move(1260,24);await tick(10);
 assert(!title.equals(await p.screenshot({clip:{x:720,y:16,width:420,height:368}})));
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
