import {lamp} from './civic.js';

const {PI,cos,sin}=Math;
const steel=0x616065,boot=0x343136,yellow=0xd68417;

export function walkSignals(T,scene,street,light,rig,signs,lights){
 const {box,bar,turn}=rig;
 const lenses=[],signals=[];
 const edge=[[-11.16,8.99,-6.83,8.36],[-5.98,9.03,-5.93,8.88],[-11.94,8.98,-8.34,8.34],
   [-8.56,7.34,-7.63,8.22],[-7.91,8.74,-7.87,8.57],[-8.46,8.75,-11.33,8.89]];
 const at=new T.Object3D(),col=new T.Color();
 const bulb=new T.InstancedMesh(new T.CircleGeometry(.126,16),new T.MeshBasicMaterial(),lights.length*15);
 bulb.frustumCulled=false;scene.add(bulb);
 function lampHead(x,y,z,a,b,side){
   rig.at(x,y,z,a);
   box(0,0,-.042,.427,1.161,.067,boot);
   box(0,0,0,.379,1.113,.288,yellow);
   box(0,0,.136,.331,1.042,.064,0x151213);
   for(let i=0;i<3;i++){
     const h=.348*(1-i);
     bar(0,h,.152,0,h,.204,.147,0x131219,10);
     box(0,h+.145,.274,.253,.035,.248,0x242225);
     for(const s of [-1,1])box(.127*s,h+.086,.292,.024,.139,.206,0x1c181b);
     at.position.set(x+sin(a)*.21,y+h,z+cos(a)*.21);at.rotation.y=a;at.updateMatrix();
     bulb.setMatrixAt(lenses.length,at.matrix);lenses.push({b,side,i})
   }
 }
 function hand(x,z,a,b,which){
   rig.at(x,2.658,z,a);
   box(0,0,.206,.571,.584,.369,yellow);
   box(0,0,.409,.531,.557,.118,boot);
   box(0,.26,.507,.54,.045,.165,0x262028);
   signals.push({b,which,x:x+sin(a)*.474,z:z+cos(a)*.474,a})
 }
 for(const [j,b] of lights.entries()){
   const {st,z,sign}=b;
   for(const s of [-1,1])for(const n of [-1,1]){
     const x=edge[j][(n>0?2:0)+(s>0?1:0)],w=z+(st===42?14.75:10.636)*n;
     const h=n>0?6.68:s===sign?5.62:4.23;
     street.post(x,w,.234);
     rig.at(x,0,w);
     turn(0,0,0,[[0,.228],[.306,.21],[.471,.125],[.58,.098],[.78,.094],[h,.073],[h+.027,0]],steel,8);
     box(0,1.054,0,.217,.297,.205,boot);
     for(const y of [1.671,2.253,h-.11])bar(0,y,0,0,y+.04,0,.108,0x959497);
     const streetSide={bg:'#08563f',color:'#f5f9f1',glow:0,scale:.755,weight:600};
     for(const r of [-1,1]){
       signs.word('W '+st+' St',x-s*.76,3.857,w+r*.039,r<0?PI:0,1.742,.44,streetSide);
       signs.word('7 Av',x+r*.041,3.357,w-n*.582,r*PI/2,1.257,.433,streetSide)
     }
     box(-s*.76,3.857,0,1.788,.48,.067,0x9faf9e);
     box(0,3.357,-n*.582,.067,.472,1.284,0x98aea1);
     if(s===sign){
       bar(0,5.106,0,0,5.106,-n*.984,.071,steel);
       bar(0,4.729,0,0,4.986,-n*.79,.038,steel)
     }
     if(n>0){
       const u=s*2.88;
       bar(0,6.212,0,u-x,6.212,0,.067,steel,8,.053);
       bar(0,6.627,0,(u-x)*.93,6.257,0,.031,steel);
       bar(u-x,6.212,0,u-x,5.687,0,.066,steel);
       box(-s*.889,6.236,0,1.038,.295,.417,steel);
       box(-s*.889,6.078,0,.963,.056,.349,lamp+0xffefd8);
       light.source(x-s*.889,5.892,w,1.06,1.78,[0,0,0],null,[10.62,8.62,5.68]);
       lampHead(u,5.209,w,PI,b,'ns')
     }
     if(s===sign)lampHead(x,4.95,w-.977*n,-sign*PI/2,b,'ew');
     hand(x,w,-s*PI/2,b,'walk');hand(x,w,n<0?0:PI,b,'go')
   }
 }
 bulb.count=lenses.length;
 const walk=new T.InstancedMesh(new T.PlaneGeometry(.48,.49),new T.ShaderMaterial({
   vertexShader:`varying vec2 p;varying float go;
     void main(){
       p=uv-.5;go=instanceColor.r;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 p;varying float go;
     float line(vec2 q,vec2 a,vec2 b,float r){
       vec2 d=b-a;q-=a;
       return 1.-smoothstep(r-.024,r+.024,length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)));
     }
     void main(){
       float f;
       if(go>.5){
         f=1.-smoothstep(.069,.096,length(p-vec2(.04,.29)));
         f+=line(p,vec2(.02,.138),vec2(-.029,-.062),.085);
         f+=line(p,vec2(.0,.124),vec2(.217,-.026),.043);
         f+=line(p,vec2(.0,.136),vec2(-.204,.002),.04);
         f+=line(p,vec2(-.027,-.048),vec2(.163,-.346),.055);
         f+=line(p,vec2(-.037,-.048),vec2(-.222,-.329),.056);
       }else{
         f=line(p,vec2(-.039,-.056),vec2(-.039,-.143),.22);
         for(int i=0;i<4;i++){
           float x=float(i)*.126-.226;
           f+=line(p,vec2(x,.0),vec2(x,.35-abs(x)*.46),.054);
         }
         f+=line(p,vec2(.091,-.24),vec2(.293,.057),.071);
       }
       gl_FragColor=vec4(vec3(.012)+mix(vec3(4.6,.35,.004),vec3(3.1,3.62,3.82),go)*min(f,1.),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }),signals.length);
 scene.add(walk);
 for(const [i,{x,z,a}] of signals.entries()){
   at.position.set(x,2.658,z);at.rotation.y=a;at.updateMatrix();walk.setMatrixAt(i,at.matrix)
 }
 bulb.setColorAt(0,col);walk.setColorAt(0,col);
 const colours=[0xf90e05,0xff9518,0x12ffb4];
 return ()=>{
   let changed=false;
   for(let j=0;j<lenses.length;j++){
     const l=lenses[j],on=l.b[l.side]===l.i;
     if(on===l.on)continue;
     changed=true;l.on=on;bulb.setColorAt(j,col.set(colours[l.i]).multiplyScalar(on?6.16:.043))
   }
   if(changed)bulb.instanceColor.needsUpdate=true;
   changed=false;
   for(let j=0;j<signals.length;j++){
     const l=signals[j],on=l.b[l.which];
     if(on===l.on)continue;
     changed=true;l.on=on;walk.setColorAt(j,col.setRGB(on?1:0,0,0))
   }
   if(changed)walk.instanceColor.needsUpdate=true
 }
}
