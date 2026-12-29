// Bake a small independent paint tile. The game and the GLB use identical
// pixels with no runtime noise pass or dependence on another character's UVs.
const {crc32,deflateSync}=require('node:zlib');
function word(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(key,data){
 const src=Buffer.concat([Buffer.from(key),data]);
 return Buffer.concat([word(data.length),src,word(crc32(src))]);
}
function hash(x,y){
 let h=Math.imul(84341331,x)^Math.imul(66372917,y);
 h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);
 return ((h^(h>>>16))>>>0)/4294967296;
}
const smooth=x=>x*x*(3-2*x);
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=smooth(x-a),v=smooth(y-b);
 return ((1-u)*hash(a,b)+u*hash(a+1,b))*(1-v)+((1-u)*hash(a,b+1)+u*hash(a+1,b+1))*v;
}
function cell(x,y){
 let d=5,e=5;
 for(let i=Math.floor(x)-1;i<=Math.floor(x)+1;i++){
  for(let j=Math.floor(y)-1;j<=Math.floor(y)+1;j++){
   const dist=(x-i-.11-.78*hash(i,j))**2+(y-j-.11-.78*hash(i-616,j))**2;
   if(dist<d){e=d;d=dist}else if(dist<e)e=dist;
  }
 }
 return Math.sqrt(e)-Math.sqrt(d);
}
module.exports=function enamel(){
 const n=1024,stride=3*n+1,bytes=Buffer.alloc(stride*n);
 for(let y=0;y<n;y++){
  for(let x=0;x<n;x++){
   const grain=hash(x,y),fine=noise(x*.46,y*.46);
   const a=noise(x*.007,y*.007),b=noise(x*.048,y*.048);
   const u=x+6*b+2.7*noise(x*.14,y*.14)+fine*1.15;
   const v=y+6*noise(y*.048,x*.048)+2.7*noise(y*.14,x*.14)+noise(y*.5,x*.5);
   const f=cell(u/26,v/26),g=cell(v/13,u/13);
   const crack=Math.max(0,1-16*f)*(.067+.24*b*b)+Math.max(0,1-10*g)*.10*(1-a);
   const pits=Math.max(0,(fine-.831)*4)*Math.max(0,b*2-.3);
   const w=1+.084*(a-.5)+.068*(b-.5)+.126*(grain-.5)+.134*(fine-.5)-crack-.54*pits;
   const i=y*stride+x*3+1;
   bytes[i]=Math.min(255,218*w);bytes[i+1]=Math.min(255,172*w+(a-.5)*7);
   bytes[i+2]=Math.min(255,70*w+(a-.5)*8);
  }
 }
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
  chunk('IHDR',Buffer.concat([word(n),word(n),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',deflateSync(bytes,{level:6})),chunk('IEND',Buffer.alloc(0))]);
};
