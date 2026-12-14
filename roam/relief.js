// The image is data, not sRGB. R contains albedo variation and cavity shade.
// GB contain the first two components of the tangent-space normal.
const libraries=new WeakMap();
export function reliefMap(T,scene,url){
 let library=libraries.get(scene);
 if(!library){library=new Map();libraries.set(scene,library)}
 if(library.has(url))return library.get(url);
 const loaded={value:0};
 const plate=typeof url==='string'&&url&&typeof document!=='undefined'?new T.TextureLoader().load(url,()=>{loaded.value=1}):new T.Texture();
 plate.wrapS=plate.wrapT=T.RepeatWrapping;plate.anisotropy=4;
 const data={plate,loaded};library.set(url,data);return data
}

// Sample across the corners of the baked and instanced meshes without
// requiring UV islands. Lighting stays in the material's normal BRDF.
export function weather(mat,data,metres,contrast,depth){
 const previous=mat.onBeforeCompile,key=mat.customProgramCacheKey();
 mat.reliefMap=data.plate; // owned by the scene, warmed and disposed with it
 mat.customProgramCacheKey=()=>key+':relief';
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
     normal=normalize(normal+mat3(viewMatrix)*grainN*reliefScale.z*reliefReady);
   `)
 };
 return mat
}
