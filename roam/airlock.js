import {steps,well} from './terrain.js';
const {abs,min,max,sin,cos,exp}=Math;

// Both airlocks face their own courtyard. Signed depth is positive inside.
// Leave a boot's width on the room side of the frame and breaker panel.
export function entrance(x,z,margin=0){
 const site=x<0?steps:well;
 const depth=site===steps?site.z-z:z-site.z;
 return depth>=-.12-margin&&depth<5.3+margin&&abs(x-site.x)<2.79+margin?site:null
}

export function lockWall(x,z){
 const site=entrance(x,z);
 return site!==null&&(abs(x-site.x)>2.02||abs(z-site.z)>4.19)
}

function driftWidth(deep,s,j){
 return (deep?.92:.49)*max(0,1-j/27)*(.7+.27*sin(j*.55+s)+.098*cos(j*4.9))
}
function driftRise(j,i){
 const toe=max(0,min(1,j*.44))*(1-j/28);
 return -.014+toe*(1-i*i)*(.102+.048*cos(j*.48))
}

// The local X axis reverses in Saltwell. The deeper bank is always on
// the west rail. Sample its profile for both boot height and sound.
function bed(x,u,d,site){
 const rail=abs(u-2.13)<.087&&d>.212&&d<4.625;
 const height=rail?.05:.017;
 if(u<1.38||d>3.98)return height;
 const deep=x<site.x,j=(d+.31)/.165;
 const direction=site===steps?1:-1;
 const width=driftWidth(deep,deep?-direction:direction,j);
 const i=abs(2.386-u)/width;
 return i<1?max(height,driftRise(j,i)):height
}

export function bootHeight(x,z,ground){
 const site=entrance(x,z);
 if(!site)return ground;
 const u=abs(x-site.x),d=site===steps?site.z-z:z-site.z;
 if(u>2.45||d<0||d>4.75)return ground;
 return max(ground,site.y+bed(x,u,d,site))
}

export function underfoot(x,z){
 const site=entrance(x,z);
 if(!site)return 'sand';
 const u=abs(x-site.x),d=site===steps?site.z-z:z-site.z;
 if(u>2.45||d<0||d>4.75)return 'sand';
 const y=bed(x,u,d,site);
 return y===.05?'grate':y===.017?'stone':'sand'
}

// The two braces slope down towards the walls. A person has to clear
// them when jumping and the camera has to clear them when tilted down.
export function headroom(x,z){
 const site=entrance(x,z,3.8);
 if(!site)return Infinity;
 const u=min(2.08,abs(x-site.x)),outside=site===steps?z-site.z:site.z-z;
 return site.y+3.32-max(0,u-1.16)*1.12+max(0,outside-.16)*1.75
}

// Pull in before the eye crosses the frame. Ease out when it clears a
// post. At the panel we may only have a few centimetres behind the head.
export function lockCamera(){
 let length=Infinity;
 return function reach(x,z,y,pitch,yaw,range,blocked,dt,occludes){
   const site=entrance(x,z,range);
   // The exposed cliffs have the same hard limit as a doorway. Only
   // the narrow frames need the finer search and the ceiling check.
   const stride=site?.147:.31;
   const dx=sin(yaw),dz=cos(yaw);
   const rise=-sin(pitch);
   const hit=d=>{
     const a=x+d*dx,b=z+d*dz;
     return blocked(a,b)||(site?y+rise*d>=headroom(a,b):occludes?.(a,y+rise*d,b))
   };
   let limit=range;
   for(let d=stride;d<range+stride;d+=stride){
     if(!hit(d))continue;
     let near=d-stride,far=d;
     for(let j=0;j<5;j++){
       const mid=(near+far)/2;
       if(hit(mid))far=mid;else near=mid
     }
     limit=max(0,near-.064);
     break
   }
   length=!dt||length>limit?limit:length+(limit-length)*(1-exp(-dt*8));
   return min(range,length)
 }
}

