// Build one indexed mesh for a piece of street furniture or a stretch
// of architecture. Colours are sRGB. The extra byte marks glass or light.
export const lamp=0x1000000,glass=0x2000000;
const {PI,sin,cos,hypot}=Math;
export function masonry(T,parent,mat){
 const p=[],n=[],rgb=[],indices=[],tone=new Map();
 // The stone shader can read the original sRGB bytes. Shop coordinates
 // need more range, so keep half precision on batches that include them.
 const compact=mat?.userData?.byteDye;
 let coords=false;
 const coord=compact?x=>x:T.DataUtils.toHalfFloat;
 let tx=0,ty=0,tz=0,c=1,s=0;
 function at(x,y,z,a=0){
   tx=x;ty=y;tz=z;c=cos(a);s=sin(a)
 }
 function face(a,b,d,e,ink){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
   const u=d[0]-a[0],v=d[1]-a[1],w=d[2]-a[2];
   const l=y*w-z*v,m=z*u-x*w,h=x*v-y*u,k=1/(Math.sqrt(l*l+m*m+h*h)||1);
   const X=(l*c+h*s)*k,Y=m*k,Z=(h*c-l*s)*k;
   let col=tone.get(ink);
   if(!col&&compact){
     tone.set(ink,col=[(ink>>>16)&255,(ink>>>8)&255,ink&255,128+(ink>>>24)])
   }
   if(!col){
     const t=new T.Color(ink&0xffffff);
     tone.set(ink,col=[t.r,t.g,t.b,ink>>>24].map(T.DataUtils.toHalfFloat))
   }
   const i=p.length/3;
   for(const q of e?[a,b,d,e]:[a,b,d]){
     p.push(tx+q[0]*c+q[2]*s,ty+q[1],tz+q[2]*c-q[0]*s);
     n.push(Math.round(X*127),Math.round(Y*127),Math.round(Z*127));rgb.push(...col)
   }
   indices.push(i,i+1,i+2);
   if(e)indices.push(i,i+2,i+3)
 }
 // Store a shop-local coordinate on each pane. Independent panes in a
 // row then reveal the same room, including the two side walls.
 // A square casting, with the local coordinates packed into the same
 // attribute as the shop window recesses. No extra vertex buffer.
 function grate(x,y,z,r){
   coords=true;
   face([x-r,y,z+r],[x+r,y,z+r],[x+r,y,z-r],[x-r,y,z-r],0x2e000000);
   for(let i=0;i<4;i++){
     const k=rgb.length-16+i*4;
     rgb[k]=coord(i===0||i===3?-1:1);
     rgb[k+1]=coord(i<2?1:-1);
     rgb[k+3]=coord(46)
   }
 }
 function window(a,b,bottom,top,z,width,cell){
   face([a,bottom,z],[b,bottom,z],[b,top,z],[a,top,z],0);
   coords=true;
   for(let i=0;i<4;i++){
     const k=rgb.length-16+i*4;
     rgb[k]=coord(i===0||i===3?a:b);
     rgb[k+1]=coord(width);
     rgb[k+2]=0;
     rgb[k+3]=coord(5+cell)
   }
 }
 function box(x,y,z,w,h,b,ink,angle=0){
   const r=w*.5,t=b*.5,k=h*.5,f=cos(angle),g=sin(angle);
   function q(i,j,m){return [x+i*r*f+m*t*g,y+j*k,z+m*t*f-i*r*g]}
   const a=q(-1,-1,1),u=q(1,-1,1),v=q(1,1,1),d=q(-1,1,1);
   const e=q(-1,-1,-1),w0=q(1,-1,-1),w1=q(1,1,-1),h0=q(-1,1,-1);
   face(a,u,v,d,ink);face(w0,e,h0,w1,ink);
   face(d,v,w1,h0,ink);face(e,w0,u,a,ink);
   face(u,w0,w1,v,ink);face(e,a,d,h0,ink)
 }
 function bar(x,y,z,u,v,w,r,ink,steps=6,end=r,caps=true){
   const dx=u-x,dy=v-y,dz=w-z,dist=hypot(dx,dy,dz);
   if(dist<.00001)return;
   const L=hypot(dx,dz),a=L?dz/L:1,b=L?-dx/L:0;
   const A=dy*b/dist,B=(dz*a-dx*b)/dist,D=-dy*a/dist;
   let U,V;
   for(let i=0;i<=steps;i++){
     const t=PI*2*i/steps,j=cos(t),l=sin(t),f=a*j+A*l,g=B*l,h=b*j+D*l;
     const P=[x+r*f,y+r*g,z+r*h],Q=[u+end*f,v+end*g,w+end*h];
     if(i){
       face(U,P,Q,V,ink);
       if(caps){
         face(U,[x,y,z],P,null,ink);face(V,Q,[u,v,w],null,ink)
       }
     }
     U=P;V=Q
   }
 }
 // Profile pairs run from the base towards the crown.
 function turn(x,y,z,profile,ink,steps=12,stretch=1,phi=0){
   let prev;
   for(let i=0;i<=steps;i++){
     const t=phi+2*PI*i/steps,F=sin(t),D=cos(t)*stretch;
     const ring=profile.map(([v,r])=>[x+F*r,y+v,z+D*r]);
     if(i)for(let j=1;j<ring.length;j++){
       const col=profile[j][2]??ink;
       if(!profile[j-1][1])face(prev[j-1],ring[j],prev[j],null,col);
       else face(prev[j-1],ring[j-1],ring[j],profile[j][1]?prev[j]:null,col)
     }
     prev=ring
   }
 }
 function finish(cast=true){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('normal',new T.Int8BufferAttribute(n,3,true));
   if(compact&&coords)for(let i=0;i<rgb.length;i++)rgb[i]=T.DataUtils.toHalfFloat(rgb[i]);
   geo.setAttribute('dye',compact&&!coords?new T.Uint8BufferAttribute(rgb,4):new T.Float16BufferAttribute(rgb,4));
   geo.setIndex(indices);geo.computeBoundingSphere();
   const root=new T.Mesh(geo,mat);root.receiveShadow=true;root.castShadow=cast;
   parent.add(root);return root
 }
 return {at,face,box,bar,turn,grate,window,finish}
}

