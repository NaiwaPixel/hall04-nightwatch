import * as T from 'three';
import {roomFaceX} from './plan.js';

// Hall coordinates, +Z south. The west line turns east behind the office,
// then north into the receiving slot. Distances run along the belt centre.
export const railX=-8.71;
const slotX=.76,turnZ=6.19,radius=1.32,startZ=-5.12;
const corner=radius*Math.PI/2,end1=turnZ-radius-startZ,end2=end1+corner,
      end3=end2+slotX-railX-2*radius,end4=end3+corner,end5=end4+turnZ-radius-1.03;
function track(s){
 if(s<=end1)return [railX,startZ+s,0];
 if(s<end2){
  const angle=(s-end1)/radius;
  return [railX+radius*(1-Math.cos(angle)),turnZ-radius+radius*Math.sin(angle),angle];
 }
 if(s<=end3)return [railX+radius+s-end2,turnZ,Math.PI/2];
 if(s<end4){
  const angle=(s-end3)/radius;
  return [slotX-radius+radius*Math.sin(angle),turnZ-radius*(1-Math.cos(angle)),Math.PI/2+angle];
 }
 return [slotX,turnZ-radius-(s-end4),Math.PI];
}
// A CCTV cut hides the journey down the west riser. The timed challenge
// starts at the entrance to 09 and ends inside the slot on the 04 side.
const entrance=end3-3.15,travel=end5-.59-entrance;
export function onConveyor(progress){return track(entrance+progress*travel)}

