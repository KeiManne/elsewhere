const {max,min,hypot,sin,cos,abs}=Math;

// Keep public transport in the world mix. The same strike reaches both
// banks, but the return from the opposite bank is quieter and later.
function soundscape(output){
 const ctx=output.context,bus=ctx.createGain(),sources=new Set();
 const delay=ctx.createDelay(.5),echo=ctx.createGain();
 const clock=()=>ctx.currentTime;
 bus.gain.value=0;bus.gain.setTargetAtTime(.82,clock(),.12);bus.connect(output);
 delay.delayTime.value=.143;delay.connect(echo);echo.gain.value=.166;echo.connect(bus);
 const rate=16000,noise=ctx.createBuffer(1,3*rate,rate);
 const v=noise.getChannelData(0);
 for(let i=0;i<v.length;i++)v[i]=Math.random()*2-1;
 function start(source,time=clock(),end){
   sources.add(source);source.onended=()=>sources.delete(source);
   source.start(time);if(end)source.stop(end+.02)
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
     env.gain.setValueAtTime(.00001,t);env.gain.linearRampToValueAtTime(max(power,.00001),t+.005);
     env.gain.exponentialRampToValueAtTime(.000009,t+life);
     src.connect(env);env.connect(lens.vol);start(src,t,t+life)
   }
 }
 function doors(car,pan,level){
   const t=clock(),slide=car.open<.5,life=slide?.438:.345;
   const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
   const {vol,pan:from}=channel();
   air.buffer=noise;air.playbackRate.value=slide?.842:.753;
   filter.type='bandpass';filter.Q.value=.862;
   filter.frequency.setValueAtTime(slide?2091:913,t);
   filter.frequency.exponentialRampToValueAtTime(slide?441:1600,t+life);
   if(from)from.pan.value=pan;
   vol.gain.setValueAtTime(.00001,t);
   vol.gain.linearRampToValueAtTime(level*.113,t+.047);
   vol.gain.exponentialRampToValueAtTime(.00001,t+life+.087);
   air.connect(filter);filter.connect(vol);start(air,t,t+life+.088);
   const g=level*(slide?.054:.079);
   partials(pan,t+life,[[173,g,.158,0,65],[322,g*.632,.125,0,214],[491,g*.32,.074,.037],[1112,g*.21,.156,.061]])
 }
 const wind=[stream(211,.59,-.83),stream(277,1.19,.74)],swash=stream(689,1.23);
 const street=stream(136,.913),road=stream(731,1.222),motor=stream(94),screw=stream(61);
 const rail=stream(344,4.88),hum=stream(156),current=stream(1047,9.46);
 const wake=stream(325,1.27),counter=stream(361,1.047),step=stream(118,1.889);
 const at=new Map(),leaves=new Map();
 let next=0,reader=0;
 function frame(p,yaw,cars,trams,boat,time,carriage){
   const rightX=cos(yaw),rightZ=-sin(yaw);
   const dist=o=>hypot(o.x-p.x,o.z-p.z);
   const position=o=>((o.x-p.x)*rightX+(o.z-p.z)*rightZ)/max(3,dist(o));
   // The five modes decay independently. Add a second, softer mallet.
   function bell(car){
     const place={x:car.s*1.654,z:car.z+6.67*car.s},pan=position(place);
     let l=.136/(1+dist(place)*.077);
     if(l<.007)return;
     for(const dt of [0,.263]){
       partials(pan,clock()+dt,[[817.6,.586*l,1.12],[829.1,.383*l,.753],[1289.1,.789*l,.77],[2428,.388*l,.433],[3563,.316*l,.186],[5180,.215*l,.147]]);
       l*=.788
     }
   }
   for(const t of trams){
     if(t.ringing){bell(t);t.ringing=false}
     const state=t.open>0&&t.open<1?t.wait>3?1:-1:0;
     if(state&&leaves.get(t)!==state&&dist(t)<33){
       const source={x:t.s*2.951,z:t.z};
       doors(t,position(source),1/(1+.135*dist(source)))
     }
     leaves.set(t,state)
   }
   if(time<next)return;
   next=time+.046;
   const river=min(1,max(0,(82-abs(p.z))/42)),wash=river*(.76+.24*sin(2.31*time));
   wind[0](.027+.033*river+.009*sin(time*1.247));wind[1](.017+.017*river);
   swash(.034*wash,0,638+wash*721);
   const city=min(1,max(0,(16-p.z)/134));
   const cabin=carriage?1-.68*(1-carriage.open):1;
   street((.029+.059*city)*cabin);
   let car=null,distance=132;
   for(const c of cars){
     const d=dist(c);
     if(c.speed>.14&&d<distance){car=c;distance=d}
   }
   const pan=car?position(car):0;
   const volume=car?cabin*min(1,car.speed*.104)/(1+distance*.194):0;
   const rate=car?car.speed:0;
   road(.176*volume,pan,496+43*rate);motor(.087*volume,pan,58+rate*4.6);
   let nearest=trams[0];
   for(const t of trams)if(abs(t.z-p.z)<abs(nearest.z-p.z))nearest=t;
   const point={x:nearest.s*1.654,z:nearest.z},bearing=position(point),s=nearest.speed;
   const tone=1/(1+.13*max(0,dist(point)-5));
   const inside=carriage===nearest;
   hum(tone*(.006+(inside?.0037:.0057)*s),bearing,78+6.81*s);
   rail(tone*(inside?.014:.031)*s,bearing,inside?124+8*s:205+13*s);
   current(tone*(inside?.0034:.0097)*s,bearing,696+23*s);
   const span=Math.floor(nearest.z/13.44);
   if(at.get(nearest)!==span&&tone>.225&&s>.16){
     const beat=1.423/max(1,s),g=tone*min(.053,s*.0072);
     partials(bearing,clock(),[[143,g,.158,0,75],[228,g*.72,.118,beat,106],[547,g*.24,.088,beat],[74,g*.63,.245,.043,58]])
   }
   at.set(nearest,span);
   const c=max(0,1-hypot(p.x+32,p.z+189)/38);
   counter(.091*c);
   step(.104*c,position({x:-38,z:-185}));
   if(c>.36&&time>reader){
     const p=position({x:-35,z:-187}),g=.047*c;
     partials(p,clock(),[[1115,g,.14],[2230,g*.28,.08],[1394,g*.68,.18,.091]]);
     reader=time+1.514+1.074*(1+cos(time*4.726))
   }
   const f=boat?1/(1+.044*dist(boat)):0;
   wake(.174*f,boat?position(boat):0,461);
   screw(.132*f,boat?position(boat):0,49+.774*sin(time*8))
 }
 function dispose(){
   const t=clock();
   bus.gain.setTargetAtTime(0,t,.023);
   for(const src of sources)src.stop(t+.167);
   sources.clear()
 }
 return {frame,dispose}
}

export function riverSound(api){
 let mix;
 function dispose(){mix?.dispose();mix=null}
 function listen(p,heading,cars,trams,boat,time,carriage){
   if(!api.audible||!api.output){dispose();for(const t of trams)t.ringing=false;return}
   mix??=soundscape(api.output);mix.frame(p,heading,cars,trams,boat,time,carriage)
 }
 return {listen,dispose}
}
