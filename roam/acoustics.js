// A close wall arrives before the opposite one. The room stays put when
// the actor turns. No feedback, no convolution and no return in open sand.
const rooms={
 house:[.011,.023,.093],shop:[.014,.026,.106],fastlane:[.012,.022,.087],
 jazz:[.016,.032,.11],lounge:[.016,.032,.11],pressing:[.016,.032,.11],
 cantina:[.021,.043,.122],liner:[.029,.054,.14],radio:[.018,.036,.096],
 penthouse:[.02,.036,.107],gym:[.023,.051,.13],taqueria:[.013,.022,.089],
 orbit:[.009,.021,.079],city:[.033,.061,.052],melbourne:[.029,.055,.062],nyc:[.024,.047,.071]
};
export function earlyReturns(from,to,place){
 const room=rooms[place];
 if(!room)return;
 const ctx=from.context,wall=ctx.createBiquadFilter();
 wall.type='lowpass';wall.frequency.value=2730;wall.Q.value=.37;
 from.connect(wall);
 for(let i=0;i<2;i++){
   const tap=ctx.createDelay(.08),level=ctx.createGain();
   tap.delayTime.value=room[i];level.gain.value=room[2]*(i?.61:1);
   wall.connect(tap);tap.connect(level);
   if(ctx.createStereoPanner){
     const pan=ctx.createStereoPanner();pan.pan.value=i?.54:-.43;
     level.connect(pan);pan.connect(to)
   }else level.connect(to)
 }
}

// Probe at most 4096 points after decoding. The difference across 1/12 ms
// indicates how much of the line is in the upper mids and sibilants.
export function voiceLevel(buffer){
 const x=buffer.getChannelData(0),lag=Math.max(1,Math.round(buffer.sampleRate/12000));
 const step=Math.ceil(x.length/4096);
 let power=0,edges=0,n=0;
 for(let i=lag;i<x.length;i+=step){
   power+=x[i]*x[i];edges+=(x[i]-x[i-lag])**2;n++
 }
 const gain=Math.max(.59,Math.min(1.46,.064/Math.sqrt(power/(n||1))));
 const shelf=-.7-Math.min(3.2,Math.max(0,edges/(power||1)-.29)*7);
 return {gain,shelf}
}

export function voicePath(source,output,area,origin,radio){
 const ctx=output.context,at=ctx.currentTime,end=at+source.buffer.duration;
 const {gain,shelf}=voiceLevel(source.buffer);
 const bass=ctx.createBiquadFilter(),top=ctx.createBiquadFilter();
 bass.type='highpass';bass.frequency.value=radio?157:58;bass.Q.value=.53;
 top.type='highshelf';top.frequency.value=radio?3630:3260;top.gain.value=radio?shelf-2:shelf;
 const envelope=ctx.createGain(),level=envelope.gain,range=ctx.createGain();
 source.connect(bass);bass.connect(top);top.connect(envelope);envelope.connect(range);
 // Keep the edge fades separate from position updates and interruption.
 level.setValueAtTime(0,at);level.linearRampToValueAtTime(gain,at+.005);
 level.setValueAtTime(gain,end-.018);level.linearRampToValueAtTime(0,end);
 const pan=origin?.pan!=null&&ctx.createStereoPanner?.();
 if(pan){range.connect(pan);pan.pan.value=origin.pan}
 const dry=pan||range;
 dry.connect(output);
 if(!radio)earlyReturns(dry,output,origin?.deck==='fastlane'?'fastlane':area);
 function move(position,distance){
   const now=ctx.currentTime;
   // Some cutaways follow an actor across the hangar. Keep the last
   // word intelligible until dialogue decides the player has walked away.
   const away=Math.min(3.2,Math.max(0,(position.range??distance??0)-1.32));
   const volume=1/(1+.147*away*away);
   if(position===origin)range.gain.value=volume;
   else range.gain.setTargetAtTime(volume,now,.064);
   top.gain.setTargetAtTime(shelf-Math.min(4,away*1.17),now,.074);
   if(pan)pan.pan.setTargetAtTime(position.pan??0,now,.065)
 }
 if(origin)move(origin,0);
 function release(){
   const now=ctx.currentTime;
   range.gain.setTargetAtTime(0,now,.004);
   source.onended=()=>source.disconnect();
   source.stop(now+.028)
 }
 return {move,release}
}
