import {alleyFloor} from './tramStreets.js';
import {cityAcoustics} from './cityAcoustics.js';
const {max,min,hypot,sin,cos,abs}=Math;

// Keep public transport in the world mix. The same strike reaches both
// banks, but the return from the opposite bank is quieter and later.
function soundscape(api){
 const {stream,impact,enclosure,dispose}=cityAcoustics(api.output,api.samples);
 function doors(car,pan,level){
   const opening=car.open<.5;
   impact('releaseAir',.72*level,pan);
   impact('railDoor',level*(opening?.58:.83),pan,opening?.438:.345)
 }
 const wind=[stream(211,.59,-.83),stream(277,1.19,.74)],swash=stream(689,1.23,0,'wash');
 const street=stream(136,.913),road=stream(731,1.222),motor=stream(94,0,0,'engine'),screw=stream(61);
 const rail=stream(344,4.88),hum=stream(156),current=stream(1047,9.46);
 const wake=stream(325,1.27),counter=stream(361,1.047),step=stream(118,1.889);
 const leaves=new Map();
 let next=0,reader=0;
 function frame(p,yaw,cars,trams,boat,time,carriage){
   const rightX=cos(yaw),rightZ=-sin(yaw);
   const dist=o=>hypot(o.x-p.x,o.z-p.z);
   const position=o=>((o.x-p.x)*rightX+(o.z-p.z)*rightZ)/max(3,dist(o));
   function bell(car){
     const place={x:car.s*1.654,z:car.z+6.67*car.s};
     const level=1/(1+dist(place)*.077);
     if(level>.052)impact('tramBell',level,position(place))
   }
   for(const t of trams){
     if(t.ringing){bell(t);t.ringing=false}
     const state=t.open>0&&t.open<1?(t.wait>3||t.hold>.77)?1:-1:0;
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
   const lane=alleyFloor(p.x,p.z)?min(1,max(0,(-799-p.z)/7)):0;
   enclosure(lane);
   const cabin=carriage?1-.68*(1-carriage.open):1-.67*lane;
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
   for(const tram of trams){
     if(tram.strike==null)continue;
     const axle={x:tram.x,z:tram.strike};
     const weight=min(1,tram.speed*.141)/(1+.176*max(0,dist(axle)-3));
     if(weight<.098)continue;
     impact('railJoint',weight*(carriage===tram?.49:.67),position(axle))
   }
   const c=max(0,1-hypot(p.x+32,p.z+189)/38);
   counter(.091*c);
   step(.104*c,position({x:-38,z:-185}));
   if(c>.36&&time>reader){
     api.foley('latch',.36*c,position({x:-35,z:-187}));
     reader=time+1.514+1.074*(1+cos(time*4.726))
   }
   const f=boat?1/(1+.044*dist(boat)):0;
   wake(.174*f,boat?position(boat):0,461);
   screw(.132*f,boat?position(boat):0,49+.774*sin(time*8))
 }
 return {frame,dispose}
}

export function riverSound(api){
 let mix;
 function dispose(){mix?.dispose();mix=null}
 function listen(p,heading,cars,trams,boat,time,carriage){
   if(!api.audible||!api.output){dispose();for(const t of trams)t.ringing=false;return}
   mix??=soundscape(api);mix.frame(p,heading,cars,trams,boat,time,carriage)
 }
 return {listen,dispose}
}
