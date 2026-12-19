// A street performance lives in its owner's coordinates. The actors can
// still turn, talk and dodge traffic, and leave the scene with the crowd.
const {min,max,PI,sin,cos,sqrt,abs}=Math;
const clamp=x=>min(1,max(0,x));
function smooth(a,b,x){
 const u=clamp((x-a)/(b-a));return u*u*(3-2*u)
}
export function grip(T,{limbs,body}){
 const down=new T.Vector3(0,-1,0),v=new T.Vector3(),guide=new T.Vector3(),forearm=new T.Vector3(),q=new T.Quaternion(),hand=new T.Quaternion();
 const level=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),PI/2);
 // Place the palm at a prop using the original arm lengths. The elbow
 // follows a pole vector behind the shoulder to keep its bend consistent.
 return function hold(side,x,y,z,weight=1,grasp=null,pole=null){
   const {arm,elbow,wrist,fingers}=limbs[side>0?1:0];
   const length=wrist?.27:.327;
   // For a curling hand, solve to the wrist then lay the palm along -Z.
   if(wrist&&!grasp)z+=.068;
   v.set(x,y,z).sub(body.position).applyQuaternion(q.copy(body.quaternion).invert());
   if(grasp)v.divide(body.scale);
   v.sub(arm.position);
   const d=max(.064,min(.296+length,v.length())),along=(.297**2-length**2+d*d)/(2*d);
   v.normalize();
   if(pole)guide.copy(pole);
   else guide.set(side*.41,-.84,.65);
   guide.addScaledVector(v,-guide.dot(v)).normalize();
   guide.multiplyScalar(sqrt(max(0,.297**2-along**2))).addScaledVector(v,along);
   forearm.copy(v).multiplyScalar(d).sub(guide).normalize();
   q.setFromUnitVectors(down,guide.normalize());
   arm.quaternion.slerp(q,weight);
   q.invert().multiply(hand.setFromUnitVectors(down,forearm));
   elbow.quaternion.slerp(q,weight);
   if(wrist){
     q.copy(body.quaternion).multiply(hand).invert().multiply(grasp||level);
     wrist.quaternion.identity().slerp(q,weight);
     fingers.rotation.z=-side*weight*(grasp?1.58:side<0?.89:1.45)
   }
 }
}
export function streetAct(T,i,actor){
 if(i!==2&&i!==7&&i!==8)return;
 const {root,body,limbs,head}=actor,stage=new T.Group();
 stage.visible=false;root.add(stage);
 const paints=new Map();
 function part(parent,shape,tint,x=0,y=0,z=0){
   if(!paints.has(tint))paints.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.64}));
   const mesh=new T.Mesh(shape,paints.get(tint));mesh.position.set(x,y,z);
   mesh.castShadow=mesh.receiveShadow=true;
   parent.add(mesh);return mesh
 }
 const ball=(p,r,tint,...v)=>part(p,new T.SphereGeometry(r,16,10),tint,...v);
 const box=(p,w,h,d,tint,...v)=>part(p,new T.BoxGeometry(w,h,d),tint,...v);
 const group=(parent,...xyz)=>{const obj=new T.Group();parent.add(obj);if(xyz.length)obj.position.set(...xyz);return obj};
 const hold=grip(T,actor);
 const ink=0x211c2b,white=0xfff4df,red=0xdd3026,orange=0xf27616;
 function basketball(){
   const r=.148,b=ball(stage,r,0xf26914);
   for(let j=0;j<3;j++){
     const ring=part(b,new T.TorusGeometry(r,.0042,5,32),ink);
     ring.rotation.set(j===1?PI/2:0,j===2?PI/2:0,0)
   }
   return (t,side)=>{
     // Two ordinary dribbles. The last one comes up under the chin.
     const hit=2.03,clock=t-hit,dribble=t<1.46?abs((t%.73)/.365-1):0;
     const up=clamp((t-1.46)/.57),impact=smooth(-.02,.089,clock)*(1-smooth(.18,.72,clock));
     let x=.436*side*(1-up),z=-.326+.117*up;
     let y=r+(t<1.46?.724*(1-dribble**2):1.502*up*(2-up));
     if(clock>=0){
       const fall=clamp(clock/.601);
       y=r+1.502*(1-fall*fall);
       if(clock>.601){
         const bounce=clock-.601;
         if(bounce<.55)y+=.361*(1-(bounce/.275-1)**2);
         else if(bounce<.82)y+=.086*(1-((bounce-.55)/.135-1)**2)
       }
       x=-side*.484*smooth(0,1.68,clock);z=-.209-1.368*(1-Math.exp(-1.9*clock))
     }
     b.position.set(x,y,z);b.rotation.set(3.5*min(t,hit)-6*(1-Math.exp(-max(0,clock)*2)),min(t,3.5)*.97,.18);
     const slap=smooth(1.42,1.91,t)*(1-smooth(2.5,3.2,t));
     const palm=1.025-.054*cos(t*2*PI/.73);
     body.rotation.x-=.092*(1-slap);body.rotation.x+=.23*impact;
     hold(side,side*(.436+.097*slap),palm+.37*slap,-.33+.16*slap,1-smooth(2.48,3.76,t));
     hold(-side,-side*.25,1.57,-.36,smooth(1.84,2.28,t)*(1-smooth(2.6,3.4,t)));
     head.rotation.x+=.37*impact-.485*(1-slap)*(1-smooth(4,4.8,t));
     head.rotation.y+=side*.28*smooth(2.2,3.03,t);
     head.rotation.z+=side*.12*impact
   }
 }
 function iceCream(){
   const cone=part(stage,new T.ConeGeometry(.085,.24,16),0xe29335);
   cone.rotation.z=PI;
   const scoop=group(stage);
   ball(scoop,.094,0xff8ca6);
   ball(scoop,.08,0x90dbb4,0,.103,0);
   const gull=group(stage),wings=[];
   ball(gull,.126,white).scale.set(1.47,.77,.74);
   ball(gull,.084,white,.152,.088,0);
   const tail=ball(gull,.086,white,-.165,.025,0);
   tail.scale.set(1.64,.207,.86);tail.rotation.z=-.209;
   for(const s of [-1,1]){
     ball(gull,.014,ink,.181,.104,.069*s);
     const pivot=group(gull,0,.061,.056*s);
     // A bowed leading edge and swept dark primary feathers.
     const wing=new T.BufferGeometry(),points=[],indices=[],colors=[];
     for(const [span,high,front,back] of [[0,0,.098,-.096],[.127,.047,.085,-.12],[.259,.084,.077,-.081],[.37,.083,.04,-.064],[.438,.072,-.008,-.083],[.55,.016,-.102,-.104]]){
       const k=points.length/3,tint=span>.4?.042:1;
       points.push(front,high,span*s,back,high-.021,span*s);
       colors.push(.84*tint,.93*tint,tint,.55*tint,.69*tint,.76*tint);
       if(k)indices.push(k-2,k-1,k,k,k-1,k+1)
     }
     wing.setAttribute('position',new T.Float32BufferAttribute(points,3));
     wing.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     wing.setIndex(indices);wing.computeVertexNormals();
     const feather=part(pivot,wing,0xffffff);
     feather.material.side=T.DoubleSide;feather.material.vertexColors=true;
     wings.push(pivot)
   }
   part(gull,new T.ConeGeometry(.033,.132,8),orange,.245,.067,0).rotation.z=-1.7;
   return (t,side)=>{
     const snatch=1.922,clock=t-snatch;
     const lick=smooth(.26,1.59,t)*(1-smooth(2.06,2.34,t)),check=smooth(3.29,4,t);
     const x=side*(.368-.232*lick-.166*check),y=1.182+.226*lick+.083*check,z=-.387+.052*lick;
     const tilt=smooth(2.07,2.34,t)*(1-smooth(2.79,3.43,t));
     body.rotation.z+=side*.168*tilt;
     hold(side,x,y,z);
     hold(-side,-side*.426,1.778,-.27,tilt);
     cone.position.set(x,y,z);
     const u=clamp(abs(clock)/1.94);
     // The cone stays in the hand. Both scoops move with the beak after contact.
     const grabX=side*(.136+clock*3.84),grabY=1.595+2.19*u*u,grabZ=-.335-.86*u;
     gull.position.set(grabX-.246*side,grabY+.045,grabZ);
     gull.rotation.y=side===1?0:PI;
     gull.rotation.z=-.23+.47*u;
     gull.visible=clock<2.14;
     wings.forEach((wing,j)=>wing.rotation.x=(j?1:-1)*(.74*sin(clock*19)-.185));
     scoop.visible=gull.visible;
     if(clock<=0)scoop.position.set(x,y+.146,z);
     else scoop.position.set(grabX,grabY-.041,grabZ);
     head.rotation.x+=-.204+.618*tilt-.23*check;
     head.rotation.y+=-side*.854*tilt;
   }
 }
 function press(){
   const bar=group(stage);
   part(bar,new T.CylinderGeometry(.027,.027,2.22,12),0xbcc8cf).rotation.z=PI/2;
   const weights=[];
   for(const s of [-1,1]){
     const plate=group(stage);
     for(const [radius,length,tint] of [[.33,.132,s<0?0x19739a:red],[.19,.145,ink],[.077,.175,0xeece80]]){
       part(plate,new T.CylinderGeometry(radius,radius,length,20),tint).rotation.z=PI/2
     }
     weights.push(plate)
   }
   // Front camera, live. Both plates roll away during the recording.
   const phone=group(stage,.87,0,-1.565);
   for(const s of [-1,1])box(phone,.023,.794,.023,ink,s*.125,.38,0).rotation.z=s*.322;
   box(phone,.037,.623,.037,ink,0,.965,0);
   box(phone,.31,.173,.042,ink,0,1.319,0);
   ball(phone,.026,red,.105,1.345,-.021);
   return (t,side)=>{
     const lift=smooth(.278,1.09,t)*(1-smooth(3.25,3.94,t))+.19*smooth(4.12,4.6,t);
     const tilt=side*(-.29*smooth(1.32,1.756,t)+.62*smooth(1.977,2.295,t)-.33*smooth(2.58,3.13,t));
     const y=1.364+.635*lift-.26*abs(tilt),z=-.354+.289*smooth(1.886,2.013,y);
     bar.position.set(0,y,z);bar.rotation.z=tilt;
     body.rotation.z+=tilt*.44;
     for(const s of [-1,1]){
       hold(s,s*.318*cos(tilt),y+s*.318*sin(tilt),z);
       const plate=weights[s<0?0:1],q=t-(s===side?1.4:1.978);
       const slip=smooth(0,.392,q),fall=clamp((q-.392)/.574),roll=smooth(.96,2.049,q);
       const drop=s===side?-.29:.33;
       const a=q<.392?tilt:side*drop*(1-fall);
       const cy=y+s*(.788+.419*slip)*sin(a);
       const wobble=.145*sin(9.79*roll)*(1-roll);
       const lean=a+wobble-s*roll*PI/2;
       plate.rotation.set(roll*2.12,0,lean,'ZXY');
       const bottom=.33*abs(cos(lean))+.087*abs(sin(lean));
       plate.position.set(s*(.788+.419*slip+.285*fall+.31*roll)*cos(a),
         q<.392?cy:bottom+1.264*(1-fall**2),z*(1-fall)-.44*fall-.78*roll)
     }
     head.rotation.y+=side*(smooth(1.42,1.82,t)-2*smooth(2.15,2.48,t)+smooth(2.9,3.47,t))*.83;
     head.rotation.x+=.164*lift-.57*smooth(1.76,2.42,t)*(1-smooth(3.389,4.01,t))
   }
 }
 const pose=i===2?basketball():i===7?iceCream():press();
 let time=0,side=i===8?-1:1,armed=true,seed=i*613,tempo=1;
 let said=false;
 return {
   // Leave the punchline to the player. A passer-by sees the act in silence.
   aside(){
     if(said||!stage.visible||time<2.32)return '';
     said=true;
     return i===2?'That’s my third rebound today. First one with my face.':
       i===7?'That gull knows what time I get paid.':'Please tell me I forgot to hit record.'
   },
   play(dt,d,interrupt,face){
     if(d>17||interrupt){stage.visible=false;armed=true;time=0;return false}
     if(armed&&d<11.3){
       armed=false;said=false;stage.visible=true;this.angle=face;
       seed=(Math.imul(seed,1664525)+1013904223)>>>0;
       side=seed&256?1:-1;tempo=.94+.12*(seed/4294967296)
     }
     if(!stage.visible)return false;
     time=min(5.36,time+dt*tempo);
     if(time>=5.36&&d>12){stage.visible=false;return false}
     return true
   },
   pose(){pose(time,side)}
 }
}
