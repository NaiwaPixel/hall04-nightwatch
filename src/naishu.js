import {socketDistance} from './eyes.js';
import * as T from 'three';
import {createFigure} from './naidan.js';

// art/naishu-design.png. Each row is [scanline, half width, front, back]
// in the original 1536 x 1024 sheet. The three drawings disagree slightly:
// use the front drawing for height and symmetry, and the side for depth.
const fade=T.MathUtils.smoothstep;
const clamp=t=>Math.min(1,Math.max(0,t));
const join=(a,b,k)=>Math.min(a,b)-.25*k*Math.max(0,1-Math.abs(a-b)/k)**2;
const ball=(x,y,z,a,b,c)=>(Math.sqrt((x/a)**2+(y/b)**2+(z/c)**2)-1)*Math.min(a,b,c);
const rows=[
 [117,0,25,-25],[121,31,56,3],[132,57,78,17],[150,78,94,34],
 [170,93,106,48],[192,104,114,62],[215,110,118,72],[231,112,118,77],
 [250,116,115,84],[275,124,112,91],[295,132,111,98],[317,144.5,113,106],
 [333,153,117,112.5],[346,158,121,117.6],[368,162,130,126],[394,167,140,136],
 [432,172,148,147],[461,173,149,152],[494,171,145,150],
 [522,165,136,142],[551,154,121,128],[571,142,104,108],
 [587,125,84,88],[601,88,56,60],[609,43,27,30],[611,0,-1,1]
];
// Interpolate squared radii, not widths. The top and bottom stay rounded.
const profile=rows.map(([row,x,f,b])=>[row,x*x,((f+b)/2)**2,(f-b)/2]);
function slice(y){
 const r=635-605*y;
 if(r<=117)return {rx2:(r-117)*.00066,depth:1,offset:25/605};
 if(r>=611)return {rx2:(611-r)*.00253,depth:.65,offset:-1/605};
 let i=1;
 while(profile[i][0]<r)i++;
 const a=profile[i-1],b=profile[i],prev=profile[Math.max(0,i-2)],next=profile[Math.min(i+1,profile.length-1)];
 const n=b[0]-a[0],t=(r-a[0])/n;
 function value(k){
  const m=n*(b[k]-prev[k])/(b[0]-prev[0]),s=n*(next[k]-a[k])/(next[0]-a[0]);
  return a[k]+t*(m+t*(3*(b[k]-a[k])-2*m-s+t*(m+s-2*(b[k]-a[k]))));
 }
 const w=value(1);
 return {rx2:w/(605*605),depth:Math.sqrt(value(2)/w),offset:value(3)/605};
}
function section(y){
 const mid=slice(y);
 if(y<.061||y>.638)return mid;
 // Fair the sections across the shoulders and haunches so that uneven
 // spacing of the drawing samples cannot create rings in grazing light.
 const weight=fade(y,.061,.139)*(1-fade(y,.552,.638));
 const out={...mid};
 for(let i=1;i<=4;i++){
  const hi=slice(y+.009*i),lo=slice(y-.009*i);
  for(const k of ['rx2','depth','offset'])out[k]+=weight*(5-i)/25*(hi[k]+lo[k]-2*mid[k]);
 }
 return out;
}
function face(x,y){
 const {rx2,depth,offset}=section(y);
 return offset+depth*Math.sqrt(Math.max(0,rx2-x*x));
}
const eyeY=449/605,eyeX=58/605,eyeR=27.9/605;
const eyeZ=face(eyeX,eyeY)-.017;
function field(x,y,z,{rx2,depth,offset}){
 const X=Math.abs(x);
 let d=(x*x+((z-offset)/depth)**2-rx2)/.44;
 if(y>.634){
  // Deep, dished ears. The lip is a continuous return of the shell.
  const u=(X-.212)*.951-(z+.029)*.309,v=y-.844,w=(z+.029)*.951+(X-.212)*.309;
  const disk=ball(u,v,w,.160,.1565,.078);
  const cup=ball(u,v,w-.115,.171,.165,.115);
  d=join(d,-join(-disk,cup,.021),.033-.024*fade(y,.785,.853));
 }
 if(X>.19&&y>.34&&y<.535&&Math.abs(z)<.108){
  const s=.501*(X-.217)-.865*(y-.462);
  const v=.865*(X-.217)+.501*(y-.462);
  // A short, rounded socket is part of the torso even with the arm up.
  const shoulder=handField(s,v,z+.016)+.052*fade(s,-.005,.117);
  d=join(d,shoulder,.024);
 }
 if(y<.20){
  let foot=ball(X-.141,(y-.056)*.425,z-.016,.086,.060,.102);
  foot=-join(-foot,y,.019);
  d=join(d,foot,.036);
 }
 return d;
}

