// The motor and music belong to the shared mixer. Limit this layer to sounds
// that vary continuously with the course, the throttle and tyre contact.
export function circuitSound(api){
 let mix;
 function start(output){
   const ctx=output.context,bus=ctx.createGain(),now=ctx.currentTime;
   bus.gain.value=0;bus.connect(output);
   const source=ctx.createBufferSource(),motor=ctx.createOscillator();
   const bed=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
   const data=bed.getChannelData(0);
   for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
   source.buffer=bed;source.loop=true;
   function voice(q,pan=0){
     const gain=ctx.createGain(),pitch=q?ctx.createBiquadFilter():motor;
     if(q){pitch.type='bandpass';pitch.Q.value=q;source.connect(pitch)}
     pitch.connect(gain);gain.gain.value=0;
     if(pan&&ctx.createStereoPanner){
       const p=ctx.createStereoPanner();p.pan.value=pan;gain.connect(p);p.connect(bus)
     }else gain.connect(bus);
     return (at,hz,level)=>{
       pitch.frequency.setTargetAtTime(hz,at,.055);
       gain.gain.setTargetAtTime(level,at,.043)
     }
   }
   const wind=voice(.69),tyres=voice(5.3),crowd=voice(1.5,-.61),echo=voice(0);
   motor.type='triangle';motor.start(now);source.start(now);
   let next=now;
   return {
     drive(v,skid,tunnel,stand,air,rev,boost){
       const at=ctx.currentTime;
       if(at<next)return;
       next=at+.024;
       // No simulation ticks while the map is open. Let the sound decay.
       bus.gain.cancelScheduledValues(at);
       bus.gain.setTargetAtTime(1,at,.021);
       bus.gain.setTargetAtTime(0,at+.11,.052);
       wind(at,325+v*14,.111*(v/49)**2+.057*air+.042*boost);
       tyres(at,826+7*v+82*skid,.27*skid);
       crowd(at,506+103*stand,.225*stand);
       echo(at,141+6.09*v+rev*99,.018*tunnel+.011*rev)
     },
     stop(){
       const at=ctx.currentTime;
       bus.gain.cancelScheduledValues(at);
       bus.gain.setTargetAtTime(0,at,.012);
       source.onended=()=>bus.disconnect();
       motor.stop(at+.09);source.stop(at+.09)
     }
   }
 }
 function stop(){mix?.stop();mix=null}
 function drive(v,skid,tunnel,stand,air,rev,boost){
   if(!api.audible||!api.output){stop();return}
   mix??=start(api.output);mix.drive(v,skid,tunnel,stand,air,rev,boost)
 }
 return {drive,stop}
}
