import {buildAnnex} from './annex.js';
import {corridorX,portalZ} from './plan.js';
import {buildWings} from './wings.js';
import * as T from 'three';
import {surfaces} from './surfaces.js';
const pi=Math.PI;
export function workshop(scene,textureFactory){
 const s=surfaces(textureFactory);
 const {mat,flat,tex}=s;
 const ink=mat(0x151914),black=mat(0x0b0e0c),steel=mat(0x53605d,.43,.46),rim=mat(0xc29861,.41,.48),brass=mat(0xda9c43,.34,.55),ivory=mat(0xe4d3ab);
 const env=new T.Group();scene.add(env);
 function add(p,node,x,y,z){node.position.set(x,y,z);p.add(node);return node}
 const group=(p,x=0,y=0,z=0,rot=0)=>{const t=add(p,new T.Group(),x,y,z);t.rotation.y=rot;return t};
 const make=(p,g,m,x,y,z)=>{const a=add(p,new T.Mesh(g,m),x,y,z);a.receiveShadow=true;return a};
 const box=(p,x,y,z,w,h,d,m)=>make(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const plane=(p,x,y,z,w,h,m)=>make(p,new T.PlaneGeometry(w,h),m,x,y,z);
 const cyl=(p,x,y,z,r,h,m,n=24,top=r)=>make(p,new T.CylinderGeometry(top,r,h,n),m,x,y,z);
 function button(p,x,y,z,r,h,m,n){const t=cyl(p,x,y,z,r,h,m,n);t.rotation.x=pi/2;return t}
 const ball=(p,x,y,z,r,m)=>make(p,new T.SphereGeometry(r,24,14),m,x,y,z);
 const ring=(p,x,y,z,r,t,m)=>make(p,new T.TorusGeometry(r,t,8,48),m,x,y,z);
 function pipe(p,a,b,r,m,n=12){
  const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.sub(start),obj=cyl(p,...start.addScaledVector(v,.5).toArray(),r,v.length(),m,n);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return obj
 }
 const cable=(p,points,r,m=ink)=>make(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),36,r,7,false),m,0,0,0);
 const soft=tex(128,128,c=>{const f=c.createRadialGradient(64,64,0,64,64,64);for(const [n,a] of [[0,1],[.08,.8],[.21,.4],[.5,.12],[1,0]])f.addColorStop(n,'rgba(255,255,255,'+a+')');c.fillStyle=f;c.fillRect(0,0,128,128)});
 function glow(p,x,y,z,w,h,color,opacity=.5){
  const q=add(p,new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false})),x,y,z);q.scale.set(w,h,1);return q
 }
 const shadow=new T.MeshBasicMaterial({map:soft,color:0x030202,transparent:true,opacity:.93,depthWrite:false});
 function ao(p,x,y,z,w,d){let t=plane(p,x,y,z,w,d,shadow);t.rotation.x=-pi/2;return t}
 function light(p,x,y,z,color,intensity,range){return add(p,new T.PointLight(color,intensity,range,1.8),x,y,z)}
 // Batch the static architecture in local coordinates, retaining material UVs and independent moving parts.
 function bake(p,casts=false){
  p.updateWorldMatrix(true,true);
  const mat=new T.Matrix4().copy(p.matrixWorld).invert(),batches=new Map(),old=[];
  p.traverse(a=>{
   if(!a.isMesh||a.material.transparent||a.userData.moving||a.material.isShaderMaterial)return;
   for(let g=a.parent;g!==p;g=g.parent)if(g.userData.moving)return;
   const geo=a.geometry.index?a.geometry.toNonIndexed():a.geometry.clone();
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(mat,a.matrixWorld));old.push(a);
   if(!batches.has(a.material))batches.set(a.material,[]);
   batches.get(a.material).push(geo)
  });
  for(const a of old){a.removeFromParent();a.geometry.dispose()}
  for(const [m,list] of batches){
    const out=new T.BufferGeometry();
    for(const key of ['position','normal','uv']){
     const ar=new Float32Array(list.reduce((n,g)=>n+g.attributes[key].array.length,0));
     let offset=0;
     for(const g of list){ar.set(g.attributes[key].array,offset);offset+=g.attributes[key].array.length}
     out.setAttribute(key,new T.BufferAttribute(ar,key==='uv'?2:3));
    }
    const t=make(p,out,m,0,0,0);t.castShadow=casts&&!m.isMeshBasicMaterial;
    list.forEach(g=>g.dispose());
  }
 }
 return {...s,env,add,box,plane,cyl,group,make,button,ball,ring,pipe,cable,glow,light,ao,bake,ink,steel,rim,brass,black,ivory}
}

