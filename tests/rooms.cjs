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
 window.newNight=(seed=1)=>{Math.random=()=>((Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;document.getElementById('start').click();Math.random=base};
 window.tick=(n,ms=100)=>{for(let i=0;i<n;i++){const callbacks=queue;queue=[];t+=ms;callbacks.forEach(f=>f(t))}}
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

 await p.evaluate(()=>newNight());
 await tick(2);await snap('shutter');
 for(const i of [1,2,3,4,5,6,7,8,9,10,11]){
  await tap(i===10?'0':i===11?'-':String(i));await tick(i===1?8:4);await snap('look'+i);
  assert.equal(await p.locator('#code').textContent(),'CAM '+String(i).padStart(2,'0'));
 }
 await tap('ArrowRight');await tick(1);assert.equal(await p.locator('#code').textContent(),'CAM 01');
 await tap('ArrowLeft');await tick(1);assert.equal(await p.locator('#code').textContent(),'CAM 11');
 await tap('1');await tick(51);await snap('lookcut');
 await tap('2');await tick(21);await snap('lookfar');
 await tap('6');await tick(38);await snap('lookwindow');
 await tap('Space');await tick(7);await snap('lookdesk');
 // Follow two actual turnarounds with the guard controls. The first
 // encounter must be survived before the false retreat can occur.
 for(const [seed,side,first,opened,near,feint] of [[23,2,84,96,176,193],[27,1,94,101,172,191]]){
  await tap('Escape');await click('toMenu');await tick(1);
  await p.evaluate(s=>newNight(s),seed);
  const gate=side===1?'q':'e',corner=side===1?'0':'-';
  let frame=0;
  const go=async target=>{await p.evaluate(n=>tick(n,250),target-frame);frame=target};
  await go(first);await tap(gate);await go(opened);await tap(gate);
  await go(near);await tap(corner);await go(near+6);
  assert.equal(await p.locator('#code').textContent(),'CAM '+(side+9));
  await snap('corner'+(side+9));
  await go(feint);await tap(String(side+1));await go(feint+7);
  await snap('retreat'+(side+1));
  await go(208);await tap(corner);await go(210);
  await snap('dash'+(side+9));await tap('Space');
  await go(216);await tap(gate);await go(229);
  assert.equal(await p.evaluate(()=>document.body.dataset.screen),'play');
  assert.equal(await p.locator('#gate'+side).getAttribute('aria-pressed'),'true');
 }
 const later=await p.locator('#line').count();
 assert.equal(later,0);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
