// Verify the no-storage fallback and recovery from a missed handover.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const exe=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url=pathToFileURL(path.resolve(process.argv[2]||'dist/Hall04.html')).href;
function setup(){
 Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}});
 let time=0,queue=[];
 window.requestAnimationFrame=fn=>queue.push(fn);
 Object.defineProperty(performance,'now',{value:()=>time});
 window.step=n=>{
  for(let i=0;i<n;i++){
   const batch=queue;queue=[];time+=200;
   batch.forEach(fn=>fn(time));
  }
 };
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-gpu']});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:812,height:375},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await p.addInitScript(setup);
  await p.goto(url);
  await p.waitForFunction(()=>document.body.dataset.screen==='title',null,{polling:100,timeout:30000});
  const click=id=>p.evaluate(id=>{
   const b=document.getElementById(id);
   if(!b.getClientRects().length||b.disabled)throw Error('unexpectedly hidden control '+id);
   b.click();
  },id);
  const go=n=>p.evaluate(n=>window.step(n),n);
  const state=()=>p.evaluate(()=>document.body.dataset.screen);
  await go(2);await click('prev');await click('start');
  assert.ok(await p.locator('#saveNotice').isVisible());
  assert.ok(await p.locator('#calm').isChecked());
  await click('accept');await go(36);
  assert.equal(await state(),'play');assert.ok(await p.locator('#interlock').isVisible());
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const clock=await p.locator('#now').textContent();
  assert.ok(await p.locator('#veil').isVisible());
  await go(80);assert.equal(await p.locator('#now').textContent(),clock);
  await p.keyboard.press('Escape');await go(80);
  assert.equal(await state(),'lost');assert.match(await p.locator('#message').textContent(),/06/);
  await click('secondary');assert.ok(await p.locator('#rules').isVisible());
  await p.keyboard.press('Escape');assert.equal(await state(),'lost');
  await click('accept');await go(2);
  assert.equal(await state(),'play');assert.ok(await p.locator('#interlock').isHidden());
  await p.keyboard.press('p');await click('toMenu');await go(2);
  assert.equal(await state(),'title');assert.equal(await p.locator('#nightName').textContent(),'第四夜');
  await click('record');assert.ok(await p.locator('#resumeKey').isHidden());
  assert.ok(await p.locator('#tapeA').isDisabled()&&await p.locator('#tapeB').isDisabled());
  assert.deepEqual(errors,[]);console.log('OK: storage denied, reduced motion, blur, lost cause, retry, unfinished archive');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
