import {apron,neon} from './timesLight.js';
import {movingLight} from './crossLight.js';
import {shelter} from './timesStreet.js';

// A drop keeps its world address as the camera turns. Wrap beyond the
// fade, never across the lens. Water leaving the flashing has no initial
// vertical speed. Its landing time also drives the ripple and sound.
const drops=16,ambientRipples=28,footRipples=6,totalRipples=ambientRipples+footRipples;

export function puddleRing(age,duration,maxRadius){
 if(!(duration>0)||age<0||age>=duration)return {active:false,radius:0,alpha:0};
 const u=age/duration;
 const ease=1-(1-u)*(1-u);
 return {active:true,radius:.028+(maxRadius-.028)*ease,alpha:(1-u)*(1-u)*Math.min(1,u*9)}
}

const rippleVertex=neon+apron+movingLight+`
 attribute vec4 origin,state;
 varying vec2 local;
 varying vec4 ringState;
 varying vec3 glint;
 void main(){
   float age=state.x,dur=state.y,power=state.z;
   if(power<=0.||dur<=0.||age<0.||age>=dur||cameraPosition.y<.05){
     gl_Position=vec4(2.,2.,2.,1.);local=vec2(0.);ringState=vec4(0.);glint=vec3(0.);return;
   }
   float u=age/dur;
   float r=.028+(origin.w-.028)*(1.-(1.-u)*(1.-u));
   vec3 p=vec3(origin.x+position.x*r*2.,origin.y,origin.z+position.y*r*2.);
   float dist=distance(p,cameraPosition);
   float fade=(1.-smoothstep(9.,15.,dist))*(1.-u)*(1.-u)*min(1.,u*10.);
   vec3 lit=splash(p,vec3(0.,1.,0.))*.95+beams(p,vec3(0.,1.,0.))*.85+downlight(p,vec3(0.,1.,0.))*.95;
   glint=(lit+vec3(.18,.22,.28))*power*fade;
   local=position.xy*2.;
   ringState=vec4(u,state.w,r,0.);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const rippleFragment=`
 varying vec2 local;
 varying vec4 ringState;
 varying vec3 glint;
 void main(){
   float d=length(local);
   if(d>1.)discard;
   float u=ringState.x,foot=ringState.y;
   float w=mix(.068,.092,foot);
   float outer=exp(-pow((d-.86)/w,2.));
   float inner=exp(-pow((d-.56)/(w*1.15),2.))*(.52+.26*foot)*smoothstep(.12,.38,u);
   float ring=outer+inner;
   gl_FragColor=vec4(glint*ring*(.44+.26*foot),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

const vertex=neon+apron+movingLight+`
 uniform float clock,dropHeight;
 uniform vec4 runoff[${drops}];
 varying vec2 uvRain;
 varying vec3 glint;
 void main(){
   int i=gl_InstanceID;
   float seed=float(i);
   float h=grain(vec2(seed,17.43));
   vec3 p,stroke;
   vec2 st=position.xy;
   float alpha=.0,width;
   if(i<${drops}){
     vec4 drop=runoff[i];
     float t=max(0.,drop.z);
     p=vec3(drop.x,dropHeight-4.905*t*t,drop.y-t*t*.12);
     stroke=vec3(0.,.012+t*.106,t*.003);
     alpha=(.24+.21*h)*smoothstep(-.01,.05,drop.z);
     width=.006;
   }else{
     float speed=5.56+3.83*h;
     float y=mod(grain(vec2(seed,.714))*13.-speed*clock,13.);
     vec2 wind=vec2(-.173+.064*sin(clock*.437),-.061);
     vec2 q=vec2(grain(vec2(seed,1.23)),grain(vec2(seed,75.01)))*23.;
     q+=wind*y;
     q+=23.*floor((cameraPosition.xz-q)/23.+.5);
     p=vec3(q.x,y-.129,q.y);
     stroke=vec3(wind.x,1.,wind.y)*(.05+.099*h);
     vec2 over=counter-q;
     bool cover=abs(over.x)<7.27&&over.y<1.034&&over.y>-.94;
     vec2 stRoof=beneath(q);
     // The record bins extend four metres behind the glass.
     bool under=abs(stRoof.x)<roofSize.x&&stRoof.y> -4.4&&stRoof.y<roofSize.y;
     alpha=smoothstep(.58,2.3,distance(p,cameraPosition))*(1.-smoothstep(8.,11.47,distance(p,cameraPosition)));
     float cutoff=under?4.63:cover?3.096:-.09;
     alpha*=smoothstep(cutoff,cutoff+.19,p.y)*(.094+.273*h);
     width=.0026+.0035*h;
   }
   vec3 v=p-cameraPosition;
   float d=length(v);
   // No mirrored falling streaks below the paving or drops in the station.
   if(alpha<=0.||cameraPosition.y<.07||d<.292||d>23.){
     gl_Position=vec4(2.,2.,2.,1.);glint=vec3(0.);uvRain=vec2(0.);return;
   }
   vec3 side=normalize(cross(stroke,v));
   float w=max(width,.00145*d);
   vec3 reflection=splash(p,normalize(vec3(-v.x,d,-v.z)));
   vec3 lit=beams(p,vec3(0.))+downlight(p,vec3(0.,1.,0.));
   glint=(reflection*.684+lit*1.31+vec3(.172,.214,.269))*alpha*width/w;
   uvRain=st*2.;
   gl_Position=projectionMatrix*viewMatrix*vec4(p+stroke*st.y+side*st.x*w,1.);
 }`;
const fragment=`
 varying vec2 uvRain;
 varying vec3 glint;
 void main(){
   float coverage=1.-abs(uvRain.x);
   gl_FragColor=vec4(glint*coverage*(1.-uvRain.y*uvRain.y),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;
export function rainfall(T,scene,light,office,water,api,street){
 if(api.reduced){const noop=()=>{};noop.splash=()=>{};return noop}
 const runoff=new Float32Array(drops*4);
 const dropHeight={value:2.91};
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 geo.instanceCount=0;
 const material=new T.ShaderMaterial({uniforms:{...light.shared,dropHeight,runoff:{value:runoff}},vertexShader:vertex,fragmentShader:fragment,
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending});
 const curtain=new T.Mesh(geo,material);
 curtain.frustumCulled=false;curtain.name='47th rain';scene.add(curtain);
 // Expanding puddle rings for ambient rain impacts and player footsteps.
 const rGeo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 rGeo.instanceCount=totalRipples;
 const rOrigin=new Float32Array(totalRipples*4),rState=new Float32Array(totalRipples*4);
 const originAttr=new T.InstancedBufferAttribute(rOrigin,4).setUsage(T.DynamicDrawUsage);
 const stateAttr=new T.InstancedBufferAttribute(rState,4).setUsage(T.DynamicDrawUsage);
 rGeo.setAttribute('origin',originAttr);rGeo.setAttribute('state',stateAttr);
 const ripples=new T.Mesh(rGeo,new T.ShaderMaterial({uniforms:light.shared,vertexShader:rippleVertex,fragmentShader:rippleFragment,
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending}));
 ripples.frustumCulled=false;ripples.name='Broadway puddle ripples';scene.add(ripples);
 const {x,z}=office.root.position;
 let active,fall,seed=1,ambientSlot=0,footSlot=0,dripTimer=0,tapTimer=0;
 const nextRand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 function setRing(slot,rx,ry,rz,maxR,dur,power,kind){
   const k=slot*4;
   rOrigin[k]=rx;rOrigin[k+1]=ry;rOrigin[k+2]=rz;rOrigin[k+3]=maxR;
   rState[k]=0;rState[k+1]=dur;rState[k+2]=power;rState[k+3]=kind
 }
 // Keep one pool of drops. Exchange the far-away drips at the ticket
 // window for the gutter within earshot and reset their flight times.
 function gutter(roof){
   active=roof;
   dropHeight.value=roof?3.562:2.91;
   fall=Math.sqrt(2*dropHeight.value/9.81);
   for(let i=0;i<drops;i++){
     const j=4*i,u=1.31*((i%11)-5)+.53*Math.sin(i*17.36);
     runoff[j]=roof?roof.x+roof.nz*u*roof.half*.136+roof.nx*roof.depth:x+u;
     runoff[j+1]=roof?roof.z-roof.nx*u*roof.half*.136+roof.nz*roof.depth:z-1.014;
     runoff[j+2]=-.97*Math.sin(1.76*i)**2;
     runoff[j+3]=i*7.31
   }
 }
 function dryAt(rx,rz,nearest){
   if(Math.abs(x-rx)<7.3&&z-rz<1.05&&z-rz>-.95)return true;
   return shelter(nearest,rx,rz)>.45
 }
 function splash(rx,ry,rz,force){
   if(scene.userData.lowPower||!(force>.05)||ry<-.2||ry>.1)return;
   const slot=ambientRipples+footSlot++%footRipples;
   const gy=street?street.ground(rx,rz):ry;
   if(gy<-.2||gy>.1)return;
   const clamped=Math.min(1.3,force);
   setRing(slot,rx,gy+.006,rz,.36+.24*clamped,.68+.14*clamped,.72+.48*clamped,1);
   originAttr.needsUpdate=stateAttr.needsUpdate=true
 }
 const step=(dt,p,yaw,nearest)=>{
   const show=!scene.userData.lowPower&&p.y>-.28;
   curtain.visible=ripples.visible=show;
   if(!show)return;
   if(nearest!==active)gutter(nearest);
   const touch=scene.userData.touchAuto;
   const pScale=Math.max(.25,Math.min(1,scene.userData.perf?.particleScale??1));
   geo.instanceCount=Math.max(drops,Math.round((touch?1670:3380)*pScale));
   const cap=Math.max(4,Math.min(ambientRipples,Math.round((touch?14:ambientRipples)*pScale)));
   let dirty=false;
   for(let i=0;i<totalRipples;i++){
     const k=i*4;
     if(rState[k+2]>0){
       rState[k]+=dt;
       if(rState[k]>=rState[k+1])rState[k+2]=0;
       dirty=true
     }
   }
   dripTimer+=dt;tapTimer+=dt;
   const rate=(touch?.085:.042)/Math.max(.35,pScale);
   while(dripTimer>=rate){
     dripTimer-=rate;
     const angle=touch?-Math.PI*.5-yaw+(nextRand()-.5)*Math.PI*1.25:nextRand()*Math.PI*2;
     const dist=1.1+Math.sqrt(nextRand())*(touch?7.0:8.4);
     const rx=p.x+Math.cos(angle)*dist,rz=p.z+Math.sin(angle)*dist;
     if(dryAt(rx,rz,nearest))continue;
     const gy=street?street.ground(rx,rz):-.131;
     if(gy<-.2||gy>.08)continue;
     const slot=ambientSlot++%cap;
     const road=gy<-.05;
     setRing(slot,rx,gy+.006,rz,(road?.18:.14)+nextRand()*.11,.42+nextRand()*.24,road?.78:.56,0);
     dirty=true;
     if(tapTimer>.26&&dist<6.8){
       tapTimer=0;water.tap(rx,rz,road?.32:.22,true)
     }
   }
   for(let i=0;i<runoff.length;i+=4){
     const t=runoff[i+2]+=dt;
     if(t<fall)continue;
     const a=runoff[i],b=runoff[i+1]-.12*fall*fall;
     runoff[i+3]+=12.415;
     const k=Math.sin(runoff[i+3]*1.39)**2;
     runoff[i+2]=-.14-2.18*k;
     const u=a-p.x,v=b-p.z,d=u*u+v*v;
     if(d<17){
       water.tap(a,b,.389,true);
       const gy=street?street.ground(a,b):0;
       if(gy>-.2&&gy<.1){
         setRing(ambientSlot++%cap,a,gy+.006,b,.22+.08*k,.52,.84,0);
         dirty=true
       }
     }
     if(d<5&&k>.52&&api.audible)api.foley('raindrop',(.33+.29*k)/(1+d),(Math.cos(yaw)*u-Math.sin(yaw)*v)/Math.max(1,Math.sqrt(d)))
   }
   if(dirty)originAttr.needsUpdate=stateAttr.needsUpdate=true
 };
 step.splash=splash;
 return step
}
