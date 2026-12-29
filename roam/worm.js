import {surfaceNormals} from './surfaceNormals.js';

// In the western flats a filter feeder swims through the loose sand.
// Every joint travels the same arc, measured along the spine in metres.
export function wildlife(T,scene,api,h,blocked,bed){
 const {PI,sin,cos,min,max,abs,hypot,floor,sqrt,exp}=Math,tau=2*PI;
 const clamp=x=>max(0,min(1,x)),V=(...p)=>new T.Vector3(...p);
 let seed=67073;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const animal=new T.Group(),head=new T.Group();
 animal.visible=false;scene.add(animal);animal.add(head);
 const count=48,step=1.39,tail=step*(count-1);
 // The crown opens as a muscular iris. A continuous skin runs from the
 // first vertebra, over the rim and all the way down the feeding canal.
 const ground=scene.children.find(m=>m.material?.uniforms?.hero);
 // As the head dives, the first visible collar changes. Keep its pigment
 // fixed to the original ring instead of restarting the texture at zero.
 const firstCollar={value:0};
 const armor=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});
 if(ground)armor.onBeforeCompile=shader=>{
   shader.uniforms.grit=ground.material.uniforms.map;
   shader.uniforms.firstCollar=firstCollar;
   shader.vertexShader='uniform float firstCollar;varying vec3 dermis;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      dermis=position;
      #ifdef USE_INSTANCING
        dermis.xy*=3.28;dermis.z-=(float(gl_InstanceID)+firstCollar)*1.39;
      #endif`);
   shader.fragmentShader='uniform sampler2D grit;varying vec3 dermis;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 coord=vec2(atan(dermis.y,dermis.x)*.31830989,dermis.z*.164+dermis.x*.045);
      vec3 n=texture2D(grit,coord).rgb;
      vec3 fleck=texture2D(grit,coord*vec2(1.43,3.51)+n.r*.09).rgb;
      float bark=smoothstep(.31,.96,n.g+.48*(fleck.r-.5));
      diffuseColor.rgb*=.12+n.r*.84+.36*fleck.r+bark*.53;
      float pits=texture2D(grit,dermis.xz*.38+dermis.y*.33).b;
      float folds=sin(174.*coord.x+fleck.r*4.+n.g*2.93);
      // Broad mineral striations continue over the much finer flexure folds.
      float crust=texture2D(grit,coord*vec2(2.,.093)+.028*n.r).r;
      diffuseColor.rgb*=mix(vec3(.63,.67,.71),vec3(1.46,1.38,1.14),smoothstep(.18,.83,crust));
      diffuseColor.rgb*=.99+.32*(pits-.5)+.115*folds*(1.-smoothstep(8.,48.,length(vViewPosition)));
      diffuseColor.rgb+=diffuseColor.rgb*vec3(.59,.49,.31)*smoothstep(.72,.95,n.b+.18*fleck.g);
   `);
 };
 function membrane(morph){
   const xyz=[],rest=[],colors=[],tri=[];
   const vert=(a,b,c,k)=>{
     xyz.push(...a);if(morph)rest.push(...b);
     tint.set(c).multiplyScalar(k);colors.push(tint.r,tint.g,tint.b);
     return xyz.length/3-1
   };
   const strip=(n,start,prev)=>{
     for(let j=0;j<n;j++){
       const i=(j+1)%n;
       tri.push(prev+j,prev+i,start+j,start+j,prev+i,start+i)
     }
   };
   return {vert,strip,finish(){
     const g=new T.BufferGeometry();
     g.setIndex(tri);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     if(morph){
       const closed=new T.Float32BufferAttribute(rest,3);g.setAttribute('position',closed);
       surfaceNormals(T,g);g.morphAttributes={position:[closed],normal:[g.attributes.normal]};
       g.deleteAttribute('normal')
     }
     g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));surfaceNormals(T,g);
     return g
   }}
 }
 const tint=new T.Color(),polar=(a,r,z)=>[cos(a)*r,sin(a)*r,z];
 const shell=membrane(false),segments=64;
 // Flexure folds under each overlapping ring of sediment-caked scales.
 const plates=[[-1.23,.95,0x19151a],[-1.12,1.029,0x674a37],[-1.03,1.067,0xb08a5d],
   [-.8,1.064,0x8d6746],[-.56,1.046,0x694537],[-.42,1.053,0x926948],[-.28,1.021,0x664333],
   [.123,.99,0x543932],[.29,.961,0x34272a],[.38,.968,0x55382f],[.72,.935,0x271d1e],[1.13,.89,0x19141c]];
 for(let i=0;i<plates.length;i++){
   const [z,r,c]=plates[i];
   for(let j=0;j<segments;j++){
     const a=j*tau/segments,ruff=.018*sin(a*9.+.67*z)+.015*cos(14*a)+.021*sin(a*4.+.87*z);
     const ridge=(1+sin(16*a+.21*z))*.5;
     const ring=.11*cos(a*5+z*.2)+.184*cos(a*2)-.08*sin(a*11);
     const p=polar(a,r*(1+ruff+ridge*.031),z+ring-ridge*(i<5?.145:.049));
     shell.vert(p,null,c,(.74+.39*ridge)*(.71+.42*random()))
   }
   if(i)shell.strip(segments,i*segments,(i-1)*segments)
 }
 const spine=new T.InstancedMesh(shell.finish(),armor,count);
 spine.frustumCulled=false;spine.castShadow=spine.receiveShadow=true;animal.add(spine);
 const scales=[];
 for(let i=0;i<count;i++){
   const u=i/(count-1);
   scales.push((1-.94*u**4.7)*(1+.073*sin(u*PI*1.21)+.014*cos(7.8*i)))
 }
 const skin=membrane(true);
 // Radius, depth and pigmentation along the head, then down into the dark.
 const profile=[
  [2.8,-1.6,0x231b1e],[3.14,-1.21,0x533729],[3.26,-1.19,0xb49368],
  [3.23,-.61,0x815b40],[3.13,-.38,0x402a25],[3.28,-.41,0x67432e],[3.42,-.36,0xb7946c],
  [3.36,.24,0x795743],[3.26,.62,0x4f372b],[3.39,.5,0x966e4b],[3.49,.66,0xb38e68],
  [3.42,1.05,0x815b3c],[3.39,1.34,0x392725],[3.55,1.31,0xcdad82],[3.51,1.67,0x896044],
  [3.43,2.04,0x6a4736],[3.37,2.18,0x312023],[3.46,2.11,0x896147],[3.54,2.27,0xc29869],
  [3.52,2.55,0x90694e],[3.47,2.9,0x74503e],[3.41,3.45,0x513836],
  [3.53,3.5,0x997353],[3.57,3.79,0x815c42],[3.56,4.27,0x906a4d],[3.54,4.64,0xb28a62],
  [3.5,4.76,0xdec091],[3.37,4.88,0xab805c],[3.27,4.87,0x825644],[3.2,4.72,0x3e2a28],
  [3.21,4.59,0x1b1016],[3.14,4.63,0x735345],[2.98,4.66,0xa37b5b],[2.91,4.49,0x6f3b2a],
  [2.91,4.25,0x1c0b13],[2.87,4.21,0x63372d],[2.64,4.28,0x85573f],[2.57,4.11,0x451a14],
  [2.55,3.95,0x1d1017],[2.43,3.92,0x6f3823],[2.35,4.01,0x70432e],[2.25,3.81,0x311316],
  [2.17,3.54,0x11060d],[1.97,3.61,0x4b281e],[1.79,3.43,0x361615],[1.55,3.18,0x160711],
  [1.39,3.03,0x311811],[1.28,2.89,0x0d0308],[1.03,2.74,0x140c0f],[.99,2.44,0x070207],
  [.42,1.81,0x030107],[0,1.68,0x030105]
 ];
 function crown(a,r,z,closed){
   const t=clamp((z-1.03)/3.84),pleat=powLobe(a+.11*t);
   const wrinkle=.024*sin(19*a+.5*z)+.016*cos(38*a-.89*z)+.015*cos(9*a+.3*z);
   const fold=cos(7*a-.38*z)+.48*sin(11*a+.39*z);
   const lip=t*(.072*cos(7*a-.9)+.091*sin(4*a+z*.38)+.182*pleat);
   let radius=r*(1+wrinkle+.022*fold+lip*(.3+.43*closed));
   radius*=1-.68*closed*t*t;
   return polar(a+.036*fold*t,radius,z+.114*fold+.081*sin(19*a)+t*t*(.43*pleat+.31*sin(4*a))+closed*.66*t)
 }
 function powLobe(a){return (1.-.5*Math.pow(1.+cos(7*a+.33*sin(3*a)),2))*.38}
 const sections=182;
 for(let i=0;i<profile.length;i++){
   const [r,z,c]=profile[i];
   for(let j=0;j<sections;j++){
     const a=j*tau/sections,shade=(.7+.48*random())*(.82+.23*sin(19*a+.5*z)+.15*cos(38*a-.89*z));
     skin.vert(crown(a,r,z,0),crown(a,r,z,1),c,shade)
   }
   if(i)skin.strip(sections,i*sections,(i-1)*sections)
 }
 // Hooked baleen grows in alternating whorls. Each filament bends inward,
 // with a lighter edge polished where the sand flows through.
 for(let row=0;row<7;row++){
   const [r,z]=profile[[32,36,40,43,44,46,48][row]],num=103-row*7;
   for(let j=0;j<num;j++){
     const a=(j+random()*.55)*tau/num,len=(.49+random()*.62)*(1-.084*row);
     const width=(.04+.031*random())*(1-.064*row);
     // All twelve vertices of this filament use the same two roots.
     const base=closed=>{
       const p=crown(a,r+.052,z,closed);
       return {r:hypot(p[0],p[1]),theta:Math.atan2(p[1],p[0]),z:p[2]}
     };
     const open=base(0),shut=base(1);
     let prev=0;
     for(let i=0;i<4;i++){
       const u=i/3,l=len*u,w=width*(1.02-u),tilt=(1-u*u);
       const shape=(k,closed)=>{
         const origin=closed?shut:open;
         const out=l*(.37+.41*tilt)+cos(k)*w;
         const inward=l*(.73+.1*u)+sin(k)*w;
         const skew=.041*u+.019*u*u;
         const R=origin.r-inward*(closed?.31:1);
         return polar(origin.theta+skew,R,origin.z+out)
       };
       let index;
       for(let n=0;n<3;n++){
         const k=tau*n/3;
         index=skin.vert(shape(k,0),shape(k,1),[0x522d1f,0xb48c58,0xfbe5bd,0xfff0cf][i],(.81+.16*cos(k))*(1-row*.128))
       }
       if(i)skin.strip(3,index-2,prev);prev=index-2
     }
   }
 }
 const iris=new T.Mesh(skin.finish(),armor);
 iris.castShadow=iris.receiveShadow=true;head.add(iris);
 // A front of suspended silt follows the impact. The bottom layer rolls
 // outward over the dunes. Wind shears the caps away from the denser core.
 function billows(uniforms){
   const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
   geo.instanceCount=56;
   const puffs=new T.InstancedBufferAttribute(new Float32Array(56*4),4);
   for(let i=0;i<56;i++){
     const a=2.4*i+random()*.49;
     puffs.setXYZW(i,cos(a),sin(a),random(),random())
   }
   geo.setAttribute('puff',puffs);
   const material=new T.ShaderMaterial({
     transparent:true,depthWrite:false,uniforms,
     vertexShader:`
       uniform float age,scale;
       attribute vec4 puff;
       varying vec2 q,offset;
       varying float fade,depth,sunward;
       void main(){
         float base=step(20.,float(gl_InstanceID));
         float t=age-puff.z*mix(2.5,.61,base);
         if(t<0.||t>5.1){gl_Position=vec4(2.,2.,2.,1.);return;}
         float life=t/5.1;
         vec2 dir=puff.xy;
         float size=(.55+pow(t,.58)*2.89)*(.79+.68*puff.w);
         float front=(2.45+mix(2.44,8.9,base)*log(1.+1.82*t))*(.85+.24*puff.z);
         vec2 xz=dir*front+vec2(-.66,.88)*t*(.7+1.26*puff.w);
         float lift=(1.-exp(-1.63*t))*mix(4.5+puff.w*3.62,puff.w*1.53,base);
         vec3 point=scale*vec3(xz.x,lift,xz.y);
         vec4 mv=modelViewMatrix*vec4(point,1.);
         q=position.xy;
         mv.xy+=q*vec2(size*1.34,size)*scale;
         gl_Position=projectionMatrix*mv;
         depth=-mv.z;
         sunward=.5+.5*dot(dir,vec2(-.47,-.88));
         offset=puff.zw*2.+vec2(.01,-.036)*t;
         fade=smoothstep(0.,.31,t)*(1.-smoothstep(.33,1.,life))*mix(.82,.67,base)*smoothstep(1.,7.,depth);
       }`,
     fragmentShader:`
       uniform float age;
       uniform sampler2D map;
       varying vec2 q,offset;
       varying float fade,depth,sunward;
       void main(){
         float d=dot(q,q);
         if(d>1.)discard;
         vec2 field=q*.115+offset;
         vec2 v=texture2D(map,field).rg;
         float detail=texture2D(map,field*2.84+v.x*.099+age*.013).r;
         float density=(v.x-.5)*1.06+(v.y-.5)*.158+(detail-.5)*.55;
         float edge=1.-smoothstep(.13,.91,d-density);
         float light=clamp(.36+q.y*.32+sunward*.34-density*.92,0.,1.);
         vec3 col=mix(vec3(.467,.246,.167),vec3(1.,.798,.513),light);
         col+=vec3(.219,.104,.042)*(1.-edge)*(.54+.46*sunward);
         col=mix(col,vec3(.91,.574,.324),smoothstep(7.,141.,depth)*.81);
         gl_FragColor=sRGBTransferEOTF(vec4(col,.81*fade*edge*clamp(.61+density*1.84,0.,1.)));
         #include <colorspace_fragment>
       }`
   });
   const cloud=new T.Mesh(geo,material);
   cloud.frustumCulled=false;animal.add(cloud);
   return cloud
 }
 // The vent opens when the nose breaks through. Count seconds from the
 // crossing, including the fraction of the first step after contact.
 function breach(index){
   const count=4320,drift=new Float32Array(count*3),start=new Float32Array(count*3);
   for(let i=0;i<count;i++){
     const a=tau*random(),r=2.1+random()*1.5,spread=1.9+random()*11;
     start.set([r*cos(a),random()*(i<2000?.72:3.38),r*sin(a)],i*3);
     drift.set([spread*cos(a),6+random()*17,spread*sin(a)],i*3)
   }
   const uniforms={age:{value:0},scale:{value:1},map:ground?.material.uniforms.map||{value:null}};
   const front=billows(uniforms);
   const dust=new T.BufferGeometry();dust.setAttribute('position',new T.BufferAttribute(start,3));dust.setAttribute('drift',new T.BufferAttribute(drift,3));
   const spray=new T.Points(dust,new T.ShaderMaterial({
     transparent:true,depthWrite:false,uniforms,
     vertexShader:`
       uniform float age,scale;attribute vec3 drift;
       varying float alpha,light;
       void main(){
         float t=age-position.y;
         if(t<0.||t>2.28){gl_Position=vec4(2.,2.,2.,1.);return;}
         vec3 p=vec3(position.x,.07+.19*fract(drift.y*2.4),position.z);
         p.xz+=drift.xz*(1.-exp(-t*1.53))*.93;
         p.xz+=vec2(-.47,.67)*t*t;
         p.y+=t*(drift.y-t*11.4)/scale;
         vec4 mv=modelViewMatrix*vec4(p*scale,1.);
         gl_Position=projectionMatrix*mv;
         alpha=(1.-smoothstep(.41,.19+drift.y/11.4,t))*smoothstep(1.,6.,-mv.z);
         light=.5+.5*sin(position.z*132.);
         gl_PointSize=clamp((24.+light*44.)*scale/max(1.,-mv.z),1.,5.8);
       }`,
     fragmentShader:`
       varying float alpha,light;
       void main(){
         float r=length(gl_PointCoord-.5);
         vec3 grain=mix(vec3(.481,.221,.132),vec3(1.,.79,.45),light);
         gl_FragColor=sRGBTransferEOTF(vec4(grain,.91*alpha*(1.-smoothstep(.16,.5,r))));
         #include <colorspace_fragment>
       }`
   }));
   spray.frustumCulled=false;animal.add(spray);
   let station=0,age=0,started=false;
   function place(point,at,size){
     station=at;started=false;age=0;
     spray.position.set(point.x,h(point.x,point.z),point.z);
     front.position.copy(spray.position);uniforms.scale.value=size
   }
   function show(seconds,lift=1){
     const scale=uniforms.scale.value;
     spray.visible=seconds>=0&&seconds<5.68;
     front.visible=seconds>=0&&seconds<7.61;uniforms.age.value=seconds;
     // A wider, lower berm remains after the narrow column subsides.
     const fade=lift*smooth(seconds/.29)*(1-smooth((seconds-2.15)/3.85));
     const width=scale*(7.9+min(4,max(0,seconds))*1.17);
     const {x,z}=spray.position;
     bed.set(index,x,z,fade*scale*2.57,width);
     bed.set(index+1,x,z,-fade*scale*3.69,width*.59)
   }
   function advance(old,s,dt){
     if(!started&&s>=station){
       started=true;age=s>old?dt*clamp((s-station)/(s-old)):0
     }else if(started)age+=dt;
     show(started?age:-1)
   }
   return {place,show,advance}
 }
 // Sand spills from creases in the moving hide. A small history of
 // body transforms lets a released grain keep its actual launch position
 // while the creature pulls clear. Each particle then falls independently.
 const grainCount=2592,flurry=new T.BufferGeometry();
 const streaks=new Float32Array(grainCount*3);
 for(let i=0;i<streaks.length;i++)streaks[i]=random();
 flurry.setAttribute('position',new T.BufferAttribute(streaks,3));
 const lines=48,sites=12,transforms=new Float32Array(lines*sites*16);
 const poses=new T.DataTexture(transforms,sites*4,lines,T.RGBAFormat,T.FloatType);
 const elapsed={value:0},size={value:1};
 const falling=new T.Points(flurry,new T.ShaderMaterial({
   uniforms:{poses:{value:poses},elapsed,size},depthWrite:false,transparent:true,
   vertexShader:`
    uniform sampler2D poses;
    uniform float elapsed,size;
    varying float light,alpha;
    void main(){
      float age=fract(position.y+elapsed/1.19)*1.19;
      int k=4*int(position.z*12.);
      // Address the birth frame directly. Rounding age and clock independently
      // makes a grain jump between two different launch positions.
      int j=int(floor((elapsed-age)*30.+.0001))%48;
      vec4 p=texelFetch(poses,ivec2(k+3,max(0,j)),0);
      if(age>elapsed||p.w==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec3 right=texelFetch(poses,ivec2(k,j),0).xyz;
      vec3 up=texelFetch(poses,ivec2(k+1,j),0).xyz;
      vec3 forward=texelFetch(poses,ivec2(k+2,j),0).xyz;
      float a=position.x*6.283;
      vec3 n=cos(a)*right+sin(a)*up;
      vec3 outflow=n*(1.05+age*.32+position.z*.12)+forward*(position.y*2.+age*2.5);
      outflow+=vec3(-.41,-11.4,1.)*age*age;
      vec4 mv=viewMatrix*vec4(p.xyz+outflow,1.);
      light=fract(position.z*137.);
      alpha=smoothstep(0.,.07,age)*(1.-smoothstep(.48,1.19,age))*smoothstep(1.,5.,-mv.z);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((17.+light*34.)*size/max(-mv.z,.1),1.,4.2);
    }`,
   fragmentShader:`
    varying float light,alpha;
    void main(){
      vec2 p=gl_PointCoord-.5;
      vec3 c=mix(vec3(.54,.242,.108),vec3(1.,.824,.51),light);
      gl_FragColor=sRGBTransferEOTF(vec4(c,alpha*(1.-smoothstep(.015,.25,dot(p,p)))*.84));
      #include <colorspace_fragment>
    }`
 }));
 falling.frustumCulled=false;animal.add(falling);
 let saved=-1;
 function cache(t){
   falling.visible=!api.reduced;
   if(!falling.visible)return;
   elapsed.value=t;
   if(saved<0)transforms.fill(0);
   const frame=max(0,floor(t*30));
   if(frame===saved)return;
   for(let at=saved<0?frame:max(frame-lines+1,saved+1);at<=frame;at++){
     const start=(at%lines)*sites*16;
     transforms.fill(0,start,start+sites*16);
     const src=spine.instanceMatrix.array;
     for(let i=0;i<sites&&i*2<spine.count;i++){
       const m=i*32,dst=start+i*16;
       for(let k=0;k<16;k++)transforms[dst+k]=src[m+k]
     }
   }
   saved=frame;poses.needsUpdate=true;size.value=scale
 }
 const up=breach(4),down=breach(6),path=Array.from({length:157},()=>V()),distances=new Float64Array(157),shelves=new Float64Array(157);
 const calledTurns=[0,.26,-.26,.51,-.51,.87,-.87,1.18,-1.18,1.52,-1.52,1.91,-1.91,2.38,-2.38,PI];
 const passTurns=[0,.26,-.26,.51,-.51,.87,-.87];
 const probeRuns=[-28,-23,-19,0,19,23,28];
 const probeSides=[-6,0,6];
 const strikeTurns=[0,.45,-.45,.9,-.9,1.4,-1.4,PI];
 const strikeHands=[1,-1];
 const point=V(),ahead=V(),f=V(),right=V(),top=V(),axis=V(0,1,0),basis=new T.Matrix4();
 const dummy=new T.Object3D(),last=V();
 let total=0,s=0,seconds=0,passing=false,active=false,seen=false,first=true,cool=0,scale=1,near=false,approach=0,fall=0;
 function launch(x,z,dx,dz,close){
   solid=0;
   scale=close?1.43:1.08;near=close;active=true;s=seconds=0;saved=-1;bed.clear();
   total=0;animal.visible=true;
   const base=h(x,z);
   // The pilot can come over a knife edge at speed. Carry the arch over
   // the high side too, leaving room for the skiff and the chase camera.
   let high=base;
   if(close)for(let d=-10;d<=10;d+=2)high=max(high,h(x-d*dz,z+d*dx));
   const peak=close?15.3+min(8,high-base):12.7;
   let buried=true;
   // A steep push out of the bed, a moment of hang and a long, low dive.
   // Measure the curved path once so vertebrae keep their separation.
   for(let j=0;j<=156;j++){
     const k=j/156,run=(k-.5)*52*scale,sway=-4.4*cos(k*PI*1.46)+1.8*sin(2*tau*k);
     const xx=x+run*dx-sway*dz,zz=z+run*dz+sway*dx;
     const arc=4*k*(1-k)*(1+.84*(.5-k))*.961;
     const shelf=h(xx,zz);
     const y=shelf-13+(peak+13)*arc+(base-shelf)*arc*arc*.71;
     shelves[j]=shelf;
     const p=path[j].set(xx,y,zz);
     if(j)total+=p.distanceTo(path[j-1]);
     distances[j]=total;
     const under=p.y<shelf;
     if(under!==buried){
       if(under){fall=total;down.place(p,total-1.8,scale)}
       else{approach=total;up.place(p,total-4,scale)}
     }
     buried=under
   }
   if(close&&api.audible)api.foley('burrow',.87)
 }
 function along(at,out,settle=0){
   at=clamp(at/total)*total;
   let i=max(0,min(155,floor(156*at/total)));
   while(i>0&&distances[i]>at)i--;
   while(i<155&&distances[i+1]<at)i++;
   const k=(at-distances[i])/(distances[i+1]-distances[i]);
   out.copy(path[i]).lerp(path[i+1],k);
   if(settle){
     const shelf=shelves[i]+(shelves[i+1]-shelves[i])*k;
     out.y-=max(0,out.y-shelf+2.94*scale)*settle
   }
   return out
 }
 const flats=p=>hypot(p.x+81,p.z+45);
 function crossing(player,angle,speed,called=false){
   const reach=called?30:min(86,56+speed*2.15);
   const turns=called?calledTurns:passTurns;
   for(let t0=0;t0<turns.length;t0++)for(let l0=0;l0<3;l0++){
     const turn=turns[t0],lead=l0===0?reach:l0===1?reach-5:reach+4;
     const ux=-sin(angle+turn),uz=-cos(angle+turn);
     const x=player.x+lead*ux,z=player.z+lead*uz;
     if(abs(x)>273||abs(z)>273||!called&&abs(x)<62&&z>-107&&z<64)continue;
     let hit=false;
     if(blocked)for(let p0=0;p0<probeRuns.length;p0++){
       const run=probeRuns[p0];
       if(blocked(x-run*uz,z+run*ux)){hit=true;break}
     }
     if(hit)continue;
     if(called&&blocked){
       // Include the width and the lateral swing of the emerging head.
       let clear=true;
       for(let d=-32;d<=32&&clear;d+=4){
         for(let s0=0;s0<probeSides.length;s0++){
           const side=probeSides[s0];
           if(blocked(x-d*uz+side*ux,z+d*ux+side*uz)){clear=false;break}
         }
       }
       if(!clear)continue
     }
     launch(x,z,-uz,ux,true);passing=!called;s=approach-(called?19:6);return
   }
   // Facing the walls of Red Steps leaves no clear run ahead. The open
   // channel just south of the flats always has room for the full arc.
   if(called){launch(-81,-26,1,0,true);s=approach-19;return}
   cool=1.1;near=true
 }
 // Reuse the rendered centres, including the settling tail. A flat obstacle
 // across the whole path would block the open space under the animal.
 const body=Array.from({length:count+2},()=>new T.Vector4());
 let solid=0;
 function settleWeight(i){return capture?0:smooth((i/(count-1)-.32)/.66)}
 function pose(t,openJaw){
   solid=0;
   iris.morphTargetInfluences[0]=1-openJaw*(.972+.028*cos(t*5.6));
   let shown=0;
   for(let i=0;i<count;i++){
     const at=s-i*step*scale;
     if(at<=0||at>=total-.02)continue;
     // Only the leading muscle groups can lift the full weight. The tail
     // ploughs through the bed, instead of hanging unsupported in the air.
     along(at,point,settleWeight(i));along(at+.65,ahead,settleWeight(i-.65/(step*scale)));
     f.subVectors(ahead,point).normalize();right.crossVectors(axis,f).normalize();top.crossVectors(f,right);
     basis.makeBasis(right,top,f);dummy.quaternion.setFromRotationMatrix(basis);
     dummy.rotateZ(.073*sin(i*.32-t*2.3));dummy.position.copy(point);
     if(!shown)firstCollar.value=i;
     const r=3.39*scale*scales[i]*(1+.014*cos(.51*i-t*3));
     dummy.scale.set(r,r,scale);
     body[solid++].set(point.x,point.y,point.z,1.055*r);
     if(!i){
       const size=scale*1.13;
       head.position.copy(point);head.quaternion.copy(dummy.quaternion);head.scale.setScalar(size);
       body[solid++].set(point.x+f.x*1.35*size,point.y+f.y*1.35*size,point.z+f.z*1.35*size,3.48*size);
       body[solid++].set(point.x+f.x*2.65*size,point.y+f.y*2.65*size,point.z+f.z*2.65*size,2.86*size)
     }
     dummy.updateMatrix();spine.setMatrixAt(shown,dummy.matrix);spine.setColorAt(shown++,tint.setScalar(.83+.1*sin(i*7.2)))
   }
   spine.count=shown;if(shown)spine.instanceColor.needsUpdate=true;
   head.visible=s>0&&s<total;spine.instanceMatrix.needsUpdate=true;
 }
 // Follow the nose while it is still under the sand. Push a bow wave
 // ahead of it and throw the displaced trough out to either side.
 function pressure(){
   along(s,point);along(s+.65,ahead);
   const x=point.x,z=point.z,gap=point.y-h(x,z);
   f.subVectors(ahead,point);f.y=0;f.normalize();
   const r=scale*3.39,drive=smooth((s+1)/6)*smooth((total-s)/7);
   const depth=drive*(1-smooth((abs(gap+r*.97)-r*.5)/(r*1.67)));
   const lift=r*depth*(api.reduced?.21:.52);
   bed.set(0,x+f.x*r,z+f.z*r,lift,2.5*r);
   bed.set(1,x-f.x*r,z-f.z*r,-lift*.72,2.23*r);
   bed.set(2,x-f.z*r,z+f.x*r,lift*.46,1.65*r);
   bed.set(3,x+f.z*r,z-f.x*r,lift*.46,1.65*r);
   const sun=max(0,gap)*.38;
   bed.shade.set(x+.51*sun,z+.86*sun,1/(2.45*r+sun)**2,
     .45*drive*smooth((gap+2*r)/(1.6*r))*(1-smooth((gap-r)/(2.9*r))))
 }
 const tremor=V();
 update.tremor=tremor;tremor.power=0;
 function roar(player,yaw,source){
   tremor.copy(source);tremor.power=1.4;
   if(!api.audible)return;
   const dx=source.x-player.x,dz=source.z-player.z,d=hypot(dx,dz);
   api.foley('breakSand',.45+.71*clamp(1-d/80),.81*(dx*cos(yaw)-dz*sin(yaw))/max(1,d))
 }
 // A second, tighter arc puts the tips of the jaws either side of the skiff.
 // The collars still follow their true travelled distance along the spine.
 const target=V(),eye=V(),from=V(),focus=V(),shot=V(),swing=V();
 const smooth=u=>(u=clamp(u),u*u*(3-2*u));
 let capture=false,age=0,hit=0,angle=0,side=1;
 function strike(player,yaw,camera){
   capture=true;age=s=0;saved=-1;bed.clear();scale=1.78;animal.visible=true;
   target.copy(player);from.copy(camera.position);
   camera.getWorldDirection(focus);
   // Choose a clear line for the animal and the camera, even in a trough.
   let best=Infinity;
   for(let t0=0;t0<strikeTurns.length;t0++)for(let h0=0;h0<2;h0++){
     const turn=strikeTurns[t0],hand=strikeHands[h0];
     const a=yaw+turn;
     let cost=abs(turn)*3;
     for(let d=-31;d<=14;d+=2){
       const b=d<0?a:a+.81*hand;
       const x=player.x+d*sin(b),z=player.z+d*cos(b);
       if(blocked?.(x,z))cost+=13;
       cost+=max(0,h(x,z)-target.y-abs(d)*.19)*(d>0?1:.22)
     }
     if(cost<best){angle=a;side=hand;best=cost}
   }
   const dx=sin(angle),dz=cos(angle),peak=14+min(5,max(0,h(target.x-17*dx,target.z-17*dz)-target.y)*.45);
   total=0;
   let entry=-1;
   for(let i=0;i<=156;i++){
     const run=(i-95)*.4,sway=2.1*sin(run*.21)*smooth((-run-7)/21);
     const y=target.y+.29+peak*(1-((run+16)/16)**2);
     const p=path[i].set(target.x+dx*run-dz*sway,y,target.z+dz*run+dx*sway);
     if(i)total+=p.distanceTo(path[i-1]);
     if(i===85)hit=total;
     distances[i]=total;
     if(entry<0&&p.y>=h(p.x,p.z))entry=i
   }
   // The head emerges later behind a high dune. Trigger the spray and
   // rumble at that crossing, even when the warning started on a slope.
   entry=max(0,entry);
   approach=max(.001,distances[entry]-3.4);
   up.place(path[entry],approach,api.reduced?.79:1.37);
   down.place(target,0,api.reduced?.74:1.59);
   if(api.audible)api.foley('burrow',1.16)
 }
 function eat(dt,t,player,yaw,camera){
   if(!capture)strike(player,yaw,camera);
   const prev=age,old=s;age+=dt;
   const u=age/2.04;
   s=hit*(u+.039*sin(tau*u));
   const gape=smooth((age-.31)/.93)*(1-smooth((age-1.96)/.24));
   pose(t,gape);cache(age);pressure();
   up.advance(old,s,dt);down.show(age-1.78,smooth((age-1.99)/.22));
   if(old<approach&&s>=approach)roar(player,yaw,point);
   if(prev<2.04&&age>=2.04)roar(player,yaw,target);
   // Sweep off-axis so the rider remains visible between the approaching jaws.
   // A fixed wide shot replaces the sweep and impact shake for reduced motion.
   const reduced=api.reduced||api.motion?.amount===0,portrait=camera.aspect<.9;
   const turn=reduced?.59:(portrait?.17:.23)+(portrait?.36:.85)*smooth((age-.31)/1.85);
   const a=angle+turn*side,r=(portrait?16.5:13.3)+(reduced?0:1.87*smooth((age-1.76)/.8));
   const shake=reduced||api.motion?.impacts===0?0:.16*exp(-abs(age-2.07)*5.66);
   eye.set(target.x+sin(a)*r,target.y+(reduced?3.3:2.05+2.2*smooth((age-1.38)/1.12)),target.z+cos(a)*r);
   for(let d=1;d<=r;d+=.75){
     const floor=h(target.x+sin(a)*d,target.z+cos(a)*d)+.44;
     eye.y=max(eye.y,target.y+.67+(floor-target.y-.67)*r/d)
   }
   eye.y=max(eye.y,h(eye.x,eye.z)+1.18)+shake*sin(t*56);
   const cut=reduced?1:smooth(age/.63);
   camera.position.copy(from).lerp(eye,cut);
   // Bisect the two sightlines so the head and rider share the vertical frame.
   swing.copy(target);swing.y+=.28;
   shot.copy(target).addScaledVector(f.set(sin(angle),0,cos(angle)),-(reduced?10:16-12*smooth((age-1.17)/1.09)));
   shot.y+=reduced?17:6+13*smooth((age-.12)/.94)-10*smooth((age-1.73)/.69);
   shot.sub(camera.position).normalize();swing.sub(camera.position).normalize();
   shot.add(swing).normalize().lerp(focus,1-cut).normalize();
   camera.lookAt(shot.add(camera.position));
   if(shake)camera.rotateZ(shake*.061*cos(t*45));
   const lens=portrait?68:reduced?63:59+5*smooth((age-.43)/.91);
   if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
   return age
 }
 function update(dt,t,player,yaw=0){
   tremor.power=max(0,tremor.power-dt*1.43);
   if(capture){
     bed.clear();capture=active=animal.visible=false;near=true;cool=6;first=false;
     last.copy(player)
   }
   if(api.cover){last.copy(player);return}
   const vx=player.x-last.x,vz=player.z-last.z,moved=hypot(vx,vz),speed=dt&&moved<2.5?moved/dt:0;
   last.copy(player);
   const open=player.x<-53||player.x>56||player.z<-91||player.z>54;
   const marked=flats(player)<42;
   if(active&&!near&&open&&(marked||s>total+10)){bed.clear();active=false;animal.visible=false}
   if(!active){
     cool=max(0,cool-dt);
     if(marked)return;
     if(first&&!open){launch(-36,-55,-.886,.464,false);s=approach-5}
     else if((!cool||!near)&&open&&speed>1.2){
       crossing(player,speed>.8?Math.atan2(-vx,-vz):yaw,speed);
       if(!active)return
     }else if(!cool&&!open&&speed<6){launch(-36,-55,-.886,.464,false)}
     else return;
     first=false
   }
   const old=s;seconds+=dt;
   const rise=clamp((s-approach)/(fall-approach));
   s+=dt*(api.reduced?12.4:17.1-5.7*sin(PI*rise)+1.7*rise);
   const openJaw=clamp((s-approach+5)*.122)*clamp((fall-s)*.114);
   pose(t,openJaw);cache(seconds);pressure();
   up.advance(old,s,dt);down.advance(old,s,dt);
   if(near&&old<approach&&s>=approach)roar(player,yaw,point);
   // Give the player the song when the breach reaches them. Leaving
   // the Flats before the dive should not erase a sound already heard.
   if(near&&!seen&&s>=approach&&s<fall+tail){
     if(hypot(point.x-player.x,point.z-player.z)<49){
       seen=true;
       if(!api.has?.('sand-song'))api.discover('sand-song','You heard the sand sing.')
     }
   }
   if(near&&old<fall&&s>=fall){along(fall,point);roar(player,yaw,point)}
   if(s>total+tail*scale+12){
      bed.clear();active=false;animal.visible=false;cool=near?5.6:11.7
   }
 }
 // Reserve the Flats for a deliberate call. The animal still surfaces
 // unprompted elsewhere, and either encounter can earn the sand song.
 // Test the skiff at both ducts and the seat, or the walker at hip and
 // shoulder height. Resolve only the horizontal part of each cross-section.
 update.separate=(p,y,yaw,ride,blockedAt)=>{
   if(!active||capture||!solid)return false;
   const ux=-sin(yaw),uz=-cos(yaw),size=ride?.97:.39;
   const startX=p.x,startZ=p.z;
   for(let pass=0;pass<5;pass++){
     let depth=.00001,nx=0,nz=0;
     for(let i=0;i<solid;i++){
       const b=body[i],r=b.w+size,x=p.x-b.x,z=p.z-b.z;
       if(abs(x)>r+1.1||abs(z)>r+1.1)continue;
       for(let j=ride?-1:0;j<=1;j++){
         const dx=x+(ride?ux*j*1.04:0),dz=z+(ride?uz*j*1.04:0);
         const dy=y+(ride?1.02:.45+j*.94)-b.y;
         if(dx*dx+dy*dy+dz*dz>=r*r)continue;
         const range=hypot(dx,dz),push=sqrt(r*r-dy*dy)-range;
         if(push<=depth)continue;
         depth=push;nx=range?dx/range:-ux;nz=range?dz/range:-uz
       }
     }
     if(!nx&&!nz)break;
     const x=p.x+nx*depth,z=p.z+nz*depth;
     if(!blockedAt(x,p.z))p.x=x;
     if(!blockedAt(p.x,z))p.z=z
   }
   return startX!==p.x||startZ!==p.z
 };
 update.occludes=(x,y,z)=>{
   if(!active||capture)return false;
   for(let i=0;i<solid;i++){
     const b=body[i],dx=x-b.x,dy=y-b.y,dz=z-b.z,r=b.w+.2;
     if(dx*dx+dy*dy+dz*dz<r*r)return true
   }
   return false
 };
 update.canCall=player=>flats(player)<24&&!active;
 update.summon=(player,yaw)=>{
   if(active)return;
   first=false;crossing(player,yaw,0,true)
 };
 update.reset=()=>{
   tremor.power=0;passing=false;near=capture;cool=capture?6:0;first=!capture;
   active=capture=animal.visible=false;bed.clear()
 };
 // The ground may force the run away from the direction of the call.
 // Lead the head slightly and hold on the crest as it dives.
 update.breach=(out,amount)=>{
   if(!active||capture||!near)return false;
   // A fixed portrait frame needs more space on the takeoff side.
   const centre=approach+(fall-approach)*(amount?.5:.355);
   along(centre+amount*(max(approach,min(centre+6,s+4))-centre),out);
   return true
 };
 // Follow the rising shoulder for an unsolicited crossing only. The
 // player keeps steering the original course even while looking up.
 update.sighting=(out,manual)=>{
   if(manual)passing=false;
   if(!passing||!near||!active||capture||s>fall+5)return false;
   along(min(s,.47*approach+.53*fall),out);
   return true
 };
 update.figure=animal;
 update.eat=eat;
 return update
}
