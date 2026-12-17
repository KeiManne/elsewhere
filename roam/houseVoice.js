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
 return (text,time)=>{
   if(time<0)return shapes.X;
   if(line!==text){
     line=text;
     track=Array.from((cues[text]||kitchen[text]||checkout[text]||'').matchAll(/(\d+)([A-HX])/g),m=>[Number(m[1]),shapes[m[2]]])
   }
   for(let k=track.length-1;k>=0;k--)if(track[k][0]<=time*100+2.7)return track[k][1];
   return shapes.X
 }
}
