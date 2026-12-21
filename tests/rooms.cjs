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

 await p.evaluate(()=>newNight());
 await tick(2);await snap('shutter');
 for(const i of [1,2,3,4,5,6,7]){
  await tap(String(i));await tick(i===1?8:4);await snap('look'+i);
  assert.equal(await p.locator('#code').textContent(),'CAM 0'+i);
 }
 await tap('1');await tick(69);await snap('lookcut');
 await tap('2');await tick(21);await snap('lookfar');
 await tap('6');await tick(38);await snap('lookwindow');
 await tap('Space');await tick(7);await snap('lookdesk');
 const later=await p.locator('#line').count();
 assert.equal(later,0);assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
