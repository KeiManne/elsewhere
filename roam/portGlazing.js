import {actorPass,mirrorFrame} from './reflectPlane.js';
import {streetPlate} from './streetPlate.js';
import streets from './portGlass.webp';

// Eight half panoramas from Ocean Drive, the canal and their cross streets.
// They were rendered in an empty Port Nami, without the cars or the player.
// Sample the plate in the direction of the reflection, with a depth correction
// for the opposite kerb. The wheel needs more distance than the shop opposite.
export function glazing(T){
 const plate=streetPlate(T,streets);
 plate.colorSpace=T.SRGBColorSpace;
 const mirror={passing:{value:null},mirrorVP:{value:new T.Matrix4()},windowPlane:{value:new T.Vector2(1000,0)}};
 const mood={uNight:{value:0},uMoodSky:{value:new T.Vector3(1,1,1)}};
 function sheet(rooms,enamel){
   const mat=new T.ShaderMaterial({
     transparent:!rooms,depthWrite:rooms,fog:true,
     uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),street:{value:plate},
       ...mirror,...mood,...(enamel?{wear:{value:enamel.plate},etched:enamel.loaded}:{})},
     defines:rooms?{ROOM:1}:enamel?{SHOP:1}:{},
     side:enamel?T.DoubleSide:T.FrontSide,forceSinglePass:true,
     vertexShader:`
       #include <fog_pars_vertex>
       varying vec3 point,face,pigment;
       varying vec2 pane,front,site,cell;
       varying float seed;
       void main(){
         #ifdef SHOP
           mat4 place=modelMatrix;
           pigment=vec3(1.);
         #else
           mat4 place=modelMatrix*instanceMatrix;
           pigment=instanceColor;
         #endif
         vec3 centre=place[3].xyz;
         point=(place*vec4(position,1.)).xyz;
         face=normalize(place[2].xyz);
         pane=uv;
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
       uniform float uNight;
       uniform vec3 uMoodSky;
       #ifdef SHOP
         uniform sampler2D wear;
         uniform float etched;
       #endif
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
         #ifdef SHOP
           // The interior wash comes from the fluorescent strips above the
           // shelves. Outside, the street stays visible at a grazing angle.
           vec2 grain=(texture2D(wear,point.zy*.57).gb-.5)*etched;
           vec3 polish=normalize(face+vec3(0.,grain.yx)*.026);
           vec3 ray=reflect(-eye,polish);
         #else
           vec3 ray=reflect(-eye,face);
         #endif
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
           vec3 lining=mix(pigment*.22,pigment*.74,side)*mix(vec3(1.),uMoodSky,.55);
           lining=mix(lining,mix(vec3(.18,.105,.057),vec3(.38,.251,.135),seed)*folds*mix(vec3(1.),uMoodSky,.5),curtain*.69);
           float shade=smoothstep(.6+.23*seed,.61+.23*seed,room.y)*step(.39,seed);
           lining=mix(lining,vec3(.294,.227,.161)*(.8+.2*cos(150.*room.y))*mix(vec3(1.),uMoodSky,.55),shade);
           lining+=vec3(.95,.54,.22)*uNight*step(.46,seed)*(1.-.45*curtain)*(1.-.6*shade);
           vec3 body=mix(lining,reflected*mix(vec3(1.),uMoodSky,.75),shine+.074);
           gl_FragColor=vec4(body*(.48+.52*recess),1.);
         #else
           reflected*=mix(vec3(1.),uMoodSky,.6*uNight);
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
           #ifdef SHOP
             float rim=pow(max(0.,1.-abs(dot(eye,face))),3.);
             float film=1.-smoothstep(.0,.024,min(trim.x,trim.y));
             if(!gl_FrontFacing){
               // Back of the pane. Project the reflected ray up to the
               // actual lights rather than showing the pier on both sides.
               vec2 ceiling=point.xz+ray.xz*(3.5-point.y)/max(.01,ray.y);
               float strip=abs(abs(ceiling.y+6.45)-3.38);
               float run=abs(mod(ceiling.x-10.41+1.225,2.45)-1.225);
               float bulb=(1.-smoothstep(.07,.19,abs(run-.11)))*(1.-smoothstep(.91,1.17,strip));
               float lit=step(.01,ray.y)*step(abs(ceiling.x-10.41),3.31);
               reflected=vec3(.104,.102,.145)+lit*vec3(2.9,3.4,3.37)*bulb;
               weight=0.;
             }
             float glint=.11+.65*rim+.17*weight+.024*abs(grain.x);
             gl_FragColor=vec4(reflected*(1.-.76*film),min(.88,glint+.28*film));
           #else
             gl_FragColor=vec4(reflected*(.62+.38*recess),min(.88,(shine+.079)*pigment.r+.27*weight));
           #endif
         #endif
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
         #include <fog_fragment>
       }`
   });
   mat.customProgramCacheKey=()=>rooms?'port-glass-room':enamel?'port-glass-shop':'port-glass-clear';
   return mat
 }
 // The shop can finish building after the rest of the street. Register
 // its actual frontage then, keeping one mirror pass for every window.
 const walls=[];
 function shopGlass(enamel,x,z){
   walls.push({x,z,zSpan:6.5,normal:-1,box:new T.Box3(new T.Vector3(x-.15,.06,z-6.3),new T.Vector3(x,2.86,z+6.3))});
   return sheet(false,enamel)
 }
 return {clear:sheet(false),room:sheet(true),walls,shopGlass,mood}
}

