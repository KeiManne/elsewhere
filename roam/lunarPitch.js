const {min,max,abs,cos,sin,PI,round,hypot}=Math;
const ease=a=>{a=min(1,max(0,a));return a*a*(3-2*a)};
const impact=1.95,windowSize=.184;

// Carry ends at first contact with the same crater that the pilot can walk
// across. Early shots go through midwicket, late ones go fine to third man.
export function driveBall(time,height,site,base){
 const timing=(time-impact)/windowSize;
 if(abs(timing)>1)return null;
 const middle=1-timing*timing,yaw=timing*1.006;
 const pace=10+21*middle,up=1.34+middle*14.42;
 const vx=sin(yaw)*pace,vz=-cos(yaw)*pace;
 const {x,z}=site.field;
 const arc=t=>base+.87+t*(up-.5*site.gravity*t);
 let lo=0,hi=.045;
 while(hi<32&&arc(hi)>height(x+hi*vx,z-.79+hi*vz)+.062){lo=hi;hi+=.045}
 for(let i=0;i<10;i++){
   const m=(lo+hi)*.5;
   if(arc(m)>height(x+m*vx,z-.79+m*vz)+.062)lo=m;else hi=m
 }
 return {vx,vz,arc,span:hi,carry:round(pace*hi)}
}

