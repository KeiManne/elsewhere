// One cycle of the late set. Each entry starts on a quarter note. The
// horn has a little room behind the rhythm section on the second and fourth.
export const tempo=61;
const melody=[
 57,60,64,0, 62,0,59,57, 55,0,0,0, 0,0,52,55,
 57,60,65,64, 59,0,57,55, 52,55,59,0, 57,0,0,0
];
const tune=melody.map((key,i)=>({
 key,delay:i%2?.092:.008,
 length:key===0?0:melody[i+1]===0?1.62:melody[i+1]>key?.73:.847
}));
export function phrase(beat){
 return tune[(Math.floor(beat)%32+32)%32]
}

// The pianist can leave a phrase on either record. Preserve the spaces
// between the last eight keypresses, then give the trio a whole bar to rejoin.
export function reply(keys,now){
 if(keys.length<2||now-keys.at(-1).at>6)return;
 const beat=60/tempo,first=keys[0].at;
 const notes=keys.map(({key,at},i)=>({
   key,at:(at-first)/beat,
   length:i===keys.length-1?.849:Math.min(1.23,Math.max(.074,(keys[i+1].at-at)/beat*.84))
 }));
 return {notes,end:4*Math.ceil((notes.at(-1).at+1)/4)}
}

// Rise into the held notes with an intake of breath, then release the last
// part gradually. At most two phrases can overlap a quarter note.
export function horn(beat,answer){
 let lean=0;
 if(answer&&beat<answer.end){
   for(const note of answer.notes){
     const age=beat-note.at;
     if(age<-.21||age>note.length+.35)continue;
     const size=.15+.018*(note.key-60);
     lean=Math.max(lean,size*ease(Math.min(1,(age+.21)/.36))*ease(Math.min(1,(note.length+.35-age)/.47)))
   }
   return lean
 }
 const step=Math.floor(beat);
 for(let j=step-2;j<=step+1;j++){
   const {key,length,delay}=phrase(j);
   if(!key)continue;
   const age=beat-j-delay*tempo/60;
   if(age<-.32||age>length+.46)continue;
   const rise=Math.min(1,(age+.32)/.76);
   const release=Math.min(1,(length+.46-age)/.89);
   const peak=(length>1?.402:.092)+.019*(key-54);
   lean+=peak*ease(rise)*ease(release)
 }
 return lean
}
function ease(k){return k*k*(3-2*k)}

export function trio(band,room,step,time,beat,chord,record,answer){
 const n=step%4,bar=Math.floor(step/4),off=time+beat*.634;
 const play=(voice,key,t,d,v,bend)=>band.play(room,voice,key,t,d*beat,v,bend);
 if(!n||n===2){
   const fifth=(bar%4===3?12:7);
   play('bass',chord[0]+(n?fifth:0),time,1.16,n?.165:.257,.007)
 }
 if(n===3&&bar%2)play('bass',chord[0]-1,off,.26,.084);
 if(n===(bar%2?2:0)||record&&!n){
   for(let i=1;i<=4;i++)play('piano',chord[i],time+.06+.021*i,1.11,(record?.105:.081)-.006*i)
 }
 if(n===3&&bar%2===0||n===1&&bar%4===3){
   play('piano',chord[3],off,.32,.049);
   play('piano',chord[2]+12,off+.016,.41,.069)
 }
 play('ride',59+n*.42,time+.012,.68,n%2?.023:.036);
 if(n%2){
   play('foot',60,time+.021,.246,.044);
   if(n===3||record)play('hat',62,off,.172,.021)
 }
 if(n===3&&bar%4===3)play('snare',56,off+.027,.3,.034);
 if(record){
   if(n===1||n===3&&!(bar%2))play('piano',chord[n===1?3:2]+12,off,.67,.088);
   return
 }
 if(answer&&step<answer.end){
   for(const {key,at,length} of answer.notes){
     if(Math.floor(at)===step)play('tenor',key,time+(at-step)*beat,length,.173,.011)
   }
   return
 }
 const {key,delay,length}=phrase(step);
 if(key)play('tenor',key,time+delay,length,length>1?.167:.135,n===0?.019:.005)
}