// Match storefront mirror cost to the active graphics tier without dropping
// passing reflections from the pavement or shop windows.
export function reflectionBudget({touchAuto=false,balanced=false,lowPower=false,width=1280,height=720,reflectionScale=1,speedKmh=0}={},out={}){
 if(lowPower||touchAuto&&(speedKmh>22||reflectionScale<=.4)){
   out.enabled=false;out.hz=0;out.margin=1;out.reach=0;out.fadeStart=0;out.width=1;out.height=1;
   return out
 }
 const maxSide=Math.max(1,width,height);
 const refMul=Math.max(.35,Math.min(1,reflectionScale));
 const scale=(touchAuto?Math.min(.36,420/maxSide):balanced?Math.min(.48,640/maxSide):Math.min(.55,768/maxSide))*(.6+.4*refMul);
 const baseHz=touchAuto?12:balanced?20:30;
 out.enabled=true;
 out.hz=Math.max(4,Math.round(baseHz*refMul));
 out.margin=touchAuto?1.14:balanced?1.1:1.08;
 out.reach=(touchAuto?10.5:balanced?12:13)*(.75+.25*refMul);
 out.fadeStart=(touchAuto?6.5:balanced?7.5:8)*(.75+.25*refMul);
 out.width=Math.max(1,Math.round(width*scale));
 out.height=Math.max(1,Math.round(height*scale));
 return out
}

// One virtual camera serves a whole side of the street. Only the people and
// vehicles use layer 2. No duplicate skeletons or second district render.
export function passingTraffic(T,scene,actors,{clear,walls}){
 const matrix=new T.Matrix4(),visible=new T.Frustum(),glass=clear.uniforms;
 for(const item of scene.children){
   if(!item.isInstancedMesh||item.material!==clear)continue;
   for(let i=0;i<item.count;i++){
     item.getMatrixAt(i,matrix);
     const m=matrix.elements;
     if(Math.abs(m[8])<.99)continue;
     const radius=Math.hypot(m[2],m[5])*.5;
     walls.push({x:m[12],z:m[14],zSpan:radius,normal:m[8],bounds:new T.Sphere(new T.Vector3(m[12],m[13],m[14]),radius)})
   }
 }
 const mirror=new T.PerspectiveCamera(),forward=new T.Vector3();
 const target=new T.WebGLRenderTarget(1,1);
 glass.passing.value=target.texture;
 mirror.layers.set(2);
 const renderActors=actorPass(T,scene,actors);
 const paceMobile=mirrorFrame(T,12,1.14),paceBalanced=mirrorFrame(T,20,1.1);
 const budgetOpts={touchAuto:false,balanced:false,lowPower:false,width:1,height:1,reflectionScale:1,speedKmh:0};
 const budgetOut={enabled:false,hz:0,margin:1,reach:0,fadeStart:0,width:1,height:1};
 let time=0,speedKmh=0,lastDraw=-1,hasFrame=false,lastWall=null;
 function draw(renderer,eye){
   const line=glass.windowPlane.value;
   line.set(1000,0);
   const {lowPower,touchAuto,balanced,perf}=scene.userData;
   const reflectionScale=perf?.reflectionScale??1;
   if(lowPower){
     if(target.width>1||target.height>1)target.setSize(1,1);
     hasFrame=false;lastWall=null;return
   }
   if(eye.position.y>7)return;
   const {width,height}=renderer.domElement;
   budgetOpts.touchAuto=!!touchAuto;budgetOpts.balanced=!!balanced;budgetOpts.lowPower=false;
   budgetOpts.width=width;budgetOpts.height=height;budgetOpts.reflectionScale=reflectionScale;budgetOpts.speedKmh=speedKmh;
   const budget=reflectionBudget(budgetOpts,budgetOut);
   if(!budget.enabled){hasFrame=false;lastWall=null;return}
   visible.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
   let wall,best=budget.reach;
   const ex=eye.position.x,ez=eye.position.z;
   for(let i=0;i<walls.length;i++){
     const pane=walls[i];
     const distance=(ex-pane.x)*pane.normal;
     if(distance<=.1||distance>=best)continue;
     if(Math.abs(ez-pane.z)>best+pane.zSpan+16)continue;
     if(pane.box?visible.intersectsBox(pane.box):visible.intersectsSphere(pane.bounds)){best=distance;wall=pane.x}
   }
   if(wall===undefined)return;
   line.set(wall,1-T.MathUtils.smoothstep(best,budget.fadeStart,budget.reach));
   // Keep the saved image and its projection together. Stagger mobile and
   // balanced updates away from sun shadow frames when on the same frontage.
   const paced=!!(touchAuto||balanced||reflectionScale<.99);
   if(paced&&hasFrame&&wall===lastWall&&scene.userData.shadowUpdated)return;
   if(paced&&hasFrame&&wall===lastWall&&time>=lastDraw&&time-lastDraw<1/Math.max(4,budget.hz))return;
   const view=touchAuto?paceMobile(eye,time,wall):balanced?paceBalanced(eye,time,wall):eye;
   if(!view)return;
   mirror.position.copy(eye.position);mirror.position.x=2*wall-eye.position.x;
   mirror.up.set(0,1,0).applyQuaternion(eye.quaternion);mirror.up.x*=-1;
   eye.getWorldDirection(forward);forward.x*=-1;
   mirror.lookAt(forward.add(mirror.position));mirror.updateMatrixWorld();
   mirror.projectionMatrix.copy(view.projectionMatrix);
   mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
   glass.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   if(target.width!==budget.width||target.height!==budget.height)target.setSize(budget.width,budget.height);
   renderActors(renderer,target,mirror);
   hasFrame=true;lastWall=wall;lastDraw=time
 }
 return {draw,set time(t){time=t},set speed(kmh){speedKmh=kmh},dispose(){glass.passing.value=null;target.dispose()}}
}
