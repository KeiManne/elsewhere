import {streetPlate} from './streetPlate.js';

// Two HDR street photographs per district. The second one takes over
// heading north. Both live in one mipmapped sheet, local to this visit.
export function streetLamps(T,shared,url,x,z,nextX,nextZ,height){
 const streetReady={value:0},tex=streetPlate(T,url,undefined,()=>streetReady.value=1);
 tex.wrapS=T.RepeatWrapping;
 Object.assign(shared,{streetReady,streetLights:{value:tex},streetEyes:{value:new T.Vector4(x,z,nextX,nextZ)},streetHeight:{value:height}})
}

export const streetGloss=`
 uniform sampler2D streetLights;
 uniform vec4 streetEyes;
 uniform float streetHeight,streetReady;
 vec3 skyStrip(vec3 p,vec3 r,float lod,vec2 anchor,float row){
   // Finite distance to the opposite facade. Compress the offset as
   // the car leaves that block so the reflection never turns inside out.
   vec3 off=p-vec3(anchor.x,streetHeight,anchor.y);
   vec3 d=normalize(r+off*inversesqrt(484.+1.49*dot(off,off)));
   vec2 uv=vec2(atan(d.z,d.x),asin(clamp(d.y,-.99,.99)))*.15915494+vec2(.5,row);
   #ifdef COAST_MIP
     lod=max(0.,lod+log2(float(textureSize(streetLights,0).x)/512.));
   #endif
   vec3 c=textureLod(streetLights,uv,lod).rgb;
   return c*c*5.;
 }
 vec3 streetView(vec3 p,vec3 r,float lod){
   float blend=smoothstep(.31,.69,(p.z-streetEyes.y)/(streetEyes.w-streetEyes.y));
   vec3 c=vec3(0.);
   if(blend<1.)c=skyStrip(p,r,lod,streetEyes.xy,.75);
   if(blend>0.)c=mix(c,skyStrip(p,r,lod,streetEyes.zw,.25),blend);
   return c;
 }
`;

// The panorama is the soft lobe. Use the existing shadowed light at the
// fragment to gate the sun glint, including under the shop awnings.
export const coastalFinish='\n#define COAST_MIP\n'+streetGloss+`
 vec3 coastLobe(vec3 p,vec3 n,vec3 tint,vec3 lit,float rough,float alloy){
   vec3 eye=normalize(cameraPosition-p);
   vec3 ray=reflect(-eye,n);
   float facing=clamp(dot(eye,n),0.,1.);
   vec3 base=mix(vec3(.044),.19+.81*tint,alloy);
   vec3 edge=mix(base,max(base,vec3(1.-.62*rough)),pow(1.-facing,5.));
   vec3 env=streetView(p,ray,1.1+rough*5.6);
   float exponent=exp2(10.7-8.1*rough);
   float shine=pow(max(0.,dot(ray,normalize(vec3(-.21,.205,-1.)))),exponent);
   float direct=clamp(dot(lit,vec3(.41,.47,.12))/(.025+dot(tint,vec3(.41,.47,.12))),0.,1.);
   vec3 solar=vec3(1.,.69,.31)*(exponent*.095+1.)*shine*direct;
   return edge*(solar+env*streetReady*1.37)*(1.-.56*rough);
 }
`;
