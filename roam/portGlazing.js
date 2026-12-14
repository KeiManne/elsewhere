import streets from './portGlass.webp';

// Eight half panoramas from Ocean Drive, the canal and their cross streets.
// They were rendered in an empty Port Nami, without the cars or the player.
// Sample the plate in the direction of the reflection, with a depth correction
// for the opposite kerb. The wheel needs more distance than the shop opposite.
export function glazing(T){
 const plate=new T.TextureLoader().load(streets,t=>t.image.decode?.().catch(()=>{}));
 plate.colorSpace=T.SRGBColorSpace;
 function sheet(rooms){
   return new T.ShaderMaterial({
     transparent:!rooms,depthWrite:rooms,fog:true,
     uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),street:{value:plate},
       passing:{value:null},mirrorVP:{value:new T.Matrix4()},windowPlane:{value:new T.Vector2(1000,0)}},
     defines:rooms?{ROOM:1}:{},
     vertexShader:`
       #include <fog_pars_vertex>
       varying vec3 point,face,pigment;
       varying vec2 pane,front,site,cell;
       varying float seed;
       void main(){
         mat4 place=modelMatrix*instanceMatrix;
         vec3 centre=place[3].xyz;
         point=(place*vec4(position,1.)).xyz;
         face=normalize(place[2].xyz);
         pane=uv; pigment=instanceColor;
         seed=fract(dot(floor(centre*4.),vec3(.271,.171,.137)));
         if(abs(face.x)>.7||(centre.x<8.&&abs(centre.z-9.19)<2.)){
           if(centre.x<15.){
             front=vec2(-1.,0.);
             if(centre.z>20.){site=vec2(3.74,35.);cell=vec2(0.,1.);}
             else if(centre.z< -20.){site=vec2(3.2,-40.);cell=vec2(0.,2.);}
             else{site=vec2(4.1,6.);cell=vec2(0.,0.);}
           }else if(face.x<0.){
             front=vec2(-1.,0.);site=vec2(32.95,-35.);cell=vec2(1.,1.);
           }else{
             front=vec2(1.,0.);
             if(centre.x<40.){site=vec2(26.5,6.);cell=vec2(1.,0.);}
             else{site=vec2(56.33,35.);cell=vec2(1.,2.);}
           }
         }else{
           front=vec2(0.,sign(face.z));
           site=vec2(10.45,face.z>0.?15.46:-15.51);
           cell=vec2(face.z>0.?0.:1.,3.);
         }
         vec4 mvPosition=viewMatrix*vec4(point,1.);
         gl_Position=projectionMatrix*mvPosition;
         #include <fog_vertex>
       }`,
     fragmentShader:`
       #include <common>
       #include <fog_pars_fragment>
       uniform sampler2D street;
       #ifndef ROOM
         uniform sampler2D passing;
         uniform mat4 mirrorVP;
         uniform vec2 windowPlane;
       #endif
       varying vec3 point,face,pigment;
       varying vec2 pane,front,site,cell;
       varying float seed;
       void main(){
         vec3 eye=normalize(cameraPosition-point);
         vec3 ray=reflect(-eye,face);
         float edge=1.-clamp(dot(eye,face),0.,1.);
         vec2 offset=point.xz-site;
         // Repeat the neighbourhood on the inland blocks.
         offset-=40.*floor(offset/40.+.5);
         float span=cell.x<.5&&cell.y<2.5?20.:10.6;
         float reach=span/max(.04,dot(ray.xz,front));
         if(ray.y<-.001)reach=min(reach,max(1.,point.y/(-ray.y)));
         vec3 hit=vec3(offset.x,point.y-2.36,offset.y)+ray*reach;
         vec2 screen=vec2(atan(dot(hit.xz,vec2(-front.y,front.x)),max(.05,dot(hit.xz,front)))/PI+.5,
                           .5-atan(hit.y,length(hit.xz))*2./PI);
         vec2 uv=(cell+clamp(screen,vec2(.008,.016),vec2(.992,.984)))*vec2(.5,.25);
         vec3 reflected=texture2D(street,vec2(uv.x,1.-uv.y)).rgb;
         reflected=mix(reflected,vec3(.202,.375,.515),1.-smoothstep(-.06,.06,screen.y));
         vec2 trim=min(pane,1.-pane);
         float recess=smoothstep(.0,.056,min(trim.x,trim.y));
         float shine=.19+.63*edge*edge+.14*smoothstep(-.11,.11,ray.y);
         reflected=reflected*vec3(.87,.975,1.07)+vec3(.009,.018,.022);
         #ifdef ROOM
           // Recessed inner lining, drawn shutters and blinds at different heights.
           vec2 view=vec2(dot(ray.xz,vec2(face.z,-face.x)),ray.y);
           vec2 room=pane+view*.29;
           float side=smoothstep(.39,.48,abs(room.x-.5));
           float folds=.72+.28*sin(96.*room.x+seed*18.);
           float curtain=smoothstep(.23+seed*.24,.26+seed*.24,abs(room.x-.5));
           vec3 lining=mix(pigment*.22,pigment*.74,side);
           lining=mix(lining,mix(vec3(.18,.105,.057),vec3(.38,.251,.135),seed)*folds,curtain*.69);
           float shade=smoothstep(.6+.23*seed,.61+.23*seed,room.y)*step(.39,seed);
           lining=mix(lining,vec3(.294,.227,.161)*(.8+.2*cos(150.*room.y)),shade);
           vec3 body=mix(lining,reflected,shine+.074);
           gl_FragColor=vec4(body*(.48+.52*recess),1.);
         #else
           // The baked neighbourhood stays still. Only the nearby road users
           // need another view, projected from behind this row of windows.
           float weight=0.;
           if(cameraPosition.y>0. && abs(face.x)>.99 && abs(point.x-windowPlane.x)<.33){
             vec4 clip=mirrorVP*vec4(point,1.);
             vec2 at=clip.xy/clip.w*.5+.5;
             if(clip.w>0. && all(lessThan(abs(at-.5),vec2(.5)))){
               vec4 live=texture2D(passing,at);
               weight=windowPlane.y*live.a;
               reflected=mix(reflected,live.rgb,weight);
             }
           }
           gl_FragColor=vec4(reflected*(.62+.38*recess),min(.88,shine+.079+.27*weight));
         #endif
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
         #include <fog_fragment>
       }`
   })
 }
 return {clear:sheet(false),room:sheet(true)}
}