// West and east are separate physical runs. The eastern pipe dips below
// the switch-room threshold instead of crossing its open doorway.
function serviceDuct(k,side){
 const {env,group,box,button,plane,pipe,glow,flat,bake,metal,steel,ink,brass,bronze,danger}=k;
 const duct=group(env),d=side===1?-1:1;
 for(const [start,end] of d<0?[[-8.86,-1.62]]:[[-8.86,-4.74],[-2.1,-1.62]]){
  box(duct,d*5.71,.48,(start+end)/2,.48,.68,end-start,metal);
  box(duct,d*5.67,.808,(start+end)/2,.5,.044,end-start,steel);
 }
 if(d<0)box(duct,-6.37,.48,-8.62,1.37,.68,.48,metal);
 else{
  box(duct,5.71,1.83,-8.62,.48,3.66,.48,metal);
  for(const y of [.91,1.52,2.16,3.08])box(duct,5.71,y,-8.62,.53,.085,.53,bronze);
  box(duct,5.71,.201,-4.98,.48,.402,.48,metal);
 }
 box(duct,d*5.68,.081,-1.83,.51,.162,.57,steel);
 for(const z of [-8.44,-6.69,-5.02,-3.71,-2.48]){
  if(d>0&&z>-4.74)continue;
  box(duct,d*5.67,.485,z,.536,.733,.065,bronze);
  for(const y of [.217,.75])button(duct,d*5.39,y,z,.027,.05,steel,6).rotation.y=pi/2;
 }
 const voidMat=flat(0x050806),pupil=flat(0x100f09),iris=flat(0x819267),glint=flat(0xffebb3);
 const tape=danger.clone();
 tape.emissiveMap=tape.map;tape.emissive.setHex(0xdcc494);tape.emissiveIntensity=.32;
 function access(name,x,y,z,yaw){
  const a=group(duct,x,y,z,yaw);
  box(a,0,0,-.173,.89,.71,.333,metal);
  box(a,0,0,0,.79,.59,.042,voidMat);
  for(const d of [-1,1]){
   box(a,.418*d,-.195,.018,.051,1.07,.084,bronze);
   box(a,0,d*.326,.017,.87,.054,.088,steel);
   for(const j of [-1,1])button(a,d*.417,j*.316,.071,.02,.037,brass,6);
  }
  const hatch=group(a,0,-.294,.072);
  box(hatch,0,.296,0,.791,.588,.039,ink);
  for(let i=0;i<6;i++)box(hatch,0,.052+i*.08,.031,.74,.043,.077,steel).rotation.x=.32;
  box(hatch,0,.546,.034,.756,.063,.025,tape);
  for(const d of [-1,1]){
   box(hatch,d*.375,.298,.036,.03,.588,.054,bronze);
   pipe(hatch,[d*.238,0,.043],[d*.363,0,.043],.035,brass);
  }
  bake(hatch);hatch.userData.moving=true;
  // A pair of reflected points behind the grille. They only appear in
  // the occupied duct, never behind both covers at once.
  const eyes=group(a,0,.041,.026);
  for(const d of [-1,1]){
   button(eyes,.114*d,0,0,.043,.006,iris);
   button(eyes,.114*d,.005,.007,.026,.006,pupil);
   button(eyes,.114*d-.009,.016,.014,.01,.006,glint,10);
   glow(eyes,.114*d,.01,.03,.25,.25,0xffdb85,.17);
  }
  bake(eyes);eyes.userData.moving=true;
  // A steel crossbar with a lit mechanical catch, only on the terminal grille.
  const bar=name==='grate'?group(a,0,0,.138):null;
  if(bar){
   const yellow=flat(0xffcb63);
   box(bar,0,0,0,.99,.135,.1,bronze);
   box(bar,0,0,.06,.956,.075,.022,tape);
   box(bar,0,.017,.087,.203,.242,.089,ink);
   box(bar,0,-.016,.14,.149,.102,.026,yellow);
   for(const sign of [-1,1]){
    box(bar,.047*sign,.068,.137,.018,.081,.026,yellow);
    button(bar,.432*sign,0,.094,.022,.042,steel);
   }
   box(bar,0,.103,.137,.11,.02,.026,yellow);
   bake(bar);bar.userData.moving=true;
  }
  let slide=0;
  return (phase,t,dt,locked)=>{
   const present=name===phase;
   if(bar)bar.visible=locked;
   // A loose cover slips in its rails. It cannot swing into the patrol lane.
   slide=locked||dt<0?0:Math.max(0,Math.min(1,slide+(present?dt:-dt)*4.9));
   const motion=slide*slide*(3-2*slide);
   const rattle=Math.sin(t*14)*Math.pow(Math.max(0,Math.sin(t*4.2)),2);
   hatch.rotation.x=motion*(.068+.045*rattle);
   hatch.position.y=-.294-motion*((name==='pipe'?.33:.394)+.037*rattle);
   eyes.visible=present&&!locked;
   if(present){
    eyes.position.x=.037*Math.sin(1.8*t);
    eyes.rotation.z=.17*Math.sin(1.63*t);
   }
  }
 }
 box(duct,d*5.62,.423,-7.86,.68,.82,.57,metal);
 const upstream=access('pipe',d*5.52,1.078,-7.62,-d*.51);
 const elbow=access('grate',d*5.47,1.07,-1.89,-d*.78);
 // After the bend each duct drops below its gate into a floor register.
 const outlet=group(duct,d*2.16,.026,-.44,-d*pi/2);
 // A power lead runs from the register past the return cart to the desk.
 k.cable(duct,[[d*1.99,.049,-.08],[d*1.69,.032,.33],[d*1.29,.032,.44],[d*.91,.03,.18],[d*1.19,.025,-.41],[d*1.31,.12,-1.42]],.032,ink);
 box(duct,d*1.65,.066,.378,.26,.097,.176,steel);
 const short=glow(duct,d*1.65,.168,.378,.96,.59,0xff8428,0);
 box(outlet,0,0,0,.8,.044,.86,bronze);
 box(outlet,0,.024,0,.713,.013,.784,voidMat);
 const edge=flat(d<0?0xc19354:0x65b2bf);
 for(const sign of [-1,1])box(outlet,0,.032,.404*sign,.78,.012,.024,edge);
 const flap=group(outlet,-.349,.047,0);
 plane(flap,.69,.024,0,.78,.102,tape).rotation.set(-pi/2,0,pi/2);
 for(let i=0;i<10;i++)box(flap,.35,0,-.35+.077*i,.702,.04,.04,steel);
 for(const edge of [0,.69])box(flap,edge,0,0,.046,.05,.78,bronze);
 bake(flap);flap.userData.moving=true;
 let previous=0;
 return (g,t)=>{
  const dt=g.t-previous;
  previous=g.t;
  const {mouse,sealedSide,sealLeft}=g.visitors;
  const phase=g.out||mouse.side!==side?'absent':mouse.phase;
  short.material.opacity=phase==='inside'&&g.cableFault?.51+.24*Math.sin(t*5):0;
  tape.emissiveIntensity=g.out?0:.32;
  upstream(phase,t,dt);elbow(phase,t,dt,!g.out&&sealedSide===side&&sealLeft>0);
  flap.rotation.z=phase==='inside'?1.14+.04*Math.cos(3*t):0;
 };
}

