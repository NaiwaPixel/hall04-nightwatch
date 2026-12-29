import * as T from 'three';

const fade=T.MathUtils.smoothstep;
const sides=72;
// Sample the front of the head, including its slope near the outside corner.
// The socket beds into that surface. The pupil has its own curved surface.
export function socketDistance(x,y,mouse){
 return Math.hypot((x+y*(mouse?.182:.128))/(mouse?.810:.949),y);
}
function disc(d,cx,cy,cz,r,profile,mouse,pupil,attention=0){
 const p=[],rgb=[],uv=[],tri=[],geo=new T.BufferGeometry();
 const rings=pupil?[0,.15,.29,.45,.61,.72,.82,.90,.96,.99,1]:
  [0,.14,.25,.36,.42,.5,.54,.59,.66,.73,.80,.855,.90,.93,.952,.972,.985,1,1.015,1.045,1.075,1.1,1.14];
 const lime=new T.Color(0xa9c668),moss=new T.Color(0x49552a),rim=new T.Color(0x3a2b12);
 const edge=new T.Color(0xbe7c2d);
 for(let j=0;j<rings.length;j++){
  const t=rings[j];
  for(let i=0;i<(j?sides:1);i++){
   const a=i*Math.PI*2/sides,u=t*Math.cos(a),v=t*Math.sin(a);
   // 03: the sockets lean outwards, but the dark ovals in the face study
   // are nearly upright. Transform those ovals back to socket coordinates
   // to sample the same curved glass throughout the change of gaze.
   const k=pupil?(mouse?v*.478-.233+attention*.163:v*.482-.132+attention*.24):v;
   const h=pupil?(mouse?(.436*u+d*(.182*k-.009*v-.019*attention))/.810:u*.499-d*(.06+attention*.027)):u;
   const dx=r*((mouse?.810:.949)*h-d*k*(mouse?.182:.128)),dy=r*k;
   const rho=Math.hypot(h,k),round=Math.max(0,1-rho*rho);
   const bevel=.066+.178*round-.033*fade(rho,.916,.997);
   let dz=mouse?.013+.173*round:bevel;
   if(pupil)dz+=.009+.046*(1-t*t);
   else if(mouse&&rho>1)dz=.013-.104*fade(t,1,1.055);
   else if(rho>1)dz=.033+.033*Math.sin(Math.PI*fade(t,1,1.119))-.078*fade(t,1.07,1.14);
   const z=profile(d*cx+dx,cy+dy)+r*dz;
   p.push(dx,dy,z-cz);
   if(pupil){
    // Mirror the pin light on 03's inner eye corners.
    uv.push(.5+.5*u*(mouse?d:1),.5+.5*v);
   }else if(mouse){
    const tint=new T.Color(0xbeb866).multiplyScalar(.98+.25*k-.14*t*t);
    tint.lerp(moss,.06+.3*fade(t,.62,.99));
    tint.lerp(new T.Color(0x7b682c),fade(t,.965,1.025));
    rgb.push(tint.r,tint.g,tint.b);
   }else{
    // Thin pigment streaks below the glass, fading to the dark outer seal.
    const fibres=(.031*Math.cos(29*a)+.021*Math.sin(19*a)+.013*Math.sin(31*a))*fade(t,.28,.6);
    const c=lime.clone().multiplyScalar(.88-.14*k-.16*fade(k,.5,.99)+fibres);
    c.lerp(moss,.27*(1-fade(t,.46,.62))+.32*fade(t,.75,.967));
    c.lerp(rim,fade(t,.919,.998));c.lerp(edge,fade(t,1.008,1.072)*.92);
    rgb.push(c.r,c.g,c.b);
   }
   if(!j)continue;
   const l=1+(j-1)*sides+i,b=1+(j-1)*sides+(i+1)%sides;
   if(j===1)tri.push(0,l,b);else tri.push(l-sides,l,b,l-sides,b,b-sides);
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 if(pupil)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 else geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(tri);geo.computeVertexNormals();
 if(mouse&&!pupil){
  // Smooth the last visible millimetre into the socket. Normals on the
  // hidden return would otherwise produce a black outline at grazing angles.
  const normals=geo.attributes.normal;
  const from=new T.Vector3(),n=new T.Vector3();
  for(let j=rings.indexOf(.985);j<rings.length;j++)for(let i=0;i<sides;i++){
   const index=1+(j-1)*sides+i;
   from.fromBufferAttribute(normals,1+(rings.indexOf(.972)-1)*sides+i);
   n.fromBufferAttribute(normals,index).lerp(from,.87).normalize();
   normals.setXYZ(index,n.x,n.y,n.z);
  }
 }
 return geo;
}
export function finishEye(mat,mouse=false){
 if(mat.name==='Celadon'){
  mat.roughness=mouse?.81:.57;mat.metalness=0;
  mat.onBeforeCompile=s=>{
   if(mouse){
    const coord='varying vec2 paintedEye;\n';
    s.vertexShader=coord+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npaintedEye=position.xy;');
    s.fragmentShader=coord+s.fragmentShader;
   }
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=outgoingLight-.82*reflectedLight.directSpecular+diffuseColor.rgb*${mouse?'.004':'.041'};
    ${mouse?`vec2 cell=floor(paintedEye*1990.);
      vec3 p3=fract(cell.xyx*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      float fleck=fract((p3.x+p3.y)*p3.z);
      outgoingLight+=outgoingLight*(fleck-.5)*.29*(1.-smoothstep(.00045,.002,length(fwidth(paintedEye))));
      outgoingLight+=vec3(.019,.012,.002)*exp(-dot(paintedEye-vec2(0.,.016),paintedEye-vec2(0.,.016))*1460.)*min(1.,outgoingLight.r*12.);`:''}
    #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=>mouse?'celadon-03':'celadon';
 }
 if(mat.name!=='Obsidian')return;
 // The two small reflections move together on the varnish. Their apparent
 // size is filtered at CCTV resolution to avoid a flashing white pixel.
 mat.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 localEye; varying vec2 gaze;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localEye=uv*2.-1.;
   vec3 eyeView=${mouse?'isOrthographic?vec3(0.,0.,1.):':''}normalize(-modelViewMatrix[3].xyz);
   gaze=(eyeView*mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz))).xy;`);
  s.fragmentShader='varying vec2 localEye; varying vec2 gaze;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 q=localEye;
   float px=clamp(length(fwidth(q))*.45,.011,.56);
   const bool satin=${mouse?'true':'false'};
   vec2 shift=clamp(gaze,-.74,.74);
   if(satin)shift.x*=sign(dFdx(q.x));
   vec2 r=q-shift*(satin?.26:.46);
   float radius=satin?.039:.105;
   vec2 shine=satin?vec2(-.45,.585):vec2(-.39,.475);
   float spot=(1.-smoothstep(max(0.,radius-px),radius+px,length(r-shine)))*min(1.,(satin?.041:.113)/px);
   vec2 delta=r-(satin?shine:vec2(-.38,.54));
   float halo=(satin?.044:.09)*exp(-(satin?145.:11.)*dot(delta,delta));
   float rim=pow(clamp(length(q),0.,1.),6.)*max(0.,-q.y);
   float fill=max(.08,min(1.,dot(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse,vec3(70.))));
   outgoingLight=(satin?vec3(.00215,.00242,.00146)*(.92+.28*fill):vec3(.0021,.0032,.002)*(.5+fill))+(satin?.001:.032)*reflectedLight.directSpecular+
    (.13+.87*sqrt(fill))*((satin?vec3(1.,.74,.40):vec3(1.,.91,.72))*((satin?1.04:1.25)*spot+halo)+(satin?vec3(.002,.002,.001):vec3(.023,.039,.025))*rim);
   #include <opaque_fragment>`);
 };
 mat.customProgramCacheKey=()=>mouse?'obsidian-03':'obsidian';
}

