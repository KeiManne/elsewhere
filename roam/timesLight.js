import {panelSource} from './broadwayAds.js';
import {passingLight} from './crossLight.js';
import {stair,bottom} from './timesStreet.js';

// At the ticket windows a texel of the street light field covers several
// bulbs. Resolve the nearest pool in metres for coats and the wet stones.
export const apron=`
 uniform vec4 eave;
 uniform vec2 roofSize;
 uniform vec3 marqueeGlow;
 vec2 beneath(vec2 q){
   vec2 d=q-eave.xy;
   return vec2(dot(d,vec2(eave.w,-eave.z)),dot(d,eave.zw));
 }
 float shelter(vec2 q){
   if(roofSize.x<=0.)return 0.;
   vec2 st=beneath(q);
   return (1.-smoothstep(roofSize.x-.34,roofSize.x+.08,abs(st.x)))*
     (1.-smoothstep(roofSize.y-.47,roofSize.y+.06,st.y))*step(0.,st.y);
 }
 vec3 underLamps(vec3 p,vec3 n){
   if(roofSize.x<=0.||p.y>3.577)return vec3(0.);
   vec2 st=beneath(p.xz);
   float u=st.x-clamp(st.x,-roofSize.x+.38,roofSize.x-.38);
   float v=st.y-roofSize.y*.63;
   vec2 off=u*vec2(eave.w,-eave.z)+v*eave.zw;
   vec3 ray=vec3(-off.x,3.589-p.y,-off.y);
   float reach=1.-smoothstep(1.26,4.5,length(off));
   return marqueeGlow*reach*(.117+.41*max(0.,dot(n,normalize(ray))))*smoothstep(-.3,.19,st.y);
 }
 const vec2 counter=vec2(${(stair.right+bottom(stair.back))*.5},${stair.back});
 vec3 downlight(vec3 p,vec3 n){
   vec2 s=counter-p.xz;
   if(abs(s.x)>8.7||s.y<0.||s.y>5.8||p.y>2.84)return underLamps(p,n);
   float dx=s.x-1.31*clamp(floor(s.x/1.31+.5),-5.,5.);
   vec3 v=vec3(dx,2.84-p.y,s.y-.562);
   float h=.45+.264*v.y;
   float cone=1.-smoothstep(h*.19,h*1.54,length(v.xz));
   float edge=1.-smoothstep(6.52,8.7,abs(s.x));
   float ring=1.-smoothstep(.69,4.71,s.y);
   float l=max(0.,dot(normalize(v),n));
   return edge*(vec3(1.,.608,.276)*(.57*cone+.36*ring)*(.26+.74*l)
          +vec3(.093,.008,.003)*(1.-smoothstep(.7,5.8,s.y)));
 }
`;

