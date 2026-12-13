// Shared lighting for the playable camera and the arrival shots. The depth
// pass uses metres so shoes and tyres cast the same contact shade at any FOV.
const contact=`
 #include <packing>
 uniform sampler2D sunMap;
 uniform mat4 eyeToSun;
 uniform vec3 toSun;
 uniform float scatter;
 // March through the same shadow map as the tyres and the paving. This
 // keeps the sun shafts attached to the windows when the camera pans.
 float airLight(vec3 p){
   #ifdef INTERIOR
   float travel=min(length(p),12.);
   #else
   float travel=min(length(p),32.);
   #endif
   vec3 ray=normalize(p);
   float angle=dot(ray,toSun);
   if(scatter<=0.||angle<.28||travel<.3)return 0.;
   vec3 offset=(eyeToSun*vec4(ray*travel/12.,0.)).xyz;
   float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   vec3 point=eyeToSun[3].xyz+offset*dither;
   float lit=0.;
   for(int i=0;i<12;i++){
     float z=unpackRGBAToDepth(texture2D(sunMap,point.xy));
     vec2 edge=abs(point.xy-.5);
     lit+=mix(step(point.z,z),.73,smoothstep(.44,.5,max(edge.x,edge.y)));
     point+=offset;
   }
   float forward=.033*smoothstep(.28,.9,angle)+.091*pow(angle,15.)+.164*pow(angle,109.);
   #ifdef INTERIOR
   return scatter*lit*(travel/(12.*12.))*forward*1.33;
   #else
   return scatter*lit*(travel/(32.*12.))*forward;
   #endif
 }
 uniform sampler2D depth;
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
   if(p.z> -43.){
     vec3 dx=tangent(p,centre,vec2(pixel.x,0.)),dy=tangent(p,centre,vec2(0.,pixel.y));
     vec3 n=normalize(cross(dx,dy));
     float radius=min(.72,-p.z*.096);
     vec2 span=radius/(scale*-p.z);
     vec2 dir=vec2(.7071,.7071);
     // The spiral is fixed on screen. There is no history behind a moving car.
     for(int i=0;i<14;i++){
       float t=(float(i)+.74)/14.;
       vec2 tap=centre+floor(dir*(.05+.96*t*t)*span/pixel+.5)*pixel;
       tap=clamp(tap,.5*pixel,1.-.5*pixel);
       vec3 delta=point(tap)-p;
       float d=length(delta);
       float angle=(dot(n,delta)-.004)/max(.001,d);
       occ+=max(0.,angle-.08)*(1.-smoothstep(.14*radius,radius,d));
       dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     }
     occ*=1.-smoothstep(26.,43.,-p.z);
   }
   gl_FragColor=vec4(min(.73,occ*.19),-p.z,airLight(p),1.);
 }`;
