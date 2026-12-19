import {streetPlate} from './streetPlate.js';

// The image is data, not sRGB. R contains albedo variation and cavity shade.
// GB contain the first two components of the tangent-space normal.
const libraries=new WeakMap();
export function reliefMap(T,scene,url,defer=false){
 let library=libraries.get(scene);
 if(!library){library=new Map();libraries.set(scene,library)}
 if(library.has(url))return library.get(url);
 const loaded={value:0};
 const plate=new T.Texture();
 let started=false;
 function load(){
   if(started||typeof url!=='string'||!url||typeof document==='undefined')return;
   started=true;
   streetPlate(T,url,plate,()=>{loaded.value=1})
 }
 if(!defer)load();
 plate.wrapS=plate.wrapT=T.RepeatWrapping;plate.anisotropy=scene.userData?.lowPower===false?8:4;
 const data={plate,loaded,load};library.set(url,data);return data
}


// Laminae wrap the corners of the outcrop. The coarse cut changes the
// height of the beds, while the fine cut chips through their exposed rims.
const laminae=`
     vec3 wadi=surfaceAt;
     float span=wadi.x*.71+wadi.z*.49;
     float seam=wadi.y+.11*wadi.x-.075*wadi.z+.39*sin(.54*span)+.42*fold.r+.036*pore;
     vec3 flake=texture2D(reliefMap,vec2(span-.27*wadi.y,seam)*.91).rgb-.5;
     float detail=1.-smoothstep(.027,.19,fwidth(seam));
     float line=seam*3.1+.44*flake.r+.16*sin(span*2.52);
     float shelf=smoothstep(.56,.995,cos(line*2.7+.52*sin(line*3.7)));
     float grain=flake.r*(.53+.39*detail)+.54*fold.r;
     float lamina=(.11+.36*shelf)*detail*max(0.,1.+grain*1.56);
     float face=(1.-weight.y*.82)*reliefReady;
     diffuseColor.rgb*=1.+face*(clamp(grain,-.42,.48)+vec3(.86,.95,1.07)*lamina);
     vec3 vein=vec3(flake.g,flake.b,flake.g*.52+flake.b*.35);
     vein-=fieldN*dot(fieldN,vein);
     grainN+=face*detail*(.48+.33*shelf)*vein;`;

// Sample across the corners of the baked and instanced meshes without
// requiring UV islands. Lighting stays in the material's normal BRDF.
export function weather(mat,data,metres,contrast,depth,bedded=false){
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.reliefMap=data.plate; // owned by the scene, warmed and disposed with it
 mat.customProgramCacheKey=()=>key+(bedded?':beds':':relief');
 mat.onBeforeCompile=function(shader,renderer){
   previous.call(this,shader,renderer);
   shader.uniforms.reliefMap={value:data.plate};
   shader.uniforms.reliefReady=data.loaded;
   shader.uniforms.reliefScale={value:[1/metres,contrast,depth]};
   shader.vertexShader='varying vec3 surfaceAt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     vec4 localPoint=vec4(transformed,1.);
     #ifdef USE_INSTANCING
       localPoint=instanceMatrix*localPoint;
     #endif
     surfaceAt=(modelMatrix*localPoint).xyz;
     #include <project_vertex>`);
   shader.fragmentShader='varying vec3 surfaceAt;uniform sampler2D reliefMap;uniform float reliefReady;uniform vec3 reliefScale;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 fieldN=inverseTransformDirection(normal,viewMatrix);
     vec3 weight=fieldN*fieldN;weight*=weight*weight;
     weight/=max(.001,dot(weight,vec3(1.)));
     vec3 stonePos=surfaceAt*reliefScale.x;
     vec2 strataUV=vec2(stonePos.x+.69*stonePos.z,stonePos.y+.25*stonePos.z);
     vec3 fold=texture2D(reliefMap,strataUV*.371).rgb-.5;
     stonePos+=.052*fold.gbr;
     vec3 aX=texture2D(reliefMap,stonePos.zy).rgb-.5;
     vec3 aY=texture2D(reliefMap,stonePos.xz).rgb-.5;
     vec3 aZ=texture2D(reliefMap,stonePos.xy).rgb-.5;
     float pore=dot(vec3(aX.r,aY.r,aZ.r),weight)+.38*fold.r;
     diffuseColor.rgb*=clamp(1.+reliefReady*reliefScale.y*pore,.19,1.74);
     vec3 grainN=vec3(0.,aX.b,aX.g)*weight.x+vec3(aY.g,0.,aY.b)*weight.y+vec3(aZ.g,aZ.b,0.)*weight.z;
     grainN-=fieldN*dot(fieldN,grainN);
     ${bedded?laminae:''}
     normal=normalize(normal+mat3(viewMatrix)*grainN*reliefScale.z*reliefReady);
   `)
 };
 return mat
}