// The light field sits in world space. Five planes per height store the
// incident light on the ground and four walls. A billboard illuminates a
// bounded area of this atlas once, regardless of how many people walk by.
export const neon=`
 uniform sampler2D radiance;
 uniform float liveLight;
 float grain(vec2 p){
   vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+31.32);return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 a=floor(p),uv=fract(p);uv=uv*uv*(3.-2.*uv);
   return mix(mix(grain(a),grain(a+vec2(1.,0.)),uv.x),mix(grain(a+vec2(0.,1.)),grain(a+1.),uv.x),uv.y);
 }
 vec3 volume(vec2 uv,vec2 t,float face){
   vec2 q=uv+vec2(t.x*.25,face*.2);
   return mix(texture2D(radiance,q).rgb,texture2D(radiance,q+vec2(.25,0.)).rgb,t.y)*2.;
 }
 vec3 splash(vec3 p,vec3 n){
   vec2 u=clamp(p.xz/vec2(176.,484.)+vec2(.5,212./484.),.004,.996);
   u*=vec2(.25,.2);
   float layer=clamp(min(p.y/7.,min(1.+(p.y-7.)/17.,2.+(p.y-24.)/40.)),0.,2.999);
   vec2 t=vec2(floor(layer),fract(layer));
   vec3 light=volume(u,t,0.)*(.176+.824*max(n.y,0.));
   if(abs(n.x)>.01)light+=volume(u,t,1.+step(0.,n.x))*abs(n.x);
   if(abs(n.z)>.01)light+=volume(u,t,3.+step(0.,n.z))*abs(n.z);
   float d=length(max(abs(p.xz-vec2(0.,30.))-vec2(60.,195.),vec2(0.)));
   float fall=exp(-d*.057-max(p.y-56.,0.)*.056);
   return vec3(.042,.048,.078)*(.73+.27*n.y)+fall*mix(vec3(.229,.222,.247),light,liveLight);
 }
 vec3 mist(vec3 p,vec3 c){
   float d=distance(cameraPosition,p);
   vec3 air=vec3(.027,.033,.054)+vec3(.034,.017,.018)*exp(-abs(p.y)*.027);
   return mix(air,c,exp(-d*.0023));
 }
`;
const lampVertex=`
 attribute vec4 centre,ray,show,ink;
 varying vec3 delta,colour,origin;
 varying vec4 side;
 varying vec3 section;
 ${panelSource}
 void main(){
   float k=mod(float(gl_InstanceID),20.);
   float sectionY=floor(k*.2),l=mod(k,5.);
   float y=sectionY<1.?0.:sectionY<2.?7.:sectionY<3.?24.:64.;
   float r=centre.w;
   vec2 xz=centre.xz+position.xy*r;
   origin=centre.xyz;
   delta=vec3(centre.x,centre.y,centre.z)-vec3(xz.x,y,xz.y);
   side=ray;
   section=vec3(l,1./r,sectionY);
   if(ink.w>0.)colour=ink.rgb;
   else{
     vec2 sel=choice(show);
     vec3 rgb=shot(sel.x,vec2(.5),6.5);
     if(floor(show.x/32.)==3.){
       // Video textures don't carry mipmaps. Estimate emitted light here,
       // on the same 10 Hz pass as all other signs, without a CPU readback.
       rgb=vec3(.148,.081,.084);sel.y=1.;
       if(filmLive>.5){
         vec3 sum=vec3(0.);
         for(int i=0;i<12;i++){
           vec2 uv=vec2((mod(float(i),4.)+.5)*.25,(floor(float(i)/4.)+.5)/3.);
           vec3 pixel=textureLod(launchFilm,uv,0.).rgb;
           sum+=pixel*pixel;
         }
         rgb=mix(rgb,sum*(.794/12.),min(1.,1.778/show.w));
       }
       rgb*=1.-change*.313;
     }
     if(floor(show.x/32.)==1.&&change>0.)
       rgb=mix(rgb,pow(textureLod(postcard,vec2(.5),6.).rgb,vec3(2.2)),change);
     colour=mix(rgb,vec3(.38),.24)*mix(2.22,4.41,fract(show.z*157.))*mix(.13,1.,sel.y);
   }
   vec2 p=xz/vec2(176.,484.)+vec2(.5,212./484.);
   gl_Position=vec4((p+vec2(sectionY,l))*vec2(.5,.4)-1.,0.,1.);
 }`;
const lampFragment=`
 varying vec3 delta,colour,origin;
 varying vec4 side;
 varying vec3 section;
 uniform sampler2D blocks;
 uniform vec2 sliceSize;
 float topAt(vec2 q){
   return texture2D(blocks,(q+vec2(256.,480.))*vec2(1./512.,1./1024.)).r*255.;
 }
 void main(){
   // Split draw regions at the boundaries of the directional slices.
   if(abs(floor(gl_FragCoord.y/sliceSize.y)-section.x)>.1||abs(floor(gl_FragCoord.x/sliceSize.x)-section.z)>.1)discard;
   vec3 d=normalize(delta);
   float incidence=length(side.xy)>.5?max(0.,dot(-d.xz,side.xy)):1.;
   vec2 n=vec2(section.x==1.?-1.:section.x==2.?1.:0.,section.x==3.?-1.:section.x==4.?1.:0.);
   float lambert=section.x<.5?d.y:dot(n,d.xz);
   float area=side.z*side.w;
   float spread=min(1.,area/(dot(delta,delta)+.39*area));
   float fall=max(0.,1.-dot(delta,delta)*section.y*section.y);
   if(fall*incidence<.0001)discard;
   // A high wall between a panel and a probe blocks the direct wash.
   vec3 a=origin-delta*.33,b=origin-delta*.71;
   if(topAt(a.xz)>a.y+1.2||topAt(b.xz)>b.y+1.2)incidence*=.1;
   gl_FragColor=vec4(colour*(.047+.52*max(0.,lambert))*incidence*spread*fall*.351,1.);
 }`;

function roofMap(T,street){
 const c=document.createElement('canvas');
 c.width=512;c.height=1024;
 const ctx=c.getContext('2d');ctx.translate(256,480);
 for(const b of street.towers.slice().sort((a,b)=>a.h-b.h)){
   const red=Math.min(255,Math.round(b.h));
   ctx.fillStyle='rgb('+red+',0,0)';
   ctx.beginPath();for(const [x,z] of b.points)ctx.lineTo(x,z);ctx.closePath();ctx.fill()
 }
 const rgba=ctx.getImageData(0,0,c.width,c.height).data,red=new Uint8Array(c.width*c.height);
 const w=c.width,h=c.height;c.width=c.height=0;
 for(let i=0;i<red.length;i++)red[i]=rgba[i*4];
 const map=new T.DataTexture(red,w,h,T.RedFormat);map.needsUpdate=true;
 return map
}

