import * as T from 'three';
const pi=Math.PI;
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)};
export const runningTime={returned:8.6,unsealed:11.6};
export const cuts={
 returned:[[0,'key'],[.93,'stamp'],[1.94,'spool'],[3.92,'key'],[6.57,'behind']],
 unsealed:[[0,'key'],[1.15,'case'],[2.47,'paper'],[4.25,'spool'],[7.45,'spool'],[10.17,'behind']]
};
export const captions={
 returned:{label:'交还钥匙',title:'有人接班',text:'接班人举起了那把钥匙。胸前的工号和你的一样，都是 04。你走出值班室，身后又响起了第一夜的脚步。'},
 unsealed:{label:'打开交接匣',title:'第四号藏品',text:'相片拍于开馆前。你穿着值班制服，站在玻璃后面。奶蛙坐在你的位子上。桌上的风扇慢慢停了。'}
};

// Geometry at desk scale. The tag, bow, collar, wards and the two dents
// in the teeth stay attached when the key turns or changes hands.
function makeKey(k,p,held=false){
 const {group,ring,pipe,box,button,plane,label,brass,bronze,ink,bake}=k;
 const a=group(p);
 for(const [radius,thick] of [[.021,.0037],[.014,.0018]])ring(a,-.016,0,0,radius,thick,brass).rotation.x=pi/2;
 pipe(a,[.003,0,0],[.103,0,0],.0048,brass,24);
 for(const x of [.011,.018,.068,.075])pipe(a,[x,0,0],[x+.004,0,0],.0078,bronze);
 for(const [x,length] of [[.084,.011],[.094,.017],[.101,.009]])
  box(a,x,0,length*.5,.006,.007,length,brass);
 ring(a,-.046,0,0,.012,.0017,bronze).rotation.z=.34;
 box(a,-.091,0,0,.076,.004,.043,brass);
 box(a,-.092,.002,0,.07,.002,.037,ink);
 const tag=label('N° 04','#fae6b0','#123332',1.96);
 tag.emissiveMap=tag.map;tag.emissive.setHex(0xffe6a9);tag.emissiveIntensity=.23;
 plane(a,-.092,.0032,0,.068,.035,tag).rotation.set(-pi/2,0,held?pi:0);
 plane(a,-.092,-.0023,0,.068,.035,tag).rotation.set(pi/2,0,held?pi:0);
 button(a,-.055,.001,0,.0025,.005,bronze).rotation.x=pi/2;
 bake(a,true);
 return a;
}
// The strip bridges the front edge. Each piece stays with the correct half
// of the case when the lid opens. Leave the torn edge visible from above.
function seal(k,lid,base){
 const paper=k.mat(0xefe2bf,.87,.03);
 const strip=(torn)=>{
  const m=k.mat(0xffffff,.92,.018);
  m.map=k.tex(384,208,c=>{
   c.fillStyle='#dcc69a';c.fillRect(0,0,384,208);
   c.fillStyle='#82241b';c.fillRect(5,4,374,200);
   c.strokeStyle='#e4bd7e';c.lineWidth=3;c.strokeRect(14,13,356,182);
   c.fillStyle='#efcf99';c.font='bold 64px serif';c.textAlign='center';
   c.fillText('封　存',192,90);
   c.font='bold 32px monospace';c.fillText('HALL  04',192,153);
   if(torn){
    c.globalCompositeOperation='destination-out';
    c.beginPath();c.moveTo(0,133);
    for(let i=1;i<=32;i++)c.lineTo(i*12,88+(i*17%37)+Math.sin(i*.62)*24);
    c.lineTo(384,208);c.lineTo(0,208);c.fill();
   }
  });
  m.alphaTest=.4;m.side=T.DoubleSide;
  const part=k.plane(lid,-.074,.0278,.195,.078,.043,m);
  part.rotation.x=-pi/2;
  return part;
 };
 const intact=strip(false),broken=strip(true);
 const edge=k.mat(0x841e16,.77,.034);
 const band=k.box(lid,-.074,.011,.2166,.077,.033,.001,edge);
 const rest=k.box(base,-.074,.095,.111,.077,.023,.001,edge);
 const torn=k.box(base,-.074,.097,.1121,.077,.012,.001,paper);
 torn.rotation.z=-.07;
 return open=>{
  intact.visible=band.visible=!open;
  broken.visible=torn.visible=open;
  rest.visible=true;
 };
}
function makeCase(k){
 const {env,group,box,button,plane,brass,ink,black,wood,bronze,ivory,ao,label,bake}=k;
 const root=group(env,-.483,.809,-.548,.136);
 const base=group(root);
 box(base,0,.009,0,.345,.018,.214,wood);
 box(base,0,.02,0,.319,.008,.184,ink);
 for(const d of [-1,1]){
  box(base,0,.062,d*.102,.345,.093,.014,wood);
  box(base,.165*d,.062,0,.014,.092,.19,wood);
  box(base,0,.013,.108*d,.348,.012,.005,bronze);
  box(base,0,.102,.108*d,.349,.008,.005,brass);
  for(const x of [-.158,.158]){
   box(base,x,.055,.11*d,.025,.104,.005,bronze);
   for(const h of [.027,.085])button(base,x,h,.114*d,.003,.003,brass,10);
  }
 }
 box(base,0,.064,.113,.054,.071,.009,bronze);
 button(base,0,.066,.12,.018,.009,brass);
 button(base,0,.068,.126,.006,.003,black);
 box(base,0,.059,.127,.007,.014,.004,black);
 plane(base,-.082,.064,.111,.079,.033,label('B2 · 04','#eed79b','#1e2e27',2.4));
 const lid=group(root,0,.113,-.108);
 // The slot is a real aperture between two boards.
 box(lid,0,.014,.129,.347,.026,.174,wood);
 box(lid,0,.014,.009,.347,.026,.018,wood);
 box(lid,0,.027,.03,.255,.004,.039,black);
 box(lid,0,.029,.03,.257,.003,.024,ink);
 for(const d of [-1,1]){
  box(lid,d*.15,.013,.029,.048,.027,.028,wood);
  box(lid,d*.15,.028,.108,.022,.006,.216,bronze);
  box(lid,d*.15,.014,.217,.023,.028,.006,brass);
  box(lid,0,.028,.03+.016*d,.258,.003,.005,brass);
  for(const z of [.02,.192])k.cyl(lid,.15*d,.032,z,.004,.004,brass,12);
  k.pipe(lid,[d*.132,0,0],[d*.081,0,0],.009,bronze);
 }
 plane(lid,0,.0285,.078,.158,.041,label('交 接 匣','#493820','#d0ae73',3.87,true,true)).rotation.x=-pi/2;
 box(lid,0,-.003,.11,.327,.005,.191,ink);
 const prints=[];
 for(const d of [-1,1]){
  const frame=group(lid,d*.078,-.007,.113,.048*d);
  box(frame,0,0,0,.143,.002,.161,ivory);
  const mat=k.flat(0xffe7c8);
  plane(frame,0,-.0015,.008,.132,.133,mat).rotation.x=pi/2;
  plane(frame,0,-.0017,-.066,.113,.012,label(d<0?'01   /   05:59:58':'04   /   05:59:58','#413627','#e3d3ad',8,false)).rotation.x=pi/2;
  prints.push(mat);
 }
 ao(root,0,-.003,0,.57,.363);
 const key=makeKey(k,root),shadow=ao(root,.001,.141,.043,.297,.052);
 bake(base,true);bake(lid,true);
 const setSeal=seal(k,lid,base);
 function set(path,t,proof){
  const opened=path==='unsealed';
  setSeal(!!proof||opened);
  const lift=ease(t/.45),go=ease((t-.24)/.53),insert=ease((t-.76)/.41);
  key.visible=true;shadow.visible=lift<.25;
  lid.rotation.x=opened?-1.44*ease((t-1.41)/1.18):0;
  if(opened){
   key.position.set(.007*(1-go),.151+lift*.087-go*.172,.045+.269*go-.146*insert);
   key.rotation.set(0,go*pi/2,(-.136*(1-go))+1.33*ease((t-1.03)/.35),'YXZ');
  }else{
   key.position.set(.007,.151+lift*.064-.177*insert,.045-.123*go);
   key.rotation.set(1.48*ease((t-.31)/.42),-.135*(1-go),0);
   key.visible=insert<1;
  }
 }
 set('',0);root.visible=false;
 return {root,prints,set};
}
export function createFinale(k,relief){
 const box=makeCase(k),copy=makeKey(k,relief.officer.hand,true);
 copy.visible=false;
 const targets=[];
 const shot=new T.PerspectiveCamera(38,1,.012,32);
 const pos=new T.Vector3(),aim=new T.Vector3();
 function lens(aspect,from,to,fov,offset=0){
  shot.clearViewOffset();shot.aspect=aspect;
  shot.position.set(...from);shot.lookAt(...to);shot.fov=fov;
  if(offset)shot.setViewOffset(aspect,1,0,offset,aspect,1);
  shot.updateProjectionMatrix();
 }
 function watch(g){
  copy.visible=false;box.root.visible=!!g.handover;
  if(box.root.visible)box.set('',0,g.handover.proof);
 }
 function finish({renderer,level,live,actor,floor,pose,fill,aspect,film,t,calm,proof}){
  const choosing=!film,hidden=film==='unsealed';
  const {root,seat,moving,officer}=relief;
  const narrow=Math.max(0,Math.min(1,(1.3-aspect)*1.6));
  root.visible=true;moving.rotation.y=0;
  floor.visible=true;
  function frame(which,asp,phase=0){
   const gallery=which===0;
   live.visible=!gallery;seat.visible=!gallery;officer.root.visible=gallery;
   if(gallery){
    officer.root.position.set(0,.117,-9.9);officer.root.rotation.y=pi+.068;
    officer.pose({stand:1});
    fill.position.set(-.39,1.98,-8.53);fill.intensity=1.55;
    lens(asp,[.108,1.73,-8.336-.052*phase],[0,1.113,-9.9],73+7*narrow);
   }else{
    live.position.set(.481,-.098,.182);live.rotation.y=pi+.038;
    actor.rotation.y=0;pose('Still',.5);
    fill.position.set(.06,1.96,-.712);fill.intensity=1.84;
    lens(asp,[.773,1.688,-2.96+.16*phase],[.442,1.247,-.27],37+25*narrow);
   }
  }
  function photograph(){
   if(targets.length)return;
   const original=renderer.getRenderTarget();
   // These are developed from the actual level, not embedded screenshots.
   for(let i=0;i<2;i++){
    const rt=new T.WebGLRenderTarget(640,640);
    targets.push(rt);frame(i,1);
    renderer.setRenderTarget(rt);renderer.render(level,shot);
    box.prints[i].map=rt.texture;box.prints[i].needsUpdate=true;
   }
   renderer.setRenderTarget(original);
  }
  copy.visible=false;box.root.visible=true;box.set(film,choosing?0:t,proof);
  fill.color.setHex(0xffdd9a);
  if(hidden)photograph();
  if(hidden&&t>=4.25){
   frame(t<7.45?0:1,aspect,calm?0:ease((t-(t<7.45?4.25:7.45))/3.1));
  }else if(film==='returned'&&t>=1.94){
   const r=t-1.94,lift=ease((r-.39)/1.94),reveal=ease((r-1.53)/1.47);
   seat.visible=true;officer.root.visible=true;live.visible=false;
   officer.root.position.set(1.043,0,.174);
   const rotation=-2.91*ease((r-.21)/2.12);
   moving.rotation.y=rotation;officer.root.rotation.y=rotation;
   officer.pose({show:lift,turn:-.139*reveal});
   copy.visible=true;copy.position.set(.05,-.091,-.001);
   copy.rotation.set(2.06,.047,-.47);
   fill.position.set(1.313,1.63,1.084);fill.intensity=2.21;
   const push=calm?.18:ease((r-1.05)/3.36);
   lens(aspect,[.703,2.114-.85*push,1.857-.612*push],[1.123,1.013+.062*push,.174],42+40*narrow-4*push);
  }else{
   live.visible=false;seat.visible=false;officer.root.visible=false;
   const tilt=hidden?ease((t-.19)/1.42):0;
   const pull=hidden?ease((t-2.09)/1.82):0;
   const breathing=choosing&&!calm?.008*Math.sin(t*.9):0;
   pos.set(-.418+.065*tilt,.8+.56-.26*tilt+breathing,-.238+.145*tilt-.123*pull);
   aim.set(-.483,.926+.046*tilt+.053*pull,-.536-.094*pull);
   fill.position.set(-.323,1.27,-.399);fill.intensity=.227;
   lens(aspect,pos.toArray(),aim.toArray(),(choosing?39:43)+37*narrow-10*pull,choosing?.082:0);
  }
  renderer.render(level,shot);
 }
 return {watch,finish};
}
