import {effects} from './foley.js';
import {crowdRecording} from './crowdRecording.js';
import diners from './music/supper.mp3';

const {cos,sin,abs,hypot,max,min}=Math;
function kitchen(api){
 const output=api.output;
 const ctx=output.context,bus=ctx.createGain(),sources=new Set();
 const clock=()=>ctx.currentTime;
 bus.gain.value=0;bus.connect(output);
 const echo=ctx.createDelay(.25),returning=ctx.createGain();
 echo.delayTime.value=.057;returning.gain.value=.126;
 echo.connect(returning);returning.connect(bus);
 const rate=24000,noise=ctx.createBuffer(1,3*rate,rate),wave=noise.getChannelData(0);
 for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1;
 function start(node,to,at=clock(),stop,offset=0){
   node.connect(to);node.onended=()=>sources.delete(node);sources.add(node);
   node.start(at,offset);
   if(stop)node.stop(stop+.011)
 }
 function channel(x,z){
   const gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
   if(pan){gain.connect(pan);pan.connect(bus)}else gain.connect(bus);
   gain.connect(echo);
   return {gain,play:effects(gain,noise,api.samples),mix(p,yaw,volume){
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
 const stopCrowd=crowdRecording(ctx,diners,17,chorus=>{
   bed(chorus,tables,.981,1226,'lowpass',3.171);
   bed(chorus,tables,1.072,886,'lowpass',16.221);
   bed(chorus,bar,.891,1317,'lowpass',10.369);
   bed(chorus,bar,1.04,742,'lowpass',7.673)
 });

 // Tableware follows the table or the bar as the listener turns.
 const order={sit:'stool',serve:'plate',red:'sauce',lime:'lime',bite:'fruit'};
 function action(name){meal.play(order[name],.74)}
 function sizzle(at,hz){
   const node=ctx.createBufferSource(),gain=ctx.createGain(),f=ctx.createBiquadFilter();
   node.buffer=noise;
   f.type='bandpass';f.frequency.value=hz;f.Q.value=1.37;
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.074,at+.003);
   gain.gain.exponentialRampToValueAtTime(.00001,at+.096);
   f.connect(gain);gain.connect(griddle.gain);start(node,f,at,at+.096,Math.random())
 }
 let glass=0,spit=0;
 function listen(p,yaw,t,quiet,sizzleBoost=0){
   const at=clock();
   bus.gain.setTargetAtTime(quiet?.422:.87,at,.168);
   tables.mix(p,yaw,.38);bar.mix(p,yaw,.362);meal.mix(p,yaw,1);
   griddle.mix(p,yaw,(.026+.004*sin(t*2.36))*(1+.32*sizzleBoost));
   if(t>glass){
     if(sin(t*5)>.1)tables.play('saucers',.46);
     else bar.play('glass',.5);
     glass=t+1.401+abs(sin(t*2.372))*4.513
   }
   if(t>spit){
     sizzle(at,1820+706*sin(spit));
     spit=t+(.069+.524*abs(cos(t*3.663)))*(1-.22*sizzleBoost)
   }
 }
 function stop(){
   stopCrowd();
   bus.gain.setTargetAtTime(0,clock(),.013);
   for(const s of sources)s.stop(clock()+.09);
   sources.clear();setTimeout(()=>bus.disconnect(),147)
 }
 return {listen,action,stop}
}

export function kitchenSound(api){
 let mix;
 function dispose(){mix?.stop();mix=null}
 function listen(p,yaw,t,sizzleBoost=0){
   if(!api.audible||!api.output){dispose();return}
   mix??=kitchen(api);mix.listen(p,yaw,t,api.speaking,sizzleBoost)
 }
 return {listen,dispose,action(name){mix?.action(name)}}
}
