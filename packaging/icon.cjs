// Small original viewfinder icon. Each icon size has its own uncompressed DIB.
const fs=require('node:fs');
const sizes=[16,24,32,48,64,128,256];
function pixel(x,y){
  const black=[11,17,16],beige=[234,216,178],lacquer=[12,13,11];
  if(Math.hypot(Math.max(0,Math.abs(x-50)-34),Math.max(0,Math.abs(y-50)-34))>15)return [0,0,0,0];
  if(Math.hypot(x-82,y-17)<5)return [238,75,50];
  const i=Math.min(x,100-x),j=Math.min(y,100-y);
  if((x<50||y>50)&&i>10&&j>10&&Math.min(i,j)<14&&Math.max(i,j)<27)return beige;
  const a=Math.abs(x-50);
  if((a/26)**2+((y-47)/29)**2<1||(y>45&&y<77&&a<26+(y-45)*.17)){
    const eye=(a-13)**2+(y-42)**2;
    if((x<50?a-15:a-11)**2+(y-39)**2<3.8)return [255,240,199];
    if(eye<70)return lacquer;
    if(eye<97)return [103,92,34];
    if(a<14&&Math.abs(y-58+.014*a*a)<1.75)return lacquer;
    const light=Math.max(.45,1-.008*(x-23)-.005*(y-21));
    return [238*light,177*light,69*light];
  }
  return black;
}
const directory=Buffer.alloc(6+16*sizes.length);
directory.writeUInt16LE(1,2);directory.writeUInt16LE(sizes.length,4);
let offset=directory.length;
const images=sizes.map((size,k)=>{
  const data=Buffer.alloc(40+size*size*4+4*size*Math.ceil(size/32));
  data.writeUInt32LE(40,0);data.writeUInt32LE(size,4);data.writeUInt32LE(2*size,8);
  data.writeUInt16LE(1,12);data.writeUInt16LE(32,14);data.writeUInt32LE(size*size*4,20);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let r=0,g=0,b=0,n=0;
    for(let u=0;u<4;u++)for(let v=0;v<4;v++){
      const c=pixel(100*(x+(u+.5)/4)/size,100*(y+(v+.5)/4)/size);
      if(c[3]===0)continue;
      r+=c[0];g+=c[1];b+=c[2];n++;
    }
    const p=40+((size-1-y)*size+x)*4;
    if(n)data.set([b/n,g/n,r/n,255*n/16],p);
  }
  const pos=6+16*k;
  directory[pos]=directory[pos+1]=size%256;directory.writeUInt16LE(1,pos+4);directory.writeUInt16LE(32,pos+6);
  directory.writeUInt32LE(data.length,pos+8);directory.writeUInt32LE(offset,pos+12);offset+=data.length;return data;
});
fs.writeFileSync(process.argv[2],Buffer.concat([directory,...images]));
