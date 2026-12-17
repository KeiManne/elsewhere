// The scene builder and production/chiefs-light.cjs share these metres,
// vertex indices and atlas boundaries. Flat faces get a rectangular chart.
// A turned surface samples light at the vertices, before rasterisation.
export const width=1664,height=1184;
export const finish={wood:1,bar:2,brass:3,steel:4,leather:5,paint:6,bottle:7,shine:8,lamp:9,screen:10,sleeve:11,print:12,copper:13,bulb:14,cloth:15,record:16,plaster:17,porcelain:18,lens:19};
const {PI,max,hypot,ceil}=Math;
const axes=[[2,1],[0,2],[0,1]];
const roomSize={width,height};
export function clubParts(T,{width,height}=roomSize){
 const tiles=[],batches=new Map(),colour=new T.Color(),pose=new T.Object3D(),V=T.Vector3;
 const norm=new T.Matrix3(),pt=new V(),up=new V();
 const block=new T.BoxGeometry(),front=new T.PlaneGeometry(),ball=new T.SphereGeometry(1,16,10);
 const shapes=new Map();
 function cached(key,make){
   let geo=shapes.get(key);if(!geo){geo=make();shapes.set(key,geo)}return geo
 }
 let zone='hall';
 function batch(which){zone=which}
 function add(g,x,y,z,w,h,d,tint,style=finish.paint,rx=0,ry=0,rz=0,chart,uv){
   let b=batches.get(zone);
   if(!b){b={p:[],n:[],c:[],t:[],idx:[]};batches.set(zone,b)}
   const origin=b.p.length/3;
   pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');
   pose.updateMatrix();norm.getNormalMatrix(pose.matrix);
   colour.set(tint).convertLinearToSRGB();
   const r=Math.round(255*colour.r),s=Math.round(255*colour.g),q=Math.round(255*colour.b);
   const a=g.attributes;
   for(let i=0;i<a.position.count;i++){
     pt.fromBufferAttribute(a.position,i).applyMatrix4(pose.matrix);
     up.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize();
     b.p.push(pt.x,pt.y,pt.z);b.n.push(Math.round(up.x*32767),Math.round(up.y*32767),Math.round(up.z*32767));
     b.c.push(r,s,q,style);
     let u=a.uv.getX(i),v=a.uv.getY(i);
     if(uv){u=uv[0]+u*uv[2];v=uv[1]+v*uv[3]}
     b.t.push(Math.round(u*65535),Math.round(v*65535))
   }
   const ix=g.index?.array;
   for(let i=0;i<(ix?.length??a.position.count);i++)b.idx.push(origin+(ix?ix[i]:i));
   // For each face in Three's order +X -X +Y -Y +Z -Z, the first
   // vertex is top left. The other two corners give the chart axes.
   if(chart){
     const dims=[w,h,d];
     for(const [face,density] of chart){
       const [a,c]=axes[face>>1];
       tiles.push({b,i:origin+(g===front?0:4*face),w:max(3,ceil(density*dims[a])),h:max(3,ceil(density*dims[c]))})
     }
   }
 }
 const box=(x,y,z,w,h,d,tint,style,chart,ry=0,rz=0,rx=0)=>add(block,x,y,z,w,h,d,tint,style,rx,ry,rz,chart);
 const card=(x,y,z,w,h,tint,style,ry=0,rx=0,rz=0,uv,density)=>add(front,x,y,z,w,h,1,tint,style,rx,ry,rz,density?[[4,density]]:null,uv);
 function turn(x,y,z,profile,tint,style,sides=32,rx=0,ry=0,rz=0,uv,arc=2*PI){
   const g=cached([profile,sides,arc].join('/'),()=>new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),sides,-arc/2,arc));
   add(g,x,y,z,1,1,1,tint,style,rx,ry,rz,null,uv)
 }
 function cyl(x,y,z,r,h,tint,style,sides=22,rx=0,rz=0){
   const g=cached('c'+sides,()=>new T.CylinderGeometry(1,1,1,sides));
   add(g,x,y,z,r,h,r,tint,style,rx,0,rz)
 }
 // A fan uses one centre point. Interpolating its light to the rim would
 // project long triangular shadows from every cup on the table.
 function disc(x,y,z,r,tint,style,density){
   const shape=cached('disc',()=>new T.CircleGeometry(1,72));
   add(shape,x,y,z,r,r,1,tint,style,-PI/2);
   const b=batches.get(zone),count=shape.attributes.position.count;
   const side=ceil(2*r*density);
   tiles.push({b,i:b.p.length/3-count,w:side,h:side,circle:{r,count}})
 }
 function ring(x,y,z,r,t,tint,style,sides=32,rx=PI/2,ry=0,arc=2*PI){
   const g=cached([r,t,sides,arc].join('t'),()=>new T.TorusGeometry(r,t,6,sides,arc));
   add(g,x,y,z,1,1,1,tint,style,rx,ry)
 }
 const oval=(x,y,z,w,h,d,c,style,rz=0,ry=0)=>add(ball,x,y,z,w,h,d,c,style,0,ry,rz);
 function rod(x,y,z,X,Y,Z,r,tint,style,sides=10){
   const g=cached('r'+sides,()=>new T.CylinderGeometry(1,1,1,sides,1,true));
   const len=hypot(X-x,Y-y,Z-z);
   add(g,(x+X)/2,(y+Y)/2,(z+Z)/2,r,len,r,tint,style,Math.acos((Y-y)/len),Math.atan2(X-x,Z-z))
 }
 function finishRoom(visit){
   for(const b of batches.values())b.uv=new Uint16Array(b.p.length/3*2);
   tiles.sort((a,b)=>b.h-a.h||b.w-a.w);
   const spare=[];
   let next=0;
   function link(b,i,x,y){
     b.uv[i*2]=Math.round(x*65535/width);b.uv[i*2+1]=Math.round((1-y/height)*65535)
   }
   for(const {b,i,w,h,circle} of tiles){
     const wide=w+4,deep=h+4;
     let j=spare.findIndex(block=>wide<=block.w&&deep<=block.h);
     if(j<0){j=spare.push({x:0,y:next,w:width,h:deep})-1;next+=deep}
     const slot=spare[j],x=slot.x+2,y=slot.y+2;
     slot.x+=wide;slot.w-=wide;
     if(slot.h-deep>=10)spare.push({x:x-2,y:y-2+deep,w:wide,h:slot.h-deep});
     if(circle){
       for(let j=i;j<i+circle.count;j++)link(b,j,x+w*b.t[2*j]/65535,y+h*(1-b.t[2*j+1]/65535))
     }else{
       link(b,i,x,y);link(b,i+1,x+w,y);link(b,i+2,x,y+h);link(b,i+3,x+w,y+h)
     }
     if(visit)visit(b,i,y*width+x,w,h,circle)
   }
   let px=next*width;
   const pieces=[];
   for(const [name,b] of batches){
     for(let i=0;i<b.p.length/3;i++){
       if(b.uv[i*2])continue;
       b.c[i*4+3]+=128; // Vertex light, not a continuous chart.
       link(b,i,px%width+.5,Math.floor(px/width)+.5);
       if(visit)visit(b,i,px);
       px++
     }
     const g=new T.BufferGeometry();
     for(const [key,array,n] of [['position',new Float32Array(b.p),3],['normal',new Int16Array(b.n),3],['ink',new Uint8Array(b.c),4],['uv',new Uint16Array(b.t),2],['lampUV',b.uv,2]]){
       g.setAttribute(key,new T.BufferAttribute(array,n,key!=='position'))
     }
     g.setIndex(b.idx);pieces.push({name,g})
   }
   if(px>width*height)throw Error('Chiefs needs '+ceil(px/width)+' of '+height+' rows, '+next+' for panels');
   return {pieces,rows:ceil(px/width),surfaces:tiles.length}
 }
 return {batch,box,add,card,turn,cyl,disc,ring,oval,rod,finishRoom}
}

// One world-space lighting field for all the joinery and small props.
// A curve samples it at the vertex. Large flat faces use the full lightmap.
export const varyings=`
 varying vec3 p,n,pigment,bounce;
 varying vec2 paper,chart;
 varying float mat;
 uniform sampler2D atlas;
 uniform float lit;
 vec3 irradiance(vec2 coord){
   vec3 power=texture2D(atlas,coord).rgb;
   return power*power*5.;
 }
`;
export const vertexShader=varyings+`
 attribute vec2 lampUV;
 attribute vec4 ink;
 void main(){
   p=position;
   n=normal;
   float index=floor(ink.a*255.+.5);
   mat=mod(index,128.);
   pigment=pow(ink.rgb,vec3(2.2));
   paper=uv;
   chart=lampUV;
   bounce=index>=128.?irradiance(lampUV):vec3(-1.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }
`;
