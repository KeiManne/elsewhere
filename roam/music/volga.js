// The bill. Eight bars under the conversation, then the reeds answer
// the muted horn. Each pair of bars follows the same five syncopations.
export const tempo=112;
const changes=[
 [38,[53,57,60,64],[0,0,0,0,0,0,0,69]],
 [38,[53,57,59,64],[74,0,0,72,0,69,0,0]],
 [43,[53,58,62,69],[0,0,0,0,0,0,70,72]],
 [36,[52,58,62,67],[76,0,0,74,0,72,0,67]],
 [41,[52,57,60,67],[69,0,0,0,0,0,0,0]],
 [34,[50,57,60,65],[0,65,69,0,72,0,74,0]],
 [40,[50,55,58,65],[70,0,0,67,0,0,0,0]],
 [33,[49,55,58,64],[0,0,64,65,67,0,0,73]],
 [38,[53,57,60,64],[77,0,0,76,0,74,69,0]],
 [45,[53,59,62,69],[0,0,0,0,0,0,0,65]],
 [43,[53,58,62,69],[70,0,0,74,0,77,0,0]],
 [37,[53,59,63,68],[0,0,75,73,0,0,0,68]],
 [36,[52,57,60,64],[72,0,0,69,0,0,0,0]],
 [41,[51,57,62,67],[0,0,72,75,0,79,0,77]],
 [34,[50,55,57,65],[74,0,0,69,0,0,0,65]],
 [33,[49,55,58,65],[64,0,0,61,0,0,0,0]]
];
export function revue(band,bus,step,t,beat){
 const n=step%4,bar=step>>2&15,[bass,chord,line]=changes[bar];
 const phrase=step>>4&3,up=t+beat*.509;
 const play=(part,key,time,len,g,bend)=>band.play(bus,part,key,time,len*beat,g,bend);
 if(!(n%2)){
   const key=bass+(n?(bass>40?-5:7):0);
   play('bass',key,t,1.35,.456);
   play('bass',key,up+beat,.35,.232);
   play('kick',58,t,.58,.127)
 }else play('foot',60,t,.27,.119);
 // Piano and brushed rim answer each other on alternating sides of the bar.
 for(let i=0;i<2;i++){
   const time=i?up:t;
   if((bar%2?[2,4]:[0,3,6]).includes(n*2+i)){
     play('snare',64,time+.012,.239,.078);
     for(let j=0;j<4;j++)play('piano',chord[j],time+.011+.009*j,i?.732:1.144,.067-.006*j)
   }
   const key=line[n*2+i];
   if(key){
     const trill=!!line[n*2+i+1];
     play(phrase%2?'reed':'mute',key,time+.019,trill?.438:1.31,trill?.148:.203,trill?.004:.017);
     if(phrase===2&&!trill)play('reed',key-12,time+.032,1.05,.078)
   }
 }
 play(phrase>1?'ride':'hat',n%2?58:60,t,.61,n%2?.053:.035);
 play('hat',62,up,.26,.039);
 if(n===3&&bar%4===3)play('open',59,up,.61,.082)
}