// One virtual camera serves a whole side of the street. Only the people and
// vehicles use layer 2. No duplicate skeletons or second district render.
export function passingTraffic(T,scene,actors){
 const walls=[],matrix=new T.Matrix4(),visible=new T.Frustum();
 let glass;
 for(const item of scene.children){
   const uniforms=item.material?.uniforms;
   if(!item.isInstancedMesh||!item.material.transparent||!uniforms?.passing)continue;
   glass=uniforms;
   for(let i=0;i<item.count;i++){
     item.getMatrixAt(i,matrix);
     const m=matrix.elements;
     if(Math.abs(m[8])<.99)continue;
     walls.push({x:m[12],normal:m[8],bounds:new T.Sphere(new T.Vector3(m[12],m[13],m[14]),Math.hypot(m[2],m[5])*.5)})
   }
 }
 const mirror=new T.PerspectiveCamera(),forward=new T.Vector3(),colour=new T.Color();
 const target=new T.WebGLRenderTarget(1,1);
 glass.passing.value=target.texture;
 mirror.layers.set(2);
 for(const actor of actors)actor.traverse(node=>{if(node.isMesh)node.layers.enable(2)});
 for(const node of scene.children)if(node.isLight)node.layers.enable(2);
 const ignore=()=>{};
 function draw(renderer,eye){
   const line=glass.windowPlane.value;
   line.set(1000,0);
   if(scene.userData.lowPower||eye.position.y>7)return;
   visible.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
   let wall,best=13;
   for(const pane of walls){
     const distance=(eye.position.x-pane.x)*pane.normal;
     if(distance>.1&&distance<best&&visible.intersectsSphere(pane.bounds)){best=distance;wall=pane.x}
   }
   if(wall===undefined)return;
   line.set(wall,1-T.MathUtils.smoothstep(best,8,13));
   mirror.position.copy(eye.position);mirror.position.x=2*wall-eye.position.x;
   mirror.up.set(0,1,0).applyQuaternion(eye.quaternion);mirror.up.x*=-1;
   eye.getWorldDirection(forward);forward.x*=-1;
   mirror.lookAt(forward.add(mirror.position));mirror.updateMatrixWorld();
   mirror.projectionMatrix.copy(eye.projectionMatrix);
   mirror.projectionMatrixInverse.copy(eye.projectionMatrixInverse);
   glass.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   const {width,height}=renderer.domElement,k=Math.min(.55,768/Math.max(width,height));
   target.setSize(Math.max(1,Math.round(width*k)),Math.max(1,Math.round(height*k)));
   const {background,onBeforeRender}=scene,old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha(),shadows=renderer.shadowMap.autoUpdate;
   renderer.getClearColor(colour);
   try{
     // Do not invoke the water reflection or consume the sun's shadow update.
     scene.background=null;scene.onBeforeRender=ignore;renderer.shadowMap.autoUpdate=false;
     renderer.setClearColor(0,0);renderer.setRenderTarget(target);renderer.render(scene,mirror)
   }finally{
     renderer.setRenderTarget(old);renderer.setClearColor(colour,alpha);renderer.shadowMap.autoUpdate=shadows;
     scene.onBeforeRender=onBeforeRender;scene.background=background
   }
 }
 return {draw,dispose(){glass.passing.value=null;target.dispose()}}
}
