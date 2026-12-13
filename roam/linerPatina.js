// All the hard surfaces of a sorting robot share one PBR pass. The wear map
// is anchored in each joint's local frame, including when it's in the pack.
export function postalEnamel(T){
 let seed=7302;
 const size=128,grain=new Uint8Array(size*size*4);
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<grain.length;i+=4){
   grain[i]=255*random();grain[i+1]=255*random();grain[i+2]=255*random();grain[i+3]=255
 }
 const dirt=new T.DataTexture(grain,size,size);
 dirt.wrapS=dirt.wrapT=T.RepeatWrapping;dirt.magFilter=T.LinearFilter;
 dirt.minFilter=T.LinearMipMapLinearFilter;dirt.generateMipmaps=true;dirt.needsUpdate=true;
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.16});
 m.grain=dirt;
 m.onBeforeCompile=s=>{
   s.uniforms.wear={value:dirt};
   const common='varying vec3 panelPos; varying vec4 panelProfile;\n';
   s.vertexShader=common+'attribute vec4 machining;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     panelPos=position; panelProfile=machining;
   `);
   s.fragmentShader=common+'uniform sampler2D wear;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 at=panelPos.xy+vec2(.517,-.81)*panelPos.z;
     vec3 n=texture2D(wear,at*.49).rgb;
     float oil=texture2D(wear,at*.045).g;
     float scoring=texture2D(wear,at*vec2(.044,.804)).b;
     vec3 b=abs(panelProfile.xyz);
     float high=max(max(b.x,b.y),b.z);
     float bevel=smoothstep(.346,.485,b.x+b.y+b.z-high-min(b.x,min(b.y,b.z)));
     float metal=abs(panelProfile.a);
     float grazed=smoothstep(.81,.96,n.x*.56+oil*.28+scoring*.18+bevel*.31);
     float bare=grazed*(1.-metal);
     float patina=.68+.25*oil+.18*n.y+.075*scoring;
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.288,.238),bare*.91)*patina;
     diffuseColor.rgb*=1.-.29*smoothstep(.74,.97,oil)*(.32+.68*n.x);
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(.525+.18*(n.y-.5)+.17*(scoring-.5)-.21*metal-.155*bare,.19,.73);
   `).replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor=clamp(.11+metal*.66+bare*.61,.0,.85);
   `).replace('#include <opaque_fragment>',`
     // Broad hangar doors and two strips of cool overhead light reflected
     // in the brushed steel. No extra render pass or per-object cube maps.
     vec3 eye=normalize(vViewPosition);
     vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
     float grazing=pow(1.-max(0.,dot(eye,normal)),3.);
     float lamp=pow(max(0.,1.-abs(r.y-.58)),19.)+pow(max(0.,1.-abs(r.y-.29)),36.);
     float sun=pow(max(0.,dot(r,normalize(vec3(-.8,.29,-1.)))),9.);
     vec3 fill=mix(vec3(.058,.032,.037),vec3(.26,.38,.52),smoothstep(-.44,.81,r.y));
     vec3 spec=mix(vec3(.046),diffuseColor.rgb,metalnessFactor);
     outgoingLight+=spec*fill+(.14+metal*.42+bare*.28+grazing*.33)*
       (lamp*vec3(.58,.8,1.)+sun*vec3(.93,.58,.32))*(1.-roughnessFactor);
     outgoingLight+=grazing*vec3(.073,.112,.14)+.128*diffuseColor.rgb;
     #include <opaque_fragment>
   `)
 };
 return m
}
