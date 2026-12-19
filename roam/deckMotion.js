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

// Keep the strongest landing alive while two lighter steps follow it.
// Object motion and the reflected image use the same propagation speed.
export function deckContacts(uniforms){
 const terms=uniforms.bumps.value,scar=uniforms.scar.value;
 let step=0,impact=null;
 function tick(dt){
   if(impact&&(impact.age+=dt)>1.5)impact=null;
   for(let i=0;i<terms.length;i+=4){
     if(terms[i+3]&&(terms[i+2]+=dt)>.94)terms[i+3]=0
   }
   if(scar[3]<5)scar[3]+=dt;
   return impact
 }
 function transmit(hit,i){
   if(!hit)return;
   if(!i||!impact||impact.age>.5||impact.force<=hit.force)impact=hit;
   terms[i]=hit.x;terms[i+1]=hit.z;terms[i+2]=0;terms[i+3]=hit.force
 }
 function sprint(x,z,vx,vz,side){
   const pace=hypot(vx,vz);
   if(pace<8)return;
   const d=side*.18/pace;
   transmit({x:x-vz*d,z:z+vx*d,force:min(.21,(pace-8)*.043),age:0},4+4*(step++%2))
 }
 function land(x,z,vy,slam,yaw,plate){
   transmit(footfall(x,z,vy,slam),0);
   if(!slam||!plate)return;
   scar[0]=x-.736*sin(yaw)+.113*Math.cos(yaw);
   scar[1]=z-.736*Math.cos(yaw)-.113*sin(yaw);
   scar[2]=yaw;scar[3]=0
 }
 return {tick,land,sprint,get impact(){return impact}}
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

// A short spray from the gouge in the plate. Fast fragments skim the
// surface. The first bounce loses most of its lift to the metal.
export function shavings(T,parent,scar){
 const amount=37,g=new T.BufferGeometry();
 const vertex=new T.BufferAttribute(new Float32Array(6*amount),3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',vertex);
 const mat=new T.LineBasicMaterial({color:0xffbd72,blending:T.AdditiveBlending,
   transparent:true,depthWrite:false,toneMapped:false});
 const trails=new T.LineSegments(g,mat);
 trails.visible=trails.frustumCulled=false;parent.add(trails);
 return enabled=>{
   const age=scar[3];
   trails.visible=enabled&&age<.482;
   if(!trails.visible)return;
   trails.position.set(scar[0],.021,scar[1]);
   trails.rotation.y=scar[2];mat.opacity=min(1,1.68-3.48*age);
   for(let i=0;i<amount;i++){
     const a=i*2.39996,b=i*.784%1,v=1.07+3.92*(i*.379%1);
     const x=v*Math.cos(a),z=v*sin(a),lift=.68+2.53*b;
     const life=lift/8;
     for(let j=0;j<2;j++){
       const t=min(1.31*life,max(0,age-.025*(i%3)-j*.026));
       const dt=max(0,t-life),d=t-.47*dt;
       const h=dt?dt*(lift*.31-8*dt):t*(lift-8*t);
       vertex.setXYZ(i*2+j,d*x,max(0,h),d*z)
     }
   }
   vertex.needsUpdate=true
 }
}
