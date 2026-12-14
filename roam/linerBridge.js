import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {seatedCrew} from './linerWatch.js';

const {PI,max,min,sin,cos,exp,atan2}=Math;
const clamp=n=>max(0,min(1,n));

function drawing(T,bridge){
 const page=document.createElement('canvas');page.width=740;page.height=490;
 const g=page.getContext('2d');
 let seed=1043;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 g.fillStyle='#eee5cf';g.fillRect(0,0,740,490);
 g.strokeStyle='#6a9aa443';g.lineWidth=2;
 for(let i=1;i<18;i++){
   g.beginPath();g.moveTo(0,i*27);g.lineTo(740,i*27);g.stroke()
 }
 g.strokeStyle='#cb604f77';g.beginPath();g.moveTo(53,0);g.lineTo(53,490);g.stroke();
 g.lineCap='round';
 function stroke(colour,width,points,fill){
   for(let n=0;n<4;n++){
     g.lineWidth=width*(.34+.5*random());g.strokeStyle=colour;g.globalAlpha=.61;
     g.beginPath();
     for(let j=0;j<points.length;j+=2){
       const x=points[j]+(random()-.5)*width,y=points[j+1]+(random()-.5)*width;
       if(j)g.lineTo(x,y);else g.moveTo(x,y)
     }
     if(fill&&n===0){g.fillStyle=fill;g.fill()}
     g.stroke()
   }
 }
 const pencil='#2c3540',blue='#244f97',red='#b22d19';
 for(let i=0;i<16;i++){
   const x=75+random()*586,y=61+303*random();
   stroke(i%3?blue:'#cf992e',6,[x-9,y+1,x+12,y,x+1,y,x,y-11,x,y+12])
 }
 const hull=[];
 for(let i=0;i<=40;i++){
   const a=i*PI/20;
   hull.push(335+175*cos(a)+3*random(),217+157*sin(a)+4*random())
 }
 stroke(blue,9,hull,'#6a90af');
 for(let i=0;i<37;i++){
   const a=(i-18)/20,r=161*Math.sqrt(1-a*a);
   stroke('#386ea1',9,[333-r,218+152*a,333+r,211+148*a])
 }
 stroke(pencil,8,[170,191,282,209,423,208,506,194,506,249,402,257,292,254,170,236,170,191],'#3e4b59');
 for(let j=0;j<8;j++){
   const x=184+j*41,y=211+sin(j*.4)*15;
   stroke(j===4?'#e39c11':pencil,j===4?6:4,[x,y,x+26,y-1,x+24,y+21,x,y+19,x,y],j===4?'#ffde16':'#263342')
 }
 // A second, harder pass with the yellow pencil.
 for(let j=0;j<5;j++)stroke('#ffcf0c',7,[348,225+4*j,373,225+4*j]);
 stroke(red,8,[382,203,520,118,567,111]);stroke(red,8,[394,177,382,203,413,206]);
 stroke(red,10,[573,94,570,144,590,140,599,129,597,99,573,94]);
 stroke(red,9,[608,144,626,93,639,143]);stroke(red,8,[617,125,634,126]);
 stroke(red,9,[651,97,650,145,672,141,681,116,676,100,651,97]);
 stroke('#38896f',11,[39,459,137,421,266,430,407,408,615,418,714,439]);
 const cord='#432d1f';
 stroke(cord,8,[545,415,542,375,553,355,567,361,571,379,560,386,542,375]);
 stroke(cord,7,[532,397,544,388,577,340]);stroke(cord,7,[545,405,566,416,568,420]);
 g.globalAlpha=1;
 for(let i=0;i<47000;i++){
   g.fillStyle=i%2?'#ebe3cb48':'#34170313';g.fillRect(random()*740,random()*490,random()*3,random()*3)
 }
 g.fillStyle='#57493817';g.fillRect(367,0,7,490);g.fillStyle='#fff6e42b';g.fillRect(374,0,4,490);
 const tex=new T.CanvasTexture(page);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const paper=new T.Mesh(new T.PlaneGeometry(1.156,.764),new T.MeshStandardMaterial({map:tex,roughness:.91,emissive:0x342719}));
 paper.rotation.set(.186,PI,-.074,'YXZ');
 paper.position.set(-.483,27.128,-18.584);bridge.add(paper);
 for(const s of [-1,1]){
   const tape=new T.Mesh(new T.PlaneGeometry(.284,.084),new T.MeshLambertMaterial({color:0xfbda9a,transparent:true,opacity:.7}));
   tape.position.set(.453*s,.356,.006);tape.rotation.z=-s*.373;paper.add(tape)
 }
}

