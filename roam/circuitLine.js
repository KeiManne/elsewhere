// One sampled line for the crew, the road markings and the assisted steering.
// Enter a corner wide, clip the inside, then let the car run wide on exit.
export function racingLine({T,scene,length,road,terrain,V,cream},pads){
 const {floor,abs,min,max,PI,cos,sin}=Math,clamp=(n,a,b)=>max(a,min(n,b));
 const n=768,step=length/n,values=Float32Array.from({length:n},(_,i)=>road(i*step).bend);
 function sample(values,s){
   const u=(s/length-floor(s/length))*n,i=floor(u);
   return values[i]+(values[(i+1)%n]-values[i])*(u-i)
 }
 const bend=s=>sample(values,s);
 // Catch the marina buoy before the blind left, while the approach paint
 // is still visible. The last buoy gets the full hairpin to itself.
 const rings=[.112,.233,.386,.519,.699,.883].map(u=>({s:u*length,x:Math.sign(bend(u*length))*3.71}));
 const targets=[...rings,...pads];
 const lanes=Float32Array.from(values,(v,i)=>{
   const s=i*step;
   const apex=(v*2+bend(s-7)+bend(s+7))*.25;
   let x=clamp(188*apex-49*(bend(s-24)+bend(s+23)),-3.64,3.64);
   for(const p of targets){
     const w=clamp(1-abs(p.s-s)/(p.s>s?32:23),0,1);
     x+=(p.x-x)*w*w*(3-2*w)
   }
   return x
 });
 const line=s=>sample(lanes,s);
 // Each ring is a floating harbour buoy. Its dashed approach follows the bank
 // and the changing racing line. There is no collision with the hoop itself.
 const ringGeo=new T.TorusGeometry(2.36,.152,8,48,PI*1.42);
 const rim=new T.MeshBasicMaterial({color:0x17ffcd,toneMapped:false});
 for(const r of rings){
   const {v,rot}=road(r.s,r.x,1.53),group=new T.Group();
   const hoop=new T.Mesh(ringGeo,rim);
   hoop.rotation.z=-.21*PI;group.add(hoop);
   group.position.copy(v);group.quaternion.copy(rot);scene.add(group);
   r.group=group;
   const d=new T.Object3D();
   function plate(x,y,z,w,h,depth,a,c){
     d.rotation.set(0,0,a);
     terrain.box(c,...V(x,y,z).applyQuaternion(rot).add(v).toArray(),w,h,depth,rot.clone().multiply(d.quaternion),true)
   }
   for(let i=-8;i<=8;i++){
     const a=PI*i/12;
     plate(2.52*sin(a),2.52*cos(a),-.105,.695,.223,.213,-a,0x092f44);
     if(i%3===0)plate(2.36*sin(a),2.36*cos(a),0,.362,.369,.38,-a,cream)
   }
   for(const side of [-1,1]){
     plate(side*2.36,0,0,.417,.86,.42,0,0x073a51);
     for(let j=0;j<2;j++)plate(side*2.36,.24-j*.48,.221,.313,.14,.045,0,0xffc133);
     plate(side*.29,2.64,.125,.852,.18,.145,side*.53,0xffca35)
   }
   for(let j=1;j<=10;j++){
     const s=r.s-j*3.63,p=road(s,line(s),.061);
     const turn=-Math.atan((line(s+1)-line(s-1))*.5);
     p.rot.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),turn));
     for(const side of [-1,1]){
       const q=p.rot.clone().multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-.58*side));
       const a=p.v.clone().addScaledVector(V(1,0,0).applyQuaternion(p.rot),side*.33);
       terrain.box(j<4?0x22ffd0:0x39c8b2,a.x,a.y,a.z,.868,.048,j>7?.114:.217,q,true)
     }
   }
 }
 return {bend,line,rings}
}