export function night(T,scene,street,api){
 const beams=passingLight();
 const colors=[],centres=[],sides=[],programs=[];
 function source(x,y,z,w,h,n,info,rgb){
   const reach=Math.min(83,Math.max(16,Math.sqrt(w*h)*4.67));
   centres.push(x,y,z,reach);sides.push(n[0],n[2],w,h);
   programs.push(...(info||[0,0,0,1]));
   if(rgb)colors.push(...rgb,1);else colors.push(0,0,0,0)
 }
 const take=api.storage.getItem('km.fastlane.take');
 const shared={eave:{value:new T.Vector4()},roofSize:{value:new T.Vector2()},marqueeGlow:{value:new T.Vector3()},
   take:{value:take==='spin'?2:take==='straight'?1:0},postcard:{value:new T.Texture()},ratio:{value:1},clock:{value:0},change:{value:0},liveLight:{value:0},blocks:{value:roofMap(T,street)},radiance:{value:null}};
 const reduced=api.reduced;
 const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const sliceW=compact?64:88,sliceH=compact?176:242;
 const target=new T.WebGLRenderTarget(sliceW*4,sliceH*5,{depthBuffer:false,generateMipmaps:false});
 shared.radiance.value=target.texture;
 Object.assign(shared,beams.uniforms);
 function lamps(){
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));
   g.setIndex([0,1,2,0,2,3]);
   for(const [key,data] of [['centre',centres],['ray',sides],['show',programs],['ink',colors]]){
     g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(data),4,false,20))
   }
   g.instanceCount=centres.length*5;
   const shader=new T.ShaderMaterial({uniforms:{...shared,radiance:{value:null},sliceSize:{value:new T.Vector2(sliceW,sliceH)}},vertexShader:lampVertex,fragmentShader:lampFragment,
     blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
   const mesh=new T.Mesh(g,shader);mesh.frustumCulled=false;
   return mesh
 }
 const paint=new T.ShaderMaterial({
   uniforms:shared,vertexShader:`
     varying vec3 v,n,p;
     void main(){
       vec4 a=vec4(position,1.);
       vec3 normal0=normal;
       v=vec3(.25);
       #ifdef USE_INSTANCING
       a=instanceMatrix*a;
       mat3 m=mat3(instanceMatrix);
       normal0=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
       #endif
       #ifdef USE_INSTANCING_COLOR
       v=instanceColor;
       #endif
       n=normalize(mat3(modelMatrix)*normal0);p=(modelMatrix*a).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:neon+`
     varying vec3 v,n,p;
     void main(){
       vec3 N=normalize(n),ray=reflect(normalize(p-cameraPosition),N);
       vec3 c=splash(p,N)*(v+.008);
       c+=pow(max(dot(ray,normalize(vec3(.17,.7,.13))),0.),9.)*.088;
       c+=splash(p,ray)*.037;
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const bright=new T.MeshBasicMaterial({color:new T.Color(3.9,3.9,3.9)});
 const sky=new T.Mesh(new T.SphereGeometry(1300,32,16),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:shared,
   vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
   fragmentShader:`
     varying vec3 dir;
     void main(){
       vec3 r=normalize(dir);float t=exp(-max(r.y,0.)*4.7);
       gl_FragColor=vec4(mix(vec3(.0013,.0028,.008),vec3(.043,.052,.087),t),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 sky.frustumCulled=false;sky.renderOrder=5;scene.add(sky);
 let frame=0,lamp,last=-1,ready=-1,lastChange=0;
 const prev=new T.Color();
 function irradiate(renderer,eye){
   const mask=shared.loaded.value.x+shared.loaded.value.y;
   if(shared.clock.value-last<.094&&mask===ready&&lastChange===shared.change.value)return;
   lamp??=lamps();
   const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
   renderer.getClearColor(prev);
   try{
     renderer.setRenderTarget(target);renderer.setClearColor(0,0);
     renderer.render(lamp,eye);
     shared.liveLight.value=1;ready=mask;lastChange=shared.change.value;last=shared.clock.value
   }finally{renderer.setRenderTarget(old);renderer.setClearColor(prev,alpha)}
 }
 return {paint,bright,shared,source,irradiate,beams,
   get frame(){return frame},
   tick(time){frame=time;shared.clock.value=reduced?0:time},
   dispose(){lamp?.geometry.dispose();lamp?.material.dispose();target.dispose()}}
}