// Signs have real space behind them. The alpha cutout keeps the lettering
// sharp at oblique angles without a transparent bounding rectangle.
const editions=new WeakMap();
export function sign(T,room,x,y,z,w,h,yaw,paint,width=512,key){
 // Share matching prints only inside this visit. Releasing the district
 // can dispose its material without invalidating a later crossing.
 function place(mesh){
   mesh.position.set(x,y,z);mesh.rotation.set(0,yaw,0);room.add(mesh);return mesh
 }
 if(key){
   if(!editions.has(room))editions.set(room,new Map());
   const print=editions.get(room).get(key);
   if(print)return place(print.clone())
 }
 const rawH=Math.max(16,Math.round(width*h/w));
 let host=room;
 while(host&&!host.isScene)host=host.parent;
 const compact=!!(host?.userData?.touchAuto||host?.userData?.lowPower);
 const scale=compact&&width>=128?.62:1;
 const canvas=document.createElement('canvas');
 canvas.width=Math.max(16,Math.round(width*scale));
 canvas.height=Math.max(16,Math.round(rawH*scale));
 const ctx=canvas.getContext('2d');
 if(scale!==1){ctx.save?.();ctx.scale?.(scale,scale)}
 paint(ctx,width,rawH);
 if(scale!==1)ctx.restore?.();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.userData.logicalWidth=width;map.userData.logicalHeight=rawH;
 map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map,alphaTest:.4});
 const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
 if(key)editions.get(room).set(key,mesh);
 return place(mesh)
}