export function lunarPitch(T,kit,site,base,height){
 const {box,tube,weld,rig,gold,white,black,alloy}=kit;
 const red=0xb21f20,green=0x24493e;
 // A roll-out strip pegged through the corners. The wicket at the far end
 // carries a twin-wheel bowling machine and a white sightscreen.
 for(let i=0;i<11;i++)box(3.29,.065,2.077,i%2?0x997757:0xb39266,0,.02,1.3-i*2.08);
 for(const side of [-1,1]){
   box(.13,.081,22.88,green,side*1.708,.024,-9.1);
   for(let i=0;i<=11;i++)tube(.045,.078,alloy,side*1.706,.045,2.28-i*2.066);
   for(const z of [-18.47,-.3])box(.046,.014,2.36,white,1.283*side,.062,z);
   for(const z of [-17.4,-1.32])box(.055,.019,1.21,white,side*.9,.069,z);
   for(const z of [-12.95,-5.27])box(.125,.051,8.1,0xa86429,2.46*side,.04,z);
   for(let j=0;j<9;j++)box(.059,.059,.27,black,2.46*side,.057,-1.38-1.936*j)
 }
 for(const z of [-19.21,-18.02,-1.17,.08])box(3.32,.015,.053,white,0,.061,z);
 for(let i=-1;i<=1;i++){
   tube(.023,.741,0xeee6c9,i*.112,.435,.163);
   for(const y of [.27,.345,.669])tube(.025,.04,red,i*.112,y,.163)
 }
 for(const side of [-1,1]){
   const x=side*2.54;
   tube(.069,4.3,alloy,x,2.135,-21.18);
   box(.48,.31,1.45,black,x,.166,-21.18);
   for(const z of [-20.77,-21.58])box(.545,.34,.097,gold,x,.174,z);
   box(.142,.18,1.3,alloy,.469*side,.175,-18.42);
   box(.117,1.24,.14,gold,.369*side,.743,-18.42,0,0,.157*side);
   tube(.28,.225,black,.323*side,1.203,-18.25,0,0,0);
   tube(.26,.229,red,.323*side,1.203,-18.25);
   tube(.18,.245,alloy,.323*side,1.203,-18.25)
 }
 for(let i=0;i<14;i++)box(5.05,.233,.079,0xede0be,0,.71+i*.253,-21.18,-.18);
 box(.93,.64,1.06,green,0,1.201,-18.93);
 box(.69,.49,.069,black,0,1.201,-18.36);
 for(const s of [-1,1]){
   for(let i=0;i<4;i++)tube(.31,.133,i%2?white:red,.23*s,1.51+i*.13,-19.03)
 }
 for(let i=0;i<32;i++){
   const a=i*PI/16,x=15*sin(a),z=23*cos(a)-6;
   tube(.031,1.22,alloy,x,.61,z);
   tube(.053,.33,i%2?red:white,x,1.15,z)
 }
 // A black flight case doubles as the distance board.
 box(2.93,1.36,.21,black,-3.29,1.61,-2.78);
 for(let i=0;i<2;i++){
   tube(.055,1.42,alloy,-4.36+i*2.14,.73,-2.78);
   box(.21,.12,.85,black,-4.36+i*2.14,.08,-2.78);
   box(2.97,.066,.242,gold,-3.29,1.61+.671*(2*i-1),-2.78)
 }
 weld();
 const lamp=new T.Mesh(new T.SphereGeometry(.153,16,10),new T.MeshBasicMaterial({color:0xff2e16}));
 rig.add(lamp);lamp.position.set(0,2.157,-18.97);
 const leds=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:new T.Color(3,1.25,.24)}),21);
 rig.add(leds);leds.frustumCulled=false;
 function score(v){
   const segments=[63,6,91,79,102,109,125,7,127,111],o=new T.Object3D();
   leds.count=0;
   for(let d=0;d<3;d++){
     const mask=segments[v%10];v=Math.floor(v/10);
     for(let i=0;i<7;i++){
       if((mask&(1<<i))===0)continue;
       const x=[0,1,1,0,-1,-1,0][i],y=[2,1,-1,-2,-1,1,0][i];
       o.position.set(-3.29+(1-d)*.773+.263*x,1.61+.22*y,-2.662);
       o.scale.set(x?.075:.479,x?.389:.069,.022);o.updateMatrix();leds.setMatrixAt(leds.count++,o.matrix)
     }
   }
   leds.instanceMatrix.needsUpdate=true
 }
 for(const x of [-.056,.056])tube(.013,.127,gold,x,0,0,0,0,PI/2);
 const bails=weld();bails.position.set(0,.82,.163);
 const ball=new T.Mesh(new T.SphereGeometry(.084,22,14),new T.MeshStandardMaterial({color:0xed2012,roughness:.35,emissive:0x960e03}));
 const seam=new T.Mesh(new T.TorusGeometry(.084,.004,6,26),new T.MeshBasicMaterial({color:white}));
 ball.add(seam);ball.castShadow=true;ball.visible=false;rig.add(ball);
 box(.142,.746,.059,0xe1aa59,0,-.526,0);
 box(.117,.625,.027,0xb98438,0,-.514,.033);
 box(.118,.23,.079,green,0,-.342,0);
 for(let i=0;i<3;i++)box(.071,.012,.083,white,0,-.308-.031*i,0,0,-.43);
 tube(.023,.358,black,0,-.02,0);
 const bat=weld();bat.visible=false;
 function begin(api,camera,complete){
   const saved='km.sol.oval.v1';
   let best=max(0,min(999,Number(api.storage.getItem(saved))|0));
   score(best);
   let time=-1,hit=null,swing=-1,captured=false,count=0;
   const view=camera.quaternion.clone(),eye=camera.position.clone(),aim=new T.Vector3();
   const at=(x,y,z)=>aim.set(x,y,z).add(rig.position);
   function exit(){
     time=-1;ball.visible=bat.visible=false;
     bails.position.set(0,.82,.163);bails.rotation.set(0,0,0);
     lamp.material.color.set(0xff3314);
     camera.position.copy(eye);camera.quaternion.copy(view)
   }
   function act(){
     if(time<0){
       eye.copy(camera.position);view.copy(camera.quaternion);
       captured=false;swing=-1;hit=null;time=0;count=0;
       bat.visible=true;api.foley('gear',.57);api.note('Swing as the red ball reaches the white line.',1.56);
       return
     }
     if(captured||swing>=0||time>impact+windowSize)return;
     swing=time;
     hit=driveBall(swing,height,site,base);
     if(hit){
       ball.visible=true;api.foley('smack',.97);api.foley('knock',.89);api.note('');
       complete()
     }else api.foley('swing',.74)
   }
   function step(dt,t){
     if(time<0)return;
     camera.position.copy(at(0,1.582,1.258));
     const previous=time;time+=dt;
     const release=impact-1.297;
     if(previous<release&&time>=release)api.foley('latch',.75);
     lamp.material.color.setHex(time<release?0xff3711:0x56ffbd);
     let blend=ease(time/.42),u=max(0,(time-release)/(impact-release));
     const age=swing>=0?time-swing:0;
     if(hit){
       const sec=min(hit.span,age+.5*max(0,age-.24)**2*2.08);
       const x=hit.vx*sec,z=-.79+hit.vz*sec,y=hit.arc(sec)-base;
       ball.position.set(x,y,z);
       const track=api.reduced?0:ease((age-.12)/.48)*ease((sec-1)/4);
       if(track){
         const trail=max(0,sec-1.13);
         const a=trail*hit.vx+1.91,b=trail*hit.vz-.79;
         const floor=height(a+site.field.x,b+site.field.z)-base;
         camera.position.lerp(at(a,max(floor+3.4,hit.arc(trail)-base+2.51),b),track)
       }
       if(sec>=hit.span){
         if(!captured){
           if(hit.carry>best){best=min(999,hit.carry);api.storage.setItem(saved,String(best))}
           score(best);captured=true;api.foley('moonBoot',.58);
           api.note(hit.carry>28?'Six. '+hit.carry+' metres. You’re fetching that.':hit.carry+' metres. Best so far, '+best+'.',3.45)
         }
         count+=dt
       }
       ball.scale.setScalar(1+min(3,sec*.993));bat.visible=age<.48;
       if(count>.52)blend=1-ease((count-.52)/.56)
     }else{
       const flight=u<.8?u*1.123:.8984+.508*(u-.8);
       ball.position.set(.12+.092*flight,.995+.447*flight-.6*flight*flight,-18.17+17.38*flight);
       ball.visible=time>=release;
       if(time>impact+windowSize){
         const f=min(1,(time-impact-windowSize)*1.33);
         bails.position.set(-.61*f,.82+1.436*f-2.16*f*f,.163+2.72*f);bails.rotation.y=12*f;
         if(!captured)captureMiss()
         count+=dt;blend*=1-ease((count-.72)/.54);
         ball.visible=false
       }
       ball.scale.setScalar(1)
     }
     const sweep=swing<0?0:ease(age/.21);
     bat.position.set(.289-.611*sweep,1.21+sweep*.113,.41-sweep*.71);
     bat.rotation.set(.31+1.676*sweep,.15,.19-1.34*sweep,'ZXY');
     ball.rotation.y=time*8.16;ball.rotation.x=time*2.61;
     if(hit&&!api.reduced)camera.lookAt(at(ball.position.x,ball.position.y,ball.position.z));
     else camera.lookAt(at(0,.322,-4.25));
     if(api.reduced)blend=blend===0?0:1;
     camera.position.lerp(eye,1-blend);camera.quaternion.slerp(view,1-blend);
     if(count>1.27)exit()
   }
   function captureMiss(){
     captured=true;api.foley('knock',.73);api.foley('rattle',.77);api.note('Bowled. Have another go.',2.6)
   }
   return {step,act,exit,get playing(){return time>=0},get use(){return time<0?'Face a ball':swing<0&&time<impact+windowSize?'Swing':''},
     get caption(){return hit?round(min(hit.carry,hypot(ball.position.x,ball.position.z)))+' m   Best '+best+' m':best?'Best drive   '+best+' m':time>=0?'Swing over the line':'Lunar gravity   1.62 m/s²'}}
 }
 return {begin,blocks:[[0,-18.37,.91],[-3.29,-2.78,1.73],[-2.53,-21.18,.73],[2.53,-21.18,.73],[0,.16,.48]]}
}
