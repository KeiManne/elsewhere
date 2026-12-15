import {roomMaps,glossGLSL} from './roomLight.js';
import {steps,well} from './terrain.js';

// The courts share a floor plan but face opposite ways. Both the receiver
// on the sand and the one on a moving sleeve use the same coordinates.
const court=/* glsl */`
 vec3 courtyard(vec3 p){
   return p.x<0.?p-vec3(${steps.x}.,${steps.y},${steps.z}.):
      (p-vec3(${well.x}.,${well.y},${well.z}.))*vec3(-1.,1.,-1.);
 }
 vec2 courtFloor(vec3 q){return (q.xz+vec2(12.,5.6))/vec2(24.,14.4);}
 float courtEdge(vec2 uv){return 1.-smoothstep(.36,.495,max(abs(uv.x-.5),abs(uv.y-.5)));}
 // Practical light down the sides of the entrance and along the lintel.
 // Use the nearest section of the strips as the emitter.
 vec3 lanterns(vec3 p,vec3 n){
   vec3 lamp=vec3(sign(p.x)*2.56,clamp(p.y,1.21,2.64),.16)-p;
   vec3 strip=vec3(clamp(p.x,-1.74,1.74),3.52,clamp(p.z,-4.42,-.38))-p;
   float flank=max(0.,dot(n,normalize(lamp)))/(.41+dot(lamp,lamp));
   float overhead=max(0.,dot(n,normalize(strip)))/(.65+dot(strip,strip));
   return vec3(1.,.522,.21)*(flank*.94+overhead*1.83);
 }
`;

export const courtSand=/* glsl */`
 uniform sampler2D stepsFloor,wellFloor,quayFloor;
 uniform vec3 quayMin,quaySize;
 ${court}
 vec3 courtyardSand(vec3 colour,vec3 p,float sun){
   if(abs(p.x)<20.){
     vec2 st=(p.xz-quayMin.xz)/quaySize.xz;
     float f=courtEdge(st);
     if(f<=0.)return colour;
     vec4 field=texture2D(quayFloor,st);
     float light=mix(.37+.62*field.a,1.,sun);
     return mix(colour,colour*light+vec3(.346,.317,.292)*field.rgb,f);
   }
   vec3 q=courtyard(p);
   vec2 coord=courtFloor(q);
   float fade=courtEdge(coord);
   if(fade<=0.)return colour;
   vec4 sampleLight=p.x<0.?texture2D(stepsFloor,coord):texture2D(wellFloor,coord);
   // RGB holds square-root radiance, alpha holds cosine-weighted sky access.
   float sky=smoothstep(.02,.76,sampleLight.a);
   vec3 shafts=lanterns(q,vec3(0.,1.,0.));
   vec3 outLight=colour*mix(.34+.56*sky,1.,sun);
   outLight+=vec3(.37,.345,.33)*sampleLight.rgb+.147*shafts;
   return mix(colour,outLight,fade);
 }
`;

