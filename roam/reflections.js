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
     ${water?riverWake:''}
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
       `:''}
       gl_FragColor=vec4(col,opacity*strength);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 };
 const panel=new Reflector(geometry,{textureWidth:water?640:metal?512:384,textureHeight:water?448:288,multisample:0,clipBias:.0001,shader});
 const pass=panel.onBeforeRender,u=panel.material.uniforms;
 const next=water?mirrorFrame(T,24,1.16):metal?mirrorFrame(T,24,1.1):null;
 panel.material.transparent=true;panel.material.depthWrite=false;panel.renderOrder=1;
 if(metal||water)panel.rotation.x=-Math.PI/2;
 panel.onBeforeRender=function(renderer,area,eye){
   u.strength.value=0;
   const target=renderer.getRenderTarget();
   // The normal camera also renders to an offscreen colour buffer. Only skip
   // secondary views (including a reflection of this reflector).
   if(!renderer.autoClear||target&&target!==area.userData.mainView||area.userData.lowPower)return;
   if(!renderer.extensions.has('EXT_color_buffer_float'))this.getRenderTarget().texture.type=T.UnsignedByteType;
   if(water&&eye.position.y<=panel.position.y)return;
   const view=water||metal&&area.userData.touchAuto?next(eye,panel.userData.seconds,panel.userData.revision):eye;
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
