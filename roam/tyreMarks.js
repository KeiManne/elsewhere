// Two fixed pools follow the contact patches. Once a segment is laid down,
// its endpoints stay in the district even if the car changes direction.
export function tyreMarks(T,scene,shade,pools){
 const {abs,min,max,hypot}=Math;
 const now={value:0},slots=384,drops=288;
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 geo.instanceCount=slots;
 function inst(name){
   const attr=new T.InstancedBufferAttribute(new Float32Array(slots*4),4);
   attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(name,attr);
   return attr
 }
 const line=inst('line'),rubber=inst('rubber');
 const marks=new T.Mesh(geo,new T.ShaderMaterial({
   uniforms:{now},transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
   blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.ZeroFactor,
   blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
   vertexShader:`
     attribute vec4 line,rubber;
     uniform float now;
     varying vec4 trace;
     varying vec2 road;
     void main(){
       float life=rubber.w==1.||rubber.w>=3.?23.:rubber.w==2.?3.75:12.;
       float age=now-rubber.x;
       if(rubber.y<=0.||age>life){gl_Position=vec4(2.,2.,2.,1.);return;}
       vec2 span=line.zw-line.xy;
       vec2 tangent=normalize(span);
       road=mix(line.xy,line.zw,uv.y)+tangent*position.y*.017+vec2(tangent.y,-tangent.x)*position.x*.298;
       float lengthwise=rubber.z+length(span)*uv.y;
       trace=vec4(uv.x,rubber.w>=3.?uv.y:lengthwise,rubber.y*(1.-smoothstep(.64,1.,age/life)),rubber.w);
       gl_Position=projectionMatrix*viewMatrix*vec4(road.x,.006,road.y,1.);
     }`,
   fragmentShader:`
     varying vec4 trace;
     varying vec2 road;
     void main(){
       float x=abs(trace.x-.5);
       float tooth=sin(54.*trace.y+15.*x);
       float edge=1.-smoothstep(.286,.414,x+tooth*.013);
       float noise=fract(52.982*fract(dot(floor(road*353.),vec2(.06711,.00584))));
       float detail=1.-smoothstep(.012,.051,fwidth(trace.y));
       float rib=1.-smoothstep(.007,.021,abs(fract(trace.x*5.)-.5)*.19);
       float tread=detail*(rib*.57+.328*smoothstep(.46,.73,tooth));
       if(trace.w>=3.){
         // Rounded heel, instep and ball of the shoe. Left and right
         // insteps face each other, with herringbone grooves in the tread.
         float y=trace.y-.5;
         float u=(trace.x-.5)*(trace.w==3.?1.:-1.);
         float waist=smoothstep(-.42,-.128,y)*(1.-smoothstep(-.128,.08,y));
         float heel=length(vec2(u*1.33,(y+.303)*1.9))-.269;
         float ball=length(vec2(u*1.03,(y-.246)*1.36))-.276;
         float arch=abs(u+.036*waist)-.23+.068*waist;
         float shoe=min(min(heel,ball),max(arch,abs(y+.021)-.298));
         float aa=max(.009,fwidth(shoe)*.62);
         float sole=1.-smoothstep(-aa,aa,shoe+(noise-.5)*.025);
         float v=fract(trace.y*10.+x*1.44);
         float cut=detail*(1.-smoothstep(.042,.153,abs(v-.49)));
         float hollow=sole*(.285+.104*noise-.161*cut+.167*smoothstep(-.052,-.021,shoe));
         float lip=1.-smoothstep(.01,.045+aa,abs(shoe-.03));
         gl_FragColor=vec4(vec3(1.)-trace.z*((hollow-.063*lip)*vec3(1.,1.1,1.21)),1.);
         return;
       }
       float mark=trace.z*edge*(.862+.251*noise);
       float shade=trace.w==1.?.46-.368*tread:trace.w==2.?.345-.174*tread:.68-.092*rib;
       vec3 dye=trace.w==2.?vec3(1.14,1.,.76):vec3(1.);
       gl_FragColor=vec4(1.-mark*dye*shade,1.);
     }`
 }));
 marks.frustumCulled=false;marks.renderOrder=1;scene.add(marks);
 const spray=new T.BufferGeometry();
 function cloud(name){
   const attr=new T.BufferAttribute(new Float32Array(drops*3),3);
   attr.setUsage(T.DynamicDrawUsage);spray.setAttribute(name,attr);
   return attr
 }
 const points=cloud('position'),speed=cloud('speed'),born=cloud('born');
 const dust=new T.Points(spray,new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{now,sunlight:{value:shade}},
   vertexShader:`
     attribute vec3 speed,born;
     uniform float now;
     uniform sampler2D sunlight;
     varying vec4 tint;
     varying vec2 veil;
     void main(){
       float age=now-born.x;
       float smoke=step(born.y,-.5);
       float wet=max(0.,born.y);
       float mist=max(smoke,(1.-wet)*step(.79,born.z));
       float life=mix(.78,1.24,mist)-wet*.316;
       if(born.z<=0.||age>life){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
       vec3 delta=speed*age;
       delta.xz*=1.-.44*age;
       delta.y-=mix(4.905,smoke>0.?-.35:.99,mist)*age*age;
       delta.y*=1.-.44*mist;
       vec3 p=position+delta;
       vec4 camera=viewMatrix*vec4(p,1.);
       float distance=max(1.,-camera.z);
       float size=mix(8.4+age*21.,63.+age*494.,mist);
       veil=vec2(born.z*53.471,mist);
       gl_Position=projectionMatrix*camera;
       gl_PointSize=min(144.,size*(.73+.5*born.z)*projectionMatrix[1][1]/distance);
       float a=(1.-smoothstep(life*.23,life,age))*smoothstep(.002,.094,p.y);
       float sun=texture2D(sunlight,(p.xz-vec2(-55.,-84.))/vec2(132.,156.)).r;
       vec3 colour=mix(mix(vec3(.583,.35,.173),vec3(1.,.931,.798),wet),vec3(.88,.84,.81),smoke);
       colour*=mix(vec3(.264,.305,.367),vec3(1.11,.925,.811),sun);
       tint=vec4(colour,a*mix(.706,smoke>0.?.195:.142,mist));
     }`,
   fragmentShader:`
     varying vec4 tint;
     varying vec2 veil;
     float speck(vec2 cell){
       return fract(52.982*fract(dot(cell,vec2(.06711,.00584))));
     }
     float cloud(vec2 uv){
       vec2 f=fract(uv),i=floor(uv);f=f*f*(3.-2.*f);
       return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);
     }
     void main(){
       vec2 r=2.*gl_PointCoord-1.;
       float q=max(0.,1.-dot(r,r));
       if(veil.y>.5){
         q*=.273+1.23*cloud(r*3.4+veil.x)+.471*cloud(r*10.2-veil.x);
       }
       gl_FragColor=vec4(tint.rgb,tint.a*q);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 dust.frustumCulled=false;dust.renderOrder=3;scene.add(dust);
 const ends=[{},{}];
 let cursor=0,slot=0,expires=-1,clear=-1,source,seed=187;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function print(x,z,yaw,side,force,reduced){
   const stamp=now.value,a=yaw-.103*side,s=Math.sin(a),c=Math.cos(a);
   line.setXYZW(cursor,x+s*.181,z+c*.181,x-s*.181,z-c*.181);
   rubber.setXYZW(cursor,stamp,min(1,.44+.603*force),0,side>0?3:4);
   cursor=(cursor+1)%slots;expires=stamp+23;
   line.needsUpdate=rubber.needsUpdate=true;
   if(reduced||scene.userData.lowPower)return;
   for(let i=0;i<5;i++){
     const back=(.25+rand()*.74)*force,across=rand()-.5;
     points.setXYZ(slot,x-.074*s,.021,z-.074*c);
     speed.setXYZ(slot,s*back+c*across,(.34+.64*rand())*force,c*back-s*across);
     born.setXYZ(slot,stamp,0,.19+.28*rand());
     slot=(slot+1)%drops
   }
   points.needsUpdate=speed.needsUpdate=born.needsUpdate=true;clear=stamp+.72
 }
 function update(dt,car,velocity,reduced){
   now.value+=dt;
   const state=car?.tyres,pace=abs(velocity),stamp=now.value;
   const lay=cursor,puff=slot;
   if(state&&pace>.2){
     for(let side=0;side<2;side++){
       const end=ends[side],hit=state.wheels[side*2+1],{x,z,wet,sand}=hit;
       const kind=sand?1:wet>.15?2:0;
       const depth=kind===1?.91:kind===2?wet:min(1,state.scrub*(state.locked?1.24:1.08));
       const dx=x-end.x,dz=z-end.z,d=hypot(dx,dz);
       if(source!==car||!(d<1.35)||end.kind!==kind||depth<.05||hit.y>.027){
         end.x=x;end.z=z;end.length=0;end.kind=kind;
         continue
       }
       if(d<.142)continue;
       line.setXYZW(cursor,end.x,end.z,x,z);
       rubber.setXYZW(cursor,stamp,depth,end.length,kind);
       cursor=(cursor+1)%slots;expires=stamp+23;
       if(kind===2&&Math.floor((end.length+d)*1.66)!==Math.floor(end.length*1.66))
         pools.tap(x,z,wet*min(1.37,pace*.18),true);
       end.length+=d;end.x=x;end.z=z;
       if(reduced||scene.userData.lowPower||pace<3.1)continue;
       if(!kind){
         if(state.scrub<.34||pace<4.2)continue;
         const puffs=Math.min(3,Math.ceil(state.scrub*2.2));
         for(let i=0;i<puffs;i++){
           const drift=(side?1:-1)*(.35+rand()*.95),back=pace*(.04+.14*rand()),lag=rand();
           points.setXYZ(slot,x-lag*dx,.055,z-lag*dz);
           speed.setXYZ(slot,(dz*drift-dx*back)/d,.38+rand()*.65,(dx*-drift-dz*back)/d);
           born.setXYZ(slot,stamp,-1,.82+.18*rand());
           slot=(slot+1)%drops;clear=stamp+1.25
         }
         continue
       }
       const count=Math.ceil(depth*min(6,pace*.358));
       for(let i=0;i<count;i++){
         const drift=(side?1:-1)*(.4+rand()*1.8),back=pace*(.023+.218*rand());
         const lag=rand();
         points.setXYZ(slot,x-lag*dx,.046,z-lag*dz);
         speed.setXYZ(slot,(dz*drift-dx*back)/d,(.5+rand()*2.1)*min(1,pace*.11),(dx*-drift-dz*back)/d);
         born.setXYZ(slot,stamp,kind===2?1:0,.47+rand());
         slot=(slot+1)%drops;clear=stamp+.9
       }
     }
   }
   source=pace>.2?car:null;
   if(cursor!==lay)line.needsUpdate=rubber.needsUpdate=true;
   if(slot!==puff)points.needsUpdate=speed.needsUpdate=born.needsUpdate=true;
   dust.visible=!reduced&&!scene.userData.lowPower&&stamp<clear;
   marks.visible=stamp<expires
 }
 return {update,print}
}