export function buildHall(k){
 const {env,group,box,plane,cyl,button,pipe,cable,glow,light,bake,ao,green,tile,ground,plaster,metal,wood,bronze,rim,ink,black,steel,danger,label,flat,mat,tex,rnd}=k;
 const gates=[],signals=[],targets=[],lit=[],led=[],fog=[];
 const trim=mat(0x253c34),brass=k.brass;
 const warm=flat(0xffce7a),red=flat(0xfd4621),cold=flat(0xace0db);
 const marks=['西　廊　 W','东　廊　 E'];
 function wall(x,z,yaw,width,material=plaster,high=3.68){
  const g=group(env,x,0,z,yaw);
  const n=Math.max(1,Math.round(width/2.7)),w=width/n;
  for(let i=0;i<n;i++){
   const dx=-width/2+(i+.5)*w;
   box(g,dx,.71,-.092,w,1.42,.18,tile);
   box(g,dx,(high+1.42)/2,-.10,w,high-1.42,.18,material)
  }
  for(const [y,h,d,m] of [[.085,.17,.05,ink],[.183,.025,.06,bronze],[1.42,.13,.057,trim],[1.486,.026,.079,bronze],[1.35,.019,.069,brass],[high-.22,.16,.07,metal],[high-.12,.04,.11,bronze]]){
   box(g,0,y,.012,width,h,d,m)
  }
  return g
 }
 // One translucent floor pass per corridor. The jambs occlude the edges of
 // each pool of light, while the worn centre breaks up the tube reflection.
 const tubeZ=[-2.18,-4.96,-7.69,-10.68],floorLights=[];
 function corridorFloor(d,entry){
  const width=2.94,depth=13.2;
  const map=tex(256,1152,(c,w,h)=>{
   const edge=c.createLinearGradient(0,0,w,0);
   for(const [stop,a] of [[0,.84],[.046,.47],[.16,.08],[.5,0],[.84,.08],[.954,.47],[1,.84]])
    edge.addColorStop(stop,'rgba(2,6,5,'+a+')');
   c.fillStyle=edge;c.fillRect(0,0,w,h);
   const tint=d<0?'255,175,74':'108,215,221';
   function pool(x,y,rx,ry,color,alpha){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const f=c.createRadialGradient(0,0,0,0,0,1);
    f.addColorStop(0,'rgba('+color+','+alpha+')');f.addColorStop(1,'rgba('+color+',0)');
    c.fillStyle=f;c.fillRect(-1,-1,2,2);c.restore();
   }
   for(const z of tubeZ){
    const y=(z+12.65)*h/depth;
    for(const end of [-1,1]){
     if(end===d&&Math.abs(z-entry)<1.23)continue;
     pool(w/2+end*108,y,61,46,'0,3,3',.89);
    }
    pool(w*.5,y,115,119,tint,.106);
    pool(w*.5,y,50,41,tint,.076);
    for(let j=-21;j<=21;j++){
     const phase=Math.sin(j*27+z*550);
     pool(w*.5+phase*11,y+j*2.8,32+12*phase,1.6,tint,.092*(1-Math.abs(j)/22));
    }
   }
  });
  const wash=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  plane(env,d*4.56,.002,-6.05,width,depth,wash).rotation.x=-pi/2;
  floorLights.push(wash);
 }
 for(let x=-5;x<=5;x+=2.5)for(let z=1.4;z>-13;z-=2.45){
  const q=plane(env,x,0,z,2.5,2.45,ground);q.rotation.x=-pi/2
 }
 box(env,0,3.74,-5.46,12.52,.13,16.2,green);
 const front=group(env,0,0,-3.22);
 // Two separate fire compartments. The observation window ends at the transfer bay.
 box(front,0,.54,0,6,1.08,.22,tile);
 box(front,0,3.18,0,6,1,.22,green);
 for(const d of [-1,1]){
  box(front,2.39*d,1.9,0,1.22,1.65,.24,green);
  for(let j=0;j<3;j++)box(front,(1.8+j*.04)*d,1.89,.12,.049,1.7,.16-j*.025,j===1?bronze:trim);
  box(front,.99*d,1.9,.03,.05,1.68,.09,metal);
  box(front,.99*d,1.9,.084,.017,1.68,.016,bronze);
  cyl(front,d*2.92,1.79,.24,.061,3.6,bronze);
  box(front,d*2.38,1.95,.145,.87,1.03,.07,wood);
  box(front,d*2.38,1.95,.19,.81,.97,.035,ink);
  if(d===-1){
    plane(front,d*2.38,2.03,.216,.68,.52,label('04','#d7c195','#172520',1.36,false));
    plane(front,d*2.38,1.68,.216,.72,.14,label('第四展厅','#ceb885','#172520',4,false,true))
  }else{
    const p=plane(front,2.34,1.95,.221,.53,.78,k.ledger);p.rotation.z=-.09;
    for(let j=0;j<2;j++)button(front,2.17+j*.37,2.277,.235,.021,.02,red)
  }
 }
 for(const y of [1.06,2.71]){
  box(front,0,y,.022,3.8,.12,.38,trim);
  box(front,0,y+.041,.218,3.82,.021,.027,bronze);
  box(front,0,y-.076,.156,3.79,.03,.106,wood);
 }
 box(front,0,2.415,.02,3.6,.045,.112,metal);
 const wire=tex(1024,512,(c,w,h)=>{
  c.lineWidth=1;c.strokeStyle='#9d9a8029';
  for(let i=-h;i<w+h;i+=24){c.beginPath();c.moveTo(i,0);c.lineTo(i-h,h);c.moveTo(i,0);c.lineTo(i+h,h);c.stroke()}
  for(let i=0;i<850;i++){c.fillStyle='#e5dab814';c.fillRect(rnd()*w,0,rnd()*1.75,rnd()**5*180)}
 });
 plane(front,0,1.87,.11,3.58,1.6,new T.MeshBasicMaterial({map:wire,transparent:true,depthWrite:false,opacity:.64}));
 plane(front,0,3.01,.128,1.35,.245,label('封　存　区','#f1dca3','#702d1f',5.15,true,true));
 // The rear wall and the real opening for the conveyor are assembled in buildAnnex.
 for(const d of [-1,1]){
  const i=d<0?0:1;
  // All door assemblies use the same local frame, facing into the office.
  const rot=-d*pi/2,side=group(env,3*d,0,-.7,rot);
  wall(d*3,-2.46,rot,1.55,green);wall(d*3,1.34,rot,2.08,green);
  box(side,0,3.12,-.1,2.05,1.19,.21,green);
  box(side,0,2.675,.01,2.34,.32,.41,metal);
  box(side,0,2.557,.15,2.2,.068,.163,ink);
  box(side,0,2.68,.225,2.25,.127,.036,danger);
  for(const a of [-1,1]){
   box(side,a*.996,1.28,.012,.172,2.6,.38,metal);
   box(side,a*.936,1.28,.207,.053,2.59,.05,bronze);
   for(let j=0;j<9;j++)button(side,a*1.036,.18+j*.276,.214,.02,.035,steel,6);
   cyl(side,a*1.133,1.81,.126,.031,3.6,bronze,12);
   for(let j=0;j<5;j++)cyl(side,a*1.133,.16+j*.768,.126,.046,.062,metal,12)
  }
  box(side,0,.011,0,1.93,.022,.4,ink);
  plane(side,0,.024,.06,1.83,.096,danger).rotation.x=-pi/2;
  const hatch=group(side);hatch.userData.moving=true;gates.push(hatch);
  box(hatch,0,1.27,0,1.94,2.56,.083,ink);
  for(let j=0;j<17;j++){
    box(hatch,0,.087+.149*j,.049,1.93,.138,.052,metal);
    box(hatch,0,.145+.149*j,.08,1.92,.024,.028,steel);
    for(let a of [-1,1])button(hatch,.837*a,.089+.149*j,.08,.015,.02,ink,6)
  }
  box(hatch,0,.122,.095,1.85,.125,.04,danger);
  box(hatch,0,1.44,.101,.78,.48,.044,ink);plane(hatch,0,1.44,.126,.75,.445,label(d<0?'W • 04':'E • 04','#e8bc89','#511f14',1.7));
  bake(hatch);hatch.position.y=2.5;
  const bulb=flat(0xffc169);led.push(bulb);
  box(side,0,3.01,.08,1.16,.3,.16,ink);
  plane(side,0,3.01,.169,1.06,.247,label(marks[i],'#e3c489','#1a2a23',4.4));
  box(side,0,2.484,.188,.55,.042,.06,bulb);
  const halo=glow(side,0,2.43,.28,1.5,.65,0xff8531);lit.push(halo);
  signals.push(light(side,0,2.38,.54,0xff431b,0,2.49));
  // One physical switch per shutter, also operable from the desk view.
  const switchbox=group(side,-d*1.397,1.57,.097);
  box(switchbox,0,0,0,.42,.55,.19,metal);box(switchbox,0,0,.102,.36,.49,.037,ink);
  plane(switchbox,0,.151,.131,.3,.09,label(i===0?'西 闸':'东 闸','#ffffdd','#1d201a',3.4,false));
  button(switchbox,0,-.056,.134,.139,.045,bronze);
  const gateButton=button(switchbox,0,-.056,.172,.105,.058,red);
  gateButton.userData={moving:true,action:'gate',side:i+1};targets.push(gateButton);
  for(let u of [-1,1])cyl(switchbox,.088*u,1.1,0,.022,1.76,metal);
  cable(side,[[d*1.76,3.43,.15],[d*.66,3.21,.27],[-d*.36,3.37,.28],[-d*1.4,3.04,.13]],.019);
  for(let z of [-.01,.43])pipe(env,[d*2.55,3.34,z-3.48],[d*2.55,3.34,2.36],z===-.01?.12:.054,bronze);
  const entry=portalZ(d);
  for(const [start,end] of [[-12.78,entry-1.1],[entry+1.1,2.02]]){
   wall(d*corridorX,(start+end)/2,rot,end-start)
  }
  wall(d*4.55,.59,pi,3.02);
  wall(d*3.17,-7.705,-rot,.67);
  wall(d*3.17,-4.155,-rot,2.03);
  box(env,d*3.15,1.78,-7.96,.37,3.56,.42,green);
  for(let z of [-4.7,-6.93])box(env,0,3.33,z,6.4,.46,.25,green);
  corridorFloor(d,entry);
  for(let z of tubeZ){
   box(env,4.56*d,3.27,z,2.92,.41,.28,metal);
   for(let x of [3.38,5.87]){
    if(x>5&&Math.abs(z-entry)<1.23)continue;
    box(env,d*x,1.55,z,.215,3.1,.235,green);
    for(let y of [.18,1.404,3.016])box(env,d*x,y,z,.27,.135,.303,bronze)
   }
   box(env,d*4.58,3.04,z,.98,.1,.16,ink);box(env,4.58*d,2.98,z,.9,.045,.11,d<0?warm:cold);
   glow(env,4.58*d,2.94,z,1.78,.44,d<0?0xffb04d:0x6bdbd5,.46);
  }
  // Mount above the duct and below the copper pipes. The eastern riser
  // occupies the near end of the last bay, so its plaque sits farther back.
  const plaques=d<0?[['封',-3.53],['存',-6.266]]:[['存',-6.266],['肆',-9.7]];
  for(const [text,z] of plaques){
   const g=group(env,(corridorX-.095)*d,1.81,z,rot);
   for(const y of [-.5,.5])box(g,0,y,-.066,.91,.09,.078,wood);
   box(g,0,0,0,1.12,1.37,.056,wood);
   box(g,0,0,.035,1.07,1.32,.024,bronze);
   plane(g,0,0,.052,1,1.24,label(text,'#bdab89','#1a2823',.83,true,true));
   box(g,0,.642,.058,.74,.03,.024,brass)
  }
  // Terminate the high runs in the jambs, clear of each doorway's sign and lamp.
  for(const y of d<0?[2.67]:[2.6,2.76,2.89]){
   for(const s of [-1,1]){
    const z=entry+s*1.08;
    pipe(env,[5.77*d,y,s<0?-12.6:.5],[5.77*d,y,z],.054,bronze);
    pipe(env,[5.77*d,y,z],[corridorX*d,y,z],.054,bronze);
    k.ball(env,5.77*d,y,z,.058,bronze);
   }
  }
  const v=group(env,5.988*d,1.53,-.66,rot);
  box(v,0,0,.04,1.45,2.93,.1,green);
  plane(v,0,.35,.105,.98,.73,label(d<0?'W':'E','#b39867','#22352b',1.3,false));
  for(let j=0;j<11;j++)box(v,0,-.71+j*.064,.128,.85,.035,.06,ink);
  const l=light(env,d*4.65,2.71,-5.7,d<0?0xffb650:0x72dadd,7.9,5.6);fog.push(l);
  light(env,d*5.11,2.57,-.81,d<0?0xf99946:0x60c7d7,2.35,3.93);
 }
 const far=wall(0,-12.76,0,12.04,green);
 for(let x of [-5.48,-2.2,2.2,5.48]){
   box(far,x,1.8,.2,.33,3.6,.4,metal);
   for(let y of [.18,1.46,3.3])box(far,x,y,.19,.435,.14,.54,bronze)
 }
 plane(far,0,2.32,.06,2.92,.76,label('第 四 展 厅','#f4d693','#30251b',3.88,true,true));
 for(const x of [-1.78,1.78]){
  box(far,x,1.81,.068,.405,2.99,.1,wood);
  plane(far,x,1.81,.126,.341,2.88,label('04','#ffe8b3','#624335',.57))
 }
 for(let r of [1.68,1.55,1.29]){
  const t=k.ring(env,0,3.38,-9.9,r,.032,bronze);t.rotation.x=pi/2
 }
 cyl(env,0,3.54,-9.9,.5,.27,bronze);cyl(env,0,3.382,-9.9,.42,.049,warm);
 glow(env,0,3.28,-9.9,2.93,.76,0xf7b352,.66);
 cyl(env,0,.026,-9.9,1.31,.052,ink,64);cyl(env,0,.063,-9.9,1.21,.031,bronze,64);cyl(env,0,.095,-9.9,1.18,.038,wood,64);
 for(let r of [.94,1.07])k.ring(env,0,.116,-9.9,r,.012,brass).rotation.x=pi/2;
 for(const d of [-1,1]){
  for(const x of [1.92,3.38]){
   cyl(env,d*x,.51,-8.54,.042,1.01,bronze);cyl(env,d*x,.04,-8.54,.18,.08,ink);k.ball(env,d*x,1.04,-8.54,.084,brass)
  }
  cable(env,[[1.92*d,.954,-8.54],[2.64*d,.672,-8.54],[3.38*d,.954,-8.54]],.035,mat(0x7f2412));
  pipe(env,[d*1.43,3.42,-3.31],[d*1.43,3.42,-7.94],.064,bronze)
 }
 const gallery=light(env,-.21,2.97,-9.2,0xffc27a,12,6.95);
 light(env,.98,1.92,-11.05,0x96ffdb,3.38,3.28);
 for(let x of [-1.12,1.12]){
  box(env,x*.59,3.56,-.58,.046,.23,1.21,metal);
  cable(env,[[x*2.57,3.03,-2.91],[x*1.32,3.25,-2.8],[x*.5,3.1,-3.06]],.016)
 }
 const centre=light(env,.38,2.83,-.2,0x8bccc5,2.05,5.32);
 const haze=k.add(env,new T.HemisphereLight(0x999eaa,0x59452e,.254),0,0,0);
 // Cut-off dust floating in the booth.
 const geo=new T.BufferGeometry(),xyz=[];
 for(let j=0;j<370;j++)xyz.push(rnd()*5.42-2.71,rnd()*3.4,-3.14+3.6*rnd());
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const dust=k.add(env,new T.Points(geo,new T.PointsMaterial({color:0xf2cf86,map:k.tex(32,32,c=>{c.fillStyle='#fff';c.beginPath();c.arc(16,16,13,0,2*pi);c.fill()}),transparent:true,size:.009,opacity:.37,depthWrite:false})),0,0,0);
 const westDuct=serviceDuct(k,1),eastDuct=serviceDuct(k,2);
 const wingLights=buildWings(k,wall);
 const annex=buildAnnex(k,wall);
 // Return lockers behind the guard and a matching work trolley at CAM 05.
 for(const [x,z,h,angle] of [[-.65,1.06,1.14,.28],[2,1.06,1.14,-.20],[-9.65,-9.38,.887,-.57]]){
  const cart=group(env,x,0,z,angle);
  box(cart,0,h-.035,0,.94,.07,.78,wood);
  if(z>0){
   const plate=label(x<0?'10  W':'11  E','#ffebba',x<0?'#60391a':'#15404b',2.5,false);
   plate.emissiveMap=plate.map;plate.emissive.setHex(0xffe7bf);plate.emissiveIntensity=.54;
   plane(cart,0,h+.003,.289,.423,.17,plate).rotation.x=-pi/2;
  }
  box(cart,0,h*.47,0,.81,h-.13,.65,green);
  for(let i=1;i<=3;i++){
   box(cart,0,h*i/4,.336,.72,h*.204,.041,metal);
   box(cart,0,h*i/4,.361,.27,.04,.047,brass);
  }
  for(const d of [-1,1])cyl(cart,d*.412,h*.49,.313,.026,h*.93,bronze);
 }
 bake(env);
 return {targets,tick(g,t){
   wingLights(g,t);annex(g);westDuct(g,t);eastDuct(g,t);
   const dark=g.out;
   for(const wash of floorLights)wash.opacity=dark?0:g.trip?.46:1;
   dust.position.x=.153*Math.sin(.41*t);dust.position.y=.089*Math.sin(.72*t);
   const low=!dark&&g.power<16,hum=low&&Math.sin(t*7)>.89?.17:1;
   centre.intensity=dark?.04:(g.trip?.46:1)*(g.cableFault?.71+.075*Math.sin(t*5):1)*hum*(2.96+.079*Math.sin(3*t));
   gallery.intensity=dark?.12:11.65*(1-.93*g.cut);
   for(let i=0;i<2;i++){
    const d=g.closed[i],warn=g.door[i];
    gates[i].position.y=(1-d)*2.52+g.shake*(g.side===i+1?.018:0)*Math.sin(t*75);
    signals[i].intensity=dark?0:warn?2.07+.59*Math.sin(13*t)+g.shake*6:g.mode==='door'&&g.side===i+1?.25+.21*Math.sin(4.5*g.age):.116;
    led[i].color.set(dark?0x0:warn?0xff3620:0xffbd6a);
    lit[i].material.color.set(warn?0xff2806:0xff8d37);lit[i].visible=!dark;
    fog[i].intensity=dark?0:(g.trip?3.64:7.9)+.4*Math.sin(t*15.9+i);
   }
 }};
}
