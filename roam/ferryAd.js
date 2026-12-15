// Kev's paper ferry follows the take saved in the beach office.
export const ferryAd=`
 vec3 ferry(vec2 v,float t,float preview){
   float phase=preview>1.?t*6.2831853:0.;
   vec2 p=vec2(v.x*1.778-.323-1.151*t,v.y-.49+.012*sin(t*9.));
   p=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*p;
   p.x=abs(p.x);
   float a=smoothstep(-.005,.005,min(.026-p.y,min(p.y+.087,.352-p.x+p.y)));
   float b=smoothstep(-.006,.006,min(p.y-.018,.236-1.31*p.x-p.y));
   vec3 boat=mix(vec3(.946,.724,.444),vec3(1.48,1.278,1.01),step(.054,p.y+.4*p.x));
   vec3 field=mix(vec3(.038,.174,.223),vec3(1.06,.53,.28),smoothstep(.44,.449,v.y));
   return mix(field,boat,max(a,b));
 }`;
