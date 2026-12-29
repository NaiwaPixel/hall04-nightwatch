import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {workshop,buildHall} from '../src/architecture.js';

test('corridor lettering stays clear of both sides of shared walls, pipes and trim',()=>{
 // Use the actual baked hall without painting canvas textures under Node.
 const k=workshop(new T.Scene(),()=>new T.Texture());
 const label=k.label;
 k.label=(text,...args)=>Object.assign(label(text,...args),{name:text});
 buildHall(k);
 k.env.updateMatrixWorld(true);
 const solids=[];
 k.env.traverse(o=>{if(o.isMesh&&!o.material.transparent)solids.push(o)});
 const signs=solids.filter(o=>/^(封|存|肆|W|E|西　廊　 W|东　廊　 E|05 · 修复室|06 · 转运间|07 · 配电室)$/.test(o.material.name));
 assert.equal(signs.length,12);
 for(const sign of signs){
  const bounds=new T.Box3().setFromObject(sign);
  const normal=new T.Vector3().fromBufferAttribute(sign.geometry.attributes.normal,0);
  // Include two millimetres behind the lettering to catch coplanar faces
  // even if the sign happened to render first on a particular machine.
  const middle=bounds.getCenter(new T.Vector3());
  bounds.expandByPoint(middle.clone().addScaledVector(normal,-.002));
  bounds.expandByPoint(middle.clone().addScaledVector(normal,.25));
  const triangle=new T.Triangle();
  for(const mesh of solids){
   if(mesh===sign||!bounds.intersectsBox(new T.Box3().setFromObject(mesh)))continue;
   const {index,attributes:{position}}=mesh.geometry;
   const read=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(mesh.matrixWorld);
   for(let i=0;i<(index||position).count;i+=3){
    read(triangle.a,i);read(triangle.b,i+1);read(triangle.c,i+2);
    if(bounds.intersectsTriangle(triangle)){
     assert.fail(sign.material.name+' at '+middle.toArray()+' blocked by triangle near '+triangle.a.toArray());
    }
   }
  }
 }
});
