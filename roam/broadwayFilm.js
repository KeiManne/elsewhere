import reel from './surfaces/broadway.mp4';

// All the LED walls see the same frame. Leave the logo on the cabinet
// until the first decoded frame, including if autoplay is unavailable.
export function broadwayFilm(T,shared,api){
 const panels=[],frustum=new T.Frustum(),matrix=new T.Matrix4();
 const film=shared.launchFilm={value:null},live=shared.filmLive={value:0};
 // The clear coat on a cab sees the same wall at its actual street address.
 shared.walls={value:[]};shared.edges={value:[]};
 const book=document.getElementById('book');
 let video,blocked=false,playing=false,serial=0;
 function pause(){
   if(!playing)return;
   playing=false;serial++;video.pause()
 }
 function release(){
   if(!video)return;
   pause();live.value=0;
   document.removeEventListener('visibilitychange',pause);
   video.onerror=null;video.removeAttribute('src');video.load();video=null;
   film.value.dispose();film.value=null
 }
 function failed(){blocked=true;release()}
 function screen(x,z,u,v,y,h){
   const r=Math.hypot(x-u,z-v,h)/2,w=Math.hypot(x-u,z-v);
   shared.walls.value.push(new T.Vector4(x,y,z,h));
   shared.edges.value.push(new T.Vector3((u-x)/w,(v-z)/w,w));
   panels.push({area:new T.Sphere(new T.Vector3((x+u)*.5,y+h*.5,(z+v)*.5),r),nx:z-v,nz:u-x})
 }
 function inView(camera){
   const p=camera.position;
   frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
   for(const {area,nx,nz} of panels){
     const c=area.center;
     if((p.x-c.x)*nx+(p.z-c.z)*nz>0&&c.distanceToSquared(p)<116*116&&frustum.intersectsSphere(area))return true
   }
   return false
 }
 function show(camera){
   if(blocked)return;
   if(api.reduced){release();return}
   if(document.hidden||book?.open||!inView(camera)){pause();return}
   if(!video){
     video=document.createElement('video');
     if(!video.canPlayType('video/mp4')){blocked=true;video=null;return}
     video.playsInline=true;video.disablePictureInPicture=true;
     video.defaultMuted=video.muted=video.loop=true;
     video.onerror=failed;video.src=reel;
     film.value=new T.VideoTexture(video);
     document.addEventListener('visibilitychange',pause)
   }
   if(!playing){
     playing=true;
     const request=++serial;
     video.play().catch(()=>{if(request===serial)failed()})
   }
   if(video.readyState>=2&&video.videoWidth&&video.videoHeight)live.value=1
 }
 return {screen,show,pause,dispose:release}
}
