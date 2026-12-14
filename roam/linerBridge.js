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
export function officers(T,bridge,api,use,camera,box,neon){
 const jobs=[
   {x:11,z:-25.4,name:'Nessa',flag:'liner-radio',colour:0x238da4,
     first:'Could you get the band on the radio? My dad’s playing tonight.',
     next:'Hear that little tap before they come back in? That’s Dad.'},
   {x:-11,z:-13.8,name:'Emil',flag:'liner-sky',colour:0xc08020,
     first:'My daughter sent me a drawing. I put it on the star chart.',
     next:'That yellow window’s mine. I have to wave at eight.'}
 ];
 const actors=seatedCrew(T,bridge,jobs.map(j=>[j.x,26.154,j.z+1.02,PI,j.colour]));
 let close=null,age=0,blend=0;
 for(const job of jobs){
   const {x,z,name}=job;
   job.seat=z+1.02;job.look=0;
   use(x,job.seat,'Talk to '+name,()=>{
     close=job;age=0;
     api.speak(name,api.has(job.flag)?job.next:job.first)
   },1,3.68);
   box(x,26.408,z+1.33,.24,.591,.31,0x0a1019);
   box(x,26.735,z+1.21,.968,.171,.773,0x341c1c);
   box(x,27.19,z+1.64,1.014,1.12,.174,0x49312a);
   box(x,27.404,z+1.735,.771,.147,.043,0x14202c);
   neon(x,27.407,z+1.758,.29,.045,.021,job.colour);
   for(const s of [-1,1])box(x+s*.47,26.85,z+1.4,.1,.322,.643,0x35282b);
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
   frame(dt,t,x,z,busy,first){
     age+=dt;
     if(busy||close&&age>.65&&!api.speaking){close=null;card=false}
     for(let i=0;i<jobs.length;i++){
       const j=jobs[i],dx=j.x-x,dz=j.seat-z;
       const q=dx*dx+dz*dz;
       const look=q<17?min(1.1,max(-1.1,atan2(dx,dz))):.18*sin(t*.74);
       j.look+=(look-j.look)*(1-exp(-dt*7.81));
       const tapping=clamp(2.42*sin(t*2.877+i*8.1)-.94);
       actors[i](t,tapping*(close===j?.08:.58),close===j?.31:0,j.look)
     }
     const viewing=card||!!close&&!first;
     if(!viewing&&!blend)return false;
     const small=camera.aspect<.83;
     if(card){
       eye.position.set(-.71,27.692,-18.584-(small?2.22:1.315));
       look.set(-.471,27.171,-18.58)
     }else if(viewing){
       const dir=Math.sign(close.x);
       eye.position.set(close.x-dir*(small?2.39:1.732),27.978,close.seat-1.095);
       look.set(close.x,27.389,close.seat-.267)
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
