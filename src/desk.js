import * as T from 'three';
const pi=Math.PI;
export function furnish(k,feed){
 const {env,group,make,box,plane,cyl,button,pipe,cable,glow,light,ring,bake,ball,ao,add,green,wood,metal,bronze,rim,ink,black,steel,ivory,brass,label,flat,mat}=k;
 const desk=group(env,0,.78,-.86);
 const orange=flat(0xff8930),white=flat(0xffeeaf),red=flat(0xff3115),phosphor=flat(0x91ffd4);
 box(desk,0,-.064,0,2.98,.124,1.04,wood);
 box(desk,0,-.055,.513,2.984,.022,.033,bronze);
 for(let x of [-1.19,1.19]){
  box(desk,x,-.432,.012,.487,.652,.94,wood);
  for(let j=0;j<3;j++){
   box(desk,x,-.233-j*.2,.496,.446,.177,.052,wood);
   box(desk,x,-.22-j*.2,.53,.154,.032,.038,bronze)
  }
 }
 // Live CRT: a perspective view into the same scene, sampled separately at a low frame rate.
 const tv=group(desk,0,0,-.157);
 box(tv,0,.291,0,.808,.536,.477,ink);box(tv,0,.302,.236,.825,.535,.076,metal);
 box(tv,0,.299,.281,.791,.476,.034,black);box(tv,0,.289,.305,.751,.441,.016,bronze);
 box(tv,0,.286,.318,.74,.432,.016,ink);box(tv,0,.276,.334,.695,.385,.018,black);
 const glass=new T.PlaneGeometry(.669,.365,34,18),pos=glass.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setZ(i,.016*(1-(pos.getX(i)/.335)**2)*(1-(pos.getY(i)/.183)**2));
 // Standby is an independent texture. A lowered CRT must not give away
 // the last selected camera, even on a wide or high-DPI display.
 const standby=k.tex(576,324,c=>{
   const f=c.createRadialGradient(288,162,6,288,162,339);
   f.addColorStop(0,'#16302c');f.addColorStop(1,'#030a09');
   c.fillStyle=f;c.fillRect(0,0,576,324);
   c.strokeStyle='#508372';c.lineWidth=2;c.beginPath();
   for(const x of [38,538])for(const y of [32,292]){
    c.moveTo(x+(x<288?28:-28),y);c.lineTo(x,y);c.lineTo(x,y+(y<162?25:-25));
   }
   c.stroke();c.fillStyle='#accab7';c.font='24px monospace';c.textAlign='center';
   c.fillText('H04   /   STANDBY',288,173);
 });
 const phosphorScreen=new T.MeshBasicMaterial({map:standby,color:0xb7f9dc});
 const crt=make(tv,glass,phosphorScreen,0,.276,.346);crt.userData={moving:true,action:'monitor'};
 const lines=k.tex(8,256,c=>{c.fillStyle='#02111246';for(let j=0;j<256;j+=2)c.fillRect(0,j,8,1)});
 const filter=make(tv,glass.clone(),new T.MeshBasicMaterial({map:lines,transparent:true,depthWrite:false}),0,.276,.347);
 for(let x of [-1,1]){
  box(tv,x*.268,.021,0,.165,.042,.342,black);
  for(let j=0;j<10;j++)box(tv,x*.273,.562,-.208+j*.037,.189,.009,.019,black);
  for(let y of [.062,.525])button(tv,x*.389,y,.282,.009,.018,brass,6)
 }
 for(let j=0;j<3;j++){
  button(tv,.229+j*.055,.061,.34,.019,.026,steel);button(tv,.229+j*.055,.061,.355,.011,.008,ink)
 }
 button(tv,-.331,.061,.336,.009,.024,phosphor);
 plane(tv,0,.057,.331,.177,.03,label('N-04   录像机','#cfb586','#302b21',5.9,false));
 ao(desk,0,0,-.12,1.39,.982);
 for(let j=0;j<3;j++)cable(desk,[[.39,.16,-.25],[.553,.035,-.36],[.67,.018,-.196],[.87,.012,-.342],[.89,-.28,-.61]],.009);
 // Pivoting brass lamp and shade.
 const base=group(desk,-.91,0,-.122);
 cyl(base,0,.018,0,.164,.036,ink);cyl(base,0,.043,0,.155,.027,bronze,36,.136);
 cyl(base,0,.083,0,.113,.064,brass,32,.041);ao(base,0,0,0,.7,.62);
 const hinges=[[0,.1,0],[-.103,.433,.022],[.134,.713,.036]];
 for(let i=0;i<2;i++)for(const z of [-.02,.02]){
  const q=group(base,0,0,z);pipe(q,hinges[i],hinges[i+1],.012,bronze)
 }
 for(const point of hinges){button(base,...point,.034,.087,bronze);button(base,point[0],point[1],point[2]+.046,.017,.021,brass,6)}
 cable(base,[[-.03,.08,-.04],[-.165,.39,-.013],[.01,.585,0],[.17,.782,.026],[.2,.688,.026]],.008);
 const bell=group(base,.207,.643,.033);
 bell.rotation.z=.36;bell.rotation.x=-.22;
 cyl(bell,0,.062,0,.064,.104,bronze,28,.033);
 make(bell,new T.SphereGeometry(.183,40,16,0,pi*2,0,pi*.46),bronze,0,-.143,0).scale.y=.83;
 ring(bell,0,-.124,0,.182,.009,brass).rotation.x=pi/2;
 cyl(bell,0,-.129,0,.171,.008,white,40);ball(bell,0,-.132,0,.053,white);
 const halo=glow(base,.278,.46,.103,.87,.69,0xffae47,.55);
 const lamp=light(desk,-.61,.46,.045,0xffb255,1.7,2.63);
 lamp.castShadow=true;lamp.shadow.mapSize.setScalar(512);lamp.shadow.camera.near=.028;lamp.shadow.camera.far=2.66;
 lamp.shadow.bias=-.0025;lamp.shadow.normalBias=.011;lamp.shadow.autoUpdate=false;lamp.shadow.needsUpdate=true;
 const screenLight=light(desk,.27,.35,.53,0x88eee5,.16,1.53);
 // Dog-eared ledger, case folders, pencil, enamel cup.
 const book=group(desk,-.44,.004,.315,.133);
 for(let j=0;j<5;j++)box(book,0,.003+j*.003,0,.237,.004,.313,ivory).rotation.y=j*.011;
 plane(book,0,.021,0,.238,.312,k.ledger).rotation.x=-pi/2;
 pipe(book,[-.149,.012,.135],[-.166,.012,-.051],.006,brass,6);
 pipe(book,[-.166,.012,-.051],[-.167,.012,-.067],.004,ink);
 const mug=group(desk,-.946,.002,.205,.21);
 cyl(mug,0,.077,0,.064,.153,ivory,28,.073);cyl(mug,0,.154,0,.072,.006,ink);
 ring(mug,0,.158,0,.072,.004,steel).rotation.x=pi/2;
 ring(mug,-.071,.081,0,.049,.011,ivory);cyl(mug,0,.048,0,.069,.006,green);ao(mug,0,0,0,.37,.294);
 for(let j=0;j<5;j++){
  const q=group(desk,-1.36+j*.081,0,-.265,0);
  box(q,0,.173,0,.072,.349,.308,j%2?green:wood);
  plane(q,0,.242,.157,.059,.111,label('0'+(j+1),'#403321','#c6b186',.55,false));button(q,0,.075,.152,.014,.019,ink)
 }
 // Mechanical time transmitter with two spinning tape spools and backlit meters.
 const deck=group(desk,.663,.015,.063,-.328);
 box(deck,0,.078,0,.422,.158,.387,wood);
 box(deck,0,.082,.194,.431,.147,.015,metal);box(deck,0,.163,0,.43,.02,.39,ink);
 const reels=[];
 for(let i of [-1,1]){
  const axis=group(deck,i*.105,.181,-.047);axis.userData.moving=true;reels.push(axis);
  cyl(axis,0,.009,0,.098,.021,steel,32);cyl(axis,0,.022,0,.095,.006,bronze,32);
  cyl(axis,0,.03,0,.024,.024,ink);cyl(axis,0,.044,0,.012,.006,brass);
  for(let j=0;j<5;j++){
   const a=j*1.2566;cyl(axis,.059*Math.sin(a),.028,.059*Math.cos(a),.024,.003,ink,14)
  }
  bake(axis);
  box(deck,i*.064,.11,.206,.102,.052,.01,orange);
  box(deck,i*.064,.103,.214,.003,.037,.003,black).rotation.z=i*.43;
  button(deck,i*.158,.083,.212,.027,.031,ink);
  button(deck,i*.158,.083,.23,.016,.01,bronze);
 }
 for(let i=0;i<6;i++)box(deck,-.128+i*.049,.189,.112,.038,.032,.077,i===5?red:metal);
 plane(deck,0,.042,.207,.21,.03,label('报 时  /  BELL','#f5d0a3','#1a211f',7,false));
 ao(deck,0,.001,0,.57,.5);
 // Ventilator. Wire grilles, motor and blades are separate pieces.
 const fan=group(desk,1.084,0,-.218,-.52);
 cyl(fan,0,.037,0,.168,.074,metal,32,.124);cyl(fan,0,.185,0,.031,.337,bronze);
 button(fan,0,.397,0,.091,.188,metal);
 for(let j=1;j<7;j++)ring(fan,0,.397,.149-j*.005,j*.039,.004,metal);
 for(let j=0;j<24;j++){
  const a=j*pi/12;
  pipe(fan,[0,.397,.151],[.234*Math.sin(a),.397+.234*Math.cos(a),.118],.003,steel,6)
 }
 button(fan,0,.397,.151,.045,.028,bronze);
 const spindle=group(fan,0,.397,.088);spindle.userData.moving=true;
 for(let j=0;j<4;j++){
  const g=group(spindle);g.rotation.z=j*pi/2;
  const blade=ball(g,.018,.13,0,.09,steel);blade.scale.set(.68,.99,.141);blade.rotation.y=.232;blade.rotation.z=-.38
 }
 bake(spindle);
 const paper=group(desk,1.177,.003,.251,.184);
 for(let j=0;j<6;j++){box(paper,0,.009+j*.013,0,.291,.013,.357,j%2?bronze:ivory).rotation.y=j*.03}
 plane(paper,0,.086,0,.25,.32,k.ledger).rotation.x=-pi/2;
 // Front edge security keypad.
 const keys=group(desk,-.002,.048,.325);keys.rotation.x=.12;
 box(keys,0,0,0,.506,.071,.165,metal);box(keys,0,.038,0,.48,.018,.147,ink);
 for(let x=0;x<10;x++)for(let j=0;j<3;j++){
  box(keys,-.211+x*.047,.056,.044-j*.044,.039,.026,.035,x===9?j===2?orange:green:steel)
 }
 bake(desk,true);
 return {crt,tick(g,t){
   const on=!g.out,hum=on?1+.011*Math.sin(t*37)+.008*Math.cos(t*5.3):0;
   lamp.intensity=1.79*hum*(g.trip?.43:1);screenLight.intensity=on?(g.monitor?.203:.076):0;halo.visible=on;white.color.set(on?0xffebb8:0x110c08);
   phosphorScreen.map=g.monitor?feed:standby;
   phosphorScreen.color.set(on?0xc9ffea:0x000000).multiplyScalar(g.monitor?1-g.cut:1);orange.color.set(on?0xff9639:0x1a0d03);phosphor.color.set(on?0x99ffce:0x050604);
   if(on){spindle.rotation.z=g.trip?t*2.73:t*9;reels.forEach(a=>a.rotation.y=t*(g.cool>26?4.5:.32))}
 }}
}
