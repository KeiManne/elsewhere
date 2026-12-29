// Build one loop for the grandstand. Stagger the vowels and the two
// sides of each handclap so a pass never sounds like a single whistle.
function* grandstand(ctx){
 const rate=16000,n=rate*4,buffer=ctx.createBuffer(2,n,rate);
 let seed=410;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let c=0;c<2;c++){
   const a=buffer.getChannelData(c);
   for(let j=0;j<42;j++){
     if(j&&j%3===0)yield;
     const start=Math.floor(n*random()),len=Math.floor(rate*(.28+.81*random()));
     const hz=162+random()*292,level=(.012+.023*random())*(c?.65:1);
     let phase=0;
     for(let i=0;i<len;i++){
       const u=i/len,env=4*u*(1-u);
       phase+=6.283185*hz/rate*(1+.34*env-.19*u+.052*random());
       const wave=Math.sin(phase);
       a[(start+i)%n]+=level*env*(wave+.47*Math.sin(phase*2)+.29*Math.sin(phase*3))
     }
   }
   for(let j=0;j<273;j++){
     if(j%32===0)yield;
     const start=Math.floor(n*random()),level=.03+.17*random();
     let old=0;
     for(let i=0;i<720;i++){
       const sample=random()*2-1;
       a[(start+i)%n]+=level*(sample-.52*old)*Math.exp(-i/108);
       old=sample
     }
   }
 }
 return buffer
}

