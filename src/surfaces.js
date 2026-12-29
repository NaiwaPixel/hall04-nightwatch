import * as T from 'three';
// Reproducible plaster pits, worn enamel, glazed tiles, desk grain and stamped lettering.
function canvasTexture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;
 paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
export function surfaces(tex=canvasTexture){
 let state=91;
 const rnd=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 function mist(c,w,h,levels=7,alpha=.35){
  const tile=document.createElement('canvas');
  for(let i=0,n=5;i<levels;i++,n*=2){
   tile.width=tile.height=n;
   const p=tile.getContext('2d'),a=p.createImageData(n,n);
   for(let j=0;j<a.data.length;j+=4){const v=rnd()*255;a.data[j]=a.data[j+1]=a.data[j+2]=v;a.data[j+3]=255}
   p.putImageData(a,0,0);c.save();c.globalCompositeOperation='overlay';c.globalAlpha=alpha*(i>2?.59:1);
   c.drawImage(tile,0,0,w,h);c.restore();
  }
 }
 const worn=(style,tint,w=1024,h=1024)=>tex(w,h,(c)=>{
  c.fillStyle=tint;c.fillRect(0,0,w,h);
  if(style==='tile'||style==='floor'){
   const n=style==='tile'?8:6,a=w/n;
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const x=i*a,y=j*a;
    c.fillStyle='rgba(0,0,0,'+rnd()*.28+')';c.fillRect(x,y,a,a);
    c.strokeStyle=style==='tile'?'#918367':'#231f1a';c.lineWidth=5;c.strokeRect(x,y,a,a);
    c.strokeStyle='#061410cc';c.lineWidth=3;c.strokeRect(x+3,y+3,a-6,a-6);
    c.fillStyle='#f9ffe146';c.fillRect(x+6,y+6,a-12,2);c.fillRect(x+6,y+6,2,a-12);
    if(style==='floor'){
     c.strokeStyle='#b39d7360';c.lineWidth=3;c.strokeRect(x+10,y+10,a-20,a-20);
     c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#231e17';c.fillRect(-15,-15,30,30);
     c.strokeStyle='#ab9174';c.strokeRect(-13,-13,26,26);c.restore()
    }
   }
  }
  if(style==='wood'){
   for(let i=0;i<2300;i++){
    c.lineWidth=rnd()*3;c.strokeStyle=rnd()<.48?'#33190654':'#ffdc9118';
    let x=rnd()*w,y=rnd()*h;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-270,y+8,x-510,y-4,x-790,y+1);c.stroke()
   }
   for(let i=0;i<h;i+=128){c.fillStyle='#150f09';c.fillRect(0,i,w,4);c.fillStyle='#bf9c71';c.fillRect(0,i+4,w,1)}
  }
  if(style==='cement'||style==='metal'){
   for(let i=0;i<2200;i++){
    c.fillStyle=rnd()>.5?'#160b0524':'#9e6a3033';c.fillRect(w*rnd(),h*rnd(),.5+4*rnd(),rnd()*(style==='cement'?143:26))
   }
   const d=c.createLinearGradient(0,0,0,h);d.addColorStop(0,'#120c05ad');d.addColorStop(.25,'#1e180500');d.addColorStop(.7,'#0b0b0500');d.addColorStop(1,'#150e0779');c.fillStyle=d;c.fillRect(0,0,w,h)
  }
  if(style==='hazard'){
   for(let x=-h;x<w;x+=128){
    c.fillStyle='#d4a533';c.beginPath();c.moveTo(x,0);c.lineTo(x+60,0);c.lineTo(x+60+h,h);c.lineTo(x+h,h);c.fill()
   }
  }
  for(let i=0;i<3400;i++){
   const x=rnd()*w,y=rnd()*h,a=rnd()**5*(style==='cement'?14:3)+.5;
   c.fillStyle=rnd()<.28?'#ffcf7250':'#210e0970';
   c.fillRect(x,y,a,a*.7);if(a>3)for(let j=0;j<14;j++)c.fillRect(x+a*(rnd()*2-.5),y+a*(rnd()*3-1),rnd()*6,rnd()*6)
  }
  mist(c,w,h,8,style==='tile'?.23:.39)
 });
 function surface(map,roughness=.77,bumpScale=.005,metalness=.08){
  return new T.MeshStandardMaterial({map,roughness,metalness,bumpMap:map,bumpScale})
 }
 const mat=(color,roughness=.65,metalness=.19)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const flat=color=>new T.MeshBasicMaterial({color});
 function label(str,fg='#e5ca92',bg='#173a32',ratio=4,border=true,serif=false){
  const map=tex(Math.round(192*ratio),192,(c,w,h)=>{
   if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
   c.fillStyle=c.strokeStyle=fg;c.lineWidth=4;
   if(border){c.strokeRect(8,8,w-16,h-16);c.lineWidth=1;c.strokeRect(17,17,w-34,h-34)}
   c.textAlign='center';c.textBaseline='middle';c.font='bold '+Math.floor(h*(border?.56:.8))+'px '+(serif?'"SimSun",serif':'"Consolas","Microsoft YaHei",sans-serif');
   c.fillText(str,w/2,h*.53,w*.88);
   if(bg)mist(c,w,h,6,.41);
   c.globalCompositeOperation='destination-out';
   for(let i=0;i<1800;i++){c.fillStyle='#0006';c.fillRect(w*rnd(),h*rnd(),rnd()*6,rnd()*3)}
  });
  return new T.MeshStandardMaterial({map,alphaTest:.4,roughness:.67,metalness:.12})
 }
 const ledger=tex(512,704,(c,w,h)=>{
  c.fillStyle='#cab991';c.fillRect(0,0,w,h);c.fillStyle='#372f20';c.font='bold 38px SimSun';c.fillText('闭 馆 交 接 记 录',73,82);
  c.strokeStyle='#6f5440';c.lineWidth=2;c.strokeRect(40,120,432,516);
  for(let x of [138,367]){c.fillRect(x,120,2,516)}
  for(let i=0;i<12;i++){
   c.fillRect(40,120+i*43,432,1);
   if(i<6){c.font='21px SimSun';c.fillText(['时间','20:40','21:15','22:30','23:47','23:47'][i],57,150+i*43);
    c.fillText(['检查事项','锁好展柜','检查电路','清点完毕','04 号 脱离展台','04 号 自行归位'][i],161,150+i*43);
    c.save();c.translate(391,145+i*43);c.rotate(-.32);c.strokeStyle='#352d20';c.beginPath();c.moveTo(-11,4);for(let j=0;j<21;j++)c.lineTo(rnd()*53,rnd()*17);c.stroke();c.restore()
   }
  }
  c.lineWidth=5;c.strokeStyle='#77190dae';c.beginPath();c.arc(341,451,58,0,Math.PI*2);c.stroke();c.fillStyle=c.strokeStyle;c.font='bold 38px SimSun';c.fillText('封存',301,465);mist(c,w,h)
 });
 const tile=surface(worn('tile','#306353'),.32,.005),ground=surface(worn('floor','#695e4d'),.38,.004);
 const plaster=surface(worn('cement','#84806a'),.9,.012),green=surface(worn('cement','#3f6153'),.89,.009);
 const wood=surface(worn('wood','#775035',1024,512),.51,.004);
 const metal=surface(worn('metal','#555d51',512,512),.49,.007,.41);
 const bronze=surface(worn('metal','#b58a4c',512,512),.37,.005,.56);
 const danger=surface(worn('hazard','#191e1a',1024,96),.52,.002);
 return {rnd,tex,mat,flat,label,ledger:surface(ledger,.93,0),tile,ground,plaster,green,wood,metal,bronze,danger}
}
