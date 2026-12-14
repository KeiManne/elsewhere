// The observation camera picks up the transport at the lights in Bay 01.
// Both shots use the same track. Distances along the final are in metres.
export const cutAt=6.9,parkAt=7.47;
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
export function approach(age){
 const u=Math.min(1,(age-2.15)/(parkAt-2.15)),v=smooth(u+.34*u*(1-u)),wide=(1-v)**2;
 const gap=69-54*v;
 const z=485-402*v+2700*wide*(1-v);
 const height=wide*(134-.138*gap)+2.51*(1-smooth((u-.747)/.221));
 return {u,v,wide,gap,z,height}
}

// The struts vent once. Steam rolls away from the two nacelles at deck
// height and cools as it curls up past the sills. One transparent draw.
function exhaust(T,plane,texture){
 const count=48,geo=new T.PlaneGeometry(),material=new T.MeshBasicMaterial({
   map:texture,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending
 });
 const fog=new T.InstancedMesh(geo,material,count),part=new T.Object3D(),colour=new T.Color();
 fog.frustumCulled=false;fog.visible=false;plane.add(fog);
 return t=>{
   fog.visible=t>0&&t<2.61;
   if(!fog.visible)return;
   let n=0;
   for(let i=0;i<count;i++){
     const side=i&1?-1:1,phase=i*39.96;
     const life=(t-.036*(i>>1))/(1.32+.33*Math.sin(phase));
     if(life<=0||life>=1)continue;
     const spread=Math.sqrt(life),a=phase*1.618;
     const width=1.44+spread*(3.99+Math.cos(phase));
     const intensity=(1-smooth(life))*(.67+.29*Math.cos(a))*.65;
     part.position.set(side*(5.56+spread*(3.35+2.32*Math.sin(a))),.19+life*(.69+life)+.21*Math.sin(phase),1.73+spread*(3.47+4.7*Math.cos(a)));
     part.rotation.set(-.51+Math.sin(a)*.41,phase,0);
     part.scale.set(width*1.47,width*.64,1);part.updateMatrix();
     fog.setMatrixAt(n,part.matrix);
     fog.setColorAt(n++,colour.setRGB(.51*intensity,.8*intensity,intensity))
   }
   fog.count=n;fog.instanceMatrix.needsUpdate=true;
   if(n)fog.instanceColor.needsUpdate=true
 }
}

export function berth(T,api,arrival,screen,tex,reduced){
 const {shuttle,ramp}=arrival;
 const vent=exhaust(T,shuttle,tex);
 let entered=false,last=-1;
 const duration=parkAt-cutAt;
 function update(t){
   if(!entered||last>=3.52)return;
   const {height,gap,z}=approach(t+cutAt);
   const meet=t-duration+.13,bounce=meet<0?0:Math.sin(21*meet)*Math.exp(-meet*7);
   for(const fan of arrival.fans)fan.rotation.z=6.75*(1-Math.exp(-1.31*t));
   shuttle.position.y=height-.093*bounce;
   shuttle.position.z=14+z-gap-68;
   shuttle.rotation.x=.013*bounce;
   shuttle.rotation.y=.045*smooth(t/duration);
   screen.position.y=7.83*(1-smooth((t-.31)/1.14));
   ramp.rotation.x=-1.55+1.89*smooth((t-.69)/1.33);
   if(t>=duration-.13&&last<duration-.13)api.foley('gear',1.06);
   if(t>=.64&&last<.64)api.foley('pressure',.91);
   if(t>=1.24&&last<1.24)api.foley('liftSlide',.63,-.36);
   if(t>=1.98&&last<1.98)api.foley('metal',1.35);
   vent(meet);
   last=t
 }
 return {update,enter(info){entered=!!info?.berthing&&!reduced},get active(){return entered}}
}
