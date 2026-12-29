import {setWave} from './naishu.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {finishStatue} from './statue.js';

const el=id=>document.getElementById(id),stage=el('stage');
async function run(){
 const loader=new GLTFLoader();
 const read=key=>loader.parseAsync(Uint8Array.from(atob(window.exhibit[key]),c=>c.charCodeAt(0)).buffer,'');
 const [{scene:egg},{scene:mouse},pack]=await Promise.all([read('egg'),read('mouse'),read('frog')]);delete window.exhibit;
 const frog=pack.scene;finishStatue(frog);finishStatue(egg);finishStatue(mouse);
 const mixer=new T.AnimationMixer(frog);mixer.clipAction(pack.animations.find(a=>a.name==='Still')).play();mixer.update(.5);
 const r=new T.WebGLRenderer({antialias:true,alpha:true});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 stage.append(r.domElement);const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.02,40);
 function light(color,value,x,y,z){
  const l=new T.DirectionalLight(color,value);l.position.set(x,y,z);l.target.position.y=.5;scene.add(l,l.target);return l;
 }
 const key=light(0xffdeaf,2.38,-2.3,2.8,1.65);
 key.castShadow=true;key.shadow.mapSize.setScalar(1536);key.shadow.bias=-.0002;key.shadow.normalBias=.0014;
 Object.assign(key.shadow.camera,{left:-2,right:2,bottom:-2,top:2,near:.1,far:8});key.shadow.camera.updateProjectionMatrix();
 light(0x8ddccd,2.18,1.6,1.14,-1.29);light(0xf3bf70,1.65,-1,.71,-1.1);
 light(0xe4f9f3,.39,.26,.93,1.5);
 scene.add(new T.HemisphereLight(0xdaebfd,0x917343,.41));
 const pivot=new T.Group();scene.add(pivot);pivot.add(frog,egg,mouse);
 function shadow(parent,diameter){
  const mesh=new T.Mesh(new T.PlaneGeometry(diameter,diameter),new T.ShaderMaterial({transparent:true,depthWrite:false,
   vertexShader:'varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 q;void main(){gl_FragColor=vec4(.005,.004,.001,.88*exp(-dot(q,q)*23.));}'}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=-.002;parent.add(mesh);return mesh
 }
 const a=shadow(egg,1.62),b=shadow(frog,1.4),c=shadow(mouse,1.28);
 let detail=false,spin=false,mode="duo",rot=0,pitch=.067,zoom=1,frame;
 function render(){
  const w=innerWidth,h=innerHeight,asp=w/h;
  const all=mode==='pair',duo=mode==='duo';
  const field=detail?Math.max(mode==='egg'?.41:mode==='frog'?.28:.325,(mode==='egg'?.545:mode==='frog'?.33:.417)/asp)/zoom:Math.max(all?2.65:duo?1.92:1.57,(all?3.38:duo?2.38:1.25)/asp)/zoom;
  const d=field/(2*Math.tan(cam.fov*Math.PI/360)),cy=detail?(mode==='egg'?.772:mode==='frog'?.837:.711):all?.803:duo?.575:.50;
  cam.aspect=asp;cam.position.set(0,cy+d*Math.sin(pitch),d*Math.cos(pitch));cam.lookAt(0,cy,0);cam.updateProjectionMatrix();
  for(const actor of [egg,mouse,frog])actor.rotation.y=rot;
  frog.visible=all||mode==='frog';egg.visible=duo||all||mode==='egg';mouse.visible=duo||all||mode==='mouse';
  frog.position.set(0,0,all?-.08:0);frog.scale.setScalar(all?1.67:1);
  egg.position.set(all?.907:duo?.495:0,0,all?.22:0);egg.scale.setScalar(all||duo?.945:1);
  mouse.position.set(all?-.951:duo?-.49:0,0,all?.23:0);mouse.scale.setScalar(duo||all?1.15:1);
  a.visible=b.visible=c.visible=pitch>-.01;
  r.render(scene,cam);
 }
 function resize(){r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(innerWidth,innerHeight);render()}
 function select(id){for(const button of document.querySelectorAll('footer nav button:not(#wave)'))button.setAttribute('aria-pressed',button.id===id)}
 function manual(id){cancelAnimationFrame(frame);spin=false;select(id)}
 for(const [id,y] of [['face',0],['side',-Math.PI/2],['back',Math.PI]])el(id).onclick=()=>{manual(id);detail=false;rot=y;pitch=.067;zoom=1;render()};
 const arm=mouse.getObjectByName('Wave_arm');
 const pupils=[mouse,egg].flatMap(model=>['Pupil_L','Pupil_R'].map(key=>model.getObjectByName(key)));
 let wave=0,goal=0,armFrame;
 el('wave').onclick=()=>{
  goal=1-goal;el('wave').setAttribute('aria-pressed',goal>0);
  cancelAnimationFrame(armFrame);
  const start=performance.now(),from=wave,duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:790;
  function lift(now){
   const x=T.MathUtils.clamp((now-start)/duration,0,1);
   wave=from+(goal-from)*x*x*(3-2*x);
   setWave(arm,wave);
   for(const lens of pupils)lens.morphTargetInfluences[0]=T.MathUtils.smoothstep(wave,.09,.51);
   if(!spin)render();
   if(x<1)armFrame=requestAnimationFrame(lift);
  }
  armFrame=requestAnimationFrame(lift);
 };
 for(const [id,title] of Object.entries({frog:'奶蛙',mouse:'奶鼠',egg:'奶蛋',duo:'奶蛋与奶鼠',pair:'四号馆'}))el(id).onclick=()=>{
  if(id!==mode){
   cancelAnimationFrame(armFrame);wave=goal=0;setWave(arm,0);
   for(const lens of pupils)lens.morphTargetInfluences[0]=0;
   el('wave').setAttribute('aria-pressed','false');
  }
  mode=id;for(const button of document.querySelectorAll('header button'))button.setAttribute('aria-pressed',button.id===id);
  el('subject').textContent=title;el('wave').hidden=id==='frog';el('wave').textContent=id==='egg'?'抬眼':'举手';el('catalogue').textContent='HALL 04　 /　'+({frog:'01',mouse:'03',egg:'02',duo:'02 + 03',pair:'01 — 03'})[id];const keep=detail&&id!=='duo'&&id!=='pair';
  el('face').click();if(keep)el('eyes').click()
 };
 el('eyes').onclick=()=>{
  if(detail){el('face').click();return}
  if(mode==='duo'||mode==='pair')el('mouse').click();
  manual('eyes');detail=true;rot=0;pitch=mode==='mouse'?0:.068;zoom=1;render();
 };
 el('spin').onclick=()=>{
  if(spin){manual();return}spin=true;select('spin');let last=performance.now();
  const animate=t=>{rot-=Math.min(70,t-last)*.00053;last=t;render();frame=requestAnimationFrame(animate)};frame=requestAnimationFrame(animate);
 };
 const fingers=new Map(),dist=()=>{const [p,q]=[...fingers.values()];return Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)};
 const scale=f=>{zoom=T.MathUtils.clamp(zoom*f,.64,2.45);render()};
 stage.onpointerdown=e=>{manual();stage.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)};
 stage.onpointermove=e=>{
  const p=fingers.get(e.pointerId);if(!p)return;
  if(fingers.size===2){const prev=dist();fingers.set(e.pointerId,e);if(prev>5)scale(dist()/prev);return}
  rot+=(e.clientX-p.clientX)*.008;pitch=T.MathUtils.clamp(pitch+.006*(e.clientY-p.clientY),-1.45,1.45);
  fingers.set(e.pointerId,e);render();
 };
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=e=>fingers.delete(e.pointerId);
 stage.onwheel=e=>{e.preventDefault();scale(Math.exp(-.001*e.deltaY))};
 if(location.hash==='#mouse')el('mouse').click();
 el('state').textContent='';addEventListener('resize',resize);resize();document.body.dataset.ready='1';
}
run().catch(e=>{el('state').textContent='无法载入模型，请使用开启硬件加速的浏览器。';console.error(e)});
