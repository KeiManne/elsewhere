// The mesh builders emit tightly packed, indexed XYZ positions. Sum the
// same area-weighted face normals as Three directly in the target buffer.
export function surfaceNormals(T,g){
 const p=g.attributes.position.array,index=g.index.array;
 const attr=new T.BufferAttribute(new Float32Array(p.length),3),n=attr.array;
 for(let i=0;i<index.length;i+=3){
   const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3;
   const x=p[c]-p[b],y=p[c+1]-p[b+1],z=p[c+2]-p[b+2];
   const u=p[a]-p[b],v=p[a+1]-p[b+1],w=p[a+2]-p[b+2];
   const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
   n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;
   n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;
   n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz
 }
 for(let i=0;i<n.length;i+=3){
   const x=n[i],y=n[i+1],z=n[i+2];
   const s=1/(Math.sqrt(x*x+y*y+z*z)||1);
   n[i]=x*s;n[i+1]=y*s;n[i+2]=z*s
 }
 g.setAttribute('normal',attr)
}
// The ships, houses and costumes are all assembled from rigid fittings.
// Transform their packed xyz streams straight into the shared mesh.
export function appendPart(positions,colours,indices,geo,matrix,tint,paint){
 const p=geo.attributes.position.array,m=matrix.elements,base=positions.length/3;
 const {r,g,b}=tint;
 for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2];
   positions.push(m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
   if(paint)colours.push(r*paint[i],g*paint[i+1],b*paint[i+2]);
   else colours.push(r,g,b)
 }
 const order=geo.index?.array;
 if(order)for(let j=0;j<order.length;j++)indices.push(base+order[j]);
 else for(let j=0;j<p.length/3;j++)indices.push(base+j)
}
