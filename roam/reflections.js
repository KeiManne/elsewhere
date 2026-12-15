import {Reflector} from 'three/examples/jsm/objects/Reflector.js';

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
     void main(){
       if(tap.w<=0.||strength==0.)discard;
       vec2 uv=tap.xy/tap.w;
       vec3 eye=normalize(cameraPosition-world);
       float grazing=pow(1.-min(1.,abs(${metal||water?'eye.y':'eye.z'})),4.);
       ${water?`
         vec2 v=floor(world.xz*24.)/24.;
         float chop=sin(8.3*v.y+clock*1.6+v.x)+.62*cos(v.x*3.-clock+sin(4.*v.y));
         uv.y+=.011*chop+.0032*sin(19.*v.y+7.*v.x-2.*clock);
         uv.x+=.0044*sin(3.5*v.x+clock*.7+v.y);
         float opacity=.092+.59*sqrt(grazing)+.021*chop;
       `:metal?`
         float grain=fract(sin(dot(floor(world.xz*vec2(13.,121.)),vec2(13.4,7.9)))*392.);
         uv.y+=.003*(grain-.5);
         float opacity=(.095+.28*grazing)*(.75+.35*grain);
       `:`float opacity=.12+.34*grazing;`}
       if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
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
 panel.material.transparent=true;panel.material.depthWrite=false;panel.renderOrder=1;
 if(metal||water)panel.rotation.x=-Math.PI/2;
 panel.onBeforeRender=function(renderer,area,eye){
   u.strength.value=0;
   const target=renderer.getRenderTarget();
   // The normal camera also renders to an offscreen colour buffer. Only skip
   // secondary views (including a reflection of this reflector).
   if(!renderer.autoClear||target&&target!==area.userData.mainView||area.userData.lowPower)return;
   if(!renderer.extensions.has('EXT_color_buffer_float'))this.getRenderTarget().texture.type=T.UnsignedByteType;
   pass.call(this,renderer,area,eye);
   u.strength.value=panel.userData.opacity??1
 };
 scene.add(panel);
 return panel
}

