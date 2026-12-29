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
 window.newNight=(n=10)=>{Math.random=()=>((Math.imul(n,1664525)+1013904223)>>>0)/4294967296;document.getElementById('ensemble').click();Math.random=base};
 window.tick=(n)=>{for(let i=0;i<n;i++){const callbacks=queue;queue=[];t+=250;callbacks.forEach(f=>f(t))}}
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


 await tick(1);await snap('ensemble');
 const cue=()=>p.locator('#service').evaluate(e=>e.hidden?'':e.dataset.cue);
 const mapHas=cls=>p.locator('#map').evaluate((e,c)=>e.classList.contains(c),cls);
 let frame=0;
 const go=async target=>{assert.ok(target>=frame);await tick(target-frame);frame=target};
 async function begin(){
  await p.evaluate(()=>newNight());frame=0;
  await go(1);assert.equal(await p.locator('#nightId').textContent(),'第三夜');
  if(await p.locator('#soundToggle').getAttribute('aria-pressed')==='true')await tap('m');
  await tap('5');await go(10);await snap('visitor05');
  await tap('8');await go(15);await snap('visitor08');
  await tap('Space');await go(76);
  assert.equal(await cue(),'pipe');assert.doesNotMatch(await p.locator('#service').textContent(),/04|09/);
  await tap('2');await go(81);assert.ok(await mapHas('rattle'));await snap('visitor02');
  await go(88);assert.ok(await mapHas('listenW'));assert.ok(!await mapHas('listenE'));
  await snap('warningGate');await tap('Space');await go(89);await tap('q');await go(102);await tap('q');
  await go(105);await tap('2');await go(112);await tap('0');await go(116);
  assert.equal(await cue(),'grate');await snap('visitor10');
 }
 async function crossing(){
  await begin();
  await tap('Space');await go(141);
  assert.equal(await cue(),'inside');await snap('warning04');
 }
 async function belt(){
  await crossing();
  await tap('4');await go(147);await snap('visitor04');
  assert.equal(await cue(),'inside');await tap('0');await go(149);
  await tap('r');await go(151);assert.ok(await mapHas('sealW'));
  assert.equal(await cue(),'ceramic');await tap('Space');await go(152);await tap('0');
  await go(156);await snap('visitorCorner');
  await go(165);await tap('8');await go(168);await tap('9');await go(203);
  assert.equal(await cue(),'belt');assert.ok(await mapHas('convey'));
  assert.equal(await p.locator('#bell').isEnabled(),true);
  await snap('visitor09');
 }
 await belt();
 await tap('r');await go(205);assert.equal(await cue(),'');
 assert.ok(await mapHas('reversing'));await tap('Escape');await tick(1);
 await p.waitForTimeout(300);await snap('visitorGuide');
 await click('toMenu');await tick(1);
 assert.equal(await p.locator('#nightName').textContent(),'第一夜');
 await begin();await go(119);assert.equal(await cue(),'grate');
 await click('bell');await go(124);assert.equal(await cue(),'ceramic');assert.ok(!await mapHas('rattle'));
 assert.ok(await mapHas('sealW'));assert.equal(await p.locator('#bell').isEnabled(),false);
 await snap('visitorLock');
 await tap('Escape');await click('toMenu');await tick(1);
 for(const who of ['mouse','egg']){
  if(who==='mouse'){
   await crossing();await go(174);
  }else{
   await belt();await go(207);await tap('Space');await go(214);await tap('e');
   await go(227);await tap('e');await go(228);await tap('9');await go(251);await snap('visitorExit');
   await go(269);
  }
  for(let i=0;i<14&&await p.evaluate(()=>document.body.dataset.screen)==='play';i++)await tick(1);
  assert.equal(await p.evaluate(()=>document.body.dataset.screen),'scare');await tick(2);
  await snap('intrusion-'+who);
  await tick(9);assert.equal(await p.evaluate(()=>document.body.dataset.screen),'lost');
  assert.match(await p.locator('#message').textContent(),who==='egg'?/奶蛋/:/奶鼠/);
  await click('toMenu');await tick(1);
 }
 // This starting seed approaches the eastern grille while the transfer room
 // is occupied. Check the actual touch targets and effect of the shared latch.
 await p.evaluate(()=>newNight(2));frame=0;
 await go(57);await tap('6');await go(68);assert.equal(await cue(),'pipe');
 await tap('3');await go(75);await snap('visitor03');
 await tap('-');await go(89);assert.equal(await cue(),'grate');
 assert.equal(await p.locator('#bell span').textContent(),'封东管');
 assert.equal(await p.locator('#bell').isEnabled(),true);
 for(const [width,height] of [[320,568],[640,360],[390,844],[1280,720]]){
  await p.setViewportSize({width,height});await tick(1);
  assert.ok(await p.locator('#bell').evaluate(e=>{
   const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;
  }),'east latch unreachable at '+width);
 }
 // A patrol cut can coincide with the last resize. Verify the reveal
 // after the feed has returned, before sending the clamp input.
 await tick(2);assert.equal(await cue(),'grate');
 assert.ok(await p.locator('#blackout').evaluate(el=>Number(el.style.opacity)===0));
 await snap('visitor11');await p.locator('#bell').click();await tick(2);
 assert.ok(await mapHas('sealE'));assert.ok(!await mapHas('rattle'));await snap('visitorLockE');
 await tap('0');await tick(2);assert.equal(await p.locator('#bell').isEnabled(),false);
 assert.deepEqual(errors,[]);console.log('All three visitors, both branches, return from shortcut OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
