import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {finishStatue} from './statue.js';
import {setWave} from './naishu.js';

const el=id=>document.getElementById(id);
async function openStudy(){
 const bytes=Uint8Array.from(atob(window.modelFile),c=>c.charCodeAt(0));
 delete window.modelFile;
 const glb=await new GLTFLoader().parseAsync(bytes.buffer,'');
 const actor=glb.scene;
 finishStatue(actor);
 const mount=el('model'),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,0,.02,8);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 // Use the mesh’s baked contact shading under soft studio lights.
 renderer.setPixelRatio(Math.min(2,Math.max(1.6,devicePixelRatio)));
 mount.append(renderer.domElement);
 const arm=actor.getObjectByName('Wave_arm');
 const original=el('source'),ghost=original.cloneNode();ghost.removeAttribute('id');ghost.alt='';
 el('ghost').append(ghost);await original.decode();
 const studio=new T.Group(),portrait=new T.Group();
 scene.add(actor,studio,portrait);camera.position.z=3;
 function light(c,intensity,x,y,z){
  const sun=new T.DirectionalLight(c,intensity);sun.position.set(x,y,z);
  sun.target.position.y=.5;studio.add(sun,sun.target);return sun;
 }
 const key=light(0xfff1da,2.18,-.54,2.9,1.31);
 light(0xffe4ae,3.15,-1.08,1.36,-2.41);light(0x95bcb4,1.55,1.36,1.36,-2.15);
 light(0xffe3ac,.48,.33,1,2);
 studio.add(new T.HemisphereLight(0xfff4de,0x502c0e,.36));
 // Light the close-up with a high pool of light and a small low bounce.
 // Both lights stay in the scene when the model is turned.
 function spot(color,power,y,target,span,height,tilt){
  const bulb=new T.SpotLight(color,power,0,.60,.42);
  bulb.position.set(0,y,.78);bulb.target.position.set(0,target,.17);
  // A soft aperture projected by the lamp. Its falloff follows the
  // curved head, leaving the bottom edges of the eyes in shadow.
  const n=256,filter=new Uint8Array(4*n*n);
  const reach=Math.hypot(.61,y-target)*Math.tan(bulb.angle);
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){
   const x=reach*(2*(u+.5)/n-1),dy=reach*(2*(v+.5)/n-1)-x*tilt;
   const intensity=Math.round(255*Math.exp(-((x/span)**2+(dy/height)**2)));
   filter.set([intensity,intensity,intensity,255],4*(u+n*v));
  }
  bulb.map=new T.DataTexture(filter,n,n);
  bulb.map.magFilter=bulb.map.minFilter=T.LinearFilter;
  bulb.map.needsUpdate=true;
  bulb.shadow.camera.near=.025;
  portrait.add(bulb,bulb.target);
 }
 spot(0xfff0e6,.87,1.028,.791,.136,.046,.128);
 spot(0xffe7bd,.228,.568,.663,.089,.028,.225);
 portrait.add(new T.HemisphereLight(0xffeacd,0x967453,.111));
 // All crops are CSS windows on the same original design sheet.
 // Values: source rectangle, horizontal origin, ground line, px per unit, yaw.
 const views={
  front:[0,0,580,678,289,635,605,0],
  portrait:[0,679,539,345,280,1298.5,1532,0],
  side:[484,0,580,678,290,635,610,-Math.PI/2],
  back:[956,0,580,678,303,635,605,Math.PI],
  wave:[1038,679,498,345,266,390,386,-.294]
 };
 let view='front',ptr=null;
 function render(){renderer.render(scene,camera)}
 function size(){
  renderer.setSize(mount.clientWidth,mount.clientHeight,false);render();
 }
 function align(which){
  view=which;
  const [x,y,w,h,c,g,s,yaw]=views[which];
  const up=which==='wave',close=which==='portrait';
  portrait.visible=close;studio.visible=!close;
  el('row').classList.toggle('portrait',close);
  el('gaze').hidden=!close;
  setGaze(false);
  el('row').classList.toggle('wave',up);
  for(const img of [original,ghost]){
   img.style.left=-100*x/w+'%';img.style.top=-100*y/h+'%';img.style.width=153600/w+'%';
   img.style.maskImage=which==='side'?'linear-gradient(to right,transparent 37%, black 40%,black 63%,transparent 65%)':which==='back'?'linear-gradient(to right,transparent 63%,black 65.5%)':'none';
  }
  for(const key of Object.keys(views))el(key).setAttribute('aria-pressed',key===view);
  Object.assign(camera,{left:-c/s,right:(w-c)/s,top:g/s,bottom:(g-h)/s});
  camera.updateProjectionMatrix();actor.rotation.y=yaw;actor.rotation.x=up?-.154:0;setWave(arm,up?1:0);key.intensity=up?.93:2.18;
  size();
 }
 function setGaze(raised){
  el('gaze').setAttribute('aria-pressed',raised);
  for(const side of ['L','R'])actor.getObjectByName('Pupil_'+side).morphTargetInfluences[0]=Number(raised);
 }
 el('gaze').onclick=()=>{
  setGaze(el('gaze').getAttribute('aria-pressed')!=='true');render();
 };
 for(const key of Object.keys(views))el(key).onclick=()=>align(key);
 el('align').onclick=()=>{align(view);el('blend').value=0;el('blend').oninput()};
 el('blend').oninput=()=>{
  el('ghost').style.opacity=el('blend').value/100;
  el('amount').value=el('blend').value+'%';
 };
 mount.onpointerdown=e=>{mount.setPointerCapture(e.pointerId);ptr=e.clientX};
 mount.onpointermove=e=>{
  if(ptr===null)return;
  actor.rotation.y+=(e.clientX-ptr)*5.2/mount.clientWidth;ptr=e.clientX;render();
 };
 mount.onpointerup=mount.onlostpointercapture=mount.onpointercancel=()=>{ptr=null};
 addEventListener('resize',size);
 el('msg').hidden=true;align(location.hash==='#portrait'?'portrait':'front');
 addEventListener('hashchange',()=>align(location.hash==='#portrait'?'portrait':'front'));
 document.body.dataset.ready='1';
}
openStudy().catch(e=>{el('msg').textContent='请用支持 WebGL 2 的浏览器打开此页。';console.error(e)});
