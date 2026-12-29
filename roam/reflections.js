import {mirrorFrame} from './reflectPlane.js';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';

// The same four splashes move the sun, foam and reflected bank.
export const riverWake=`
  uniform vec3 rings[4];
  vec3 wakeAt(vec2 q){
    vec3 result=vec3(0.);
    for(int i=0;i<4;i++){
      float age=rings[i].z;
      if(age>=1.4)continue;
      vec2 radial=q-rings[i].xy;
      float d=length(radial),wave=d-sqrt(age)*1.24;
      float roll=wave<-.105?wave+.21:wave;
      float fade=(1.-age*.714)*smoothstep(0.,.06,d);
      float crest=fade*(1.-smoothstep(.012,.094,abs(roll)));
      result.xy+=radial/max(.001,d)*roll*(24.*crest);
      result.z+=crest;
    }
    return result;
  }`;

// The apron's finish follows the flex of each four-by-six metre plate.
// Opposing edges of a bolted plate stay fixed when the centre deflects.
const brushedSteel=`
 uniform vec4 bumps[3],scar;
 vec2 panelSlope(vec2 p){
   vec2 bend=vec2(0.);
   for(int i=0;i<3;i++){
     vec4 hit=bumps[i];
     if(hit.w==0.)continue;
     vec2 v=p-hit.xy;
     float r2=dot(v,v);
     if(r2>=49.)continue;
     float d=sqrt(r2+.001),lag=hit.z-d/23.;
     if(lag<=0.)continue;
     float edge=1.-d/7.;
     float response=min(1.,lag*14.)*exp(-max(0.,lag-.13)*6.);
     bend+=hit.w*edge*edge*response*sin(31.*lag)*v/d;
   }
   vec2 seam=abs(fract(p/vec2(4.,6.)+vec2(0.,.5))-.5);
   return bend*smoothstep(vec2(.009),vec2(.19),seam);
 }
`;