const resolve=`
 uniform sampler2D frame,contact,depth;
 uniform vec3 finish;
 uniform vec2 pixel,clipPlanes;
 varying vec2 uvv;
 vec2 tap(vec2 uv,float z,inout float norm){
   vec3 at=texture2D(contact,uv).rgb;
   float w=1./(.036+abs(at.y-z));
   norm+=w;
   return at.rb*w;
 }
 void main(){
   vec3 raw=texture2D(frame,uvv).rgb;
   float z=1./mix(clipPlanes.x,clipPlanes.y,texture2D(depth,uvv).r);
   float norm=0.;
   vec2 occ=vec2(0.);
   {
     occ=tap(uvv,z,norm);
     occ+=tap(uvv+pixel*vec2(1.16,.44),z,norm);
     occ+=tap(uvv+pixel*vec2(-.44,1.16),z,norm);
     occ+=tap(uvv+pixel*vec2(-1.16,-.44),z,norm);
     occ+=tap(uvv+pixel*vec2(.44,-1.16),z,norm);
     occ/=norm;
   }
   vec3 nearLight=textureLod(frame,uvv,2.4).rgb;
   vec3 air=textureLod(frame,uvv,5.1).rgb;
   // Small reflections keep their colour while bright areas bloom into the air.
   vec3 glint=max(nearLight-.69,0.)*.095+max(air-.56,0.)*.197;
   // Soften distant contrast by a fraction of a pixel, not the foreground.
   float range=smoothstep(18.,85.,z);
   raw=mix(raw,textureLod(frame,uvv,1.1).rgb,.34*range);
   #ifdef LOCAL_LIGHT
   // Retain the source scene's white balance and ACES response. Start with
   // the bounce colour of the surface being shaded, including on the moon.
   vec3 ambient=min(air,max(raw,.002))*vec3(.057,.061,.075);
   vec3 lit=raw*(1.-occ.x*finish.x)+ambient;
   lit+=finish.y*min(glint,vec3(.62))+vec3(1.,.549,.236)*occ.y;
   gl_FragColor=vec4(max(lit,vec3(0.))*finish.z,1.);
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
// Contact, diffusion, exposure. Small rooms need less haze. Sparse points
// of light should stay distinct against a black sky.
const grades={
 dunes:[.72,.37,.99],flight:[.56,.18,1],moon:[.62,.17,1],
 valley:[.91,.24,1.06],circuit:[.87,.52,1.04],liner:[.79,.42,1.05],
 jazz:[.72,.5,1.08],house:[.85,.38,1.02],gym:[.82,.34,1.02]
};
export function sceneLight(T,scene,reflection,area){
 const pixel=new T.Vector2(),scale=new T.Vector2(),clips=new T.Vector2();
 const screen=new T.BufferGeometry(),camera=new T.Camera();
 screen.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const world=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 scene.userData.mainView=world;
 const shade=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter});
 const key=reflection||area==='house'||area==='valley'?scene.children.find(x=>x.isDirectionalLight&&x.castShadow):null;
 const toSun=new T.Vector3(-.21,.205,-1).normalize();
 const finish=new T.Vector3();
 const uniforms={finish:{value:finish},sunMap:{value:null},eyeToSun:{value:new T.Matrix4()},toSun:{value:new T.Vector3()},scatter:{value:0},frame:{value:world.texture},depth:{value:world.depthTexture},contact:{value:shade.texture},pixel:{value:pixel},scale:{value:scale},clipPlanes:{value:clips}};
 function pass(fragmentShader){
   const m=new T.ShaderMaterial({fragmentShader,uniforms,vertexShader:`
     varying vec2 uvv;
     void main(){uvv=.5+.5*position.xy;gl_Position=vec4(position,1.);}
   `,depthWrite:false,depthTest:false,toneMapped:false});
   const mesh=new T.Mesh(screen,m);mesh.frustumCulled=false;return mesh
 }
 const ao=pass(contact),display=pass(resolve);
 if(area==='house')ao.material.defines={INTERIOR:1};
 if(area){display.material.defines={LOCAL_LIGHT:1};display.material.toneMapped=true}
 // Link the street shaders as a batch. Drawing the first material straight
 // after linking it makes the driver finish each program in turn. Use the
 // real linear target so we compile the same variants as the first frame.
 let warmed=false;
 function compilePasses(renderer){
   renderer.setRenderTarget(null);renderer.compile(display,camera);
   renderer.setRenderTarget(world);renderer.compile(ao,camera)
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
 function compileScene(renderer,eye,textures){
   if(warmed)return;
   const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
   try{
     // Chiefs runs without shadow maps. Its outgoing frame can still be
     // on screen while the destination compiles its sunlit materials.
     renderer.shadowMap.enabled=true;
     const float=renderer.extensions.has('EXT_color_buffer_float'),direct=scene.userData.lowPower||!float;
     let mirror=!!reflection;
     const batch=new T.Group(),seen=new Map();
     function keep(tex){
       if(tex?.isTexture&&!tex.isRenderTargetTexture&&tex.image?.width>=512)textures.add(tex)
     }
     scene.traverseVisible(o=>{
       if(!o.material)return;
       if(o.isReflector&&!scene.userData.lowPower)mirror=true;
       // One finish can cover a body, a wheel and an instanced fleet.
       const flag=o.isInstancedMesh?(o.instanceColor?4:2):o.isSkinnedMesh?8:1;
       const variants=seen.get(o.material)||0;
       if(variants&flag)return;
       seen.set(o.material,variants|flag);batch.children.push(o);
       if(textures){
         keep(o.material.map);
         for(const u of Object.values(o.material.uniforms||{}))keep(u.value)
       }
     });
     // With no post effects the screen and the reflections use different
     // colour spaces. The unused 1px target stands in for the water or deck.
     flatBatch(batch,()=>{
       if(!direct)compilePasses(renderer);
       else{
         if(mirror){
           if(!float)world.texture.type=T.UnsignedByteType;
           renderer.setRenderTarget(world);renderer.compile(batch,eye,scene)
         }
         renderer.setRenderTarget(null)
       }
       renderer.compile(batch,eye,scene)
     });
     warmed=true
   }finally{renderer.setRenderTarget(target);renderer.shadowMap.enabled=shadows}
 }
 function* prime(renderer,eye){
   const textures=new Set(),programs=renderer.info.programs,first=programs.length;
   compileScene(renderer,eye,textures);
   const linked=programs.slice(first);
   yield;
   // Three defers shader checks and uniform discovery until first use.
   // Spread those driver calls across the fade as each new link completes.
   for(const program of linked){
     if(program.isReady()){
       program.getUniforms();
       yield
     }
   }
   for(const tex of textures){
     renderer.initTexture(tex);
     yield
   }
 }
 // While the skiff is still in the pass, draw a few materials at a time
 // into the unused 1x1 colour target. Linking alone leaves uniform lookups,
 // textures and vertex buffers waiting for the first visible frame.
 function* approach(renderer){
   if(!renderer.extensions.has('EXT_color_buffer_float'))return;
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
   try{compilePasses(renderer)}finally{renderer.setRenderTarget(original)}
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
 let samples;
 function draw(renderer,eye,border,airborne){
   if(scene.userData.lowPower||!renderer.extensions.has('EXT_color_buffer_float')){
     renderer.render(scene,eye);border?.();return
   }
   if(area)finish.fromArray(grades[airborne?'flight':area]);
   if(area==='house'||area==='valley')toSun.copy(key.position).normalize();
   const {width:w,height:h}=renderer.domElement;
   if(world.width!==w||world.height!==h){
     const first=samples===undefined;
     if(first){
       const gl=renderer.getContext();
       // Support for rendering into a float target doesn't guarantee multisampling.
       samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).some(n=>n>=2)?2:0
     }
     world.samples=w<840?0:samples;
     world.setSize(w,h);shade.setSize(Math.ceil(w/2),Math.ceil(h/2));
     pixel.set(1/w,1/h);
     if(first&&reflection)compileScene(renderer,eye)
   }
   clips.set(1/eye.near,1/eye.far);
   scale.set(2/eye.projectionMatrix.elements[0],2/eye.projectionMatrix.elements[5]);
   reflection?.draw(renderer,eye);
   const target=renderer.getRenderTarget();
   try{
     renderer.setRenderTarget(world);renderer.render(scene,eye);border?.();
     uniforms.sunMap.value=key?.visible?key.shadow?.map?.texture||null:null;
     uniforms.scatter.value=uniforms.sunMap.value?(area==='house'?T.MathUtils.smoothstep(key.intensity,.93,3.2):1):0;
     if(uniforms.scatter.value){
       uniforms.eyeToSun.value.multiplyMatrices(key.shadow.matrix,eye.matrixWorld);
       uniforms.toSun.value.copy(toSun).transformDirection(eye.matrixWorldInverse)
     }
     renderer.setRenderTarget(shade);renderer.render(ao,camera)
   }finally{renderer.setRenderTarget(target)}
   renderer.render(display,camera)
 }
 function dispose(){
   reflection?.dispose();delete scene.userData.mainView;world.dispose();shade.dispose();ao.material.dispose();display.material.dispose();screen.dispose()
 }
 return {draw,dispose,approach,prime}
}
