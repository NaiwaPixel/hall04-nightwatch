const {chromium}=require('playwright-core');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-gpu']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1280,height:800}});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,800));errors.push(m.text().slice(0,120))}});
  await p.goto(pathToFileURL(path.resolve('dist/Exhibits.html')).href);
  await p.waitForSelector('body[data-ready="1"]',{state:'attached',timeout:20000});
  for(const id of ['face','wave','side','back','pair','egg','mouse','duo','spin']){
   await p.locator('#'+id).click();await p.waitForTimeout(id==='wave'?1050:210);
   if(id==='spin'){await p.locator('#spin').click();continue}
   await p.screenshot({path:'dist/Family-'+id+'.jpg',quality:94});
  }
  await p.locator('#eyes').click();
  for(const id of ['mouse','egg','frog']){
   await p.locator('#'+id).click();
   assert.equal(await p.locator('#eyes').getAttribute('aria-pressed'),'true');
   if(id!=='frog')assert.equal(await p.locator('#wave').getAttribute('aria-pressed'),'false');
   await p.screenshot({path:'dist/Eyes-'+id+'.jpg',quality:95});
   if(id!=='frog'){
    await p.locator('#wave').click();await p.waitForTimeout(970);
    assert.equal(await p.locator('#wave').getAttribute('aria-pressed'),'true');
    await p.screenshot({path:'dist/Raised-'+id+'.jpg',quality:95});
    await p.locator('#wave').click();await p.waitForTimeout(970);
   }
  }
  await p.locator('#duo').click();
  await p.setViewportSize({width:390,height:844});await p.locator('#face').click();
  await p.screenshot({path:'dist/Family-mobile.jpg',quality:93});
  assert.deepEqual(errors,[]);console.log('GLB and offline viewer OK');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
