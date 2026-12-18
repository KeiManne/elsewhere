import brick from './surfaces/kiln.jpg';
import {streetPlate} from './streetPlate.js';

// One repeat is 1.4 metres across. Aligned to world height so a course
// continues around corners and across independently batched piers.
export function kiln(T){
 const tex=streetPlate(T,brick);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
 return tex
}
export const firedClay=`
 uniform sampler2D brickwork;
 vec3 brickFace(vec2 wall,vec3 tint,out vec2 slope){
   vec3 firing=texture2D(brickwork,wall/1.4).grb;
   if(firing.g+firing.b<.01){slope=vec2(0.);return tint;}
   float clay=smoothstep(.262,.467,firing.r);
   slope=(firing.gb-.505)*1.86;
   vec3 lime=mix(vec3(.241,.19,.143),tint,.195);
   vec3 pigment=mix(lime,tint,clay);
   return pigment*clamp(.23+1.27*firing.r,.32,1.48);
 }
`;
