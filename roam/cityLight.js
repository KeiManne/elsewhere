// Shared lighting for the playable camera and the arrival shots. The depth
// pass uses metres so shoes and tyres cast the same contact shade at any FOV.
const contact=`
 #include <packing>
 uniform sampler2D sunMap;
 uniform mat4 eyeToSun;
 uniform vec3 toSun;
 uniform float scatter;
 uniform int aoSteps,airSteps;
 #ifdef GLAZING
 uniform vec4 pane;
 #endif
 // March through the same shadow map as the tyres and the paving. This
 // keeps the sun shafts attached to the windows when the camera pans.
 float airLight(vec3 p){
   #ifdef INTERIOR
   float travel=min(length(p),12.);
   #else
   float travel=min(length(p),32.);
   #endif
   vec3 ray=normalize(p);
   #ifdef GLAZING
   // End the light shaft at the glass. Otherwise a view of space or
   // a skyline would contribute another thirty metres of dust.
   if(pane.w>=0.)travel=min(travel,pane.w/max(.0001,dot(ray,pane.xyz)));
   #endif
   float angle=dot(ray,toSun);
   if(scatter<=0.||airSteps<=0||angle<.28||travel<.3)return 0.;
   float steps=float(airSteps);
   vec3 offset=(eyeToSun*vec4(ray*travel/steps,0.)).xyz;
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   vec3 point=eyeToSun[3].xyz+offset*dither;
   float lit=0.;
   for(int i=0;i<12;i++){
     if(i>=airSteps)break;
     float z=unpackRGBAToDepth(texture2D(sunMap,point.xy));
     vec2 edge=abs(point.xy-.5);
     lit+=mix(step(point.z,z),.73,smoothstep(.44,.5,max(edge.x,edge.y)));
     point+=offset;
   }
   float forward=.033*smoothstep(.28,.9,angle)+.091*pow(angle,15.)+.164*pow(angle,109.);
   #ifdef INTERIOR
   return scatter*lit*(travel/(12.*steps))*forward*1.33;
   #else
   return scatter*lit*(travel/(32.*steps))*forward;
   #endif
 }
 uniform sampler2D depth,frame;
 uniform vec2 pixel,scale,clipPlanes;
 varying vec2 uvv;
 float distanceAt(vec2 uv){
   float d=texture2D(depth,uv).x;
   return 1./mix(clipPlanes.x,clipPlanes.y,d);
 }
 vec3 point(vec2 uv){
   return vec3((uv-.5)*scale,-1.)*distanceAt(uv);
 }
 vec3 tangent(vec3 p,vec2 uv,vec2 axis){
   vec3 a=point(uv+axis)-p,b=p-point(uv-axis);
   return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
   // On the half-resolution pass uvv lies between two full-size texels.
   // Reconstruct every position at the centre of the depth sample we read.
   vec2 centre=(floor(uvv/pixel+.01)+.5)*pixel;
   vec3 p=point(centre);
   float occ=0.;
   vec3 indirect=vec3(0.);
   if(p.z> -43.){
     vec3 dx=tangent(p,centre,vec2(pixel.x,0.)),dy=tangent(p,centre,vec2(0.,pixel.y));
     vec3 n=normalize(cross(dx,dy));
     float radius=min(.72,-p.z*.096);
     vec2 span=radius/(scale*-p.z);
     vec2 dir=vec2(.7071,.7071);
     // The spiral is fixed on screen. There is no history behind a moving car.
     float nSteps=float(max(1,aoSteps));
     for(int i=0;i<14;i++){
       if(i>=aoSteps)break;
       float t=(float(i)+.74)/nSteps;
       vec2 tap=centre+floor(dir*(.05+.96*t*t)*span/pixel+.5)*pixel;
       tap=clamp(tap,.5*pixel,1.-.5*pixel);
       vec3 delta=point(tap)-p;
       float d=length(delta);
       float angle=(dot(n,delta)-.004)/max(.001,d);
       float facing=max(0.,angle-.08)*(1.-smoothstep(.14*radius,radius,d));
       occ+=facing;
       // Only surfaces above this tangent plane can return light. Limit
       // the energy of emissive inserts and never sample the blurred sky.
       if(i%2==1)indirect+=facing*min(vec3(2.),textureLod(frame,tap,0.).rgb);
       dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     }
     float normScale=14./nSteps;
     float fade=1.-smoothstep(26.,43.,-p.z);
     occ*=fade*normScale;indirect*=.31*fade*normScale;
   }
   // The fourth half-float channel holds every integer through 2047.
   // Nearest filtering lets the resolve decode RGB before the depth-aware blur.
   // An undershoot on any HDR channel made sqrt poison all five taps near shoes.
   vec3 code=floor(sqrt(clamp(indirect,vec3(0.),vec3(1.)))*vec3(15.,15.,7.)+.5);
   gl_FragColor=vec4(min(.73,occ*.19),-p.z,airLight(p),dot(code,vec3(1.,16.,256.)));
 }`;
// Read the linear image before bloom or tone mapping. The broad samples
// keep a passing lamp from driving exposure. History stays on the GPU.
const meter=`
 uniform sampler2D frame,adapted;
 uniform float elapsed;
 void main(){
   float luminance=0.;
   float lod=max(0.,log2(float(min(textureSize(frame,0).x,textureSize(frame,0).y)))-2.);
   for(int y=0;y<3;y++)for(int x=0;x<3;x++){
     vec3 c=textureLod(frame,vec2(.2)+vec2(float(x),float(y))*.3,lod).rgb;
     luminance+=log2(.013+clamp(dot(c,vec3(.2126,.7152,.0722)),0.,3.));
   }
   float target=clamp((log2(.098)-luminance/9.)*.24,-.56,.32);
   float last=elapsed<=0.?0.:texture2D(adapted,vec2(.5)).r;
   float stops=mix(last,target,1.-exp(-abs(elapsed)*(target<last?5.:1.37)));
   gl_FragColor=vec4(stops,0.,0.,1.);
 }`;
