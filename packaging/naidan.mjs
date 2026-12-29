// Standalone binary models + fully offline turntables.
import enamel from './enamel.cjs';
import fs from 'node:fs';
import * as T from 'three';
import {rolldown} from 'rolldown';
import {createNaishu,waveAngle} from '../src/naishu.js';
import {createNaidan} from '../src/naidan.js';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const frog=fs.readFileSync('assets/naiwa.glb');
const n=frog.readUInt32LE(12),f=JSON.parse(frog.subarray(20,20+n));
const bin=frog.subarray(28+n);
// Standalone viewers cannot use the game's shader. Bake its iris pigment
// onto a copy of the original rig, leaving the source and clips untouched.
function portableNaiwa(){
 const copy=Buffer.from(frog);
 const mesh=f.meshes.find(m=>m.name==='Irides').primitives[0];
 function vectors(field){
  const a=f.accessors[mesh.attributes[field]],v=f.bufferViews[a.bufferView];
  if(a.componentType!==5126||a.type!=='VEC3'||(v.byteStride&&v.byteStride!==12))throw Error(field);
  return new Float32Array(copy.buffer,copy.byteOffset+28+n+(v.byteOffset||0)+(a.byteOffset||0),3*a.count);
 }
 const pos=vectors('POSITION'),norm=vectors('NORMAL'),ink=vectors('COLOR_0');
 const up=new T.Vector3(0,1,0),surface=new T.Vector3();
 const axes=[-1,1].map(sign=>{
  const z=new T.Vector3(.445*sign,-.017,.895).normalize();
  const x=new T.Vector3().crossVectors(up,z).normalize();
  return {x,y:new T.Vector3().crossVectors(z,x),z};
 });
 for(let i=0;i<pos.length;i+=3){
  const {x,y,z}=axes[Number(pos[i]>0)];
  surface.fromArray(norm,i);
  const h=surface.dot(x),v=surface.dot(y),radius=Math.hypot(h,v),facing=surface.dot(z);
  const green=T.MathUtils.smoothstep(radius,.39,.450);
  const amount=1-T.MathUtils.smoothstep(radius,.567,.795);
  const a=Math.atan2(v,h);
  const tint=.92-.41*v+.013*Math.cos(26*a)+.007*Math.sin(43*a);
  for(const k of [0,1,2]){
   const pigment=[.286,.352,.093][k]*tint;
   const value=T.MathUtils.lerp([.003,.004,.0025][k],pigment,green)*amount;
   ink[i+k]=T.MathUtils.lerp(ink[i+k],value,T.MathUtils.smoothstep(facing,.38,.62));
  }
 }
 fs.writeFileSync('dist/Naiwa.glb',copy);
 return copy;
}
function build(id,create){
const model=create(new T.MeshStandardMaterial());
const materials=[{...f.materials[0]},
 {name:'Obsidian',pbrMetallicRoughness:{baseColorFactor:[.0024,.0033,.0024,1],roughnessFactor:.22,metallicFactor:0}},
 {name:'Celadon',pbrMetallicRoughness:{roughnessFactor:.57,metallicFactor:0}}];
materials[0].name='Ochre shell';
if(id==='Naishu')for(const [name,baseColorFactor,metallicFactor] of [
 ['Antique brass',[.815,.445,.095,1],.31],['Black fill',[.015,.0075,.0018,1],0]
])materials.push({name,pbrMetallicRoughness:{baseColorFactor,metallicFactor,roughnessFactor:metallicFactor?.43:.92}});
const out={asset:{version:'2.0',generator:'NaiwaPixel / Hall 04'},scene:0,scenes:[{nodes:[0]}],
 nodes:[{name:id,children:[]}],meshes:[],materials,textures:f.textures,samplers:f.samplers,
 buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
let size=0;
const parts=[];
function append(b,target){
 const idx=out.bufferViews.push({buffer:0,byteOffset:size,byteLength:b.length,target})-1;
 const pad=(-b.length)&3;
 parts.push(b,Buffer.alloc(pad));size+=b.length+pad;return idx;
}
if(id==='Naishu'){
 out.images=[{bufferView:append(enamel()),mimeType:'image/png'}];
 out.textures=[{source:0}];delete out.samplers;
 materials[0]={name:'Honey enamel',pbrMetallicRoughness:{baseColorTexture:{index:0},roughnessFactor:.82,metallicFactor:0}};
 materials[2].pbrMetallicRoughness.roughnessFactor=.81;
}else out.images=f.images.map(im=>{
 const v=f.bufferViews[im.bufferView],start=v.byteOffset||0;
 return {...im,bufferView:append(bin.subarray(start,start+v.byteLength))};
});
function attr(a,index=false,extra={}){
 const v=a.array;
 const bufferView=append(Buffer.from(v.buffer,v.byteOffset,v.byteLength),index?34963:34962);
 const componentType=index?(v.BYTES_PER_ELEMENT===2?5123:5125):5126;
 return out.accessors.push({bufferView,componentType,count:a.count,type:index?'SCALAR':'VEC'+a.itemSize,...extra})-1;
}
const cache=new Map();
for(const obj of model.children){
 const geo=obj.geometry;
 if(!cache.has(geo)){
  const {position,normal,uv,color}=geo.attributes;
  // POSITION bounds in glTF describe only the base accessor. Three's
  // computeBoundingBox also includes the tips of an animated palm.
  const {min,max}=new T.Box3().setFromBufferAttribute(position);
  const attributes={POSITION:attr(position,false,{min:min.toArray(),max:max.toArray()}),NORMAL:attr(normal)};
  if(color)attributes.COLOR_0=attr(color);
  if(obj.name==='Shell'||obj.name==='Tail'||obj.name.endsWith('_arm'))attributes.TEXCOORD_0=attr(uv);
  const material=obj.material.name==='Antique brass'?3:obj.material.name==='Black fill'?4:attributes.TEXCOORD_0!==undefined?0:obj.name.startsWith('Pupil')?1:2;
  if(material===1)attributes.TEXCOORD_0=attr(uv);
  const piece={attributes,indices:attr(geo.index,true),material};
  const descriptor={primitives:[piece]};
  if(geo.morphAttributes.position){
   const delta=(key)=>{
    const base=geo.attributes[key],goal=geo.morphAttributes[key][0];
    const diff=new T.BufferAttribute(goal.array.map((x,i)=>x-base.array[i]),3);
    const box=new T.Box3().setFromBufferAttribute(diff);
    return attr(diff,false,{min:box.min.toArray(),max:box.max.toArray()});
   };
   piece.targets=[{POSITION:delta('position'),NORMAL:delta('normal')}];
   descriptor.weights=[0];descriptor.extras={targetNames:[obj.name==='Wave_arm'?'TurnPalm':'LookUp']};
  }
  const mesh=out.meshes.push(descriptor)-1;
  cache.set(geo,mesh);
 }
 out.nodes[0].children.push(out.nodes.push({name:obj.name,mesh:cache.get(geo),translation:obj.position.toArray(),rotation:obj.quaternion.toArray()})-1);
}
if(id==='Naishu'){
 const times=[0,.38,.68,.82,1.05,1.33,1.91,2.2,2.6,2.98,3.41];
 const poses=[0,0,.02,.09,.72,.99,1,.93,.56,.055,0];
 const rots=poses.flatMap(x=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),waveAngle(x)).toArray());
 const input=attr(new T.Float32BufferAttribute(times,1),false,{type:'SCALAR',min:[0],max:[Math.fround(3.41)]});
 const output=attr(new T.Float32BufferAttribute(rots,4));
 delete out.bufferViews[out.accessors[input].bufferView].target;delete out.bufferViews[out.accessors[output].bufferView].target;
 const curl=attr(new T.Float32BufferAttribute(poses,1),false,{type:'SCALAR'});
 delete out.bufferViews[out.accessors[curl].bufferView].target;
 const node=out.nodes.findIndex(k=>k.name==='Wave_arm');
 out.animations=[{name:'Notice',samplers:[{input,output,interpolation:'LINEAR'},{input,output:curl,interpolation:'LINEAR'}],
  channels:[{sampler:0,target:{node,path:'rotation'}},{sampler:1,target:{node,path:'weights'}}]}];
}
const lookAt=attr(new T.Float32BufferAttribute([0,.31,.48,.58,1.23,2.47,2.84,3.41],1),false,{type:'SCALAR',min:[0],max:[Math.fround(3.41)]});
const raise=attr(new T.Float32BufferAttribute([0,0,.17,.94,1,1,.08,0],1),false,{type:'SCALAR'});
for(const a of [lookAt,raise])delete out.bufferViews[out.accessors[a].bufferView].target;
out.animations??=[{name:'Notice',samplers:[],channels:[]}];
const action=out.animations[0],sampler=action.samplers.push({input:lookAt,output:raise,interpolation:'LINEAR'})-1;
for(const name of ['Pupil_L','Pupil_R']){
 const node=out.nodes.findIndex(o=>o.name===name);
 action.channels.push({sampler,target:{node,path:'weights'}});
}
out.buffers[0].byteLength=size;
const src=Buffer.from(JSON.stringify(out)),json=Buffer.concat([src,Buffer.alloc((-src.length)&3,32)]);
function words(...vals){const b=Buffer.alloc(vals.length*4);vals.forEach((v,i)=>b.writeUInt32LE(v,i*4));return b}
const glb=Buffer.concat([words(0x46546c67,2,28+json.length+size,json.length,0x4e4f534a),json,words(size,0x004e4942),...parts]);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/'+id+'.glb',glb);return glb;
}
const glb=build('Naidan',createNaidan),mouse=build('Naishu',createNaishu);
const bundle=await rolldown({input:'src/exhibit.js'});
const {output}=await bundle.generate({format:'iife',minify:true});await bundle.close();
const data={mouse:mouse.toString('base64'),egg:glb.toString('base64'),frog:portableNaiwa().toString('base64')};
const html=fs.readFileSync('src/exhibit.html','utf8').replace('/*DATA*/',()=>JSON.stringify(data))
 .replace('/*CODE*/',()=>output[0].code.replace(/<\/script/gi,'<\\/script'))
 .replace('<!--LICENSE-->',()=>'<!-- '+fs.readFileSync('THREE-LICENSE.txt','utf8')+'-->');
fs.writeFileSync('dist/Exhibits.html',html);
const study=await rolldown({input:'src/compare.js'});
const result=await study.generate({format:'iife',minify:true});await study.close();
const review=fs.readFileSync('src/compare.html','utf8')
 .replace('/*MOUSE*/',()=>data.mouse)
 .replace('/*ART*/',()=>fs.readFileSync('art/naishu-design.png').toString('base64'))
 .replace('/*CODE*/',()=>result.output[0].code.replace(/<\/script/gi,'<\\/script'))
 .replace('<!--LICENSE-->',()=>'<!-- '+fs.readFileSync('THREE-LICENSE.txt','utf8')+'-->');
fs.writeFileSync('dist/Naishu-Review.html',review);
console.log('Naidan.glb',glb.length,'Naishu.glb',mouse.length,'bytes. Offline viewer built.');
