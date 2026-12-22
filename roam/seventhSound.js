import {stacks} from './broadwaySteam.js';
import {carts} from './pushcart.js';
import {crowdRecording} from './crowdRecording.js';
import square from './music/square.mp3';
import {cityAcoustics} from './cityAcoustics.js';
import {subway,shelter} from './timesStreet.js';

const {cos,sin,abs,min,max,hypot,floor}=Math;

export function seventhSound(api,office){
 let mix;
 function dispose(){mix?.dispose();mix=null}
 function listen(p,yaw,cars,people,train,time,show,awning){
   if(!api.audible||!api.output){dispose();return}
   mix??=avenue(api,office);mix.frame(p,yaw,cars,people,train,time,show,awning)
 }
 return {listen,dispose}
}

// Two runs of metal above the window. A brief, noisy attack excites the
// cap and the hollow channel behind it. Render once at arm's length.
function flashing(ctx,noise,channel,start){
 const rate=16000,n=rate*3,buffer=ctx.createBuffer(1,n,rate);
 const samples=buffer.getChannelData(0),bits=noise.getChannelData(0);
 for(let k=0;k<113;k++){
   const offset=floor((k+.5+.493*bits[k])/113*n);
   const w=(.47+.42*bits[k+170]),gain=.025+.29*w*w;
   const pitch=.286+.159*bits[k+450];
   let ring=gain;
   for(let i=0;i<346;i++){
     const grit=bits[378*k+i+752]*max(0,1-i/49);
     samples[(offset+i)%n]+=ring*(.77*grit+.47*sin(i*pitch)+.19*sin(i*pitch*3.83));
     ring*=.979
   }
 }
 return [-1,1].map(s=>{
   const {vol,pan}=channel(),rain=ctx.createBufferSource();
   rain.buffer=buffer;rain.loop=true;rain.playbackRate.value=1+.074*s;
   rain.connect(vol);start(rain,ctx.currentTime,null,s<0?.31:2.178);
   return (level,side,now)=>{
     vol.gain.setTargetAtTime(level,now,.159);
     pan?.pan.setTargetAtTime(side,now,.08)
   }
 })
}