const resolve=`
 uniform sampler2D frame,contact,depth;
 #ifdef CLOUD_BANK
 uniform sampler2D cloudColour;
 uniform float insideBank;
 uniform vec3 exhaust[4];
 uniform vec2 throttle;
 #endif
 #ifdef ADAPT
 uniform sampler2D adapted;
 uniform vec4 pane;
 #endif
 uniform vec3 finish;
 uniform vec3 focus;
 uniform vec2 pixel,clipPlanes,scale;
 uniform int ssrSteps;
 uniform float tapScale;
 varying vec2 uvv;
 #ifdef CLOUD_BANK
 // Bound the refraction to a pair of projected, tapered jets. Compare
 // linear depth before bending a ray through the hot air behind a duct.
 float jet(vec3 a,vec3 b,vec2 p){
   vec2 axis=b.xy-a.xy;
   float f=clamp(dot(p-a.xy,axis)/max(1e-6,dot(axis,axis)),0.,1.);
   vec3 q=mix(a,b,f);
   float d=length(p-q.xy)*q.z;
   return (1.-smoothstep(.07,.19+.24*f,d))*(1.-.74*f);
 }
 vec3 heat(vec3 raw,float z){
   vec2 p=(uvv-.5)*scale;
   float weight=max(jet(exhaust[0],exhaust[1],p),jet(exhaust[2],exhaust[3],p));
   if(weight<.005)return raw;
   float t=throttle.y;
   vec2 w=sin(p.xy*vec2(163.,102.)+vec2(5.,-13.)*t);
   vec2 bend=sin(173.*p.yx+2.6*w+vec2(-16.,6.)*t)+.56*w;
   vec2 uv=uvv+bend*(.00156*weight*throttle.x)/scale;
   float other=1./mix(clipPlanes.x,clipPlanes.y,textureLod(depth,uv,0.).r);
   float nearJet=min(exhaust[1].z,exhaust[3].z);
   return mix(raw,textureLod(frame,uv,0.).rgb,smoothstep(nearJet-.25,nearJet,min(z,other)));
 }
 #endif
 #ifdef SURFACE_REFLECTION
 // Project along the reflected ray from the banking. At the screen edge
 // or an unconfirmed crossing, keep the sky highlight from the road shader.
 vec3 reflectionAt(vec3 raw,float z,float wet){
   if(ssrSteps<=0||wet<.02||z>46.)return raw;
   vec3 p=vec3((uvv-.5)*scale,-1.)*z;
   vec3 normal=cross(dFdx(p),dFdy(p));
   if(dot(normal,normal)<1e-15)return raw;
   vec3 ray=reflect(normalize(p),normalize(normal));
   if(ray.z>-.08)return raw;
   float previous=0.,stride=15./float(ssrSteps);
   for(int i=0;i<15;i++){
     if(i>=ssrSteps)break;
     float stepNo=float(i)*stride,t=.29+stepNo*(.27+.155*stepNo);
     vec3 q=p+ray*t;
     vec2 uv=.5+q.xy/(-q.z*scale);
     vec2 margin=min(uv,1.-uv);
     float edge=min(margin.x,margin.y);
     if(edge<=0.)break;
     float sceneZ=1./mix(clipPlanes.x,clipPlanes.y,texture2D(depth,uv).r);
     float gap=-q.z-sceneZ;
     if(gap>.04){
       if(gap>t-previous+.45)break;
       float visibility=smoothstep(0.,.064,edge)*(1.-smoothstep(18.,35.,t));
       vec3 image=textureLod(frame,uv,1.2+.06*t).rgb;
       return mix(raw,min(image,vec3(1.65)),.68*visibility*wet);
     }
     previous=t;
   }
   return raw;
 }
 #endif
 #ifdef LISTENING_ROOM
 // A disc in screen pixels, gathered before tone mapping so a pin of
 // reflected light keeps its energy. Skip anything on the near side of
 // the focal plane when looking past it. Reuse the existing HDR pyramid.
 vec3 iris(vec3 centre,float z,float radius){
   float lod=clamp(log2(radius*.42),0.,2.17);
   vec2 ring=vec2(.947,.321);
   vec3 sum=centre;
   float weight=1.;
   for(int i=0;i<16;i++){
     float t=(.5+float(i))/16.;
     vec2 at=uvv+ring*radius*sqrt(t)*pixel;
     float field=focus.x*mix(clipPlanes.x,clipPlanes.y,textureLod(depth,at,0.).r);
     float w=1.-smoothstep(.071,.23,field-focus.x/z);
     sum+=textureLod(frame,at,lod).rgb*w;
     weight+=w;
     ring=mat2(-.73737,.67549,-.67549,-.73737)*ring;
   }
   return sum/weight;
 }
 #endif
 vec3 indirect=vec3(0.);
 vec2 tap(vec2 uv,float z,inout float norm){
   vec4 at=texture2D(contact,uv);
   float w=1./(.036+abs(at.y-z));
   vec3 q=vec3(mod(at.a,16.),mod(floor(at.a/16.),16.),floor(at.a/256.))/vec3(15.,15.,7.);
   indirect+=q*q*w;
   norm+=w;
   return at.rb*w;
 }
 void main(){
   vec4 surface=texture2D(frame,uvv);
   vec3 raw=max(surface.rgb,vec3(0.));
   float z=1./mix(clipPlanes.x,clipPlanes.y,texture2D(depth,uvv).r);
   #ifdef CLOUD_BANK
     if(throttle.x>0.)raw=heat(raw,z);
   #endif
   #ifdef SURFACE_REFLECTION
     raw=reflectionAt(raw,z,surface.a-1.);
   #endif
   float norm=0.;
   vec2 occ=vec2(0.);
   {
     vec2 step=pixel*tapScale;
     occ=tap(uvv,z,norm);
     occ+=tap(uvv+step*vec2(1.16,.44),z,norm);
     occ+=tap(uvv+step*vec2(-.44,1.16),z,norm);
     occ+=tap(uvv+step*vec2(-1.16,-.44),z,norm);
     occ+=tap(uvv+step*vec2(.44,-1.16),z,norm);
     occ/=norm;
     // Estimate reflectance from the unexposed source. Keep a dark contact
     // at the join and let nearby lit surfaces tint the lower part of the wall.
     raw+=indirect/norm*min(sqrt(max(raw,vec3(0.))),vec3(.65))*.36;
   }
   vec3 nearLight=textureLod(frame,uvv,2.4).rgb;
   vec3 air=textureLod(frame,uvv,5.1).rgb;
   // Small reflections keep their colour while bright areas bloom into the air.
   vec3 glint=max(nearLight-.69,0.)*.095+max(air-.56,0.)*.197;
   // Soften distant contrast by a fraction of a pixel, not the foreground.
   float range=smoothstep(18.,85.,z);
   raw=mix(raw,textureLod(frame,uvv,1.1).rgb,.34*range);
   #if !defined(LOCAL_LIGHT) || defined(LISTENING_ROOM)
   // During a conversation, keep the eyes sharp and soften the shelves
   // and the near shoulder by their distance from the focal plane.
   if(focus.y>0.){
     float coc=abs(1.-focus.x/max(.08,z));
     #ifdef LISTENING_ROOM
     float lens=smoothstep(.109,.394,coc)*min(focus.y,1.);
     float radius=focus.z*max(0.,min(coc,.92)-.094)*focus.y;
     if(radius>1.){
       raw=mix(raw,iris(raw,z,radius),smoothstep(1.,2.5,radius));
       occ.x*=1.-.74*lens;
     }else if(focus.z==0.)raw=mix(raw,nearLight,lens*.85);
     #else
     float lens=smoothstep(.096,.416,coc)*focus.y;
     raw=mix(raw,nearLight,lens*.85);
     #endif
     glint*=1.+.18*lens;
   }
   #endif
   #ifdef LOCAL_LIGHT
   // Retain the source scene's white balance and ACES response. Start with
   // the bounce colour of the surface being shaded, including on the moon.
   vec3 ambient=min(air,max(raw,.002))*vec3(.057,.061,.075);
   vec3 lit=raw*(1.-occ.x*finish.x)+ambient;
   vec3 airTint=vec3(1.,.549,.236);
   #ifdef ADAPT
   if(pane.w>=0.)airTint=vec3(.463,.718,1.);
   #endif
   lit+=finish.y*min(glint,vec3(.62))+airTint*occ.y;
   #ifdef CLOUD_BANK
   if(insideBank>=0.){
     vec4 mist=texture2D(cloudColour,uvv);
     lit+=mix(insideBank*.27,1.,smoothstep(17.6,23.,z))*(mist.rgb-lit*mist.a);
   }
   #endif
   #ifdef ADAPT
   lit*=exp2(texture2D(adapted,vec2(.5)).r);
   #endif
   vec3 graded=max(lit,vec3(0.))*finish.z;
   float gradedLuma=dot(graded,vec3(.2126,.7152,.0722));
   graded+=vec3(.0012,.0014,.002)*(1.-smoothstep(0.,.055,gradedLuma));
   gl_FragColor=vec4(graded,1.);
   #include <tonemapping_fragment>
   #else
   vec3 c=raw*(1.-occ.x)+min(glint,vec3(.88))*vec3(1.04,.98,.93);
   c+=vec3(1.,.672,.37)*occ.y;
   c+=min(raw,air)*vec3(.033,.036,.047);
   float luma=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(luma),c,.89);
   c*=mix(vec3(.834,.96,1.105),vec3(1.088,1.014,.939),smoothstep(.016,.32,luma));
   c+=vec3(.001,.0015,.0027)*(1.-smoothstep(.0,.14,luma));
   c*=1.-.376*dot(uvv-.5,uvv-.5);
   // Preserve shadow colour and round off the brightest painted surfaces.
   c=clamp((c*(2.3*c+.21))/(c*(2.18*c+.79)+.229),0.,1.);
   gl_FragColor=vec4(c,1.);
   #endif
   #include <colorspace_fragment>
 }`;
