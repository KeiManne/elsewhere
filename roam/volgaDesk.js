// The low window is behind the desk. Only the clear lacquer reflects
// the rest of the room. A soft shadow and red bounce follow the cases
// across the leather, including when directional shadows are disabled.
export function deskLight(T,material,parcel,gift){
 const large={value:new T.Vector4()},small={value:new T.Vector4()};
 const shade=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-blotter';
 material.onBeforeCompile=(s,r)=>{
   shade.call(material,s,r);
   s.uniforms.delivery=large;s.uniforms.keepsake=small;
   s.fragmentShader=`
     uniform vec4 delivery,keepsake;
     vec3 spill(vec3 p,vec4 box,float size) {
       vec2 q=p.xz-box.xz;
       float h=max(.0,box.y-p.y);
       vec2 halfSide=vec2(.234,.17)*size;
       // The box is 34 cm tall. As the lid swings back the edge
       // rises to 70 cm and the shadow reaches the front of the desk.
       vec2 spread=abs(q)-halfSide;
       float reach=length(max(vec2(0.),spread));
       float occlusion=exp(-reach*29.-16.*h);
       float reflected=exp(-length(vec2(reach,h))*9.)*(1.-occlusion);
       float sway=1.+.41*box.w;
       vec3 bounce=vec3(.156,.013,.023)*reflected*sway;
       #if NUM_DIR_LIGHT_SHADOWS == 0
         vec2 ray=vec2(1.035,3.686);
         float t=clamp(dot(q,ray)/dot(ray,ray),h,h+size*(.338+.35*box.w));
         float shade=length(max(vec2(.0),abs(q-ray*t)-halfSide));
         occlusion=max(occlusion,.53*(1.-smoothstep(.007,.088+.28*t,shade)));
       #endif
       return vec3(1.-.81*occlusion)+bounce;
     }
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
       if(abs(surfaceAt.y-1.152)<.014&&abs(surfaceAt.x)<2.431&&abs(surfaceAt.z+2.74)<.761){
         outgoingLight*=spill(surfaceAt,delivery,1.)*spill(surfaceAt,keepsake,.431);
       }
       #include <opaque_fragment>
     `)
 };
 return ()=>{
   const a=parcel.position,b=gift.position;
   large.value.set(a.x,parcel.visible?a.y:16,a.z,-Math.sin(parcel.children[1].rotation.x));
   small.value.set(b.x,gift.visible?b.y:16,b.z,0)
 }
}
