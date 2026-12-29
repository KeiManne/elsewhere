import {ferryAd} from './ferryAd.js';
import launch from './surfaces/launch.mp4';
import restaurant from './surfaces/restaurant.mp4';
import boat from './surfaces/ferry.mp4';
import posters from './surfaces/stills.jpg';
import {streetPlate} from './streetPlate.js';
import {scenery} from './boardwalk.js';
import {backWall} from './palms.js';

const {sin,PI}=Math;
// The projector and TV always share one decoder. Only the film that is
// actually playing has a source. See production/film/studio-reel.cjs.
const films=[launch,restaurant,boat],ferry=2;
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
       else if(loaded>.5)film=texture2D(still,vec2(v.x,(clamp(v.y,.004,.996)+2.-frame)/3.)).rgb;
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
 const book=document.getElementById('book'),failed=new Set();
 let movie,source,volume,live=false,paused=false,stillOnly=false,time=0;
 let silent=false,attempt=0,retired=false;
 function suspend(){
   if(!movie||paused)return;
   paused=true;movie.pause()
 }
 function pause(){if(document.hidden||book?.open)suspend()}
 const observer=new MutationObserver(pause);
 function disconnect(){
   if(!movie)return;
   const v=movie;
   movie=null;attempt++;
   v.pause();v.onerror=null;v.preload='none';v.srcObject=null;silent=false;
   source?.disconnect();volume?.disconnect();
   v.removeAttribute('src');v.load();
   image.value?.dispose();image.value=source=volume=null;
   paused=false;mix.value=0
 }
 function sound(output){
   if(!movie)return;
   if(output&&!silent&&!source&&frame.value!==ferry){
     try{
       const ctx=output.context;
       source=ctx.createMediaElementSource(movie);
       volume=ctx.createGain();volume.gain.value=.71;
       source.connect(volume);volume.connect(output)
     }catch{
       // A browser may forbid connecting media to the audio context.
       source?.disconnect();source=null;silent=true
     }
   }
   const muted=!output||!source||silent;
   if(movie.muted!==muted)movie.muted=muted
 }
 function play(){
   const v=movie;
   if(retired||!v)return;
   if(document.hidden||book?.open){pause();return}
   paused=false;
   const token=++attempt;
   v.play().catch(()=>{
     // A source change, a pop-up or leaving the room can abort play().
     if(v!==movie||paused||token!==attempt)return;
     if(!v.muted){silent=true;v.muted=true;play()}
     else failed.add(frame.value)
   })
 }
 function tune(index,output){
   if(retired)return;
   disconnect();frame.value=index;time=preview.value=0;
   if(stillOnly||failed.has(index))return;
   const v=movie=document.createElement('video');
   v.playsInline=true;v.disablePictureInPicture=true;
   v.onerror=()=>{if(movie===v)failed.add(index)};
   v.src=films[index];
   image.value=new T.VideoTexture(v);
   sound(output);play()
 }
 function start(saved,reduced){
   live=true;stillOnly=reduced;
   document.addEventListener('visibilitychange',pause);
   if(book)observer.observe(book,{attributes:true,attributeFilter:['open']});
   if(saved)roll(saved);else tune(0)
 }
 function watch(output){
   // A deliberate request to watch can play even under reduced motion.
   silent=stillOnly=false;failed.delete(0);
   if(movie&&frame.value===0&&!movie.error){
     movie.currentTime=0;sound(output);play()
   }else tune(0,output)
 }
 function roll(take){
   tune(ferry);preview.value=take==='spin'?2:1;clock.value=0
 }
 function next(saved,output){
   const index=(frame.value+1)%(saved?films.length:ferry);
   if(index===ferry)roll(saved);else tune(index,output)
 }
 function advance(dt,saved,reduced,watching,output){
   if(!live||retired)return;
   loaded.value=still.value?.image?1:0;
   if(reduced&&!watching){
     if(!stillOnly)disconnect();
     stillOnly=true;preview.value=0
   }else if(stillOnly){
     stillOnly=false;tune(frame.value)
   }
   if(preview.value>0&&(clock.value+=dt)>1.56)preview.value=0;
   const listen=watching?output:null;
   if(!stillOnly){
     if(failed.has(frame.value)){
       if((time+=dt)>7)next(saved,listen)
     }else if(movie.ended)next(saved,listen);
     else{
       sound(listen);
       if(paused)play();
       time=movie.currentTime
     }
   }
   mix.value=movie&&!movie.error&&!movie.seeking&&movie.readyState>=2?1:0;
   const colour=light.wash.value;
   const glow=stillOnly?1:.95+.05*sin(time*2.4);
   if(frame.value===0)colour.set(.157,.086,.055);
   else if(frame.value===1)colour.set(.121,.143,.151);
   else if(time>3.64)colour.set(.026,.055,.072);
   else colour.set(.157,.106,.082);
   colour.multiplyScalar(glow)
 }
 function stop(){
   observer.disconnect();
   document.removeEventListener('visibilitychange',pause);
   disconnect();failed.clear();live=false;preview.value=0;
   light.wash.value.set(0,0,0)
 }
 function retire(){
   retired=true;
   stop();
   still.value?.dispose();
   still.value=null
 }
 return {start,roll,advance,stop,retire,watch,next,suspend}
}