// Contact, diffusion, exposure calibrated for AgX filmic response.
const grades={
 dunes:[.72,.37,1.04],flight:[.56,.18,1.04],moon:[.62,.17,1.05],
 valley:[.91,.24,1.11],circuit:[.87,.52,1.09],liner:[.79,.42,1.11],
 nyc:[.91,.582,1.07],taqueria:[.828,.41,1.12],melbourne:[.87,.26,1.10],jazz:[.72,.5,1.13],house:[.85,.38,1.06],gym:[.82,.34,1.07]
};
// Once through South Gate the buildings and all five lights are ready.
// Queue their real offscreen variants while the CPU constructs the vehicles.
// Nothing is drawn. Switching targets here also works with a low-power screen.
export function linkStreet(T,renderer,scene,eye,subject=scene){
 const target=renderer.getRenderTarget(),slot=new T.WebGLRenderTarget(1,1);
 const programs=renderer.info.programs,first=programs.length;
 try{
   renderer.setRenderTarget(slot);
   renderer.compile(subject,eye,scene);
   renderer.getContext().flush();
   return programs.slice(first)
 }finally{renderer.setRenderTarget(target);slot.dispose()}
}

// Three reuses one depth material across the renderer. A colour map on
// solid wood is irrelevant to depth, but the cached sampler can upload
// the grain again after the house and its textures have been disposed.
function opaqueShadow(renderer,object,camera,shadowCamera,geometry,depth){
 if(!depth.alphaTest&&!depth.alphaHash)depth.map=null
}
// Free write-once 2D canvas backing stores once Three uploads them to WebGL
// so iOS Safari does not accumulate dozens of IOSurface buffers in RAM.
function releaseCanvas(tex){
 if(!tex?.isCanvasTexture||tex.userData?.keepCanvas||tex.userData?.sharedCanvas||tex.userData?.__freeOnUpload)return;
 const img=tex.image;
 if(!img||img.tagName!=='CANVAS'||!img.width||!img.height)return;
 tex.userData.__freeOnUpload=true;
 const prev=tex.onUpdate;
 tex.onUpdate=t=>{
   prev?.(t);
   if(t.image===img){img.width=img.height=0;t.onUpdate=prev}
 }
}
function releaseMaterialCanvases(material){
 for(const m of [].concat(material||[])){
   for(const v of Object.values(m))if(v?.isCanvasTexture)releaseCanvas(v);
   for(const x of Object.values(m.uniforms||{}))if(x?.value?.isCanvasTexture)releaseCanvas(x.value)
 }
}
export function sceneLight(T,scene,reflection,area,early=[]){
 const pixel=new T.Vector2(),scale=new T.Vector2(),clips=new T.Vector2();
 const screen=new T.BufferGeometry(),camera=new T.Camera();
 screen.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const needsAlpha=(!area||area==='circuit'||area==='melbourne')&&!scene.userData.lowPower;
 const compactHDR=!needsAlpha&&(scene.userData.touchAuto||scene.userData.lowPower);
 const worldOpts={type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter};
 if(compactHDR){worldOpts.format=T.RGBFormat;worldOpts.internalFormat='R11F_G11F_B10F'}
 const world=new T.WebGLRenderTarget(1,1,worldOpts);
 scene.userData.mainView=world;
 function prepareShadow(o){
   if(o.material)releaseMaterialCanvases(o.material);
   if(!o.castShadow||!o.material?.map||o.customDepthMaterial||o.customDistanceMaterial)return;
   if(o.onBeforeShadow===T.Object3D.prototype.onBeforeShadow)o.onBeforeShadow=opaqueShadow
 }
 scene.traverse(prepareShadow);
 const shade=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const key=scene.children.find(x=>x.isDirectionalLight&&x.castShadow);
 const haze=area==='melbourne'?.32:area==='dunes'?.29:area==='circuit'?.43:area==='liner'?.68:area==='moon'?0:1;
 const finish=new T.Vector3();
 const renderStats={calls:0,triangles:0};
 function captureStats(renderer){
   const info=renderer.info?.render;
   if(!info)return;
   renderStats.calls=info.calls|0;
   renderStats.triangles=info.triangles|0;
   scene.userData.renderStats=renderStats
 }
 const uniforms={finish:{value:finish},focus:{value:new T.Vector3()},sunMap:{value:null},eyeToSun:{value:new T.Matrix4()},toSun:{value:new T.Vector3()},scatter:{value:0},aoSteps:{value:14},airSteps:{value:12},ssrSteps:{value:15},tapScale:{value:1},frame:{value:world.texture},depth:{value:world.depthTexture},contact:{value:shade.texture},pixel:{value:pixel},scale:{value:scale},clipPlanes:{value:clips}};
 function pass(fragmentShader,cacheKey){
   const m=new T.ShaderMaterial({fragmentShader,uniforms,vertexShader:`
     varying vec2 uvv;
     void main(){uvv=.5+.5*position.xy;gl_Position=vec4(position,1.);}
   `,depthWrite:false,depthTest:false,toneMapped:false});
   m.customProgramCacheKey=()=>cacheKey;
   const mesh=new T.Mesh(screen,m);mesh.frustumCulled=false;return mesh
 }
 const ao=pass(contact,'ew-light-contact'),display=pass(resolve,'ew-light-resolve');
 if(area==='house')ao.material.defines={INTERIOR:1};
 if(area){display.material.defines={LOCAL_LIGHT:1};display.material.toneMapped=true}
 let skyLayer;
 if(area==='dunes'){
   display.material.defines.CLOUD_BANK=1;
   uniforms.cloudColour={value:null};uniforms.insideBank={value:-1};
   uniforms.exhaust={value:Array.from({length:4},()=>new T.Vector3())};
   uniforms.throttle={value:new T.Vector2()}
 }
 const counter=area==='jazz'||area==='taqueria';
 const canFocus=counter||area==='dunes';
 if(canFocus)display.material.defines.LISTENING_ROOM=1;
 if(!area||area==='circuit'||area==='melbourne')display.material.defines.SURFACE_REFLECTION=1;
 const eyeMeter=area==='liner'?pass(meter,'ew-light-meter'):null;
 let history,reading,valid=false;
 if(eyeMeter||!area){
   uniforms.pane={value:new T.Vector4(0,0,0,-1)};
   ao.material.defines.GLAZING=1
 }
 if(eyeMeter){
   history=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
   reading=history.clone();
   uniforms.adapted={value:history.texture};uniforms.elapsed={value:0};
   display.material.defines.ADAPT=1
 }
 // Link the street shaders as a batch. Drawing the first material straight
 // after linking it makes the driver finish each program in turn. Use the
 // real linear target so we compile the same variants as the first frame.
 let warmed=false;
 function compilePasses(renderer){
   renderer.setRenderTarget(null);renderer.compile(display,camera);
   renderer.setRenderTarget(world);renderer.compile(ao,camera);
   if(eyeMeter)renderer.compile(eyeMeter,camera)
 }
 // A chassis is a mesh and a parent. During one synchronous batch only,
 // exclude its doors and glazing. They have their own material batches.
 function flatBatch(group,work){
   const saved=[];
   try{
     for(const o of group.children)if(o.children.length){
       saved.push([o,o.children]);o.children=[]
     }
     work()
   }finally{for(const [o,children] of saved)o.children=children}
 }
 // The station is one continuous deck. A closed seal can hide a whole
 // room during arrival, including materials on the far side of the door.
 // On the circuit the first boost, turn and pickup reveal hidden effects.
 function prepareMeshes(visit){
   if(area==='liner'||area==='circuit'||area==='nyc')scene.traverse(visit);else scene.traverseVisible(visit)
 }
 // While building the station, let the driver work on the finished rooms.
 // Keep textures on the CPU until the previous scene has retired.
 let queued;
 function* section(renderer,eye){
   if(disposed)return;
   const programs=renderer.info.programs,first=programs.length;
   queued??=new WeakMap();
   yield* compileScene(renderer,eye,null,true);
   early.push(...programs.slice(first));
   renderer.getContext().flush();
   yield
 }
 function* compileScene(renderer,eye,textures,partial=false){
   if(warmed||disposed)return;
   const direct=!renderer.extensions.has('EXT_color_buffer_float');
   let mirror=!!reflection;
   const batch=new T.Group(),seen=queued||new Map(),queue=[];
   function keep(tex){
     if(tex?.isTexture&&!tex.isRenderTargetTexture&&tex.image?.width>=512)textures.add(tex)
   }
   prepareMeshes(o=>{
     if(!o.material)return;
     if(o.isReflector&&!scene.userData.lowPower)mirror=true;
     // One finish can cover a body, a wheel, a morph target and an instanced fleet.
     const flag=1<<((o.isInstancedMesh?(o.instanceColor?2:1):o.isSkinnedMesh?3:0)+(o.morphTargetInfluences?.length?4:0));
     const variants=seen.get(o.material)||0;
     if(queued)prepareShadow(o);
     if(!(variants&flag)){
       seen.set(o.material,variants|flag);queue.push(o)
     }
     if(textures){
       keep(o.material.map);keep(o.material.reliefMap);
       if(area==='circuit'){keep(o.material.harbour);keep(o.material.stamp)}
       for(const u of Object.values(o.material.uniforms||{}))keep(u.value)
     }
   });
   // A station visit can submit over 150 programs, including reflections.
   // Restore the camera target and the scene graph before each yield.
   const length=Math.max(1,queue.length),count=area==='liner'?32:length;
   for(let i=0;i<length;i+=count){
     if(i)yield;
     batch.children=queue.length>count?queue.slice(i,i+count):queue;
     const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
     try{
       renderer.shadowMap.enabled=true;
       flatBatch(batch,()=>{
         if(!direct){
           if(i||partial)renderer.setRenderTarget(world);else compilePasses(renderer)
         }else{
           if(mirror){
             world.texture.internalFormat=null;world.texture.format=T.RGBAFormat;world.texture.type=T.UnsignedByteType;
             renderer.setRenderTarget(world);renderer.compile(batch,eye,scene)
           }
           renderer.setRenderTarget(null)
         }
         renderer.compile(batch,eye,scene)
       })
     }finally{renderer.setRenderTarget(target);renderer.shadowMap.enabled=shadows}
   }
   if(!partial){warmed=true;queued=null}
 }
 // Shadow maps are drawn before the colour pass with a fog-free scene.
 // Link one opaque depth variant per face orientation and instance format.
 const depthPass=new Map(),primedDepth=new Set();
 function collectShadowCasters(visit){
   if(disposed)return [];
   const casters=[];
   visit(o=>{
     if(!o.isMesh||!o.castShadow||o.customDepthMaterial||o.isSkinnedMesh)return;
     const m=o.material;
     if(!m||Array.isArray(m)||m.alphaMap||m.displacementMap||m.alphaTest||m.alphaToCoverage||m.map&&o.onBeforeShadow!==opaqueShadow)return;
     const side=m.shadowSide??(m.side===T.DoubleSide?T.DoubleSide:m.side===T.BackSide?T.FrontSide:T.BackSide);
     const id=side*3+(o.isInstancedMesh?(o.instanceColor?2:1):0)+(o.morphTargetInfluences?.length?12:0);
     if(primedDepth.has(id))return;
     primedDepth.add(id);
     if(!depthPass.has(side))depthPass.set(side,new T.MeshDepthMaterial({side,depthPacking:T.RGBADepthPacking}));
     const caster=Object.create(o);
     caster.material=depthPass.get(side);caster.children=[];
     casters.push(caster)
   });
   return casters
 }
 function primeShadows(renderer,eye){
   const batch=new T.Group();
   prepareMeshes(o=>{if(o.isLight&&o.visible)batch.children.push(o)});
   const casters=collectShadowCasters(prepareMeshes);
   if(!casters.length)return;
   batch.children.push(...casters);
   const target=renderer.getRenderTarget(),enabled=renderer.shadowMap.enabled;
   try{
     renderer.shadowMap.enabled=true;
     renderer.setRenderTarget(world);
     renderer.compile(batch,eye)
   }finally{renderer.setRenderTarget(target);renderer.shadowMap.enabled=enabled}
 }
 // Queue the destination's buffers over the length of the flight. Batch
 // by vertex count as well as draw count, since one hull can be 2 MB.
 function* sendMeshes(renderer,eye,source,all=false,destination=world){
   const batch=new T.Scene(),queue=[];
   batch.matrixWorldAutoUpdate=false;batch.fog=source.fog;
   // Leaving the restaurant only needs the street in front of the door.
   // Priming the whole city uploads both ends of the tram line at once.
   let view;
   if(area==='melbourne'&&source===scene){
     eye.updateMatrixWorld();
     view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
   }
   const grid=(area==='circuit'||area==='nyc'||area==='liner')&&source===scene;
   function enqueue(o){
     if(o.isLight&&o.visible)batch.children.push(o);
     if(o.material&&!o.isReflector&&(o.visible||grid||o.userData?.warmAlways)&&(!view||!o.frustumCulled||o.userData?.warmAlways||view.intersectsObject(o)))queue.push(o)
   }
   // Departure is already a flat list. A walk through it would count
   // the shuttle's children twice, and include its hidden landing gear.
   if(all)source.children.forEach(enqueue);
   else{
     source.updateMatrixWorld(true);
     const walk=o=>{
       if(grid||o.visible||o.userData?.warmAlways){
         enqueue(o);
         for(const c of o.children)walk(c)
       }
     };
     walk(source)
   }
   const lights=batch.children.length;
   for(let i=0;i<queue.length;){
     const changed=[],hidden=[],empty=[],emptyGeo=[];
     let vertices=0;
     batch.children.length=lights;
     while(i<queue.length&&vertices<32000&&batch.children.length-lights<22){
       const o=queue[i++];
       vertices+=o.geometry?.attributes.position?.count||0;
       batch.children.push(o);
       const wake=grid||!!o.userData?.warmAlways;
       if(o.frustumCulled)changed.push(o);
       if(wake&&!o.visible)hidden.push(o);
       if(wake&&o.isInstancedMesh&&o.count===0)empty.push(o);
       if(wake&&o.geometry?.isInstancedBufferGeometry&&o.geometry.instanceCount===0&&!emptyGeo.includes(o.geometry))emptyGeo.push(o.geometry)
     }
     const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
     try{
       for(const o of changed)o.frustumCulled=false;
       for(const o of hidden)o.visible=true;
       for(const o of empty)o.count=1;
       for(const g of emptyGeo)g.instanceCount=1;
       renderer.shadowMap.autoUpdate=false;
       renderer.setRenderTarget(destination);
       flatBatch(batch,()=>renderer.render(batch,eye))
     }finally{
       renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=shadows;
       for(const o of changed)o.frustumCulled=true;
       for(const o of hidden)o.visible=false;
       for(const o of empty)o.count=0;
       for(const g of emptyGeo)g.instanceCount=0
     }
     yield
   }
 }
 // Compile with the destination's lights and fog while the player is
 // still outside. Keep its meshes off the main framebuffer until entry.
 function* interior(renderer,eye,room,player,fog=null,textures=new Set()){
   if(disposed)return;
   const direct=!renderer.extensions.has('EXT_color_buffer_float');
   const source=new T.Scene();source.fog=fog;
   for(const group of [room,player]){
     group.updateWorldMatrix(true,true);
     for(const part of group.children)part.traverseVisible(o=>{
       prepareShadow(o);
       if(o.material||o.isLight)source.children.push(o);
       if(o.material?.map?.image?.width>=512)textures.add(o.material.map)
     })
   }
   // On the way to the lift, submit small groups with the full room
   // lighting. Collect only programs created during our own turn.
   const batch=new T.Scene(),linked=[],programs=renderer.info.programs;
   batch.fog=fog;
   const lights=source.children.filter(o=>o.isLight),objects=source.children.filter(o=>o.material);
   const count=area?objects.length:12;
   for(let i=0;i<objects.length;i+=count){
     batch.children=lights.concat(objects.slice(i,i+count));
     const target=renderer.getRenderTarget(),first=programs.length;
     try{
       renderer.setRenderTarget(direct?null:world);
       flatBatch(batch,()=>renderer.compile(batch,eye))
     }finally{renderer.setRenderTarget(target)}
     linked.push(...programs.slice(first));
     yield
   }
   yield* settle(renderer,linked,textures);
   if(direct)return;
   const opts={type:T.HalfFloatType,depthBuffer:false};
   if(compactHDR){opts.format=T.RGBFormat;opts.internalFormat='R11F_G11F_B10F'}
   const scratch=new T.WebGLRenderTarget(1,1,opts);
   try{yield* sendMeshes(renderer,eye,source,true,scratch)}
   finally{scratch.dispose()}
 }
 // The first figure in each settlement has the same face, fabric and
 // visor programs as the others. Link them in small slices before the
 // crowd or skyline comes into view so mobile frames never stall.
 function* firstFigure(renderer,eye,root,upload=false){
   if(disposed)return;
   const seen=new Map(),queue=[];
   root.traverse(o=>{
     prepareShadow(o);
     if(!o.material)return;
     const flag=1<<((o.isInstancedMesh?(o.instanceColor?2:1):o.isSkinnedMesh?3:0)+(o.morphTargetInfluences?.length?4:0));
     const variants=seen.get(o.material)||0;
     if(!(variants&flag)){
       seen.set(o.material,variants|flag);queue.push(o)
     }
   });
   const programs=renderer.info.programs,links=[];
   const hdr=renderer.extensions.has('EXT_color_buffer_float'),rt=hdr?world:null;
   if(queue.length<=1){
     const target=renderer.getRenderTarget(),first=programs.length;
     try{
       renderer.setRenderTarget(rt);
       renderer.compile(root,eye,scene)
     }finally{renderer.setRenderTarget(target)}
     links.push(...programs.slice(first));
     yield
   }else{
     const batch=new T.Group(),slice=scene.userData.touchAuto||scene.userData.lowPower?1:2;
     for(let i=0;i<queue.length;i+=slice){
       batch.children=queue.slice(i,i+slice);
       const target=renderer.getRenderTarget(),first=programs.length;
       try{
         renderer.setRenderTarget(rt);
         flatBatch(batch,()=>renderer.compile(batch,eye,scene))
       }finally{renderer.setRenderTarget(target)}
       links.push(...programs.slice(first));
       yield
     }
   }
   if(key){
     const casters=collectShadowCasters(fn=>root.traverse(fn));
     if(casters.length){
       const batch=new T.Group();
       scene.traverseVisible(o=>{if(o.isLight)batch.children.push(o)});
       batch.children.push(...casters);
       const target=renderer.getRenderTarget(),enabled=renderer.shadowMap?.enabled,first=programs.length;
       try{
         if(renderer.shadowMap)renderer.shadowMap.enabled=true;
         renderer.setRenderTarget(rt);
         renderer.compile(batch,eye)
       }finally{renderer.setRenderTarget(target);if(renderer.shadowMap)renderer.shadowMap.enabled=enabled}
       links.push(...programs.slice(first));
       yield
     }
   }
   if(links.length){
     yield* waitForGPU(renderer);
     yield* settle(renderer,links,[])
   }
   if(upload&&hdr){
     const source=new T.Scene();source.fog=scene.fog;
     scene.traverseVisible(o=>{if(o.isLight)source.children.push(o)});
     root.traverse(o=>{if(o.material&&!o.isReflector&&(o.visible||o.userData?.warmAlways))source.children.push(o)});
     const opts={type:T.HalfFloatType,depthBuffer:false};
     if(compactHDR){opts.format=T.RGBFormat;opts.internalFormat='R11F_G11F_B10F'}
     const scratch=new T.WebGLRenderTarget(1,1,opts);
     try{yield* sendMeshes(renderer,eye,source,true,scratch)}
     finally{scratch.dispose()}
   }
 }
 function* prime(renderer,eye,departure,direct,fromCounter=false){
   if(disposed)return;
   const textures=new Set(),programs=renderer.info.programs,first=programs.length;
   const inFlight=departure&&renderer.extensions.has('EXT_color_buffer_float');
   if(inFlight){
     const target=renderer.getRenderTarget();
     try{
       renderer.setRenderTarget(world);
       flatBatch(departure,()=>renderer.compile(departure,eye))
     }finally{renderer.setRenderTarget(target)}
     yield
   }
   // Boost, smoke and item effects are hidden at rest. Draw them once
   // into the 1px target so Metal sees each pipeline before the start.
   const room=direct&&(area==='circuit'||area==='nyc'||counter||fromCounter&&area==='melbourne')&&renderer.extensions.has('EXT_color_buffer_float');
   if(room)matchSamples(renderer);
   yield* compileScene(renderer,eye,textures);
   if(key&&(reflection||area==='liner'))primeShadows(renderer,eye);
   const linked=early.concat(programs.slice(first));
   early=[];
   yield;
   // Three defers shader checks and uniform discovery until first use.
   // Spread those driver calls across the fade as each new link completes.
   if(inFlight){
     // Space appears after 2.15 s, well before the deck.
     for(let n=0;n<6&&linked.some(p=>!p.isReady());n++)yield;
     yield* sendMeshes(renderer,eye,departure,true)
   }
   // Coming downstairs links the whole street at once. Never put
   // this wait on the South Gate drive.
   if(direct&&fromCounter&&!area)yield* waitForGPU(renderer);
   yield* settle(renderer,linked,textures,direct);
   if(inFlight||room)yield* sendMeshes(renderer,eye,scene);
   // Some drivers defer the final pipeline until a draw with the same
   // sample count. Let that small room draw retire before lifting the fade.
   if(room)yield* waitForGPU(renderer)
 }
 function* waitForGPU(renderer){
   const gl=renderer.getContext?.();
   if(!gl||gl.isContextLost?.())return;
   const fence=gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!fence)return;
   try{
     gl.flush();
     const limit=performance.now()+360;
     while(performance.now()<limit&&!gl.isContextLost?.()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)yield 'linking'
   }finally{gl.deleteSync(fence)}
 }
 function* settle(renderer,linked,textures,direct=false){
   const gl=renderer.getContext?.();
   if(gl?.isContextLost?.())return;
   // On a map jump the whole station links in one batch. Let the GPU
   // drain that queue before the first uniform check or canvas upload.
   if(direct&&area==='liner')yield* waitForGPU(renderer);
   // A fresh desert shader can block the first status query. Let the
   // linker run during texture uploads, after the house has been released.
   const desert=direct&&area==='dunes';
   if(desert)yield 'upload';
   const pending=desert?linked:[];
   if(!desert)for(const program of linked){
     if(gl?.isContextLost?.())return;
     if(!program.isReady()){pending.push(program);continue}
     program.getUniforms();
     yield
   }
   for(const tex of textures){
     if(gl?.isContextLost?.())return;
     renderer.initTexture(tex);
     yield
   }
   // On a cold visit the linker can outlast the fade. Drawing too soon
   // forces synchronous queries for every unfinished program. Give WebGL
   // another frame to finish, with a bound for a lost or stalled context.
   if(direct&&pending.length){
     const limit=performance.now()+570;
     while(performance.now()<limit&&!gl?.isContextLost?.()&&pending.some(p=>!p.isReady()))yield 'linking'
   }
   for(const program of pending){
     if(gl?.isContextLost?.())return;
     if(!program.isReady())continue;
     program.getUniforms();
     yield
   }
 }
 // While the skiff is still in the pass, draw a few materials at a time
 // into the unused 1x1 colour target. Linking alone leaves uniform lookups,
 // textures and vertex buffers waiting for the first visible frame.
 function* approach(renderer){
   if(disposed||!renderer.extensions.has('EXT_color_buffer_float'))return;
   const batch=new T.Scene(),eye=new T.PerspectiveCamera(110,1,.05,900);
   eye.position.set(0,12,141);
   scene.updateMatrixWorld();
   batch.fog=scene.fog;batch.matrixWorldAutoUpdate=false;
   const materials=new Map();
   scene.traverseVisible(o=>{
     if(o.isLight)batch.children.push(o);
     if(!o.material)return;
     if(!materials.has(o.material))materials.set(o.material,[]);
     materials.get(o.material).push(o)
   });
   const lights=batch.children.length,queue=[...materials.values()];
   const original=renderer.getRenderTarget();
   if(area==='moon'||area==='valley'){
     // The flight or skiff still has a few seconds to run. Queue the
     // terrain and sky, then let the driver link before the upload draw.
     const first=renderer.info.programs.length;
     yield* compileScene(renderer,eye);
     const links=renderer.info.programs.slice(first);
     for(let i=0;i<16&&links.some(program=>!program.isReady());i++)yield
   }else try{compilePasses(renderer)}finally{renderer.setRenderTarget(original)}
   yield;
   for(let i=0;i<queue.length;i+=4){
     batch.children.length=lights;
     for(const parts of queue.slice(i,i+4))batch.children.push(...parts);
     const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.autoUpdate;
     try{
       renderer.shadowMap.autoUpdate=false;
       renderer.setRenderTarget(world);
       flatBatch(batch,()=>{
         renderer.compile(batch,eye);
         renderer.render(batch,eye)
       })
     }finally{renderer.setRenderTarget(target);renderer.shadowMap.autoUpdate=shadows}
     yield
   }
   warmed=true
 }
 let samples,pendantClock=-1,pendantTime=0,disposed=false;
 function matchSamples(renderer){
   if(samples!==undefined)return;
   // Changing sample count mid-visit can synchronously compile a second
   // pipeline for every visible material on Metal. Resize the buffers now
   // and pick the new sample count on the next district's first draw.
   const gl=renderer.getContext?.();
   if(!gl||gl.isContextLost?.())return;
   const {clientWidth,clientHeight}=renderer.domElement;
   // At racing speed keep full-resolution colour, but leave the extra
   // multisampled colour and depth pair to an explicit High selection.
   const racing=area==='circuit'&&scene.userData.automatic;
   const high=!racing&&!scene.userData.touchAuto&&!scene.userData.lowPower&&!scene.userData.balanced&&clientWidth>=840&&clientHeight>=500;
   const supported=high?gl.getInternalformatParameter?.(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES):null;
   samples=supported?.some?.(n=>n>=2)?2:0;
   if(samples){world.dispose();world.samples=samples}
 }
 // Keep the sun and the solid edges at full resolution. Only the
 // 3D density integral needs a separate, smaller colour buffer.
 function drawBank(renderer,eye,bank){
   if(!skyLayer){
     skyLayer=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
     uniforms.cloudColour.value=skyLayer.texture
   }
   skyLayer.setSize(shade.width,shade.height);
   renderer.setRenderTarget(skyLayer);
   const mat=bank.material,u=mat.uniforms;
   mat.blending=T.NoBlending;
   u.surface.value=world.depthTexture;u.clipPlanes.value.copy(clips);
   try{renderer.render(bank,eye)}
   finally{
     mat.blending=T.NormalBlending;
     u.surface.value=null;u.clipPlanes.value.set(0,0)
   }
 }
 function draw(renderer,eye,border,airborne,dt=0){
   if(disposed||renderer.getContext?.()?.isContextLost?.())return;
   if(!renderer.extensions.has('EXT_color_buffer_float')){
     valid=false;renderer.render(scene,eye);captureStats(renderer);border?.();return
   }
   if(area)finish.fromArray(grades[airborne?'flight':area]);
   const {width:w,height:h}=renderer.domElement;
   if(!area||canFocus)uniforms.focus.value.set(scene.userData.focusDepth||0,scene.userData.focusAmount||0,
     !canFocus||scene.userData.lowPower?0:Math.min(19,Math.min(w,h)*.019));
   const first=samples===undefined;
   matchSamples(renderer);
   const low=!!scene.userData.lowPower,mobile=!!scene.userData.touchAuto||!!scene.userData.balanced;
   const shadeDiv=low?3:2;
   const sw=Math.max(1,Math.ceil(w/shadeDiv)),sh=Math.max(1,Math.ceil(h/shadeDiv));
   if(world.width!==w||world.height!==h||shade.width!==sw||shade.height!==sh){
     world.setSize(w,h);shade.setSize(sw,sh);
     pixel.set(1/w,1/h);
     if(first&&reflection)for(const _ of compileScene(renderer,eye)){}
   }
   const aoMul=scene.userData.perf?.aoScale??1;
   uniforms.aoSteps.value=low?6:mobile?Math.max(6,Math.round(8*aoMul)):14;
   uniforms.airSteps.value=low?0:mobile?(aoMul<.7?4:6):12;
   uniforms.ssrSteps.value=low?0:mobile?(aoMul<.7?4:8):15;
   uniforms.tapScale.value=shadeDiv*.5;
   const pendant=scene.userData.pendantShadow;
   if(pendant){
     const paced=low||!!scene.userData.touchAuto;
     pendant.autoUpdate=!paced;
     if(paced){
       pendantTime+=dt>0?dt:1/60;
       const period=low?1/12:1/15;
       if(pendantClock<0||pendantTime-pendantClock>=period){
         pendant.needsUpdate=true;pendantClock=pendantTime;scene.userData.shadowUpdated=true
       }else scene.userData.shadowUpdated=false
     }else scene.userData.shadowUpdated=false
   }
   clips.set(1/eye.near,1/eye.far);
   scale.set(2/eye.projectionMatrix.elements[0],2/eye.projectionMatrix.elements[5]);
   reflection?.draw(renderer,eye);
   const target=renderer.getRenderTarget();
   try{
     const bank=scene.userData.billows;
     if(uniforms.insideBank)uniforms.insideBank.value=bank?.visible?bank.material.uniforms.mist.value:-1;
     renderer.setRenderTarget(world);
     if(bank?.visible){
       bank.visible=false;
       try{renderer.render(scene,eye);captureStats(renderer);border?.()}finally{bank.visible=true}
       drawBank(renderer,eye,bank)
     }else{renderer.render(scene,eye);captureStats(renderer);border?.()}
     if(uniforms.throttle){
       const u=uniforms.throttle.value;
       u.x=0;
       if(!airborne&&!scene.userData.lowPower)scene.userData.exhaust?.(eye,uniforms.exhaust.value,u)
     }
     const room=scene.userData.salonSun,sun=room||scene.userData.shaft||key;
     uniforms.sunMap.value=!airborne&&sun?.visible&&sun.castShadow&&haze?sun.shadow.map?.texture||null:null;
     uniforms.scatter.value=uniforms.sunMap.value?(area==='house'?T.MathUtils.smoothstep(key.intensity,.93,3.2):haze+1.48*(scene.userData.seaAir||0)):0;
     if(!area){
       const pane=uniforms.pane.value;
       if(room){
         const m=eye.matrixWorldInverse.elements;
         pane.set(-m[8],-m[9],-m[10],Math.max(0,eye.position.z+5.91));
         uniforms.scatter.value*=1.83
       }else pane.w=-1
     }
     if(eyeMeter){
       uniforms.scatter.value*=scene.userData.mist??1;
       const pane=uniforms.pane.value,x=sun?.userData.windowX;
       if(x!=null){
         const v=eye.matrixWorldInverse.elements;
         pane.set(v[0],v[1],v[2],Math.max(0,x-eye.position.x))
       }else pane.w=-1
     }
     if(uniforms.scatter.value){
       uniforms.eyeToSun.value.multiplyMatrices(sun.shadow.matrix,eye.matrixWorld);
       uniforms.toSun.value.subVectors(sun.position,sun.target.position).transformDirection(eye.matrixWorldInverse)
     }
     if(eyeMeter){
       uniforms.elapsed.value=valid?dt:-dt;
       renderer.setRenderTarget(reading);
       renderer.render(eyeMeter,camera);
       const swap=history;history=reading;reading=swap;
       uniforms.adapted.value=history.texture;valid=true
     }
     renderer.setRenderTarget(shade);renderer.render(ao,camera)
   }finally{renderer.setRenderTarget(target)}
   renderer.render(display,camera)
 }
 function dispose(){
   if(disposed)return;
   disposed=true;
   for(const pass of depthPass.values())pass.dispose();
   depthPass.clear();primedDepth.clear();early.length=0;queued=null;
   skyLayer?.dispose();skyLayer=null;
   history?.dispose();history=null;
   reading?.dispose();reading=null;
   eyeMeter?.material.dispose();
   reflection?.dispose();
   if(scene.userData.mainView===world)delete scene.userData.mainView;
   if(scene.userData.renderStats===renderStats)delete scene.userData.renderStats;
   // Three.js WebGLRenderTarget.dispose() does not dispose an attached DepthTexture.
   world.depthTexture?.dispose();world.depthTexture=null;
   world.dispose();shade.dispose();
   ao.material.dispose();display.material.dispose();screen.dispose();
   uniforms.frame.value=uniforms.depth.value=uniforms.contact.value=uniforms.sunMap.value=null;
   if(uniforms.cloudColour)uniforms.cloudColour.value=null;
   if(uniforms.adapted)uniforms.adapted.value=null
 }
 // No frame from orbit is sampled on the surface. Three recreates
 // these targets on the next draw when the player lifts off.
 function park(){if(disposed)return;key?.shadow?.dispose();skyLayer?.setSize(1,1);world.setSize(1,1);shade.setSize(1,1);valid=false}
 return {draw,dispose,section,approach,prime,interior,firstFigure,park}
}
