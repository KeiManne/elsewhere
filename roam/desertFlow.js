// Crest-jump launch, mid-air banking and downhill slip-face carry for the sand skiff.
// Pure helpers keep the riding feel deterministic across frame rates and easy to test.
const {abs,exp,max,min}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));

export function createFlow(){
 return {
   airTime:0,
   peakAlt:0,
   launchSpeed:0,
   airBank:0,
   airView:0,
   carry:0,
   justLaunched:false
 }
}

export function resetFlow(state){
 state.airTime=state.peakAlt=state.launchSpeed=state.airBank=state.airView=state.carry=0;
 state.justLaunched=false;
 return state
}

// Detect a genuine dune crest where the flight path clears the next two metres.
// Returns launch vertical velocity (> 0) or 0 when the skiff stays grounded.
export function crestLaunch({pace,rise,climb,floorY,crestAheadY,ahead,dt,boost=false}){
 const speed=abs(pace);
 if(dt<=0||speed<=10.5||rise<=.55)return 0;
 const dropRate=boost?36:44;
 if(rise-climb<=dropRate*dt)return 0;
 const gain=boost?1.12:1.02;
 const velocity=min(boost?9.2:7.6,rise*gain);
 const clearance=floorY+(velocity-12*ahead)*ahead-crestAheadY;
 if(clearance<=.026)return 0;
 const pop=boost?clamp((speed-16)/10,0,1)*.65:0;
 return max(0,min(9.6,velocity-.16+pop))
}

// Update airborne telemetry and smooth mid-air bank + camera breath.
export function stepAir(state,{alt,v,turn,pace,dt,reduced=false}){
 const follow=k=>dt>0?1-exp(-dt*k):1;
 const airborne=alt>.04||v>.2;
 if(airborne){
   state.airTime+=dt;
   if(alt>state.peakAlt)state.peakAlt=alt;
   const steerLimit=min(1,max(.35,abs(pace)/20));
   const targetBank=reduced?0:clamp(-turn*.42*steerLimit,-.42,.42);
   state.airBank+=(targetBank-state.airBank)*follow(9.5);
   const targetView=reduced?0:clamp((state.airTime-.12)/.75,0,1)*clamp(alt/2.6,.18,1);
   state.airView+=(targetView-state.airView)*follow(6.2)
 }else{
   state.airBank*=exp(-dt*11);
   state.airView*=exp(-dt*7.5)
 }
 if(state.carry>0){
   state.carry=max(0,state.carry-dt*(abs(pace)>16?3.6:6.2))
 }
 state.justLaunched=false;
 return state
}

// Score touchdown against the slope under the skiff.
// Catching a steep downhill slip face converts airtime into forward flow carry.
export function landingFlow(state,{pace,v,climb,boost=false}){
 const airTime=state.airTime,peakAlt=state.peakAlt;
 const impact=climb-v;
 const rawHit=clamp((impact-2.5)/9.2,0,1);
 const forward=pace>7.5;
 // A clean downhill catch needs real airtime, forward travel and a descending slope
 // whose drop rate closely matches the skiff's descent.
 const downhill=forward&&airTime>.18&&peakAlt>.35&&climb<-1.35&&impact<6.4;
 const match=downhill?clamp(1-max(0,impact-1.1)/5.3,0,1)*clamp((-climb-1.2)/5.2,0,1):0;
 const clean=match>.28;
 const carryGain=clean?clamp((1.8+min(2.6,airTime*2.1)+min(1.5,peakAlt*.42))*match*(boost?1.18:1),0,5.6):0;
 const hit=clean?rawHit*(1-.46*match):rawHit;
 const sinkImpulse=hit*(clean?2.9:4.35);
 const burst=max(hit,clean?.34+.42*match:0);
 const nextPace=clean?min(31.5,pace+carryGain):pace;
 if(clean)state.carry=max(state.carry,carryGain);
 state.airTime=0;
 state.peakAlt=0;
 state.launchSpeed=0;
 return {hit,clean,match,carryGain,nextPace,sinkImpulse,burst,airTime,peakAlt}
}

// Effective top forward speed including decaying dune-surf flow carry.
export function targetSkiffSpeed(state,z,grade,boost){
 if(z>0){
   const base=z*(boost?26:14)*(1-.38*grade);
   return base+state.carry*(boost?1:.55)
 }
 return z*7
}
