import {portalZ} from './plan.js';
import {buildWings} from './wings.js';
import * as T from 'three';
import {surfaces} from './surfaces.js';
const pi=Math.PI;
export function workshop(scene){
 const s=surfaces();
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
 wall(0,2.38,pi,6);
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
  box(side,0,2.93,.101,1.16,.3,.16,ink);
  plane(side,0,2.93,.19,1.06,.247,label(marks[i],'#e3c489','#1a2a23',4.4));
  box(side,0,2.484,.188,.55,.042,.06,bulb);
  const halo=glow(side,0,2.43,.28,1.5,.65,0xff8531);lit.push(halo);
  signals.push(light(side,0,2.38,.54,0xff431b,0,2.49));
  // Button panels can also be picked by ray in the first-person view.
  const switchbox=group(side,-d*1.397,1.42,.097);
  box(switchbox,0,0,0,.4,.89,.19,metal);box(switchbox,0,0,.102,.34,.82,.037,ink);
  for(let j of [0,1]){
   const y=.154-j*.39;
   button(switchbox,0,y,.134,.117,.045,bronze);const b=button(switchbox,0,y,.172,.080,.058,j?warm:red);
   b.userData={moving:true,action:j?'lamp':'gate',side:i+1};targets.push(b);
   plane(switchbox,0,y+.154,.131,.29,.087,label(j?'照 明':'闸 门','#ffffdd','#1d201a',3.4,false))
  }
  for(let u of [-1,1])cyl(switchbox,.088*u,1.25,0,.022,1.76,metal);
  cable(side,[[d*1.76,3.43,.15],[d*.66,3.12,.27],[-d*.36,3.37,.28],[-d*1.4,3.04,.13]],.019);
  for(let z of [-.01,.43])pipe(env,[d*2.55,3.34,z-3.48],[d*2.55,3.34,2.36],z===-.01?.12:.054,bronze);
  const entry=portalZ(d);
  for(const [start,end] of [[-12.78,entry-1.1],[entry+1.1,2.02]]){
   wall(d*6,(start+end)/2,rot,end-start)
  }
  wall(d*4.55,.59,pi,3.02);
  wall(d*3.17,-7.705,-rot,.67);
  wall(d*3.17,-4.155,-rot,2.03);
  box(env,d*3.15,1.78,-7.96,.37,3.56,.42,green);
  for(let z of [-4.7,-6.93])box(env,0,3.33,z,6.4,.46,.25,green);
  for(let z of [-2.18,-4.96,-7.69,-10.68]){
   box(env,4.56*d,3.27,z,2.92,.41,.28,metal);
   for(let x of [3.38,5.87]){
    if(x>5&&Math.abs(z-entry)<1.23)continue;
    box(env,d*x,1.55,z,.215,3.1,.235,green);
    for(let y of [.18,1.404,3.016])box(env,d*x,y,z,.27,.135,.303,bronze)
   }
   box(env,d*4.58,3.04,z,.98,.1,.16,ink);box(env,4.58*d,2.98,z,.9,.045,.11,d<0?warm:cold);
   glow(env,4.58*d,2.94,z,1.78,.44,d<0?0xffb04d:0x6bdbd5,.46);
  }
  for(let j=0;j<3;j++){
   if(Math.abs(-3.53-j*2.736-entry)<1.81)continue;
   const g=group(env,5.94*d,1.94,-3.53-j*2.736,rot);
   box(g,0,0,0,1.22,1.49,.14,wood);
   box(g,0,0,.083,1.167,1.43,.045,bronze);
   plane(g,0,0,.11,1.086,1.35,label(['封','存','肆'][j],'#bdab89','#1a2823',.83,true,true));
   box(g,0,.66,.195,.8,.04,.04,brass)
  }
  for(let y of d<0?[2.67]:[2.6,2.76,2.89])pipe(env,[5.77*d,y,.5],[5.77*d,y,-12.6],.054,bronze);
  const v=group(env,5.988*d,1.53,-.66,rot);
  box(v,0,0,.04,1.45,2.93,.1,green);
  plane(v,0,.44,.105,.98,.73,label(d<0?'W':'E','#b39867','#22352b',1.3,false));
  for(let j=0;j<11;j++)box(v,0,-.53+j*.064,.128,.85,.035,.06,ink);
  const l=light(env,d*4.65,2.71,-5.7,d<0?0xffb650:0x72dadd,7.9,5.6);fog.push(l);
  light(env,d*5.11,2.57,-.81,d<0?0xf48b34:0x4fb4c6,1.53,3.61);
  // Corridors have their own pool lights. The guard's inspection lamps are independent.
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
 const lamp=k.add(env,new T.SpotLight(0xffe6b0,0,7.6,.52,.43,1.52),0,1.62,.57);
 lamp.castShadow=true;lamp.shadow.mapSize.setScalar(512);lamp.shadow.autoUpdate=false;
 lamp.shadow.bias=-.00085;lamp.shadow.normalBias=.016;
 env.add(lamp.target);
 const haze=k.add(env,new T.HemisphereLight(0x999eaa,0x59452e,.254),0,0,0);
 // Cut-off dust floating in the booth.
 const geo=new T.BufferGeometry(),xyz=[];
 for(let j=0;j<370;j++)xyz.push(rnd()*5.42-2.71,rnd()*3.4,-3.14+3.6*rnd());
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const dust=k.add(env,new T.Points(geo,new T.PointsMaterial({color:0xf2cf86,map:k.tex(32,32,c=>{c.fillStyle='#fff';c.beginPath();c.arc(16,16,13,0,2*pi);c.fill()}),transparent:true,size:.009,opacity:.37,depthWrite:false})),0,0,0);
 const wingLights=buildWings(k,wall);
 bake(env);
 return {targets,tick(g,t){
   wingLights(g,t);
   const dark=g.out;
   dust.position.x=.153*Math.sin(.41*t);dust.position.y=.089*Math.sin(.72*t);
   const low=!dark&&g.power<16,hum=low&&Math.sin(t*7)>.89?.17:1;
   centre.intensity=dark?.04:(g.trip?.46:1)*hum*(2.96+.079*Math.sin(3*t));
   gallery.intensity=dark?.12:11.65*(1-.93*g.cut);
   for(let i=0;i<2;i++){
    const d=g.closed[i],warn=g.door[i];
    gates[i].position.y=(1-d)*2.52+g.shake*(g.side===i+1?.018:0)*Math.sin(t*75);
    signals[i].intensity=dark?0:warn?2.07+.59*Math.sin(13*t)+g.shake*6:g.mode==='door'&&g.side===i+1?.25+.21*Math.sin(4.5*g.age):.116;
    led[i].color.set(dark?0x0:warn?0xff3620:0xffbd6a);
    lit[i].material.color.set(warn?0xff2806:0xff8d37);lit[i].visible=!dark;
    fog[i].intensity=dark?0:(g.trip?3.64:7.9)+.4*Math.sin(t*15.9+i);
   }
   lamp.intensity=g.light?31:0;
   lamp.shadow.needsUpdate=!!g.light;
   lamp.position.y=2.11;
   lamp.target.position.set(g.light===1?-3.72:3.72,1.37,-.657);
 }};
}
