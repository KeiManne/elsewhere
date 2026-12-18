import {junctions,littleBourke,sideLane} from './tramStreets.js';
import {melbourneStops} from './melbourneStops.js';
const {abs,PI,min,max}=Math;
const stop=id=>melbourneStops.find(s=>s.id===id);

// The last few metres of each unfinished street are playable. Keep a
// clear stretch between the warning and the collision boundary even on
// the short turn past the restaurant queue.
const out=[];
function eastWest(name,z,width,west,east,back,id){
 for(const [start,sign] of [[west,-1],[east,1]])if(start!=null){
   out.push({name,back,stop:stop(id),yaw:-sign*PI/2,
     past:(x,v)=>abs(v-z)<width&&(x-start)*sign>0})
 }
}
for(const [z,h,name] of junctions){
 eastWest(name,z,h,-13.3,z===littleBourke?null:19,'Swanston Street',z< -600?'gate':'town')
}
eastWest('Flinders Street',-212,16,-161,89,'the station','station');
eastWest('Little Bourke Street',littleBourke,5,null,150,'the lanterns','avenue');
eastWest('the side lane',(sideLane.north+sideLane.south)/2,1.55,null,129.62,'the queue','queue');
out.push({name:'Celestial Avenue',back:'the queue',stop:stop('queue'),yaw:0,past:(x,z)=>x>114&&z< -835.5},
 {name:'Swanston Street',back:'Chinatown',stop:stop('gate'),yaw:0,past:(x,z)=>x<18&&z< -818.5});
export function wrongTurn(x,z){
 if(z> -196||z>=-818.5&&x>=-13.3&&x<=19)return;
 return out.find(lane=>lane.past(x,z))
}

export function warning(){
 let lane,age=0;
 function clear(){lane=undefined;age=0}
 function advance(dt,p){
   const next=wrongTurn(p.x,p.z);
   if(!next){clear();return}
   if(next!==lane){age=0;lane=next}
   age=min(4,age+dt);
   return {lane,left:max(0,Math.ceil(4-age-1e-7))}
 }
 return {clear,advance}
}