// The shared mixer owns music and engine idle. This layer follows the
// nearest rival, the tyres and the surfaces along the course.
export function circuitSound(api){
 let mix,stands,preparing;
 // If the crowd recording is unavailable, rebuild the old background
 // murmur in small slices. Neither path holds up an immediate start.
 function warm(){
   if(stands||!api.audible||!api.output)return;
   if(api.samples&&!api.samples.missing('grid'))return;
   preparing??=grandstand(api.output.context);
   const step=preparing.next();
   if(step.done){stands=step.value;preparing=null}
 }
 function start(output){
   const ctx=output.context,bus=ctx.createGain(),now=ctx.currentTime;
   bus.gain.value=0;bus.connect(output);
   // The two returns come from the cars and tyres themselves. The shorter
   // route moves to the outside ear as the driver runs close to a wall.
   const track=ctx.createGain(),returnLevel=ctx.createGain();
   track.connect(bus);returnLevel.gain.value=0;track.connect(returnLevel);
   const walls=[-1,1].map(side=>{
     const tap=ctx.createDelay(.17),tone=ctx.createBiquadFilter();
     tap.delayTime.value=16.6/343;tone.type='lowpass';tone.frequency.value=2150;
     returnLevel.connect(tap);tap.connect(tone);
     if(ctx.createStereoPanner){
       const pan=ctx.createStereoPanner();pan.pan.value=.76*side;tone.connect(pan);pan.connect(bus)
     }else tone.connect(bus);
     return tap.delayTime
   });
   const source=ctx.createBufferSource(),fans=ctx.createBufferSource(),applause=ctx.createGain();
   const bed=ctx.createBuffer(1,48000,24000);
   const data=bed.getChannelData(0);
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
   source.buffer=bed;source.loop=true;
   fans.loop=true;
   applause.gain.value=0;fans.connect(applause);applause.connect(bus);
   const crowdBed=api.samples?.loop('crowd',applause,.46,3840);
   const exhaust=ctx.createGain();exhaust.gain.value=0;exhaust.connect(track);
   const engine=api.samples?.loop('rpm',exhaust,1,2760);
   // The nearest rival passes the listener independently of our throttle.
   const rivalMotor=ctx.createGain(),side=ctx.createStereoPanner?.();
   rivalMotor.gain.value=0;rivalMotor.connect(side||track);side?.connect(track);
   const passing=api.samples?.loop('engine',rivalMotor,1,1930);
   const live=[source];
   function voice(q,pan){
     const gain=ctx.createGain(),pitch=q?ctx.createBiquadFilter():ctx.createOscillator();
     if(q){pitch.type='bandpass';pitch.Q.value=q;source.connect(pitch)}
     else {pitch.type='triangle';live.push(pitch)}
     pitch.connect(gain);gain.gain.value=0;
     let stereo;
     if(pan!==undefined&&ctx.createStereoPanner){
       stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo);stereo.connect(track)
     }else gain.connect(track);
     return (at,hz,level,side)=>{
       pitch.frequency.setTargetAtTime(hz,at,.055);
       gain.gain.setTargetAtTime(level,at,.043);
       if(stereo&&side!==undefined)stereo.pan.setTargetAtTime(side,at,.061)
     }
   }
   const wind=voice(.69),tyres=voice(3.28),crowd=voice(1.5,-.61);
   const spray=voice(.81),wake=voice(1.37,0),motor=voice(0),pack=voice(0,0);
   for(const n of live)n.start(now);
   let next=now;
   return {
     horn(){api.foley('raceHorn',.83)},
     ferryHorn(strength=.36,pan=-.35){api.foley('ferry',strength,pan)},
     drive({v,skid,tunnel,stand,air,rev,boost,wet,bike,me,field,draftCharge=0,shoulder=0,finalLap=false}){
       const at=ctx.currentTime;
       if(stands&&!fans.buffer&&(!api.samples||api.samples.missing('grid'))){
         fans.buffer=stands;fans.start(at);live.push(fans)
       }
       if(at<next)return;
       next=at+.024;
       // No simulation ticks while the map is open. Let the sound decay.
       bus.gain.cancelScheduledValues(at);
       bus.gain.setTargetAtTime(1,at,.021);
       bus.gain.setTargetAtTime(0,at+.11,.052);
       wind(at,325+v*14+draftCharge*260,.088*(v/49)**2+.041*air+.042*boost+.056*draftCharge);
       tyres(at,826+7*v+82*skid+180*shoulder,(.24*skid+.11*shoulder*Math.min(1,v/28))*(1-.53*wet));
       spray(at,2190+12*v,.131*wet*Math.min(1,v/40)*(1-air));
       const crowdEnergy=finalLap?1.35:1;
       crowd(at,506+103*stand+(finalLap?64*stand:0),.15*stand*crowdEnergy);
       applause.gain.setTargetAtTime(.54*stand*crowdEnergy,at,.081);
       const rpm=bike?133+5.47*v:81+2.34*v;
       engine?.rate((bike?.93:.69)+.014*v+.18*rev+.16*boost);
       exhaust.gain.setTargetAtTime(.069+.13*v/49+.091*rev+.047*boost,at,.045);
       motor(at,rpm+rev*72+boost*35,.005+.008*v/49+.007*rev+.006*air);
       returnLevel.gain.setTargetAtTime(.41*tunnel,at,.051);
       walls[0].setTargetAtTime((8.3+me.x)*2/343,at,.075);
       walls[1].setTargetAtTime((8.3-me.x)*2/343,at,.075);
       let rival=null,near=16;
       if(field)for(let i=0;i<field.length;i++){
         const r=field[i];
         if(r===me)continue;
         const dist=Math.hypot(me.s-r.s,me.x-r.x);
         if(dist<near){near=dist;rival=r}
       }
       const tail=rival?.spray&&rival.s>=me.s?rival.spray*(1-near/16):0;
       wake(at,1650+21*v,.095*tail,tail?Math.max(-1,Math.min(1,(rival.x-me.x)*.32)):0);
       if(rival){
         const shift=Math.max(-34,Math.min(34,(rival.speed-v)*Math.sign(me.s-rival.s)));
         const hz=(rival.bike?121:76)+3.15*rival.speed+shift;
         const pan=Math.max(-1,Math.min(1,(rival.x-me.x)*.28));
         passing?.rate(.57+hz*.005);
         side?.pan.setTargetAtTime(pan,at,.061);
         rivalMotor.gain.setTargetAtTime(.146*(1-near/16),at,.043);
         pack(at,hz,.013*(1-near/16),pan)
       }else{
         rivalMotor.gain.setTargetAtTime(0,at,.043);pack(at,120,0)
       }
     },
     stop(){
       const at=ctx.currentTime;
       bus.gain.cancelScheduledValues(at);
       bus.gain.setTargetAtTime(0,at,.012);
       source.onended=()=>bus.disconnect();
       crowdBed?.stop(at+.09);engine?.stop(at+.09);passing?.stop(at+.09);
       for(const n of live)n.stop(at+.09)
     }
   }
 }
 function stop(){mix?.stop();mix=null}
 function drive(state){
   if(!api.audible||!api.output){stop();return}
   mix??=start(api.output);mix.drive(state)
 }
 return {drive,stop,warm,horn(){mix?.horn()},ferryHorn(strength,pan){mix?.ferryHorn(strength,pan)}}
}