export function addEyes(model,eyeX,eyeY,eyeZ,r,profile){
 const sclera=new T.MeshStandardMaterial({name:'Celadon',vertexColors:true,roughness:.57});
 const pupil=new T.MeshStandardMaterial({name:'Obsidian',color:0x080b08,roughness:.22});
 finishEye(sclera,model.name==='Naishu');finishEye(pupil,model.name==='Naishu');
 for(const d of [-1,1])for(const lens of [false,true]){
  const geo=disc(d,eyeX,eyeY,eyeZ,r,profile,model.name==='Naishu',lens);
  if(lens){
   // Reproject the raised pupil onto the curved iris so it cannot slide
   // through the face when the monitor acquires a silhouette.
   const target=disc(d,eyeX,eyeY,eyeZ,r,profile,model.name==='Naishu',true,1);
   geo.morphAttributes.position=[target.attributes.position];
   geo.morphAttributes.normal=[target.attributes.normal];
  }
  const part=new T.Mesh(geo,lens?pupil:sclera);
  part.name=(lens?'Pupil_':'Iris_')+(d<0?'L':'R');
  part.position.set(d*eyeX,eyeY,eyeZ);
  part.castShadow=false;part.receiveShadow=true;model.add(part);
 }
}

// Read the original rig's two iris axes in bind space. Pupil contours are
// evaluated per pixel, preserving the skinned eye centres and pointer rig.
export function finishNaiwaIris(material){
 material.roughness=.87;material.metalness=.025;
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 irisLocal;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`
   #include <beginnormal_vertex>
   vec3 axis=normalize(vec3(.445*sign(position.x),-.017,.895));
   vec3 horizontal=normalize(cross(vec3(0.,1.,0.),axis));
   irisLocal=vec3(dot(normal,horizontal),dot(normal,cross(axis,horizontal)),dot(normal,axis));`);
  s.fragmentShader='varying vec3 irisLocal;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 q=irisLocal.xy;
   float t=length(q);
   float edge=clamp(fwidth(t),.006,.065);
   float green=smoothstep(.418-edge,.425+edge,t);
   float band=1.-smoothstep(.567,.795,t);
   float fibres=.013*cos(26.*atan(q.y,q.x+.00001))+.007*sin(43.*atan(q.y,q.x+.00001));
   vec3 pigment=vec3(.286,.352,.093)*(.92-.41*q.y+fibres);
   vec3 eye=mix(vec3(.003,.004,.0025),pigment,green)*band;
   diffuseColor.rgb=mix(diffuseColor.rgb,eye,smoothstep(.38,.62,irisLocal.z));`).replace('#include <opaque_fragment>',`
    vec2 h=q-vec2(-.133,.176);
    float lens=1.-smoothstep(max(0.,.036-edge),.041+edge,length(h));
    float bounce=.045*exp(-84.*dot(h,h));
    outgoingLight=outgoingLight-.95*reflectedLight.directSpecular+.051*diffuseColor.rgb;
    outgoingLight+=vec3(.96,.90,.69)*(.68*lens+bounce)*smoothstep(.73,.92,irisLocal.z);
    #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>'hall04-naiwa-iris';
}
