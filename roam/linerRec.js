import {flightCadet} from './linerPilot.js';
import {cabinPaint,lookout,bracing,quarterMoon} from './linerWindows.js';
import {reliefMap,weather} from './relief.js';
import steelPlate from './surfaces/steel.jpg';
import {droidKit} from './linerDroids.js';
import {seatedCrew} from './linerWatch.js';
import {createSaucerSession} from './arcadeScore.js';

const {PI,sin,cos,abs,min,max,hypot,atan2,exp,floor}=Math,turn=2*PI;
const sides=[-1,1],floorY=6.45,ink=0x121627,steel=0x56677a,navy=0x24324b,blue=0x3593a0,
      ivory=0xede0cf,coal=0x100e19,rust=0xad4929,leather=0x8d342f,orange=0xe87731,
      brass=0xd49551,ice=0x73edfe,amber=0xffb75b,silk=0xffe6b6;
const ease=v=>(v=min(1,max(0,v)),v*v*(3-2*v));

// Moon Lunch. An astronaut throws a sandwich into orbit and discovers
// that the moon has been waiting for lunch too. All cels drawn locally.
function cartoon(T,room,camera,api,use){
 const canvas=document.createElement('canvas');canvas.width=704;canvas.height=396;
 const g=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.userData.keepCanvas=true;
 tex.colorSpace=T.SRGBColorSpace;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
 const tv=new T.Mesh(new T.PlaneGeometry(8.24,4.635),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
 tv.position.set(32,3.58,31.04);room.add(tv);
 const border='#171b39',chalk='#fff4ca',sun='#ffad51',red='#d74632';
 function path(c,outline=0){
   g.fillStyle=c;g.fill();
   if(outline){g.strokeStyle=border;g.lineWidth=outline;g.stroke()}
 }
 function oval(x,y,w,h,c,l=0,a=0){
   g.beginPath();g.ellipse(x,y,w,h,a,0,turn);path(c,l)
 }
 function rect(x,y,w,h,r,c,l=0){
   g.beginPath();g.roundRect(x,y,w,h,r);path(c,l)
 }
 function line(a,b,x,y,w,c){
   g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 const space=g.createLinearGradient(0,0,0,396);
 space.addColorStop(0,'#131c54');space.addColorStop(1,'#59529c');
 const eye=new T.PerspectiveCamera(),look=new T.Vector3(32,floorY+3.58,31.04);
 let elapsed=1.49,frame=-1,watch=false,mix=0,x0,z0,x,z;
 const control=use(32,32,'Watch Moon Lunch',()=>{
   watch=!watch;x0=x;z0=z;
   if(watch){elapsed=0;api.clear();api.foley('shutter',.5)}
   else api.foley('switch',.68)
 },0,5.35);
 control.stop=true;
 function draw(t){
   const pitch=ease((t-1.29)/1.56),open=ease((t-1.67)/.74)*(1-ease((t-2.866)/.19));
   const chomp=t<2.94?0:sin((t-2.94)*9.87)*(1-ease((t-3.59)/1.15));
   const oops=ease((t-3.24)/.42)*(1-ease((t-6.79)/.68));
   const last=ease((t-4.61)/.54)*(1-ease((t-6.49)/.39));
   g.fillStyle=space;g.fillRect(0,0,704,396);g.lineCap='round';g.lineJoin='round';
   for(let i=0;i<56;i++){
     const x=(i*179.3+31)%704,y=(i*103.17)%395,r=1.74+sin(i*17+t*3);
     oval(x,y,r,r,chalk);if(i%6===0)line(x,y-6,x,y+6,1.4,chalk)
   }
   oval(39,395,266,78,'#45809c',5,-.11);oval(26,408,239,62,'#35718c',0,-.11);
   // Long-gloved delivery astronaut. The fingers open just as the toast leaves.
   g.save();g.translate(164,210+sin(t*2)*8);g.rotate(-.06-.19*oops);
   rect(-87,-9,138,142,28,'#6dafb6',6);
   for(const s of sides){
     line(26*s,101,43*s,149,47,border);line(26*s,101,43*s,149,35,chalk);
     rect(42*s-24,147,62,34,13,red,6);
     const y=s>0?51-55*sin(pitch*PI)-18*oops:78+12*cos(t*2),x=s*(s>0?122:88);
     line(s*35,49,x,y,46,border);line(s*35,49,x,y,34,chalk);oval(x,y,26,24,red,5)
   }
   rect(-57,4,119,125,34,chalk,7);
   rect(-18,61,53,36,7,'#64819b',5);oval(-4,74,6,6,red);oval(13,74,6,6,chalk);
   const turn=ease((t-4.15)/.47)*(1-ease((t-6.2)/.47));
   g.translate(6,-36-11*oops);g.rotate(-.16*oops);
   line(-57,-41,-77,-98,5,border);oval(-77,-98,11,11,red,5);
   oval(0,0,94,88,chalk,7);
   oval(24-24*turn,0,72,60,'#212f54',6);
   oval(-8-24*turn,-28,26,9,'#769dbf',0,-.45);
   for(const s of sides)oval(53-51*turn+18*s,-2,6+2*oops,15-9*oops,chalk);
   if(oops>.2)oval(52-49*turn,25,10,11*oops,border);
   rect(-99,-22,27,48,7,red,6);g.restore();
   // A moon unhinges its jaw. The crumbs join its orbit.
   g.save();g.translate(540-41*open,187+8*cos(t*1.63));g.rotate(chomp*.065-.136);
   const jaw=.083+.421*open+.053*chomp;
   g.beginPath();g.moveTo(-18,11);g.arc(0,0,117+6*chomp,PI+jaw,PI*3-jaw);g.closePath();path(sun,7);
   for(const [x,y,r] of [[57,37,23],[7,77,14],[49,-59,18],[-24,-86,10],[81,-12,10]]){
     oval(x,y,r,r*.8,'#d57747');oval(x-2,y+3,r*.84,r*.63,'#e78c4d')
   }
   for(const s of sides){
     const x=-38+s*17;
     oval(x,-51,8,max(1,15-abs(chomp)*16),border);
     line(x-7,-76,x+9,-78+s*6*last,5,border)
   }
   if(t>2.9)for(let i=0;i<11;i++){
     const a=i*3+t*-1.67,r=144+8*sin(i*3);
     oval(cos(a)*r,sin(a)*r,5,3,chalk)
   }
   g.restore();
   if(t<2.82||t>7.02){
     const reload=t>7?ease((t-7.02)/.76):1;
     g.save();g.translate(t>7?272:273+212*pitch,212-107*sin(pitch*PI)-26*pitch+(1-reload)*170);
     g.rotate(pitch*PI*2);
     rect(-38,1,78,17,5,'#ef9939',5);rect(-40,-7,82,12,5,'#76be66',4);
     rect(-38,-22,78,16,7,chalk,5);g.restore()
   }
   if(last>.05){
     g.save();g.translate(380,78);g.scale(last,last);oval(0,0,81,43,chalk,6);
     g.font='900 28px monospace';g.fillStyle=border;g.textAlign='center';g.fillText('MORE?',0,9);g.restore()
   }
   g.fillStyle='#1310301c';for(let y=0;y<396;y+=4)g.fillRect(0,y,704,1);
   tex.needsUpdate=true
 }
 draw(elapsed);
 return function(dt,px,pz,near){
   x=px;z=pz;
   if(watch&&(!near||hypot(x-x0,z-z0)>.51||hypot(x-32,z-32)>control.r))watch=false;
   control.label=watch?'Leave the TV':'Watch Moon Lunch';
   if(near&&(!api.reduced||watch)){
     elapsed=(elapsed+dt)%7.83;
     const next=floor(elapsed*15);
     if(next!==frame){frame=next;draw(next/15)}
   }
   if(!watch&&!mix)return;
   mix=api.reduced?+watch:watch?min(1,mix+dt/.29):max(0,mix-dt/.19);
   const distance=max(3.19,4.58/camera.aspect)/Math.tan(camera.fov*PI/360);
   eye.position.copy(look);eye.position.z+=distance;eye.position.y+=.32;
   eye.lookAt(look);camera.position.lerp(eye.position,ease(mix));camera.quaternion.slerp(eye.quaternion,ease(mix));
   return mix>0
 }
}

function saucers(T,room,camera,api,use,kit){
 const {box,round,peg,part,cap,tube,mount,pool,strip}=kit;
 const ring=new T.TorusGeometry(1,.019,6,64);
 peg(ink,0,.232,0,1.67,.36);peg(steel,0,.613,0,1.252,.93);
 peg(rust,0,.764,0,1.344,.314);peg(ink,0,1.041,0,3.59,.27);
 peg(steel,0,1.165,0,3.675,.13);peg(coal,0,1.232,0,3.46,.05);
 for(const r of [1.647,1.455,.717])part(ring,r>1.5?amber:ice,0,1.274,0,r,r,r,PI/2,0,0,true);
 for(let j=0;j<48;j++){
   const a=j*turn/48;
   part(tube,j%6?steel:amber,1.552*sin(a),1.261,1.552*cos(a),.056,.019,.056,0,0,0,j%6===0)
 }
 const game=mount(room,34,0,43);game.scale.y=.825;
 pool(game,6,5,.039);
 const glowRing=pool(game,3.95,3.95,1.275,ice);
 // Diegetic brass shot-clock ring rendered onto the table mat with zero texture VRAM.
 const clockUniforms={uFrac:{value:1},uUrgent:{value:0},uPulse:{value:0}};
 const clockMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false});
 clockMat.onBeforeCompile=shader=>{
   shader.uniforms.uFrac=clockUniforms.uFrac;
   shader.uniforms.uUrgent=clockUniforms.uUrgent;
   shader.uniforms.uPulse=clockUniforms.uPulse;
   shader.vertexShader='varying vec2 clockPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nclockPos=position.xy;');
   shader.fragmentShader='uniform float uFrac;\nuniform float uUrgent;\nuniform float uPulse;\nvarying vec2 clockPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float ang=mod(atan(clockPos.y,-clockPos.x)+6.2831853,6.2831853)/6.2831853;
     float active=step(ang,uFrac);
     float tick=smoothstep(.92,.99,abs(cos(ang*37.69911)));
     vec3 brassCol=mix(vec3(.88,.68,.35),vec3(.96,.38,.18),uUrgent);
     vec3 trackCol=vec3(.24,.19,.13)+vec3(.16,.12,.06)*tick;
     outgoingLight=mix(trackCol,brassCol*(1.+.25*uPulse+.18*tick),active);
     diffuseColor.a=mix(.24,.88+.1*uPulse,active);
     #include <opaque_fragment>
   `)
 };
 const clockRing=new T.Mesh(new T.RingGeometry(1.31,1.42,64),clockMat);
 clockRing.rotation.x=-PI/2;clockRing.position.y=1.278;clockRing.visible=false;
 game.add(clockRing);
 const maxSaucers=15;
 const pieces=new T.InstancedMesh(new T.SphereGeometry(1,16,8),new T.MeshBasicMaterial({transparent:true,opacity:.84,depthWrite:false,toneMapped:false}),maxSaucers*3);
 pieces.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 discNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ndiscNormal=normal;');
   shader.fragmentShader='varying vec3 discNormal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float lines=sin(discNormal.y*43.);
     float rim=pow(1.-abs(discNormal.z),2.);
     outgoingLight*=.47+.39*rim+.14*lines;
     outgoingLight+=vec3(.38,.61,.78)*rim;
     #include <opaque_fragment>
   `)
 };
 const disc=new T.Object3D(),hue=new T.Color();
 pieces.frustumCulled=false;
 for(let j=0;j<maxSaucers;j++)for(let i=0;i<3;i++)pieces.setColorAt(j*3+i,hue.set([0x0cd1fc,0xfffbdd,0x3283d7][i]));
 game.add(pieces);
 round(steel,1.55,1.217,.293,.456,.159,.852);
 round(ink,1.543,1.305,.293,.405,.065,.696);
 for(let n=0;n<5;n++)strip(n?ice:amber,1.532,1.34,.046+n*.118,.211,.022,.046);
 const padLights=sides.map(s=>{
   round(ink,-1.51,1.213,s*.749,.51,.181,.65);
   round(s<0?blue:rust,-1.51,1.309,s*.749,.47,.051,.606);
   for(const n of s<0?[0]:[-.099,.099])strip(s<0?ice:amber,-1.51,1.342,s*.749+n,.267,.017,.071)
   const glow=pool(game,1.58,1.47,1.359,s<0?ice:amber);
   glow.position.set(-1.51,1.359,s*.749);
   return glow
 });
 mount(game);
 // The last saucer lands on the loser's helmet.
 peg(blue,0,0,0,.794,.087);peg(steel,0,-.059,0,.497,.062);
 part(cap,silk,0,.074,0,.436,.267,.436,0,0,0,true);
 for(let i=0;i<10;i++)strip(ice,.368*cos(i*turn/10),.044,.368*sin(i*turn/10),.067,.048,.066);
 const hat=mount(room);hat.visible=false;
 const [pax,bram]=seatedCrew(T,room,[[36.55,0,43,-PI/2,0xb64424],[34,0,46.1,PI,0x267887]]),landing=new T.Vector3();
 const pickups=[];
 const tableView=new T.PerspectiveCamera(),centre=new T.Vector3(34,floorY+1.22,43);
 const face=new T.PerspectiveCamera();
 let speaker='',close=0,paxLook=-.24,bramLook=-.148;
 function invite(name,line,button,action=start){
   speaker=name;
   api.speak(name,line,button,button&&action)
 }
 const session=createSaucerSession(api.storage);
 let roundCfg=session.currentRound(),pendingRaise=false,shotClock=0,lastTickSec=0,turnLostByClock=false;
 let focus=0,playing=false,left=8,wait=0,dealt=0,over=0,playerWon=false,idle=0;
 // Save only the start of a human turn on Round 1. If the player leaves during a
 // throw, replay that turn instead of letting Pax take two turns in a row.
 const key='km.liner.saucers.v1';
 let saved=Number(api.storage.getItem(key));
 if(![3,4,5].includes(saved))saved=0;
 const finishTime=2.87,tossTime=.593;
 function saucerSlot(index,total,spin){
   if(total<=8){
     const a=index*turn/8+spin;
     return {a,u:1.096*cos(a),w:1.096*sin(a),s:1}
   }
   if(total<=10){
     const a=index*turn/total+spin;
     return {a,u:1.13*cos(a),w:1.13*sin(a),s:.94}
   }
   if(index<10){
     const a=index*turn/10+spin;
     return {a,u:1.14*cos(a),w:1.14*sin(a),s:.9}
   }
   const inner=total-10,a=(index-10)*turn/inner-spin*.7;
   return {a,u:.46*cos(a),w:.46*sin(a),s:.84}
 }
 function ask(){
   if(over>finishTime-tossTime)return;
   over=0;
   if(saved)invite('Pax','I saved your seat. Still your turn.','Resume',()=>start(false));
   else if(pendingRaise&&session.getState().streak>0){
     const next=session.currentRound();
     invite('Pax','Want to raise the stack to '+next.stackSize+' saucers? '+next.shotClock+' seconds a turn.','Raise the stack',()=>start(true))
   }else invite('Pax','Care for a game of Last Saucer? Take one or two. Whoever takes the last one does the dishes.','Play',()=>start(false))
 }
 const pads=sides.map((s,i)=>use(32.21,43+s*.868,'Play Last Saucer',()=>playing?take(i+1):ask(),0,2.527));
 const captain=use(36.56,43,'Play Last Saucer with Pax',ask,0,2.46);
 use(34,46.1,'Talk to Bram',()=>invite('Bram','I’ve been keeping score. We’ve run out of numbers.'),0,2.46,'Bram');
 function labels(){
   const st=session.getState();
   captain.label=playing?'Use the two lit pads':saved?'Resume Last Saucer with Pax':pendingRaise&&st.streak>0?'Raise the stack with Pax':'Play Last Saucer with Pax';
   captain.r=playing?0:2.46;
   const timedText=roundCfg.timed&&shotClock>0?', '+Math.ceil(shotClock)+'s':'';
   for(const [i,p] of pads.entries())p.label=!playing?(saved?'Resume Last Saucer':pendingRaise&&st.streak>0?'Raise the stack':'Play Last Saucer'):wait?'Pax’s turn':('Take '+(i+1)+' ('+left+' left'+timedText+')')
 }
 labels();
 function roundBanter(cfg){
   if(cfg.round===2)return 'Nine on the felt. Clock is live.';
   if(cfg.round===3)return 'Ten on the felt. Pax opens, seven seconds a turn.';
   if(cfg.round===4)return 'Eleven saucers. Five seconds a turn.';
   if(cfg.round===5)return "Twelve saucers now. Don't blink.";
   return cfg.stackSize+' saucers on the felt. '+(cfg.paxOpens?'Pax opens, ':'')+cfg.shotClock+' seconds a turn.'
 }
 function winBanter(res){
   if(res.streak===1)return 'Well played. Want to raise the stack?';
   if(res.streak===2)return 'Two straight. Ready for '+res.next.stackSize+' saucers?';
   if(res.streak===3)return 'Three straight. Bram is going to stop spotting you saucers.';
   return res.streak+' straight. Raise the stack to '+res.next.stackSize+'?'
 }
 function start(raising=false){
   speaker='';pickups.length=0;over=0;turnLostByClock=false;
   if(!raising&&saved){
     session.resetSitting();
     roundCfg=session.currentRound();
     playing=true;left=saved;wait=0;shotClock=0;lastTickSec=0;dealt=saved===3?2:saved?1:0;
     labels();
     api.note(left+' left. Make Pax take the last one.',3.2);
     return
   }
   if(!raising){session.resetSitting();pendingRaise=false}
   roundCfg=session.currentRound();
   playing=true;left=roundCfg.stackSize;dealt=0;
   shotClock=roundCfg.shotClock;lastTickSec=Math.ceil(shotClock);
   wait=roundCfg.paxOpens?.85:0;
   labels();
   if(roundCfg.round===1){
     api.note('Blue takes one. Orange takes two. Leave the last one for Pax.',4.9)
   }else{
     api.note(roundBanter(roundCfg),3.8)
   }
 }
 function finishRound(win){
   saved=0;api.storage.setItem(key,0);
   playing=false;playerWon=win;over=finishTime;left=wait=0;shotClock=0;lastTickSec=0;turnLostByClock=false;
   if(win){
     if(!api.has('liner-dishes'))api.discover('liner-dishes','You beat Pax at Last Saucer.');
     const res=session.recordWin();
     pendingRaise=true;
     roundCfg=session.currentRound();
     api.passport?.submit('arcade_saucers',res.streak,{bestStreak:res.bestStreak,round:res.completedRound});
     api.foley('token',.82);
     labels();
     api.speak('Pax',winBanter(res),'Raise the stack',()=>start(true),false,'',tossTime)
   }else{
     const loss=session.recordLoss();
     pendingRaise=false;
     roundCfg=session.currentRound();
     labels();
     if(loss.lostStreak>0)api.note('Streak ended at '+loss.lostStreak+'. Best is '+loss.bestStreak+'.',3.4);
     api.speak('Pax','You’re on dishes. The pans have been soaking since Tuesday.','Play again',()=>start(false),false,'',tossTime)
   }
 }
 // Each saucer flies to the pad that collected it. Pax uses the handle
 // directly in front of his right hand. Keep the turn clock independent.
 function collect(n,opponent){
   const total=roundCfg.stackSize;
   if(!api.reduced)for(let i=0;i<n;i++){
     const slot=saucerSlot(left-i-1,total,0);
     pickups.push({angle:slot.a,u:slot.u,w:slot.w,s:slot.s,x:opponent?1.477:-1.52,z:opponent?.338:n===1?-.75:.75,t:-.063*i})
   }
   left-=n
 }
 function take(n){
   if(wait||!playing)return;
   turnLostByClock=false;
   collect(n,false);dealt++;api.foley(n===1?'cup':'saucers',.63,-.29);
   if(left<=0){finishRound(false);return}
   wait=.87;labels()
 }
 return function(dt,t,x,z,alt,first,free){
   if(!free||first||!api.speaking||api.speaker&&api.speaker!==speaker)speaker='';
   const away=hypot(x-34,z-43)>7;
   if(playing&&away){
     playing=false;wait=0;shotClock=0;lastTickSec=0;turnLostByClock=false;
     if(roundCfg.round>1){pendingRaise=false;roundCfg=session.resetSitting()}
     labels()
   }else if(!playing&&pendingRaise&&away){
     pendingRaise=false;roundCfg=session.resetSitting();labels()
   }
   if(playing&&!wait&&roundCfg.timed){
     shotClock=max(0,shotClock-dt);
     const sec=Math.ceil(shotClock);
     if(sec!==lastTickSec){
       lastTickSec=sec;
       if(sec>0&&sec<=2)api.foley('escapement',.45);
       labels()
     }
     if(shotClock===0){
       turnLostByClock=true;
       wait=.65;
       api.foley('tumble',.55);
       api.note("Too slow. I'll take that one.",2.1);
       labels()
     }
   }
   const reach=wait?sin(PI*wait/.87):0;
   if(wait&&(wait=max(0,wait-dt))===0){
     if(left===1)finishRound(true);
     else{
       // Leave 1 (mod 3) when possible. The losing position still offers
       // two legal replies, so a rematch isn't the same rehearsed sequence.
       const n=(left-1)%3||1+(roundCfg.round===1?dealt:dealt+roundCfg.round)%2;
       collect(n,true);api.foley(n===1?'cup':'saucers',.47,.33);
       if(left===1)finishRound(false);
       else{
         if(roundCfg.round===1){saved=left;api.storage.setItem(key,left)}
         if(roundCfg.timed){shotClock=roundCfg.shotClock;lastTickSec=Math.ceil(shotClock)}
         turnLostByClock=false;
         labels();
         api.note('Pax took '+n+'. Your turn.',1.26)
       }
     }
   }
   // Diegetic brass shot-clock sweep around the table mat (hidden during untimed Round 1).
   const showClock=playing&&roundCfg.timed&&(!wait||turnLostByClock);
   clockRing.visible=showClock;
   if(showClock){
     const frac=roundCfg.shotClock>0?max(0,min(1,shotClock/roundCfg.shotClock)):0;
     const urgent=shotClock<=2?max(0,min(1,(2-shotClock)/2)):0;
     clockUniforms.uFrac.value=frac;
     clockUniforms.uUrgent.value=urgent;
     clockUniforms.uPulse.value=api.reduced||shotClock>2?0:.5+.5*sin(t*14)
   }
   // Hold the hat through the punchline, including a late web take.
   // The reply can start a rematch or release the camera at any time.
   if(over)over=api.speaker==='Pax'?max(.43,over-dt):max(0,over-dt);
   idle=api.reduced?0:t%7.8;
   const layoutTotal=playing?roundCfg.stackSize:8;
   const visible=playing?left:over?0:saved||(speaker?8:8-floor(idle/.95)%8);
   const raised=api.reduced?0:over?sin(over*PI/finishTime):0;
   const onPax=over>0&&playerWon,onKeith=over>0&&!playerWon;
   hat.visible=!api.reduced&&((over>0&&!(first&&onKeith))||!playing&&!saved&&!speaker&&idle>6.51);
   const shove=api.reduced?0:playing?reach:over||saved?0:sin((idle%.95)/.95*PI);
   const explaining=api.spokenTime('Pax');
   const show=speaker==='Pax'&&!saved?ease((explaining-1.35)*3)*ease((3.58-explaining)*3):0;
   const play=playing||floor(idle/.95)%2;
   const countTime=api.spokenTime('Bram');
   const glance=ease((countTime-1.1)*3.1)*ease((3.3-countTime)*2.45);
   const red=speaker==='Bram'?.954:speaker==='Pax'?-.395+.46*show:over||playing?.105:-.24;
   const blue=speaker==='Pax'?-.64:speaker==='Bram'?.536-.959*glance:playing?.312:-.148;
   const mix=api.reduced?1:1-exp(-8*dt);
   paxLook+=mix*(red-paxLook);bramLook+=mix*(blue-bramLook);
   pax(t,speaker?show*.63:play?shove:0,onPax?raised:0,paxLook,onPax&&landing,api.mouth('Pax'));
   bram(t,play||speaker?0:shove,onKeith?raised:0,bramLook,hat.visible&&!over&&landing,api.mouth('Bram'));
   if(hat.visible){
     const age=over?finishTime-over:idle-6.51,k=ease(age/tossTime);
     if(onKeith)landing.set(x,2.169+alt,z);
     const bounce=Math.max(0,age-tossTime);
     hat.position.set(34+(landing.x-34)*k,1.39+(landing.y-1.39)*k+1.274*sin(k*PI)+.081*abs(sin(bounce*19))*exp(-bounce*7),43+(landing.z-43)*k);
     hat.rotation.set(.087*sin(t*6.9),t*4,.109*cos(t*7.8));
     if(over&&age>=tossTime&&age-dt<tossTime)api.foley(onPax?'metal':'paper',.29)
   }
   for(let i=pickups.length-1;i>=0;i--)if((pickups[i].t+=dt)>.38||!playing&&!over)pickups.splice(i,1);
   glowRing.material.opacity=.245+.057*sin(t*1.87)+.094*pickups.length;
   const count=Math.min(maxSaucers,visible+pickups.length);
   pieces.count=count*3;
   for(let i=0;i<count;i++){
     const pickup=i>=visible?pickups[i-visible]:null,p=pickup?ease(pickup.t/.38):0;
     const slot=pickup?null:saucerSlot(i,layoutTotal,playing?0:t*.187);
     const a=pickup?pickup.angle:slot.a,scale=pickup?pickup.s:slot.s;
     const v=1.588+.097*sin(t*2.61+i*.83)+.734*sin(PI*p)-.239*p;
     let u=pickup?pickup.u:slot.u,w=pickup?pickup.w:slot.w;
     if(pickup){u+=(pickup.x-u)*p;w+=(pickup.z-w)*p}
     disc.rotation.set(.076*sin(t*1.7+i),a,.103*cos(t*2+i));
     for(let j=0;j<3;j++){
       const r=(j===0?.322:j===1?.169:.213)*scale;
       disc.position.set(u,v+(j===0?0:j===1?.051:-.056),w);
       disc.scale.set(r,(j===1?.137:.053)*scale,r).multiplyScalar(1-ease((p-.71)/.29));disc.updateMatrix();pieces.setMatrixAt(i*3+j,disc.matrix)
     }
   }
   pieces.instanceMatrix.needsUpdate=true;
   // Once the player accepts, frame both pads even on a narrow phone.
   const seated=!first&&(playing||over)&&x<33.1&&x>29.6&&abs(z-43)<2.56;
   for(let i=0;i<2;i++){
     const lit=padLights[i],selected=playing&&!wait&&i===Number(z>43);
     lit.visible=playing;
     lit.material.opacity=selected?.75:wait?.044:.19
   }
   focus=api.reduced?+!!seated:seated?min(1,focus+dt/.28):max(0,focus-dt/.18);
   if(focus){
     const back=max(4.39,2.49/(camera.aspect*Math.tan(camera.fov*PI/360)));
     tableView.position.set(34-back,floorY+4.59,42.86);
     if(over&&!api.reduced){
       const age=finishTime-over,k=ease(age/.481)*ease(over/.375);
       const portrait=camera.aspect<.87;
       tableView.position.lerp(centre.set(34+(playerWon?-.65:.48),floorY+2.53,43-(portrait?3.73:2.684)),k);
       centre.set(34+((playerWon?36.5:x)-34)*k,floorY+1.22+.315*k,43+(playerWon?0:z-43)*k)
     }
     tableView.lookAt(centre);centre.set(34,floorY+1.22,43);
     camera.position.lerp(tableView.position,ease(focus));
     camera.quaternion.slerp(tableView.quaternion,ease(focus));
   }
   // At the west pad the free camera faces the television. Keep the
   // greeting beside the table and give movement priority over the shot.
   if(speaker){
     const narrow=camera.aspect<.87;
     if(speaker==='Pax'){
       face.position.set(narrow?33.19:34.19,floorY+1.96,41.494);
       face.lookAt(36.25,floorY+(narrow?1.89:1.568),43)
     }else{
       face.position.set(32.928,floorY+1.94,narrow?43.164:44.249);
       face.lookAt(33.796,floorY+(narrow?1.82:1.611),46.03)
     }
   }
   close=api.reduced?Number(!!speaker):speaker?min(1,close+dt/.41):max(0,close-dt/.2);
   if(close){
     camera.position.lerp(face.position,ease(close));
     camera.quaternion.slerp(face.quaternion,ease(close))
   }
   return close?'close':focus?'table':''
 }
}

