import conversations from './voices/conversations.json' with {type:'json'};
import cues from './voices/counter.json' with {type:'json'};
import kitchen from './voices/supper.json' with {type:'json'};
import checkout from './voices/checkout.json' with {type:'json'};

// Centiseconds in each take, including the two breaths in the greeting.
// Jaw travel, rounded lips, exposed incisors, pressure at the lower lip.
// A negative last value lifts the tongue just behind the front teeth.
const shapes={
 X:[0,0,0,0], A:[0,-.08,0,1], B:[.278,-.42,.76,0],
 C:[.726,-.23,.59,0], D:[.96,.042,.61,0], E:[.639,.585,.34,0],
 F:[.349,1,.096,0], G:[.23,-.13,.93,.68], H:[.704,-.133,.65,-1]
};

// Resolve a single line on demand. Reading time from the voice also works
// when a player mutes halfway through or the recording starts late.
export function enunciate(){
 let line,track=[];
 return (text,time,missing=shapes.X)=>{
   if(time<0)return shapes.X;
   if(line!==text){
     line=text;
     track=Array.from((cues[text]||kitchen[text]||checkout[text]||conversations[text]||'').matchAll(/(\d+)([A-HX])/g),m=>[Number(m[1]),shapes[m[2]]])
   }
   if(!track.length)return missing;
   for(let k=track.length-1;k>=0;k--)if(track[k][0]<=time*100+2.7)return track[k][1];
   return shapes.X
 }
}

// Follow the take for consonants, the level of the recording for emphasis.
// Keep the damping state apart from the pose reset in the walk cycle.
export function performance(pose,lips){
 const take=enunciate(),other=[0,0,.55,0],ease=lips.clone();
 let open=0;
 return (dt,text,time,volume,lift=0,gaze=0,smile=0,blink)=>{
   other[0]=volume;
   const [jaw,round,teeth,press]=take(text,time,other);
   const voice=Math.min(1,volume*4.4);
   const travel=jaw*(.204+.367*voice+.429*volume);
   const k=1-Math.exp(-dt*39);
   open+=(travel-open)*(1-Math.exp(-dt*(press===1?89:39)));
   ease.x+=(round*(.46+.54*voice)-ease.x)*k;
   ease.y+=(teeth-ease.y)*k;
   ease.z+=(press-ease.z)*k;
   ease.w+=(smile-ease.w)*(1-Math.exp(-dt*9));
   lips.copy(ease);
   pose(open,lift,gaze,blink)
 }
}
