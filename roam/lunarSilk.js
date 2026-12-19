const {min,max,exp,sin,cos}=Math;

// An end of the scarf in Alba's gravity. Fourteen links along the existing
// 42-strip mesh. At constant speed the fabric settles against the pack.
export function lunarSilk(T,short){
 const length=short?.79:1.22,link=length/14;
 const line=Array.from({length:15},()=>new T.Vector3()),last=line.map(p=>p.clone());
 const shift=new T.Vector3(),between=new T.Vector3();
 let pace=0,rise=0;
 function rest(){
   for(let i=0;i<=14;i++){
     const d=i*link;
     line[i].set(-.091-(short?.057:.234)*(1-exp(-d*5)),-.085-.871*d,.118+.193*(1-exp(-d*5))+.275*d);
     last[i].copy(line[i])
   }
   pace=rise=0
 }
 function step(dt,speed,vy,turn,hem,reset){
   if(reset||!dt){rest();return}
   // A change of velocity at the knot travels to the loose end. In free
   // fall the frame and the fabric accelerate downwards at the same rate.
   const dz=(speed-pace)*dt,dy=(rise-vy-1.62*dt)*dt;
   pace=speed;rise=vy;
   const damp=exp(-2.6*dt),c=cos(turn),s=sin(turn);
   for(let i=2;i<=14;i++){
     const p=line[i];
     shift.subVectors(p,last[i]).multiplyScalar(damp);
     // Rotate both samples into the new frame. Turning changes the local
     // direction of the strip without an impulse on every frame.
     const x=p.x+.091,z=p.z-.11;
     last[i].set(c*x-s*z-.091,p.y,s*x+c*z+.11);
     p.copy(last[i]);
     p.x+=c*shift.x-s*shift.z;p.y+=shift.y+dy;p.z+=s*shift.x+c*shift.z+dz
   }
   for(let pass=0;pass<6;pass++)for(let i=2;i<=14;i++){
     const a=line[i-1],p=line[i];
     if(i<14)p.lerp(between.lerpVectors(a,line[i+1],.5),.09);
     between.subVectors(p,a);
     between.multiplyScalar(1-link/max(.0001,between.length()));
     if(i>2){between.multiplyScalar(.5);a.add(between)}
     p.sub(between);
     // The shoulder rounds out into the satchel, then the hem of the coat.
     const back=.12+.23*(1-exp(-i*link*6))+.34*max(0,-p.y-.08)+hem*min(1,p.y*p.y);
     p.z=max(p.z,back);p.y=min(p.y,.012);
   }
   for(let i=2;i<=14;i++){
     const a=line[i-1],p=line[i],d=a.distanceTo(p);
     if(d>link)p.lerp(a,1-link/d)
   }
 }
 function vertex(p,index,u,v){
   const i=min(13,Math.floor(u*14)),k=v-.5;
   const r=between.lerpVectors(line[i],line[i+1],u*14-i);
   const wave=sin(u*8+(short?2.14:0)),width=(short?.078:.139)*(1-.24*u);
   const twist=.07+.37*wave+min(.28,max(-.28,line[i+1].x-line[i].x))*3;
   p.setXYZ(index,r.x+k*width*cos(twist),r.y+.009*u*sin(8*v+u*3),
     r.z+.014*u*wave+k*width*sin(twist)+.008*sin(11*v+u*2))
 }
 rest();
 return {step,vertex}
}
