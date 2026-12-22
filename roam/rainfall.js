import {apron,neon} from './timesLight.js';
import {movingLight} from './crossLight.js';

// A drop keeps its world address as the camera turns. Wrap beyond the
// fade, never across the lens. Water leaving the flashing has no initial
// vertical speed. Its landing time also drives the ripple and sound.
const drops=16;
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
export function rainfall(T,scene,light,office,water,api){
 if(api.reduced)return ()=>{};
 const runoff=new Float32Array(drops*4);
 const dropHeight={value:2.91};
 const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 geo.instanceCount=0;
 const material=new T.ShaderMaterial({uniforms:{...light.shared,dropHeight,runoff:{value:runoff}},vertexShader:vertex,fragmentShader:fragment,
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending});
 const curtain=new T.Mesh(geo,material);
 curtain.frustumCulled=false;curtain.name='47th rain';scene.add(curtain);
 const {x,z}=office.root.position;
 let active,fall;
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
 return (dt,p,yaw,nearest)=>{
   curtain.visible=!scene.userData.lowPower&&p.y>-.28;
   if(!curtain.visible)return;
   if(nearest!==active)gutter(nearest);
   geo.instanceCount=scene.userData.touchAuto?1670:3380;
   for(let i=0;i<runoff.length;i+=4){
     const t=runoff[i+2]+=dt;
     if(t<fall)continue;
     const a=runoff[i],b=runoff[i+1]-.12*fall*fall;
     runoff[i+3]+=12.415;
     const k=Math.sin(runoff[i+3]*1.39)**2;
     runoff[i+2]=-.14-2.18*k;
     const u=a-p.x,v=b-p.z,d=u*u+v*v;
     if(d<17)water.tap(a,b,.389,true);
     if(d<5&&k>.52&&api.audible)api.foley('raindrop',(.33+.29*k)/(1+d),(Math.cos(yaw)*u-Math.sin(yaw)*v)/Math.max(1,Math.sqrt(d)))
   }
 }
}
