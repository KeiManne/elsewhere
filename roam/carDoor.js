import {overlap} from './lanes.js';

const {cos,sin,hypot,atan2,min,max,PI}=Math;
const clamp=u=>max(0,min(1,u)),smooth=u=>clamp(u)**2*(3-2*clamp(u));
const lerp=(x,y,t)=>x+(y-x)*t;
const distance=(p,q)=>hypot(q.x-p.x,q.z-p.z);
const face=(a,b,f)=>a+atan2(sin(b-a),cos(b-a))*f;
function point(car,x,z){
  const a=car.root.rotation.y,c=cos(a),s=sin(a),p=car.root.position;
  return {x:p.x+x*c+z*s,z:p.z-x*s+z*c}
}
// Test the approach in world space, including the swept corners of the door.
// A person at the bumper must walk around it before reaching for the handle.
export function approach(road,p,car,side,exit,together=false){
  const end=point(car,1.56*side,.49);
  if(!road.safe(end.x,end.z))return;
  for(let i=0;i<=5;i++){
    const a=i*.22;
    const q=point(car,(.92+1.13*sin(a))*side,-.9+1.13*cos(a));
    if(!road.door(q.x,q.z,car))return
  }
  if(exit)return [end];
  function free(a,b){
    const n=Math.ceil(distance(a,b)/.11);
    for(let i=1;i<=n;i++)if(!road.safe(lerp(a.x,b.x,i/n),lerp(a.z,b.z,i/n)))return false;
    return true
  }
  const start={x:p.x,z:p.z};
  if(free(start,end))return [start,end];
  const choices=[];
  for(const z of [-2.62,2.62]){
    const q=point(car,1.5*side,z),r=point(car,-1.5*side,z);
    if(!free(q,end))continue;
    if(free(start,q))choices.push([start,q,end]);
    else if(free(start,r)&&free(r,q))choices.push([start,r,q,end])
  }
  // The driver is already walking up from behind. Give a companion by
  // the front wheel a clear line across the bonnet if it is open.
  if(together&&choices.length>1&&distance(start,choices[0][1])<distance(start,choices[1][1]))return choices[0];
  return choices.sort((a,b)=>length(a)-length(b))[0]
}
function length(path){
  let sum=0;
  for(let i=1;i<path.length;i++)sum+=distance(path[i-1],path[i]);
  return sum
}
export function seated(hero,car,turn,side=car.side,f=1,open=0){
  const a=car.root.rotation.y,root=hero.root;
  const q=point(car,side*lerp(1.56,.43,f),lerp(.49,-.025,f)-.12*sin(f*PI));
  root.visible=true;root.position.set(q.x,car.root.position.y+f*(car.seatHeight-.47)+.047*sin(f*PI),q.z);
  root.rotation.y=a+side*1.09*(1-f);
  root.scale.setScalar(1+f*(min(1,(car.roof-.04)/1.45)-1));
  hero.seat(f,turn,open,side)
}
export function carDoor(road,p,car,exit,heading,hero,api,after,target,passenger=0){
  const a=car.root.rotation.y,center=car.root.position;
  const q=target||p,near=(q.x-center.x)*cos(a)-(q.z-center.z)*sin(a)>0?1:-1;
  let side=passenger||(exit&&!target?car.side:near);
  let path=approach(road,p,car,side,exit,passenger);
  if(!path&&!passenger){side*=-1;path=approach(road,p,car,side,exit)}
  if(!path)return null;
  const foot=path.at(-1),walk=length(path),duration=1.36,pace=passenger?4.75:4.3;
  const start=hero.root.rotation.y;
  let age=0,phase=0,backingOut=false;
  const result={car,exit,side,foot,after,weight:exit?1:0,angle:heading,focus:{x:p.x,z:p.z},
    cancel(){
      if(!after&&age<walk/pace+duration*.45)backingOut=true
    },
    get cancelled(){return backingOut},
    get walking(){return !exit&&age<walk/pace},
    reserve(b){
      for(const q of path)if(overlap(q.x,q.z,0,.85,0,b))return true;
      return false
    },
    tick(dt,t){
      const atDoor=walk/pace;
      if(backingOut&&age<=atDoor)return true;
      age=backingOut?max(atDoor,age-dt):age+dt;
      const travel=min(walk,age*pace);
      let f=clamp((age-walk/pace)/duration);
      const done=backingOut?age<=atDoor:f>=1;
      if(!phase&&f>0){phase=1;api.foley('car-open',passenger?.64:1,side*.61)}
      if(phase===1&&(done||f>.91)){phase=2;api.foley('car-shut',passenger?.71:1,side*.61)}
      if(exit)f=1-f;
      const open=smooth((f-.047)/.286)*smooth((.951-f)/.24);
      const seat=smooth((f-.299)/.415),blend=smooth(f);
      car.door(side,open,seat,!!passenger);
      hero.root.visible=true;
      if(travel<walk){
        let d=travel;
        for(let i=1;i<path.length;i++){
          const from=path[i-1],to=path[i],l=distance(from,to);
          if(d>l){d-=l;continue}
          p.set(lerp(from.x,to.x,d/l),0,lerp(from.z,to.z,d/l));
          hero.root.position.copy(p);
          const direction=atan2(from.x-to.x,from.z-to.z);
          hero.root.rotation.y=face(face(start,direction,smooth(age/.16)),a+side*1.09,smooth(1-(walk-travel)/.59));
          break
        }
        hero.update(dt,t,pace);
        if(hero.root.userData.footfall)api.foley('stone',.7)
      }else{
        if(!exit)p.set(foot.x,0,foot.z);
        hero.update(dt,t,0);
        seated(hero,car,0,side,seat,open)
      }
      // Follow the door-side shoulder, then ease to the normal chase view.
      const u=smooth(age/(duration+walk/pace));
      result.angle=face(heading,a,exit?1:u)+side*.82*api.motion.amount*sin(PI*u);
      result.weight=blend;
      result.focus.x=lerp(hero.root.position.x,center.x,blend);
      result.focus.z=lerp(hero.root.position.z,center.z,blend);
      return done
    }
  };
  return result
}
