// An original rag in swung eighths. Each bar is a bass note, a chord and a melody.
export const oddNuts=[
 [38,[54,57,59],[74,78,81,0,83,81,78,74]],
 [35,[51,57,62],[75,78,83,0,0,81,78,75]],
 [40,[55,59,62],[76,0,79,83,86,83,81,79]],
 [33,[55,61,64],[78,0,76,73,69,0,73,76]],
 [38,[54,57,59],[74,78,81,0,86,85,83,81]],
 [42,[52,58,61],[82,0,78,76,73,78,0,82]],
 [35,[50,54,57],[83,81,78,74,71,0,74,78]],
 [33,[55,61,64],[81,0,79,76,73,0,0,73]],
 [31,[55,59,64],[74,79,83,86,88,86,83,79]],
 [36,[52,58,62],[82,0,79,76,74,0,70,72]],
 [38,[54,57,59],[74,0,78,81,83,0,86,83]],
 [35,[51,57,63],[87,0,83,81,78,0,75,71]],
 [40,[55,59,62],[76,79,83,0,86,0,83,79]],
 [33,[55,61,64],[81,79,76,73,69,0,73,76]],
 [38,[54,57,59],[74,0,69,74,78,0,81,78]],
 [33,[55,61,64],[76,0,73,76,69,0,0,73]]
];

// Each call owns one beat. All offsets and lengths below are fractions of a
// beat, so a change of tempo keeps the pickups and offbeats in the pocket.

// Circuit, 144 bpm. Paired phrases with a different turn on the second lap.
const grid=[
 [35,59,66,71,74,78,76], [43,59,62,71,69,67,69],
 [38,57,66,74,76,78,81], [33,61,64,76,73,69,73],
 [35,59,66,71,74,78,83], [43,59,62,81,78,76,74],
 [40,59,67,76,79,78,76], [42,58,61,73,70,66,70]
];

// Valley, 68 bpm. Leave the ends of the phrases open.
const meadow=[
 [50,57,66,69], [49,57,64,71], [47,54,62,66], [43,50,59,62],
 [50,57,64,66], [45,52,61,64], [43,50,59,69], [45,57,62,64]
];

// Home, 74 bpm. Thumb, alternating bass, then three upper strings.
const strings=[
 [48,55,64,67,71], [47,55,62,67,71], [45,52,60,64,69], [41,48,60,64,67],
 [40,47,59,64,67], [45,52,60,64,71], [41,48,57,60,64], [43,50,59,62,67]
];

export function score(place,step,at,beat,note,hit){
 const bar=(step>>2)&7,b=step&3,second=!!(step&32);
 const play=(pitch,offset,length,level,voice='keys',attack=.015)=>
   note(pitch,at+offset*beat,length*beat,level,voice,attack);
 const drum=(kind,offset,level)=>hit(kind,at+offset*beat,level);
 if(place==='circuit'){
   const [root,lo,hi,...line]=grid[bar];
   drum('kick',0,b%2?.049:.072);
   if(b%2)drum('snare',.008,.05);
   if(b!==3||bar%2)drum('hat',.5,.025);
   play(root+(b===3?12:0),.49,.43,.04,'bass',.005);
   if(!b||b===2&&bar%2){
     play(lo,0,1.32,.02);play(hi,.015,1.32,.021)
   }
   if(b===1&&!(bar&1))play(line[1],.5,.42,.03,'lead',.009);
   else if(b!==3||!(bar&1))play(line[b],0,b===0?1.29:.75,.035,'lead',.009);
   if(bar%2&&b===3)play(second?line[1]:line[3],.5,.38,.029,'pluck')
 }else if(place==='gym'){
   // Two pad combinations, then a lighter bar for the bell and footwork.
   const root=[38,38,36,36,34,34,36,33][bar];
   if(!b||b===2&&bar!==7){
     drum('kick',0,.064);
     play(root,0,b?.45:.85,.044,'bass',.012)
   }
   if(bar===7&&b>0)return;
   drum('rope',.5,b%2?.022:.029);
   if(b===1||b===3)drum('pad',.023,b===1?.045:.051);
   if(bar%2&&b===2)drum('pad',.735,.032);
   if(!(bar&1)&&b===3)play(root+7,.51,.34,.028,'bass',.009)
 }else if(place==='valley'){
   const [low,fifth,third,top]=meadow[bar];
   if(!b){
     play(low,0,3.21,.027,'keys',.058);
     play(fifth,.068,2.72,.023,'keys',.069);
     if(!(bar&1))play(third,.153,2.1,.028,'keys',.052)
   }
   if(b===1&&bar!==7)play(top,bar%2?.045:.51,1.75,.031,'keys',.043);
   if(b===2&&bar%4===1)play(third,.54,1.31,.024,'keys',.055);
   if(b===3&&bar%4===2)play((second?third:top)+12,.06,.66,.022,'pluck',.008)
 }else if(place==='house'){
   const [thumb,alt,low,mid,high]=strings[bar];
   const pick=(pitch,t,len,level)=>play(pitch,t,len,level,'pluck',.007);
   if(!b||b===2)pick(b?alt:thumb,0,1.78,b?.031:.038);
   if(!b)pick(bar%2?mid:low,.507,1.09,.026);
   if(b===1){
     pick(high,.019,1.63,.034);
     if(bar%4!==3)pick(mid,.526,1.15,.023)
   }
   if(b===2)pick(low,.483,1.24,.026);
   if(b===3&&bar!==7){
     pick(second?high:mid,.029,.85,.028);
     if(!(bar&1))pick(low,.538,.69,.022)
   }
 }
}
