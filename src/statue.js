import {extension} from './plan.js';
import {workshop,buildHall} from './architecture.js';
import {furnish} from './desk.js';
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
      vec2 uv=vec2(dot(r,normalize(cross(d,vec3(0.,1.,0.)))),dot(r,normalize(cross(d,cross(d,vec3(0.,1.,0.))))));
      float tube=(1.0-smoothstep(.80,1.27,max(abs(uv.x)*5.7,abs(uv.y+uv.x*.27)*15.8)))*step(.8,dot(d,r));
      float pin=pow(max(0.,dot(r,normalize(vec3(.67,.12,.82)))),260.);
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),4.);
      float bloom=pow(max(dot(d,r),0.),40.);
      outgoingLight=vec3(.002,.003,.003)+vec3(1.,.84,.57)*(1.8*tube+.12*bloom)+vec3(.35,.73,.68)*(.68*pin+.11*rim);
      diffuseColor.a=clamp(.16+.95*tube+.42*pin+.45*bloom+.19*rim,.12,.99);
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'monitor-glaze';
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
export async function makeStatue(host,encoded,contextLost){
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
  actor.traverse(o=>{
    if(!o.isMesh)return;
    const mat=o.material;
    o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;
    if(mat.name==='Glossy dark lacquer'){glaze(mat);o.castShadow=false;o.renderOrder=2}
    if(mat.name==='Olive iris'){mat.roughness=.9;mat.metalness=.16}
    if(mat.name==='Aged ochre paint and cream belly'){
      mat.roughness=.89;mat.normalScale.multiplyScalar(1.35);
      mat.onBeforeCompile=s=>{
        s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>', `
          outgoingLight-=.52*reflectedLight.directSpecular;
          outgoingLight=1.03*pow(max(outgoingLight,vec3(.00001)),vec3(1.085,1.082,1.052));
          #include <opaque_fragment>`);
      };
    }
  });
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

  let cw=0,ch=0,small=false,aspect=16/9,quality=1,worldW=0,worldH=0,prevDraw='',low=0;
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    worldW=w;worldH=h;aspect=w/h;small=matchMedia('(max-aspect-ratio:1/1),(max-width:740px) and (min-height:581px)').matches;
    const s=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2000000/(w*h)))*quality;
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
  const live=k.group(level);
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
    if(!ch){
      cctv.position.set(.14,2.93,-8.098);to.set(a*.59,1.37,-9.96);cctv.fov=59;
    }else if(ch<3){
      const d=ch===1?-1:1;
      cctv.position.set(d*4.89,2.64,.26);to.set(d*4.37+a*.32,1.064,-3.08);cctv.fov=53
    }else if(ch===3){
      cctv.position.set(.06,3.23,2.15);to.set(0,1.13,-.81);cctv.fov=78;
    }else if(ch===5){
      cctv.position.set(2.72,2.78,-7.64);to.set(0,1.25,-4.94);cctv.fov=49;
    }else{
      const d=ch===4?-1:1;
      const shift=extension(d);
      cctv.position.set(10.98*d,2.71,-3.96+shift);to.set(8.41*d,1.22,-6.24+shift);cctv.fov=51;
    }
    cctv.aspect=asp;
    if(asp<1)cctv.fov+=11;
    cctv.lookAt(to);cctv.updateProjectionMatrix();
  }
  function deskCamera(g,t,dt,calm,lift){
    const smoothTurn=1-Math.exp(-dt*(calm?6.4:8.2));
    yaw+=smoothTurn*(g.look-yaw);pitch+=smoothTurn*(g.tilt-pitch);
    const shake=calm?0:g.shake*.013;
    const angle=yaw*1.238,breath=calm?0:Math.sin(t*1.72)*.007;
    at.set(.265*yaw,1.534+breath+.037*Math.abs(yaw),.643-.084*yaw*yaw);
    to.set(3*Math.sin(angle)+at.x,at.y-.594+pitch*.672+.035*Math.abs(yaw)+shake*Math.sin(t*99),at.z-3*Math.cos(angle));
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
    if(g.mode==='back')facing=Math.PI+s*.12;
    if(g.mode==='far'||g.mode==='near')facing=g.turned?s*.086:-s*.42;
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
    sideFill.position.set(x+.87*Math.sin(facing),2.32,z+1.05*Math.cos(facing));
    sideFill.color.set(g.mode==='relay'?0x92ecee:0xffd3a2);
    sideFill.intensity=g.out?0:rush?.05+.85*g.age:g.dist>12?(g.light===g.side?.72:.019):Math.abs(x)<1?.48:1.22;
    hall.tick(g,t);desk.tick(g,t);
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
    eyesH=mix(eyesH,limit(.68*u-headH,-.43,.43),fast);
    eyesV=mix(eyesV,limit(.57*v-headV,-.33,.33),fast);
    gazeRig.forEach((bone,i)=>{
      base[i].copy(bone.quaternion);
      // Irises are painted on outward-facing spherical eyeballs. Compensate
      // for their rest axes without moving the centres out of the sockets.
      if(i===0)dir.set(headV-.033,headH+.082,0,'YXZ');
      else dir.set(eyesV-.049,eyesH+(i===1?-.075:.075),0,'YXZ');
      bone.quaternion.copy(delta.setFromEuler(dir));
    });
    following=true;
  }
  function impactView(g,rel,calm){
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
  function budget(dt){
    if(dt>.07)low+=1;else low=Math.max(0,low-.18);
    if(low>=15&&quality>.68){quality*=.79;low=0;resize()}
  }
  resize();return {render,resize,budget,pick};
}
