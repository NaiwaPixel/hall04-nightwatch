import {extension,portalZ,bayZ,corridorX,roomFaceX} from './plan.js';
import * as T from 'three';

// Three linked spaces share wall openings, lights and sight lines with the
// chamber, rather than being independent backgrounds for the camera feeds.
export function buildWings(k,wall){
 const {env,group,box,plane,make,button,cable,cyl,pipe,light,glow,label,mat,flat,
  ivory,brass,bronze,metal,wood,green,ground,steel,ink,ledger}=k;
 const pi=Math.PI,amber=flat(0xffc171),aqua=flat(0x9aece5),red=flat(0xff3210);
 const sign=(p,x,y,z,w,h,text,fg='#e2ca92',bg='#1c2b26')=>
  plane(p,x,y,z,w,h,label(text,fg,bg,w/h,true));
 for(const d of [-1,1]){
  const x=d*8.71,z=portalZ(d);
  wall(x,z-2.73,0,5.45);wall(x,z+2.73,pi,5.45);
  wall(d*11.41,z,-d*pi*.5,5.46);
  wall(d*roomFaceX,z-1.915,d*pi*.5,1.63);
  wall(d*roomFaceX,z+1.915,d*pi*.5,1.63);
  for(let i of [-1,1])for(let j of [-1,1])
   plane(env,x+i*1.35,0,z+j*1.365,2.7,2.73,ground).rotation.x=-pi/2;
  box(env,x,3.75,z,5.55,.16,5.5,green);
  for(const edge of [3.17,corridorX]){
   const entry=edge===corridorX?z:bayZ;
   // Extend the jamb into the room without moving the corridor-facing reveals.
   const extra=edge===corridorX?roomFaceX-corridorX:0;
   const jambX=(edge+extra/2)*d;
   box(env,jambX,3.15,entry,.31+extra,1.09,2.24,metal);
   for(let s of [-1,1])box(env,jambX,1.34,entry+s*1.1,.25+extra,2.68,.14,bronze);
   const header=group(env,d*(edge+(edge>4?-.18:.18)),2.86,entry,(edge>4?-1:1)*d*pi/2);
   sign(header,0,0,0,1.4,.36,edge<4?'06 · 转运间':d<0?'05 · 修复室':'07 · 配电室');
   box(header,0,-.22,.02,.85,.046,.073,edge<4?red:d<0?amber:aqua);
   for(let j=-4;j<=4;j++)box(env,d*edge,.009,entry+j*.224,.29,.014,.104,j%2?ink:brass).rotation.y=.4;
  }
  for(const off of [-1.72,.8])pipe(env,[6*d,3.39,z+off],[11.36*d,3.39,z+off],.058,bronze);
 }
 // Conservation bench and split hanging dust sheets, open in the centre.
 const studio=group(env,0,0,extension(-1));
 const west=group(studio,-8.55,0,-8.42);
 sign(west,-.04,2.41,.02,2.4,.61,'修 复 室    /    05','#f4d39b','#4a2916');
 box(west,0,.917,0,4.82,.13,1,wood);box(west,0,.83,.51,4.87,.08,.11,bronze);
 for(let i=-2;i<=2;i++){
  box(west,i,.394,0,.095,.86,.8,metal);
  const jar=group(west,i*.81,.985,.17);
  cyl(jar,0,.16,0,.14,.32,i%2===0?ivory:green);
  cyl(jar,0,.34,0,.152,.06,bronze);
  plane(jar,0,.177,.141,.17,.118,ledger);
  plane(west,i*.78+.17,1.71,.014,.34,.41,ledger).rotation.z=.15*Math.sin(i+1);
 }
 const tarpaulin=mat(0xb49770,.96);tarpaulin.side=T.DoubleSide;
 const sheets=[];
 for(const d of [-1,1]){
  const rail=group(studio,-8.5+d*1.17,0,-6.19+d*1.05,-.79);
  pipe(rail,[-.74,3.05,0],[.74,3.05,0],.031,brass);
  for(const i of [-.57,.57])cyl(rail,i,3.35,0,.017,.67,steel);
  const geo=new T.PlaneGeometry(1.42,2.93,46,15),a=geo.attributes.position;
  for(let j=0;j<a.count;j++){
   const x=a.getX(j),y=a.getY(j),s=(1.47-y)/2.94;
   a.setXYZ(j,x*(.94+s*.11),y+.058*Math.cos(x*8)*s,.083*Math.sin(x*21+s)+.036*Math.sin(x*38-s*.78));
  }
  geo.computeVertexNormals();
  const cloth=make(rail,geo,tarpaulin,0,1.583,0);
  cloth.userData.moving=true;sheets.push(cloth);
  for(let j=-3;j<=3;j++)k.ring(rail,j*.19,3.044,0,.058,.011,brass);
 }
 const bulb=group(studio,-9.36,2.69,-6.05);
 cyl(bulb,0,.5,0,.021,1.01,ink);cyl(bulb,0,.1,0,.33,.22,green,28,.098);
 cyl(bulb,0,-.02,0,.267,.033,amber);
 glow(bulb,0,-.11,0,1.63,.83,0xffbc62,.61);
 light(bulb,0,-.31,0,0xffaf57,6.13,5.74);
 const annex=group(env,0,0,extension(1));
 // Switchgear, enamel warning plates and a cable loom in the eastern wing.
 const service=group(annex,8.55,0,-8.41);
 sign(service,0,2.86,.35,2.78,.56,'07    /    高 压 危 险','#ffdbaf','#6e2117');
 const dial=label('V     A','#172121','#dfdac2',2.43);
 for(let j=-2;j<=2;j++){
  const c=group(service,j*.973,0,0);
  box(c,0,1.243,0,.94,2.46,.79,steel);
  box(c,0,1.276,.41,.86,2.31,.054,green);
  box(c,0,1.922,.432,.66,.36,.098,ink);
  plane(c,0,1.918,.49,.595,.244,dial);
  for(let i=-1;i<=1;i++){
   button(c,i*.199,1.546,.441,.05,.05,i===0?red:amber,12);
   cyl(c,i*.218,2.956,-.173,.058,1.24,metal);
  }
  box(c,0,1.117,.5,.16,.322,.123,ink);
  box(c,0,1.148,.612,.212,.076,.15,brass);
  for(let i=0;i<6;i++)box(c,0,.35+i*.063,.454,.57,.025,.032,ink);
 }
 for(let i=0;i<4;i++){
  cable(annex,[[11.29,3.31,-4.6-i*.146],[10.27,2.86-i*.047,-6.06],[9.46,3.09,-7.68],[7.61+i*.25,2.41,-8.47]],.024,i%2?ink:bronze);
 }
 box(annex,8,3.14,-6.13,1.76,.094,.27,metal);
 for(let i=0;i<2;i++)box(annex,8,3.072,-6.23+i*.14,1.71,.064,.059,aqua);
 const alarm=light(annex,8.89,2.09,-7.41,0xff3516,.62,3.93);
 const main=light(annex,8.04,2.72,-6.27,0x8fdfe8,7.72,5.56);
 const pilot=glow(service,0,1.55,.636,2.43,2.57,0xf3431d,.13);
 // Opaque fire shutter across the entire transfer bay. Both directions
 // around it lead through a side corridor. CAM 01 is on the gallery side.
 const partition=wall(0,-7.949,0,6.34,metal);
 const shutter=group(partition,0,0,.116);
 for(let j=0;j<26;j++){
  const y=.07+j*.122;
  box(shutter,0,y,0,3.76,.121,.143,steel);
  box(shutter,0,y-.05,.077,3.76,.026,.053,metal);
 }
 for(const d of [-1,1]){
  box(shutter,d*2.54,1.82,.009,1.41,3.63,.14,green);
  box(shutter,d*1.92,1.62,.11,.17,3.24,.21,ink);
  box(shutter,d*1.92,1.62,.233,.038,3.24,.047,bronze);
  pipe(shutter,[d*2.22,0,.26],[d*2.22,3.52,.26],.05,bronze);
  box(shutter,d*.5,.49,.115,.65,.085,.097,ink);
 }
 box(shutter,0,3.23,.148,4.24,.36,.31,metal);
 box(shutter,0,3.05,.223,1.63,.046,.083,amber);
 sign(shutter,0,1.82,.13,1.62,.42,'防 火 卷 帘','#d7c39a','#442822');
 const rear=light(shutter,0,2.81,.63,0xffbc76,1.29,2.98);
 // A trolley and chain hoist just outside the guard's observation window.
 function crate(p,x,y,z,w,h){
  const frame=group(p,x,y,z);
  box(frame,0,h*.5,0,w,h,.72,wood);
  for(let d of [-1,1]){
   box(frame,.38*w*d,h*.5,0,.068,h+.03,.77,bronze);
   box(frame,0,h*(.5+d*.431),0,w+.04,.069,.79,metal);
   plane(frame,0,h*.54,.37*d,w*.38,h*.51,ledger).rotation.y=d===1?0:pi;
  }
 }
 const cart=group(env,1.87,0,-4.4,-.39);
 box(cart,0,.231,0,1.59,.11,.93,green);
 for(const d of [-1,1]){
  for(const x of [-.64,.64])button(cart,x,.104,d*.39,.104,.084,ink);
  cyl(cart,.75,.71,d*.38,.032,1.01,brass);
 }
 pipe(cart,[.75,1.19,-.38],[.75,1.19,.38],.041,brass);
 crate(cart,0,.314,0,1.19,.82);
 crate(env,-2.18,0,-4.02,1.46,.904);
 crate(env,-2.19,.94,-4.02,1.1,.62);
 for(let i=0;i<3;i++){
  box(env,-1.44+i*1.44,.008,-5.25,.86,.011,.054,brass);
 }
 const pulleys=[];
 for(let x of [-1.29,1.61]){
  const chain=group(env,x,3.38,-5.37);
  for(let i=0;i<13;i++){
   const r=k.ring(chain,0,-.081*i,0,.039,.009,bronze);
   r.scale.y=1.68;r.rotation.y=i%2*pi*.5
  }
  k.ring(chain,0,-1.19,0,.13,.024,brass);
  k.bake(chain);chain.userData.moving=true;pulleys.push(chain);
 }
 const header=group(env,0,2.43,-3.38,pi);
 sign(header,0,0,0,1.77,.35,'06    /    禁 止 穿 行','#f8e4ae','#772517');
 box(header,0,.244,.054,.69,.048,.085,red);
 const glass=light(env,-.81,2.31,-3.61,0xff8b49,.79,3.4);
 const halo=glow(header,0,.263,.138,1.72,.63,0xff3012,.49);
 // CAM 06 is mounted beside the east door, looking back at the booth.
 // The old interlock repeater faces the camera so the hidden door still
 // has a physical tell. East is on the left from this side of the glass.
 const relay=group(env,-1.58,2.34,-3.98,2.34);
 box(relay,0,0,0,1.4,.485,.119,metal);
 box(relay,0,0,.067,1.35,.437,.039,ink);
 const indicators=[];
 for(const d of [-1,1]){
  const x=-d*.332;
  pipe(relay,[x,.21,0],[x,1.38,0],.016,bronze);
  const plate=label(d<0?'西  W':'E  东','#281e10','#ecd19e',1.72);
  plate.color.setScalar(.018);
  plate.emissiveMap=plate.map;
  plate.emissive.setHex(d<0?0xffc987:0xafeaff);
  plane(relay,x,0,.098,.618,.358,plate);
  const flare=glow(relay,x,0,.126,1.165,.714,d<0?0xffb157:0x8bdfff);
  indicators.push({plate,flare});
 }
 return (g,t)=>{
  const blink=g.trip?.46+.31*Math.cos(5.84*t):.077;
  alarm.intensity=g.out?0:blink*7;
  main.intensity=g.out?0:g.trip?.62:7.72;
  pilot.material.opacity=g.out?0:blink;
  const side=g.latchSide;
  const elapsed=g.afterLight>0?4:g.handover?.active?Math.max(0,g.handover.age-g.handover.click):Math.max(0,g.age-.65);
  const latch=side?Math.min(1,elapsed*6):0;
  const swing=side?Math.exp(-elapsed*.88)*Math.sin(elapsed*6.2):0;
  for(let i=0;i<2;i++){
   const {plate,flare}=indicators[i];
   const open=side===i+1;
   const hot=open?latch*(1+.14*swing):0;
   plate.emissiveIntensity=g.out?0:.031+hot*1.24;
   flare.material.opacity=hot*.31;
   pulleys[i].rotation.z=open?(i?1:-1)*.44*swing:0;
  }
  // Reuse the existing lamp for the pool of light at the released door.
  rear.position.set(side?(side===1?-2.83:2.83):0,side?1.32:2.81,side?2.12:.63);
  rear.color.setHex(side===2?0x8bdfff:0xffbc76);
  rear.intensity=g.out?0:side?latch*5.8:g.byGlass?.24:1.29;
  glass.intensity=g.out?0:g.byGlass?2.87:.79;
  halo.material.opacity=g.byGlass?.84:.31;
  sheets.forEach((s,i)=>{s.rotation.y=Math.sin(t*1.09+i)*.036+(g.mode==='repair'?Math.sin(g.age*4)*.22*Math.exp(-g.age*.91):0)});
 };
}
