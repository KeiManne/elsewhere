// Three-bounce indirect light from the authored room meshes. The floor map
// resolves the line of a cupboard or a low coffee table. The volume follows
// moving surfaces, so a hand or a glass can cross from one pool to the next.
import {unpackLight} from './lightBytes.js';
import maps from './roomLight.json' with {type:'json'};

// The probe stores square-root radiance and distance. The first lookup
// places a nearby wall. The second sees it from the object's position.
export const probeGLSL=/* glsl */`
 vec2 glossCoord(vec3 r){
   return vec2(.5+atan(r.z,r.x+.000001)*.15915494,.5+asin(clamp(r.y,-1.,1.))*.31830989);
 }
 vec3 fromProbe(sampler2D plate,vec3 offset,vec3 ray,float lod){
   float depth=textureLod(plate,glossCoord(ray),2.).a;
   float t=max(.095,24.*depth*depth-dot(ray,offset));
   vec3 hit=normalize(offset+ray*t);
   vec3 radiance=textureLod(plate,glossCoord(hit),lod).rgb;
   return 4.25*radiance*radiance;
 }
`;
export const glossGLSL=probeGLSL+`
 uniform sampler2D roomGloss;
 uniform vec3 glossEye;
 vec3 roomReflection(vec3 p,vec3 r,float rough){
   float depth=textureLod(roomGloss,glossCoord(r),1.).a;
   vec3 offset=p-glossEye;
   float t=max(.085,24.*depth*depth-dot(r,offset));
   vec3 hit=offset+r*t;
   vec3 dir=normalize(mix(hit,r*t,smoothstep(1.,4.,length(offset)/max(t,.1))));
   vec3 colour=textureLod(roomGloss,glossCoord(dir),clamp(rough*rough*6.+.26,.26,5.)).rgb;
   return 6.*colour*colour;
 }
`;

