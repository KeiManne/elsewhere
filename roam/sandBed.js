// Each pressure lobe has a centre in metres, inverse squared radius and
// signed lift. Its first two derivatives vanish at the edge. The tyres,
// skimming sand and terrain all sample the same eight lobes.
export function sandBed(T){
 const lobes=Array.from({length:8},()=>new T.Vector4(0,0,0,0));
 const shade=new T.Vector4(0,0,0,0);
 const uniforms={lobes:{value:lobes},shadeHead:{value:shade}};
 function lift(x,z){
   if(!shade.z)return 0;
   let y=0;
   for(const l of lobes){
     const q=1-((x-l.x)**2+(z-l.y)**2)*l.z;
     if(q>0)y+=l.w*q*q*q
   }
   return y
 }
 return {uniforms,lift,shade,
   set(i,x,z,rise,radius){lobes[i].set(x,z,1/(radius*radius),rise)},
   clear(){shade.set(0,0,0,0);for(const l of lobes)l.w=0}
 }
}

export const displacement=`
 uniform vec4 lobes[8],shadeHead;
 vec3 upheaval(vec2 p){
   vec3 result=vec3(0.);
   if(shadeHead.z>0.){
     for(int i=0;i<8;i++){
       vec4 l=lobes[i];
       vec2 d=p-l.xy;
       float q=max(0.,1.-dot(d,d)*l.z);
       result+=l.w*q*q*vec3(q,-6.*l.z*d);
     }
   }
   return result;
 }
`;
