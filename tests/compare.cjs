const {chromium}=require('playwright-core');
const assert=require('node:assert/strict'),fs=require('node:fs');
const path=require('node:path'),{pathToFileURL}=require('node:url');
async function verifyMotion(){
 const T=await import('three');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {waveAngle}=await import('../src/naishu.js');
 const file=fs.readFileSync('dist/Naishu.glb'),offset=20+file.readUInt32LE(12);
 const doc=JSON.parse(file.subarray(20,offset));
 // The offline page checks the textured render. Load geometry and animation
 // here without the browser's image decoder to sample actual GLB keyframes.
 delete doc.images;delete doc.textures;delete doc.materials;
 for(const m of doc.meshes)for(const p of m.primitives)delete p.material;
 globalThis.ProgressEvent??=class extends Event{constructor(type,opts){super(type);Object.assign(this,opts)}};
 doc.buffers[0].uri='data:application/octet-stream;base64,'+file.subarray(offset+8).toString('base64');
 const {scene,animations}=await new GLTFLoader().parseAsync(JSON.stringify(doc),'');
 const arm=scene.getObjectByName('Wave_arm'),left=scene.getObjectByName('Pupil_L'),right=scene.getObjectByName('Pupil_R');
 const mixer=new T.AnimationMixer(scene),clip=animations.find(c=>c.name==='Notice');
 const action=mixer.clipAction(clip);
 action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 for(let i=0;i<=100;i++){
  mixer.setTime(i*clip.duration/100);
  const p=arm.morphTargetInfluences[0];
  assert.ok(Math.abs(arm.rotation.z-waveAngle(p))<.0001,'palm and shoulder out of sync');
  assert.equal(left.morphTargetInfluences[0],right.morphTargetInfluences[0]);
  if(i===0||i===100)assert.ok(p<.001&&left.morphTargetInfluences[0]<.001);
  if(i===55)assert.ok(p>.98&&left.morphTargetInfluences[0]>.98);
 }
 console.log('Naishu.glb Notice clip: checked 101 samples, both eyes, palm turn and rest.');
}
(async()=>{
 await verifyMotion();
 const html=fs.readFileSync('dist/Naishu-Review.html','utf8');
 for(const file of ['dist/Naishu.glb','art/naishu-design.png'])
  assert.ok(html.includes(fs.readFileSync(file).toString('base64')),file+' differs from review');
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--enable-gpu']});
 try{
  const p=await b.newPage({offline:true,viewport:{width:1240,height:862}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message.slice(0,300)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))});
  await p.goto(pathToFileURL(path.resolve('dist/Naishu-Review.html')).href);
  await p.waitForSelector('body[data-ready="1"]',{state:'attached',timeout:20000});
  const snap=async id=>p.locator('main').screenshot({path:'dist/Naishu-'+id+'.jpg',quality:97});
  for(const [id,title] of Object.entries({front:'Compare',portrait:'Face',side:'Side',back:'Back',wave:'Wave'})){
   await p.locator('#'+id).click();
   assert.equal(await p.locator('#'+id).getAttribute('aria-pressed'),'true');
   await snap(title);
   assert.equal(await p.locator('#gaze').isVisible(),id==='portrait');
   if(id==='portrait'){
    // Locate the actual reflected points on the rendered GLB. This catches
    // flipped UVs, a missing shader and both eyes getting the same highlight.
    const highlights=await p.locator('canvas').evaluate(canvas=>{
     const ctx=new OffscreenCanvas(539,345).getContext('2d');
     ctx.drawImage(canvas,0,0,539,345);
     const data=ctx.getImageData(0,0,539,345).data;
     return [133,427].map(cx=>{
      let peak=-1,point;
      for(let y=151;y<202;y++)for(let x=cx-25;x<=cx+25;x++){
       if(((x-cx)/30.7)**2+((y-178)/33.7)**2>.78)continue;
       const red=data[(539*y+x)*4];
       if(red>peak){peak=red;point=[x,y,red]}
      }
      return point;
     });
    });
    highlights.forEach(([x,y,v],i)=>assert.ok(Math.abs(x-(i?413:147))<=3&&Math.abs(y-158)<=3&&v>50,'reflection '+[x,y,v]));
    const rest=await p.locator('canvas').screenshot();
    await p.locator('#gaze').click();
    assert.equal(await p.locator('#gaze').getAttribute('aria-pressed'),'true');
    assert.ok(!rest.equals(await p.locator('canvas').screenshot()),'eyes did not lift');
    await snap('Gaze');
    await p.locator('#align').click();
    assert.ok(rest.equals(await p.locator('canvas').screenshot()),'reset changed neutral expression');
   }
  }
  const box=await p.locator('#model').boundingBox();
  await p.mouse.move(box.x+60,box.y+90);await p.mouse.down();
  await p.mouse.move(box.x+160,box.y+90,{steps:4});await p.mouse.up();
  await p.locator('#blend').fill('50');
  assert.equal(await p.locator('#ghost').evaluate(q=>q.style.opacity),'0.5');
  await p.locator('#align').click();
  assert.equal(await p.locator('#blend').inputValue(),'0');
  await p.setViewportSize({width:390,height:844});
  await p.locator('#front').click();
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await snap('Mobile');
  assert.deepEqual(errors,[]);
  await p.goto(pathToFileURL(path.resolve('dist/Naishu-Review.html')).href+'#portrait');
  await p.waitForSelector('#portrait[aria-pressed="true"]');
  assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await snap('Mobile-Face');
  assert.deepEqual(errors,[]);
  console.log('Verified original sheet, exported GLB, five views, gaze, overlay, controls and mobile.');
 }finally{await b.close()}
})().catch(e=>{console.error(String(e).slice(0,300));process.exitCode=1})
