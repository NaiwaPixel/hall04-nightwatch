import * as T from 'three';
const pi=Math.PI;
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const mix=(a,b,x)=>a+(b-a)*x;

// One jointed night uniform, shared by the live camera, the handover tape
// and the two frames in the contact print. +Z is the back of the coat.
function uniform(k,parent){
 const {group,box,plane,pipe,button,ball,cyl,ring,ink,black,steel,brass,bronze,mat,label,make,bake}=k;
 const wool=mat(0x284645,.96,.025),lapel=mat(0x132624,.84,.09),tape=mat(0xc2a46c,.79,.05);
 wool.map=k.tex(256,256,c=>{
  c.fillStyle='#dddcd4';c.fillRect(0,0,256,256);
  for(let i=0;i<256;i+=4){
   c.fillStyle='#47494560';c.fillRect(0,i,256,1);c.fillRect(i,0,1,256);
   c.fillStyle='#fcf8ee61';c.fillRect(0,i+2,256,1);
  }
  for(let j=0;j<700;j++){
   c.fillStyle='#49484030';c.fillRect(k.rnd()*256,k.rnd()*256,k.rnd()*6,1);
  }
 });
 const leather=mat(0x291d17,.52,.071),glove=mat(0xceba8b,.88,.018);
 const voidMat=k.flat(0x060808),outline=mat(0x70543a,.55,.26);
 const root=group(parent),body=group(root),head=group(body,0,.54,-.012);
 const soft=(p,x,y,z,rx,ry,rz,m)=>{const a=ball(p,x,y,z,1,m);a.scale.set(rx,ry,rz);return a};
 function turn(p,points,m,zScale=1){
  const mesh=make(p,new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),32),m,0,0,0);
  mesh.scale.z=zScale;return mesh;
 }
 const badge=(p,x,y,z,angle,value,w=.18,h=.061)=>{
  const patch=group(p,x,y,z,angle);
  box(patch,0,0,0,w+.012,h+.012,.009,leather);
  const a=label(value,'#f4dfac','#1c3431',w/h,true);
  a.emissiveMap=a.map;a.emissive.setHex(0xffe3af);a.emissiveIntensity=.18;
  plane(patch,0,0,.006,w,h,a);
 };
 turn(body,[[0,-.012],[.164,-.009],[.188,.036],[.172,.118],[.175,.256],[.209,.414],[.223,.483],[.207,.517],[.111,.552],[0,.55]],wool,.66);
 turn(body,[[.19,.065],[.181,.11]],leather,.696);
 turn(body,[[.182,.117],[.18,.124]],outline,.69);
 box(body,0,.092,-.129,.066,.043,.007,brass);
 for(let i=0;i<5;i++)button(body,0,.169+i*.066,-(.117+i*.006),.01,.009,brass,14);
 for(const d of [-1,1]){
  const seam=group(body,d*.173,.504,0);
  box(seam,0,.018,0,.125,.027,.102,lapel);
  for(let j=0;j<2;j++)box(seam,d*(.022+j*.016),.033,0,.008,.004,.096,tape);
  cyl(seam,-d*.042,.037,0,.011,.012,brass,12);
  const pocket=group(body,d*.096,.36,-.116,-d*.33);
  box(pocket,0,0,0,.118,.106,.018,lapel);
  box(pocket,0,.039,-.013,.12,.026,.01,wool);
  button(pocket,0,.038,-.019,.007,.006,brass);
  box(body,d*.061,.457,-.145,.054,.168,.016,lapel).rotation.z=-d*.51;
  pipe(body,[d*.093,.55,.064],[d*.208,.488,.064],.004,tape);
  pipe(body,[d*.143,.45,.105],[d*.127,.146,.087],.004,lapel);
 }
 box(body,0,.421,.144,.34,.022,.013,tape);
 badge(body,0,.341,.14,0,'N° 04',.221,.092);
  badge(body,.103,.366,-.145,pi-.28,'N° 04',.138,.054);
 cyl(body,0,.547,-.012,.103,.094,lapel,30,.098).scale.z=.88;
 // Under the visor there is only the turned-in lining. No second glowing
 // pair of eyes to confuse the gas mask with the mouse in the ducts.
 soft(head,0,.111,-.01,.119,.164,.114,voidMat);
 soft(head,0,.099,.042,.122,.14,.088,ink);
 for(const d of [-1,1]){
  soft(head,d*.11,.103,-.022,.017,.039,.032,leather);
  pipe(head,[d*.101,.071,.012],[d*.065,.002,-.084],.012,leather);
 }
 box(head,0,.015,-.071,.138,.028,.021,leather);
 const cap=group(head,0,.205,0);cap.rotation.x=-.09;
 soft(cap,0,-.033,-.105,.146,.016,.132,leather).rotation.x=-.135;
 turn(cap,[[.126,-.049],[.132,-.004],[.162,.018],[.166,.048],[.142,.061],[0,.07]],wool,1.02);
 cyl(cap,0,-.016,0,.133,.049,lapel,40);
 for(const y of [-.033,-.002])ring(cap,0,y,0,.134,.0038,tape).rotation.x=pi/2;
 button(cap,0,.002,-.137,.028,.018,brass,8);
 button(cap,0,.002,-.147,.017,.006,bronze,6);
 for(const d of [-1,1])button(cap,.127*d,-.015,-.045,.009,.011,brass).rotation.y=pi/2;
 bake(head);head.userData.moving=true;
 const arms=[],legs=[];
 for(const d of [-1,1]){
  const a=group(body,d*.212,.46,-.005),b=group(a,0,-.301,0),hand=group(b,0,-.283,0);
  soft(a,0,-.008,0,.081,.083,.088,wool);
  cyl(a,0,-.158,0,.063,.309,wool,24,.081);
  cyl(a,0,-.151,0,.073,.041,tape);
  cyl(a,0,-.185,0,.071,.009,lapel);
  soft(b,0,0,0,.064,.067,.065,wool);
  cyl(b,0,-.126,0,.049,.255,wool,26,.065);
  cyl(b,0,-.25,0,.055,.059,lapel);
  cyl(b,0,-.229,0,.057,.009,tape);
  cyl(b,0,-.268,0,.055,.006,tape);
  soft(hand,0,-.049,0,.048,.059,.032,glove);
  soft(hand,-d*.042,-.052,-.003,.018,.042,.019,glove).rotation.z=-d*.54;
  const fingers=group(hand);
  for(let i=0;i<4;i++){
   const x=d*(i-1.5)*.021;
   soft(fingers,x,i?-.098:-.13,i?-.012:0,i?.012:.014,i?.028:.059,.014,glove).rotation.x=i?.82:0;
  }
  bake(fingers);fingers.userData.moving=true;
  bake(hand);hand.userData.moving=true;
  bake(b);b.userData.moving=true;
  bake(a);a.userData.moving=true;
  arms.push({a,b,hand,fingers,d});
  const leg=group(root,d*.094,0,0),shin=group(leg,0,-.429,0);
  cyl(leg,0,-.213,0,.074,.432,lapel,26,.092);
  soft(shin,0,0,0,.075,.086,.077,lapel);
  cyl(shin,0,-.215,0,.057,.427,lapel,22,.074);
  cyl(shin,0,-.39,0,.069,.114,leather);
  soft(shin,0,-.442,-.043,.073,.063,.148,ink);
  soft(shin,0,-.483,-.043,.074,.026,.15,black);
  bake(shin);shin.userData.moving=true;
  bake(leg);legs.push({leg,shin,d});
 }
 bake(body);
 function pose({point=0,amount=0,turn=0,stand=0,show=0,breath=0}={}){
  body.position.y=mix(.522,.939,stand);
  body.rotation.set(-.07*(1-stand)+breath,turn*.61,0);
  head.rotation.y=turn*.91;
  head.rotation.x=mix(-.29,.047,stand)+show*.34+breath;
  head.rotation.z=.04+show*.148;
  for(const {a,b,hand,fingers,d} of arms){
   const f=point===d?amount:0,p=d<0?show:0;
   // The elbow may bend only about its local hinge. Rotate the shoulder
   // first so the pointing hand travels in an arc clear of the waist.
   a.rotation.set(mix(.156*(1-stand),-.212,f)+p*.27,0,d*mix(.13,1.475,f),'ZXY');
   b.rotation.x=mix(.98*(1-stand)+.08,.364,f)*(1-p)+p*2.04;
   b.rotation.z=d*.204*f;
   hand.rotation.x=-.107+p*.63;
   fingers.rotation.x=(1-f)*(.74+.09*p);
   fingers.scale.y=.615+.385*f;
  }
  for(const {leg,shin,d} of legs){
   leg.position.y=body.position.y;
   leg.rotation.set((1-stand)*1.56,-d*.093,d*.071);
   shin.rotation.x=-(1-stand)*1.56;
  }
 }
 pose();
 return {root,body,head,pose,hand:arms[0].hand};
}
function swivelSeat(k,p){
 const {group,box,pipe,ring,button,cyl,mat,bake,ao,metal,brass,ink,bronze}=k;
 const cushion=mat(0x503025,.67,.13);
 const seat=group(p),moving=group(seat);
 cyl(seat,0,.203,0,.044,.347,metal);
 for(const h of [.095,.19,.34])cyl(seat,0,h,0,.063,.031,brass);
 for(let i=0;i<5;i++){
  const foot=group(seat,0,0,0,i*2*pi/5);
  pipe(foot,[0,.137,0],[0,.068,.317],.027,metal);
  button(foot,0,.045,.302,.043,.042,ink).rotation.y=pi/2;
 }
 ao(seat,0,.004,.032,1.21,1.14);
 cyl(moving,0,.383,0,.31,.067,bronze,36);
 cyl(moving,0,.428,0,.293,.054,cushion,36,.279);
 ring(moving,0,.448,0,.277,.008,brass).rotation.x=pi/2;
 for(const d of [-1,1]){
  pipe(moving,[d*.162,.39,.163],[d*.16,.845,.248],.02,metal);
  box(moving,d*.188,.75,.269,.043,.25,.024,bronze);
  for(const y of [.68,.825])button(moving,d*.184,y,.291,.013,.02,brass);
 }
 box(moving,0,.756,.229,.44,.237,.066,cushion);
 box(moving,0,.758,.26,.323,.178,.026,metal);
 box(moving,0,.877,.237,.443,.014,.073,brass);
 k.plane(moving,0,.759,.275,.173,.078,k.label('04','#ffeac5','#223535',2.18));
 bake(moving);moving.userData.moving=true;bake(seat);
 return {seat,moving};
}

export function createRelief(k){
 const root=k.group(k.env);
 const {seat,moving}=swivelSeat(k,root),officer=uniform(k,root);
 const x=1.043,z=.174;
 seat.position.set(x,0,z);
 root.visible=false;
 function watch(g,t,calm){
  const h=g.handover;
  root.visible=!!h&&!g.out&&!g.intruder;
  if(!root.visible)return;
  const spin=Math.max(0,h.spin-.4);
  seat.visible=true;moving.rotation.y=.03+(calm?.29:1.42)*Math.exp(-spin*1.36)*Math.sin(spin*6.28);
  officer.root.visible=!!(g.monitor&&g.cam===3&&h.active&&!h.ready);
  if(!officer.root.visible)return;
  officer.root.position.set(x,0,z);officer.root.rotation.y=0;
  const ext=ease((h.age-.16)/.56),twist=ease((h.looked-.91)/.97);
  const away=h.claim===1?-1:1;
  officer.pose({point:away,amount:ext,turn:away*(.051+twist*.22),breath:calm?0:.021*Math.sin(t*2.31)});
 }
 return {root,seat,moving,officer,watch};
}
