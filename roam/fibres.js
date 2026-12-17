import swatch from './surfaces/twill.webp';
import {reliefMap} from './relief.js';

// Keep the grain attached to model space, including when an arm swings
// under a different lamp. One small sheet for everyone in the room.
export function fibres(T,room){
 const {plate,loaded}=reliefMap(T,room,swatch);
 return {weaveMap:{value:plate},weaveReady:loaded}
}

export const weave=`
 uniform sampler2D weaveMap;
 uniform float weaveReady;
 float swatch(vec2 p,vec2 corner,float mean){
   vec2 tile=1.-abs(fract(.5*p)*2.-1.);
   vec2 st=.5*corner+.022+tile*.456;
   float grey=textureGrad(weaveMap,st,dFdx(p)*.456,dFdy(p)*.456).g;
   return (grey-mean)*weaveReady;
 }
 float leatherGrain(vec3 p){
   return swatch((p.xz+vec2(.322,-.817)*p.y)*12.6,vec2(0.,1.),.467);
 }
 float denim(vec2 uv){return swatch(uv*6.27,vec2(1.),.129);}
 float linen(vec2 uv){return swatch(uv*7.3,vec2(0.),.714);}
 float lock(vec2 uv){return swatch(uv,vec2(1.,0.),.086);}
`;
