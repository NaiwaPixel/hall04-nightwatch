import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createNaidan} from '../src/naidan.js';
import {createNaishu,waveAngle} from '../src/naishu.js';

for(const create of [createNaishu,createNaidan]){
 test(create.name+' keeps pupils paired and seated at rest and at full attention',()=>{
  const model=create(new T.MeshStandardMaterial());
  for(const child of model.children){
   const g=child.geometry;
   assert.ok(g.index.count>0);
   for(const a of Object.values(g.attributes)){
    assert.ok(a.array.every(Number.isFinite),child.name+' invalid attribute');
    assert.equal(a.count,g.attributes.position.count);
   }
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count));
  }
  const pick=n=>model.getObjectByName(n);
  const left=pick('Pupil_L'),right=pick('Pupil_R');
  const v=new T.Vector3(),w=new T.Vector3();
  const normal=new T.Vector3(0,0,-1);
  model.updateMatrixWorld(true);
  for(const fraction of [0,.25,.5,.75,1]){
   const cast=new T.Raycaster();
   left.morphTargetInfluences[0]=right.morphTargetInfluences[0]=fraction;
   left.getVertexPosition(0,v);right.getVertexPosition(0,w);
   assert.ok(Math.abs(v.x+w.x)<.00001&&Math.abs(v.y-w.y)<.00001&&Math.abs(v.z-w.z)<.00001);
   for(const side of ['L','R']){
    const pupil=pick('Pupil_'+side),iris=pick('Iris_'+side);
    for(let i=0;i<pupil.geometry.attributes.position.count;i+=11){
     pupil.getVertexPosition(i,v);pupil.localToWorld(v);v.z+=.015;
     cast.set(v,normal);
     const hits=cast.intersectObject(iris);
     assert.ok(hits.length>0,side+' outside iris');
     const gap=hits[0].distance-.015;
     assert.ok(gap>0&&gap<.0037,side+' pupil depth '+gap);
    }
   }
  }
  if(create===createNaishu){
   const a=pick('Wave_arm'),b=pick('Rest_arm');
   assert.ok(Math.abs(a.rotation.z-waveAngle(0))<1e-6);
   assert.equal(a.geometry.attributes.position.count,b.geometry.attributes.position.count);
   for(let j=0;j<a.geometry.attributes.position.count;j++){
    v.fromBufferAttribute(a.geometry.attributes.position,j).applyMatrix4(a.matrixWorld);
    w.fromBufferAttribute(b.geometry.attributes.position,j).applyMatrix4(b.matrixWorld);
    w.x=-w.x;assert.ok(v.distanceTo(w)<1e-6);
   }
  }
 });
}
