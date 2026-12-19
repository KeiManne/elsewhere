import {depth} from './seams.js';
const {min,max,abs,floor,hypot}=Math;

// Traverse the actual faces of the edited volume. A block behind the
// archer cannot intercept its arrow. Even a grazing shot checks each cell.
export function wall(get,x,y,z,dx,dy,dz){
 let i=floor(x),j=floor(y),k=floor(z);
 const sx=Math.sign(dx),sy=Math.sign(dy),sz=Math.sign(dz);
 const ax=abs(1/dx),ay=abs(1/dy),az=abs(1/dz);
 let u=sx?(sx>0?i+1-x:x-i)*ax:Infinity;
 let v=sy?(sy>0?j+1-y:y-j)*ay:Infinity;
 let w=sz?(sz>0?k+1-z:z-k)*az:Infinity;
 let t=0;
 while(t<1){
   if(get(i,j,k))return t;
   if(u<=v&&u<=w){t=u;i+=sx;u+=ax}
   else if(v<=w){t=v;j+=sy;v+=ay}
   else{t=w;k+=sz;w+=az}
 }
 return 1
}

// Time of entry into an upright target over a single flight segment.
export function contact(x,y,z,dx,dy,dz,a,r=.35,h=1.8){
 let lo=0,hi=1;
 function slab(v,d,b,e){
   if(abs(d)<1e-9)return v>=b&&v<=e;
   const p=(b-v)/d,q=(e-v)/d;
   lo=max(lo,min(p,q));hi=min(hi,max(p,q));return lo<=hi
 }
 return slab(x,dx,a.x-r,a.x+r)&&slab(z,dz,a.z-r,a.z+r)&&slab(y,dy,a.y,a.y+h)?lo:Infinity
}

export function groundAt(get,x,y,z,r=.27){
 if(max(abs(x),abs(z))+r>=40)return null;
 const i=floor(x-r),k=floor(z-r),a=floor(x+r),c=floor(z+r);
 let bottom=floor(y+.02);
 function filled(level){
   for(let u=i;u<=a;u++)for(let v=k;v<=c;v++)if(get(u,level,v))return true;
   return false
 }
 if(filled(bottom))bottom++;
 if(filled(bottom)||filled(bottom+1))return null;
 for(let n=0;n<5&&bottom>-depth;n++,bottom--)if(filled(bottom-1))return bottom;
 return null
}

// Only a distracted or blocked hunter needs a path search. Follow one
// step and check again rather than keeping a stale path after a blast.
export function nextStep(get,a,goal,climber=false){
 const start={x:floor(a.x),y:floor(a.y),z:floor(a.z)};
 const x=floor(goal.x),z=floor(goal.z),y=floor(goal.y);
 const id=(i,j,k)=>i+40+80*(k+40)+6400*j;
 const open=[start],seen=new Set([id(start.x,start.y,start.z)]);
 let best=Infinity,next=null;
 for(let n=0;n<open.length&&n<136;n++){
   const cell=open[n],cost=abs(cell.x-x)+abs(cell.z-z)+1.32*abs(cell.y-y);
   if(n&&cost<best){best=cost;next=cell.first}
   if(cost<1.1)break;
   for(let s=0;s<4;s++){
     const i=cell.x+(s===0?1:s===1?-1:0),k=cell.z+(s>1?s===2?1:-1:0);
     let j=groundAt(get,i+.5,cell.y,k+.5);
     if(j==null&&climber)j=groundAt(get,i+.5,cell.y+1,k+.5);
     if(j==null||cell.y-j>2||j>cell.y&&get(cell.x,j+1,cell.z))continue;
     const key=id(i,j,k);if(seen.has(key))continue;
     seen.add(key);
     open.push({x:i,y:j,z:k,first:cell.first||{x:i+.5,z:k+.5,y:j}})
   }
 }
 return next
}