export function buildAnnex(k,wall){
 const {env,group,box,plane,cyl,button,light,pipe,cable,glow,label,flat,mat,
        green,ground,metal,steel,ink,black,rim,ivory,bronze,brass,wood,bake}=k;
 const pi=Math.PI;
 const a=group(env,railX,0,0);
 const amber=flat(0xffce85),mint=flat(0xbaeee1),lamp=flat(0xff9338),rubber=mat(0xe3e8de,.93);
 const sign=(p,x,y,z,w,h,str,fg='#e4d8ad',bg='#283d35')=>plane(p,x,y,z,w,h,label(str,fg,bg,w/h,true));
 wall(railX,-7.16,0,5.38);
 for(const d of [-1,1]){
  const wallX=d>0?-roomFaceX:railX-2.69;
  wall(wallX,-4.69,-d*pi/2,4.96);
  wall(wallX,.181,-d*pi/2,4.79);
  wall(railX+d*1.85,-2.22,0,1.69);wall(railX+d*1.85,-2.37,pi,1.69);
  for(let j=0;j<4;j++)plane(a,d*1.345,.003,1.353-2.433*j,2.69,2.433,ground).rotation.x=-pi/2;
  for(const z of [-6.48,-3.07,-1.78,1.56]){
   box(a,2.12*d,1.59,z,.092,3.18,.132,metal);
   box(a,2.12*d,1.64,z,.13,.074,.165,bronze);
  }
  for(let i=0;i<3;i++)pipe(a,[d*(1.22+i*.19),3.25,-7],[d*(1.22+i*.19),3.25,2.31],.058,i?steel:bronze);
 }
 box(a,0,3.62,-2.3,5.38,.16,9.56,green);
 box(a,0,3.05,-2.22,2.08,1.19,.22,metal);
 sign(a,0,2.86,-2.09,1.80,.40,'08  /  典 藏 库');
 const labelFilm=label('易 碎','#5b2d19','#d6bd89',2.31,true);
 function crate(p,x,y,z,w,h,d,tape){
  const c=group(p,x,y,z);
  box(c,0,h*.5,0,w,h,d,tape?wood:green);
  for(const side of [-1,1]){
   box(c,side*w*.42,h*.5,0,.04,h+.009,d+.026,metal);
   box(c,0,h*(.5+side*.43),d*.51,w*.91,.029,.016,bronze);
   button(c,side*w*.42,h*.8,d*.52,.014,.025,brass,8);
  }
  if(tape)plane(c,-.05,.43*h,d*.5+.016,.36*w,.155*w,labelFilm);
  else box(c,0,h*.65,d*.51,w*.21,.073,.023,rim);
  return c
 }
 // CAM 08. Two bays of accession cases, with an open shelf at eye level.
 const r=group(a,0,0,-5.78);
 const profile=mat(0x32463d,.52,.26);
 for(const x of [-2.32,-.77,.77,2.32]){
  for(const z of [-.68,.60])box(r,x,1.61,z,.073,3.22,.067,metal);
  for(let i=0;i<13;i++)box(r,x,.12+i*.24,.638,.019,.054,.011,ink);
 }
 for(const y of [.175,1.02,2.23,3.13]){
  box(r,0,y,0,4.74,.079,1.28,profile);
  box(r,0,y,.65,4.73,.059,.045,bronze);
  for(const x of [-.77,.77])button(r,x,y,.684,.018,.021,rim,9);
 }
 for(let i=-1;i<=1;i++){
  for(const z of [-.356,.265])crate(r,1.54*i,.215,z,1.26,.65,.55,i!==0);
  crate(r,i*1.55,2.27,-.036,1.24,.656,.9,i===0);
  if(i){
   const c=group(r,i*1.56,1.06,-.007);
   crate(c,0,0,.03,1.37,.39,.99,false);
   for(const v of [-1,0,1]){
    cyl(c,v*.39,.688,.1,.145,.58,ivory,16);cyl(c,v*.39,.99,.1,.156,.06,metal,16);
    plane(c,v*.39,.69,.25,.213,.165,k.ledger);
   }
  }
 }
 sign(r,0,1.015,.678,.5,.123,'04    /    02','#35332a','#d4b879');
 sign(r,0,2.225,.681,.69,.141,'08   典藏库');
 box(r,0,2.151,-.44,1.13,.034,.14,ink);box(r,0,2.133,-.36,.995,.027,.033,mint);
 glow(r,0,2.096,-.34,1.6,.27,0x98edda,.35);
 cable(a,[[-2.1,3.2,-5.3],[-.68,2.79,-5.1],[1.37,3.32,-4.78]],.024);
 // The 04 rear wall has a genuine 1.42 m opening. Both faces of the chute
 // share the same steel casing, shutter and belt instead of separate props.
 for(const d of [-1,1]){
  const jamb=slotX+d*.71,width=Math.abs(3*d-jamb),mid=(jamb+3*d)/2;
  wall(mid,2.38,pi,width);wall(mid,2.58,0,width);
 }
 const rear=group(env,slotX,0,2.48);
 box(rear,0,.34,0,1.42,.68,.21,green);
 box(rear,0,2.81,0,1.42,1.74,.21,green);
 for(const d of [-1,1]){
  box(rear,d*.737,1.293,.022,.175,1.39,.69,metal);
  box(rear,d*.685,1.315,.376,.072,1.29,.039,bronze);
  for(let i=0;i<5;i++)button(rear,d*.74,.831+i*.236,.386,.022,.027,brass,8);
 }
 box(rear,0,2.036,.18,1.83,.27,.77,metal);
 box(rear,0,2.043,.577,1.75,.093,.032,k.danger);
 box(rear,0,2.45,.167,2.28,.54,.124,metal);
 sign(rear,0,2.45,.234,2.18,.45,'04  /  值班室','#eddaaf','#692e20');
 const cover=group(rear);cover.userData.moving=true;
 for(let i=0;i<8;i++){
  box(cover,0,.967+i*.127,0,1.285,.122,.083,steel);
  box(cover,0,.92+i*.127,.045,1.281,.021,.014,ink);
 }
 box(cover,0,.923,.042,1.297,.075,.063,bronze);bake(cover);
 const tray=group(env,slotX,0,1.425);
 box(tray,0,.348,.214,1.335,.695,1.32,green);
 box(tray,0,.959,-.41,1.342,.216,.146,steel);
 box(tray,0,1.07,-.41,1.373,.028,.173,k.danger);
 for(const d of [-1,1]){
  box(tray,d*.606,1.016,.239,.133,.211,1.28,metal);
  box(tray,d*.606,1.128,.239,.14,.012,1.27,bronze);
  cyl(tray,d*.604,1.168,-.268,.056,.068,lamp,12);
 }
 const plate=group(tray,0,1.097,-.204);
 plate.rotation.x=-pi/2;
 box(plate,0,0,0,.943,.241,.025,metal);
 sign(plate,0,0,.014,.93,.227,'09  /  收件','#f9edc8','#692e20');

 // Rear service passage. A lit steel portal marks the entry from the west.
 const b=group(env);
 wall(-4.06,9.15,pi,14.68);wall(3.28,5.865,-pi/2,6.57);
 wall(-11.4,5.865,pi/2,6.57);wall(-4.51,2.58,0,3.02);
 box(b,-4.06,3.73,5.865,14.68,.16,6.57,green);
 for(let j=0;j<6;j++)for(let i=0;i<3;i++){
  plane(b,-10.176+j*2.447,.003,3.675+i*2.19,2.447,2.19,ground).rotation.x=-pi/2;
 }
 const opening=group(b,-4.01,0,turnZ,pi/2);
 box(opening,0,3.02,0,2.13,1.3,.36,green);
 wall(-4.01,3.8525,pi/2,2.545);wall(-4.01,8.18,pi/2,1.94);
 sign(opening,0,2.69,.195,1.84,.375,'08  /  典藏库');
 for(const d of [-1,1]){
  box(opening,d*1.007,1.204,.11,.178,2.41,.24,metal);
  box(opening,d*1.013,1.219,.256,.101,2.4,.047,bronze);
  box(opening,d*1.005,1.689,.32,.19,.32,.068,ink);
  button(opening,d*1.005,1.706,.37,.063,.069,lamp);
 }
 // Bent carrier bed. The rib texture moves by the same arc length as the
 // exhibit and runs backwards with it when the drive changes direction.
 const tread=k.tex(256,64,(ctx,w,h)=>{
  ctx.fillStyle='#292e2a';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#414840';
  for(let x=0;x<w;x+=5)ctx.fillRect(x,0,1,h);
  ctx.fillStyle='#796e56';ctx.fillRect(0,0,w,3);
  for(const x of [8,w-34]){
   ctx.fillStyle='#c19b57';ctx.fillRect(x,16,26,8);
   ctx.fillStyle='#131415';ctx.fillRect(x+8,18,10,4);
  }
 });
 rubber.map=tread;
 const route=(p,w,y,m)=>{
  const verts=[],uv=[],index=[],count=150;
  for(let j=0;j<=count;j++){
   const s=end5*j/count,[x,z,a]=track(s);
   for(const d of [-1,1]){
    const lateral=p+d*w*.5;
    verts.push(x+lateral*Math.cos(a),y,z-lateral*Math.sin(a));
    uv.push((d+1)*.5,s/.29)
   }
   if(j<count){const q=j*2;index.push(q,q+2,q+1,q+1,q+2,q+3)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(index);geo.computeVertexNormals();
  k.make(b,geo,m,0,0,0)
 };
 route(0,1.09,.9,rubber);
 for(const d of [-1,1])route(d*.598,.12,1.013,bronze);
 for(let i=0;i<116;i++){
  const length=end5/116,[x,z,yaw]=track(length*(i+.5));
  const segment=group(b,x,0,z,yaw);
  box(segment,0,.76,0,1.225,.255,length*1.09,metal);
  for(const d of [-1,1]){
   box(segment,d*.598,.904,0,.118,.21,length*1.55,green);
   if(i%4===0){
    box(segment,d*.58,.324,0,.092,.648,.105,metal);
    box(segment,d*.58,.046,0,.145,.092,.18,bronze);
    box(segment,d*.599,1.014,0,.096,.009,.065,steel);
   }
  }
 }
 for(const [x,z] of [[-2.7,3.31],[-1.6,3.27],[2.46,3.42],[2.62,4.27],[2.61,6.17],[-3.24,4.45]]){
  crate(b,x,0,z,1,.769,.75,true);
  if(z<4)crate(b,x,.8,z,.968,.62,.71,false).rotation.y=.127;
 }
 // A matching handwheel, terminal and roller motor at the outside bend.
 const motor=group(b,1.399,0,5.74,-.57);
 box(motor,0,.531,0,.58,1.06,.53,green);
 box(motor,0,1.249,0,.718,.532,.48,steel);
 sign(motor,0,1.381,.25,.637,.167,'09 / 逆转');
 for(const d of [-1,1])button(motor,d*.14,1.16,.266,.082,.065,d<0?ink:lamp);
 k.ring(motor,0,.654,.29,.197,.028,bronze);
 for(let i=0;i<3;i++)box(motor,0,.654,.29,.053,.394,.05,metal).rotation.z=i*pi/3;
 for(let i=0;i<4;i++){
  pipe(b,[-3.91,3.22,.15*i+3.37],[3.21,3.22,.15*i+3.37],.057,i?steel:bronze);
  pipe(b,[2.71-i*.2,3.38,2.61],[2.71-i*.2,3.38,9.1],.068,i%2?bronze:steel);
 }
 cable(b,[[2.75,3.32,4.21],[1.1,2.89,3.16],[-1.8,3.25,3.87]],.022);
 for(const [x,z] of [[-.47,3.67],[-2.32,6.31],[-7.73,5.9]]){
  box(b,x,2.96,z,1.54,.13,.31,metal);
  box(b,x,2.871,z,1.364,.083,.203,amber);
  glow(b,x,2.81,z,2.05,.339,0xeeb46c,.52);
  for(const d of [-1,1])pipe(b,[x+d*.56,2.94,z],[x+d*.56,3.65,z],.016,black);
 }
 box(rear,0,1.916,.415,1.155,.032,.079,lamp);
 // Keep the number of lights stable while switching cameras.
 light(env,railX-.58,2.02,-4.67,0xffcf80,2.82,3.7);
 light(env,railX+.35,1.95,-6.02,0x8bf3df,1.49,2.24);
 light(env,.44,2.6,3.87,0xffc784,7.43,5.24);
 light(env,-2.05,2.48,6.88,0x83eedb,5.62,4.95);
 bake(a);a.userData.moving=true;
 bake(b);b.userData.moving=true;
 return g=>{
  const {phase,progress}=g.visitors.egg;
  const active=phase==='belt'||phase==='reverse';
  a.visible=g.lift>.01&&(g.cam===7||g.cam===8);
  b.visible=g.lift>.01&&(g.cam===7||g.cam===8||g.cam===3);
  const offset=active?progress*travel:0;
  tread.offset.y=-offset/.29;
  cover.position.y=active?T.MathUtils.smoothstep(progress,.59,.767)*1.07:g.intruder==='egg'?1.07:0;
  lamp.color.set(phase==='reverse'?0x74f7b8:phase==='belt'?(Math.sin(g.t*6)>0?0xff963b:0xca4d09):0x595749);
 };
}
