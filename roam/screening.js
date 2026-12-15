import reel from './surfaces/pier.mp4';
import posters from './surfaces/stills.jpg';
import {streetPlate} from './streetPlate.js';
import {scenery} from './boardwalk.js';

const {sin,PI}=Math;
// Three six-second cuts filmed from the actual waterfront at 15 fps. The
// projector also works as a still carousel when autoplay or video is off.
export function screening(T,room,light){
 const image={value:null},paint=light.paint;
 const still={value:streetPlate(T,posters)},frame={value:0},mix={value:0};
 const preview={value:0},loaded={value:0};
 const clock={value:0};
 const mat=new T.ShaderMaterial({
   uniforms:{image,still,frame,mixFilm:mix,preview,clock,loaded},
   vertexShader:`
     varying vec2 v;
     void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,
   fragmentShader:`
     varying vec2 v;
     uniform sampler2D image,still;
     uniform float frame,mixFilm,preview,clock,loaded;
     void main(){
       vec3 paper=vec3(.64,.562,.46);
       vec3 film=paper;
       if(mixFilm>.5)film=texture2D(image,v).rgb;
       else if(loaded>.5)film=texture2D(still,vec2(v.x,(v.y+2.-frame)/3.)).rgb;
       float edge=1.-.492*dot(v-.5,v-.5);
       vec3 colour=.047*paper+film*film*1.962*edge;
       if(preview>0.){
         float t=clamp(clock/1.56,0.,1.);
         float phase=preview>1.?t*6.2831853:0.;
         vec2 p=vec2(v.x*1.778-.323-1.151*t,v.y-.49+.012*sin(t*9.));
         p=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*p;
         p.x=abs(p.x);
         float a=smoothstep(-.005,.005,min(.026-p.y,min(p.y+.087,.352-p.x+p.y)));
         float b=smoothstep(-.006,.006,min(p.y-.018,.236-1.31*p.x-p.y));
         vec3 boat=mix(vec3(.946,.724,.444),vec3(1.48,1.278,1.01),step(.054,p.y+.4*p.x));
         vec3 field=mix(vec3(.038,.174,.223),vec3(1.06,.53,.28),smoothstep(.44,.449,v.y));
         colour=mix(mix(field,boat,max(a,b))*edge,colour,smoothstep(.8,1.,t));
       }
       gl_FragColor=vec4(colour,1.);
       #include <colorspace_fragment>
     }
   `
 });
 const wall=new T.Mesh(new T.PlaneGeometry(4.62,2.599),mat);
 wall.rotation.y=-PI/2;wall.position.set(6.226,2.31,-3.902);room.add(wall);
 const mount=scenery(T,room,paint(2)),box=mount.box;
 box(.285,4.262,-3.9,.078,1.081,.078,0x1e1e1c);
 box(.285,3.724,-3.9,.452,.17,.62,0x383537);
 for(let i=0;i<12;i++)box(.516,3.724,-4.151+i*.021,.018,.128,.011,0x131417);
 mount.rod(.494,3.723,-3.774,.587,3.723,-3.774,.136,0x272526);
 const glass=scenery(T,room);
 glass.oval(.588,3.726,-3.774,.013,.054,.054,0xffebc5);
 for(const z of [-6.014,-1.886]){
   box(6.003,.697,z,.256,.377,.232,0x302a27);
   for(const [r,y] of [[.147,.633],[.077,.801]])mount.rod(5.881,y,z,5.862,y,z,r,0x161514)
 }
 mount.finish();glass.finish();
 const now=()=>document.hidden||document.querySelector('dialog[open]');
 let movie,paused=false,live=false,pending=false,unavailable=false;
 let time=0;
 function pause(){
   if(movie&&!movie.paused)movie.pause();
   paused=true
 }
 function play(){
   if(pending||!live||now()||unavailable||!movie)return;
   paused=false;pending=true;
   const player=movie;
   player.play().catch(()=>{if(player===movie&&!paused)unavailable=true}).finally(()=>{if(player===movie)pending=false})
 }
 function visibility(){
   if(document.hidden)pause()
 }
 function start(saved,reduced){
   time=saved?12:0;frame.value=saved?2:0;live=true;
   if(reduced)return;
   if(saved)roll(saved);
   const v=movie=document.createElement('video');
   v.muted=true;v.playsInline=true;v.loop=true;v.disablePictureInPicture=true;
   v.onerror=()=>{if(movie===v)unavailable=true};
   v.onloadedmetadata=()=>{if(v===movie&&time>0)v.currentTime=time};
   v.src=reel;
   image.value=new T.VideoTexture(v);
   document.addEventListener('visibilitychange',visibility);
   play()
 }
 function roll(take){
   preview.value=take==='spin'?2:1;clock.value=0;time=12;
   if(movie?.readyState>=1)movie.currentTime=12
 }
 function advance(dt,saved,reduced){
   if(!live)return;
   loaded.value=still.value.image?1:0;
   if(!reduced&&preview.value>0){
     clock.value+=dt;
     if(clock.value>1.56)preview.value=0
   }
   if(reduced)preview.value=0;
   const previous=time;
   if(movie&&!unavailable){
     if(paused)play();
     if(movie.readyState>=1)time=movie.currentTime;
     if(!saved&&time>=11.97)time=movie.currentTime=0
   }else if(!reduced)time=(time+dt)%(saved?18:12);
   if(saved&&previous<12&&time>=12)roll(saved);
   mix.value=movie&&!unavailable&&!movie.seeking&&movie.readyState>=2?1:0;
   frame.value=Math.min(2,Math.floor(time/6));
   const colour=light.wash.value;
   const glow=reduced?1:.95+.05*sin(time*2.4);
   if(frame.value===1&&time>8.79)colour.set(.077,.111,.129);
   else if(frame.value===2&&time>15.64)colour.set(.026,.055,.072);
   else colour.set(.157,.106,.082);
   colour.multiplyScalar(glow)
 }
 function stop(){
   document.removeEventListener('visibilitychange',visibility);
   if(movie){
     pause();movie.onloadedmetadata=movie.onerror=null;
     movie.removeAttribute('src');movie.load();
     image.value.dispose();image.value=movie=null
   }
   live=pending=paused=unavailable=false;preview.value=mix.value=0;
   light.wash.value.set(0,0,0)
 }
 return {start,roll,advance,stop}
}
