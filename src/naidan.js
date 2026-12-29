import {addEyes,socketDistance} from './eyes.js';
import * as T from 'three';

// Height is one unit. The profile follows the two orthographic views in
// family-hall04.png. The eyes and smile follow the 1165 front portrait.
const curve=new T.CatmullRomCurve3([
 [0,0],[.135,.001],[.18,.005],[.211,.014],[.251,.037],[.306,.084],
 [.366,.159],[.401,.23],[.423,.312],[.427,.398],[.419,.492],
 [.398,.587],[.359,.699],[.325,.774],[.296,.82],[.255,.873],
 [.205,.922],[.151,.958],[.104,.979],[.053,.995],[0,1]
].map(([x,y])=>new T.Vector3(x,y,0)));
const pi=Math.PI;
const fade=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
function radius(y){
 let l=0,r=1;
 for(let i=0;i<22;i++){
  const u=(l+r)/2;
  if(curve.getPoint(u).y<y)l=u;else r=u;
 }
 return curve.getPoint((l+r)/2).x;
}
const eyeX=.131,eyeY=.794,eyeR=.0524,depth=.961;
const eyeZ=depth*Math.sqrt(radius(eyeY)**2-eyeX**2)-.021;
function steps(a,b,n){return Array.from({length:n},(_,i)=>a+(b-a)*i/n)}

// A closed, indexed surface. Concentrate the edge loops at the eye seats
// and along the smile so that the shadow holds up in extreme close-up.
function shell(){
 const geometry=new T.BufferGeometry(),p=[],uv=[],rgb=[],faces=[];
 const angles=[...steps(-pi,-.82,48),...steps(-.82,-.35,22),...steps(-.35,.35,40),
               ...steps(.35,.82,22),...steps(.82,pi,48)];
 const m=angles.length;
 const heights=[.0005,.001,.002,.003,.0045,.006,.008,.011,.015,.021,
   ...steps(.03,.62,27),...steps(.62,.684,9),...steps(.684,.739,32),
   ...steps(.739,.86,33),...steps(.86,.96,9),.96,.97,.98,.988,.994,.998,.9995];
 const base=(x,y,z,c)=>{
  p.push(x,y,z);rgb.push(c,c,c);
  // Use an ochre-only area of Naiwa's actual albedo, varnish and normal
  // atlases. The two hemispheres meet at exactly the same texels.
  const v=(y-.492)*.85, w=Math.sqrt(x*x+v*v+z*z);
  const k=.098/Math.sqrt(w*(w+Math.abs(z)));
  uv.push(321/2048+x*k,341/2048-v*k);
 };
 base(0,0,0,.46);
 for(const y0 of heights){
  const r=radius(y0);
  for(const a of angles){
   const x=r*Math.sin(a),s=Math.abs(x),front=Math.cos(a);
   let y=y0,z=r*depth*front;
   let tint=1-.39*Math.exp(-y0*21);
   if(front>.45&&y0>.6&&y0<.9){
    const u=s/.090,h=y0-.709;
    // Warp the rows along the mouth corners without cutting an open seam.
    const dy=.011*u*u*(1-fade(s,.089,.119))*(1-fade(Math.abs(h),.016,.061));
    if(dy){y+=dy;z+=dy*depth*front*(-.41-1.9*(y0-.68))}
    const lip=1-fade(u,.68,1.07),end=1-fade(u,.89,1.03);
    const pinch=Math.exp(-((h/(.0025+.002*(1-Math.min(1,u*u))))**2))*end;
    z+=lip*(.008*Math.exp(-(((h-.011)/.012)**2))+.0055*Math.exp(-(((h+.012)/.011)**2)))-.004*pinch;
    tint*=1-.89*pinch;
    tint*=1-.29*Math.exp(-(h*h/.00038+(u-.91)**2/.045));
    const d=socketDistance(s-eyeX,y-eyeY,false)/eyeR;
    if(d<1.54){
     const edge=Math.exp(-(((d-1.132)/.19)**2));
     z+=.0016*edge-.0035*(1-fade(d,.85,1.126));tint*=1-.38*edge;
    }
   }
   base(x,y,z,tint);
  }
 }
 const top=p.length/3;base(0,1,0,1);
 for(let i=0;i<m;i++){
  const j=(i+1)%m;
  faces.push(0,1+j,1+i);
  for(let k=0;k<heights.length-1;k++){
   const a=1+m*k+i,b=1+m*k+j;
   faces.push(a,b,b+m,a,b+m,a+m);
  }
  faces.push(top-m+i,top-m+j,top);
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geometry.setIndex(faces);geometry.computeVertexNormals();
 return geometry;
}
export function createFigure(name,geometry,eyeX,eyeY,eyeZ,eyeR,paint,profile){
 const model=new T.Group();model.name=name;
 const coat=paint.clone();coat.name='Ochre shell';coat.vertexColors=true;
 coat.onBeforeCompile=paint.onBeforeCompile;
 const body=new T.Mesh(geometry,coat);body.name='Shell';model.add(body);

 body.castShadow=body.receiveShadow=true;
 addEyes(model,eyeX,eyeY,eyeZ,eyeR,profile);
 return model;
}
export function createNaidan(paint){
 return createFigure('Naidan',shell(),eyeX,eyeY,eyeZ,eyeR,paint,
  (x,y)=>depth*Math.sqrt(radius(y)**2-x*x));
}
