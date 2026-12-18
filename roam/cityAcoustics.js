// Near-field traffic, moving sources and their first return off the street.
export function cityAcoustics(output){
 const ctx=output.context,bus=ctx.createGain(),sources=new Set();
 const delay=ctx.createDelay(.5),echo=ctx.createGain(),wall=ctx.createBiquadFilter();
 const clock=()=>ctx.currentTime;
 bus.gain.value=0;bus.gain.setTargetAtTime(.82,clock(),.12);bus.connect(output);
 wall.type='lowpass';wall.frequency.value=3240;wall.Q.value=.48;
 delay.delayTime.value=.143;delay.connect(wall);wall.connect(echo);echo.gain.value=.166;echo.connect(bus);
 const rate=24000,noise=ctx.createBuffer(1,3*rate,rate);
 const v=noise.getChannelData(0);
 for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
 function start(source,time=clock(),end,offset=0){
   sources.add(source);source.onended=()=>sources.delete(source);
   if(offset)source.start(time,offset);else source.start(time);
   if(end)source.stop(end+.02)
 }
 function channel(){
   const pan=ctx.createStereoPanner?.(),vol=ctx.createGain();
   if(pan){vol.connect(pan);pan.connect(bus)}else vol.connect(bus);
   vol.gain.value=0;
   return {vol,pan}
 }
 function stream(hz,q=0,stereo=0){
   const {vol,pan}=channel(),wave=q?ctx.createBiquadFilter():ctx.createOscillator();
   if(q){
     const loop=ctx.createBufferSource();loop.buffer=noise;loop.loop=true;
     loop.playbackRate.value=.684+Math.random()*.414;
     wave.type='bandpass';wave.Q.value=q;loop.connect(wave);start(loop)
   }else{wave.type='triangle';start(wave)}
   wave.frequency.value=hz;wave.connect(vol);
   if(pan)pan.pan.value=stereo;
   return (power,bearing,freq)=>{
     const at=clock();vol.gain.setTargetAtTime(power,at,.077);
     if(pan&&bearing!=null)pan.pan.setTargetAtTime(bearing,at,.069);
     if(freq)wave.frequency.setTargetAtTime(freq,at,.056)
   }
 }
 function partials(pan,at,modes){
   const lens=channel();
   lens.vol.gain.value=1;lens.vol.connect(delay);
   if(lens.pan)lens.pan.pan.value=pan;
   for(const [frequency,power,life,shift=0,end=frequency] of modes){
     const src=ctx.createOscillator(),env=ctx.createGain();
     const t=at+shift;
     src.frequency.setValueAtTime(frequency,t);src.frequency.exponentialRampToValueAtTime(end,t+life);
     env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(Math.max(power,.00001),t+.005);
     env.gain.exponentialRampToValueAtTime(.000009,t+life);
     src.connect(env);env.connect(lens.vol);start(src,t,t+life)
   }
 }
 // Long returns from the opposite footpath, short and dull in an alley.
 function enclosure(depth){
   const at=clock();
   delay.delayTime.setTargetAtTime(.143-.114*depth,at,.25);
   wall.frequency.setTargetAtTime(3240-1840*depth,at,.15);
   echo.gain.setTargetAtTime(.166+.17*depth,at,.18)
 }
 function dispose(){
   const t=clock();
   bus.gain.setTargetAtTime(0,t,.023);
   for(const src of sources)src.stop(t+.167);
   sources.clear()
 }
 return {clock,channel,stream,partials,enclosure,dispose,start,noise,ctx}
}