function avenue(api,office){
 const {stream,clock,partials,enclosure,dispose,ctx,start,channel,noise}=cityAcoustics(api.output);
 const voices=[channel(),channel()];
 let recording,vendor,shout,called=0;
 // The first 19.88 s contain the crowd. The two carts and the people
 // on the steps have separate takes in the tail of the same file.
 const stopCrowd=crowdRecording(ctx,square,29.7,buffer=>{
   recording=buffer;
   for(const [i,lens] of voices.entries()){
     const source=ctx.createBufferSource();
     source.buffer=buffer;source.loop=true;source.loopEnd=19.88;
     source.playbackRate.value=i?.946:1.053;
     source.connect(lens.vol);start(source,clock(),null,i?11.27:2.13)
   }
 });
 function voice(offset,length,pan,gain){
   const source=ctx.createBufferSource(),out=channel();
   source.buffer=recording;
   out.vol.gain.value=gain;
   if(out.pan)out.pan.pan.value=pan;
   source.connect(out.vol);
   const at=clock();start(source,at,at+length,offset);
   return out.vol.gain
 }
 const air=stream(227,.781,-.73),rumble=stream(138,.849,.59);
 const road=stream(724,1.273),motor=stream(87),spray=stream(2173,1.716);
 const rail=stream(189,1.355),traction=stream(186),wheel=stream(991,12.92),slide=stream(1886,1.39);
 const vent=stream(1623,1.12);
 const left=stream(417,2.17,-.714),right=stream(696,3.16,.687);
 let next=0,foot=0,last=-1,sleeper=0,flash=0,call=0,roof;
 function frame(p,yaw,cars,people,train,time,show,awning){
   if(time<next)return;
   next=time+.039;
   const x=cos(yaw),z=-sin(yaw);
   const bearing=(a,b)=>((a-p.x)*x+(b-p.z)*z)/max(1.5,hypot(a-p.x,b-p.z));
   const subwayLevel=min(1,max(0,-p.y/subway.depth));
   const above=1-.833*subwayLevel,now=clock();
   const u=p.x-office.x,v=office.z-p.z;
   const edge=max(0,min(1,7.78-abs(u),v+.17,1.17-p.y));
   const booth=edge*max(0,min(1,(3.1-v)*.56));
   const cover=max(booth,shelter(awning,p.x,p.z));
   enclosure(max(subwayLevel,.83*cover));
   if(booth&&!roof)roof=flashing(ctx,noise,channel,start);
   if(roof){
     const level=booth*(api.speaking?.122:.201)*(.91+.14*sin(1.734*time));
     roof[0](level,bearing(p.x-1.12,office.z-.84),now);
     roof[1](level,bearing(p.x+1.12,office.z-.84),now)
   }

   // Both stacks are well outside one another's audible range.
   const [sx,sz]=stacks[p.z>8?0:1],steam=max(0,1-hypot(p.x-sx,p.z-sz)/9.5);
   const valve=.74+.16*sin(time*1.41)+.1*sin(time*4.47);
   vent(.092*steam*steam*valve*above,bearing(sx,sz),1280+933*valve);
   air(above*(.051+.012*cos(time*.629))*(1-.63*cover));
   rumble(above*(.066+.014*sin(time*.397))*(1-.26*cover));
   // Speeds and bearings come from the same moving bodies that stop
   // at the crossing. A quiet cab in the queue cannot mask a pass-by.
   let power=0,pan=0,pitch=0;
   for(const car of cars){
     const u=car.x-p.x,v=car.z-p.z;
     if(abs(u)>40||abs(v)>40)continue;
     const d=hypot(u,v);
     const g=min(1,car.speed/7)/(1+.169*d);
     if(g<=power)continue;
     power=g;pan=bearing(car.x,car.z);
     pitch=car.speed*(1-.19*(car.dx*u+car.dz*v)/max(.75,d))
   }
   motor(power*.057*above*(1-.26*cover),pan,57+pitch*4.97);
   road(power*.241*above*(1-.73*cover),pan,(311+pitch*47)*(1-.32*cover));
   spray(power*.089*above*(1-.85*cover),pan,1269+pitch*72);

   // Door chime, air valves, rail joints and wheel squeal all follow
   // the clock driving the carriage, including a return down the stairs.
   const mouth=subway.z+subway.run+1.52;
   const dist=hypot(p.x-subway.x,p.z-mouth);
   const volume=(.24+.76*subwayLevel)/(1+.114*dist)*max(0,1-dist/39);
   const side=bearing(subway.x+.23*train.x,mouth+4);
   const speed=train.speed;
   const g=volume*min(1,max(0,(17-abs(train.x))*.182));
   rail(volume*(.034+.065*min(speed,3.5)),side,64+44*speed);
   traction(g*(.009+.007*speed),side,58+39.7*speed);
   wheel(.114*g*max(0,1-abs(speed-2.1)/2),side,725+17.1*speed);
   slide(.079*g*sin(Math.PI*train.doors),side,727+964*train.doors);
   if(g>.042&&last>=0&&train.phase>last){
     if(last<4.927&&train.phase>=4.927){
       partials(side,now,[[1033,.069*g,.403],[2081,.016*g,.154],[783,.064*g,.59,.247],[1572,.018*g,.28,.247]])
     }
     if(last<6.674&&train.phase>=6.674||last<1.599&&train.phase>=1.599){
       partials(side,now,[[176,.113*g,.17,0,64],[355,.067*g,.122,.031,214],[971,.036*g,.071,.026]])
     }
   }
   const span=floor(train.x/3.312);
   if(volume>.041&&sleeper!==span&&speed>.68&&abs(span-sleeper)<2){
     for(const delay of [0,.531/speed]){
       partials(side,now+delay,[[123,.036*volume,.134,0,57],[327,.027*volume,.097,0,146],[746,.018*volume,.062]])
     }
   }
   sleeper=span;last=train.phase;

   const crowd=above*(.55+.069*min(10,people.length))*(1+.58*show)*(1-.44*cover);
   left(.054*crowd,undefined,448+77*sin(3.3*time)+49*sin(6.07*time));
   right(.037*crowd,undefined,782+149*sin(time*4.167));
   if(recording){
     // Keep the voices with the people as the player turns or descends.
     let balance=0;
     for(const person of people)balance+=bearing(person.x,person.z);
     balance/=max(1,people.length);
     for(let i=0;i<2;i++){
       const {vol,pan}=voices[i];
       vol.gain.setTargetAtTime((api.speaking?.052:.127)*crowd,now,api.speaking?.073:.26);
       pan?.pan.setTargetAtTime((i?.46:-.46)+.47*balance,now,.16)
     }
     if(shout&&api.speaking){shout.setTargetAtTime(0,now,.013);shout=null}
     if(vendor&&hypot(vendor.x-p.x,vendor.z-p.z)>14)vendor=null;
     if(!vendor&&!api.speaking&&time>called&&above>.9)for(const cart of carts){
       if(hypot(cart.x-p.x,cart.z-p.z)>5.9)continue;
       vendor=cart;called=time+35;
       shout=voice(cart===carts[0]?20.055:22.213,2.084,bearing(cart.x,cart.z),.241);break
     }
   }
   if(time>foot)for(const n of people)if(n.speed>.52&&cos(n.phase*2)>.87){
     api.foley('running',.35/(1+.381*hypot(n.x-p.x,n.z-p.z)),bearing(n.x,n.z));
     foot=time+.16;break
   }
   if(show>.47&&time>flash){
     const pan=sin(time*7.926);
     api.foley('shutter',.094+.127*abs(pan),pan);
     flash=time+.67+1.47*abs(sin(time*.378))
   }
   if(show>.63&&time>call){
     partials(bearing(12,-116),now,[[932,.026,.93],[2794,.009,.51],[1243,.036,1.36,.14],[1867,.012,.63,.14]]);
     if(recording)voice(call?26.88:24.45,call?2.905:2.376,.426,.27);
     call=time+15
   }
 }
 return {frame,dispose(){stopCrowd();dispose()}}
}