// The officers sit in the same armour as the pair playing Last Saucer.
// Their replies depend on actions, including visits before they first spoke.
export function officers(T,bridge,api,use,camera,{box,neon,part,cyl}){
 const cushion=new RoundedBoxGeometry(1,1,1,2,.16);
 const jobs=[
   {x:11,z:-25.4,name:'Nessa',flag:'liner-radio',colour:0x238da4,
     first:'Could you get the band on the radio? My dad’s playing tonight.',
     next:'Hear that little tap before they come back in? That’s Dad.'},
   {x:-11,z:-13.8,name:'Emil',flag:'liner-sky',colour:0xc08020,
     first:'My daughter sent me a drawing. I put it on the star chart.',
     next:'That yellow window’s mine. I have to wave at eight.'}
 ];
 const actors=seatedCrew(T,bridge,jobs.map(j=>[j.x,26.154,j.z+1.02,PI,j.colour]),true);
 let close=null,age=0,blend=0;
 for(const job of jobs){
   const {x,z,name}=job;
   job.seat=z+1.02;job.look=job.attention=job.voice=job.ear=job.wave=job.tap=job.time=0;
   job.key=use(x,job.seat,'Talk to '+name,()=>{
     if(api.spokenTime(name)>=0)return;
     api.note('');close=job;age=0;job.followup=api.has(job.flag);
     api.speak(name,job.followup?job.next:job.first)
   },1,3.68);
   // A pitched shell, individually stitched pads and the exposed pivots.
   const hide=0x54342d,dark=0x241f21,steel=0x465159;
   part(cyl,x,26.26,z+1.17,.34,.18,.34,dark);
   part(cyl,x,26.49,z+1.17,.15,.32,.15,steel);
   part(cushion,x,26.664,z+1.197,1.027,.175,.86,dark);
   part(cushion,x,26.736,z+1.169,.992,.153,.81,hide);
   part(cushion,x,27.252,z+1.63,1.024,1.146,.172,0x21292c,0,.128);
   for(let k=0;k<5;k++){
     const y=26.903+k*.19,d=z+1.416+.024*k;
     part(cushion,x,y,d,.774,.188,.184,k===4?0x482922:hide,0,.128);
     part(cushion,x,y+.074,d-.094,.695,.01,.007,0x986856)
   }
   box(x,27.463,z+1.763,.771,.147,.043,0x14202c,0,.128);
   neon(x,27.466,z+1.789,.29,.045,.021,job.colour,0,.128);
   for(const s of [-1,1]){
     part(cushion,x+s*.424,27.34,z+1.491,.126,1.014,.282,0x392b27,.26*s,.128);
     part(cushion,x+s*.436,27.345,z+1.339,.05,.937,.032,0x8b5847,.26*s,.128);
     part(cushion,x+s*.491,26.866,z+1.255,.115,.321,.607,dark);
     part(cushion,x+s*.49,27.028,z+1.244,.124,.063,.624,hide);
     for(const [r,c,xx] of [[.119,dark,.54],[.083,steel,.561],[.051,job.colour,.579],[.03,dark,.592]])
       part(cyl,x+s*xx,26.983,z+1.528,r,.028,r,c,0,0,PI/2)
   }
 }
 drawing(T,bridge);
 const eye=new T.PerspectiveCamera(),look=new T.Vector3();
 let card=false;
 function inspect(){
   card=!card;close=null;age=0;
   api.foley('paper',.72)
 }
 return {
   inspect,get chart(){return card},
   source(name){const j=jobs.find(j=>j.name===name);return j?[j.x,j.seat]:null},
   talkingTo(key){return jobs.some(j=>key===j.key&&api.spokenTime(j.name)>=0)},
   frame(dt,t,x,z,busy,first,radio){
     age+=dt;
     if(busy||close&&api.spokenTime(close.name)<0){close=null;card=false}
     for(let i=0;i<jobs.length;i++){
       const j=jobs[i],dx=j.x-x,dz=j.seat-z;
       const q=dx*dx+dz*dz;
       // React to the audio clock. If a clip is still loading nobody gestures early.
       const seconds=api.spokenTime(j.name),answer=seconds>=0&&j.followup;
       const listening=close===j&&!first;
       // Nessa glances at the radio. Emil looks up past the console
       // towards the bow when he waves, then turns back.
       const aside=clamp((seconds-(answer?1.26:1.52))*3.36)*clamp((3.62-seconds)*3.7);
       const look=listening?Math.sign(j.x)*(1.021-aside*(answer&&i?1.22:i?.29:.43)):q<17?min(1.12,max(-1.12,atan2(dx,dz))):.18*sin(t*.74);
       j.look+=(look-j.look)*(1-exp(-dt*7.81));
       const k=1-exp(-dt*9.5);
       j.voice+=(api.mouth(j.name)-j.voice)*k;
       j.attention+=((listening?1:0)-j.attention)*k;
       if(!i&&answer&&radio&&j.time<2.07&&seconds>=2.07)radio.fill();
       j.time=max(0,seconds);
       const lift=answer&&!api.reduced;
       const wave=lift&&i===1?clamp((seconds-1.61)*2.46)*clamp((3.96-seconds)*2.45):0;
       const ear=lift&&!i?clamp((seconds-.19)*2.8)*clamp((2.92-seconds)*2.6):0;
       j.wave+=(wave-j.wave)*k;
       j.ear+=(ear-j.ear)*k;
       // Nessa taps the snare backbeat while she's tuned in.
       j.tap=i||!radio||api.reduced?0:Math.pow(max(0,-cos(PI*radio.songBeat)),6);
       const tapping=clamp(2.42*sin(t*2.877+i*8.1)-.94);
       actors[i](t,tapping*(.58-j.attention*.555),j.attention*.24,j.look,null,j)
     }
     const viewing=card||!!close&&!first;
     if(!viewing&&!blend)return false;
     const small=camera.aspect<.83;
     if(card){
       eye.position.set(-.71,27.692,-18.584-(small?2.22:1.315));
       look.set(-.471,27.171,-18.58)
     }else if(viewing){
       const dir=Math.sign(close.x);
       const dolly=api.reduced?0:.14*api.motion.amount*clamp(age*.49);
       eye.position.set(close.x-dir*((small?2.183:1.607)-dolly),27.934,close.seat-(small?1.219:.972));
       look.set(close.x,small?27.438:27.522,close.seat-.21-.097*close.wave)
     }
     if(viewing)eye.lookAt(look);
     blend=api.reduced?Number(viewing):viewing?clamp(age/(card?.63:.51)):max(0,blend-3.75*dt);
     if(!blend)return false;
     const k=blend*blend*(3-2*blend);
     camera.position.lerp(eye.position,k);camera.quaternion.slerp(eye.quaternion,k);
     return true
   }
 }
}

