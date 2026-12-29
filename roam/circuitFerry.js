import {rampRise} from './kartMotion.js';
import {makeSkiff} from '../sun/skiff.js';

// The mail boat and the skiff run on distance along the course. Returning
// to the start of a recorded lap puts both back at the same mooring.
export function ferry({T,scene,road,batch,red,cream,black,brass,cylinder,V},ramp){
 const {sin,cos,PI,min,max}=Math;
 const sea=-10.9,navy=0x122d40,glass=0x184761,amber=0xffb928;
 const boat=new T.Group(),gate=new T.Group(),deck=new T.Group(),foam=new T.Group();
 scene.add(boat,deck);boat.add(gate,foam);
 const {box,part,finish}=batch(boat,red);
 // Narrow the bow under the rubbing strake. The stern is cut square
 // to take the loading gate. The packet sits just off the outer rail.
 const hull=new T.CylinderGeometry(1,.82,1,32);
 const p=hull.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i);
   p.setX(i,x*(1+.27*z*z+.16*z));p.setZ(i,min(z,.69))
 }
 hull.computeVertexNormals();
 for(const [c,y,r,h,l] of [[navy,.22,5.24,2.9,20],[red,1.73,5.51,.48,20.6],[cream,2.37,5.62,1.04,21],[navy,2.91,5.73,.24,21.25],[0xc99464,3.10,5.66,.2,21]]){
   part(hull,c,0,y,0,r,h,l)
 }
 box(cream,0,4.77,-4,9.61,3.38,18);
 box(navy,0,6.5,-4,10,.24,18.8);
 box(cream,0,6.72,-4,10.45,.26,19);
 box(cream,0,7.36,-6.4,7.73,1.14,9.64);
 box(glass,0,8.78,-6.4,7.9,1.84,9.83);
 box(cream,0,9.78,-6.4,8.71,.3,10.63);
 box(red,0,10,-6.4,8.78,.19,10.71);
 const ring=new T.TorusGeometry(.47,.119,6,18);
 for(const side of [-1,1]){
   for(let j=-6;j<=6;j++){
     box(j%4?glass:0x295378,side*4.82,5.15,-4+j*1.29,.087,1.55,1.11);
     box(0x73afbf,side*4.87,5.7,-4+j*1.29,.024,.18,1.11);
     box(navy,side*4.874,4.366,-4+j*1.29,.082,.076,1.19);
     if(j===-4||j===3)box(amber,side*4.881,5.572,-4+j*1.29,.035,.069,.938,null,true)
   }
   for(let j=-2;j<=2;j++)box(cream,side*3.98,8.76,-6.38+j*1.68,.14,1.88,.113);
   for(let j=-3;j<=3;j++)box(cream,j,8.76,-6.4+side*4.93,.12,1.88,.1);
   for(let j=-7;j<=7;j++)box(cream,5.08*side,7.42,j*1.25-4,.075,1.24,.075);
   // A skylight reflected high in the wheelhouse windows breaks up
   // their silhouette when the racer is level with the top deck.
   for(let j=-2;j<=2;j++){
     box(0x448092,3.97*side,9.34,-6.38+j*1.68,.045,.33,1.49);
     box(0x5e8e99,3.97*side,9.08,-6.38+j*1.68,.046,.08,1.49)
   }
   box(cream,5.134*side,6.31,-4,.21,.147,18.15);
   for(const y of [7.1,7.92])box(cream,5.08*side,y,-4,.09,.12,18.43);
   for(const z of [-10,-4,2]){
     part(ring,red,5.2*side,7.44,z,1,1,1,[0,PI/2,0]);
     part(ring,black,5.54*side,2.48,z,1.57,1.57,1.57,[0,PI/2,0])
   }
   for(let j=0;j<5;j++)box(cream,4.5*side,4.34,5+j*1.57,.13,2.3,.13);
   box(navy,4.5*side,5.48,8.15,.18,.16,6.53);
   box(side<0?0xff3232:0x67ffbb,side*4,10.32,-11,.42,.39,.35,null,true)
 }
 for(const [y,h,r,c] of [[8.35,3,1.35,red],[10,.38,1.37,cream],[10.65,1,1.41,navy]])part(cylinder,c,0,y,1.65,r,h,r,[.15,0,0]);
 box(navy,0,12,-8,.137,4,.137);box(cream,0,12.33,-8,5,.12,.18);
 box(red,0,13.62,-6.91,.053,.97,2.22);box(cream,0,14.23,-8,.27,.42,.27,null,true);
 for(let j=0;j<9;j++){
   const x=(j%3-1)*2.21,z=7+Math.floor(j/3)*2.15,h=1.21+(j*7%5)*.35;
   box([brass,0xbc6235,0x0b8a99,red][j%4],x,3.17+h/2,z,2,h,1.94);
   for(const side of [-1,1])box(cream,x+side*.58,3.18+h/2,z,.099,h+.025,1.97)
 }
 finish();
 gate.position.set(0,3.15,14.24);
 const plank=batch(gate);
 plank.box(navy,0,0,2.51,7.67,.34,5.08);
 for(let i=0;i<8;i++)plank.box(amber,0,.22,.32+i*.61,7.65,.1,.17);
 for(const side of [-1,1])plank.box(red,side*3.74,.34,2.51,.18,.74,5.09);
 plank.finish();
 const wash=batch(foam);
 for(const side of [-1,1])for(let i=0;i<34;i++){
   const a=1.6*i-14;
   wash.box(i%3?0xaff6f2:cream,side*(3.4+.23*a+.58*sin(i*6.87)),.073,a,1.12+.45*sin(i),.08,3.4,[0,.26*side,0])
 }
 wash.finish();
 const flap=batch(deck);
 for(let j=0;j<=16;j++){
   const s=ramp-6.4+.4*j,h=rampRise(-6.4+.4*j,true);
   const slab=(x,y,w,d,c,angle=0,glow=false)=>{
     const {v,rot}=road(s,x,y);
     if(angle)rot.multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),angle));
     flap.box(c,v.x,v.y,v.z,w,.06,d,rot,glow)
   };
   slab(-4.22,h+.042,5.18,.48,0xb86616);
   for(const sign of [-1,1]){
     slab(-4.22+2.45*sign,h+.103,.25,.48,amber,0,true);
     if(j%5===2)slab(-4.22+sign*.99,h+.14,2.44,.61,0xffe784,-sign*.46,true)
   }
 }
 flap.finish();
 const skiff=makeSkiff(T,scene,null,{dust:false});
 skiff.root.scale.setScalar(1.63);
 skiff.root.traverse(o=>o.castShadow=false);
 const steam=new T.InstancedMesh(new T.SphereGeometry(.46,8,6),
   new T.MeshBasicMaterial({color:0xfff9ee,transparent:true,opacity:.66,depthWrite:false}),14);
 steam.frustumCulled=false;steam.visible=false;boat.add(steam);
 const puff=new T.Object3D();
 let steamClock=0,hornLife=0;
 const cross=road(ramp+34);
 return function update(dt,t,gap,second,quiet,hornBlast=false){
   const u=second?min(1,max(0,(gap+92)/238)):0;
   const travel=u*u*(2-u);
   deck.visible=second;
   boat.position.set(173-77*travel,sea+.077*sin(t*2.3),172+24*travel);
   boat.rotation.set(.006*sin(t*1.76),1.22-.27*travel,.009*cos(t*2.22));
   gate.rotation.x=-min(1,u*7+.05)*1.48;
   foam.visible=u>.04;foam.scale.set(1,1,.43+.57*min(1,u*4));
   if(t===0)hornLife=0;
   if(hornBlast){hornLife=2.2;steamClock=0}
   hornLife=max(0,hornLife-dt);
   steamClock+=dt;
   const venting=!quiet&&(hornLife>0||u>.02&&u<.65);
   steam.visible=venting;
   if(venting){
     const burst=hornLife>0?min(1,hornLife*.9):.32;
     for(let i=0;i<steam.count;i++){
       const age=(steamClock*(hornLife>0?.95:.42)+i/steam.count)%1;
       const rise=11.35+age*(hornLife>0?6.8:3.6);
       const drift=1.65+age*(2.1+travel*3.4);
       const sway=sin(i*3.7+t*2.6)*(.25+age*1.1);
       const s=(.35+age*1.65)*burst*(1-age*.72);
       puff.position.set(sway,rise,drift);
       puff.scale.set(s,s*.82,s*1.12);
       puff.rotation.set(0,i+age*2,0);
       puff.updateMatrix();
       steam.setMatrixAt(i,puff.matrix)
     }
     steam.instanceMatrix.needsUpdate=true
   }
   skiff.root.visible=second&&gap>-90&&gap<55;
   if(skiff.root.visible){
     skiff.root.position.copy(cross.v).addScaledVector(cross.right,(gap-14)*.98);
     skiff.root.position.y=1.93+Math.max(0,-gap)*.108;
     skiff.root.rotation.y=Math.atan2(-cross.right.x,-cross.right.z);
     skiff.update(quiet?0:dt,t,31,-.43,.12)
   }
 }
}
