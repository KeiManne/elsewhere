import {blocks,pavements,plazas} from './midtown.js';

const {min,max,hypot,abs}=Math;
// The renderer, radar, collision and reflection pass use the same rings.
function outline(raw,offset=0){
 let x=0,z=0,x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 const points=[];
 for(let i=offset;i<raw.length;i+=2){
   x+=raw[i];z+=raw[i+1];
   x0=min(x,x0);x1=max(x,x1);z0=min(z,z0);z1=max(z,z1);
   points.push([x*.1,z*.1])
 }
 return {x0:x0*.1,x1:x1*.1,z0:z0*.1,z1:z1*.1,points}
}
export function footprint(shape,x,z,r=0){
 if(x<shape.x0-r||x>shape.x1+r||z<shape.z0-r||z>shape.z1+r)return false;
 const v=shape.points;
 let inside=false;
 for(let i=0,j=v.length-1;i<v.length;j=i++){
   const a=v[j][0],b=v[j][1],c=v[i][0],d=v[i][1];
   if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
   if(r>0){
     const u=c-a,w=d-b;
     const f=min(1,max(0,((x-a)*u+(z-b)*w)/max(1e-7,u*u+w*w)));
     if((x-a-u*f)**2+(z-b-w*f)**2<r*r)return true
   }
 }
 return inside
}

export const subway={x:35.53,z:216.76,width:4.48,run:5.43,length:8.75,depth:2.616,count:16};
export const stair={toe:-126.87,back:-144.17,right:-14.08,left:-24.52,splay:.24,count:27,height:4.903};
export const bottom=x=>stair.left-stair.splay*(stair.toe-x);
export const climb=z=>min(1,max(0,(stair.toe-z)/(stair.toe-stair.back)));
export const stops=[
 {x:subway.x,z:subway.z,name:'42nd Street',icon:'city'},
 {x:16,z:182,name:'One Times Square',icon:'city'},
 {x:11,z:119,name:'Broadway Plaza',icon:'city'},
 {x:-18,z:-30,name:'Marquis',icon:'city'},
 {x:-20.8,z:-129.5,name:'Red steps',icon:'city'}
];
export function timesStreet(){
 const towers=blocks.map(row=>({...outline(row,2),bin:row[0],h:row[1]*.1}));
 const islands=pavements.map(p=>outline(p)),squares=plazas.map(p=>outline(p));
 const walls=towers.filter(v=>v.z1>=-192&&v.z0<=260&&v.x1>=-104&&v.x0<=124);
 const fixed=[];
 const under=(x,z,r=0)=>islands.some(v=>footprint(v,x,z,r));
 function ground(x,z){
   if(z>=subway.z&&z<=subway.z+subway.length&&abs(x-subway.x)<subway.width/2)return -subway.depth*min(1,(z-subway.z)/subway.run);
   if(z<stair.toe&&z>=stair.back&&x>=bottom(z)&&x<=stair.right)return climb(z)*stair.height;
   if(under(x,z))return 0;
   return under(x,z,.117)?-.061:-.131
 }
 // Movement uses a ramp to avoid snapping the view. Each boot resolves
 // to the flat top of the same tread that duffy.js draws.
 function sole(x,z){
   if(z<stair.toe&&z>=stair.back&&x>=bottom(z)&&x<=stair.right)
     return min(stair.count,1+Math.floor(climb(z)*stair.count))*stair.height/stair.count;
   return ground(x,z)
 }
 function blocked(x,z,rayHeight){
   if(z< -178||z>252||x< -87||x>103)return true;
   if(z<stair.toe-.42&&z>stair.back-.34&&x>=bottom(z)-.38&&x<stair.right+.38&&
     (z<stair.back+.926||x<bottom(z)+.48||x>stair.right-.48))return true;
   for(const o of fixed){
     if(abs(z-o.z)>=o.d||abs(x-o.x)>=o.w)continue;
     if(typeof rayHeight==='number'?o.person||rayHeight>=o.height:o.person?.down?.fatal)continue;
     if(!o.r||hypot(x-o.x,z-o.z)<o.r)return true
   }
   return walls.some(v=>footprint(v,x,z,.36))
 }
 function box(x,z,w,d,height=Infinity){fixed.push({x,z,w:w/2+.292,d:d/2+.292,height})}
 function post(x,z,r,person){r+=.28;fixed.push({x,z,w:r,d:r,r,person,height:Infinity})}
 return {towers,islands,squares,walls,ground,sole,blocked,under,post,box}
}

