import {reliefMap} from './relief.js';
import oak from './surfaces/oak.webp';
import hide from './surfaces/grainLeather.webp';
import steel from './surfaces/brushed.webp';
import {coastalFinish} from './streetGloss.js';

// Physical repeat distance, albedo contrast, normal strength and variation
// in roughness. These are data textures. A missing sheet leaves the paint
// and the lighting intact.
const stock={
 oak:[oak,.973,1.41,.53,.46],
 hide:[hide,.427,1.27,.83,.64],
 steel:[steel,.614,.693,.31,.69]
};
export function finish(T,scene,material,kind,coast,pending){
 const [url,metres,dye,depth,coat]=stock[kind],data=reliefMap(T,scene,url,!!pending);
 if(pending)pending.add(data.load);
 const prev=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.stockMap=data.plate;
 material.customProgramCacheKey=()=>key+(coast?':pier':':stock');
 material.onBeforeCompile=function(shader,renderer){
   prev.call(this,shader,renderer);
   Object.assign(shader.uniforms,coast,{stockMap:{value:data.plate},stockReady:data.loaded,
     stockScale:{value:[1/metres,dye,depth,coat]}});
   const pass='varying vec2 cutUV;varying vec3 cutU,cutV,cutP;\n';
   // Keep the texture in metres, attached to the piece through every
   // rotation. Adjacent boards take different cuts from the same log.
   shader.vertexShader=pass+shader.vertexShader.replace('#include <project_vertex>',`
     mat4 piece=modelMatrix;
     vec2 offset=vec2(0.);
     #ifdef USE_INSTANCING
       piece*=instanceMatrix;
       offset=fract(instanceMatrix[3].xz*vec2(.137,.737));
     #endif
     mat3 axes=mat3(viewMatrix*piece);
     vec3 lengths=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
     vec3 nCut=abs(normal);
     vec3 u=nCut.x>max(nCut.z,nCut.y)?vec3(0.,0.,1.):vec3(1.,0.,0.);
     vec3 v=nCut.y>=max(nCut.x,nCut.z)?vec3(0.,0.,1.):vec3(0.,1.,0.);
     vec3 local=transformed*lengths;
     if(dot(u,lengths)<dot(v,lengths)){vec3 w=u;u=v;v=w;}
     cutUV=vec2(dot(local,u),dot(local,v))+offset;
     cutU=normalize(axes*u);cutV=normalize(axes*v);
     cutP=(piece*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   shader.fragmentShader=pass+(coast?coastalFinish:'')+
     'uniform sampler2D stockMap;uniform float stockReady;uniform vec4 stockScale;\n'+
     shader.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     float nearby=1.-smoothstep(12.,34.,length(cameraPosition-cutP));
     if(nearby>0.){
       vec4 grain=(texture2D(stockMap,cutUV*stockScale.x)-.5)*stockReady*nearby;
       diffuseColor.rgb*=clamp(1.+grain.r*stockScale.y,.23,1.68);
       vec3 slope=cutU*grain.g+cutV*grain.b;
       normal=normalize(normal+(slope-normal*dot(normal,slope))*stockScale.z);
       roughnessFactor=clamp(roughnessFactor+stockScale.w*grain.a,.11,.97);
     }`);
   if(coast)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(nearby>0.)outgoingLight+=nearby*coastLobe(cutP,inverseTransformDirection(normal,viewMatrix),
       diffuseColor.rgb,reflectedLight.directDiffuse,roughnessFactor,metalnessFactor);
     #include <opaque_fragment>`)
 };
 return material
}