// One small reflected view per room. Reflections get softer across brushed metal
// and break into blocks on water. Reflected cameras never launch another pass.
export function reflection(T,scene,geometry,surface){
 const water=surface==='river',metal=surface==='deck';
 const shader={
   uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},clock:{value:0},strength:{value:0}},
   vertexShader:`uniform mat4 textureMatrix;
     varying vec4 tap;varying vec3 world;
     void main(){
       vec4 p=vec4(position,1.);
       tap=textureMatrix*p;
       world=(modelMatrix*p).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
     }`,
   fragmentShader:`uniform sampler2D tDiffuse;uniform float strength,clock;
     varying vec4 tap;varying vec3 world;
     ${water?riverWake:metal?brushedSteel:''}
     void main(){
       if(tap.w<=0.||strength==0.)discard;
       vec2 uv=tap.xy/tap.w;
       vec3 eye=normalize(cameraPosition-world);
       float grazing=pow(1.-min(1.,abs(${metal||water?'eye.y':'eye.z'})),4.);
       ${water?`
         vec2 v=floor(world.xz*40.)/40.;
         vec3 splash=wakeAt(world.xz);
         float drift=sin(v.x*3.21-clock*1.4+sin(v.y*3.6+clock*.68));
         float chop=cos(v.y*11.+1.35*clock+v.x*1.91);
         vec2 slope=vec2(drift,chop)+.32*sin(19.*v.y+7.*v.x-2.*clock)+splash.xy*2.6;
         vec2 shear=(mat3(viewMatrix)*vec3(slope.x,0.,slope.y)).xy;
         uv+=vec2(.0039*shear.x,.005*shear.y+.0065*(chop+.31*drift));
         float opacity=(.046+.66*grazing+.02*chop)*(1.-.54*min(1.,splash.z));
       `:metal?`
         float grain=fract(sin(dot(floor(world.xz*vec2(13.,121.)),vec2(13.4,7.9)))*392.);
         uv.y+=.003*(grain-.5);
         vec2 bend=panelSlope(world.xz);
         uv+=.023*(mat3(viewMatrix)*vec3(bend.x,0.,bend.y)).xy;
         float opacity=(.095+.28*grazing)*(.75+.35*grain);
       `:`float opacity=.12+.34*grazing;`}
       if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
       ${water?`vec2 edge=min(uv,1.-uv);
       opacity*=smoothstep(.0,.046,min(edge.x,edge.y));`:''}
       vec3 col=texture2D(tDiffuse,uv).rgb;
       ${metal?`
         vec2 blur=vec2(.001,.006+.012*(1.-grazing));
         col=(col*2.+texture2D(tDiffuse,uv-blur).rgb+texture2D(tDiffuse,uv+blur).rgb
              +texture2D(tDiffuse,uv-2.*blur).rgb+texture2D(tDiffuse,uv+2.*blur).rgb)/6.;
         // A strike leaves a short bright abrasion which cools through
         // copper. Its ground position is independent of the camera.
         if(scar.w<4.7){
           vec2 delta=world.xz-scar.xy;
           vec2 arc=mat2(cos(scar.z),sin(scar.z),-sin(scar.z),cos(scar.z))*delta;
           float line=abs(arc.y-.53*arc.x*arc.x+.024*(grain-.5));
           float fade=(1.-smoothstep(.348,.688,abs(arc.x)))*(1.-smoothstep(.28,4.7,scar.w));
           float mark=exp(-23.*line)*fade;
           float heat=exp(-scar.w*5.7);
           col=mix(col,vec3(.092,.038,.013)+vec3(4.,1.44,.23)*heat,mark);
           opacity=max(opacity,mark);
         }
       `:''}
       gl_FragColor=vec4(col,opacity*strength);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 };
 if(metal){
   shader.uniforms.bumps={value:new Float32Array(12)};
   shader.uniforms.scar={value:new Float32Array([0,0,0,5])}
 }
 const compact=scene.userData.touchAuto||scene.userData.lowPower;
 const panel=new Reflector(geometry,{
   textureWidth:compact?(water?384:metal?320:256):(water?640:metal?512:384),
   textureHeight:compact?(water?256:metal?180:192):(water?448:288),
   multisample:0,clipBias:.0001,shader
 });
 const pass=panel.onBeforeRender,u=panel.material.uniforms,rt=panel.getRenderTarget();
 if(compact){rt.texture.format=T.RGBFormat;rt.texture.internalFormat='R11F_G11F_B10F'}
 const next=water?mirrorFrame(T,compact?15:24,1.16):metal?mirrorFrame(T,compact?15:24,1.1):mirrorFrame(T,15,1.08);
 panel.material.transparent=true;panel.material.depthWrite=false;panel.renderOrder=1;
 if(metal||water)panel.rotation.x=-Math.PI/2;
 panel.onBeforeRender=function(renderer,area,eye){
   u.strength.value=0;
   const target=renderer.getRenderTarget();
   // The normal camera also renders to an offscreen colour buffer. Only skip
   // secondary views (including a reflection of this reflector).
   if(!renderer.autoClear||target&&target!==area.userData.mainView||area.userData.lowPower)return;
   if(!renderer.extensions.has('EXT_color_buffer_float')){
     const tex=this.getRenderTarget().texture;
     tex.format=T.RGBAFormat;tex.internalFormat=null;tex.type=T.UnsignedByteType
   }
   if(water&&eye.position.y<=panel.position.y)return;
   const scale=area.userData.perf?.reflectionScale??1;
   const paced=water||area.userData.touchAuto||scale<1;
   const view=paced?next(eye,panel.userData.seconds??performance.now()*.001,panel.userData.revision,scale):eye;
   if(view){
     // The main camera has already updated every world transform.
     const update=area.matrixWorldAutoUpdate;
     area.matrixWorldAutoUpdate=false;
     try{pass.call(this,renderer,area,view)}
     finally{area.matrixWorldAutoUpdate=update}
   }
   u.strength.value=panel.userData.opacity??1
 };
 scene.add(panel);
 return panel
}