export function courtLighting(T){
 const red=roomMaps(T,'steps'),salt=roomMaps(T,'well'),quay=roomMaps(T,'quay');
 const berth={quayMin:quay.roomOrigin,quaySize:quay.roomSize};
 const floors={stepsFloor:red.bakedFloor,wellFloor:salt.bakedFloor,quayFloor:quay.bakedFloor,...berth};
 const volumes={stepsSky:red.bounceVolume,wellSky:salt.bounceVolume};
 const touched=new Set();
 function light(root,port=false){
   root.traverse(mesh=>{
     const m=mesh.material;
     if(!m?.isMeshStandardMaterial||touched.has(m))return;
     touched.add(m);
     const before=m.onBeforeCompile,cache=m.customProgramCacheKey();
     m.customProgramCacheKey=()=>cache+(port?'-quay':'-courtyard');
     if(port){
       m.quayGI=quay.bounceVolume.value;
       m.onBeforeCompile=function(s,renderer){
         before.call(this,s,renderer);
         Object.assign(s.uniforms,berth,{quaySky:quay.bounceVolume});
         s.fragmentShader='uniform highp sampler3D quaySky;uniform vec3 quayMin,quaySize;\n'+s.fragmentShader;
         s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`
           #include <aomap_fragment>
           vec3 wn=inverseTransformDirection(normal,viewMatrix);
           vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
           vec3 uvw=(at+.27*wn-quayMin)/quaySize;
           vec3 farEdge=abs(uvw-.5);
           float quayWeight=(1.-smoothstep(.398,.5,max(farEdge.x,farEdge.z)))*(1.-smoothstep(.77,.997,uvw.y));
           vec4 field=texture(quaySky,uvw);
           reflectedLight.indirectDiffuse*=mix(1.,.24+.81*smoothstep(.02,.66,field.a),quayWeight);
           reflectedLight.indirectDiffuse+=quayWeight*diffuseColor.rgb*2.21*field.rgb*field.rgb;
         `)
       };
       return
     }
     // As with the floor maps, the scene owns these textures on cancellation.
     m.stepsGI=volumes.stepsSky.value;m.wellGI=volumes.wellSky.value;
     const polished=m.userData.reflection==='steps'&&red.roomGloss;
     if(polished){
       m.glossMap=polished.value;
       m.customProgramCacheKey=()=>cache+'-steps-copper'
     }
     m.onBeforeCompile=function(s,renderer){
       before.call(this,s,renderer);
       Object.assign(s.uniforms,volumes);
       if(polished){
         Object.assign(s.uniforms,{roomGloss:red.roomGloss,glossEye:red.glossEye});
         s.fragmentShader='#define COURT_REFLECTION\n'+glossGLSL+s.fragmentShader
       }
       s.fragmentShader='uniform highp sampler3D stepsSky,wellSky;\n'+court+s.fragmentShader;
       s.fragmentShader=s.fragmentShader.replace('#include <aomap_fragment>',`
         #include <aomap_fragment>
         vec3 eyeNormal=inverseTransformDirection(normal,viewMatrix);
         vec3 worldPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
         vec3 site=courtyard(worldPoint+eyeNormal*.22);
         vec2 floorUV=courtFloor(site);
         float edge=courtEdge(floorUV)*(1.-smoothstep(6.,8.97,site.y));
         if(edge>0.){
           vec3 uvw=vec3(floorUV.x,site.y/9.,floorUV.y);
           vec4 field=worldPoint.x<0.?texture(stepsSky,uvw):texture(wellSky,uvw);
           vec3 lamp=lanterns(site,eyeNormal*vec3(sign(-worldPoint.x),1.,sign(-worldPoint.x)));
           // The cool white tube is recessed behind the brass header.
           // Use the closest point of the tube and let the sill cut it off.
           if(site.z< -3.45&&abs(site.x)<2.36&&site.y<2.35){
             vec3 delta=vec3(clamp(site.x,-1.21,1.21),2.204,-4.941)-site;
             float facing=dot(normalize(delta),eyeNormal*vec3(sign(-worldPoint.x),1.,sign(-worldPoint.x)));
             float spill=smoothstep(.72,1.16,site.y)*smoothstep(3.45,4.8,-site.z);
             lamp+=vec3(.61,.89,.85)*(max(.04,facing)*spill)/(.22+dot(delta,delta));
           }
           reflectedLight.indirectDiffuse*=mix(1.,.24+.74*smoothstep(.014,.48,field.a),edge);
           reflectedLight.indirectDiffuse+=edge*diffuseColor.rgb*(field.rgb*field.rgb*1.43+lamp);
           // The sky is a narrow slot beyond the canopy. Model the opening
           // and reflected strip lights on brass in court coordinates.
           if(metalnessFactor>.07){
             vec3 ray=reflect(-normalize(vViewPosition),normal);
             vec3 r=inverseTransformDirection(ray,viewMatrix)*vec3(sign(-worldPoint.x),1.,sign(-worldPoint.x));
             #ifdef COURT_REFLECTION
             float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
             vec3 incident=roomReflection(courtyard(worldPoint),r,roughnessFactor);
             vec3 reflectance=mix(vec3(.045),diffuseColor.rgb,metalnessFactor);
             reflectedLight.indirectSpecular+=edge*incident*mix(reflectance,vec3(.94),rim);
             #else
             float bright=smoothstep(.06,.29,r.z)*smoothstep(-.21,-.03,r.y)*(1.-smoothstep(.32,.67,r.y));
             float bar=pow(max(0.,dot(r,normalize(vec3(.06,.71,-.45)))),24.);
             float fresnel=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
             vec3 shine=vec3(.86,.87,1.)*bright+vec3(1.,.66,.34)*(bar+.16);
             reflectedLight.indirectSpecular+=edge*metalnessFactor*shine*(diffuseColor.rgb*1.32+.143+fresnel);
             #endif
           }
         }
       `)
     }
   })
 }
 return {floors,light}
}
