import {neon} from './timesLight.js';
import {panels} from './timesStreet.js';
import {actorPass,mirrorFrame,clipMirror} from './reflectPlane.js';

// The ground floor of each building is a strip of contiguous panes. A single
// view serves the nearest visible strip, including angled Broadway frontages.
export function shopWindow(T,scene,light){
 const pools=panels(T);
 const panes=[],clip=new T.Frustum(),matrix=new T.Matrix4(),face=new T.Vector3();
 const wall=new T.Vector4(),vp=new T.Matrix4(),amount={value:0},moving={value:null};
 const uniforms={paneWall:{value:wall},paneVP:{value:vp},paneWeight:amount,streetCast:moving};
 function register(a,b,x,z,w,nx,nz,id,span,display){
   const plane=new T.Plane().setComponents(nx,0,nz,-nx*a-nz*b);
   const box=new T.Box3().setFromPoints([new T.Vector3(a,.43,b),new T.Vector3(x,4.55,z)]);
   panes.push({plane,box,w,x:a,z:b,tx:(x-a)/w,tz:(z-b)/w});
   if(!span)return; // The ticket office lights its own pavement.
   const forward=nz*(x-a)-nx*(z-b)>0,u=forward?a:x,v=forward?b:z;
   function at(t,d){return [u+nz*t+nx*d,.007,v-nx*t+nz*d]}
   const centre=display?Math.hypot(display.x-u,display.z-v):0;
   pools.quad([at(0,4.42),at(w,4.42),at(w,0),at(0,0)],[0,1,0],[w,span,id,centre])
 }
 function focus(eye){
   let best,score=101;
   eye.getWorldDirection(face);
   clip.setFromProjectionMatrix(matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
   for(const pane of panes){
     const d=pane.plane.distanceToPoint(eye.position);
     if(d<.056||d>9.5||!clip.intersectsBox(pane.box))continue;
     const along=(eye.position.x-pane.x)*pane.tx+(eye.position.z-pane.z)*pane.tz;
     const end=Math.max(0,-along,along-pane.w),look=-face.dot(pane.plane.normal);
     const cost=d*d+end*end+3*(1-look);
     if(cost<score){score=cost;best=pane}
   }
   return best
 }
 function cast(hero,actors,sight){
   const drawActors=actorPass(T,scene,[hero,...actors]);
   const mirror=new T.PerspectiveCamera(),r=new T.WebGLRenderTarget(1,1);
   const near=new T.Plane(),corner=new T.Vector4();
   const pace=mirrorFrame(T,scene.userData.touchAuto?15:45,1.092);
   mirror.layers.set(2);
   function draw(renderer,eye){
     amount.value=0;
     if(scene.userData.lowPower||eye.position.y>6.98||eye.position.y<.09)return false;
     const chosen=focus(eye);
     if(!chosen)return false;
     const {plane,box}=chosen;
     const weight=1-T.MathUtils.smoothstep(box.distanceToPoint(eye.position),5.43,9.46);
     if(weight<=0)return false;
     amount.value=weight;
     const rScale=Math.max(.25,scene.userData.perf?.reflectionScale??1);
     const wide=pace(eye,light.frame,chosen,rScale);
     if(!wide)return false;
     const n=plane.normal;
     wall.set(n.x,0,n.z,plane.constant);
     mirror.position.copy(eye.position).addScaledVector(n,-2*plane.distanceToPoint(eye.position));
     mirror.up.set(0,1,0).applyQuaternion(eye.quaternion).reflect(n);
     mirror.lookAt(face.reflect(n).add(mirror.position));
     mirror.updateMatrixWorld();
     mirror.projectionMatrix.copy(wide.projectionMatrix);
     // Reject actors on the other side of the building. The near plane
     // of the looking glass is the actual window, even on a sloping block.
     near.copy(plane).applyMatrix4(mirror.matrixWorldInverse);
     if(!clipMirror(mirror,near,corner)){amount.value=0;return false}
     vp.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
     const {width,height}=renderer.domElement,k=Math.min(scene.userData.touchAuto?.4:.526,(scene.userData.touchAuto?288:608)/Math.max(width,height));
     r.setSize(Math.max(1,Math.round(width*k)),Math.max(1,Math.round(height*k)));
     moving.value=r.texture;
     const on=hero.visible;
     try{
       hero.visible=true;
       sight.select(mirror);
       drawActors(renderer,r,mirror)
     }finally{hero.visible=on}
     return true
   }
   return {draw,dispose(){moving.value=null;r.dispose()}}
 }
 function spill(rooms,opened,records){
   // One strip per frontage. Share the shop's source image so its colour
   // reaches the matching paving stones, broken at each frame and bay.
   pools.draw(scene,new T.ShaderMaterial({
     uniforms:{rooms:{value:rooms},opened,street:light.shared.street,reply:{value:records.glow}},
     depthWrite:false,transparent:true,blending:T.AdditiveBlending,
     vertexShader:`
       attribute vec4 tag;
       varying vec4 bay;
       varying vec2 st,world;
       void main(){
         world=position.xz;bay=tag;st=vec2(uv.x*tag.x,(1.-uv.y)*4.42);
         gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
       }`,
     fragmentShader:neon+`
       uniform sampler2D rooms,street;
       uniform float opened;
       uniform vec4 reply;
       varying vec4 bay;
       varying vec2 st,world;
       void main(){
         float glass=st.x/bay.y,along=fract(glass);
         float id=floor(12.*grain(vec2(floor(glass),bay.z)));
         vec2 page=vec2(mod(id,3.),3.-floor(id/3.));
         vec3 tint=textureLod(rooms,(page+vec2(.16+.68*along,.35))/vec2(3.,4.),5.).rgb;
         float panel=1.-smoothstep(.35,.46,abs(along-.5));
         float bars=smoothstep(.05,.13+st.y*.34,abs(fract(glass*4.+.5)-.5));
         float fall=smoothstep(.108,.414,st.y)*(1.-smoothstep(.42,4.42,st.y));
         float detail=texture2D(street,world*.454).r;
         float punch=(.57+.43*bars)*(.24+.76*panel)*(.66+.66*detail);
         float offset=st.x-bay.w;
         if(bay.w>0.&&abs(offset)<${records.half}){
           vec4 delta=abs(offset-vec4(${records.lamps.join(',')}));
           vec4 pools=1.-smoothstep(vec4(.19),vec4(1.42+st.y*.22),delta);
           float lamp=dot(pools,vec4(.22)+reply*.94);
           gl_FragColor=vec4(vec3(.34,.182,.072)*(.15+lamp),fall*(.52+.9*detail));
           return;
         }
         float end=min(st.x,bay.x-st.x);
         gl_FragColor=vec4(vec3(.023,.018,.012)+.314*tint*tint,opened*fall*punch*smoothstep(.1,.87,end));
       }`
   }))
 }
 return {register,uniforms,cast,spill}
}

export const shopLight=`
 uniform vec4 paneWall;
 uniform mat4 paneVP;
 uniform float paneWeight;
 uniform sampler2D streetCast;
 vec3 onGlass(vec3 p,vec3 dir,vec3 normal,vec3 env,vec2 st){
   float d=length(p-cameraPosition);
   float near=1.-smoothstep(21.,46.,d);
   if(near<=0.||cameraPosition.y<0.)return env;
   vec3 ray=reflect(dir,normal);
   // Subtle bow in each sheet of glass and a few rivulets below the lintel.
   float drop=noise(st*vec2(87.,7.3));
   vec2 ripple=vec2(sin(st.x*3.14),sin(st.y*1.34))*.0017+vec2(.008,-.004)*smoothstep(.69,.87,drop);
   vec3 reflected=env;
   if(streetReady>.5){
     vec3 view=streetView(p,normalize(ray+vec3(ripple.x,ripple.y,ripple.x)),1.33);
     reflected=mix(env,view*.59+env*.52,near);
   }
   if(paneWeight>.001&&abs(dot(paneWall,vec4(p,1.)))<.05){
     vec4 clip=paneVP*vec4(p,1.);
     vec2 uv=clip.xy/clip.w*.5+.5+ripple*.193;
     if(clip.w>0.&&all(lessThan(abs(uv-.5),vec2(.5)))){
       vec4 actor=texture2D(streetCast,uv);
       reflected=mix(reflected,actor.rgb*2.11+.006,paneWeight*actor.a);
     }
   }
   return reflected;
 }
`;
