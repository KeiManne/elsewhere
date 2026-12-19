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
