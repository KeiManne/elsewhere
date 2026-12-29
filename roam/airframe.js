import alloy from './surfaces/alloy.webp';
import {reliefMap} from './relief.js';
import {applyGoldTrim} from './skiffTrim.js';

// This metal travels with the airframe. On the curved cowls the joints
// run round the engine instead of switching projection across the crown.
export function plateHull(T,scene,material,cowls=false,opts={}){
 const skiff=cowls==='skiff',wing=cowls==='wing';
 if(skiff||wing)applyGoldTrim(material,{gold:opts.gold});
 const {plate,loaded}=reliefMap(T,scene,alloy);
 const apply=material.onBeforeCompile,code=material.customProgramCacheKey();
 material.reliefMap=plate;
 material.customProgramCacheKey=()=>code+':airframe:'+cowls;
 material.onBeforeCompile=function(shader,renderer){
   apply.call(this,shader,renderer);
   shader.uniforms.alloy={value:plate};shader.uniforms.alloyLoaded=loaded;
   shader.vertexShader='varying vec3 hullCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     hullCoord=position;
   `);
   shader.fragmentShader='uniform mat4 modelViewMatrix;uniform sampler2D alloy;uniform float alloyLoaded;varying vec3 hullCoord;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 skinPos=hullCoord;
     mat3 rotation=mat3(normalize(modelViewMatrix[0].xyz),normalize(modelViewMatrix[1].xyz),normalize(modelViewMatrix[2].xyz));
     vec3 hullN=normal*rotation;
     vec3 detail=vec3(0.);
     float face=0.;
     ${cowls&&!wing?`
     vec2 rad=vec2(abs(skinPos.x),skinPos.y)-${skiff?'vec2(.684,.716)':'vec2(7.271,4.258)'};
     if(abs(skinPos.x)>${skiff?'.32':'5.38'}&&dot(rad,rad)<${skiff?'.159':'3.79'}&&abs(hullN.z)<.75){
       float spin=atan(rad.y,rad.x+.00001)*.15915494;
       vec2 uv=vec2(skinPos.z*${skiff?'.49':'.104'}+.252,spin);
       vec2 dx=dFdx(uv),dy=dFdy(uv);
       vec3 samplePlate=textureGrad(alloy,uv,dx-round(dx),dy-round(dy)).rgb-.5;
       detail=vec3(normalize(vec2(-rad.y*sign(skinPos.x),rad.x)+.00001)*samplePlate.b,samplePlate.g);
       face=samplePlate.r;
     }else`:''}
     {
       vec3 weight=hullN*hullN;weight*=weight*weight;weight/=max(.001,dot(weight,vec3(1.)));
       vec3 uv=skinPos*${skiff||wing?'.58':'.122'};
       vec3 side=texture2D(alloy,uv.zy).rgb-.5;
       vec3 top=texture2D(alloy,uv.zx+.26).rgb-.5;
       vec3 nose=texture2D(alloy,uv.xy-.41).rgb-.5;
       face=dot(weight,vec3(side.r,top.r,nose.r));
       detail=vec3(0.,side.b,side.g)*weight.x+vec3(top.b,0.,top.g)*weight.y+vec3(nose.gb,0.)*weight.z;
     }
     float windowPane=step(.037,vColor.b)*step(vColor.r*2.61,vColor.b);
     float influence=alloyLoaded*(1.-windowPane);
     ${skiff?`// The saddle and boots share the moving batch with the cowls.
     influence*=.86*smoothstep(.23,.42,abs(skinPos.x)+.4*abs(skinPos.z))*smoothstep(.026,.154,vColor.r);`:''}
     normal=normalize(normal+rotation*(detail-hullN*dot(hullN,detail))*1.62*influence);
     diffuseColor.rgb*=mix(1.,clamp(.9+2.28*face,.13,1.45),influence);
     ${material.isMeshStandardMaterial?`roughnessFactor=mix(roughnessFactor,clamp(.49-.74*face,.31,.85),influence);
     roughnessFactor=mix(roughnessFactor,.161,windowPane);${skiff||wing?`
     if(goldTrimMask>.001)roughnessFactor=mix(roughnessFactor,max(.22,roughnessFactor-.22),goldTrimMask);`:''}`:''}
   `).replace('#include <opaque_fragment>',`
     // Pale reflections from the overhead ribs break at each pressed seam.
     vec3 axis=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float spec=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),3.);
     float strip=1.-smoothstep(.028,.061+fwidth(axis.y),abs(axis.y-.52+.116*axis.z));
     float strip2=1.-smoothstep(.009,.049+fwidth(axis.y),abs(axis.y-.61+.116*axis.z));
     ${skiff||wing?`// Follow the actual limb and the changing light of the nearest
     // body. The hemisphere light travels in view space with the normal.
     #if NUM_HEMI_LIGHTS > 0
       vec3 ray=reflect(-normalize(vViewPosition),normal);
       float altitude=dot(ray,hemisphereLights[0].direction);
       float edge=roughnessFactor*roughnessFactor+.02+fwidth(altitude);
       vec3 reflected=mix(hemisphereLights[0].groundColor,hemisphereLights[0].skyColor,smoothstep(-edge,edge,altitude));
       float glint=1.-smoothstep(0.,edge,abs(altitude));
       vec3 trimTint=mix(vec3(1.),vec3(1.24,1.08,.74),goldTrimMask);
       outgoingLight+=reflected*trimTint*(.039+(.47+.18*goldTrimMask)*spec+.102*glint)*max(.2,.83+face)*influence;
     #endif`:`
     outgoingLight+=vec3(.66,.804,1.)*(.031+.44*spec+.31*windowPane)*(.084+.57*strip+.88*strip2)*max(0.,.81+face);`}
     #include <opaque_fragment>`)
 }
 return material
}
