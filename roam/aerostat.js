const {cos,sin,min,max,hypot,PI}=Math;
export function aerostat(T,kit,site,base,height){
 const {put,box,tube,weld,rig,alloy,white,black,gold}=kit;
 const oxide=0xd14617;
 const towers=[[-10,-4,15.31],[9,-8,14.2],[.1,-10.5,18.7]];
 const rotors=[];
 for(const [x,z,h] of towers){
   put(new T.CylinderGeometry(.234,.487,h,14),white,x,h/2,z);
   tube(.721,.51,alloy,x,.21,z);
   for(let j=0;j<4;j++)tube(.459-.016*j,.18,oxide,x,1.44+j*.452,z);
   tube(.284,.884,oxide,x,h-.995,z);
   box(.846,.81,2.52,white,x,h,z-.116);
   for(let j=0;j<9;j++)box(.631,.064,.041,black,x,h-.297+.068*j,z-1.39);
   tube(.41,.74,alloy,x,h,z+1.45,PI/2)
 }
 box(2.33,.188,2.58,alloy,0,.078,0);
 for(const s of [-1,1]){
   box(.11,1.147,1.19,oxide,.57*s,.712,0);
   tube(.438,.086,black,.677*s,.914,.03,0,0,PI/2);
   tube(.227,.136,gold,.677*s,.914,.03,0,0,PI/2);
   for(let i=0;i<8;i++)box(.081,.044,.14,gold,1.014*s,.205,i*.32-1.12)
 }
 for(let i=0;i<23;i++)tube(.322,.033,i%2?alloy:black,.041*i-.44,.942,0,0,0,PI/2);
 box(.851,.47,.314,white,0,.487,.928);
 box(.632,.281,.077,black,0,.51,1.071);
 for(let j=0;j<5;j++)box(.051,.186,.09,gold,-.213+.104*j,.51,1.086);
 tube(.032,1.56,alloy,0,1.29,0);
 weld();
 for(const [i,[x,z,h]] of towers.entries()){
   if(!i){
     const arm=new T.Shape();
     arm.moveTo(-.085,.13);arm.lineTo(-.326,2.76);
     arm.quadraticCurveTo(-.33,4.91,.092,6.34);arm.lineTo(.21,6.29);arm.lineTo(.238,1.32);arm.lineTo(.123,.13);arm.closePath();
     for(let j=0;j<3;j++){
       const a=j*PI*2/3;
       put(new T.ExtrudeGeometry(arm,{depth:.102,bevelSegments:1,bevelSize:.023,bevelThickness:.042}),white,0,0,0,0,0,a);
       for(let s=0;s<2;s++){
         const r=4.97+s*.57;
         box(.306-.091*s,.273,.213,oxide,-sin(a)*r+.063*s,cos(a)*r,.064,0,0,a)
       }
     }
     put(new T.SphereGeometry(.484,16,12),oxide,0,0,.1);
     rotors.push(weld())
   }else{
     const copy=rotors[0].clone();rig.add(copy);rotors.push(copy)
   }
   rotors[i].position.set(x,h,z+1.891)
 }
 // A sewn, lobed balloon with the flight recorder slung underneath.
 const envelope=new T.SphereGeometry(1,64,28);
 const p=envelope.attributes.position;
 for(let i=0;i<p.count;i++){
   const y=p.getY(i),a=Math.atan2(p.getZ(i),p.getX(i));
   const r=1.554*(1+.21*y)*(.975+.044*sin(a*16));
   p.setXYZ(i,r*p.getX(i),2.21*y,r*p.getZ(i))
 }
 envelope.computeVertexNormals();
 put(envelope,0xf78621,0,0,0);
 for(let i=0;i<8;i++){
   const a=i*PI/4;
   tube(.016,1.284,white,.409*sin(a),-2.206,.409*cos(a),.462,a);
   tube(.031,1.16,black,.155*sin(a),-2.614,.155*cos(a))
 }
 tube(.381,.192,black,0,-2.04,0);
 tube(.326,.146,gold,0,-2.192,0);
 box(.621,.417,.515,white,0,-3.127,0);
 box(.649,.128,.54,oxide,0,-3.133,0);
 box(.36,.119,.047,black,0,-3.102,.261);
 const balloon=weld();balloon.position.y=5.043;
 const light=new T.Mesh(new T.SphereGeometry(.112,8,6),new T.MeshBasicMaterial({color:new T.Color(3,.41,.01)}));
 light.position.set(0,-3.4,0);balloon.add(light);
 const {x,z}=site.field;
 function begin(api,camera,complete){
   let elapsed=0,delivered=false;
   const track={x,z,y:base+2,name:'Recorder',air:true};
   function act(){
     if(elapsed)return;
     delivered=false;balloon.visible=true;
     elapsed=.001;api.foley('releaseAir',.76);
     api.note('Catch the recorder under the balloon with your skiff.',4.25)
   }
   function step(dt,t,craft){
     if(!api.reduced)for(const [i,r] of rotors.entries())r.rotation.z=.84*i+(.68-.061*i)*t+.126*sin(t*.51+i);
     if(delivered)return;
     light.visible=api.reduced||t%1.17<.46;
     if(!elapsed){
       balloon.rotation.z=api.reduced?0:.071*sin(t*2.37);
       balloon.position.x=-3.37*sin(balloon.rotation.z);return
     }
     elapsed+=dt;
     const phase=.041*elapsed;
     const east=-284*sin(phase),north=-156*(1-cos(phase))-62.12*sin(phase*1.98);
     const rise=1-Math.exp(-elapsed*.143);
     const high=max(base+5+38.72*rise,height(x+east,z+north)+5.16+12*rise);
     balloon.position.set(east,high-base,north);
     balloon.rotation.z=api.reduced?0:.18*sin(t*1.63)+.071*cos(phase);
     track.x=x+east;track.z=z+north;track.y=high-3.14;
     if(!craft)return;
     const d=hypot(craft.x-track.x,craft.z-track.z,craft.y-track.y);
     if(d>9.34)return;
     balloon.visible=false;delivered=true;elapsed=0;
     api.foley('latch',.91);api.beep(871,.146);complete();
     api.note('Got it. Two years of weather data. All wind.',4.75)
   }
   return {act,step,get tracking(){return elapsed?track:null},
     get use(){return elapsed?'Chase balloon':'Release the balloon'},
     get caption(){return elapsed?'Recorder airborne':delivered?'Recorder recovered':'Weather balloon'}}
 }
 return {begin,blocks:[[0,0,1.58],...towers.map(([x,z])=>[x,z,1.07])]}
}
