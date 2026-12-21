import {readFileSync} from 'node:fs';
import {route,approach} from '../src/shift.js';
import assert from 'node:assert/strict';
globalThis.ProgressEvent??=class extends Event{constructor(type,opts){super(type);Object.assign(this,opts)}};
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const buf=readFileSync('assets/naiwa.glb'),length=buf.readUint32LE(12),a=JSON.parse(buf.subarray(20,length+20));
delete a.images;delete a.textures;delete a.materials;for(const m of a.meshes)for(const p of m.primitives)delete p.material;
a.buffers[0].uri='data:application/octet-stream;base64,'+buf.subarray(length+28).toString('base64');
const gltf=await new GLTFLoader().parseAsync(JSON.stringify(a),'');
const actor=gltf.scene,mixer=new T.AnimationMixer(actor);
const list=[];actor.traverse(m=>{if(m.isSkinnedMesh)list.push(m)});
const cloth=list.reduce((a,b)=>a.geometry.attributes.position.count>b.geometry.attributes.position.count?a:b);
const v=new T.Vector3();
const at=Math.abs(route(1,approach).x);
const peaks=[0,0];let measure=0,radius=0;
for(const clip of gltf.animations){
 if(!['Watch','Stalk','Retreat','Still'].includes(clip.name))continue;
 mixer.stopAllAction();const act=mixer.clipAction(clip).play();act.paused=true;
 const peak=[0,0];
 for(let t=0;t<Math.min(clip.duration,clip.name==='Watch'?5.58:clip.name==='Retreat'?2.27:clip.name==='Still'?.1:3);t+=1/24){
  act.time=t;mixer.update(0);actor.updateMatrixWorld(true);cloth.skeleton.update();
  for(let j=0;j<cloth.geometry.attributes.position.count;j++){
   cloth.getVertexPosition(j,v).applyMatrix4(cloth.matrixWorld);
   const x=v.x*1.91,z=v.z*1.91;
   radius=Math.max(radius,Math.hypot(x,z));
   for(let i=0;i<2;i++){
     const d=(i?1:-1)*x*Math.cos(1.26)+z*Math.sin(1.26);peak[i]=Math.max(peak[i],d);peaks[i]=Math.max(peaks[i],d)
   }
  }
  measure++
 }
 console.log(clip.name,peak)
}
const space=peaks.map(p=>at-3-.045-p);console.log({measure,at,space,radius});assert.ok(Math.min(...space)>.04);assert.ok(at-3-.045>radius);