// Static panels from the survey share a single draw per material. 'tag'
// carries the finish and span so grout, stone joints and glazing stay in metres.
export function panels(T){
 const coords=[],normals=[],tags=[],uv=[],index=[];
 function quad(vertices,n,tag,w=1,h=1,offset=0,upper=offset+w){
   const base=coords.length/3;
   for(const p of vertices){coords.push(...p);normals.push(...n);tags.push(...tag)}
   uv.push(offset,0,upper,0,upper,h,offset,h);
   index.push(base,base+1,base+2,base,base+2,base+3)
 }
 function run(x,z,a,b,y,top,tag,offset=0){
   const d=hypot(x-a,z-b);if(d<.002)return;
   quad([[x,y,z],[a,y,b],[a,top,b],[x,top,z]],[(z-b)/d,0,(a-x)/d],tag,d,top-y,offset)
 }
 function cap(v,y,tag){
   const base=coords.length/3;
   for(const [x,z] of v){
     coords.push(x,y,z);normals.push(0,1,0);tags.push(...tag);uv.push(x,z)
   }
   for(const [a,b,c] of T.ShapeUtils.triangulateShape(v.map(([x,z])=>new T.Vector2(x,z)),[]))index.push(base+a,base+c,base+b)
 }
 function rim(v,y,top,tag,opening=-1){
   const ccw=v.reduce((a,[x,z],i)=>a+x*v[(i+1)%v.length][1]-z*v[(i+1)%v.length][0],0)>0;
   for(let i=0;i<v.length;i++){
     if(i===opening)continue;
     const a=v[i],b=v[(i+1)%v.length];
     run(...(ccw?b:a),...(ccw?a:b),y,top,tag)
   }
 }
 function draw(parent,material){
   const g=new T.BufferGeometry();
   for(const [name,data,n] of [['position',coords,3],['normal',normals,3],['uv',uv,2],['tag',tags,4]])g.setAttribute(name,new T.Float32BufferAttribute(data,n));
   g.setIndex(index);
   const mesh=new T.Mesh(g,material);parent.add(mesh);return mesh
 }
 return {quad,run,cap,rim,draw}
}

// The survey's building and edge numbers, in walking order from 42nd.
// Offsets count window bays from the left as seen from the pavement.
// Leave the big video boards and the entrance to the box office clear.
export const lyrebird={bin:1022610,edge:0,start:3};
const bills=[
 [1085682,6,3,2,'MIDNIGHT MARKET',1],
 [1022581,0,0,2,'NIGHT MAIL',0],
 [1024686,24,0,2,'ALBA',2],
 [lyrebird.bin,lyrebird.edge,lyrebird.start,2,'THE LYREBIRD',0],
 [1024706,0,1,2,'SOUTH BEACH',2],
 [1024706,0,6,2,'AFTERGLOW',1],
 [1022624,1,2,2,'ARCADIA',0],
 [1024714,19,3,2,'WEST 44',2],
 [1076844,1,4,2,'SEVENTH',1],
 [1024727,6,0,1,'MARQUIS',2],
 [1083727,2,0,2,'BLUE HOUR',1],
 [1085493,8,0,2,'THE LAST TRAIN',0]
];
export function awning(bin,edge,x,z,nx,nz,width,span){
 const out=[];
 for(const [tower,wall,start,count,name,style] of bills){
   if(tower!==bin||wall!==edge)continue;
   const a=start*span+.178,b=Math.min(width-.178,(start+count)*span-.178);
   if(b-a<4)continue;
   const middle=(a+b)*.5;
   out.push({x:x+nz*middle,z:z-nx*middle,nx,nz,half:(b-a)*.5,depth:[2.646,1.942,2.173][style],name,style})
 }
 return out
}
// A follow camera can rise past the lintel when the player looks down.
// The thin struts descend only at the very ends, close to the wall.
export function roofHit(roof,x,y,z,pad=.134){
 if(!roof||y<2.69-pad||y>4.61+pad)return false;
 const dx=x-roof.x,dz=z-roof.z;
 const u=Math.abs(dx*roof.nz-dz*roof.nx);
 const v=dx*roof.nx+dz*roof.nz;
 if(v< -pad||v>roof.depth+pad||u>roof.half+pad)return false;
 return y>=3.49-pad||(u>roof.half-.15-pad&&y>=2.69+.92*Math.max(0,v-pad-.23)/roof.depth-pad)
}
// The hand follows the closing ribs. On the way out, raise the shaft
// before letting the cloth out. Look a stride ahead of the drip line.
export function umbrella(n,roof,dt){
 let dry=false;
 if(roof){
   const a=n.x-roof.x,b=n.z-roof.z;
   const along=a*roof.nz-b*roof.nx;
   const forward=Math.sin(n.yaw)*-roof.nz+Math.cos(n.yaw)*roof.nx;
   const deep=a*roof.nx+b*roof.nz;
   dry=deep>0&&deep<roof.depth-.14&&Math.abs(along)<roof.half-.51&&Math.abs(along+forward*(.77+n.speed*.76))<roof.half
 }
 const f=Math.max(0,Math.min(1,(n.dry||0)+(dry?1:-1)*dt*1.16));
 n.dry=f;
 const rib=Math.min(1,f*1.65),tuck=Math.max(0,(f-.54)/.46);
 n.reef=rib*rib*(3-2*rib);
 n.tuck=tuck*tuck*(3-2*tuck)
}
// Fade from the open avenue to the shorter, duller sound under a marquee.
export function shelter(roof,x,z){
 if(!roof)return 0;
 const dx=x-roof.x,dz=z-roof.z;
 const side=roof.half-Math.abs(dx*roof.nz-dz*roof.nx);
 const depth=roof.depth-(dx*roof.nx+dz*roof.nz);
 return Math.max(0,Math.min(1,side+.28,(depth+.21)*1.52))
}
export function nearestAwning(rows,x,z){
 let near=null,best=144;
 for(const roof of rows){
   const dx=x-roof.x,dz=z-roof.z;
   const u=Math.max(0,Math.abs(dx*roof.nz-dz*roof.nx)-roof.half);
   const v=dx*roof.nx+dz*roof.nz-roof.depth;
   const d=u*u+v*v;
   if(d<best){near=roof;best=d}
 }
 return near
}
