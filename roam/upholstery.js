// The soft objects in the house are all sewn around a perimeter. Build
// the two faces and the rolled edge together so the piping casts a shadow.
const {PI,sin,cos,abs,exp,pow,max}=Math;
const round=(t,n)=>Math.sign(t)*pow(abs(t),n);

function cushion(T,throwPillow=false){
 const count=72,steps=throwPillow?30:24,vertices=[],colours=[],indices=[],coords=[];
 for(let j=0;j<=steps;j++){
   const a=PI*(j/steps-.5),u=sin(a),rim=cos(a),y=round(u,throwPillow?.67:.47);
   const edge=throwPillow?abs(u):abs(u)-.51;
   const seam=exp(-edge*edge*670),fold=exp(-edge*edge*93);
   const radius=pow(max(.0001,rim),throwPillow?.37:.24)+.016*seam-.009*fold;
   for(let i=0;i<count;i++){
     const t=i/count*2*PI,c=round(cos(t),.31),s=round(sin(t),.31);
     const crease=sin(29*t+u*1.7)+.65*sin(43*t-.75*u)+.47*cos(14*t+u);
     const crumple=(throwPillow?.018:.005)*(1-.7*abs(u))*crease;
     let width=radius+crumple,h=y;
     const corner=abs(c*s);
     if(throwPillow){
       width+=corner*.092*(1-u*u);
       h*=.95+(-.37*corner+.045*sin(5*t))*rim;
       h+=.058*abs(c)*sin(3*s)*(1-u*u)
     }else{
       h-=.055*max(0,u)*pow(rim,4)*(.45+.55*sin(3*t));
       h+=.018*rim*cos(3*t+.5*y);
       width+=.007*sin(t*7+u)*rim
     }
     vertices.push(.5*c*width,.5*h,.5*s*width);
     coords.push((c*width+.65*h)*2.4,(s*width+.35*h)*2.4);
     const shade=.91+.04*crease*rim-.12*fold+.24*seam-.16*max(0,-u);
     const stripe=throwPillow&&abs(c*width)>.55&&abs(c*width)<.76;
     colours.push(stripe?2.04:shade,stripe?1.66:shade,stripe?1.29:shade);
     if(j<steps){
       const k=j*count+i,n=j*count+(i+1)%count;
       indices.push(k,k+count,n,n,k+count,n+count)
     }
   }
   // Close each pole with a single ring of triangles.
   if(j===0||j===steps)for(let i=1;i<count-1;i++){
     const base=j*count;
     if(j)indices.push(base,base+i+1,base+i);
     else indices.push(base,base+i,base+i+1)
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
 geo.setIndex(indices);geo.computeVertexNormals();return geo
}

// A short drop at each end, extra cloth where it meets the seat, then a
// longer fall towards the floor. The stripes travel with the folds.
function throwOver(T){
 const across=38,along=68,pos=[],uv=[],idx=[],rgb=[];
 const drape=new T.CatmullRomCurve3([
   [-3.287,.864],[-3.269,1.209],[-3.154,1.315],[-2.954,1.285],[-2.853,.978],
   [-2.79,.715],[-2.718,.643],[-2.513,.636],[-2.252,.625],[-2.036,.607],
   [-2.006,.382],[-1.957,.147]
 ].map(([x,y])=>new T.Vector3(x,y,0)));
 const pts=drape.getSpacedPoints(along);
 for(let j=0;j<=along;j++){
   const v=j/along,tangent=drape.getTangentAt(v);
   for(let i=0;i<=across;i++){
     const u=i/across,p=pts[j],f=u*23+v*1.56;
     const fold=.021*sin(f)+.014*cos(1.51*f+sin(v*10))+.006*sin(51*u+2*v);
     const x=p.x-(fold+.041)*tangent.y,y=p.y+(fold+.041)*tangent.x;
     pos.push(x,y+v**9*(.016*sin(18*u)+.07*(u-.5)),.257+u*.669-.185*v+.057*sin(3*v));
     uv.push(u*3,v*9);
     const end=j===64||j===59||i===1||i===37,band=(j>59&&j<63)||j===54;
     rgb.push(...(end?[.53,.227,.081]:band?[.051,.126,.136]:[.793,.599,.369]));
     const k=j*(across+1)+i;
     if(i<across&&j<along)idx.push(k,k+across+1,k+1,k+1,k+across+1,k+across+2)
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(idx);geo.computeVertexNormals();return geo
}

export function readingSeat(T,part,texture){
 let seed=991;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const weave=texture(192,192,(g,w,h)=>{
   const image=g.createImageData(w,h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const at=(j*w+i)*4,over=((i>>2)+(j>>2))%2;
     const v=(over?i:j)%4,b=178+sin(v*.84)*31+random()*54+6*sin(i*.69);
     for(let c=0;c<3;c++)image.data[at+c]=b;
     image.data[at+3]=255
   }
   g.putImageData(image,0,0)
 });
 weave.wrapS=weave.wrapT=T.RepeatWrapping;
 const cloth=new T.MeshStandardMaterial({map:weave,roughness:.93,vertexColors:true,side:T.DoubleSide});
 const seat=cushion(T),pillow=cushion(T,true);
 for(const z of [-1.46,1.6])part(seat,0x9d3f25,-2.63,.61,z,1.29,.253,.68,PI/2,0,0,cloth);
 for(let j=0;j<3;j++){
   const z=-.87+j*.95;
   part(seat,0xcb6334,-2.55,.452,z,1.057,.348,.971,0,.007*(j-1),0,cloth);
   part(seat,0xa74427,-3.036,.865,z,.879,.33,.968,0,0,PI/2+.163,cloth)
 }
 part(pillow,0x54958a,-2.638,.912,1.004,.689,.323,.673,.12,-.215,PI/2+.35,cloth);
 part(pillow,0xe89b42,-2.679,.892,-1.058,.612,.336,.674,-.21,.085,PI/2+.23,cloth);
 part(throwOver(T),0xffffff,0,0,0,1,1,1,0,0,0,cloth)
}


// Draw the borders and centre on the same thread grid.
export function kilim(g,w,h){
 const rust='#9e3824',blue='#24363c',buff='#dfad6d',pale='#f4cc93',pine='#475854',red='#c15833';
 const patch=(x,y,r,b,c)=>{
   g.fillStyle=c;g.beginPath();g.moveTo(x-r,y);
   g.lineTo(x,y-b);g.lineTo(x+r,y);g.lineTo(x,y+b);g.closePath();g.fill()
 };
 g.fillStyle=rust;g.fillRect(0,0,w,h);
 function frame(d,t,c){
   g.lineWidth=t;g.strokeStyle=c;
   g.strokeRect(d,d,w-2*d,h-2*d)
 }
 frame(8,8,blue);frame(19,13,buff);frame(44,37,blue);frame(70,8,buff);frame(82,3,pale);
 for(let k=0;k<4;k++){
   const n=k%2?18:26,step=((k%2?h:w)-88)/n;
   for(let i=0;i<n;i++){
     const x=44+(i+.5)*step;
     patch(x,44,step*.53,16,i%2?buff:red);
     patch(x,44,9,11,i%2?rust:blue);
     g.fillStyle=pale;g.fillRect(x-2,42,4,4);
     for(const y of [17,70])for(const xx of [x-step*.25,x+step*.25])patch(xx,y,5,4,rust)
   }
   g.translate(k%2?h:w,0);g.rotate(PI/2)
 }
 for(let y=0;y<7;y++)for(let x=0;x<11;x++){
   const u=w/2+(x-5)*81,v=h/2+(y-3)*88;
   patch(u,v,32,37,red);patch(u,v,28,32,rust);patch(u,v,9,12,buff)
 }
 for(let i=0;i<3;i++){
   const x=w/2+(i-1)*248,y=h/2;
   patch(x,y,133,228,buff);patch(x,y,128,222,rust);patch(x,y,122,214,blue);
   patch(x,y,101,179,i===1?red:pine);patch(x,y,92,164,rust);
   for(let t=0;t<16;t++){
     const k=t*PI/8;
     patch(x+sin(k)*106,y+cos(k)*182,7,10,pale)
   }
   for(const n of [-1,1]){
     patch(x,y+n*101,20,37,buff);patch(x,y+n*101,11,18,blue);
     patch(x+n*61,y,16,33,pale)
   }
   patch(x,y,51,61,pale);patch(x,y,41,53,i===1?blue:pine);
   patch(x,y,27,35,red);patch(x,y,14,16,buff)
 }
 const pixels=g.getImageData(0,0,w,h),p=pixels.data;
 let seed=1775;
 for(let y=0,i=0;y<h;y++){
   const dent=sin(.95*y)+sin(.17*y);
   for(let x=0;x<w;x++,i+=4){
     seed=Math.imul(seed,1664525)+1013904223>>>0;
     const light=seed/4294967296,warp=(x&1)*9-(y&1)*14;
     const v=.85+.24*light+.06*dent+.11*(x/w);
     for(let k=0;k<3;k++)p[i+k]=p[i+k]*v+warp+(light-.34)*32
   }
 }
 g.putImageData(pixels,0,0)
}

// Transmitted light through a paper lantern. The support ribs follow the
// curved profile. Treat them as part of the shade, not opaque cylinders.
export function lantern(T,part,texture){
 const n=27,profile=[];
 for(let i=0;i<=n*3;i++){
   const t=i/(n*3),y=(t-.5)*2;
   const r=pow(1-y*y*.957,.437)*(.985+.017*sin(PI*(i%3)/3));
   profile.push(new T.Vector2(r,y))
 }
 const mesh=new T.LatheGeometry(profile,44);
 const skin=texture(256,512,(g,w,h)=>{
   const p=g.createLinearGradient(0,0,0,h);
   for(const [v,c] of [[0,'#975132'],[.18,'#e69e60'],[.38,'#ffda8b'],[.53,'#fff3c9'],[.78,'#fbc475'],[1,'#ae5a2e']])p.addColorStop(v,c);
   g.fillStyle=p;g.fillRect(0,0,w,h);
   g.fillStyle='#53210d68';
   for(let j=0;j<n;j++)g.fillRect(0,h*j/n,w,2.1);
   g.fillStyle='#63280b36';
   for(let j=0;j<6;j++)g.fillRect(w*j/6,0,1.23,h);
   for(let j=0;j<1150;j++){
     g.fillStyle=j%3?'#ffeebc18':'#592d1819';
     g.fillRect((j*173)%w,.5*h*(1+sin(j*3.77)),(j*7)%34,.9)
   }
 });
 const shade=new T.MeshBasicMaterial({map:skin});
 return (x,y,z,r)=>part(mesh,0xffffff,x,y,z,.365*r,.313*r,.365*r,0,0,0,shade)
}


// Vertical pleats loosen towards the hem. Use the height and weave of the
// same cloth for both lengths, with the gathered edge against the wall.
export function drapes(T,part,texture){
 const linen=texture(256,256,(g,w,h)=>{
   g.fillStyle='#eac8a0';g.fillRect(0,0,w,h);
   for(let j=0;j<w;j++){
     g.fillStyle=j%2?'#7e4a313b':'#fff2dc54';g.fillRect(j,0,1,h);
     g.fillStyle=j%3?'#522b2029':'#ffedc942';g.fillRect(0,j,w,1)
   }
 });
 linen.wrapS=linen.wrapT=T.RepeatWrapping;
 const cloth=new T.MeshStandardMaterial({map:linen,roughness:1,side:T.DoubleSide,vertexColors:true});
 const nx=96,ny=30,panel=new T.PlaneGeometry(1,1,nx,ny);
 const {position:p,uv}=panel.attributes,rgb=[];
 for(let j=0,i=0;j<=ny;j++)for(let k=0;k<=nx;k++,i++){
   const u=k/nx,v=j/ny;
   const a=2*PI*(7.5*u+.047*sin(7*u+v*2)+.061*v*sin(u*15-v));
   const x=-.46+u*(.894+.21*v+.07*sin(v*7));
   const y=4.082-v*(3.997+.025*sin(a)*v+.03*sin(u*8));
   const z=.103*cos(a)+.041*sin(1.91*a)*(.22+v)+.021*sin(v*5.4+u*16);
   p.setXYZ(i,x,y,z);
   uv.setXY(i,u*4,v*9);
   const q=(.72+.32*cos(a)+.07*sin(1.4*a))*(j===29||j===1?.73:1);
   rgb.push(q,q,q)
 }
 panel.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 panel.computeVertexNormals();
 for(let side of [-1,1])part(panel,0xf0cfaf,4.964*side,0,-4.344,1,1,1,0,side===1?PI:0,0,cloth)
}

export function houseplant(T,part){
 const geo=new T.PlaneGeometry(1,1,10,20);
 const {position:p}=geo.attributes,rgb=[];
 for(let i=0;i<p.count;i++){
   const u=2*p.getX(i),v=p.getY(i)+.5;
   const width=.014+(.73+.27*v)*sin(v*PI)**.77;
   const vein=abs(u)<.05;
   p.setXYZ(i,.185*u*width+.052*v*v,v-.32*v**4,.34*v*v+(.14*abs(u)**1.5+.018*sin(9*u+v*28))*width);
   const c=(.31+v*.81)*(vein?1.49:1+.09*sin(u*6+v*32));
   rgb.push(c*.88,c,c*.83)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.computeVertexNormals();
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.49,vertexColors:true});
 return (colour,x,y,z,h,tilt,a)=>part(geo,colour,x,y,z,h,h,h,tilt,a,0,mat)
}