// A warm reading lamp in each bay and the cool light from the big window.
// Evaluate these on the crew here, without two more lights on every deck.
function berthLight(T){
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.81});
 cloth.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 berth;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nberth=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='varying vec3 berth;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     vec3 toLamp=normalize((berth.z<43.?vec3(42.3,9.88,36.02):vec3(42.7,9.8,49.1))-berth);
     vec3 toGlass=normalize(vec3(.82,.26,.54));
     float wrap=max(0.,.31+.69*dot(n,toLamp));
     float fill=max(0.,dot(n,toGlass));
     float edge=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=diffuseColor.rgb*(vec3(1.014,.769,.602)*wrap*wrap+vec3(.31,.62,1.07)*fill);
     outgoingLight+=edge*(vec3(.106,.212,.316)*fill+vec3(.086,.051,.023)*wrap);
     #include <opaque_fragment>
   `)
 };
 return cloth
}

function stowaways(T,room,api,use,tex,camera){
 const light=berthLight(T);
 const {part,box,peg,cap,tube,mount,pool}=droidKit(T,tex,light);
 const sphere=new T.SphereGeometry(.5,22,14);
 const oval=(...args)=>part(sphere,...args);
 const fur=0xc17b48,chin=0xf5d99a,umber=0x683b31;
 // Tove, a little six-eared poet reading a dog-eared collection of verse.
 const tufts=new T.ConeGeometry(.5,1,7),poet=mount(room,44,0,35.1);
 pool(poet,3.33,2.34,.042);
 oval(umber,0,.682,-.021,1.23,1.28,.88);
 oval(fur,0,.721,.117,1.12,1.184,.883);
 oval(chin,0,.876,.294,.789,.917,.61);
 for(const s of sides){
   oval(umber,s*.31,.143,.127,.507,.269,.746);
   for(let i=0;i<3;i++)oval(chin,s*.31+(i-1)*.124,.106,.455,.094,.073,.168);
   oval(fur,s*.538,.823,.282,.325,.65,.462,-.62,0,s*.22);
 }
 mount(poet);
 // The copper foil on the cover is a lit window. The bookmark trails
 // outside the bottom edge. Paws, leaves and binding move as one.
 for(const s of sides){
   const a=.39*s;
   box(0x6d271e,.247*s,0,-.101,.542,.51,.036,0,a);
   box(0xf1deb0,.244*s,.001,-.139,.485,.455,.049,0,a);
   for(const y of [-.208,.208])box(brass,.247*s,y,-.079,.45,.009,.006,0,a);
   for(const d of [.048,.451])box(brass,d*s,0,.02-d*.411,.007,.418,.011,0,a);
   oval(umber,s*.49,-.086,-.205,.206,.184,.207);
   for(let j=0;j<3;j++)oval(0x915536,s*(.461+.012*cos(j*2)),.014-.069*j,-.137,.129,.061,.098,0,a,.14*s)
 }
 peg(0x542221,0,0,0,.069,.526);
 for(const y of [-.183,-.157,.156,.183])peg(brass,0,y,0,.072,.012);
 box(blue,-.125,-.234,-.109,.046,.207,.013,.067,-.39,.079);
 const book=mount(poet,0,.914,.863);
 for(const x of [.221,.283])for(const y of [-.059,.024])box(0xffcb6e,x,y,.026-x*.411,.047,.063,.009,0,.39,0,true);
 box(brass,.252,-.106,-.067,.184,.011,.009,0,.39);
 for(let j=0;j<9;j++)oval(brass,.084+.043*j,.115+.046*sin(11*j),-.003-j*.0176,.013,.014,.014);
 mount(book);
 box(0xffe8be,.231,0,0,.462,.438,.008);
 for(let j=0;j<9;j++)box(0xb5a180,.224,.16-.034*j,.006,.341-.061*(j%3),.006,.006);
 const leaf=mount(book,0,.001,-.066);
 oval(fur,0,.036,0,1.257,.928,.937);
 for(let i=0;i<43;i++){
   const a=i*turn/43,s=sin(a),c=cos(a);
   part(tufts,i%4===0?chin:i%3?fur:umber,s*.559,.066+c*.417,-.039,.197,.311+.088*sin(i*7.07),.217,-.291,0,-a)
 }
 for(const s of sides){
   oval(chin,s*.22,.042,.312,.54,.498,.396);
   oval(umber,s*.216,.101,.436,.321,.316,.169);

   oval(chin,s*.108,-.116,.449,.308,.217,.18);
   for(let i=0;i<3;i++)part(tube,chin,s*.399,-.087+i*.047,.471,.012,.532,.012,0,0,s*(1.39+i*.11))
 }
 oval(ink,0,-.036,.54,.151,.104,.095);
 part(tube,blue,0,-.357,.01,.897,.146,.809);
 const poetHead=mount(poet,0,1.615,0);
 const ears=sides.map(s=>{
   for(let n=0;n<3;n++){
     const a=s*(.99-.146*n);
     oval(umber,s*(.299-.117*n),.14+n*.133,-.073,.241,.654-n*.039,.181,-.385,0,-a);
     oval(0xec885a,s*(.33-.119*n),.156+n*.141,.002,.131,.437,.113,-.385,0,-a)
   }
   return mount(poetHead,s*.315,.11,-.09)
 });
 for(const s of sides){
   oval(0x39202a,s*.216,0,0,.244,.251,.128);
   oval(coal,s*.217,-.002,.014,.208,.213,.117);
   oval(ivory,s*.216-.036,.033,.063,.053,.063,.029);
   oval(ice,s*.216+.052,-.016,.068,.019,.019,.016)
 }
 const poetEyes=mount(poetHead,0,.099,.488);
 oval(umber,0,0,.004,.199,.086,.084);
 const muzzle=mount(poetHead,0,-.179,.471);
 let speaker='';
 const eye=new T.PerspectiveCamera();
 let angle=0,focus=0,turnLimit=1.69;
 function speakTo(o,name){
   // Keep the window and the shelf behind the speaker. Either participant
   // can be standing between the lens and the subject in the free camera.
   speaker=name;
   angle=o.rotation.y;
   const pos=o.position,portrait=camera.aspect<.85;
   const r=o===poet?(portrait?3.28:2.49):(portrait?1.66:1.158);
   // A visitor coming from the bunks sees the moon over Milo's
   // shoulder. Keep it in a portrait lens when he looks back at it.
   let a=angle+(sin(angle)>.28?-1:1)*.41;
   if(o===pilot){
     // Keep the camera on the side of his turn, so he shows a profile.
     const away=atan2(sin(angle-bearing+PI),cos(angle-bearing+PI));
     const side=away<0?-1:1;
     const offset=max(-.631,min(.417,(portrait?.286:.483)-abs(away)));
     a=angle+side*offset;
     turnLimit=min(1.75,(1.433+offset)/.848)
   }
   eye.position.set(min(49.56,max(38.35,pos.x+sin(a)*r)),floorY+(o===poet?1.841:1.753),
     min(55.93,max(31.81,pos.z+cos(a)*r)));
   eye.lookAt(pos.x,floorY+(o===poet?1.45:1.568),pos.z+(portrait&&o===pilot?-.208:0))
 }
 use(44,35.1,'Talk to Tove',()=>{
   speakTo(poet,'Tove');api.foley('paper',.31);api.speak('Tove','I wrote a poem on the way here. Home is a light in a window. I left mine on.')
 },0,3.43,'Tove');

 const pilot=mount(room,44.8,0,50.8);
 pool(pilot,2.29,1.64,.041);
 const perform=flightCadet(T,pilot,light);
 const bearing=atan2(quarterMoon[0]-pilot.position.x,quarterMoon[2]-pilot.position.z);
 let jaw=0;
 use(44.8,50.8,'Talk to Milo',()=>{
   speakTo(pilot,'Milo');api.speak('Milo','It’s my first landing. Does that moon look bigger to you?')
 },0,3.4,'Milo');
 return (dt,t,x,z,free)=>{
   const verse=api.spokenTime('Tove'),nerves=api.spokenTime('Milo');
   const face=(o,yaw,weight)=>{
     const error=atan2(x-o.position.x,z-o.position.z)-o.rotation.y;
     const angle=atan2(sin(error),cos(error));
     const target=hypot(x-o.position.x,z-o.position.z)<4.2?angle:atan2(sin(yaw-o.rotation.y),cos(yaw-o.rotation.y));
     o.rotation.y+=target*(api.reduced?1:1-exp(-weight*dt))
   };
   face(poet,-.919,6);face(pilot,-1.938,5);
   const read=ease(verse*2.5)*(1-ease((verse-1.41)*2.42)*ease((4.3-verse)*3));
   const page=ease((verse-1.28)*1.33);
   const flick=api.reduced?0:sin(PI*page);
   if(verse>=1.28&&verse-dt<1.28)api.foley('paper',.22);
   leaf.rotation.y=.421+(PI-.842)*(api.reduced?0:page);
   leaf.position.y=flick*.039;
   book.rotation.set(-.327-.15*read+.044*sin(t*2.42),.076*flick,.026*sin(t*1.6)-.096*flick);
   book.position.y=.929+.018*sin(t*2.42)-.058*read;
   const twitch=ease(1-abs(t%4.577-2.34)/.19);
   for(let i=0;i<2;i++)ears[i].rotation.z=sides[i]*(.142*read+.044*sin(t*3+i)-.238*twitch);
   poetHead.rotation.set(.263-.33*read+.041*sin(t*2.42),.087*cos(t)-.079*flick,.04*sin(t*1.72)-.081*read);
   poetEyes.scale.y=1-.937*ease(1-abs(t%4.577-2.34)/.093);
   jaw+=(api.mouth('Tove')-jaw)*(1-exp(-dt*24));
   muzzle.position.y=-.179-.054*jaw;
   const moon=bearing-pilot.rotation.y;
   perform(dt,t,nerves,api.mouth('Milo'),max(-turnLimit,min(turnLimit,atan2(sin(moon),cos(moon)))),api.reduced);
   if(!free||speaker!==api.speaker)speaker='';
   if(!speaker&&!focus)return null;
   focus=api.reduced?Number(!!speaker):speaker?min(1,focus+dt/.42):max(0,focus-dt/.22);
   camera.position.lerp(eye.position,ease(focus));camera.quaternion.slerp(eye.quaternion,ease(focus));
   return angle
 };
}

// The night crew sleep opposite the screen. A concertina curtain covers a
// folded request on the bottom bunk. Its reply follows the player, like the pin.
function bunks(T,room,camera,api,use,block,kit){
 const {box,round,peg,cap,part,mount,strip,pool}=kit;
 block(23.28,35,2.5,6.96);
 const x=23.24;
 round(ink,x-.808,2.525,35,.78,5.05,6.97);
 for(const z of [31.52,38.48]){
   round(steel,x,2.55,z,2.789,5.11,.193);
   round(rust,x+1.21,2.55,z,.416,5.11,.294)
 }
 for(const y of [.53,2.87,5.161]){
   round(navy,x,y,35,2.89,.371,7.13);
   box(steel,x+1.43,y-.021,35,.035,.168,6.8);
   strip(amber,x+1.45,y-.005,32.17,.017,.068,.552)
 }
 for(let i=0;i<2;i++){
   // A recessed reading light over the pillow, with a narrow shelf and
   // a stack of variations on the same battered passenger timetable.
   const top=2.586+2.34*i;
   box(ink,x+.574,top,32.58,1.37,.16,.42);
   strip(silk,x+.574,top-.087,32.58,1.16,.041,.235);
   box(navy,x+.334,top-.655,31.846,1.46,.094,.43);
   for(let j=0;j<4;j++)box(j===3?rust:ivory,x+.4,top-.586+j*.039,31.876,.664,.037,.31,0,(j-1.75)*.067);
   const y=.835+2.34*i,sheet=i?0x8aa4b2:0xd5b795;
   round(coal,x-.427,y+.937,35,.16,1.89,6.69);
   round(sheet,x+.46,y,35,1.738,.361,6.57);
   part(cap,ivory,x+.539,y+.263,32.49,1.59,.368,1.263,.061);
   round(i?blue:leather,x+.501,y+.178,35.82,1.755,.316,4.91);
   for(let j=0;j<24;j++){
     const z=33.57+j*.188,h=.066*sin(1.29*j+i);
     part(cap,i?blue:leather,x+1.315,y+.195+h,z,.213,.311,.452,.21*sin(j*1.61))
   }
   for(const z of [37.3,37.42])box(sheet,x+1.417,y+.207,z,.046,.344,.039);
   box(steel,x+1.21,y+1.68,32.09,.351,.258,.721);
   strip(i?ice:amber,x+1.371,y+1.581,32.09,.093,.121,.569);
   peg(brass,x+1.463,y+.95,37.971,.082,1.94)
 }
 for(let j=0;j<9;j++)round(steel,24.761,.523+j*.481,37.944,.066,.084,.879);
 for(const z of [37.532,38.357])peg(brass,24.763,2.492,z,.08,4.577);
 // The top occupant has drawn most of the curtain. A scarf hangs on the rail.
 for(let j=0;j<21;j++){
   const z=33.587+j*.181;
   round(j%2?0x425567:0x2c4053,24.587,4.19,z,.119,1.502+.057*cos(j*.85),.201,0,j%2?.48:-.48)
 }
 for(let j=0;j<2;j++)round(orange,24.834,1.43,37.731+.224*j,.107,1.51+j*.301,.212,0,.013,.044);
 round(ivory,24.55,1.422,34.03,.058,.697,.883,-.169);
 for(let i=0;i<6;i++)box(ink,24.586,1.595-i*.068,34+.011*i,.016,.025,i===5?.25:.521,-.169);
 part(cap,rust,24.58,1.701,33.731,.054,.152,.15);
 const frame=mount(room);frame.name='bunk';frame.children[0].castShadow=true;
 for(let i=0;i<21;i++){
   const z=i*.232;
   round(i%2?0x674039:0x8a5244,0,.016*sin(i*.77),z,.189,1.91+.061*cos(i*.57),.289,0,i%2?.36:-.36);
   box(brass,.086,-.717,z,.036,.067,.265)
 }
 const pleats=mount(room,24.693,1.679,32.45);
 const light=pool(room,5.31,4.11,.038,amber);light.position.set(24.687,.038,33.616);
 const shade=pool(room,4.2,8.999,.027);shade.position.set(23.95,.027,35);
 const key='liner-request';
 let pulled=api.has(key),u=+pulled,look=0,blend=0;
 const shot=new T.PerspectiveCamera();shot.position.set(28.91,floorY+2.81,35.81);shot.lookAt(24.48,floorY+2.23,34.71);
 const label=()=>api.has('liner-storm')?'Read the band’s reply':'Read Gale’s request';
 const bunk=use(24.68,34.966,pulled?label():'Pull the bunk curtain',()=>{
   if(!pulled){look=4;pulled=true;api.foley('liftSlide',.31);api.foley('paper');return}
   if(u<1)return;
   api.foley('paper');api.discover(key,'');
   const done=api.has('liner-storm');
   api.read({title:done?'For Gale':'A request for the band',kicker:'Night shift  /  Bunk 01',
     body:done?'“We learnt the lullaby. The horn part is just four minutes of sitting very still. Sleep well.”':'“Could you play a lullaby tonight? I hear every note through the heating pipe. Last night I counted the drummer in from bed.”'})
 },0,2.97);
 block(24.709,35,.275,6.742);
 return (dt,free)=>{
   if(!free)look=0;
   look=max(0,look-dt);
   if(pulled&&u<1){
     u=api.reduced?1:min(1,u+dt*1.28);
   }
   const fold=ease(u);
   pleats.position.z=32.45+3.681*fold;pleats.scale.z=1-.794*fold;light.material.opacity=.06+.39*fold;
   if(pulled&&u===1)bunk.label=label();
   if(!look&&!blend)return false;
   blend=api.reduced?Number(look>0):look?min(1,blend+dt*2.83):max(0,blend-dt*4.4);
   camera.position.lerp(shot.position,ease(blend));camera.quaternion.slerp(shot.quaternion,ease(blend));
   return true
 }
}

export function* recreation(T,scene,camera,api,tex,use,plane,fleck){
 const room=new T.Group();scene.add(room);room.position.y=floorY;
 const point={x:23.6,z:42,name:'Crew quarters',icon:'robot'};
 const kit=droidKit(T,tex),{box,round,peg,part,cap,disc,pool,strip,mount}=kit;
 const obstacles=[];
 const block=(x,z,w,d)=>obstacles.push([x,z,w*.5+.314,d*.5+.314]);
 const ring=new T.TorusGeometry(1,.023,5,48);
 // Outer shell, wide observation ports and an amber line back to the hold.
 box(navy,36.145,-.205,43.75,29.29,.41,27.5);
 box(ink,36.24,7.849,43.75,30.1,.54,27.5);
 box(ink,36.19,3.78,30.08,30.13,7.65,.41);
 for(const z of [39.597,44.403]){
   box(steel,21.02,2.48,z,1.266,5.02,.33);
   strip(amber,20.36,2.53,z,.093,4.5,.08);
   strip(silk,21.716,2.53,z,.058,4.48,.123);
   box(rust,21.02,.65,z,1.413,1.262,.414);
   // Recess the grab bar between two clamps and protect the return
   // guide from the mail carts on both sides of the opening.
   const edge=42+Math.sign(z-42)*2.184;
   for(const side of [-1,1]){
     box(ink,21.02+.43*side,.665,edge,.132,1.227,.067);
     box(steel,21.02+.43*side,.671,edge,.059,1.107,.089);
     for(const y of [.248,.98])box(ink,21.02+.43*side,y,edge,.11,.09,.101);
     box(ink,21.02+.46*side,2.57,edge,.28,2.03,.085);
     for(let j=0;j<4;j++)box(steel,21.02+.46*side,2.877+.151*j,edge,.221,.044,.105);
     box(steel,21.02+.46*side,1.877,edge,.169,.339,.108);
     strip(amber,21.02+.46*side,1.962,edge,.114,.052,.117)
   }
   box(ink,21.02,2.47,edge,.39,2.3,.123);
   for(const y of [1.51,3.37])box(steel,21.02,y,edge,.21,.127,.281);
   peg(0xce9953,21.02,2.44,edge-Math.sign(z-42)*.136,.109,1.88);
   strip(amber,26.36,.029,42+(z-42)*.688,8.72,.014,.048)
 }
 box(rust,21,5.172,42,1.412,.438,5.169);
 box(ink,21,5.674,42,1.57,.699,5.56);
 for(let j=0;j<6;j++){
   const x=23.4+j*5.02;
   box(steel,x,7.057,43.82,.42,.561,26.93);
   box(ink,x,6.767,43.8,.563,.097,26.55);
   for(const z of [35.6,43.64,51.68])strip(j%2?amber:silk,x,6.701,z,.156,.033,5.46);
   box(navy,x,3.66,57.37,.523,7.42,.685);
   box(rust,x,1,57.29,.744,1.85,.926);
   box(steel,x,6.219,56.46,.543,2.941,.786,-.782)
 }
 box(navy,36,6.784,57.32,30.21,1.829,.611);
 box(navy,36,.706,57.32,30.21,1.424,.611);
 strip(amber,36,1.339,56.961,28.53,.05,.054);
 for(const y of [.667,6.888])box(navy,50.873,y,43.75,.541,1.635,27.5);
 box(steel,50.706,1.37,43.702,.944,.162,26.56);
 strip(ice,50.223,1.317,43.712,.038,.057,26.67);
 for(let j=0;j<6;j++){
   const z=30.464+5.296*j;
   box(steel,50.711,3.77,z,.797,7.45,.387);
   box(ink,50.286,3.77,z,.233,7.41,.24);
   box(steel,49.9,6.217,z,2.823,.633,.54,0,0,-.779);
   strip(amber,50.139,3.362,z,.094,2.432,.071)
 }
 // The lower rail is wide enough to hold books, enamel cups and cuttings.
 for(let i=0;i<5;i++){
   const z=33.1+i*5.296;
   box(rust,50.195,1.439,z,.697,.116,4.41);
   for(let j=0;j<3;j++){
     box([brass,blue,leather][j],50.19,1.548+j*.102,z-.916,.509,.096,.75,0,.1*sin(i+j));
     box(ivory,49.93,1.548+j*.102,z-.916,.026,.061,.62)
   }
   // Leave a clear view of the moon over Milo's shoulder.
   const pot=z+(i===3?-.019:.98);
   peg(orange,50.14,1.76,pot,.565,.544);
   peg(rust,50.14,2.016,pot,.64,.105);
   for(let j=0;j<8;j++){
     const a=j*2.4,h=.29+.14*sin(j*2.5+i*4);
     part(cap,j%3?0x589146:0x80b564,50.14+.164*sin(a),2.09+h*.45,pot+.164*cos(a),.241,h*1.96,.131,.54,a)
   }
 }
 for(let j=0;j<12;j++)box(ink,22.62+j*2.423,.003,43.75,.021,.009,26.82);
 for(let j=0;j<11;j++)box(ink,36.122,.005,30.836+j*2.59,29.5,.011,.027);
 for(const z of [32,55.7]){
   box(steel,36.55,.012,z,27,.027,.407);
   for(let j=0;j<38;j++)box(ink,23.672+j*.684,.032,z,.487,.031,.187)
 }
 // The two hooded reading lamps match the warm pools on the crew.
 for(const [x,y,z] of [[42.3,3.43,36.02],[42.7,3.35,49.1]]){
   peg(ink,x,(7.59+y)*.5,z,.046,7.59-y);
   peg(brass,x,y+.211,z,.137,.241);
   peg(ink,x,y+.107,z,.517,.194);
   peg(rust,x,y+.04,z,.53,.021);
   part(cap,silk,x,y+.022,z,.473,.11,.473,0,0,0,true);
   const lamp=pool(room,3.33,3.33,.032,amber);
   lamp.material.opacity=.144;lamp.position.set(x,.032,z)
 }
 // A CRT, ribbed cabinet and rows of short magnetic cartridges.
 round(steel,32,3.557,30.588,9.852,5.604,.418);
 round(ink,32,3.58,30.819,8.61,4.943,.403);
 for(const s of sides){
   box(ink,32+s*4.565,3.66,30.831,.398,4.47,.075);
   for(let k=0;k<18;k++)box(steel,32+s*4.565,1.764+k*.224,30.908,.298,.068,.109,-.334);
   strip(ice,32+s*4.593,1.292,30.94,.184,.067,.081)
 }
 box(rust,32,.574,30.797,9.94,.951,1.08);
 box(ink,32,.571,31.331,9.547,.675,.094);
 for(let i=0;i<31;i++)box([blue,brass,ivory,leather,steel,ink][i%6],27.612+i*.269,.581,31.426,.198,.484,.2);
 block(32,30.757,10.1,1.544);
 // The circulating library behind Tove and two reels of cooling pipe.
 for(let j=0;j<3;j++){
   const x=39.63+j*3.352;
   box(steel,x,2.158,30.703,3.284,4.237,.637);
   for(let k=0;k<4;k++){
     const y=.626+k*.951;
     box(ink,x,y,31.018,2.952,.862,.181);
     for(let i=0;i<9;i++){
       const h=.465+.291*abs(sin(i*3.57+j+k*1.8));
       box([blue,ivory,leather,steel,brass,navy][(j+i+2*k)%6],x-1.28+.298*i,y-.376+h*.5,31.15,.252,h,.282)
     }
     strip(amber,x,y+.383,31.188,2.92,.024,.037)
   }
   block(x,30.81,3.26,1.31)
 }
 for(const x of [22.69,24.18,25.67]){
   peg(steel,x,3.28,31.19,.53,6.54);
   for(const y of [.574,1.162,4.916,5.48])peg(rust,x,y,31.19,.68,.363);
   block(x,31.19,.77,.77)
 }
 // Reading nooks and the jump seats at the board.
 function sofa(x,z,w){
   box(ink,x,.256,z,w,.397,1.574);
   round(leather,x,1.023,z+.571,w,1.412,.521,-.081);
   const seats=Math.round(w/1.61);
   for(let i=0;i<seats;i++){
     const a=x-w*.5+w*(i+.5)/seats;
     round(0xbd5231,a,.619,z-.081,w/seats-.054,.452,1.186);
     round(rust,a,1.292,z+.187,w/seats-.067,.873,.358,-.139);
     box(brass,a,1.49,z-.003,.269,.032,.029)
   }
   for(const s of sides)round(leather,x+s*w*.5,.791,z-.096,.29,.889,1.477);
   const end=x-w*.5+.714;
   box(blue,end,.862,z-.315,.943,.052,.772,.026,.135);
   box(blue,end,.593,z-.702,.94,.561,.072);
   for(const s of sides)box(ivory,end+s*.29,.588,z-.744,.048,.52,.017);
   round(brass,x+w*.5-.687,1.157,z-.116,.929,.716,.319,-.27,-.24,.107);
   block(x,z,w+.244,1.603)
 }
 sofa(30.14,54.267,7.63);sofa(44,54.267,5.666);sofa(43.1,38.508,5.593);
 for(let i=0;i<2;i++){
   const x=i?34:36.55,z=i?46.1:43;
   peg(steel,x,.181,z,.973,.354);peg(ink,x,.473,z,.5,.488);
   round(leather,x,.636,z,1.19,.241,1.143);
   round(leather,x+(i?0:.432),1.09,z+(i?.428:0),i?1.18:.232,1.169,i?.232:1.18);
   block(x,z,1.284,1.324)
 }
 for(const r of [3.91,4.04,4.24])part(ring,r>4.2?rust:steel,34,.003,43,r,r,r,PI/2);
 // Mess counter, stack of dirty dishes, warming lights and a kettle.
 round(steel,24.82,.576,51.211,3.127,1.145,6.89);
 box(ink,24.82,1.169,51.211,3.227,.143,6.937);
 strip(amber,26.41,1.081,51.2,.063,.072,6.777);
 block(24.82,51.211,3.253,6.949);
 for(let i=0;i<5;i++){
   const z=48.665+1.12*i;
   peg(ivory,25.42,1.285,z,.696,.082);
   peg(rust,24.514,1.569,z,.424,.641);peg(ink,24.514,1.894,z,.336,.033);
   peg(ink,25.22,5.787,z,.051,2.59);peg(rust,25.22,4.642,z,.824,.396);
   part(cap,silk,25.22,4.451,z,.628,.18,.628,0,0,0,true)
 }
 bracing(T,kit);
 const shell=mount(room);
 shell.name='quarters';
 shell.children[0].castShadow=true;
 // Pax clears the piles after losing a round. The stamp remembers his shift.
 for(let i=0;i<5;i++){
   for(let j=1;j<2+(i*3)%7;j++)peg(j%2?ivory:steel,25.42,1.285+j*.071,48.665+1.12*i,.696,.082)
 }
 const dishes=mount(room);
 cabinPaint(T,shell.children[0].material);
 weather(shell.children[0].material,reliefMap(T,scene,steelPlate),3.04,1.06,.81);
 function plaque(text,x,y,z,w,angle,colour){
   const image=document.createElement('canvas');image.width=768;image.height=108;
   const g=image.getContext('2d');g.fillStyle='#171929';g.fillRect(0,0,768,108);
   g.fillStyle=colour;g.textAlign='center';g.font='bold 81px monospace';g.fillText(text,384,84,734);
   const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;
   const label=new T.Mesh(new T.PlaneGeometry(w,w*108/768),new T.MeshBasicMaterial({map,toneMapped:false}));
   label.rotation.y=angle;label.position.set(x,y,z);room.add(label)
 }
 plaque('CREW QUARTERS',20.187,5.647,42,5.53,-PI/2,'#ffcb75');
 plaque('POSTAL HOLD',21.81,5.647,42,5.53,PI/2,'#ffcb75');
 plaque('MOON LUNCH',32,6.232,31.013,4.769,0,'#b4edfe');
 yield;
 const view=cartoon(T,room,camera,api,use);
 const board=saucers(T,room,camera,api,use,kit);
 const curtains=bunks(T,room,camera,api,use,block,kit);
 yield;
 const visit=stowaways(T,room,api,use,tex,camera);
 block(44,35.1,2.16,2.16);block(44.8,50.8,1.49,1.491);
 const windowView=lookout(T,room,camera,api,use,plane,fleck,tex);
 const inside=(x,z)=>x>21.44&&x<50.41&&z>30.26&&z<56.93;
 function wall(x,z,y){
   return x>49.96||z<30.471||z>56.712||x<21.87&&(abs(z-42)>1.975||y>11.33)||x>26.77&&x<37.23&&z<31.31
 }
 function blocked(x,z){
   return wall(x,z,0)||x<22.09&&abs(z-42)>1.834||hypot(x-34,z-43)<2.157||x>31.79&&x<33&&abs(z-43)<1.31||
     obstacles.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)
 }
 let resting=false,screen=false,look=null;
 function update(dt,t,x,z,deck,free,first,alt){
   resting=screen=false;look=null;
   // The cantina and crew hatches share a sightline across the hold.
   room.visible=!deck&&z>20&&z<65;
   if(!room.visible)return;
   dishes.visible=!api.has('liner-dishes');
   const time=api.reduced?0:t;
   screen=view(dt,x,z,x>23&&z<40.71&&abs(x-32)<11.1);
   const seated=board(dt,time,x,z,alt,first,free);
   const bunk=visit(dt,time,x,z,free&&!first&&!seated);
   look=seated?atan2(x-34,z-43):bunk;
   if(seated==='close'||bunk!==null)screen=true;
   const reading=curtains(dt,free&&!first);
   if(reading)look=PI/2;
   screen=windowView(dt,time,x,z,free)||screen;
   resting=screen||look!==null
 }
 const speakers={Tove:[44,35.1],Milo:[44.8,50.8],Pax:[36.55,43],Bram:[34,46.1]};
 return {inside,blocked,wall,point,update,get screen(){return screen},get resting(){return resting},get look(){return look},source:name=>speakers[name],dispose(){room.visible=false}}
}
