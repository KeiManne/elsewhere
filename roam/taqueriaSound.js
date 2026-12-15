import diners from './music/supper.mp3';

const {cos,sin,abs,hypot,max,min}=Math;
function kitchen(output){
 const ctx=output.context,bus=ctx.createGain(),sources=new Set();
 const request=new AbortController(),clock=()=>ctx.currentTime;
 bus.gain.value=0;bus.connect(output);
 const echo=ctx.createDelay(.25),returning=ctx.createGain();
 echo.delayTime.value=.057;returning.gain.value=.126;
 echo.connect(returning);returning.connect(bus);
 const rate=24000,noise=ctx.createBuffer(1,3*rate,rate),wave=noise.getChannelData(0);
 for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1;
 function start(node,to,at=clock(),stop,offset=0){
   node.connect(to);node.onended=()=>sources.delete(node);sources.add(node);
   if(node.buffer)node.start(at,offset);else node.start(at);
   if(stop)node.stop(stop+.011)
 }
 function channel(x,z){
   const gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
   if(pan){gain.connect(pan);pan.connect(bus)}else gain.connect(bus);
   gain.connect(echo);
   return {gain,mix(p,yaw,volume){
     const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
     gain.gain.setTargetAtTime(volume/(1+.117*d*d),clock(),.086);
     pan?.pan.setTargetAtTime(.876*(dx*cos(yaw)-dz*sin(yaw))/max(.992,d),clock(),.092)
   }}
 }
 const griddle=channel(1.103,-7.618),bar=channel(-3.201,-5.429),tables=channel(4.22,-4.511),meal=channel(-.789,-5.126);
 function bed(buffer,out,rate,hz,type='lowpass',offset){
   const loop=ctx.createBufferSource(),f=ctx.createBiquadFilter();
   loop.loop=true;loop.buffer=buffer;loop.playbackRate.value=rate;
   f.type=type;f.frequency.value=hz;f.connect(out.gain);
   start(loop,f,clock(),null,offset)
 }
 bed(noise,griddle,.946,4320,'bandpass');
 bed(noise,griddle,.721,495);
 const timer=setTimeout(()=>request.abort(),9000);
 fetch(diners,{signal:request.signal}).then(async response=>{
   if(!response.ok)return;
   const chorus=await ctx.decodeAudioData(await response.arrayBuffer());
   if(request.signal.aborted||chorus.duration<17)return;
   bed(chorus,tables,.981,1226,'lowpass',3.171);
   bed(chorus,tables,1.072,886,'lowpass',16.221);
   bed(chorus,bar,.891,1317,'lowpass',10.369);
   bed(chorus,bar,1.04,742,'lowpass',7.673)
 }).catch(()=>{}).finally(()=>clearTimeout(timer));

 function tone(out,time,hz,vol,length,broad=false){
   const node=broad?ctx.createBufferSource():ctx.createOscillator();
   const gain=ctx.createGain(),envelope=gain.gain;
   envelope.setValueAtTime(.00001,time);
   envelope.exponentialRampToValueAtTime(vol,time+.003);
   envelope.exponentialRampToValueAtTime(.00001,time+length);
   gain.connect(out.gain);
   if(broad){
     node.buffer=noise;
     const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=hz;f.Q.value=1.941;f.connect(gain);
     start(node,f,time,time+length,Math.random())
   }else{
     node.frequency.value=hz;start(node,gain,time,time+length)
   }
 }
 function clink(out,hz,at,amp){
   tone(out,at,hz,.46*amp,.237);tone(out,at,2.124*hz,.11*amp,.183);
   tone(out,at+.012,1.396*hz,.27*amp,.295);
   tone(out,at,1738,amp,.043,true)
 }
 function action(name){
   const at=clock();
   switch(name){
     case 'sit':
       tone(meal,at,303,.119,.379,true);tone(meal,at+.19,118,.028,.268);break;
     case 'serve':
       tone(meal,at,697,.14,.236,true);clink(meal,1271,at+.098,.128);tone(meal,at+.112,246,.059,.173);break;
     case 'red':
       clink(meal,2123,at,.079);clink(meal,2526,at+.458,.041);break;
     case 'lime':
       for(let i=0;i<15;i++)tone(meal,at+i*.026,957+1533*Math.random(),.028,.071,true);
       break;
     case 'bite':
       for(let i=0;i<18;i++)tone(meal,at+.018*i,681+Math.random()*3202,.126*(1-i/19),.079,true);
       tone(meal,at+.482,730,.035,.143,true)
   }
 }
 let glass=0,spit=0;
 function listen(p,yaw,t,quiet){
   const at=clock();
   bus.gain.setTargetAtTime(quiet?.422:.87,at,.168);
   tables.mix(p,yaw,.38);bar.mix(p,yaw,.362);meal.mix(p,yaw,1);
   griddle.mix(p,yaw,.026+.004*sin(t*2.36));
   if(t>glass){
     clink(sin(t*5)>.1?tables:bar,1256+abs(cos(t*23))*1473,at,.058);
     glass=t+1.401+abs(sin(t*2.372))*4.513
   }
   if(t>spit){
     tone(griddle,at,2341+1054*sin(spit),.09,.096,true);
     spit=t+.069+.524*abs(cos(t*3.663))
   }
 }
 function stop(){
   request.abort();clearTimeout(timer);
   bus.gain.setTargetAtTime(0,clock(),.013);
   for(const s of sources)s.stop(clock()+.09);
   sources.clear();setTimeout(()=>bus.disconnect(),147)
 }
 return {listen,action,stop}
}

export function kitchenSound(api){
 let mix;
 function dispose(){mix?.stop();mix=null}
 function listen(p,yaw,t){
   if(!api.audible||!api.output){dispose();return}
   mix??=kitchen(api.output);mix.listen(p,yaw,t,api.speaking)
 }
 return {listen,dispose,action(name){mix?.action(name)}}
}
