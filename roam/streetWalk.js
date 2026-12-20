const {PI,sin,cos,min,max,hypot,abs,atan2}=Math;
function smooth(t){
 t=min(1,max(0,t));return t*t*(3-2*t)
}

// A half-stride starts with the heel, rolls along the sole and ends
// on the toe. The planted point lives on the pavement as the person
// turns or steps aside. Release the constraint on the returning swing.
export function stepAt(n,s,stance,side,forward,ground){
 const q=(n.phase/PI+(s>0?1:0))%2,pace=n.pace;
 const {x,z,yaw,scale}=n;
 const u=sin(yaw),v=cos(yaw);
 const key=s>0?'rightFoot':'leftFoot';
 const f=n[key]??(n[key]={locked:false,shiftX:0,shiftZ:0,turn:0});
 const back=q>1?q-1:0;
 const stride=(q<=1?2*q-1:cos(PI*back)+.202*sin(2*PI*back))*.3275*pace;
 let dx=stance-stride*side*scale.y/scale.x,dz=stride*forward;
 let heading=-s*.083;
 const seated=n.seat||n.car;
 if(seated){
   dz=n.seat?-.515+.065*s*sin(n.key*2.11):-.453;
   heading*=2
 }else{
   dz+=(1-pace)*s*.089*sin(n.key*.738);
   if(n.transfer)dz*=.88
 }
 if(q<=1&&pace>.12&&!seated&&!n.transfer){
   if(!f.locked||q<f.last-.2){
     f.x=x+v*dx*scale.x+u*dz*scale.z;f.z=z-u*dx*scale.x+v*dz*scale.z;
     f.yaw=yaw;f.locked=true
   }
   const ax=((f.x-x)*v-(f.z-z)*u)/scale.x-dx,az=((f.x-x)*u+(f.z-z)*v)/scale.z-dz;
   // Let the shoe slip a little on a hard avoidance step before the
   // ankle would cross the other leg or exceed a comfortable reach.
   const damp=min(1,.123/max(.001,hypot(ax,az)))*smooth((pace-.12)/.28);
   f.shiftX=damp*ax;f.shiftZ=damp*az;
   f.turn=max(-.34,min(.34,atan2(sin(f.yaw-yaw),cos(f.yaw-yaw))))*damp
 }else{
   if(seated||pace<=.12||n.transfer)f.shiftX=f.shiftZ=f.turn=0;
   f.locked=false
 }
 f.last=q;
 const pull=1-smooth(back*1.58);
 dx+=pull*f.shiftX;dz+=pull*f.shiftZ;heading+=pull*f.turn;
 const wx=x+v*dx*scale.x+u*dz*scale.z,wz=z-u*dx*scale.x+v*dz*scale.z;
 f.contactX=wx;f.contactZ=wz;
 const land=ground&&!n.step&&n.guest?.place==null&&!seated?ground(wx,wz)-n.y:0;
 const rise=n.transfer||abs(land)<.235?land/scale.y:0;
 const tilt=pace*(back?
    -.34-.37*sin(PI*min(1,back/.56))+.52*smooth((back-.245)/.62):
    .18*(1-smooth(q/.21))-.34*smooth((q-.71)/.29));
 const end=tilt<0?-.207:.079,roll=.086*sin(tilt)+end*(1-cos(tilt));
 f.localX=dx+roll*sin(heading);f.localZ=dz+roll*cos(heading);
 f.height=rise+.086*cos(tilt)+end*sin(tilt)+.094*sin(PI*back)*pace;
 f.pitch=tilt;f.yaw=heading;
 return f
}