// One bank of worn analogue panels. The little monitors are curved glass,
// inset into enamel surrounds. The radio gets a wider frequency display.
export function consoles(T,{box,part,cube,cyl,lens,ring}){
 const rounded=new RoundedBoxGeometry(1,1,1,1,.114);
 const slate=0x38474c,lip=0x152127,black=0x0b181f,putty=0x9ea7a0,trim=0x677773;
 return function consoleDesk(x,z,colour,dir=1,radio=false){
   const h=27.113;
   const panel=(dx,dy,dz,w,y,d,c,bevel=false,lit=false,tilt=0)=>{
     part(bevel?rounded:cube,x+dx*dir,h+dy,z+dz*dir,w,y,d,c,0,tilt*dir,0,lit)
   };
   box(x,26.189,z,1.85,.178,.79,lip);
   box(x,26.688,z-.2*dir,1.83,.95,.568,slate);
   for(const s of [-1,1]){
     panel(s*.84,-.42,.026,.16,.961,.787,trim);
     for(let j=0;j<7;j++)panel(s*.591,-.239-j*.06,-.498,.34,.021,.026,lip);
     panel(s*.68,-.16,.476,.265,.127,.132,lip,true);
     panel(s*.68,-.16,.553,.168,.027,.012,colour,false,true)
   }
   panel(0,0,0,1.92,.145,1.096,putty,true);
   panel(0,-.012,.536,1.863,.069,.056,lip);
   panel(0,.501,-.339,1.916,.947,.445,trim,true,false,-.105);
   panel(0,.557,-.573,1.721,.714,.137,slate,false,false,-.105);
   for(let j=0;j<15;j++)panel((j-7)*.096,.652,-.667,.057,.369,.016,lip);
   for(const s of [-1,1]){
     panel(s*.905,.488,-.32,.084,.92,.48,slate,true,false,-.104);
     panel(s*.786,.53,-.1,.151,.766,.061,lip);
     for(let j=0;j<9;j++)panel(s*.788,.814-.071*j,-.057,.104,.041,.025,(j+s)%4===0?colour:slate,false,j%4===1);
     // Hinged switch guards at either end of the keypad.
     panel(s*.483,.091,.211,.257,.057,.412,slate);
     for(let k=0;k<3;k++)for(let j=0;j<4;j++)
       panel(s*.485+(k-1)*.071,.129,.071+.088*j,.049,.031,.064,j===3&&k===0?colour:k===1?slate:lip,false,k===0&&j===3)
   }
   panel(0,.087,.253,.619,.041,.408,lip);
   for(let j=0;j<4;j++)for(let k=0;k<8;k++){
     const lit=j===0&&(k===3||k===5);
     panel((k-3.5)*.073,.117,.128+.084*j,.056,.041,.067,lit?colour:(j+k)%8?0x637576:0xaf572d,false,lit)
   }
   const wide=radio?.677:.309;
   for(const u of radio?[0]:[-.337,.337]){
     panel(u,.557,-.104,2*wide,.646,.14,black,true);
     if(!radio){
       part(lens,x+u*dir,h+.56,z-.067*dir,wide*.93,.276,.082,0x11303b);
       for(let k=0;k<8;k++){
         const w=.078+.304*(.5+.5*sin(97*k+z+u));
         panel(u-.193+w*.5,.386+k*.048,.018,w,.012,.008,k%3?colour:0xfdf5dd,false,true)
       }
     }
     for(const s of [-1,1]){
       part(cyl,x+(u+s*wide*.72)*dir,h+.201,z-.027*dir,.049,.116,.049,black,0,PI*.5);
       part(cyl,x+(u+s*wide*.72)*dir,h+.201,z+.034*dir,.027,.025,.027,putty,0,PI*.5)
     }
   }
   if(radio)return;
   // A mug sits inside the edge of the worktop, clear of both wrists.
   const side=Math.sign(x),cx=x+side*.766;
   part(cyl,cx,h+.171,z+.287,.096,.204,.096,0xe0d8be);
   part(cyl,cx,h+.277,z+.287,.082,.008,.082,0x26140d);
   part(ring,cx+side*.104,h+.182,z+.287,.057,.061,.109,0xd8d2bc);
   panel(-side*.74,.079,.26,.214,.012,.271,0xfceebd);
   for(let i=0;i<5;i++)panel(-side*.74,.086,.2+i*.031,.136-.058*sin(i*2),.008,.009,trim)
 }
}
