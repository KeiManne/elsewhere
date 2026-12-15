// Metres in Afterglow's local frame. The stairs run along the back wall,
// below the adjacent shop and back under the till.
const {min,max,hypot,cos,sin,PI}=Math;
export const top=.029,riser=.19,tread=.254,steps=21,start=.81;
export const floor=top-riser*steps;
const radius=.59,arc=radius*PI/2,first=1.66,last=first+arc+5.78;
const apron=last+arc+4.52;
export const length=apron+arc;

export function stairs(d){
 d=min(length,max(0,d));
 let x,z,yaw;
 if(d<first){
   x=0;z=-3.75-d;yaw=0
 }else if(d<first+arc){
   yaw=-(d-first)/radius;
   x=radius*(1-cos(yaw));z=-5.41+radius*sin(yaw)
 }else if(d<last){
   x=radius+d-first-arc;z=-6;yaw=-PI/2
 }else if(d<last+arc){
   yaw=-PI/2-(d-last)/radius;
   x=6.37-radius*cos(yaw);z=-5.41+radius*sin(yaw)
 }else if(d<apron){
   x=6.96;z=-5.41+d-last-arc;yaw=-PI
 }else{
   const turn=(d-apron)/radius;
   x=6.37+radius*cos(turn);z=-.89+radius*sin(turn);yaw=-PI-turn
 }
 const step=min(steps,max(0,(x-start)/tread));
 return {x,y:top-step*riser,z,yaw,step}
}

// Use the same edge for an actor, the camera, and the visible worktop.
export const tables=[[-2.38,-2.44,4.85,1.33],[-1.96,2.13,4.33,1.44],[3.924,2.93,2.16,1.36]];
export const packers=[[-3,-3.585,PI,-4.915,-4.27],[-1.256,3.329,0,-3.93,3.576],[3.443,3.986,0,4.99,4.17]];
export const racks=[[-6.04,-.51,.99,8.47],[.33,4.34,7.41,.84],[7.35,2.33,.84,4.61]];
export const consignment={x:-4.77,z:.05};
export const island=[consignment.x,consignment.z,1.3,1.16];
const solid=[...tables,...racks,island];
export function clear(x,z,r=.34){
 if(x< -6.51+r||x>7.86-r||z< -4.94+r||z>4.84-r)return false;
 for(const [a,b,w,l] of solid){
   const dx=max(0,Math.abs(x-a)-.5*w),dz=max(0,Math.abs(z-b)-.5*l);
   if(dx*dx+dz*dz<r*r)return false
 }
 return true
}

export function walk(person,x,z){
 if(clear(person.x+x,person.z))person.x+=x;
 if(clear(person.x,person.z+z))person.z+=z
}

export function approach(person,x,z,distance){
 const a=x-person.x,b=z-person.z,u=min(1,distance/max(.001,hypot(a,b)));
 walk(person,a*u,b*u);
 return hypot(person.x-x,person.z-z)
}

// The staff use the aisles, including the narrow gaps behind the two
// packing benches. A straight line through a table can't make contact.
export function passage(a,b,r=.34){
 const x=b.x-a.x,z=b.z-a.z,n=Math.ceil(hypot(x,z)/.168);
 for(let i=1;i<n;i++)if(!clear(a.x+x*i/n,a.z+z*i/n,r))return false;
 return true
}
const distance=(a,b)=>hypot(b.x-a.x,b.z-a.z);
const corners=[];
for(const [x,z,w,l] of [...tables,island]){
 for(const i of [-1,1])for(const j of [-1,1]){
   const a=x+i*(w*.5+.413),b=z+j*(l*.5+.413);
   if(clear(a,b))corners.push({x:a,z:b})
 }
}
const routes=corners.map(a=>corners.map(b=>passage(a,b)?distance(a,b):Infinity));
for(let k=0;k<corners.length;k++)for(const row of routes)for(let i=0;i<corners.length;i++)
 row[i]=min(row[i],row[k]+routes[k][i]);

export function waypoint(a,b){
 if(passage(a,b))return b;
 let best=Infinity,step;
 for(const [i,c] of corners.entries()){
   if(distance(a,c)<.045||!passage(a,c))continue;
   for(const [j,d] of corners.entries()){
     const cost=distance(a,c)+routes[i][j]+distance(b,d);
     if(cost<best&&passage(d,b)){step=c;best=cost}
   }
 }
 return step||b
}