// Project a minimum camera height back along the line from the traveller.
// A person can be between that point and the lens without touching either.
export function clearView(x,z,ground,eye,yaw,range,surface,shoulder){
 const dx=sin(yaw),dz=cos(yaw),a=x+dx*range,b=z+dz*range;
 let floor=max(surface(a,b)+1.18,shoulder(a,b));
 const low=ground+.68;
 for(let d=.72;d<range;d+=.5){
   const u=x+dx*d,v=z+dz*d,scale=range/d;
   floor=max(floor,low+(surface(u,v)+.36-low)*scale,eye+(shoulder(u,v,true)-eye)*scale)
 }
 return floor
}

// Quarry cuts have a broken arris. Duplicate vertices along that edge so
// the worn bevel catches light without turning the whole slab into a dome.
function courses(T,variant){
 const positions=[],colours=[],indices=[];
 function vertex(x,y,z,c){
   positions.push(x,y,z);colours.push(c,c,c)
 }
 const r=.028+variant*.011,X=.483,Z=.291;
 const ring=[[-X,-Z+r],[-X,Z-r],[-X+r,Z],[X-r*2,Z],[X,Z-r],[X,-Z+r],[X-r,-Z],[-X+r,-Z]];
 const inset=ring.map(([x,z],i)=>{
   const chip=.014+.008*sin(i*3.78+variant)+(i===variant?.041:0);
   return [x*(1-chip/.483),.017,z*(1-chip/.291)]
 });
 for(let i=0;i<8;i++){
   vertex(...inset[i],1);
   if(i>1)indices.push(0,i-1,i)
 }
 for(let i=0;i<8;i++){
   const j=(i+1)%8,a=ring[i],b=ring[j];
   const side=([x,z],h)=>[x,h,z];
   for(const [u,v,w,x,top,base] of [
     [inset[i],side(a,-.001),side(b,-.001),inset[j],1.23,.81],
     [side(a,-.001),side(a,-.182),side(b,-.182),side(b,-.001),.76,.3]
   ]){
     const n=positions.length/3;
     vertex(...u,top);vertex(...v,base);vertex(...w,base);vertex(...x,top);
     indices.push(n,n+1,n+2,n,n+2,n+3)
   }
 }
 const tile=new T.BufferGeometry();
 tile.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 tile.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 tile.setIndex(indices);
 return tile
}

export function laySill(T,rock,metal,iron,bronze,east){
 const tiles=[0,1,2,3].map(i=>courses(T,i));
 // A bed of dry mortar remains visible through the joints.
 rock.box(0x493730,0,-.092,-2.388,4.905,.166,4.765);
 for(let row=0;row<8;row++){
   const z=-.305-row*.593;
   for(let k=0;k<5;k++){
     const x=(k-2)*.984;
     const tint=[0x926951,0x89604c,0x7e5545,0x8c6248,0x805945][(3*row+k*7)%5];
     rock.part(tiles[(row*3+k)%4],tint,x,0,z,1,1,1,0,0,(row+k)%2*Math.PI);
     if(!row)metal.box(bronze,x,.016,z+.235,.89,.006,.022)
   }
 }
 for(const tile of tiles)tile.dispose();
 for(const s of [-1,1]){
   metal.box(iron,s*2.13,.026,-2.42,.115,.022,4.39);
   metal.box(bronze,s*2.13,.041,-2.42,.03,.019,4.39);
   for(let k=0;k<9;k++){
     const z=-.29-.52*k;
     metal.box(iron,s*2.15,.026,z,.23,.018,.143);
     metal.pot(0x987053,s*2.082,.036,z,.019,.009,.019)
   }
   // The same crosswind fills opposite tracks in the two courts.
   const deep=east?s>0:s<0;
   function sand(j,i){
     const z=.31-j*.165;
     const width=driftWidth(deep,s,j);
     const x=s*(2.386-i*width);
     const y=driftRise(j,i);
     return [x,y,z+sin(j*1.39+i)*.058]
   }
   for(let j=0;j<26;j++)for(let k=0;k<4;k++){
     const a=k*.25,b=a+.25;
     const patch=[sand(j,a),sand(j+1,a),sand(j+1,b),sand(j,b)];
     rock.sheet(s<0?patch.reverse():patch,[0xb5885a,0xbf9368,0xbd9168,0xa37851][k])
   }
 }
}
