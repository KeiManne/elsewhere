import {ferryAd} from './ferryAd.js';
import reel from './surfaces/pier.mp4';
import posters from './surfaces/stills.jpg';
import {streetPlate} from './streetPlate.js';
import {scenery} from './boardwalk.js';
import {backWall} from './palms.js';

const {sin,PI}=Math;
// Both walls sample one decoder. The ferry is the player's own edit and
// only joins the loop once Kev has a take. See film/palms-reel.cjs.
const starts=[0,8,14,20,26],ferry=starts[4],end=ferry+6;
const channel=t=>t<8?0:Math.min(4,1+Math.floor((t-8)/6));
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
   fragmentShader:ferryAd+`
     varying vec2 v;
     uniform sampler2D image,still;
     uniform float frame,mixFilm,preview,clock,loaded;
     void main(){
       vec3 paper=vec3(.64,.562,.46);
       vec3 film=paper;
       if(mixFilm>.5)film=texture2D(image,v).rgb;
       else if(loaded>.5)film=texture2D(still,vec2(v.x,(clamp(v.y,.004,.996)+4.-frame)/5.)).rgb;
       float edge=1.-.492*dot(v-.5,v-.5);
       vec3 colour=.047*paper+film*film*1.962*edge;
       if(preview>0.){
         float t=clamp(clock/1.56,0.,1.);
         colour=mix(ferry(v,t,preview)*edge,colour,smoothstep(.8,1.,t));
       }
       gl_FragColor=vec4(colour,1.);
       #include <colorspace_fragment>
     }
   `
 });
 const wall=new T.Mesh(new T.PlaneGeometry(4.62,2.599),mat);
 wall.rotation.y=-PI/2;wall.position.set(6.226,2.31,-3.902);room.add(wall);
 const tv=new T.Mesh(new T.PlaneGeometry(5.28,2.97),mat);
 tv.position.set(0,2.689,backWall+.221);room.add(tv);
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
 let time=0,stuck=0;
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
   time=saved?ferry:2.15;frame.value=channel(time);live=true;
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
 function tune(index){
   preview.value=0;stuck=0;time=starts[index];frame.value=index;
   if(!unavailable&&movie?.readyState>=1)movie.currentTime=time
 }
 function roll(take){
   tune(4);preview.value=take==='spin'?2:1;clock.value=0
 }
 function next(saved){
   const index=(frame.value+1)%(saved?5:4);
   if(index===4)roll(saved);else tune(index)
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
     if(movie.readyState>=1&&!movie.seeking)time=movie.currentTime;
     if(!saved&&time>=ferry-.03)tune(0);
     if(paused||time!==previous)stuck=0;
     else if(!stuck)stuck=performance.now();
     else if(performance.now()-stuck>4000){pause();unavailable=true}
   }else if(!reduced)time=(time+dt)%(saved?end:ferry);
   if(saved&&previous<ferry&&time>=ferry)roll(saved);
   mix.value=movie&&!unavailable&&!movie.seeking&&movie.readyState>=2?1:0;
   frame.value=channel(time);
   const colour=light.wash.value;
   const glow=reduced?1:.95+.05*sin(time*2.4);
   if(frame.value===0)colour.set(.186,.043,.035);
   else if(frame.value===1)colour.set(.127,.142,.166);
   else if(frame.value===3&&time>22.79)colour.set(.077,.111,.129);
   else if(frame.value===4&&time>29.64)colour.set(.026,.055,.072);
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
   live=pending=paused=unavailable=false;stuck=preview.value=mix.value=0;
   light.wash.value.set(0,0,0)
 }
 return {start,roll,advance,stop,tune,next}
}
