// A folding shade has eight rigid ribs. Each wedge of foil widens as the
// next rib moves away. The seam darts flatten as the canopy pulls tight.
const {PI,sin,cos}=Math;
export function sunshade(T,{tube,box,put,weld,black,white,gold,alloy}){
 const half=PI/8,axle=.38,run=1.037;
 const cloth=new T.BufferGeometry(),p=[],col=[],rgb=new T.Color();
 function triangle(tint,...v){
   rgb.set(tint);
   for(const i of v){p.push(...i);col.push(rgb.r,rgb.g,rgb.b)}
 }
 for(let j=-4;j<4;j++){
   const pleat=(u,r)=>[u/4,r===0?0:.019*Math.abs(u%2)-.016,r*run];
   const a=pleat(j,0),b=pleat(j+1,0),c=pleat(j+1,1),d=pleat(j,1);
   const lining=j%2?0x966335:0xb8844c;
   triangle(white,a,d,c);triangle(0xe5ce9c,a,c,b);
   triangle(lining,a,c,d);triangle(lining,a,b,c)
 }
 cloth.setAttribute('position',new T.Float32BufferAttribute(p,3));
 cloth.setAttribute('color',new T.Float32BufferAttribute(col,3));cloth.computeVertexNormals();
 const canopy=new T.InstancedMesh(cloth,new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.28,emissive:0x382414}),8);
 box(.027,.061,run,gold,0,-.029,run/2);
 box(.039,.017,run,black,0,-.058,run/2);
 tube(.054,.188,black,0,0,0,0,0,PI/2);
 for(const s of [-1,1])tube(.044,.029,gold,.102*s,0,0,0,0,PI/2);
 for(let i=0;i<=4;i++)box(.054,.069,.019,alloy,0,-.021,.109+.226*i);
 put(new T.CylinderGeometry(.033,.048,.097,12),gold,0,-.024,run,PI/2);
 const ribs=weld(8);
 ribs.add(canopy);canopy.castShadow=canopy.receiveShadow=true;
 ribs.position.y=2.66;
 const pose=new T.Object3D(),points=cloth.attributes.position;
 // All culling bounds must contain the fully spread shade, even if
 // compilation and the first shadow pass happen with the ribs folded.
 ribs.boundingSphere=new T.Sphere(new T.Vector3(),1.6);
 canopy.boundingSphere=ribs.boundingSphere;
 let previous=-1;
 return u=>{
   if(previous===u)return;
   previous=u;
   const angle=1.488-1.565*u;
   for(let i=0;i<8;i++){
     const azimuth=2*half*i;
     pose.position.set(axle*sin(azimuth),0,axle*cos(azimuth));
     pose.rotation.set(angle,azimuth,0,'YXZ');pose.updateMatrix();
     ribs.setMatrixAt(i,pose.matrix);canopy.setMatrixAt(i,pose.matrix)
   }
   for(let i=0;i<points.count;i++){
     const v=p[3*i],r=p[3*i+2];
     const fold=p[3*i+1]+.043*(1-u)*(Math.abs(v)% .5)*r;
     points.setX(i,v*(axle+r*cos(angle)+fold*sin(angle))*Math.tan(half));
     points.setY(i,fold)
   }
   points.needsUpdate=true;cloth.computeVertexNormals();
   ribs.instanceMatrix.needsUpdate=canopy.instanceMatrix.needsUpdate=true
 }
}
