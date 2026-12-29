import reel from './surfaces/broadway.mp4';

// All the LED walls see the same frame. Leave the logo on the cabinet
// until the first decoded frame, including if autoplay is unavailable.
export function broadwayFilm(T,shared,api){
 const panels=[],frustum=new T.Frustum(),matrix=new T.Matrix4();
 // Pre-bind a 1x1 linear RGBA texture so LED shaders link with the exact
 // same sampler binding before the VideoTexture arrives on first view.
 const placeholder=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);
 placeholder.minFilter=placeholder.magFilter=T.LinearFilter;
 placeholder.generateMipmaps=false;placeholder.needsUpdate=true;
 const film=shared.launchFilm={value:placeholder},live=shared.filmLive={value:0};
 // The clear coat on a cab sees the same wall at its actual street address.
 shared.walls={value:[]};shared.edges={value:[]};
 const book=document.getElementById('book');
 let video,blocked=false,playing=false,serial=0;
 function pause(){
   if(!playing)return;
   playing=false;serial++;video.pause()
 }
 function stopVideo(){
   if(!video)return;
   pause();live.value=0;
   document.removeEventListener('visibilitychange',pause);
   video.onerror=null;video.removeAttribute('src');video.load();video=null;
   if(film.value&&film.value!==placeholder)film.value.dispose();
   film.value=placeholder
 }
 function release(){
   stopVideo();
   placeholder.dispose();
   film.value=null
 }
 function failed(){blocked=true;stopVideo()}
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
   if(api.reduced){stopVideo();return}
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

// Ray from a mirror point on a cab or street fitting into the live LED walls.
export const ledReflection=`
 uniform sampler2D launchFilm;
 uniform float filmLive;
 uniform vec4 walls[LAUNCH_WALLS];
 uniform vec3 edges[LAUNCH_WALLS];
 vec3 passing(vec3 p,vec3 r,float wet){
   vec3 light=vec3(0.);
   for(int i=0;i<LAUNCH_WALLS;i++){
     vec3 edge=edges[i];
     vec2 face=vec2(-edge.y,edge.x);
     vec3 d=p-walls[i].xyz;
     float side=dot(d.xz,face),den=-dot(r.xz,face);
     if(den<.085||side<0.||side>den*65.)continue;
     float travel=side/den;
     vec3 hit=d+travel*r;
     vec2 uv=vec2(dot(hit.xz,edge.xy),hit.y)/vec2(edge.z,walls[i].w);
     vec2 border=min(uv,1.-uv);
     if(min(border.x,border.y)<=0.)continue;
     float fade=smoothstep(0.,.024+wet*.042,min(border.x,border.y));
     uv.x*=edge.z*.5625/walls[i].w;
     vec3 image=vec3(.36,.037,.011);
     if(uv.x<1.)image=textureLod(launchFilm,uv,0.).rgb;
     light+=image*image*fade*(1.-smoothstep(32.,65.,travel));
   }
   return light;
 }
`;
