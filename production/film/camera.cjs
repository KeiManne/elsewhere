// This hook runs in the capture page. It uses Three's development events
// and leaves the game bundle intact. A camera move lasts for one render.
module.exports=function camera(){
 const seen=new EventTarget();
 window.__THREE_DEVTOOLS__=seen;
 const aperture={x:0,y:0};
 let elapsed=1;
 let renderer,scene,eye,move,undo,draws=0,adjusted=0,pose;
 const waiting=new WeakSet(),errors=[],changes=[];
 let lastState,print,intended;
 let images=0;
 const proto=HTMLImageElement.prototype,src=Object.getOwnPropertyDescriptor(proto,'src');
 Object.defineProperty(proto,'src',{...src,set(url){
   if(/^data:image\//.test(url)&&!waiting.has(this)){
     waiting.add(this);images++;
     const done=event=>{
       if(event.type==='error')errors.push('Image decode');
       this.removeEventListener('error',done);
       this.removeEventListener('load',done);
       waiting.delete(this);images--
     };
     this.addEventListener('load',done);this.addEventListener('error',done)
   }
   src.set.call(this,url)
 }});
 const decode=window.createImageBitmap;
 window.createImageBitmap=async(...args)=>{
   images++;
   try{return await decode(...args)}finally{images--}
 };
 const data=cam=>({loc:cam.position.toArray(),rot:cam.rotation.toArray().slice(0,3),fov:cam.fov});
 // Apply the director's lens after the game positions the player, before
 // reflections, depth, AO and the colour pass read the camera matrices.
 function frameCamera(){
   if(!move||!eye||undo)return;
   const cam=eye,loc=cam.position.clone(),orient=cam.quaternion.clone(),fov=cam.fov;
   const {focusDepth,focusAmount}=scene.userData;
   undo=()=>{
     cam.position.copy(loc);cam.quaternion.copy(orient);cam.fov=fov;
     Object.assign(scene.userData,{focusDepth,focusAmount});
     cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   };
   const v=move(data(cam));
   if(v.loc)cam.position.fromArray(v.loc);
   if(v.delta)cam.position.add(cam.position.clone().fromArray(v.delta));
   if(v.rot)cam.rotation.set(...v.rot,'YXZ');
   if(v.aim)cam.lookAt(...v.aim);
   if(v.pitch)cam.rotateX(v.pitch);
   if(v.yaw)cam.rotateY(v.yaw);
   if(v.roll)cam.rotateZ(v.roll);
   if(v.fov)cam.fov=v.fov;
   if(v.focus!=null){
     scene.userData.focusDepth=v.focus;scene.userData.focusAmount=v.iris?0:v.blur??.82
   }
   cam.updateProjectionMatrix();
   // Sample a circular lens with parallel eyes. Offset the frustum so that
   // the point under any pixel at the focus distance stays at that pixel.
   if(v.iris){
     if(!(v.focus>0))throw Error('Missing focal plane');
     const {elements:p}=cam.projectionMatrix;
     const x=aperture.x*v.iris,y=aperture.y*v.iris;
     cam.translateX(x);cam.translateY(y);
     p[8]-=p[0]*x/v.focus;p[9]-=p[5]*y/v.focus;
     cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
   }
   cam.updateMatrixWorld(true);window.filmSet?.(scene,cam,v);
   adjusted++;intended=data(cam)
 }
 seen.addEventListener('observe',({detail:r})=>{
   if(!r.isWebGLRenderer||renderer)return;
   renderer=r;
   // draw() queries HDR at the top of the pass. Earlier matrix updates
   // in simulation still use the player's own view for picking and aiming.
   const has=r.extensions.has;
   r.extensions.has=function(name){
     if(name==='EXT_color_buffer_float'&&move&&!r.getRenderTarget())frameCamera();
     return has.apply(this,arguments)
   };
   const render=r.render;
   r.render=function(s,c){
     if(s?.isScene&&s.userData.mainView===r.getRenderTarget()&&c?.isPerspectiveCamera){
       // Alba hands off from the arrival camera to the player between
       // samples. Put the same lens on the incoming eye before it draws.
       const switchEye=undo&&c!==eye;
       if(switchEye){undo();undo=null;adjusted=0}
       scene=s;eye=c;draws++;
       if(switchEye)frameCamera();
       pose=data(c)
     }
     const result=render.apply(r,arguments);
     if(undo&&!r.getRenderTarget()){
       const restore=undo;undo=move=null;restore()
     }
     return result
   }
 });
 window.director={
   pending:()=>images,
   slate:()=>({at:at(),pose,prompt:prompted(),images,errors,changes}),
   // Shoot with a 180-degree shutter. Equally spaced views use the
   // same render interpolation as a fast display. Gameplay advances at 60 Hz.
   frame(j,n,lens,expose=true,samples=1){
     const canvas=renderer.domElement,gl=renderer.getContext();
     if(!print){
       // The game caps live pixels. Request a native frame for the offline camera.
       if(canvas.width!==innerWidth||canvas.height!==innerHeight)renderer.setDrawingBufferSize(innerWidth,innerHeight,1);
       const sheet=document.createElement('canvas');
       sheet.width=innerWidth;sheet.height=innerHeight;print=sheet.getContext('2d',{alpha:false})
     }
     for(let sub=0;sub<samples;sub++){
       draws=adjusted=0;
       if(lens)move=cam=>lens((j+sub/samples)/(n-1),cam);
       // Opposite pairs balance both ends of the exposure. The fractional
       // step left to the next tick depends on the last frame exposed.
       const r=samples>1?Math.sqrt((2*(sub>>1)+1)/samples):0;
       const a=(sub>>1)*2.399963229728653+(sub%2)*Math.PI;
       aperture.x=r*Math.cos(a);aperture.y=r*Math.sin(a);
       tick(1,elapsed*(window.filmRate??1)*1000/60);
       elapsed=expose?1/samples:1;
       if(undo)throw Error('Unfinished post pass');
       if(lens&&adjusted!==1)throw Error('No lens on this frame '+j);
       if(draws!==1||lens&&JSON.stringify(pose)!==JSON.stringify(intended))throw Error('Unexpected view '+JSON.stringify({j,sub,draws,pose,intended}));
       if(!sub){
         const data=[localStorage.getItem('km.elsewhere.v1'),localStorage.getItem('km.valley.v1')];
         if(lastState!==data.join())changes.push([j,...data.map(k=>JSON.parse(k))]);
         lastState=data.join()
       }
       if(!expose)break;
       if(canvas.width!==innerWidth||canvas.height!==innerHeight)throw Error('Wrong canvas '+canvas.width+' × '+canvas.height);
       if(images||errors.length)throw Error('Pending image at '+j+' '+images+' '+errors);
       print.globalAlpha=1/(sub+1);print.drawImage(canvas,0,0);
       if(gl.isContextLost()||gl.getError()||renderer.info.programs.some(v=>!v.isReady()))throw Error('Graphics at '+j)
     }
     if(!expose)return;
     const jpeg=print.canvas.toDataURL('image/jpeg',.987).split(',')[1];
     if(!jpeg||jpeg.length<innerWidth*innerHeight*.026)throw Error('Blank at '+j);
     return {jpeg,pose,draws,links:renderer.info.programs.length}
   }
 }
}
