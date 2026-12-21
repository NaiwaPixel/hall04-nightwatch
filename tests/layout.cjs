const path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright-core');
const exe=process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url=pathToFileURL(path.resolve('dist/Hall04.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:exe,headless:true,args:['--enable-gpu']});
 try{
 const p=await b.newPage({offline:true,hasTouch:true,viewport:{width:1366,height:768}});
 const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const t=Date.now();
 await p.goto(url);await p.waitForFunction(()=>document.body.dataset.screen==='title');
 console.log('Title in',Date.now()-t,'ms');
 await p.locator('#start').tap();await p.waitForFunction(()=>document.querySelector('#now').textContent>'00:00');
 const fps=await p.evaluate(()=>new Promise(ok=>{const times=[];function step(t){times.push(t);if(times.length<45)requestAnimationFrame(step);else ok((44000/(times[44]-times[0])).toFixed(1))}requestAnimationFrame(step)}));
 console.log('First office draw completed, avg over 44 frames',fps);
 await p.touchscreen.tap(683,498);await p.waitForFunction(()=>document.body.classList.contains('feed'));
 await p.locator('[data-cam="2"]').tap();await p.waitForFunction(()=>document.querySelector('#code').textContent==='CAM 03',null,{timeout:2200});
 await p.locator('#flip').tap();await p.waitForTimeout(600);
 for(const [width,height] of [[812,375],[390,844],[320,568],[1536,864]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(240);
  for(const camera of [false,true]){
   if(camera){await p.locator('#flip').tap();await p.waitForTimeout(620)}
   const blocks=await p.evaluate(()=>{
     let failed=[];for(const a of document.querySelectorAll('#live button,#utilities button')){
       const r=a.getBoundingClientRect();if(!r.width||a.disabled)continue;
       if(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==a||r.x<-.1||r.right>innerWidth+.1||r.y<0||r.bottom>innerHeight+.1)failed.push(a.id||a.outerHTML);
     }return failed
   });
   if(blocks.length)errors.push([width,height,camera,blocks]);
   if(width===390||width===812)await p.screenshot({path:'tests/layout'+width+'-'+camera+'.jpg'});
   if(camera){await p.locator('#flip').tap();await p.waitForTimeout(550)}
  }
 }
 assert.equal(await p.evaluate(()=>document.body.dataset.screen),'play');
 await p.locator('#gate1').tap();await p.waitForFunction(()=>document.querySelector('#gate1').getAttribute('aria-pressed')==='true',null,{timeout:2150});
 await p.locator('#pauseBtn').tap();const stamp=await p.locator('#now').textContent();await p.waitForTimeout(550);assert.equal(await p.locator('#now').textContent(),stamp);
 assert.deepEqual(errors,[]);console.log('OK: CRT ray pick, touch, viewports, pause');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
