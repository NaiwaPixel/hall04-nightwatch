import {finishEye,finishNaiwaIris} from './eyes.js';
import {createNaishu,setWave} from './naishu.js';
import {railX,onConveyor} from './annex.js';
import {createNaidan} from './naidan.js';
import {extension} from './plan.js';
import {workshop,buildHall} from './architecture.js';
import {furnish} from './desk.js';
import {createRelief} from './relief.js';
import {createFinale} from './finale.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {limit} from './shift.js';

const rad=T.MathUtils.degToRad;
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=t=>{t=limit(t);return t*t*(3-2*t)};
const vec=(...v)=>new T.Vector3(...v);

function glaze(material){
  material.transparent=true;material.depthWrite=false;material.color.setScalar(.001);
  material.onBeforeCompile=s=>{
    // Reflect the fluorescent tube and a much smaller pilot light in the curved eye.
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 r = reflect(-normalize(vViewPosition),normal);
      vec3 d=normalize(vec3(-.56,.56,.72));
      float tube=pow(max(dot(d,r),0.),196.);
      float pin=pow(max(0.,dot(r,normalize(vec3(.67,.12,.82)))),260.);
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),4.);
      float bloom=pow(max(dot(d,r),0.),40.);
      outgoingLight=vec3(.002,.003,.003)+vec3(1.,.84,.57)*(.25*tube+.081*bloom)+vec3(.35,.73,.68)*(.32*pin+.11*rim);
      diffuseColor.a=clamp(.085+.47*tube+.31*pin+.3*bloom+.15*rim,.072,.99);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'monitor-glaze';
}
export function finishStatue(actor){
  const paints={};
  actor.traverse(o=>{
    if(!o.isMesh)return;
    const mat=o.material;paints[mat.name]=mat;
    o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;
    if(mat.name==='Glossy dark lacquer'){glaze(mat);o.castShadow=false;o.renderOrder=2}
    if(mat.name==='Olive iris')finishNaiwaIris(mat)
    if(mat.name==='Obsidian'||mat.name==='Celadon'){o.castShadow=false;finishEye(mat,!!actor.getObjectByName('Wave_arm'))}
    if(mat.name==='Ochre shell'||mat.name==='Aged ochre paint and cream belly'){
      mat.roughness=.89;mat.normalScale.multiplyScalar(mat.name==='Ochre shell'?.62:1.35);
      mat.onBeforeCompile=s=>{
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
          outgoingLight-=.52*reflectedLight.directSpecular;
          outgoingLight=1.03*pow(max(outgoingLight,vec3(.00001)),vec3(1.085,1.082,1.052));
          #include <opaque_fragment>`);
      };
    }
  });
  return paints;
}
function contact(){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
      float spot(vec2 q,vec2 r){q/=r;return exp(-dot(q,q));}
      void main(){
        float s=.50*spot(p,vec2(.25,.163))+.32*spot(p-vec2(.078,.076), vec2(.35,.25));
        s+=.54*spot(vec2(abs(p.x)-.12,p.y+.035),vec2(.07,.118));
        gl_FragColor=vec4(.006,.005,.003,min(.98,s));}`});
  const floor=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  floor.rotation.x=-Math.PI/2;floor.renderOrder=-1;
  return floor;
}
export async function makeStatue(host,encoded,contextLost,enamel){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=renderer.domElement;host.appendChild(canvas);canvas.id='statue';
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost()});
  const raw=atob(encoded),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const gltf=await new GLTFLoader().parseAsync(bytes.buffer,'');
  const scene=new T.Scene(),actor=gltf.scene,cam=new T.PerspectiveCamera(26,16/9,.02,30);
  const floor=contact();floor.position.y=.006;
  scene.add(actor,floor);
  const clips={},mixer=new T.AnimationMixer(actor);
  for(const clip of gltf.animations){
    // Give the full-size figure a longer stride without changing its bind pose or its mesh.
    if(clip.name==='Stalk'){
      const q=new T.Quaternion(),axis=vec(1,0,0),add=new T.Quaternion();
      for(const track of clip.tracks){
        if(!/^Thigh_[LR]\.quaternion$/.test(track.name))continue;
        for(let i=0;i<track.values.length;i+=4){
          q.fromArray(track.values,i);const v=q.x;
          add.setFromAxisAngle(axis,1.13*v);
          q.multiply(add).normalize().toArray(track.values,i)
        }
      }
    }
    clips[clip.name]=mixer.clipAction(clip);
  }
  let current,prior,fade=0;
  const paints=finishStatue(actor);
  const egg=createNaidan(paints['Aged ochre paint and cream belly']);
  const glaze=await new T.TextureLoader().loadAsync(enamel);
  glaze.colorSpace=T.SRGBColorSpace;glaze.flipY=false;
  const mouse=createNaishu(new T.MeshStandardMaterial({map:glaze,roughness:.82}));
  function pose(name,t,dt=1){
    const act=clips[name];
    if(current!==act){
      prior?.stop();prior=dt<.35?current:null;
      if(!prior)mixer.stopAllAction();
      fade=prior?0:1;current=act.reset().play();act.paused=true
    }
    fade=limit(fade+dt/(name==='Surge'?.15:.33));
    act.setEffectiveWeight(smooth(fade));
    if(prior){
      prior.setEffectiveWeight(1-smooth(fade));
      if(fade>=1){prior.stop();prior=null}
    }
    act.time=Math.min(act.getClip().duration-.0001,Math.max(0,t));mixer.update(0);
  }
  function lamp(color,x,y,z){
    const l=new T.DirectionalLight(color,1);l.target.position.set(0,.5,.10);
    l.position.copy(l.target.position).add(vec(x,y,z));scene.add(l,l.target);return l;
  }
  const key=lamp(0xffddab,-1.2,1.16,.65),rim=lamp(0x8bdcc7,1.15,.61,-1.03);
  const edge=lamp(0xffaf49,-.84,.26,-.99),front=lamp(0xe4fffd,.22,.33,1.2);
  const soft=new T.HemisphereLight(0xd7edff,0x987041,.21);scene.add(soft);
  key.castShadow=true;key.shadow.mapSize.setScalar(768);key.shadow.normalBias=.00125;
  key.shadow.bias=-.00023;key.shadow.intensity=.75;key.shadow.radius=3;
  Object.assign(key.shadow.camera,{left:-.75,right:.75,bottom:-.75,top:.75,near:.12,far:4.1});
  key.shadow.camera.updateProjectionMatrix();

  let cw=0,ch=0,small=false,aspect=16/9,quality=1,worldW=0,worldH=0,prevDraw='';
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    worldW=w;worldH=h;aspect=w/h;small=matchMedia('(max-aspect-ratio:1/1),(max-width:740px) and (min-height:581px)').matches;
    const s=Math.min(devicePixelRatio||1,1.85,Math.sqrt(2800000/(w*h)))*quality;
    cw=Math.ceil(w*s);ch=Math.ceil(h*s);renderer.setSize(cw,ch,false);prevDraw='';
  }
  function camera(x,y,field,up,center=.5,z=.065,fov=26){
    const pitch=rad(up),dist=.5*field/Math.tan(rad(fov)/2);
    cam.fov=fov;cam.aspect=aspect;
    cam.position.set(0,center+Math.sin(pitch)*dist,z+Math.cos(pitch)*dist);
    cam.lookAt(0,center,z);
    cam.setViewOffset(cw,ch,(.5-x)*cw,(.5-y)*ch,cw,ch);
    cam.updateProjectionMatrix();
  }
  function lights(k,r,e,f,a,t,game=true){
    const watt=1+.018*Math.sin(t*22)+.031*Math.sin(t*7.33);
    key.intensity=k*watt;rim.intensity=r;edge.intensity=e;front.intensity=f;soft.intensity=a;
    key.position.set(-1.2,game?1.66:1.38,game?.68:.44);
    key.color.set(game?0xffdea5:0xffdda6);rim.color.set(game?0x82b6a9:0x7ddfcf);
  }

  const level=new T.Scene(),k=workshop(level),hall=buildHall(k);
  const buffer=new T.WebGLRenderTarget(480,270,{depthBuffer:true});
  const desk=furnish(k,buffer.texture);
  const relief=createRelief(k);
  const finale=createFinale(k,relief);
  const live=k.group(level);
  const smallActors=[egg,mouse].map((model,i)=>{
    const group=k.group(level);group.add(model);
    const shadow=k.ao(group,0,.002,0,i?1.31:1.43,i?.92:1.14);
    const irises=['Iris_L','Iris_R'].map(n=>model.getObjectByName(n));
    const pupils=['Pupil_L','Pupil_R'].map(n=>model.getObjectByName(n));
    return {group,model,shadow,irises,pupils};
  });
  const smallFill=k.light(level,0,2,-.66,0xffd889,0,3.12);
  const forearm=mouse.getObjectByName('Wave_arm');
  const place=(slot,x,y,z,size,angle,up,h,v)=>{
   const {group,model,shadow}=smallActors[slot];
   group.position.set(x,y,z);group.scale.setScalar(size);group.rotation.y=angle+h*.34;
   model.rotation.set(up+v*.24,0,0);model.position.y=Math.abs(Math.sin(up))*.136;
   shadow.visible=true;group.visible=true;

  };
  function exhibits(g){
   const {mouse:m,egg:e}=g.visitors;
   // Keep the low, quiet gaze of the study when waving in the distance.
   const watchMouse=g.intruder==='mouse'?1:Math.max(.36*smooth((m.wave-.18)*3.6),m.listen);
   const watchEgg=g.intruder==='egg'?1:e.phase==='belt'?1-smooth(e.progress):e.phase==='reverse'?0:smooth(e.pose*1.85);
   for(const p of smallActors[1].pupils)p.morphTargetInfluences[0]=watchMouse;
   for(const p of smallActors[0].pupils)p.morphTargetInfluences[0]=watchEgg;
   live.visible=!g.intruder;
   for(const item of smallActors)item.group.visible=false;
   smallFill.intensity=0;
   if(g.out)return;
   setWave(forearm,smooth(m.wave));
   if(g.intruder){
    const i=g.intruder==='mouse'?1:0,arrival=smooth((g.age-.37)/.39);
    const height=i?.556:.479;
    if(g.age>.37){
     place(i,0,1.35,-1.019,height,.27*(1-arrival),.12*arrival,0,.11);
     smallFill.position.set(-.31,2.02,-.27);smallFill.intensity=.95*arrival;
     setWave(forearm,smooth(g.age-.56));
    }
    return;
   }
   const remote=g.monitor||g.lift>.02;
   if(m.phase==='studio'&&remote&&g.cam===4){
    place(1,-9.65,.889,-9.38,.788,mix(-.27-.39*smooth(m.wave),-.80,m.listen),-.155-.15*m.listen,-.15,-.32);
    smallFill.position.set(-10.15,2.23,-8.75);smallFill.intensity=1.77;
   }else if(m.phase==='inside'){
    const east=m.side===2;
    place(1,east?2:-.65,1.143,1.06,.96,(east?-1:1)*(.59+.16*smooth(m.wave)),-.161,-.03,-.28);
    smallFill.position.set(east?1.49:-.41,2.43,1.96);smallFill.intensity=1.17;
   }
   if(!remote||(g.cam!==7&&g.cam!==8&&g.cam!==3)||e.phase==='absent')return;
   if(e.phase==='shelf'||e.phase==='edge'){
    if(g.cam!==7)return;
    const turn=smooth((e.pose-.14)/.72),reach=e.creep;
    place(0,railX+mix(-.086,.02,reach),1.061,mix(-5.986,-5.51,reach),.82,
      mix(-.49,.084,turn),-.094*reach,mix(.204,-.01,turn),-.097);
   }else{
    const p=e.progress,[x,z,yaw]=onConveyor(p);
    const glance=Math.atan2(-1.7-x,8.92-z);
    const turn=mix(glance,yaw-2*Math.PI,smooth((p-.70)/.19));
    place(0,x,.902,z,.82,turn,-.117-.116*smooth((.69-p)/.33)-.24*smooth((p-.82)/.18),0,-.167-p*.154);
    if(m.phase!=='inside'){
     smallFill.position.set(x-.26,2.17,z+(p>.85?-.41:.74));
     smallFill.intensity=p>.85?1.24:.52;
    }
   }
  }
  level.background=new T.Color(0x060908);level.fog=new T.FogExp2(0x132524,.059);
  const eye=new T.PerspectiveCamera(58,1,.026,39),cctv=new T.PerspectiveCamera(46,16/9,.08,38);
  // The rig and the contact shadow travel together in real-world coordinates.
  const sideFill=k.add(level,new T.PointLight(0xffd3a2,.62,3.4,1.7),0,2,0);
  const at=new T.Vector3(),to=new T.Vector3();
  const ray=new T.Raycaster(),pickable=[desk.crt,...hall.targets];
  let yaw=0,pitch=0,prevVersion=-1,prevT=0,prevRun;
  function pick(x,y){
    ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},eye);
    const m=ray.intersectObjects(pickable,false)[0];return m?.object.userData;
  }
  function feedCamera(ch,t,asp,calm){
    const a=calm?0:Math.sin(.57*t)*.19;
    // Shift the sensor crop, not the actual mounting point, on narrow screens.
    const narrow=smooth((1.19-asp)/.76),short=narrow*smooth((768-worldH)/200);
    // In landscape the minimum map width is 246px. Move east-side details
    // into the clear area without changing the geometry or camera mount.
    const mapInset=asp>1?limit((246/worldW-.233)+.23*Math.max(0,1.55-asp),0,.28):0;
    let cropX=0,cropY=0;
    if(!ch){
      cctv.position.set(.14,2.93,-8.098);to.set(a*.59,1.37,-9.96);cctv.fov=59;
    }else if(ch<3){
      const d=ch===1?-1:1;
      cctv.position.set(d*4.86,2.72,-3.56);to.set(d*(4.44+.31*narrow)+a*.32,1.18,-7.69);cctv.fov=50;
      if(d>0)cropX=mapInset;
      cropY=short*.19;
    }else if(ch===9||ch===10){
      const d=ch===9?-1:1;
      // Fixed lenses on the lintels, looking diagonally across the last
      // turn. The office and the other approach remain out of sight.
      cctv.position.set(d*3.39,2.42,.19);to.set(d*4.74,1.05,-1.94);cctv.fov=63;
      if(d>0)cropX=mapInset;
      cropY=short*.14;
    }else if(ch===3){
      // Keep the receiving tray and the trolley in view above the mobile map.
      cctv.position.set(.675,3.51,2.28);
      to.set(.675,.72,mix(.89,1.61,narrow));cctv.fov=83+20*narrow;
      const arrival=smooth((prevRun.visitors.egg.progress-.66)/.18);
      const m=prevRun.visitors.mouse;
      if(m.phase==='inside')cropX=m.side===2?narrow*.28+mapInset*1.48:-narrow*.28;
      cropY=short*.151*arrival;
      // The relay overrides the optical zoom, not the physical camera.
      if(prevRun.handover?.active){
       to.set(1.12+.21*(1-narrow),.973,.153);
       cctv.fov=38+34*narrow;cropX=0;cropY=.035+.101*narrow;
      }
    }else if(ch===7){
      cctv.position.set(railX+.14,1.684,-3.71);to.set(railX+.04+a*.18,1.497,-5.71);cctv.fov=37;
    }else if(ch===8){
      const e=prevRun.visitors.egg,moving=e.phase==='belt'||e.phase==='reverse';
      const [x,z]=onConveyor(moving?limit(e.progress):.49);
      const pan=.15+.85*smooth((1.65-asp)/.99);
      cctv.position.set(-1.7,2.86,8.92);
      to.set(mix(-1.23,x,pan),mix(1.32,.898,pan),mix(5.37,z,pan));cctv.fov=56;
      cropY=short*.088;
    }else if(ch===5){
      cctv.position.set(2.72,2.78,-7.64);to.set(0,1.25,-4.94);cctv.fov=49;
      if(prevRun.handover?.active){
       to.set(-1.21,1.84,-4.03);
       cctv.fov=36+10*narrow;cropY=.055*narrow;
      }else if(narrow>0)to.lerp(vec(-1.21,1.8,-4.03),narrow);
    }else{
      const d=ch===4?-1:1;
      const shift=extension(d);
      cctv.position.set(10.98*d,2.71,-3.96+shift);to.set(8.41*d,1.22,-6.24+shift);cctv.fov=51;
    }
    cctv.aspect=asp;
    if(asp<1)cctv.fov+=11;
    if(cropX||cropY)cctv.setViewOffset(asp,1,cropX*asp,cropY,asp,1);
    else if(cctv.view?.enabled)cctv.clearViewOffset();
    cctv.lookAt(to);cctv.updateProjectionMatrix();
  }
  function deskCamera(g,t,dt,calm,lift){
    const smoothTurn=1-Math.exp(-dt*(calm?6.4:8.2));
    yaw+=smoothTurn*(g.look-yaw);pitch+=smoothTurn*(g.tilt-pitch);
    const shake=calm?0:g.shake*.013;
    const angle=yaw*1.238,breath=calm?0:Math.sin(t*1.72)*.007;
    at.set(.265*yaw,1.534+breath+.037*Math.abs(yaw),.643-.084*yaw*yaw);
    to.set(3*Math.sin(angle)+at.x,at.y-.594+pitch*.672+.035*Math.abs(yaw)+shake*Math.sin(t*99),at.z-3*Math.cos(angle));
    if(g.handover?.spin>0&&!calm){
      const focus=1-smooth((g.handover.spin-1.25)/1.35);
      to.y-=1.71*focus*smooth((yaw-.45)/.33)*smooth((-pitch-.5)/.31);
    }
    // Move the player's eyes to the glass. The last few centimetres fill the entire viewport.
    const k=smooth(lift);
    at.lerp(new T.Vector3(0,1.056,-.346),k);
    to.lerp(new T.Vector3(0,1.056,-.69),k);
    eye.position.copy(at);eye.lookAt(to);eye.rotateZ(shake*Math.cos(t*90)-.005*yaw);
    eye.aspect=aspect;eye.fov=mix(54.3+Math.max(0,1.5-aspect)*18+Math.abs(yaw)*4,49,k);
    eye.updateProjectionMatrix();
  }
  function play(g,t,calm){
    if(prevRun!==g){
      prevRun=g;prevT=0;prevVersion=-1;yaw=0;pitch=0;
      if(actor.parent!==live){live.add(actor,floor);live.scale.setScalar(1.91)}
      actor.scale.setScalar(1);
    }
    const dt=Math.min(.22,g.t-prevT);prevT=g.t;
    const {x,z,yaw:angle}=g.position;
    const s=g.side===1?-1:1,changed=g.version!==prevVersion;
    prevVersion=g.version;
    const rush=g.mode==='breach',blend=changed?1:dt;
    // Never interpolate across a missing frame, even on a slow GPU.
    let facing=angle;
    if(g.mode==='rest')facing=g.turned?.02:-.27;
    const glance=g.turned?smooth((g.watched-1.05)/.29):0;
    const departing=-s*(Math.PI-mix(.12,.49,glance));
    if(g.mode==='back'||g.mode==='feint')facing=departing;
    if(g.mode==='far')facing=g.turned?s*.086:-s*.42;
    const cornerYaw=s*mix(.14,-.41,glance);
    if(g.mode==='near')facing=cornerYaw;
    if(g.mode==='sprint'){
      const from=g.reversing?departing:cornerYaw;
      facing=mix(from,angle,smooth(g.age/(g.reversing?.31:.15)));
    }
    if(g.mode==='repair'||g.mode==='relay')facing+=g.turned?0:-s*.48;
    if(['door','impact','breach'].includes(g.mode))facing=-s*1.26;
    live.position.set(x,(g.mode==='rest'?.118:0)+.003,z+(rush?smooth((g.age-.41)/.69)*.79:0));
    live.rotation.y=facing;
    actor.rotation.y=0;floor.rotation.z=0;floor.visible=true;
    if(g.mode==='sprint')pose('Stalk',(g.walk/.43)%2,dt);
    else if(g.mode==='impact')pose('Retreat',g.age*2.25,dt);
    else if(rush)pose('Surge',.17+.63*Math.max(0,g.age-.4),dt);
    else if(g.mode==='door')pose('Watch',Math.min(5.54,g.age*1.08),blend);
    else if(g.byGlass)pose('Notice',3.69,blend);
    else pose(g.turned?'Still':'Watch',g.turned?.5:g.pose,blend);
    // Raking light at the threshold: one edge of the face catches the hall tube.
    // It stays fixed in the room as the figure turns, then falls away on entry.
    const threshold=smooth((g.dist-11.6)/1.9);
    sideFill.position.set(x+mix(.87*Math.sin(facing),-s*.84,threshold),
      2.32-.22*threshold,z+mix(1.05*Math.cos(facing),-.69,threshold));
    sideFill.color.set(g.mode==='relay'?0x92ecee:0xffd3a2).lerp(s<0?westKey:eastKey,threshold);
    sideFill.intensity=g.out ? 0 : rush ? .08+.85*g.age : mix(Math.abs(x)<1?.48:1.22,1.38,threshold);
    hall.tick(g,t);desk.tick(g,t);exhibits(g);relief.watch(g,t,calm);finale.watch(g);
    if(relief.officer.root.visible&&relief.root.visible){
     smallFill.position.set(.73,2.24,.95);smallFill.color.setHex(0xffd49a);smallFill.intensity=2.58;
    }else smallFill.color.setHex(0xffd889);
    level.fog.density=g.out?.18:.054;
    const remote=g.lift>=.975;
    if(!remote&&g.monitor&&!g.out&&g.lift>.02){
      feedCamera(g.cam,t,16/9,calm);
      desk.crt.visible=false;renderer.setRenderTarget(buffer);
      renderer.render(level,cctv);renderer.setRenderTarget(null);desk.crt.visible=true;
    }
    if(remote){
      feedCamera(g.cam,t,aspect,calm);renderer.render(level,cctv)
    }else{
      deskCamera(g,t,dt,calm,g.lift);renderer.render(level,eye)
    }
  }
  const pupilL=actor.getObjectByName('Eye_L'),pupilR=actor.getObjectByName('Eye_R');
  // The title uses the same skinned character. Pose overrides are removed before
  // every mixer evaluation, including the first frame after leaving the cover.
  const head=actor.getObjectByName('Head');
  const gazeRig=[head,pupilL,pupilR],base=gazeRig.map(()=>new T.Quaternion());
  const dir=new T.Euler(0,0,0,'YXZ'),delta=new T.Quaternion(),anchor=vec();
  let following=false,headH=0,headV=0,eyesH=0,eyesV=0;
  function untrack(){
    if(!following)return;
    gazeRig.forEach((bone,i)=>bone.quaternion.copy(base[i]));
    following=false;
  }
  function watchPointer(px,py,dt,calm){
    // Use the face centre in client pixels, accounting for the cropped canvas
    // in portrait mode. Use a neutral pose for projection to avoid feedback.
    cam.updateMatrixWorld();
    anchor.set(0,.862,.17).applyQuaternion(actor.quaternion).project(cam);
    const rect=canvas.getBoundingClientRect();
    const dx=px-(rect.left+(1+anchor.x)*rect.width*.5);
    const dy=py-(rect.top+(1-anchor.y)*rect.height*.5);
    const scale=Math.min(innerHeight,innerWidth*1.15);
    const u=px==null?0:Math.atan2(dx,.53*scale);
    const v=py==null?0:Math.atan2(dy,Math.hypot(.57*scale,dx*.57));
    const slow=1-Math.exp(-dt*6.9),fast=1-Math.exp(-dt*22);
    headH=mix(headH,(calm?.09:.29)*u,slow);
    headV=mix(headV,(calm?.05:.18)*v,slow);
    eyesH=mix(eyesH,limit(.62*u-headH,-.295,.295),fast);
    eyesV=mix(eyesV,limit(.54*v-headV,-.245,.245),fast);
    gazeRig.forEach((bone,i)=>{
      base[i].copy(bone.quaternion);
      // Irises are painted on outward-facing spherical eyeballs. Compensate
      // for their rest axes without moving the centres out of the sockets.
      if(i===0)dir.set(headV-.033,headH+.082,0,'YXZ');
      else dir.set(eyesV-.081,eyesH+(i===1?-.035:.035),0,'YXZ');
      bone.quaternion.copy(delta.setFromEuler(dir));
    });
    following=true;
  }
  function impactView(g,rel,calm){
    if(g.intruder){
     const slot=g.intruder==='mouse'?1:0;
     const lunge=smooth((rel-.08)/.34),wobble=calm?0:Math.sin(39*rel)*.042*lunge*(1-smooth((rel-.47)/.51));
     const q=smallActors[slot];q.shadow.visible=false;
     // The lens is now below the exhibit. Bring its gaze down to the guard.
     for(const p of q.pupils)p.morphTargetInfluences[0]=1-.85*smooth(lunge);
     q.model.rotation.set(.12-.05*lunge,0,wobble);q.group.position.z=-1.019+lunge*(calm?.38:.84);
     q.group.position.y=1.35-.049*lunge;
     setWave(forearm,1-lunge);
     const middle=q.irises[0].getWorldPosition(at).lerp(q.irises[1].getWorldPosition(to),.5);
     eye.position.set(0,1.534,.643);
     eye.lookAt(0,mix(1.20,middle.y-.033,lunge),middle.z);eye.rotateZ(wobble);
     eye.fov=mix(54,calm?40:aspect<1?38:18,lunge);eye.aspect=aspect;eye.updateProjectionMatrix();
     if(slot===1){
      // As the mouse crosses the desk lamp the light catches its forehead,
      // with the underside of each socket falling into shadow.
      smallFill.position.set(-.024,1.907,.095);
      smallFill.intensity=mix(1.44,.192,lunge);
     }else{
      smallFill.position.set(-.252,2.014,.406);smallFill.intensity=1.44;
     }
     renderer.render(level,eye);return;
    }
    const s=g.side===1?-1:1,attack=smooth((rel-.099)/.371);
    const shock=calm?0:attack*(1-smooth((rel-.48)/.55));
    live.position.set(s*(1.73-.38*attack),.003,.08+.12*attack);
    live.rotation.y=-s*1.26+.046*Math.sin(rel*35)*shock;
    pose('Surge',Math.min(1.7,.583+1.72*rel),.24);
    sideFill.position.set(s*.75,1.88,.096);
    sideFill.color.set(attack>.75?0xff7b4d:0xffc989);
    sideFill.intensity=.61+shock*.84;
    live.updateMatrixWorld(true);
    const face=pupilL.getWorldPosition(at).lerp(pupilR.getWorldPosition(to),.5);
    eye.position.set(s*.265,1.57,.56);
    const target=vec(s*1.713,1.29,.094).lerp(face,attack);
    target.y-=.047*attack;eye.lookAt(target);eye.rotateZ(.065*Math.sin(39*rel)*shock);
    eye.aspect=aspect;
    eye.fov=mix(58,calm?54:aspect<1?45:27,attack);eye.updateProjectionMatrix();
    renderer.render(level,eye);
  }
  function render(info){
    const {screen,run:g,time:t,rel,px,py,calm}=info;
    untrack();
    const title=screen==='title',scare=screen==='scare';
    if(worldW!==host.clientWidth||worldH!==host.clientHeight||!cw)resize();
    canvas.style.visibility='visible';
    if(screen==='handoff'||screen==='film'){
      if(actor.parent!==live){live.add(actor,floor);live.scale.setScalar(1.91)}
      actor.rotation.y=0;actor.scale.setScalar(1);prevRun=null;
      for(const item of smallActors)item.group.visible=false;
      sideFill.intensity=0;level.fog.density=.05;
      hall.tick(g,t);desk.tick(g,t,info.film==='unsealed'?Math.max(0,rel-7.45):0);
      finale.finish({renderer,level,live,actor,floor,pose,fill:smallFill,aspect,film:info.film,t:rel,calm,proof:g.handover.proof});
      return;
    }
    if(screen==='play'){play(g,t,calm);return}
    if(scare){impactView(g,rel,calm);return}
    if(!title){canvas.style.visibility='hidden';return}
    if(actor.parent!==scene){scene.add(actor,floor);actor.scale.setScalar(1);prevRun=null}
    floor.visible=false;edge.color.set(0xffaf49);
    if(title){
      pose('Still',.5);
      actor.rotation.y=-.094;
      const f=small?Math.max(.76,.36*worldH/innerWidth):.612;
      camera(small?.518:.5+.211*Math.min(innerWidth/worldW,1),small?.465:.502,f,5,.728,.137,21);
      watchPointer(px,py,info.dt??.016,calm);
      lights(1.75,2.24,2.64,.044,.049,t,false);
    }
    renderer.render(scene,cam);
  }
  // Disregard tab suspension and isolated shader uploads. A temporary slowdown
  // must not leave the next room (or the next shift) permanently soft.
  let slow=0,fast=0;
  function budget(dt){
    if(dt<=0||dt>=.22||document.hidden){slow=fast=0;return}
    slow=dt>.056?slow+dt:Math.max(0,slow-2*dt);
    fast=dt<.027?fast+dt:Math.max(0,fast-3*dt);
    if(slow>=2.4&&quality>.64)quality=Math.max(.64,quality-.18);
    else if(fast>=5&&quality<1)quality=Math.min(1,quality+.09);
    else return;
    slow=fast=0;resize();
  }
  const westKey=new T.Color(0xffbf76),eastKey=new T.Color(0x9bdde5);
  resize();return {render,resize,budget,pick};
}
