// The rails descend five blocks along the ten-block cutting. The village
// and the ore face are level so the player can approach from either side.
const {sin,cos,atan2,sqrt,max,min,PI}=Math;
const axle=.442,radius=.15,level=radius+.059,slope=Math.sqrt(1.25);
export const railY=x=>max(1,min(6,1+(x+21)*.5));
function centre(x){
 // Offset the rail by one wheel radius in the normal direction. At the
 // upper break in grade the tyre rolls round the corner on a circular arc.
 if(x>=-11)return 6+radius;
 if(x>-11-radius*.5/slope)return 6+sqrt(radius*radius-(x+11)**2);
 return max(1+radius,1+(x+21)*.5+radius*slope)
}
export function truck(x,pose){
 let half=axle;
 // Solve the projected wheelbase where one axle has left the incline.
 for(let i=0;i<5;i++){
   const a=centre(x-half),b=centre(x+half);
   pose.angle=atan2(b-a,2*half);
   pose.height=.059+.5*(a+b);
   half=axle*cos(pose.angle)
 }
 return pose
}

export function behindCart(camera,x,dir,offset,clear){
 // Stay inside the three clear cells above the rails, even where the
 // cutting steps underneath a timber. Shorten the view at both sidings.
 const to=x+.71*dir;
 let from=max(-27.77,min(-4.22,x-3.46*dir));
 // Only the cells beyond the two starting positions can be blocked
 // during a ride. Track construction rejects gaps between them.
 while((from< -26||from> -5)&&!clear(from))from-=.25*Math.sign(from-x);
 camera.position.set(from,railY(from)+1.834,17.5+.351*offset);
 camera.lookAt(to,railY(to)+1.018,17.5)
}

export function pitCart(kit,seat){
 const {joint,add,bind}=kit;
 const blackHub=0x473c47,iron=0x272333,oak=0x773e29,cherry=0xb04a29,hide=0x612c21;
 const gold=0xedaa47,shine=0xffda8b,cream=0xffebc1,rivet=0xc79956;
 const vehicle=joint(seat,0,level,0),tub=joint(vehicle,0,-level,0);
 const wheels=[];
 add(tub,oak,0,.278,0,1.37,.152,.82);
 add(tub,iron,0,.364,0,1.25,.045,.755);
 add(tub,hide,0,.448,0,.471,.128,.723);
 for(const side of [-1,1]){
   add(tub,oak,0,.476,.414*side,1.38,.334,.078);
   for(let i=0;i<3;i++)add(tub,cherry,0,.372+.103*i,.454*side,1.311,.095,.024);
   add(tub,gold,0,.642,.415*side,1.44,.061,.108);
   add(tub,iron,0,.47,.468*side,.479,.202,.021);
   for(let i=0;i<2;i++)add(tub,cream,-.052+i*.122,.47,.481*side,.056,.128,.025);
   add(tub,iron,side*axle,.218,0,.126,.108,.79);
   // Handrails on both ends, so the cart works in either direction.
   add(tub,oak,.66*side,.538,0,.069,.504,.86);
   for(let i=0;i<4;i++)add(tub,cherry,.693*side,.376+i*.114,0,.033,.106,.83);
   add(tub,iron,.66*side,.782,0,.092,.084,.91);
   add(tub,gold,.612*side,.873,0,.064,.064,.824);
   add(tub,shine,.612*side,.905,0,.034,.007,.805);
   for(const s of [-1,1]){
     add(tub,iron,.64*side,.506,.462*s,.104,.354,.037);
     add(tub,iron,.62*side,.817,.393*s,.074,.183,.097);
     add(tub,gold,.616*side,.879,.403*s,.086,.061,.08);
     for(let i=0;i<3;i++)add(tub,rivet,.64*side,.38+.10*i,.489*s,.043,.045,.018);
     add(tub,iron,.615*side,.872,.232*s,.073,.075,.209);
     for(let i=-2;i<=2;i++)add(tub,hide,.615*side,.872,.232*s+.04*i,.079,.08,.024);
     add(tub,gold,.616*side,.872,.114*s,.081,.082,.025);
     const wheel=joint(vehicle,side*axle,0,.273*s);
     for(let i=0;i<4;i++)add(wheel,iron,0,0,0,.295,.122,.105).rotation.z=PI/4*i;
     add(wheel,rivet,0,0,.058*s,.139,.137,.029);
     add(wheel,blackHub,0,0,.082*s,.073,.073,.021);
     bind(wheel);wheels.push(wheel)
   }
 }
 bind(tub);
 const hold=joint(tub,0,0,0);
 // First-person knuckles go over the same two leather grips seen on foot.
 for(const s of [-1,1]){
   const z=.23*s;
   add(hold,0xbe7a50,.555,.878,z,.119,.102,.142);
   add(hold,0xf1af75,.615,.931,z,.128,.053,.143);
   for(let i=-1;i<=1;i++)add(hold,i?0xdf9454:0xe7a363,.675,.884,z+.051*i,.058,.111,.047);
   add(hold,0xb06943,.566,.886,z-.083*s,.116,.086,.061);
   add(hold,0x24232b,.48,.88,z,.109,.133,.16);
   add(hold,0xde9243,.473,.88,z,.017,.138,.167);
   add(hold,0x323e50,.046,.882,.351*s,.919,.136,.158).rotation.y=.29*s;
   add(hold,0x7d583c,.417,.882,.24*s,.041,.142,.164).rotation.y=.29*s;
   add(hold,0x595a65,.046,.952,.351*s,.876,.008,.025).rotation.y=.29*s
 }
 bind(hold);hold.visible=false;
 const pose={};
 function place(dx){
   const {x}=seat.position;
   truck(x,pose);
   seat.position.y=railY(x);
   vehicle.position.y=pose.height-seat.position.y;
   vehicle.rotation.z=pose.angle;
   for(const wheel of wheels)wheel.rotation.z-=dx/(cos(pose.angle)*radius)
 }
 function sit(riding,third,dir){
   hold.visible=riding&&!third;
   hold.rotation.y=dir===1?0:PI;
   if(!third||!riding)return;
   const {root,arms,legs,head}=kit.hero;
   // Position the hips over the hide cushion, including when the two
   // axles are on different grades. Look straight down the cutting.
   root.position.set(0,-level-.035,0).applyQuaternion(vehicle.quaternion).add(vehicle.position).add(seat.position);
   root.rotation.set(0,-dir*PI/2,.56*pose.angle,'ZXY');
   head.rotation.x-=dir*.56*pose.angle;
   for(const leg of legs)leg.rotation.x=1.33+dir*.44*pose.angle;
   for(const arm of arms)arm.rotation.x=.25
 }
 place(0);
 return {seat,place,sit,pose}
}
