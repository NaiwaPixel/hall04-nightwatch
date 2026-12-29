import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createNaishu,setWave} from '../src/naishu.js';

const mouse=createNaishu(new T.MeshStandardMaterial());
const part=name=>mouse.getObjectByName(name);
const px=x=>289+605*x,row=y=>635-605*y;
const point=new T.Vector3();
mouse.updateMatrixWorld(true);
function sample(mesh,visit){
 for(let i=0;i<mesh.geometry.attributes.position.count;i++){
  mesh.getVertexPosition(i,point);
  visit(point.applyMatrix4(mesh.matrixWorld));
 }
}
function bounds(name){
 const box=new T.Box3();
 sample(part(name),v=>box.expandByPoint(v));
 return box;
}
function close(actual,target,tol,part){
 assert.ok(Math.abs(actual-target)<=tol,part+' on design sheet expected '+target+' ± '+tol+'px, got '+actual);
}

test('03 front elevation follows the measured landmarks of art/naishu-design.png',()=>{
 const shell=bounds('Shell'),tail=bounds('Tail'),smile=bounds('Mouth');
 close(px(shell.min.x),68,3,'left ear');
 close(px(shell.max.x),511,3,'right ear');
 close(row(shell.max.y),29,2,'ear tops');
 close(row(shell.min.y),635,1,'feet');
 close(px(tail.max.x),561,4,'tail tip');
 close(row(tail.max.y),522,4,'tail crest');
 close(px(smile.min.x),248,2,'mouth start');
 close(px(smile.max.x),330,2,'mouth end');
 close(row(smile.min.y),247,2,'lower lip');
 for(const [which,x] of [['L',231],['R',347]]){
  const iris=part('Iris_'+which),p=part('Pupil_'+which);
  close(px(iris.position.x),x,1,'iris '+which);
  close(row(iris.position.y),186,1,'iris height');
  p.getVertexPosition(0,point);point.applyMatrix4(p.matrixWorld);
  close(row(point.y),192,1,'pupil height');
  close(bounds(p.name).getSize(point).x*605,24,2,'small pupils');
 }
 // Rows measured from the front drawing. Ignore tag and tail.
 const rows=[[235,113],[280,126],[310,141],[340,162],[370,183],[400,200],[450,212],[480,173],[530,163]];
 const width=rows.map(()=>0);
 for(const name of ['Shell','Rest_arm'])sample(part(name),v=>{
  rows.forEach(([y],i)=>{
   if(Math.abs(y-row(v.y))<=2)width[i]=Math.max(width[i],v.x*605);
  });
 });
 rows.forEach(([y,w],i)=>close(width[i],w,5,'half width at row '+y));
 close(row(bounds('Rest_arm').min.y),473,3,'relaxed hand');
 close(px(part('Tag').position.x),438,2,'tag');
});
test('03 portrait keeps upright pupils in the slanted sockets when looking up',()=>{
 const left=part('Pupil_L'),right=part('Pupil_R');
 const scale=1532; // pixels per unit in the lower-left panel of the design
 for(const pupil of [left,right]){
  const edge=pupil.geometry.attributes.position.count-72;
  for(const weight of [0,.36,1]){
   pupil.morphTargetInfluences[0]=weight;
   const center=pupil.getVertexPosition(0,new T.Vector3());
   if(!weight){
    close(280+(pupil.position.x+center.x)*scale,pupil===left?133:427,1,'pupil centre');
    close(-center.y*scale,16.7,1,'downcast gaze');
   }
   let xx=0,xy=0,yy=0;
   for(let i=edge;i<edge+72;i++){
    const v=pupil.getVertexPosition(i,point).sub(center);
    xx+=v.x*v.x;xy+=v.x*v.y;yy+=v.y*v.y;
   }
   close(Math.sqrt(xx/36)*scale,30.7,1,'pupil horizontal radius');
   close(Math.sqrt(yy/36)*scale,33.7,1,'pupil vertical radius');
   assert.ok(Math.abs(xy/yy)<.045,'pupil tilts with the green socket');
  }
  pupil.morphTargetInfluences[0]=0;
 }
 const seam=part('Mouth').geometry.attributes.position,mid=(seam.count-1)/2;
 close((seam.getY(mid+1)-seam.getY(mid-1))*scale,4.3,.8,'centre seam width');
});
test('03 in profile has a round belly and a tail that recedes to the tip',()=>{
 const shell=bounds('Shell');
 close(shell.max.z*605,149,3,'side view belly');
 close(-shell.min.z*605,152,3,'side view back');
 const tail=part('Tail').geometry.attributes.position;
 let last=0;
 for(let i=0;i<tail.count;i+=17){
  const center=(tail.getZ(i)+tail.getZ(i+8))*.5;
  assert.ok(center<last,'tail doubles back in side view');
  last=center;
 }
 close(-last*605,185,5,'tail depth');
});
test('03 Notice lifts one hand, turns the palm and returns to its mirrored rest',()=>{
 const arm=part('Wave_arm'),still=part('Rest_arm'),rest=bounds(arm.name);
 const other=bounds(still.name);
 for(let i=0;i<=32;i++){
  const t=i/32;
  setWave(arm,t);mouse.updateMatrixWorld(true);
  const b=bounds(arm.name);
  assert.ok(b.max.x>-.233&&b.min.x<-.30,'shoulder stays attached, hand outside body');
  assert.ok(b.max.y<.643&&b.min.y>.244,'no overshoot');
 }
 close(row(bounds(arm.name).max.y),260,10,'raised hand near mouth');
 assert.ok(other.equals(bounds(still.name)));
 setWave(arm,0);mouse.updateMatrixWorld(true);
 assert.ok(rest.equals(bounds(arm.name)));
});