export function roomMaps(T,id,dusk={value:0},data=maps[id]){
 const bytes=unpackLight(data.data);
 const floor=new T.DataTexture(bytes.subarray(0,96*96*4),96,96);
 const grid=new T.Data3DTexture(bytes.subarray(96*96*4),16,8,16);
 for(const texture of [floor,grid]){
   texture.minFilter=texture.magFilter=T.LinearFilter;
   texture.format=T.RGBAFormat;texture.needsUpdate=true
 }
 const origin=new T.Vector3(...data.origin),size=new T.Vector3(...data.size);
 const reflection={};
 if(data.gloss){
   const tex=new T.DataTexture(unpackLight(data.gloss),128,64);
   tex.wrapS=T.RepeatWrapping;tex.generateMipmaps=true;
   tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
   reflection.roomGloss={value:tex};reflection.glossEye={value:new T.Vector3(...data.eye)}
 }
 return {
   ...reflection,
   bakedFloor:{value:floor},bounceVolume:{value:grid},roomOrigin:{value:origin},roomSize:{value:size},nightfall:dusk
 };
}
export function roomLight(T,scene,id,dusk,grain,probe){
 const lighting=roomMaps(T,id,dusk,probe);
 const visited=new Set();
 scene.traverse(mesh=>{
   if(!mesh.isMesh||mesh.isReflector)return;
   const m=mesh.material;
   if(!m||visited.has(m))return;
   const bar=m.isMeshBasicMaterial&&m.vertexColors&&['surface','polish'].includes(m.customProgramCacheKey());
   const shop=id==='mart'&&m.userData.shop;
   const finish=id==='jazz'&&m.userData.finish;
   if(finish==='tumbler'||finish==='listeningRoom'||m.userData.roomGlass){
     m.uniforms.roomGloss=lighting.roomGloss;m.uniforms.glossEye=lighting.glossEye;
     return
   }
   const leather=id==='gym'&&m.userData.leather;
   const polish=lighting.roomGloss&&m.isMeshStandardMaterial&&m.userData.polish;
   if(!bar&&!shop&&!m.isMeshStandardMaterial&&!m.isMeshPhongMaterial)return;
   visited.add(m);
   if((bar||leather)&&grain)m.reliefMap=grain.plate;
   const shade=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'-roomLight-'+id+(finish||'')+(leather?'-leather':'')+(polish?'-polish':'');
   m.onBeforeCompile=shader=>{
     shade.call(m,shader);
     Object.assign(shader.uniforms,lighting);
     shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       roomPoint=cameraPosition+(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;
     `);
     // The ring and the bar have their own overheads and bounced light.
     // Keep the pavement and the sky off the actors' faces in these rooms.
     shader.fragmentShader=`
       ${id==='gym'||id==='mart'||id==='jazz'?'#define INTERIOR_PORTRAIT':''}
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
     if(finish){
       // Only the horn, glassware and bottle use the lacquer reflection.
       // The pan follows the listener, so the highlight travels down the bell.
       const brass=finish==='brass'||finish==='horn';
       shader.fragmentShader=glossGLSL+shader.fragmentShader.replace('#include <opaque_fragment>',`
         vec3 N=inverseTransformDirection(normal,viewMatrix);
         vec3 V=normalize(cameraPosition-roomPoint);
         vec3 R=reflect(-V,N);
         float rim=pow(clamp(1.-dot(V,N),0.,1.),4.);
         vec3 room=roomReflection(roomPoint,R,${brass?'.18':'.11'});
         vec3 paper=normalize(vec3(-2.67,2.327,-.78)-roomPoint);
         vec3 bulb=normalize(vec3(-3.91,1.46,-.92)-roomPoint);
         float sun=smoothstep(.932,.984,dot(R,paper))+.75*smoothstep(.965,.998,dot(R,bulb));
         vec3 shine=vec3(1.,.681,.328)*sun+room*.87;
         ${brass?`
           float back=dot(R,normalize(vec3(-2.12,2.133,-3.146)-roomPoint));
           vec3 fire=vec3(1.,.356,.062)*smoothstep(.42,1.,back);
           outgoingLight=outgoingLight*.22+(shine+fire)*${finish==='horn'?'(diffuseColor.rgb*.722+sqrt(diffuseColor.rgb)*.49)':'vec3(1.1,.629,.26)'}+.094*rim;
         `:`
           outgoingLight=outgoingLight*.518+shine*(.43+rim)+rim*vec3(.463,.294,.131);
           diffuseColor.a=clamp(diffuseColor.a+sun*.38+rim*.45,0.,1.);
         `}
         #include <opaque_fragment>
       `);
     }else if(shop){
       shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
         float through=windowAt(roomPoint);
         outgoingLight*=mix(vec3(.47,.55,.727),vec3(1.54,1.23,.91),through);
         outgoingLight+=diffuseColor.rgb*1.17*irradianceAt(roomPoint);
         #include <opaque_fragment>
       `);
     }else if(id==='gym'){
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         // Beyond the warm ring, the bags and lower walls pick up cool
         // bounce from the mat and the roof lights.
         vec2 toRing=roomPoint.xz-vec2(-.65,-11.4);
         float ropeLine=1.-smoothstep(2.6,4.7,max(abs(toRing.x),abs(toRing.y)));
         float canvas=ropeLine*(1.-smoothstep(.04,.39,abs(roomPoint.y-.64)));
         vec3 bounce=irradianceAt(roomPoint+inverseTransformDirection(normal,viewMatrix)*.107);
         reflectedLight.directDiffuse*=mix(vec3(.367,.416,.496),vec3(.824,.844,.89),ropeLine);
         reflectedLight.indirectDiffuse*=.57;
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*(bounce*.93+vec3(.036,.014,.01)*canvas);
         #include <aomap_fragment>
       `);
       if(leather&&grain){
         shader.uniforms.leatherMap={value:grain.plate};shader.uniforms.hideReady=grain.loaded;
         shader.vertexShader='varying vec3 hidePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
           #include <begin_vertex>
           hidePoint=position;
         `);
         shader.fragmentShader='uniform sampler2D leatherMap; uniform float hideReady; varying vec3 hidePoint;\n'+glossGLSL+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
           #include <roughnessmap_fragment>
           // Follow the rounded knuckle in glove coordinates. Cross-fade the
           // side panels into the crown to avoid stretching on a closed fist.
           vec3 h=hidePoint*3.34;
           vec3 weights=pow(abs(normalize(cross(dFdx(h),dFdy(h)))),vec3(4.));
           weights/=max(.001,dot(weights,vec3(1.)));
           vec4 hide=(texture2D(leatherMap,h.zy)*weights.x+texture2D(leatherMap,h.xz)*weights.y+
             texture2D(leatherMap,h.xy)*weights.z-.5)*hideReady;
           float cuff=smoothstep(.19,.26,-hidePoint.y);
           float band=hidePoint.y+.396+hidePoint.x*hidePoint.x*.94;
           float pixel=min(.013,fwidth(band));
           float seam=1.-smoothstep(.0005,.0021+pixel,abs(band));
           float stitch=1.-smoothstep(.0003,.0012+pixel,abs(abs(band)-.0037));
           vec2 run=hidePoint.xz+vec2(0.,.009);
           float dash=fract(atan(run.x,run.y)*11.459156);
           stitch*=smoothstep(.08,.17,dash)*(1.-smoothstep(.68,.775,dash));
           float fine=1.-smoothstep(.001,.005,pixel);
           diffuseColor.rgb*=1.+cuff*(hide.r*1.378-.51*seam*fine);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.81,.65,.45),.66*stitch*fine*cuff);
           roughnessFactor=clamp(roughnessFactor+cuff*(hide.a*.83+.17*seam),.235,.91);
         `).replace('#include <normal_fragment_maps>',`
           #include <normal_fragment_maps>
           vec3 grainU=dFdx(vViewPosition),grainV=dFdy(vViewPosition);
           vec3 a=cross(normal,grainU),b=cross(grainV,normal);
           float det=dot(grainU,b);
           vec3 emboss=sign(det)*(dFdx(hide.r)*b+dFdy(hide.r)*a);
           normal=normalize(normal+emboss*(.00037*cuff/max(.00000002,abs(det))));
         `).replace('#include <opaque_fragment>',`
         vec3 surfaceNormal=inverseTransformDirection(normal,viewMatrix);
         vec3 eyeDirection=normalize(cameraPosition-roomPoint);
         vec3 reflected=reflect(-eyeDirection,surfaceNormal);
         float edge=pow(1.-clamp(dot(eyeDirection,surfaceNormal),0.,1.),3.);
         float leather=1.-smoothstep(.061,.22,vColor.r-vColor.g)*smoothstep(.007,.057,vColor.g-vColor.b);
         outgoingLight+=roomReflection(roomPoint,reflected,.39)*(.053+.29*edge)*leather;
         outgoingLight+=leather*edge*hide.g*.027;
         #include <opaque_fragment>
       `)
       }
     }else if(id==='mart'){
       // Cool fill reaches the clerk from the drinks case. A narrow warm
       // pool from the entrance falls on the other cheek and the brim.
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         vec3 normalInRoom=normalize((vec4(normal,0.)*viewMatrix).xyz);
         float nearGlass=windowAt(roomPoint);
         float fromStreet=max(0.,dot(normalInRoom,vec3(-.842,.36,.40)));
         float fromCooler=max(0.,dot(normalInRoom,vec3(.838,.466,.28)));
         float overhead=max(0.,dot(normalInRoom,vec3(-.14,.8,.583)));
         float shadow=smoothstep(.04,.79,roomPoint.y);
         reflectedLight.directDiffuse*=.18+.47*nearGlass;
         reflectedLight.indirectDiffuse*=vec3(.29,.32,.39);
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.94*irradianceAt(roomPoint)
           +vec3(1.56,.82,.38)*fromStreet*(.69+nearGlass)
           +vec3(.23,.47,.72)*fromCooler+vec3(.34,.31,.22)*overhead)*(.51+.49*shadow);
         #include <aomap_fragment>
       `);
     }else if(id==='volga'){
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         float through=windowAt(roomPoint);
         float floorWeight=1.-smoothstep(.055,.35,roomPoint.y);
         float rack=smoothstep(5.7,6.44,abs(roomPoint.x))*(1.-smoothstep(3.06,3.41,abs(roomPoint.z-.49)));
         float wash=1.-smoothstep(.04,.62,abs(fract((roomPoint.y-1.72)/.647+.5)-.48));
         float strip=rack*wash*smoothstep(1.04,1.66,roomPoint.y)*(1.-smoothstep(3.,3.31,roomPoint.y));
         reflectedLight.indirectDiffuse+=vec3(1.883,.579,.129)*strip*diffuseColor.rgb;
         // Only the direct sun casts a dynamic shadow. The lamp globes and
         // the three-bounce fill stay visible deep in the window reveals.
         reflectedLight.indirectDiffuse*=vec3(.31,.36,.51);
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*(.98*irradianceAt(roomPoint)+.035);
         #if NUM_DIR_LIGHT_SHADOWS == 0
           reflectedLight.directDiffuse*=mix(.38-.17*floorWeight,1.,through);
         #endif
         #include <aomap_fragment>
       `).replace('#include <opaque_fragment>',`
         #include <opaque_fragment>
         // The varnished desk and perimeter boards reflect the suite.
         // Leave the carpet, playing felt and clothes dry.
         vec3 worldN=inverseTransformDirection(normal,viewMatrix);
         // The blotter is 24 mm above the clear coat.
         float desk=(1.-smoothstep(.001,.004,abs(roomPoint.y-1.1395)))
           *(1.-smoothstep(2.41,2.5,abs(roomPoint.x)))*(1.-smoothstep(.73,.81,abs(roomPoint.z+2.74)));
         float floorboard=floorWeight*smoothstep(2.81,2.87,abs(roomPoint.x));
         gl_FragColor.a=1.+(.44*desk+.273*floorboard)*smoothstep(.9,.99,worldN.y);
       `);
     }else if(bar){
       if(grain){
         shader.uniforms.joinery={value:grain.plate};shader.uniforms.joineryReady=grain.loaded;
         shader.fragmentShader='uniform sampler2D joinery;uniform float joineryReady;\n'+shader.fragmentShader.replace('vec3 lit=',`
           vec2 face=abs(n.y)>.68?wPos.xz:(abs(n.x)>.68?wPos.zy:wPos.xy);
           vec3 grain=(texture2D(joinery,face*vec2(.52,1.7)).rgb-.5)*joineryReady;
           float timber=smoothstep(.002,.075,diffuseColor.r-diffuseColor.b);
           diffuseColor.rgb*=clamp(1.+grain.r*(.46+.93*timber),.39,1.62);
           n=normalize(n+vec3(grain.g,0.,grain.b)*timber*.83);
           vec3 lit=`)
       }
       shader.fragmentShader=shader.fragmentShader.replace('diffuseColor.rgb=diffuseColor.rgb*lit',`
         lit=lit*.78+1.52*irradianceAt(roomPoint);
         diffuseColor.rgb=diffuseColor.rgb*lit`);
       if(key==='polish'&&lighting.roomGloss){
         shader.fragmentShader=glossGLSL+shader.fragmentShader.replace('#include <opaque_fragment>',`
           vec3 E=normalize(cameraPosition-roomPoint),N=normalize(wNormal);
           float fresnel=1.-clamp(dot(E,N),0.,1.);
           float lacquer=smoothstep(.875,.98,N.y)*step(.075,roomPoint.y);
           vec3 refl=roomReflection(roomPoint,reflect(-E,N),.49-.18*lacquer);
           outgoingLight+=refl*vec3(.88,.654,.447)*(.048+.18*fresnel*fresnel+.109*lacquer);
           #include <opaque_fragment>
         `)
       }
     }else if(id==='jazz'){
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         // The counter lamp rakes the regular's cheek. The blue window
         // is a broad source over his right shoulder, above the bar.
         vec3 nRoom=inverseTransformDirection(normal,viewMatrix);
         float seat=smoothstep(-.57,-.113,roomPoint.z)*(1.-smoothstep(.35,.91,roomPoint.z))
           *(1.-smoothstep(-3.14,-2.81,roomPoint.x));
         vec3 desk=vec3(-3.922,1.47,-.92)-roomPoint;
         float local=max(0.,dot(normalize(desk),nRoom)+.16)/(.39+dot(desk,desk));
         float quay=max(0.,dot(nRoom,vec3(.85,.385,-.36)));
         vec3 table=vec3(1.33,.871,.527)*local+vec3(.286,.345,.432)*quay;
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*(1.38*irradianceAt(roomPoint)+seat*table);
         #include <aomap_fragment>
       `);
     }else{
       shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',`
         reflectedLight.indirectDiffuse+=1.38*diffuseColor.rgb*irradianceAt(roomPoint);
         #include <aomap_fragment>
       `)
     }
     if(polish){
       // A light moves across the corner of a fitting even when the thing
       // it reflects is behind the player. Leave the diffuse wood untouched.
       shader.fragmentShader=glossGLSL+shader.fragmentShader.replace('#include <opaque_fragment>',`
         vec3 enamelNormal=inverseTransformDirection(normal,viewMatrix);
         vec3 enamelView=normalize(cameraPosition-roomPoint);
         float grazing=pow(clamp(1.-dot(enamelView,enamelNormal),0.,1.),4.);
         vec3 f0=mix(vec3(.054),diffuseColor.rgb,metalnessFactor);
         vec3 environment=roomReflection(roomPoint,reflect(-enamelView,enamelNormal),roughnessFactor);
         outgoingLight+=environment*mix(f0,vec3(1.),grazing)*(1.42-.72*roughnessFactor)*(1.-.81*nightfall);
         #include <opaque_fragment>
       `)
     }
   }
 });
 return ()=>{lighting.bakedFloor.value.dispose();lighting.bounceVolume.value.dispose();lighting.roomGloss?.value.dispose()}
}
