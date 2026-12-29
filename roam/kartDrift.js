// Distances are along the road spline. Steering controls the rate of
// travel across it, so countersteering must not flip the sign of the arc.
const {abs,min,max,sign,sin,PI}=Math;
export const hopTime=.26;
export const tierThresholds=[0,.32,.77,1.27];
export const maxCharge=1.6;
export const tier=q=>q>=1.27?3:q>=.77?2:q>=.32?1:0;
export const turboSeconds=[0,.86,1.39,2.04];
export const turboColour=[0,0x49caff,0xff9828,0xff64df];
export const turboCoreColour=[0xfff7dc,0xc8f4ff,0xffe6a3,0xffc7f7];
export const turboName=['','Mini-Turbo','Super Mini-Turbo','Ultra Mini-Turbo'];
export const turboFovPunch=[0,2.4,3.8,5.4];
export const backfireDuration=.3;

export function tierProgress(q){
 const c=max(0,min(maxCharge,q));
 const lvl=tier(c);
 if(lvl>=3)return min(1,(c-1.27)/(maxCharge-1.27));
 const lo=tierThresholds[lvl],hi=tierThresholds[lvl+1];
 return max(0,min(1,(c-lo)/(hi-lo)))
}

// Pure visual and kinetic parameters for wheel sparks, exhaust backfire,
// and dynamic FOV release punch across Blue MT -> Orange SMT -> Magenta UMT.
export function sparkSpec(charge,side,releaseTier=0,releaseAge=1,out=null){
 const level=tier(charge);
 const progress=tierProgress(charge);
 const activeRelease=releaseTier>0&&releaseAge>=0&&releaseAge<backfireDuration;
 const bfU=activeRelease?releaseAge/backfireDuration:1;
 const backfire=activeRelease?(1-bfU)*(1-bfU)*(.62+.18*releaseTier):0;
 const fovPunch=activeRelease?turboFovPunch[releaseTier]*sin(PI*min(1,bfU/.28*.5))*(1-bfU*.85):0;
 const colour=level?turboColour[level]:activeRelease?turboColour[releaseTier]:0xffe49e;
 const coreColour=level?turboCoreColour[level]:activeRelease?turboCoreColour[releaseTier]:0xfff8e2;
 const intensity=level?.72+.34*level+.22*progress:charge>.08?.36+.34*progress:0;
 const size=.022+.0075*level+.004*progress;
 const length=.22+.085*level+.05*progress;
 const spread=.34+.13*level+.07*progress;
 const count=level?24+level*8:charge>.08?16:0;
 const res=out||{};
 res.level=level;res.progress=progress;res.side=side||0;
 res.colour=colour;res.coreColour=coreColour;
 res.intensity=intensity;res.size=size;res.length=length;res.spread=spread;res.count=count;
 res.backfire=backfire;res.fovPunch=fovPunch;
 return res
}

// Deterministic slipstream build -> snap -> active boost state machine.
export function slipstreamState(){
 return {slip:0,draft:0,snap:0}
}
export function slipstreamStep(state,dt,drafting,blocked,suppressSnap=false){
 state.draft=max(0,state.draft-dt);
 state.snap=max(0,state.snap-dt);
 if(blocked){
   state.slip=0;
   return ''
 }
 state.slip=max(0,min(1.53,state.slip+dt*(drafting?1:-1.39)));
 if(!state.draft&&!suppressSnap&&state.slip>.74){
   state.draft=1.22;state.snap=.42;state.slip=0;
   return 'snap'
 }
 return state.draft>0?'active':state.slip>.26?'charging':''
}
export function slipstreamVisuals(state,out=null){
 const charge=min(1,state.slip/.74);
 const active=state.draft>0?min(1,state.draft/.35):0;
 const snap=state.snap>0?state.snap/.42:0;
 const res=out||{};
 res.visible=charge>.1||active>0||snap>0;
 res.charge=charge;
 res.active=active;
 res.snap=snap;
 res.intensity=max(charge*.85,active,snap);
 res.tight=.25+.75*charge;
 res.colour=active>0||snap>0?0x5ef6ff:charge>.65?0xa4f4ff:0xe8fbff;
 return res
}

// Countdown start-boost timing window evaluator (3 beats of 0.54 s).
// Beat 1 (countdown <= 0.54 s) is the golden amber rev-sweet-spot window.
export function startBoostGrade(countdown){
 if(countdown<=0)return null;
 if(countdown<=.34)return {grade:'perfect',speed:25,boost:1.24,kick:1.25,label:'Perfect launch!'};
 if(countdown<=.54)return {grade:'good',speed:21,boost:.84,kick:1,label:'Good launch!'};
 if(countdown<=1.08)return {grade:'early',speed:0,boost:0,kick:0,label:'Wait for 1'};
 return null
}

export function revSweetSpot(countdown,primed,grade='',out=null){
 const res=out||{};
 const progress=countdown>0?max(0,min(1,1-countdown/1.62)):1;
 const inWindow=countdown>0&&countdown<=.54;
 const peak=inWindow?1-abs(countdown-.19)/.35:0;
 res.active=countdown>0;
 res.progress=progress;
 res.inWindow=inWindow;
 res.primed=!!primed;
 res.perfect=primed&&grade==='perfect';
 res.glow=primed?1:inWindow?.55+.45*max(0,peak):progress*.28;
 res.colour=primed?(grade==='perfect'?0x5effcb:0xffdd42):inWindow?0xffb824:0xff7426;
 return res
}

export function driftArc(side,steer,bike){
 const depth=max(-1,min(1,side*steer)),neutral=bike?.35:.27;
 return side*(neutral+depth*(depth<0?neutral-.025:bike?.65:.67))
}

export function kartDrift(){
 const d={side:0,charge:0,hop:0,pressed:false,step,cancel,rail};
 let down=false,coast=0;
 // Keep the button latch through a collision. A held button must not
 // generate another hop on the next tick or on landing.
 function cancel(){
   d.side=d.charge=d.hop=coast=0;d.pressed=false
 }
 function rail(severity){
   if(severity>.41)cancel();
   else d.charge*=1-.77*severity;
   return severity>.41
 }
 function step(dt,input,bend,blocked){
   const press=d.pressed||input.jump&&!down;
   down=input.jump;d.pressed=false;
   coast=input.z>.05||!d.side?0:coast+dt;
   if(blocked||input.cancelJump||input.z<-.05||coast>.24){cancel();return 0}
   d.hop=max(0,d.hop-dt);
   if(press)d.hop=hopTime;
   if(!down){
     // Coasting is a valid release. Braking, spinning or flying isn't.
     const reward=tier(d.charge);
     d.side=d.charge=0;
     return reward
   }
   if(!d.side&&d.hop>0&&abs(input.x)>.14)d.side=sign(input.x);
   if(d.side&&d.hop<=.15){
     const inside=max(0,min(1,input.x*d.side));
     const corner=max(0,min(1,bend*d.side*34));
     d.charge=min(maxCharge,d.charge+dt*(.42+.46*inside+.53*corner))
   }
   return 0
 }
 return d
}
