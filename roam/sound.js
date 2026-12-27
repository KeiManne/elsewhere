import {trio,phrase,reply,horn,tempo as clubTempo} from './music/chiefs.js';
import {session,reflections} from './music/session.js';
import {revue,tempo} from './music/volga.js';
import {score,oddNuts,regatta} from './scores.js';
import {effects} from './foley.js';
import {sampleBank} from './samples.js';
import {earlyReturns} from './acoustics.js';
import {recordPlayer} from './records.js';

// Keep the whole game on one audio clock unlocked by the sound button.
// An area owns its instruments, schedule and delay line, including pending notes.
const bpm={city:90,circuit:144,gym:112,valley:68,house:74,shop:98,penthouse:tempo,arcade:120,jazz:72,pressing:103,lounge:clubTempo,liner:64,orbit:56,sulphur:44,ice:44,moon:48,dunes:60/5.4};
const chords=[
 [38,53,60,64,69],[31,53,59,64,69],[36,52,59,62,67],[33,52,55,60,71],
 [38,53,60,64,67],[31,53,59,62,69],[36,52,57,62,67],[33,52,55,60,64]
];
const up=[9.4,17.7,27.7,38,Infinity],ratio=[12.8,7.36,5.12,3.94,3.03];
const partials={
 keys:[0,1,.27,.069,.044,.016],bass:[0,1,.51,.21,.11,.06],
 reed:[0,1,.54,.38,.11,.172,.083,.048,.035,.019],
 pluck:[0,1,.52,.27,.057,.16,.072,.04,.026],lead:[0,1,.11,.34,.094,.12,.06],
 motor:[0,1,.43,.21,.15,.04,.11,.05,.02,.04]
};
function gain(to,value){
 const g=to.context.createGain();g.gain.value=value;g.connect(to);return g
}
function track(place,master,noise,waves,answer,level,samples){
 const ctx=master.context,start=ctx.currentTime,beat=60/bpm[place],bus=gain(master,0);
 const loops=[],sources=new Set(),echo=ctx.createDelay(1),instruments=gain(bus,level);
 bus.gain.setTargetAtTime(1,start,.09);
 echo.delayTime.value=({dunes:.48,jazz:.156,pressing:.124,orbit:.54,moon:.65,valley:.36})[place]||.183;
 echo.connect(gain(instruments,.13));
 echo.connect(gain(echo,.24));
 function begin(src,to,at=start,duration){
   src.connect(to);sources.add(src);src.onended=()=>sources.delete(src);
   src.start(at);
   if(duration)src.stop(at+duration+.02);
   return src
 }
 function texture(id,to,level,cutoff,rate){
   const loop=samples.loop(id,to,level,cutoff,rate);loops.push(loop);return loop
 }
 function osc(hz,voice){
   const src=ctx.createOscillator();src.frequency.value=hz;
   if(waves[voice])src.setPeriodicWave(waves[voice]);
   return src
 }
 function noiseBand(to,hz,q,at,length){
   const band=ctx.createBiquadFilter();band.type='bandpass';band.frequency.value=hz;band.Q.value=q;band.connect(to);
   const src=ctx.createBufferSource();src.buffer=noise;src.loop=!length;
   begin(src,band,at,length);return band
 }
 function envelope(at,length,level,attack){
   const out=gain(instruments,0),v=out.gain;
   v.setValueAtTime(0,at);v.linearRampToValueAtTime(level,at+attack);
   v.exponentialRampToValueAtTime(.00004,at+length);
   return out
 }
 function note(key,at,length,level=.03,voice='keys',attack=.015){
   // Let the hammers speak, then carry a quiet tail over the river.
   // The oscillator can play alone while the shared bank decodes.
   if(place==='valley'&&voice==='keys'&&band.ready){
     band.play(pit,'piano',key,at,length,level*3.7);
     level*=.24
   }
   const hz=440*2**((key-69)/12),out=envelope(at,length,level,attack);
   out.connect(echo);begin(osc(hz,voice),out,at,length)
 }
 // The tenor is on the riser. Dry sound tracks the bell, the return
 // stays in the room. Use a mono centre on engines without StereoPanner.
 const stage=(place==='lounge'||place==='pressing'||place==='city'||place==='penthouse')&&ctx.createStereoPanner?.();
 const club=place==='lounge'||place==='pressing'||place==='jazz';
 const doorway=(club||place==='penthouse')&&ctx.createBiquadFilter();
 if(doorway){
   doorway.type='lowpass';doorway.frequency.value=20000;doorway.Q.value=.13;doorway.connect(instruments)
 }
 if(stage)stage.connect(doorway||bus);
 const band=(club||place==='penthouse'||place==='circuit'||place==='valley')&&session(ctx);
 const pit=band&&gain(stage||doorway||instruments,club?.74:.88);
 if(pit&&place!=='circuit'&&place!=='valley'&&ctx.createConvolver)reflections(pit,instruments);
 function tenor(key,at,len){
   if(band.ready){band.play(pit,'tenor',key,at,len,.144,.008);return}
   const hz=440*2**((key-69)/12),out=gain(stage||instruments,0),v=out.gain;
   out.connect(echo);
   const reed=begin(osc(hz,'reed'),out,at,len);
   reed.detune.setValueAtTime(-42,at);reed.detune.setTargetAtTime(0,at,.038);
   reed.detune.setTargetAtTime(-21,at+len*.82,.08);
   const wobble=ctx.createGain();wobble.gain.value=0;wobble.connect(reed.detune);
   wobble.gain.setTargetAtTime(11,at+len*.3,.09);
   begin(osc(5.1),wobble,at,len);
   v.setValueAtTime(0,at);v.linearRampToValueAtTime(.044,at+.073);
   v.linearRampToValueAtTime(.031,at+len*.7);v.linearRampToValueAtTime(0,at+len);
   noiseBand(gain(out,.23),1850,.64,at,len)
 }
 function hit(kind,at,level){
   if(kind==='kick'||kind==='rim'||kind==='snare'){
     const [hi,lo,len]=({kick:[151,44,.29],rim:[830,523,.083],snare:[226,151,.144]})[kind];
     const src=begin(osc(hi),envelope(at,len,level*1.45,.003),at,len);
     src.frequency.exponentialRampToValueAtTime(lo,at+len*.41);
     if(kind==='kick'||kind==='rim')return
   }
   const [hz,duration,q]=({hat:[7260,.078,1.15],snare:[2150,.195,.88]})[kind];
   noiseBand(envelope(at,duration,level*3,.004),hz,q,at,duration)
 }
 function pulse(param,rate,amount){
   const g=ctx.createGain();g.gain.value=amount;g.connect(param);begin(osc(rate),g)
 }
 let engine,motor,volume,tyres,shore,road,tread,scrape,rubber,roadPitch,intake,clutch=0,gear=0,wind,rotor,rotorPan,turbine,shafts,previous=-1;
 // The freezer motors are audible through the staircase. Keep the same
 // shop channel so the tape and metal footfalls retain their tails.
 let chill;
 if(place==='shop'){
   chill=gain(bus,0);
   const fan=gain(chill,.115);
   pulse(fan.gain,.23,.029);
   const bearings=noiseBand(fan,287,1.93,start);
   pulse(bearings.frequency,2.026,32);
   for(const hz of [49.9,99.8,101.1,150.3])begin(osc(hz),gain(chill,hz<100?.019:.008));
   noiseBand(gain(chill,.042),1783,1.14,start)
 }else if(place==='sulphur'){
   const dust=gain(bus,.047),filter=noiseBand(dust,341,1.52,start);
   pulse(filter.frequency,.097,131);pulse(dust.gain,.13,.034);
   noiseBand(gain(dust,.57),1063,.95,start)
 }else if(place==='ice'){
   const wind=gain(bus,.103),band=noiseBand(wind,510,1.1,start);
   texture('breeze',wind,.86,2340,1.21);
   pulse(wind.gain,.093,.045);pulse(band.frequency,.074,195);
   for(const hz of [278,417.45]){
     const mast=gain(bus,.003);pulse(mast.gain,.28,.0026);begin(osc(hz),mast)
   }
 }else if(place==='dunes'){
   // The fans wind down when Keith steps off. The wind remains in the scene.
   volume=gain(bus,0);motor=begin(osc(51,'motor'),volume);
   pulse(motor.frequency,2.9,.51);
   // Keep the opening note clear of the broadband hiss from the wind
   // and rotor. Both still respond to shelter and distance independently.
   const breeze=ctx.createBiquadFilter();
   breeze.type='lowpass';breeze.frequency.value=590;breeze.Q.value=0;
   breeze.connect(bus);
   const airBed=gain(breeze,0);
   airBed.gain.setTargetAtTime(1,start,.92);
   wind=gain(airBed,1);
   texture('breeze',wind,.108,1730,.91);
   // Twelve vanes pass the mast in each turn. A faint scrape from
   // the bearing is audible from the yard, falling away on the road.
   rotorPan=ctx.createStereoPanner?.();
   if(rotorPan)rotorPan.connect(airBed);
   rotor=gain(rotorPan||airBed,0);
   const bearing=gain(rotor,.022),vanes=gain(rotor,.06);
   pulse(vanes.gain,.48*12/(2*Math.PI),.052);
   pulse(bearing.gain,.48/(2*Math.PI),.018);
   noiseBand(vanes,891,1.84,start);
   begin(osc(144.3,'motor'),bearing);
   for(const [hz,level,rate,depth] of [[187,.093,.104,.48],[740,.019,.139,.72]]){
     const air=gain(wind,level),band=noiseBand(air,hz,.65,start);
     pulse(air.gain,rate,level*depth);pulse(band.frequency,rate*.67,hz*.26)
   }
 }else if(place==='liner'){
   // The ship's two generators beat slightly out of phase.
   texture('breeze',bus,.067,845,.61);
   for(const hz of [54.9,55.23,110.4])begin(osc(hz,'motor'),gain(bus,.008))
 }else if(place==='gym'){
   // Let the skipping rope and the actual hits set the rhythm.
   const fan=gain(bus,.076);
   pulse(fan.gain,.208,.02);
   const vent=noiseBand(fan,214,1.56,start);
   pulse(vent.frequency,1.267,46);
   begin(osc(99.6),gain(fan,.075));
   noiseBand(gain(bus,.012),1130,.96,start)
 }else if(place==='city'||place==='circuit'||place==='orbit'){
   volume=gain(bus,0);motor=begin(osc(36,place==='orbit'?'keys':'motor'),place==='orbit'?volume:gain(volume,.57));
   pulse(motor.frequency,place==='circuit'?11:5.7,place==='orbit'?.16:.71);
   if(place==='orbit'){
     // Inside the cabin the engine load reaches the listener through
     // the hull. The pair of intake fans beat just out of phase.
     const cabin=gain(volume,1.45);
     // The turbines have independently lagged bearings. Keep their upper
     // harmonics in the small speaker band without another noise loop.
     shafts=[-1,1].map(side=>{
       const pan=ctx.createStereoPanner?.();
       if(pan){pan.pan.value=side*.56;pan.connect(volume)}
       const rotor=begin(osc(112,'motor'),gain(pan||volume,.328));
       pulse(rotor.frequency,1.37+side*.24,.734);
       return rotor.frequency
     });

     turbine=noiseBand(cabin,415,.74,start);
     noiseBand(gain(cabin,1.88),109,1.17,start)
   }
   if(place==='city'){
     // No musical loop on the streets. The sea stays on the promenade.
     const distant=gain(bus,.106);
     // Four cylinders, two firings per turn. Intake and note drop together
     // when the automatic changes up. Hysteresis keeps it quiet in a queue.
     engine=texture('engine',volume,2.93,3150,.81);
     intake=noiseBand(gain(volume,1.68),224,1.12,start);
     const exhaust=begin(osc(19,'motor'),gain(volume,.49));
     pulse(exhaust.frequency,3.17,.43);
     roadPitch=exhaust.frequency;
     pulse(noiseBand(distant,162,.68,start).frequency,.077,26);
     shore=gain(bus,0);
     texture('wash',shore,1.19,3260,.79);
     const tide=gain(shore,.41);
     pulse(tide.gain,.131,.32);
     pulse(noiseBand(tide,478,.64,start).frequency,.069,80);
     tyres=gain(stage||bus,0);
     noiseBand(tyres,984,.54,start);
     noiseBand(gain(tyres,1.8),242,.88,start);
     road=gain(bus,0);tread=noiseBand(road,663,.65,start);
     scrape=gain(bus,0);rubber=noiseBand(scrape,871,4.1,start);
     noiseBand(gain(scrape,.37),1287,3.3,start)
   }
 }
 function play(step,time){
   const bar=(step>>2)&7,n=step%4;
   if(place==='dunes'){
     const k=[38,45,50,41,38,48,45,53][step%8];
     note(k,time,11,.039,'keys',2.2);note(k+12.07,time+.28,8,.008,'keys',1.6)
   }else if(band?.ready&&(place==='lounge'||place==='jazz')){
     trio(band,pit,step,time,beat,chords[bar],place==='jazz',answer)
   }else if(place==='lounge'){
     if(!n)note(chords[bar][0],time,3.52,.048,'bass',.19);
     if(n===2||!n)note(chords[bar][2],time+.21,2.3,.012);
     const {key,delay,length}=phrase(step);
     if(key)tenor(key,time+delay,beat*length)
   }else if(place==='pressing'){
     // The same sixteen bars, with a tenor playing the reeds' line down
     // an octave. Ren's trio sits behind the beat on the second chorus.
     const [bass,chord,lead]=oddNuts[(step>>2)%oddNuts.length];
     const layback=(step&64)?.045:.019;
     if(!(n%2))note(bass+(n?7:0),time,beat*1.62,.084,'bass',.042);
     if(n%2)for(let i=0;i<3;i++)note(chord[i],time+.01*i+layback,beat*.73,.026);
     const a=lead[n*2],b=lead[n*2+1];
     if(a)tenor(a-12,time+layback,beat*(b?.613:.91));
     if(b)tenor(b-12,time+beat*.643+layback,.34*beat);
     noiseBand(envelope(time,.34,n%2?.039:.017,.014),5300,1.24,time,.34);
     if(n===3)hit('rim',time+.64*beat,.015)
   }else if(place==='jazz'){
     const chord=chords[bar];
     if(!n||n===2&&!(bar%2))note(chord[0]+(n?7:0),time,2.1,.082,'bass',.03);
     if(!n||n===2&&bar%2){
       for(let i=1;i<5;i++)note(chord[i],time+(n?beat*.66:.038)+i*.013,n?1.46:3.65,n?.022:.037)
     }
     if(n===1||n===3&&!(bar%2))note(chord[n===1?3:2]+12,time+beat*.65,1.78,.023);
     if(n%2)noiseBand(envelope(time,.36,.068,.038),4500,1.15,time,.36)
   }else if(place==='shop'){
     // A small overhead speaker, with the bass rolled off.
     if(n!==3&&lastDoor<1)note([64,71,76,0,69,66,62,0,59,66,71,0,62,69,66,0][step%16],time,.81,.024*(1-Math.max(0,lastDoor)),'keys')
   }else if(place==='penthouse'){
     if(band.ready)revue(band,pit,step,time,beat)
   }else if(place==='arcade'){
     if(!n)note(36+bar%4,time,.48,.029,'bass');
     note([60,67,72,76,69,72,64,62][step%8],time,.28,.017,'lead')
   }else if(place==='liner'){
     if(!n)note([45,41,38,40][bar%4],time,4.8,.036,'bass',.46);
     if(step%8===1)noiseBand(envelope(time,1.01,.037,.073),341,.72,time,1.01);
     if(n===2)hit('rim',time,.009)
   }else if(place==='ice'){
     if(n===0)noiseBand(envelope(time,2.85,.083,.74),466,1.75,time,2.85)
   }else if(place==='moon'){
     // Keep only the low swell under the suit. No outdoor air or engine.
     if(!n){
       const k=[74,69,66,73,71,64,69,62][bar];
       note(k-24,time,5.25,.024,'bass',.58)
     }
   }else if(place==='circuit'&&band.ready)regatta(band,pit,step,time,beat);
   else score(place,step,time,beat,note,hit)
 }
 let step=0,next=start+.047;
 function schedule(){
   const now=ctx.currentTime;
   // Skip elapsed beats after a slow frame. Never replay a backlog.
   while(next<now+.34){
     if(level&&next>=now-.04)play(step,next);
     step++;next+=beat
   }
 }
 let timer,lastTone=-1,lastScrub=0,lastTraffic=-1,lastSurf=-1,lastLee=-1,lastRotor=-1,lastDoor=-1;
 // Both diesels and the aerated water have the same source out in the
 // bay. They follow the ship when called from the other landing.
 let ferry,lastWake=0;
 function propulsion(power,pan,now){
   if(!ferry){
     if(power<.003)return;
     const bearing=ctx.createStereoPanner?.();
     if(bearing)bearing.connect(bus);
     const hull=gain(bearing||bus,0);
     const engines=[44,45.63].map(f=>begin(osc(f,'motor'),gain(hull,.019),now).frequency);
     const wash=gain(hull,.069);
     pulse(wash.gain,.711,.024);
     noiseBand(wash,1330,.76,now);
     noiseBand(gain(hull,.134),177,.97,now);
     ferry={bearing,engines,level:hull.gain}
   }
   if(Math.abs(power-lastWake)>.006||(!power&&lastWake)){
     ferry.level.setTargetAtTime(power,now,.183);
     ferry.engines.forEach((engine,i)=>engine.setTargetAtTime(44+i*1.63+28*power,now,.36));
     lastWake=power
   }
   if(power&&ferry.bearing&&Math.abs(pan-ferry.bearing.pan.value)>.02)ferry.bearing.pan.setTargetAtTime(pan,now,.09)
 }
 if(!['city','gym','orbit','sulphur'].includes(place)){schedule();timer=setInterval(schedule,125)}
 return {
   volume(value){level=value;instruments.gain.setTargetAtTime(value,ctx.currentTime,.044)},
   get solo(){return horn((ctx.currentTime-start-.047)/beat,answer)},
   dune({lee,rotor:power,pan}){
     if(!wind)return;
     const now=ctx.currentTime;
     if(Math.abs(lee-lastLee)>.006){
       const level=1-.852*lee;
       if(lastLee<0)wind.gain.setValueAtTime(level,now);
       else wind.gain.setTargetAtTime(level,now,.15);
       lastLee=lee
     }
     if(Math.abs(power-lastRotor)>.006){
       rotor.gain.setTargetAtTime(power,now,.147);lastRotor=power
     }
     if(rotorPan&&power>.01&&Math.abs(pan-rotorPan.pan.value)>.015)rotorPan.pan.setTargetAtTime(pan,now,.069)
   },
   street({traffic,pan,surf,propulsion:power=0,ferryPan=0,nearBand,contact}){
     if(!tyres)return;
     // Both venues share one recording. Start decoding on approach.
     if(nearBand)session(ctx);
     const now=ctx.currentTime;
     // The rolling noise follows what is under the four tyres. The separate
     // narrow band opens only when the tyres are sliding across the road.
     const speed=Math.max(0,previous),wet=contact?.wet||0,sand=contact?.sand||0;
     const tone=492+speed*10.4+1449*wet-281*sand;
     if(Math.abs(tone-lastTone)>8){
       tread.frequency.setTargetAtTime(tone,now,.049);
       lastTone=tone
     }
     const scrub=speed>0?(contact?.scrub||0)*(1-.91*sand-.59*wet):0;
     if(Math.abs(scrub-lastScrub)>.009||!scrub&&lastScrub){
       scrape.gain.setTargetAtTime(.547*scrub,now,scrub>lastScrub?.038:.084);
       rubber.frequency.setTargetAtTime(611+377*scrub+speed*8.5,now,.057);
       lastScrub=scrub
     }
     if(Math.abs(traffic-lastTraffic)>.006){
       tyres.gain.setTargetAtTime(.18*traffic,now,.079);lastTraffic=traffic
     }
     if(Math.abs(surf-lastSurf)>.012){
       shore.gain.setTargetAtTime(.125*surf,now,.26);lastSurf=surf
     }
     propulsion(power,ferryPan,now);
     this.bearing(pan)
   },
   stairs(amount){
     const k=club?Math.min(1,amount*1.28):amount;
     if(k===lastDoor)return;
     lastDoor=k;
     if(chill){chill.gain.setTargetAtTime(k,ctx.currentTime,.14);return}
     doorway.frequency.setTargetAtTime(20000*Math.pow(.069,k),ctx.currentTime,.067);
     pit.gain.setTargetAtTime(club?.74-.49*k:.88-.827*k,ctx.currentTime,.089)
   },
   bearing(pan){
     if(stage&&Math.abs(pan-stage.pan.value)>.012)stage.pan.setTargetAtTime(pan,ctx.currentTime,.053)
   },
   drive(speed){
     if(!motor||Math.abs(speed-previous)<.07&&!(clutch&&ctx.currentTime>=clutch))return;
     previous=speed;
     if(place==='dunes'){
       const load=Math.min(1,Math.abs(speed)/26);
       motor.frequency.setTargetAtTime(51+67*load,ctx.currentTime,.136);
       volume.gain.setTargetAtTime(speed<0?0:.012+.034*load,ctx.currentTime,.123);
       return
     }
     if(turbine){
       const now=ctx.currentTime,p=Math.min(1,Math.max(0,speed/30));
       turbine.frequency.setTargetAtTime(267+728*p,now,.16);
       motor.frequency.setTargetAtTime(46+p*36,now,.19);
       shafts[0].setTargetAtTime(105+139*p,now,.15);
       shafts[1].setTargetAtTime(107+143*p,now,.26);
       volume.gain.setTargetAtTime(speed<0?0:.025+.041*p,now,.143);
       return
     }
     const idle=place==='circuit'?71:35,v=Math.min(42,Math.abs(speed));
     if(road){
       const now=ctx.currentTime;
       if(speed<0){
         gear=0;clutch=0;
         volume.gain.setTargetAtTime(0,now,.048);road.gain.setTargetAtTime(0,now,.078);return
       }
       if(clutch<=now)clutch=0;
       if(v>up[gear]){gear++;clutch=now+.136}
       while(gear&&v<up[gear-1]*.71)gear--;
       const hz=30+v*ratio[gear],load=now<clutch?.49:1;
       engine.rate(.68+hz*.0081);
       motor.frequency.setTargetAtTime(hz,now,.074);
       roadPitch.setTargetAtTime(hz*.497,now,.084);
       intake.frequency.setTargetAtTime(hz*2.56,now,.058);
       volume.gain.setTargetAtTime(load*(.034+hz*.00041),now,.057);
       road.gain.setTargetAtTime(.103*v/42,now,.153);return
     }
     motor.frequency.setTargetAtTime(idle+v*(place==='circuit'?3.06:2.32),ctx.currentTime,.098);
     volume.gain.setTargetAtTime(speed<0?0:.019+v*.0009,ctx.currentTime,.09)
   },
   stop(linger){
     clearInterval(timer);
     const now=ctx.currentTime;
     // Let the last chord ring out on the stairs and through the skiff’s
     // landing gear. Mute and visibility still gate the output.
     bus.gain.setTargetAtTime(0,now,linger?.427:.043);
     for(const node of sources)node.stop(now+(linger?1.92:.26));
     for(const loop of loops)loop.stop(now+(linger?1.92:.26));
     setTimeout(()=>{echo.disconnect();bus.disconnect()},linger?2000:300)
   }
 }
}


