import {surfaceWake} from './streetWater.js';
import finish from './surfaces/pavementR.jpg';
import {streetPlate} from './streetPlate.js';
import {reflectPlane} from './reflectPlane.js';
import {panels,subway} from './timesStreet.js';
import {neon,apron} from './timesLight.js';
import {movingLight} from './crossLight.js';

const rain=neon+apron+movingLight+surfaceWake+`
 uniform sampler2D street,puddle,finish;
 uniform float finishReady;
 uniform mat4 mirror;
 uniform float grit,reflecting;
 uniform vec2 blur;
 uniform vec4 opening;
 varying vec3 p,N;
 varying vec4 code;
 float line(float v,float r,float aa){
   return 1.-smoothstep(r-aa,r+aa,abs(v));
 }
 float stripe(float x,float w,float pix){
   return mix(line(fract(x+.5)-.5,w,pix),2.*w,smoothstep(.32,.8,pix));
 }
 void main(){
   vec2 q=p.xz;
   vec2 apronAt=counter-q;
   if(all(lessThan(abs(q-opening.xy),opening.zw)))discard;
   bool road=code.x<.5;
   vec3 view=normalize(cameraPosition-p);
   float d=distance(cameraPosition,p);
   vec2 pixel=fwidth(q);
   float fp=max(.00054,max(pixel.x,pixel.y)*.53);
   vec3 bump=mix(vec3(.5),texture2D(street,q*(road?.281:.454)).rgb,grit);
   vec2 coarse=texture2D(street,q.yx*.092).gb-.5;
   float wear=finishReady*(texture2D(finish,q*(road?.281:.454)).r-.77);
   float rain=noise(q*.47+.17)+.28*noise(q*2.94);
   float wet=smoothstep(.417,.828,rain);
   vec3 albedo;
   float seam=0.,paint=0.,rough;
   if(road){
     float z=(q.y-5.)/79.97,j=floor(z+.5);
     float v=(z-j)*79.97-(j==3.?4.93:0.);
     float lane=q.x+1.192;
     float stop=abs(v)-8.51;
     float fade=smoothstep(.24,.88,bump.r+.161*noise(q*.694));
     float walk=line(stop,1.83,fp)*line(q.x,10.47,fp)*stripe(lane*.81,.27,pixel.x*.44);
     walk=max(walk,stripe(q.y*.865,.26,pixel.y*.43)*line(abs(lane)-12.92,1.78,fp)*line(v,5.1,fp));
     float dashed=stripe(lane/3.31,.023,pixel.x/6.62)*stripe(q.y/7.81,.184,pixel.y/15.62);
     float beam=max(line(lane-7.14,.087,fp),line(lane+6.71,.087,fp));
     paint=max(walk,(dashed+beam)*line(lane,7.48,fp)*smoothstep(12.,13.,abs(v)));
     paint=max(paint,line(v+12.,.152,fp)*line(q.x,7.4,fp));
     float rut=stripe(lane/3.31+.29,.115,pixel.x/5.)+stripe(lane/3.31-.29,.115,pixel.x/5.);
     albedo=mix(vec3(.077,.076,.088)*(.64+.57*bump.r),vec3(.549,.542,.505),paint*fade);
     albedo*=.72+.48*noise(floor(q*vec2(.285,.11)));
     wet=clamp(.85*wet+.19*rain-.247*rut,.0,1.);
     rough=.72-.62*wet+.166*paint;
   }else{
     vec2 pave=vec2(.9638*q.x-.2666*q.y,.2666*q.x+.9638*q.y);
     float side=step(.0,q.y);
     float f=step(-.2,mix(q.x+37.-(q.y+65.)*.252,51.-(161.-q.y)*.231,side));
     vec2 uv=mix(q/vec2(1.85,1.912),pave/vec2(.631,1.47),f);
     uv.y+=floor(uv.x)*.35;
     vec2 cell=floor(uv),fract0=fract(uv);
     float fleck=grain(cell),plinth=step(.82,fleck);
     float cut=1.-smoothstep(.05,.43,fp);
     float joint=min(.638*min(fract0.x,1.-fract0.x),1.46*min(fract0.y,1.-fract0.y));
     seam=(1.-smoothstep(.002,.006+fp,joint))*cut;
     float bevel=exp(-83.*joint)*cut;
     vec2 studs=vec2(fract0.x*.63-.12,(fract(fract0.y*14.)-.5)*.107);
     float rivet=(1.-smoothstep(.008,.015+fp,length(studs)))*plinth*cut;
     albedo=mix(vec3(.112,.12,.126),vec3(.348,.323,.312),fleck)*(.529+.812*bump.r);
     albedo*=.814+.186*f+.142*cut*grain(floor(q*388.))+.37*bevel;
     albedo=mix(albedo,vec3(.738),rivet);
     wet=.24+.61*wet+.104*fleck;
     rough=.535-.467*wet+.137*plinth+.224*bevel;
     bump.gb+=vec2(.121,-.15)*(fract0-.5)*bevel;
     if(abs(apronAt.x)<8.5&&apronAt.y>0.&&apronAt.y<5.3){
       // Dry in the lee of the counter, saturated at the gutter drip
       // line. A broken meniscus follows low joints into the footpath.
       float slope=apronAt.y-1.08;
       float stream=abs(slope+.082*coarse.g+.027*(bump.r-.5));
       float lip=1.-smoothstep(.019,.197,stream);
       float basin=.298+.581*rain+.129*fleck+.132*coarse.r+.104*bump.r+.15*bevel-.171*abs(slope);
       float pool=smoothstep(.511-.25*lip,.568-.25*lip,basin);
       pool*=smoothstep(.48,.79,apronAt.y)*(1.-smoothstep(7.17,8.5,abs(apronAt.x)));
       rough=mix(rough,.079+.095*fleck,pool);
       wet=mix(wet,.977,pool);
       bump.b+=slope*lip*.79;
       albedo*=1.-.197*lip;
     }
     if(N.y<.3){albedo=vec3(.22);wet=0.;}
   }
   // Pooled water fills the deepest pores first. The honed edge
   // of a slab still catches light beside the recessed grout.
   float cover=shelter(p.xz)*(1.-smoothstep(6.5,9.5,d));
   wet*=1.-.68*cover;
   rough=clamp(rough+wear*.74+.084*seam+.107*cover,.055,.89);
   vec2 distort=((bump.gb-.5)*.24+coarse*grit*.092)*mix(1.,.46,wet);
   vec2 waves=vec2(0.);
   if(tapCount>0&&d<15.&&wet>.24){
     waves=wakeSlope(q)*smoothstep(.24,.69,wet)*(1.-smoothstep(.019,.067,fp));
   }
   vec2 slope=rough*distort+waves*.058;
   vec3 normal=normalize(N+vec3(slope.x,0.,slope.y));
   float grazing=pow(clamp(1.-dot(normal,view),0.,1.),3.3);
   vec3 ambient=splash(p,normal)+downlight(p,normal)+beams(p,normal);
   vec3 base=ambient*albedo*mix(1.,.423,wet);
   vec3 reflected=ambient*.25;
   // Project the contact point itself, on either side of the kerb.
   vec4 h=mirror*vec4(p,1.);
   vec2 at=h.xy/max(h.w,.0001)*.5+.5;
   if(reflecting>.5&&min(at.x,at.y)>.008&&max(at.x,at.y)<.992){
     vec2 uv=at+slope*vec2(.321,.638);
     vec2 dd=blur*(.585+6.49*rough);
     reflected=texture2D(puddle,uv).rgb*.343;
     reflected+=.16425*(texture2D(puddle,uv+vec2(dd.x,dd.y)).rgb+texture2D(puddle,uv+vec2(-dd.x,-dd.y)).rgb
                  +texture2D(puddle,uv+vec2(.51*dd.x,-dd.y*2.1)).rgb+texture2D(puddle,uv+vec2(-.51*dd.x,dd.y*2.1)).rgb);
   }else{
     vec3 reflDir=reflect(-view,normal);
     float streak=smoothstep(.04,.55,abs(reflDir.x))*exp(-abs(reflDir.y)*3.2);
     vec3 neonBand=mix(vec3(.24,.36,.68),vec3(.92,.44,.22),.5+.5*sin(p.z*.11+reflDir.x*2.4));
     reflected=ambient*(.38+.52*wet)+neonBand*streak*(.28+.48*wet)*(1.-.6*rough);
   }
   float a=(.051+.594*grazing)*(.066+.646*wet)*(1.-.746*rough)*max(0.,N.y);
   vec3 c=mix(base,reflected,a);
   c+=max(vec3(0.),reflected-ambient)*(.16*wet*(1.-rough)*grazing);
   c+=abs(dot(waves,vec2(.57,-.86)))*(.04*ambient+.066*reflected);
   c*=1.-seam*.746;
   if(!road&&abs(apronAt.x)<7.31&&apronAt.y>0.&&apronAt.y<.82){
     float occlusion=(1.-smoothstep(.239,.82,apronAt.y))*(1.-smoothstep(7.1,7.31,abs(apronAt.x)));
     c*=1.-.81*occlusion;
   }
   gl_FragColor=vec4(mist(p,c),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function granite(T,scene,street,light,passing,water,sight){
 const compact=scene.userData.touchAuto||scene.userData.lowPower;
 const buffer=new T.WebGLRenderTarget(1,1,compact?{format:T.RGBFormat,type:T.HalfFloatType,internalFormat:'R11F_G11F_B10F'}:{type:T.HalfFloatType});
 const r=reflectPlane(T),reflecting={value:0},finishReady={value:0},blur=new T.Vector2();
 const polish=streetPlate(T,finish,undefined,()=>finishReady.value=1);
 polish.wrapS=polish.wrapT=T.RepeatWrapping;
 const material=new T.ShaderMaterial({uniforms:{...light.shared,...water.uniforms,
   opening:{value:new T.Vector4(subway.x,subway.z+.5*subway.length,.5*subway.width,.5*subway.length)},
   finishReady,finish:{value:polish},mirror:{value:r.matrix},reflecting,puddle:{value:buffer.texture},blur:{value:blur}},
   vertexShader:`attribute vec4 tag;
     varying vec3 p,N;varying vec4 code;
     void main(){p=position;N=normal;code=tag;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:rain});
 const v=panels(T);
 v.cap([[-1100,-1100],[1100,-1100],[1100,1100],[-1100,1100]],-.131,[0,0,0,0]);
 for(const {points} of street.islands){
   v.cap(points,0,[1,0,0,0]);v.rim(points,-.146,0,[2,0,0,0])
 }
 const surface=v.draw(scene,material);
 let since=-1;
 const last=new T.Quaternion(),at=new T.Vector3();
 function reflect(renderer,camera){
   light.irradiate(renderer,camera);
   const windowDrew=passing.draw(renderer,camera);
   const {lowPower:low,touchAuto:touch}=scene.userData;
   if(low||camera.position.y<.081||sight.inside(camera)){reflecting.value=0;return}
   if(touch&&windowDrew&&reflecting.value)return;
   const t=1000*light.frame;
   const rScale=Math.max(.25,scene.userData.perf?.reflectionScale??1);
   const interval=(touch?66:29)/rScale;
   const {width,height}=renderer.domElement,scale=Math.min(touch?.30:.525,(touch?360:737)/Math.max(width,height));
   if(reflecting.value&&t-since<interval&&Math.abs(last.dot(camera.quaternion))>(touch?.996:.99927)&&
      at.distanceToSquared(camera.position)<(touch?.25:.092)&&buffer.width===Math.round(width*scale)&&buffer.height===Math.round(height*scale))return;
   if(!r.set(camera,-.131)){reflecting.value=0;return}
   buffer.setSize(Math.max(2,Math.round(width*scale)),Math.max(2,Math.round(height*scale)));
   blur.set(1/buffer.width,1/buffer.height);
   const old=renderer.getRenderTarget();
   surface.visible=false;
   try{
     sight.select(r.eye);
     renderer.setRenderTarget(buffer);renderer.render(scene,r.eye);
     since=t;last.copy(camera.quaternion);at.copy(camera.position);reflecting.value=1
   }finally{renderer.setRenderTarget(old);surface.visible=true}
 }
 return {draw(renderer,camera){camera.updateMatrixWorld();reflect(renderer,camera);sight.select(camera)},water,dispose(){buffer.dispose();light.dispose();passing.dispose()}}
}
