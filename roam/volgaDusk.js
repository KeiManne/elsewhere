// Between the glass lift and Keith's dusk photograph. All offices share
// the same draw. Floor, bay and building numbers fix the lights in place.
export function roofline(T,room,reduced){
 const p=[],uv=[],id=[],index=[];
 function face(a,b,y,top,number,style=0){
   const i=p.length/3;
   const w=Math.hypot(a[0]-b[0],a[1]-b[1]);
   const columns=Math.round(w/(.067+.006*(number%4))),rows=(top-y)/.115;
   for(const [x,z,v,u,t] of [[...a,y,0,0],[...b,y,columns,0],[...b,top,columns,rows],[...a,top,0,rows]]){
     p.push(x,v,z);uv.push(u,t);id.push(number,style,top,columns)
   }
   index.push(i,i+1,i+2,i,i+2,i+3)
 }
 let seed=619;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function tower(x,z,w,d,y,h,n,angle=0,c=.027){
   const a=Math.sin(angle),b=Math.cos(angle);
   const orbit=[[-1,1-c],[-1+c,1],[1-c,1],[1,1-c],[1,-1+c],[1-c,-1],[-1+c,-1],[-1,-1+c]]
     .map(([u,v])=>[x+w*(b*u*.5)+d*a*v*.5,z+d*b*v*.5-w*a*u*.5]);
   for(let i=0;i<8;i++)face(orbit[i],orbit[(i+1)%8],y,h,n,i%2?0:1);
   const j=p.length/3;
   for(const [x,z] of orbit){
     p.push(x,h,z);uv.push(0,0);id.push(n,2,h,1)
   }
   for(let i=1;i<7;i++)index.push(j,j+i,j+i+1)
 }
 let n=0;
 // The low pier and the two staggered banks frame the opening over the water.
 for(const [z,count] of [[-19.83,29],[-17.05,19],[-13.65,14],[-10.4,12]]){
   const pitch=(z< -16?31:24)/count;
   for(let i=0;i<count;i++){
     const x=(i+.19+rand()*.27-.5*count)*pitch,w=pitch*(.43+rand()*.46);
     const low=(z>-12?1.52:0)+Math.max(0,1-Math.abs(x-z*.29)/2.68);
     const top=.16+rand()*(z<-16?2.22:1.58)-low;
     const angle=.061+rand()*.51;
     tower(x,z,w,w*.86,-6,top,++n,angle);
     tower(x,z,w*.42,w*.39,top,top+.05+rand()*.21,n,angle)
   }
 }
 for(const [x,z,w,h,angle] of [[-9.18,-16.45,1.39,4.45,.317],[-7.933,-17.89,1,3.28,.19],
     [-1.11,-15.1,1.92,3.41,.502],[.451,-15.43,.814,2.48,.24],[2.313,-17.72,.99,4.19,-.46],
     [4.05,-16.716,1.77,5.39,-.46],[5.29,-14.417,.91,3.27,.083],[8.12,-13.01,1.92,3.79,.18]]){
   tower(x,z,w,w*.87,-5,h,++n,angle,.11);
   tower(x,z,w*.79,w*.74,h,h+.18,n,angle,.09);
   tower(x,z,w*.57,w*.48,h+.18,h+.24,n,angle,.11);
   if(w>1)tower(x,z,.031,.031,h+.24,h+.75,n,angle)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('office',new T.Float32BufferAttribute(id,4));g.setIndex(index);
 const time={value:0};
 const glass=new T.ShaderMaterial({
   uniforms:{clock:time},toneMapped:false,
   vertexShader:`
     attribute vec4 office;
     varying vec4 block;
     varying vec3 point;
     varying vec2 pane;
     void main(){
       point=position;block=office;pane=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform float clock;
     varying vec4 block;
     varying vec3 point;
     varying vec2 pane;
     float hash(vec2 p){
       vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
       k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);
     }
     void main(){
       vec3 N=normalize(cross(dFdx(point),dFdy(point)));
       vec3 view=normalize(cameraPosition-point);
       float bar=hash(vec2(block.x,0.));
       float floorIndex=floor(pane.y);
       float glass=hash(floor(pane)+block.x);
       vec2 edge=abs(fract(pane)-.5);
       vec2 blur=clamp(fwidth(pane)*.58,vec2(.019),vec2(.414));
       vec2 inside=1.-smoothstep(vec2(.423,.29)-blur,vec2(.423,.29)+blur,edge);
       float bay=inside.x*inside.y*(1.-step(.5,block.y));
       float ledge=1.-smoothstep(.016,.042,abs(block.z-point.y-.047));
       float floorLight=hash(vec2(floorIndex+block.x,block.x));
       float blinds=smoothstep(.67,.76,glass*.64+.36*floorLight);
       float lamp=blinds*bay*(.156+floorLight*.37);
       vec3 v=reflect(-view,N);
       float rim=pow(max(0.,dot(v,normalize(vec3(-.41,.09,-1.)))),10.);
       float amber=pow(max(0.,dot(N,normalize(vec3(-.84,.13,-.53)))),3.);
       vec3 base=mix(vec3(.003,.004,.007),vec3(.029,.014,.018),bar)+vec3(.011,.013,.016)*N.z;
       base+=bay*(.33+.89*glass)*vec3(.008,.013,.022);
       base+=vec3(1.,.31,.07)*(.19*amber+.36*rim)*(.32+bay*(.28+glass));
       base+=mix(vec3(1.,.55,.198),vec3(.39,.68,1.),step(.68,bar))*lamp;
       base+=ledge*vec3(.073,.039,.021);
       if(block.z>2.7&&block.w<1.5&&block.y<1.5){
         base+=vec3(1.7,.026,.004)*ledge*step(.65,sin(clock*3.4+block.x));
       }
       float air=smoothstep(8.,24.,-point.z);
       vec3 ray=normalize(vec3(-7.5,3.56,-22.)-cameraPosition);
       float halo=pow(max(0.,dot(-view,ray)),40.);
       base=mix(base,vec3(.369,.172,.135),.19*air);
       base+=vec3(1.,.442,.166)*halo*air*.59;
       gl_FragColor=vec4(base,1.);
       #include <colorspace_fragment>
     }`
 });
 const city=new T.Mesh(g,glass);room.add(city);
 return t=>{if(!reduced)time.value=t}
}
