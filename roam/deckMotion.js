import {flutter} from './skiffWake.js';
const {max,min,exp,sin,hypot}=Math;

// A hard landing travels through the boards, then settles. The same
// disturbance reaches each nearby object at its own time and amplitude.
export function footfall(x,z,vy,slam){
 const force=slam?1:min(1,(-vy-6)/10);
 return force>0?{x,z,force,age:0}:null
}

export function jolt(hit,x,z){
 if(!hit)return 0;
 const d=hypot(x-hit.x,z-hit.z),t=hit.age-d/23;
 return d>=7||t<=0?0:hit.force*(1-d/7)**2*min(1,14*t)*exp(-max(0,t-.13)*6)
}

export function rattle(hit,x,z){
 const k=jolt(hit,x,z);
 return k?k*sin(31*(hit.age-hypot(x-hit.x,z-hit.z)/23)):0
}

// Two directions of flex about a fixed root. Displace air as the runner
// comes past, then let each stalk swing through its resting point.
export function bend(stem,dt,x,z,vx,vz,hit){
 const dx=stem.x-x,dz=stem.z-z,d=hypot(dx,dz);
 const speed=d<3.82?hypot(vx,vz):0;
 const gust=max(0,(speed-3)/10)*max(0,1-d/3.82)**2;
 const thud=jolt(hit,stem.x,stem.z);
 const {across,along}=stem;
 if(!gust&&!thud&&!stem.moving)return false;
 const push=thud?.41*thud/max(1,hypot(stem.x-hit.x,stem.z-hit.z)):0;
 flutter(across,dt,(dx+.12*vx)*gust*.27+(push?push*(stem.x-hit.x):0));
 flutter(along,dt,(dz+.12*vz)*gust*.27+(push?push*(stem.z-hit.z):0));
 stem.moving=!!(gust||thud||Math.abs(across.lift)+Math.abs(along.lift)+Math.abs(across.speed)+Math.abs(along.speed)>.0006);
 if(!stem.moving)across.lift=along.lift=across.speed=along.speed=0;
 return true
}
