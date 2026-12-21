import {clockTrain} from './clockTrain.js';

const {PI,cos,sin}=Math;
const brass=0xd8a458,gilt=0xffda86,black=0x301b14,copper=0x9f572a;

// Radial graduations, punched stars and the tracks are printed in one
// channel. The case, rails and hands still catch light from the window.
function chart(c,w){
 c.translate(w/2,w/2);c.scale(w/2.16,w/2.16);
 function circle(x,y,r,tone,width){
   c.beginPath();c.arc(x,y,r,0,PI*2);c.lineWidth=width;c.strokeStyle=tone;c.stroke()
 }
 for(let i=0;i<4;i++){
   const r=.27+.212*i;
   circle(0,0,r,'#503416',.017);
   circle(0,0,r-.013,'#dfa052',.0028);
   circle(0,0,r+.013,'#cf8740',.0028)
 }
 for(let i=0;i<358;i++){
   const a=i*2.399,r=Math.sqrt((i*.256801)%1)*.822+.101;
   c.fillStyle=i%5?'#6c4120':'#ecd68c';
   const k=i%7?.0031:.0057;
   c.fillRect(sin(a)*r,cos(a)*r,k,k)
 }
 for(const r of [.953,.962,1.049,1.054])circle(0,0,r,'#faf0cc',.0037);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff4d6';
 // Use integer font sizes. Browser minimum font settings vary.
 c.save();c.scale(.001,.001);c.font='bold 57px Georgia';
 for(const mark of ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']){
   c.fillText(mark,0,-1003);c.rotate(PI/6)
 }
 c.restore();
 for(let i=0;i<240;i++){
   c.fillStyle=i%4?'#815d32':'#ffdb96';
   c.fillRect(-.0022,-.948,i%4?.0035:.0058,i%4?.011:.023);
   c.rotate(PI/120)
 }
 for(let i=0;i<48;i++){
   c.fillStyle=i%3?'#94522a':'#fbbb70';
   c.beginPath();c.moveTo(-.015,-.115);c.lineTo(0,i%3?-.189:-.23);c.lineTo(.015,-.115);c.fill();c.rotate(PI/24)
 }
 circle(0,0,.203,'#e7a656',.0031);
 c.beginPath();c.roundRect(-.217,.405,.436,.318,.087);c.fillStyle='#000';c.fill();
 c.lineWidth=.009;c.strokeStyle='#b76c46';c.stroke()
}
export function planetarium(T,scene,centre,metal,{box,rod,orb,part,texture}){
 const frame=new T.Group();
 frame.position.copy(centre);frame.rotation.y=-PI/2;scene.add(frame);
 const enamel=new T.MeshStandardMaterial({roughness:.271,metalness:.138});
 enamel.userData.polish=true;
 const dial=texture(1024,1024,chart);dial.format=T.RedFormat;dial.colorSpace=T.NoColorSpace;
 const face=new T.MeshStandardMaterial({map:dial,roughness:.382});
 face.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
   'diffuseColor.rgb=mix(vec3(.016,.047,.064),vec3(1.,.653,.256),texture2D(map,vMapUv).r);')};
 face.customProgramCacheKey=()=>'engraved';face.userData.polish=true;
 function add(parent,shape,m,x,y,z){
   const item=new T.Mesh(shape,m);item.position.set(x,y,z);parent.add(item);
   item.castShadow=item.receiveShadow=true;return item
 }
 const disk=(c,r,z,h,mat)=>part(body,c,0,0,z,r,h,r,PI/2,0,0,mat,frame);
 const body=new T.CylinderGeometry(1,1,1,96);
 disk(0x623520,1.156,-.024,.098,enamel);
 disk(0x3c190c,1.126,.034,.044,enamel);
 add(frame,new T.CircleGeometry(1.08,128),face,0,0,.057);
 const turned=new T.LatheGeometry([[1.141,.011],[1.149,.021],[1.149,.038],[1.132,.043],[1.126,.069],[1.105,.092],[1.086,.092],[1.075,.081],[1.072,.048]].map(p=>new T.Vector2(...p)),144);
 part(turned,brass,0,0,0,1,1,1,PI/2,0,0,metal,frame);
 const rim=new T.TorusGeometry(1,.006,6,128);
 for(const r of [1.152,1.112,1.079,.949,.158])part(rim,r===1.152?copper:gilt,0,0,r>1?.089:.069,r,r,1,0,0,0,metal,frame);
 for(let i=0;i<24;i++){
   const a=(i+.5)*PI/12,x=1.095*sin(a),y=1.095*cos(a);
   orb(brass,x,y,.093,.012,.012,.007,0,0,0,metal,frame);
   box(black,x,y,.1,.017,.003,.001,0,0,-a,metal,frame)
 }
 const train=clockTrain();
 // Radius and number of teeth have the same ratio. Offset the pinion
 // half a tooth, with both pitch circles meeting on the same centreline.
 function gear(x,n){
   const hub=new T.Group(),r=n*.004;
   frame.add(hub);hub.position.set(x,-.557,.079);
   part(rim,gilt,0,0,0,r-.006,r-.006,1.12,0,0,0,metal,hub);
   for(let i=0;i<n;i++){
     const a=i*2*PI/n;
     box(i%3?brass:gilt,r*cos(a),r*sin(a),0,.015,.011,.011,0,0,a,metal,hub)
   }
   for(let i=0;i<3;i++)box(brass,0,0,0,2*r-.015,.012,.012,0,0,PI*i/3,metal,hub);
   for(const [r,z,c] of [[.029,0,copper],[.021,.008,gilt],[.01,.015,black]])
     rod(c,0,0,z,r,.013,r,PI/2,0,0,metal,hub);
   return hub
 }
 const wheel=gear(-.064,32),pinion=gear(.128,16);
 const sun=new T.MeshStandardMaterial({color:0xffc269,emissive:0xff9e3c,emissiveIntensity:.67,roughness:.28,metalness:.18});
 sun.userData.polish=true;
 add(frame,new T.SphereGeometry(.125,48,24),sun,0,0,.118);
 const orbits=[];
 const marble=new T.SphereGeometry(1,32,22);
 for(let i=0;i<4;i++){
   const r=.27+.212*i,radius=[.038,.062,.083,.072][i];
   const arm=new T.Group();frame.add(arm);orbits.push(arm);
   part(rim,brass,0,0,.069,r,r,1,0,0,0,metal,frame);
   rod(copper,r,0,.088,radius*.91,.036,radius*.91,PI/2,0,0,metal,arm);
   part(marble,[0xf0deaf,0xdb4b23,0x4ca99c,0xf4bb66][i],r,0,.115+radius*.69,radius,radius,radius,0,0,0,enamel,arm);
   part(rim,gilt,r,0,.115+radius*.69,radius*1.01,radius*1.01,.51,PI/2+.23*i,0,.17,metal,arm)
 }
 return (dt,wound,reduced)=>{
   const tick=train.step(dt,wound,reduced);
   const step=Math.floor(train.beats),f=Math.min(1,(train.beats-step)*7);
   const a=(step-1+f*f*(3-2*f))*PI/16;
   wheel.rotation.z=a;pinion.rotation.z=PI/16-2*a;
   for(let i=0;i<4;i++)orbits[i].rotation.z=2.443*i+train.travel*(2*PI/28)/(1+i*.94);
   return tick
 }
}
