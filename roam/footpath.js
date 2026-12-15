// The east kerb runs out around two loading bays. Use the same section
// for the concrete, the limit on a car tyre and a foot crossing the lip.
const {min,max,abs}=Math;
export const shopDoor={x:5.05,z:-6.45},liftDoor={x:5,z:-42.5};
const bays=[[-14,1,shopDoor.z],[-53,-29,liftDoor.z]];
const lip=.069;
function section(a,b,z){return 4.16+.285*max(0,4-min(z-a,b-z))}
function rise(a,b,door,z){
 const apron=min(1,max(0,(abs(z-door)-1.04)/1.23));
 return (.054+.062*apron)*min(1,max(0,min(z-a,b-z)/1.21))
}
export function kerbEdge(z){
 for(const [a,b] of bays)if(z>=a&&z<=b)return section(a,b,z);
 return Infinity
}
export function footpath(x,z){
 if(x<=4.16||x>=5.59)return 0;
 for(const [a,b,door] of bays)if(z>a&&z<b){
   const edge=x-section(a,b,z);
   return rise(a,b,door,z)*max(0,min(1,edge/lip))
 }
 return 0
}

export function pave(T,ground){
 const pos=[],uv=[],tri=[];
 // Ground is a plane rotated onto XZ. Its local Z is height. Keeping
 // this as a child lets the road mirror hide both in the same pass.
 for(const [a,b,door] of bays){
   const rows=new Set([a,b,a+4,b-4,a+1.21,b-1.21,door-2.27,door-1.04,door+1.04,door+2.27]);
   // Between two rows the lip slopes in two axes. Keep each change
   // below 20 mm so its triangle diagonal can miss a boot by at most 5.
   const heights=z=>rise(a,b,door,z),breaks=[...rows].sort((p,q)=>p-q);
   for(let i=1;i<breaks.length;i++){
     const l=breaks[i-1],r=breaks[i],n=Math.ceil(abs(heights(l)-heights(r))/.02);
     for(let j=1;j<n;j++)rows.add(l+(r-l)*j/n)
   }
   let start=-1;
   for(const z of [...rows].sort((p,q)=>p-q)){
     const first=section(a,b,z),height=rise(a,b,door,z),index=pos.length/3;
     for(const [r,h] of [[0,0],[lip,height],[5.59-first,height]]){
       pos.push(first+r,-z,h);
       uv.push(r,2)
     }
     if(start>=0)for(let j=0;j<2;j++)tri.push(start+j,index+j,start+j+1,start+j+1,index+j,index+j+1);
     start=index
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(tri);geo.computeVertexNormals();
 const walk=new T.Mesh(geo,ground.material);
 walk.receiveShadow=true;ground.add(walk);
 return walk
}
