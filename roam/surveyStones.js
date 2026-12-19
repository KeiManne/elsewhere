import {gravel} from './landing.js';
import {weather} from './relief.js';

const {min,max,abs,sin,cos,floor,imul}=Math;

// Spend the triangles on the two largest drops in each patch. The other
// forty are gravel, small enough to tumble when the traveller runs by.
function fracture(T,large,key){
 const geo=new T.IcosahedronGeometry(1,large?4:0);
 const p=geo.attributes.position,c=new T.BufferAttribute(new Uint8Array(3*p.count),3,true);
 const lava=key==='venus',red=key==='mars',ice=key==='luna';
 for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const fold=y+.1*x-.16*z;
   const band=sin(fold*(red?17:11)+.33*cos(2.72*x));
   const chip=sin(x*11+z*17-y*8)*.043+cos(z*9-y*13)*.031;
   const shelf=(lava?.11:red?.078:.031)*band;
   const s=1+shelf+chip+.061*cos(x*6.3-y*2.6)+.071*sin(z*4.1+x*2.1);
   x=max(-.88,min(.83,x))*s;z=max(-.91,min(.8,z))*s;
   y=min(y*(1+chip*1.21),.77+.09*z-.15*x)+.21*x+(ice?.11:.04)*z;
   if(red||lava)y=.875*y+.021*band;
   p.setXYZ(i,x,y,z);
   const k=min(1,.69+.24*y+.12*band+1.39*chip);
   c.setXYZ(i,k,k*(.99-.064*band),k*(.97-.091*band))
 }
 geo.computeVertexNormals();geo.setAttribute('color',c);
 // Round the edges of each chipped facet, leaving the steeper breaks sharp.
 const n=geo.attributes.normal,v=new T.Vector3(),r=new T.Vector3();
 for(let i=0;i<n.count;i++){
   r.fromBufferAttribute(p,i).normalize();
   v.fromBufferAttribute(n,i);
   if(v.dot(r)>.29)v.lerp(r,.45).normalize();
   n.setXYZ(i,v.x,v.y,v.z)
 }
 return geo
}

export function scatterStones(T,root,site,key,grit,ground,goal){
 const rock=weather(new T.MeshLambertMaterial({color:site.tint,vertexColors:true,blending:T.CustomBlending}),grit,1.11,1.81,1.58,true);
 const span=16,patches=[],obstacles=[],colour=new T.Color(),o=new T.Object3D();
 const {x:east,z:north}=site.field;
 function group(count,large){
   const slots=count*49;
   const mesh=new T.InstancedMesh(fracture(T,large,key),rock,slots);
   mesh.frustumCulled=false;mesh.receiveShadow=mesh.castShadow=true;root.add(mesh);
   const data=mesh.instanceMatrix.array;
   return {mesh,data,count,base:new Float32Array(data.length),size:new Float32Array(slots)}
 }
 const blocks=group(2,true),chips=group(40,false),groups=[blocks,chips];
 const stones=gravel(T,ground,[chips.mesh],site.gravity);

 function scatter(i,j){
   const patch=((i%7+7)%7)*7+(j%7+7)%7;
   const prior=patches[patch];
   if(prior&&prior.i===i&&prior.j===j)return false;
   patches[patch]={i,j};
   stones.recycle(chips.mesh,patch*chips.count,chips.count);
   let seed=imul(i,23737421)^imul(j,27836639)^imul(site.seed,29284793);
   const roll=()=>((seed=(imul(seed,1664525)+1013904223)>>>0)/4294967296);
   roll();roll();
   for(const bed of groups)for(let n=0;n<bed.count;n++){
     const x=(i+roll())*span,z=(j+roll())*span,k=patch*bed.count+n;
     const w=bed===blocks?.36+roll()**3*2.35:n<8?.048+roll()**3*.27:.013+roll()**2*.061;
     const h=w*(.41+roll()*.56),a=roll()*6.2832;
     const pad=abs(x)<2.8&&z>goal-5&&z<7||abs(x-east)<(key==='luna'?19:12)&&abs(z-north)<(key==='luna'?32:12);
     bed.size[k]=pad&&w>.105?0:w;
     o.position.set(x,-.148*h,z);
     o.scale.set(w,h,w*(.655+.42*roll()));o.rotation.set(roll()*.68-.34,a,roll()*.42-.21);
     o.updateMatrix();o.matrix.toArray(bed.base,16*k);
     colour.setScalar(.27+roll()*.83);bed.mesh.setColorAt(k,colour);
     bed.data[k*16+12]=Infinity
   }
   return true
 }
 function move(x,z){
   const cx=floor(x/span),cz=floor(z/span);
   let fresh=false;
   for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++)if(scatter(i,j))fresh=true;
   obstacles.length=0;
   for(const {mesh,base,size,data} of groups){
     if(fresh)mesh.instanceColor.needsUpdate=true;
     for(let i=0,k=0;i<size.length;i++,k+=16){
       const a=base[k+12],b=base[k+14],w=size[i];
       const d2=(a-x)**2+(b-z)**2;
       if(w>.46)obstacles.push([a,b,.21+.87*w]);
       // The moving mesh is invariant underfoot. Leave kicked stones alone.
       if(d2<90&&data[k+12]!==Infinity&&data[k+13]!==-100)continue;
       const radius=w>.31?45:w>.095?27:16;
       const scale=w?min(1,max(0,(1-d2/(radius*radius))*3.14)):0;
       for(let q=0;q<12;q++)data[k+q]=base[k+q]*scale;
       data[k+12]=a;data[k+13]=scale?ground(a,b)+base[k+13]*scale:-100;
       data[k+14]=b;data[k+15]=1
     }
     mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,data.length);
     mesh.instanceMatrix.needsUpdate=true
   }
 }
 move(0,0);
 return {move,stones,obstacles,rock}
}
