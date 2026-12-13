// Three-bounce indirect light from the authored room meshes. The floor map
// resolves the line of a cupboard or a low coffee table. The volume follows
// moving surfaces, so a hand or a glass can cross from one pool to the next.
import maps from './roomLight.json' with {type:'json'};

export function roomMaps(T,id,dusk={value:0}){
 const data=maps[id],bytes=Uint8Array.from(atob(data.data),ch=>ch.charCodeAt(0));
 const floor=new T.DataTexture(bytes.subarray(0,96*96*4),96,96);
 const grid=new T.Data3DTexture(bytes.subarray(96*96*4),16,8,16);
 for(const texture of [floor,grid]){
   texture.minFilter=texture.magFilter=T.LinearFilter;
   texture.format=T.RGBAFormat;texture.needsUpdate=true
 }
 const origin=new T.Vector3(...data.origin),size=new T.Vector3(...data.size);
 return {
   bakedFloor:{value:floor},bounceVolume:{value:grid},roomOrigin:{value:origin},roomSize:{value:size},nightfall:dusk
 };
}
export function roomLight(T,scene,id,dusk){
 const lighting=roomMaps(T,id,dusk);
 const visited=new Set();
 scene.traverse(mesh=>{
   if(!mesh.isMesh||mesh.isReflector)return;
   const m=mesh.material;
   if(!m||visited.has(m))return;
   const bar=m.isMeshBasicMaterial&&m.vertexColors&&['surface','polish'].includes(m.customProgramCacheKey());
   const shop=id==='mart'&&m.userData.shop;
   if(!bar&&!shop&&!m.isMeshStandardMaterial&&!m.isMeshPhongMaterial)return;
   visited.add(m);
   const shade=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-roomLight-'+id;
   m.onBeforeCompile=shader=>{
     shade.call(m,shader);
     Object.assign(shader.uniforms,lighting);
     shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       roomPoint=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
     `);
     shader.fragmentShader=`
       varying vec3 roomPoint;
       uniform highp sampler3D bounceVolume;
       uniform sampler2D bakedFloor;
       uniform vec3 roomOrigin,roomSize;
       uniform float nightfall;
       float windowAt(vec3 p){
         vec3 uvw=(p-roomOrigin)/roomSize;
         float sun=texture(bounceVolume,uvw).a;
         if(p.y<.24)sun=mix(texture2D(bakedFloor,uvw.xz).a,sun,smoothstep(.046,.24,p.y));
         return sun;
       }
       vec3 irradianceAt(vec3 p){
         vec3 uvw=(p-roomOrigin)/roomSize;
         vec3 e=texture(bounceVolume,uvw).rgb;
         if(p.y<.19)e=mix(texture2D(bakedFloor,uvw.xz).rgb,e,smoothstep(.016,.19,p.y));
         vec3 outside=max(abs(uvw-.5)-.5,0.);
         return e*e*(1.-smoothstep(.0,.035,length(outside)))*(1.-nightfall*.94);
       }
     `+shader.fragmentShader;
     if(shop){
       shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
         float through=windowAt(roomPoint);
         outgoingLight*=mix(vec3(.64,.72,.86),vec3(1.275,1.107,.91),through);
         outgoingLight+=diffuseColor.rgb*1.55*irradianceAt(roomPoint);
         #include <opaque_fragment>
       `);
     }else if(id==='volga'){
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         float through=windowAt(roomPoint);
         float floorWeight=1.-smoothstep(.055,.35,roomPoint.y);
         reflectedLight.directDiffuse*=mix(.59-.28*floorWeight,1.,through);
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.72*irradianceAt(roomPoint)
           +vec3(1.14,.556,.164)*through*(.81*floorWeight+.13));
         #include <aomap_fragment>
       `);
     }else if(bar){
       shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb=diffuseColor.rgb*lit',`
         lit=lit*.78+1.52*irradianceAt(roomPoint);
         diffuseColor.rgb=diffuseColor.rgb*lit`);
     }else{
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         reflectedLight.indirectDiffuse+=1.38*diffuseColor.rgb*irradianceAt(roomPoint);
         #include <aomap_fragment>
       `)
     }
   }
 });
 return ()=>{lighting.bakedFloor.value.dispose();lighting.bounceVolume.value.dispose()}
}