export function makeSound(profiles){
 let ctx,output,world,bed,underlay,noise,samples,channel,foley,music,timer,area='dunes',enabled=false,speed=-1;
 const waves={},keys=[];
 const records=recordPlayer(profiles,v=>music?.volume(v));
 records.reload();
 function init(){
   const Audio=window.AudioContext||window.webkitAudioContext;
   if(!Audio)return;
   ctx=new Audio();output=gain(ctx.destination,0);
   world=gain(output,1);samples=sampleBank(ctx);
   underlay=gain(output,1);bed=gain(underlay,1);
   noise=ctx.createBuffer(1,24000*3,24000);
   const pcm=noise.getChannelData(0);
   let s=0x6d2b79f5;
   for(let i=0;i<pcm.length;i++){s^=s<<13;s^=s>>>17;s^=s<<5;pcm[i]=(s>>>0)/2147483648-1}
   for(const [key,values] of Object.entries(partials)){
     waves[key]=ctx.createPeriodicWave(new Float32Array(values.length),new Float32Array(values))
   }
 }
 function sync(linger=false){
   if(!ctx)return;
   const answer=area==='lounge'&&enabled&&!document.hidden?reply(keys,ctx.currentTime):undefined;
   keys.length=0;
   clearTimeout(timer);music?.stop(linger===true);music=null;
   if(channel){
     // An impact cuts the engine and record. Let the hit itself ring
     // through the loss card, still behind the master mute.
     const tail=area==='silence'&&enabled&&!document.hidden;
     const old=channel;old.gain.setTargetAtTime(0,ctx.currentTime,tail?.37:.018);
     setTimeout(()=>old.disconnect(),tail?1680:150);channel=foley=null
   }
   samples.enable(enabled&&!document.hidden,area);
   if(!enabled||document.hidden){
     records.enter(area,null);
     output.gain.setTargetAtTime(0,ctx.currentTime,.009);
     timer=setTimeout(()=>ctx.suspend().catch(()=>{}),310);return
   }
   ctx.resume().catch(()=>{});output.gain.setTargetAtTime(1,ctx.currentTime,.012);
   channel=gain(world,1);earlyReturns(channel,world,area);
   foley=effects(channel,noise,samples);
   // Check the player's record before the scheduler queues the first note.
   records.enter(area,bed);
   if(bpm[area]){
     music=track(area,gain(bed,.56),noise,waves,answer,records.band,samples);music.drive(speed)
   }
 }
 document.addEventListener('visibilitychange',sync);
 return {
   records,
   get output(){return output},
   get world(){return world},
   get samples(){return samples},
   get area(){return area},
   get solo(){return area==='lounge'?music?.solo:undefined},
   duck(on){
     if(!bed)return;
     const now=ctx.currentTime;
     bed.gain.setTargetAtTime(on?.32:1,now,on?.031:.24);
     world.gain.setTargetAtTime(on?.61:1,now,on?.028:.173)
   },
   enable(on){
     if(enabled===on)return;
     if(on&&!ctx)init();
     enabled=on;sync()
   },
   change(id,v=null,pan=0,ambience){
     speed=v==null?-1:Math.abs(v);
     if(id!==area){
       const stairs=id==='city'&&(area==='jazz'||area==='lounge'||area==='pressing');
       const flare=area==='orbit'&&id==='moon'&&v!=null;
       const lift=area==='dunes'&&id==='orbit';
       const porch=area==='house'&&id==='dunes';
       const shelf=area==='orbit'&&id==='ice'||area==='ice'&&id==='orbit';
       area=id;sync(stairs||flare||porch||shelf);
       if(lift)foley?.('ignition');
       // The lift motor belongs to the new channel. Closing the street
       // channel used to silence it before the cable took the load.
       if(id==='penthouse'&&ambience===1)foley?.('liftRide',.94)
     }
     else music?.drive(speed);
     if(id==='lounge'||id==='pressing'||id==='penthouse')music?.bearing(pan);
     if((id==='jazz'||id==='lounge'||id==='pressing'||id==='penthouse'||id==='shop')&&ambience!=null)music?.stairs(ambience);
     if(id==='orbit')records.thrust(speed,ambience);
     if(id==='lounge')records.stairs(ambience||0);
     if(id==='city'&&ambience)music?.street(ambience);
     if(id==='dunes'&&ambience)music?.dune(ambience)
   },
   foley(kind,weight,pan){foley?.(kind,weight,pan)},
   collision(hit){
     if(!foley||!enabled||document.hidden)return;
     const k=Math.min(1,hit.speed/20),kind=hit.material;
     const scrape=hit.tangent>hit.speed*1.4;
     if(scrape)foley('scrape',Math.min(1,hit.tangent/19),hit.side);
     foley(kind==='plastic'?'plastic':kind==='metal'?'post':kind==='wall'?'masonry':'bodywork',Math.sqrt(k),hit.side);
     if(k<.2||scrape)return;
     const at=ctx.currentTime;
     underlay.gain.cancelScheduledValues(at);
     underlay.gain.setTargetAtTime(1-.63*k,at,.007);
     underlay.gain.setTargetAtTime(1,at+.08,.085)
   },
   piano(hz){
     if(!channel||!Number.isFinite(hz))return;
     // The pocket keys share the club piano. Keep the hammers audible
     // even if the band recording is still on its way.
     const at=ctx.currentTime,key=Math.round(69+12*Math.log2(hz/440));
     if(area==='pressing'||area==='jazz'){
       if(keys.length&&at-keys.at(-1).at>1.86)keys.length=0;
       if(keys.length===8)keys.shift();
       keys.push({at,key})
     }
     foley?.('escapement',.49);
     const band=session(ctx);
     if(band.ready)return band.play(channel,'piano',key,at,1.24,.29);
     const o=ctx.createOscillator(),g=gain(channel,0);
     o.frequency.value=hz;o.setPeriodicWave(waves.keys);o.connect(g);
     g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.081,at+.009);
     g.gain.exponentialRampToValueAtTime(.0001,at+1.27);o.start(at);o.stop(at+1.29)
   }
 }
}