// Surface nets: average crossings in each cell and connect the four cells
// around each sign-changing edge. Use the same grid for both hand shapes.
function sculpt(hand=0){
 const [h,nx,rows,nz,lx,ly,lz]=hand?[1/343,117,55,75,31,27,30]:[1/174,137,185,101,68,4,50];
 // Extra cross sections resolve the lip below the hairline smile without
 // subdividing the rest of the body or changing the moving arms.
 const heights=[];
 for(let j=0;j<rows;j++){
  const y=(j-ly)*h;
  heights.push(y);
  if(!hand&&y>.631&&y<.653)for(let i=1;i<5;i++)heights.push(y+i*h/5);
 }
 const ny=heights.length;
 const s=nx*ny,off=[1,nx,s];
 const value=new Float32Array(s*nz),idx=new Int32Array(s*nz),p=[],tri=[];
 const radii=heights.map(y=>section(y));
 for(let z=0,q=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)
  value[q++]=hand?handField((x-lx)*h,heights[y],(z-lz)*h):field((x-lx)*h,heights[y],(z-lz)*h,radii[y]);
 const c=[0,1,nx,nx+1,s,s+1,s+nx,s+nx+1];
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
  const q=z*s+y*nx+x,inside=value[q]<0;
  let mask=0;
  for(let j=0;j<8;j++)if(value[q+c[j]]<0)mask|=1<<j;
  if(mask===0||mask===255)continue;
  let count=0;const point=[0,0,0];
  for(let j=0;j<8;j++)for(let a=0;a<3;a++){
   if((1<<a)&j)continue;
   const u=value[q+c[j]],v=value[q+c[j]+off[a]];
   if((u<0)===(v<0))continue;
   point[0]+=j&1;point[1]+=(j>>1)&1;point[2]+=j>>2;
   point[a]+=u/(u-v);count++;
  }
  const i=idx[q]=p.length/3;
  p.push((x-lx+point[0]/count)*h,heights[y]+point[1]/count*(heights[y+1]-heights[y]),(z-lz+point[2]/count)*h);
  for(let a=0;a<3;a++){
   if(inside===(value[q+off[a]]<0))continue;
   const a1=off[(a+1)%3],a2=off[(a+2)%3];
   const m=idx[q-a1],n=idx[q-a1-a2],l=idx[q-a2];
   if(inside)tri.push(i,m,n,i,n,l);else tri.push(i,l,n,i,n,m);
  }
 }
 const uv=[],colors=[],target=[];
 for(let j=0;j<p.length;j+=3){
  let [x,y,z]=p.slice(j,j+3);
  if(hand){
   p[j]*=hand;
   const shade=(.88+.12*fade(x,-.02,.075))*(1-.69*fade(-y,-.022,.041)*fade(x,.018,.14))*(1-.54*fade(x,.1,.227));
   colors.push(shade,shade*.99,shade*.96);
   uv.push(.3+x,.4+Math.atan2(z-handZ(x),Math.abs(y-handY(x))+.006)*.06);
   if(hand<0)target.push(...liftPoint(x,y,z));
   continue;
  }
  const X=Math.abs(x);
  const grain=(.5+.5*Math.sin(x*481+y*711)*Math.sin(z*1345+x*212));
  let shade=(1-.32*Math.exp(-y*19))*(1-.4*Math.exp(-y*18)*grain);
  if(z>.07&&y>.60&&y<.825){
   const d=socketDistance(X-eyeX,y-eyeY,true)/eyeR;
   z-=.0021*(1-fade(d,.91,1.17));
   shade*=.62+.38*fade(d,.97,1.21);
   const u=x/.068,dy=y-.644;
   const lift=.006*u*u*(1-fade(Math.abs(u),1,1.46))*(1-fade(Math.abs(dy),.009,.037));
   y+=lift;
   const reach=1-fade(Math.abs(u),.49,1.06);
   const mouth=Math.exp(-((dy/.0031)**2))*reach;
   const lower=Math.exp(-(((dy+.004)/.00155)**2))*reach;
   z+=.00026*lower-.00188*mouth;
   shade*=1-.58*mouth+.23*lower;
  }
  const bowl=Math.hypot(X-.212,y-.844);
  const cup=fade(z+.325*(X-.212),-.079,-.031)*(1-fade(bowl,.116,.141))*fade(X,.128,.172);
  shade*=1-(.30+.085*fade(y,.84,.973))*cup;
  shade*=.58+.42*fade(y,.067,.516);
  shade*=1-.31*Math.exp(-(((X-.192)/.053)**2+((y-.736)/.099)**2+((z+.081)/.064)**2));
  if(x>0)shade*=1-.25*Math.exp(-(((X-.19)/.044)**2+((y-.645)/.057)**2+((z-.01)/.07)**2));
  // Soft occlusion in the valleys below the ears, feet and shoulders.
  shade*=1-.51*Math.exp(-(((X-.184)/.029)**2+((y-.684)/.045)**2+((z+.012)/.071)**2));
  shade*=1-.91*Math.exp(-(((X-.269)/.056)**2+((y-.342)/.073)**2+((z-.004)/.093)**2));
  shade*=1-.08*Math.exp(-(((y-.606)/.042)**2+(x/.14)**2+((z-.174)/.059)**2));
  shade*=1-.33*Math.exp(-(((X-.157)/.12)**2+((y-.049)/.068)**2+(z/.18)**2));
  shade*=1+.24*fade(y,.64,.747)*fade(z,.083,.175);
  if(y<.132)shade*=(.61+.39*fade(y,.016,.132))*(1-.41*grain*(1-fade(y,.009,.087)));
  shade*=1-.55*Math.exp(-(((y-.051)/.05)**2+(x/.11)**2+(z/.15)**2));
  p[j+1]=y;p[j+2]=z;
  colors.push(shade,shade*(1-.16*cup),shade*(1-.27*cup));
  // Carry one coordinate system from the forehead through the ears.
  const u=1.04*x+.394*Math.tanh(7*x)*(.234-Math.hypot(z,.014));
  uv.push(.5+u,.035+.935*y+.102*z);
 }
 const geo=new T.BufferGeometry();
 for(const [name,arr,size] of [['position',p,3],['uv',uv,2],['color',colors,3]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,size));
 if(hand===-1)for(let j=0;j<tri.length;j+=3)[tri[j],tri[j+1]]=[tri[j+1],tri[j]];
 geo.setIndex(tri);geo.computeVertexNormals();
 if(hand){
  const soften=(g,raised)=>{
   const norm=g.attributes.normal,vec=new T.Vector3();
   for(let i=0;i<norm.count;i++){
    vec.fromBufferAttribute(norm,i);
    const blend=1-fade(p[3*i]*hand,-.024,.116);
    const n=new T.Vector3(hand*(raised?.83:.076),raised?-.38:.96,(p[3*i+2]-.016)*8).normalize();
    if(raised)vec.lerp(n,blend*.84).normalize();
    else if(blend>0){
     const s=p[3*i]*hand,v=p[3*i+1],z=p[3*i+2]-.016;
     const X=.217+.501*s+.865*v,Y=.462-.865*s+.501*v;
     const layer=section(Y),dz=(z-layer.offset)/(layer.depth**2);
     const d=field(X,Y,z,layer);
     const dy=(field(X,Y+.001,z,section(Y+.001))-field(X,Y-.001,z,section(Y-.001)))*110;
     n.set(hand*(.501*X-.865*dy),.865*X+.501*dy,dz).normalize();
     vec.lerp(n,blend*(1-fade(d,.001,.04))).normalize();
    }
    norm.setXYZ(i,vec.x,vec.y,vec.z);
   }
  };
  soften(geo,false);
  if(hand<0){
   const raised=new T.BufferGeometry();
   raised.setIndex(geo.index);
   raised.setAttribute('position',new T.Float32BufferAttribute(target,3));
   raised.computeVertexNormals();soften(raised,true);
   geo.morphAttributes.position=[raised.attributes.position];
   geo.morphAttributes.normal=[raised.attributes.normal];
  }
 }
 return geo;
}
function handY(x){return .008+.0034*Math.sin(Math.PI*clamp((x-.041)/.16))}
function handZ(x){return .054*fade(x,.008,.22)}
function handField(x,y,z){
 // One sculpt for both arms, including the small inward-facing thumb.
 const v=y-handY(x),w=z-handZ(x);
 const palm=ball(x-.081,v,w,.146,.052,.058);
 const thumb=ball(x-.162,v+.022,w-.046,.024,.0165,.018);
 return join(palm,thumb,.010);
}
// In the fourth study the wrist turns towards the camera as the forearm
// bends. Keep a single attachment and rotate the thumb towards the cheek.
function liftPoint(x,y,z){
 const t=x/.227,v=y-handY(x),w=z-handZ(x);
 const turn=1.57*fade(t,.07,.68),c=Math.cos(turn),s=Math.sin(turn);
 const spread=(c*v+s*w)*(1+.17*fade(t,.22,.7)),front=c*w-s*v;
 const theta=1.43*t,dx=.124*1.43*Math.cos(theta),dy=.389*t;
 const length=Math.hypot(dx,dy);
 // Flatten the mitten just at its tip, then round the three pads.
 const notch=.017*Math.exp(-(((w-.022)/.008)**2))+.015*Math.exp(-(((w+.023)/.008)**2));
 const tips=fade(x,.151,.203)*(.004+.040*Math.min(1,(w/.040)**2)-notch);
 const X=.008-.124*Math.sin(theta)+dy/length*spread;
 const Y=-.029+.197*t*t+dx/length*spread*(1-.76*fade(x,.173,.214))+tips;
 const Z=.078*fade(t,.02,.94)+front*(1-.23*fade(t,.26,.9));
 const a=waveAngle(1);
 return [X*Math.cos(a)+Y*Math.sin(a),Y*Math.cos(a)-X*Math.sin(a),Z];
}
export function waveAngle(progress){return 1.046-1.757*progress}
export function setWave(arm,progress){
 arm.rotation.z=waveAngle(progress);
 arm.morphTargetInfluences[0]=progress;
}
function paws(model){
 for(const hand of [-1,1]){
  const arm=new T.Mesh(sculpt(hand),model.children[0].material);
  arm.name=hand<0?'Wave_arm':'Rest_arm';
  arm.position.set(hand*.217,.462,-.016);arm.rotation.z=-hand*waveAngle(0);
  arm.receiveShadow=true;arm.castShadow=true;model.add(arm);
 }
}
function smile(model){
 const ink=new T.MeshStandardMaterial({name:'Black fill',color:0x211506,roughness:.92});
 // Recess the middle of a tapered seam into the groove, instead of laying
 // a round cord with a specular highlight over the paint.
 const seam=new T.BufferGeometry(),p=[],tri=[];
 for(let i=0;i<=80;i++){
  const u=i/40-1,x=.068*u,center=.644+.006*u*u;
  const taper=.04+.96*Math.pow(1-u*u,.88);
  for(const v of [-1,0,1]){
   const y=center+.00138*taper*v;
   p.push(x,y,face(x,y)+.00012-(.00062+.00061*(1-v*v))*taper);
  }
  if(i)for(const a of [3*i-3,3*i-2])tri.push(a,a+3,a+1,a+1,a+3,a+4);
 }
 seam.setAttribute('position',new T.Float32BufferAttribute(p,3));
 seam.setIndex(tri);seam.computeVertexNormals();
 const mouth=new T.Mesh(seam,ink);mouth.name='Mouth';model.add(mouth);
 function line(name,points,weight){
  const path=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,face(x,y)+.00004)));
  const geo=new T.TubeGeometry(path,points.length*3,1,8);
  const pos=geo.attributes.position;
  for(let j=0;j<pos.count;j++){
   const u=geo.attributes.uv.getX(j),p=path.getPointAt(u);
   const w=weight*(1-.87*u);
   const v=new T.Vector3().fromBufferAttribute(pos,j).sub(p).multiplyScalar(w).add(p);
   pos.setXYZ(j,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,ink);mesh.name=name;model.add(mesh);
 }
 // This is the distinctive hairline in the portrait, separate from the fine
 // paint texture. It stays at the same corner in the side and close-up views.
 const pixels=(name,xy,w)=>line(name,xy.map(([x,y])=>[(x-289)/605,(635-y)/605]),w/605);
 pixels('Glaze_split',[[327,242],[330,248],[334,252],[336,255],[343,262],[345,270],[347,273],[347,278],[353,285]],.29);
 pixels('Glaze_fork',[[327,242],[329,237],[331,232],[335,230],[343,227]],.225);
 pixels('Glaze_tip',[[343,262],[347,263],[351,259],[358,260]],.18);
}
function tail(){
 const line=new T.CatmullRomCurve3([[.122,.094,-.087],[.192,.085,-.124],[.251,.084,-.163],
 [.317,.109,-.211],[.379,.163,-.257],[.415,.177,-.281],[.447,.171,-.302]].map(c=>new T.Vector3(...c)));
 const geo=new T.TubeGeometry(line,86,1,16,false),p=geo.attributes.position,uv=geo.attributes.uv,tint=[];
 for(let i=0;i<p.count;i++){
  const t=uv.getX(i),m=line.getPointAt(t);
  const r=(.023-.0148*t)*Math.sqrt(1-.999*fade(t,.978,1));
  const v=new T.Vector3().fromBufferAttribute(p,i).sub(m).multiplyScalar(r).add(m);
  p.setXYZ(i,v.x,v.y,v.z);uv.setXY(i,.091+t*.435,.162+uv.getY(i)*.085);
  const shade=.13+.57*fade(t,.21,.81);
  tint.push(shade,shade,shade);
 }
 const faces=Array.from(geo.index.array),last=p.count-17;
 for(let i=1;i<15;i++)faces.push(0,i,i+1,last,last+i+1,last+i);
 geo.setIndex(faces);geo.setAttribute('color',new T.Float32BufferAttribute(tint,3));geo.computeVertexNormals();
 return geo;
}
function tag(model){
 const metal=new T.MeshStandardMaterial({name:'Antique brass',color:0xe9b257,roughness:.43,metalness:.31});
 const ink=new T.MeshStandardMaterial({name:'Black fill',color:0x211506,roughness:.92});
 // The medal has one fixed orientation even when viewed edge-on.
 const yaw=.63;
 function add(name,g,m,x=0,y=0,z=0){
  g.translate(x,y,z);g.rotateY(yaw);
  const o=new T.Mesh(g,m);o.name=name;o.position.set(.246,.646,.001);g.scale(1.10,1,1.10);model.add(o);
 }
 const ring=new T.TorusGeometry(.029,.0053,12,42);ring.rotateY(Math.PI/2-.38);
 add('Ear_clip',ring,metal,0,.061,-.005);
 const face=new T.CylinderGeometry(.044,.044,.010,64);face.rotateX(Math.PI/2);
 add('Tag',face,ink);
 add('Rim',new T.TorusGeometry(.042,.00165,8,56),metal,0,0,.005);
 add('Eyelet',new T.TorusGeometry(.006,.00125,8,24),metal,0,.032,.005);
 function digit(name,pts,closed){
  const path=new T.CatmullRomCurve3(pts.map(([x,y])=>new T.Vector3(x*.001,y*.001,0)),closed);
  add(name,new T.TubeGeometry(path,48,.00154,8,closed),metal,0,-.002,.006);
 }
 digit('Stamp_0',Array.from({length:20},(_,i)=>[-11+8.6*Math.cos(Math.PI*i/10),14*Math.sin(Math.PI*i/10)]),true);
 digit('Stamp_3',[[4,10],[8,14],[15,14],[19,10],[18,5],[14,2],[9,0],[15,-1],[20,-6],[18,-12],[12,-15],[6,-13],[3,-10]],false);
}
export function createNaishu(paint){
 const model=createFigure('Naishu',sculpt(),eyeX,eyeY,eyeZ,eyeR,paint,face);
 model.children[0].material.name='Honey enamel';
 const t=new T.Mesh(tail(),model.children[0].material);t.name='Tail';model.add(t);tag(model);paws(model);smile(model);
 return model;
}
