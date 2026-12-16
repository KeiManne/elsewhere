// Give each broad, static box face its own patch in the studio lightmap.
// Both the offline path tracer and the game use the same instance order.
// The opposite face sits to the right of the first, with a texel of bleed.
export const extent=1024;
export const levels=6,depth=16,across=24;
export const volumeStart=extent-6*levels;
export function studioChart(T,root,visit){
 const soft=[],patches=[],sizes=new T.Vector3(),m=new T.Matrix4();
 const order=[[2,1],[0,2],[0,1]];
 root.traverse(o=>{
   if(o.userData.soft)soft.push(o.geometry);
   if(!o.isInstancedMesh||!o.material.userData.studio||o.geometry.type!=='BoxGeometry')return;
   const attr=order.map((_,index)=>{
     const slot=new T.InstancedBufferAttribute(new Float32Array(o.count*4),4);
     o.geometry.setAttribute('chart'+index,slot);
     return slot
   });
   for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,m);
     sizes.setFromMatrixScale(m);
     const xyz=[sizes.x,sizes.y,sizes.z];
     if(m.elements[13]+.5*xyz[1]<-.025)continue;
     for(let j=0;j<3;j++){
       const [u,v]=order[j],x=xyz[u],y=xyz[v];
       if(Math.min(x,y)<.041||x*y<.048)continue;
       const density=Math.abs(m.elements[13])<.11&&j===1?(o.material.userData.slab?30:33):18;
       const w=Math.max(3,Math.ceil(x*density)),h=Math.max(3,Math.ceil(y*density));
       // Only the inside of the floor and ceiling slabs is exposed.
       const side=j===1&&o.material.userData.slab&&x>2&&y>1.8?o.material.userData.slab:0;
       patches.push({o,i,j,u,v,w,h,attr:attr[j],side})
     }
   }
 });
 patches.sort((a,b)=>b.h-a.h||b.w-a.w);
 let x=0,y=0,row=0;
 for(const tile of patches){
   const {w,h,i,attr,side}=tile,width=(w+2)*(side?1:2);
   if(x+width>extent){x=0;y+=row;row=0}
   if(y+h+2>extent)throw Error('Studio lightmap overflows at '+(y+h+2)+' rows');
   attr.setXYZW(i,x+1,y+1,w,side?-h:h);
   if(visit)visit(tile,x,y);
   x+=width;row=Math.max(row,h+2)
 }
 // Curved pieces use one sample at each existing vertex. Store the
 // result at texel centres so seams don't interpolate across charts.
 let pixel=(y+row)*extent;
 for(const geo of soft){
   const {position,normal}=geo.attributes;
   const uv=new T.BufferAttribute(new Float32Array(position.count*2),2);
   for(let i=0;i<position.count;i++,pixel++){
     uv.setXY(i,(pixel%extent+.5)/extent,1-(Math.floor(pixel/extent)+.5)/extent);
     if(visit)visit({position,normal,i,pixel})
   }
   geo.setAttribute('patchPoint',uv)
 }
 if(pixel>volumeStart*extent)throw Error('Studio map needs '+Math.ceil(pixel/extent)+' rows of '+volumeStart);
 return Math.ceil(pixel/extent)
}

export const wallVertex=(orientation='n')=>`
 attribute vec2 patchPoint;
 varying vec3 cushion;
 uniform sampler2D atlas;
 uniform float ready;
 attribute vec4 chart0,chart1,chart2;
 varying vec2 patchUV;
 varying vec3 point,wall,albedo;
 void main(){
   vec4 q=vec4(position,1.);
   vec3 n=normal;
   albedo=vec3(1.);patchUV=vec2(0.);cushion=vec3(-1.);
   if(patchPoint.x>0.&&ready>.5)cushion=texture2D(atlas,patchPoint).rgb;
   #ifdef USE_INSTANCING
     vec4 tile=abs(n.x)>.5?chart0:abs(n.y)>.5?chart1:chart2;
     if(tile.z>.5){
       vec2 face=abs(n.x)>.5?position.zy:abs(n.y)>.5?position.xz:position.xy;
       patchUV=tile.xy+abs(tile.zw)*(face+.5);
       if(tile.w>0.&&n.x+n.y+n.z>0.)patchUV.x+=tile.z+2.;
       patchUV/=${extent}.;
       patchUV.y=1.-patchUV.y;
     }
     mat3 transform=mat3(instanceMatrix);
     n=transform*(n/vec3(dot(transform[0],transform[0]),dot(transform[1],transform[1]),dot(transform[2],transform[2])));
     q=instanceMatrix*q;
   #endif
   #ifdef USE_INSTANCING_COLOR
     albedo=instanceColor;
   #endif
   #ifdef USE_COLOR
     albedo*=color.rgb;
   #endif
   q=modelMatrix*q;
   point=q.xyz;
   n=normalize(mat3(modelMatrix)*n);
   wall=${orientation};
   gl_Position=projectionMatrix*viewMatrix*q;
 }`;

// Each probe stores six hemispheres. Interpolate in X and height with
// the texture filter, then in depth between adjacent strips.
export const officeDepth=23;
function irradiance(planes){
 return `
 uniform sampler2D studioVolume;
 uniform float studioReady;
 varying vec3 roomIrradiance;
 vec3 receive(vec3 at,float face){
   vec2 v=vec2(.5+at.x+floor(at.z)*${across}.,${volumeStart}.5+face*${levels}.+at.y);
   v=vec2(v.x,${extent}.-v.y)/${extent}.;
   vec3 a=texture2D(studioVolume,v).rgb,b=texture2D(studioVolume,v+vec2(${across}./${extent}.,0.)).rgb;
   return mix(a*a,b*b,fract(at.z))*5.;
 }
 vec3 sampleLoft(vec3 p,vec3 n){
   vec3 q=clamp((p-vec3(-5.75,.21,${-1.25-(planes-1)*.5}))*2.,vec3(0.),vec3(${across-1}.,${levels-1}.,${planes-1}.-.00001));
   vec3 sun=step(vec3(0.),n)+vec3(0.,2.,4.);
   vec3 w=n*n;
   return w.x*receive(q,sun.x)+w.y*receive(q,sun.y)+w.z*receive(q,sun.z);
 }
`;
}
export const volume=irradiance(depth),loftVolume=irradiance(officeDepth);
