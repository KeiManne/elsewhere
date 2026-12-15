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
       const density=Math.abs(m.elements[13])<.11&&j===1?33:18;
       const w=Math.max(3,Math.ceil(x*density)),h=Math.max(3,Math.ceil(y*density));
       patches.push({o,i,j,u,v,w,h,attr:attr[j]})
     }
   }
 });
 patches.sort((a,b)=>b.h-a.h||b.w-a.w);
 let x=0,y=0,row=0;
 for(const tile of patches){
   const {w,h,i,attr}=tile;
   if(x+(w+2)*2>extent){x=0;y+=row;row=0}
   if(y+h+2>extent)throw Error('Studio lightmap overflows at '+(y+h+2)+' rows');
   attr.setXYZW(i,x+1,y+1,w,h);
   if(visit)visit(tile,x,y);
   x+=2*(w+2);row=Math.max(row,h+2)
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
 if(pixel>volumeStart*extent)throw Error('Too many studio samples');
 return Math.ceil(pixel/extent)
}
