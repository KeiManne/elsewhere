import {birds} from './shoreBird.js';
import {masonry} from './civic.js';
import {hold as fitted,wristAt} from './streetHands.js';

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
 return function hold(side,x,y,z,weight=1,grasp=null,pole=null,reach=null){
   const {arm,elbow,wrist,fingers}=limbs[side>0?1:0];
   const length=wrist?.27:(reach??.327);
   // For a curling hand, solve to the wrist then lay the palm along -Z.
   if(wrist&&!grasp)z+=.068;
   v.set(x,y,z).sub(body.position).applyQuaternion(q.copy(body.quaternion).invert());
   if(grasp||reach!=null)v.divide(body.scale);
   v.sub(arm.position);
   const d=max(.064,min(.296+length,v.length()));
   let along=(.297**2-length**2+d*d)/(2*d);
   v.normalize();
   if(pole)guide.copy(pole);
   else guide.set(side*.41,-.84,.65);
   guide.addScaledVector(v,-guide.dot(v)).normalize();
   // A fitted sleeve narrows along X and Z. Its child forearm inherits
   // that scale, so solve for the length along the actual elbow angle.
   const fitted=!wrist&&reach!=null;
   for(let j=0;j<(fitted?3:1);j++){
     forearm.copy(guide).multiplyScalar(sqrt(max(0,.297**2-along**2))).addScaledVector(v,along);
     q.setFromUnitVectors(down,forearm.normalize());
     forearm.multiplyScalar(-.297).addScaledVector(v,d).normalize();
     if(!fitted)break;
     forearm.applyQuaternion(hand.copy(q).invert()).divide(arm.scale);
     along=(.297**2-length**2/forearm.lengthSq()+d*d)/(2*d)
   }
   arm.quaternion.slerp(q,weight);
   if(fitted)q.setFromUnitVectors(down,forearm.normalize());
   else q.invert().multiply(hand.setFromUnitVectors(down,forearm));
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
 const hold=grip(T,actor),identity=new T.Quaternion(),point=new T.Vector3();
 const ink=0x211c2b,white=0xfff4df,red=0xdd3026;
 const paints=new Map(),cues=[],shadows=[],focus=new T.Vector3();
 function cue(at,kind,force,pan=0){cues.push({at,kind,force,pan})}
 function part(parent,shape,tint,x=0,y=0,z=0){
   if(!paints.has(tint))paints.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.64}));
   const mesh=new T.Mesh(shape,paints.get(tint));mesh.position.set(x,y,z);
   mesh.castShadow=mesh.receiveShadow=true;
   parent.add(mesh);return mesh
 }
 const group=(parent,name)=>{const obj=new T.Group();obj.name=name;parent.add(obj);return obj};
 const finish=new T.MeshStandardMaterial({vertexColors:true,roughness:.61});
 function solid(parent,make){
   const kit=masonry(T,parent,finish);make(kit);
   const mesh=kit.finish(),g=mesh.geometry,dye=g.attributes.dye,data=new Uint8Array(dye.count*3);
   for(let i=0;i<dye.count;i++)data.set([Math.round(255*dye.getX(i)),Math.round(255*dye.getY(i)),Math.round(255*dye.getZ(i))],i*3);
   g.deleteAttribute('dye');g.setAttribute('color',new T.Uint8BufferAttribute(data,3,true));return mesh
 }
 function fittedHand(parent,kind,s,x=0,angle=0){
   const palm=new T.Mesh(fitted(T,kind,s),new T.MeshStandardMaterial({vertexColors:true,color:actor.skin,roughness:.79}));
   palm.name='grip';palm.castShadow=palm.receiveShadow=true;
   parent.add(palm);palm.rotation.z=angle;palm.position.x=x;palm.updateMatrix();
   const wrist=wristAt(T,kind,s).applyMatrix4(palm.matrix);
   const arm=limbs[s<0?0:1];
   return function place(active=true){
     arm.wrist.visible=!active;palm.visible=active;
     if(!active)return;
     parent.updateMatrix();
     point.copy(wrist).applyMatrix4(parent.matrix);
     hold(s,point.x,point.y,point.z,1,identity)
   }
 }
 function open(s,x,y,z,reach,curl=.23){
   limbs[s<0?0:1].elbow.rotation.y=0;
   hold(s,x,y,z,reach);
   limbs[s<0?0:1].fingers.rotation.z=-s*reach*curl
 }
 function basketball(){
   const r=.123,b=group(stage,'basketball');
   shadows.push({prop:b,radius:r});
   const skin=new T.SphereGeometry(r,48,32),p=skin.attributes.position,col=[];
   // Curved channel seams and panels. The ball keeps spinning as it rebounds.
   const c=new T.Color();
   for(let j=0;j<p.count;j++){
     const x=p.getX(j)/r,y=p.getY(j)/r,z=p.getZ(j)/r;
     c.setHex(0xf37521).multiplyScalar(.86+.12*sin(134*x+86*y+50*z)+.07*cos(199*y-17*z));
     col.push(c.r,c.g,c.b)
   }
   skin.setAttribute('color',new T.Float32BufferAttribute(col,3));
   const shell=new T.Mesh(skin,finish);shell.castShadow=shell.receiveShadow=true;b.add(shell);
   for(let j=0;j<4;j++){
     const path=[];
     for(let k=0;k<48;k++){
       const a=k*PI/24;
       const q=j<2?0:(j===2?-1:1)*(.42+.19*cos(2*a));
       const v=new T.Vector3(q,sin(a)*sqrt(1-q*q),cos(a)*sqrt(1-q*q)).multiplyScalar(r-.0007);
       if(j===1)v.set(v.y,0,v.z);
       path.push(v)
     }
     part(b,new T.TubeGeometry(new T.CatmullRomCurve3(path,true),48,.0022,5,true),ink)
   }
   const hit=2.03,period=.73,drive=period*2;
   const rebounds=[[.595,.46],[.46,.31],[.31,.19],[.19,.096]];
   cue(0,'dribble',.95);cue(period,'dribble',.93);cue(drive,'dribble',1.25);
   cue(hit,'glove',1.13);
   let at=hit;
   for(const [offset] of rebounds){at+=offset;cue(at,'dribble',min(1,offset*1.74),-.28)}
   return (t,s)=>{
     const clock=t-hit,fall=max(0,clock),rise=clamp((t-drive)/(hit-drive));
     const q=t%period;
     let x=s*.432*(1-rise),z=-.321+.055*rise;
     let y=t<drive?4.905*q*(period-q):1.441*rise*(2-rise);
     let contact=t<drive?min(q,period-q):abs(t-drive);
     if(clock>=0){
       x=-s*.569*(1-Math.exp(-1.61*fall));z=-.266-1.38*(1-Math.exp(-1.68*fall));
       let age=fall;
       y=1.441*(1-(age/.595)**2);
       for(const [offset,interval] of rebounds){
         age-=offset;
         contact=min(contact,abs(age));
         if(age<0)break;
         y=max(0,4.905*age*(interval-age))
       }
     }
     const squash=.085*(1-smooth(0,.036,contact));
     b.scale.set(1+squash*.51,1-squash,1+squash*.51);
     b.position.set(x,r*(1-squash)+y,z);
     b.rotation.set(-3.1*min(t,hit)+9.56*(1-Math.exp(-1.49*fall)),s*.73*min(t,3.95),.2);
     focus.copy(b.position);
     if(clock>1.34)focus.lerp(point.set(0,1.66,0),smooth(1.34,1.93,clock));
     const slap=smooth(1.37,1.91,t),impact=smooth(-.015,.092,clock)*(1-smooth(.17,.68,clock));
     const watch=smooth(.26,.69,clock)*(1-smooth(1.87,2.53,clock));
     const rub=smooth(.057,.336,clock)*(1-smooth(.94,1.71,clock));
     body.rotation.x+=-.097*(1-slap)+.177*impact-.072*watch;
     body.rotation.y+=s*(-.142*(1-slap)+.126*watch);
     body.rotation.z+=s*(-.077*(1-slap)+.069*impact);
     const d=t<drive?abs(q-.365):.365;
     const press=1-smooth(.091,.28,d);
     const palm=1.013+(r*2+.013+y-1.013)*press;
     open(s,s*(.432+.071*slap),palm+.367*slap,-.30+.151*slap,1-smooth(.405,1.37,clock));
     head.rotation.x+=.323*impact-.426*(1-slap)-.552*watch;
     head.rotation.y+=s*(-.248*(1-slap)+.317*watch);
     head.rotation.z+=s*(.123*impact-.073*rub);
     // Rub the sore jaw in the head's own moving frame.
     head.updateMatrix();body.updateMatrix();
     point.set(-s*(.063+.012*sin(19*fall)),-.029,-.154).applyMatrix4(head.matrix).applyMatrix4(body.matrix);
     open(-s,point.x,point.y,point.z,rub,.67)
   }
 }
 function iceCream(){
   const cone=group(stage,'cone'),scoop=group(stage,'scoop');
   solid(cone,({turn,bar})=>{
     turn(0,0,0,[[-.14,.002],[-.074,.021],[-.07,.022,0x9d5327],[-.069,.024,white],
       [-.041,.028,0xee5554],[.015,.043,white],[.031,.048,red],[.034,.047,white],[.067,.057],
       [.074,.061,0xd38032],[.079,.06],[.08,.044,0xc67b2f],[.063,.034,0xa55421],[.018,.001,0x874327]],0xde9035,24);
     for(let j=0;j<18;j++){
       const a=PI*j/9;
       for(const sign of [-1,1])bar(.047*sin(a),.031,.047*cos(a),.058*sin(a+.265*sign),.068,.058*cos(a+.265*sign),.0024,0xffbc58,5)
     }
     turn(.014,.075,-.042,[[0,.011],[.006,.009],[.011,.002]],0xffcfc2,8);
     bar(.014,.075,-.054,.014,.047,-.052,.0045,0xffcfc2,7)
   });
   const left=fittedHand(cone,'cone',-1),right=fittedHand(cone,'cone',1);
   for(const [y,r,hex] of [[0,.065,0xf98c8d],[.072,.06,0x87d4be]]){
     const g=new T.SphereGeometry(r,28,19),p=g.attributes.position;
     for(let j=0;j<p.count;j++){
       point.fromBufferAttribute(p,j);
       const {x,y,z}=point;
       point.multiplyScalar(1+.039*sin(211*x+76*y)*cos(97*z)+.036*sin(125*z-99*y));
       p.setXYZ(j,point.x,point.y,point.z)
     }
     g.computeVertexNormals();part(scoop,g,hex,0,y,0);
   }
   solid(scoop,({bar})=>{
     for(let j=0;j<21;j++){
       const a=2.4*j,b=cos(j*31)*.9,r=.066*cos(b),x=r*sin(a),y=.071+.058*sin(b),z=r*cos(a);
       bar(x-.004*cos(a),y-.003,z+.004*sin(a),x+.004*cos(a),y+.003,z-.004*sin(a),.0027,j%3?0x824427:0xffecbc,5)
     }
   });
   const gull=birds(T,stage),turn=new T.Euler(),snatch=1.922;
   cue(snatch-.145,'wing',.86,-.64);cue(snatch,'sleeve',.92);
   cue(snatch+.168,'wing',1,.41);cue(snatch+.484,'wing',.58,.84);
   return (t,s)=>{
     const clock=t-snatch,steal=smooth(.036,.199,clock)*(1-smooth(.296,.76,clock));
     const lick=smooth(.26,1.59,t)*(1-smooth(.04,.38,clock));
     const chase=smooth(.095,.454,clock)*(1-smooth(.98,1.62,clock));
     const check=smooth(1.32,1.97,clock)*(1-smooth(2.44,3.1,clock));
     const twist=sin(7.6*clock)*check;
     const x=s*(.368-.232*lick-.216*check-.056*steal),y=1.182+.234*lick+.168*check+.011*steal;
     const z=-.387+.052*lick+.081*steal+.031*chase;
     // A late flinch. Look after the gull, turn the empty cone over, then
     // make eye contact with the one person who saw the whole thing.
     body.rotation.z+=s*(.09*steal-.04*check);
     body.rotation.y-=s*.43*chase;
     body.rotation.x+=.14*steal-.065*check;
     cone.position.set(x,y,z);cone.rotation.set(.223*lick+.312*check,-s*.75*twist,s*(.095*(1-lick)+.389*check+.321*steal));
     left(s<0);right(s>0);
     const shield=smooth(.052,.313,clock)*(1-smooth(.39,.942,clock));
     open(-s,-s*.414,1.686,-.349,min(1,shield+.12*chase),.28);
     const reach=.114;
     if(clock<=0){
       scoop.position.set(0,reach,0).applyQuaternion(cone.quaternion).add(cone.position);
       scoop.quaternion.copy(cone.quaternion)
     }
     if(clock<2.07){
       // At frame zero on the theft clock the bill meets a point just
       // inside the top scoop. Keep that point pinned through take-off.
       const u=clock/1.91,pitch=.59*u-.146,bank=-.35*u;
       const height=reach+.116;
       const ax=s*(.136+clock*3.84),ay=1.416+height*cos(.223)+2.74*u*u,az=-.335+height*sin(.223)-1.24*u*u;
       point.set(.248,.09,0).applyEuler(turn.set(bank,s===1?0:PI,pitch,'YZX'));
       gull.pose(0,ax-point.x,ay-point.y,az-point.z,turn.y,pitch,bank,1,1,clock*19+.586,0,0,0);gull.finish(1);
       if(clock>0){
         scoop.rotation.set(.223+.44*sin(3*clock),s*clock,-s*.72*sin(6*clock));
         point.set(0,.116,0).applyQuaternion(scoop.quaternion);
         scoop.position.set(ax,ay,az).sub(point)
       }
     }else gull.finish(0);
     scoop.visible=clock<2.07;
     focus.copy(scoop.position);
     if(clock>.47)focus.lerp(point.copy(cone.position).setY(1.59),smooth(.47,.87,clock));
     head.rotation.x+=-.197*lick+.404*chase-.407*check+.111*steal;
     head.rotation.y-=s*(.164*lick+.957*chase+.284*check);
     head.rotation.z+=s*(.094*check+.1*smooth(2.79,3.14,clock))
   }
 }
 function press(){
   const bar=group(stage,'barbell');
   solid(bar,({bar:rod})=>{
     rod(-1.105,0,0,1.105,0,0,.016,0xadb2bb,16);
     for(const s of [-1,1]){
       rod(s*.54,0,0,s*1.102,0,0,.027,0x879199,16);
       for(const a of [.175,.422,.489])rod(s*a,0,0,s*(a+.011),0,0,.017,ink,16);
       rod(s*.523,0,0,s*.576,0,0,.043,ink,20);
       rod(s*1.102,0,0,s*1.106,0,0,.024,red,16)
     }
   });
   const r=.263,w=.058,weights=[];
   for(const s of [-1,1]){
     const plate=group(stage,'weight');
     const hue=s<0?0x177392:0xc52b23,dark=s<0?0x114266:0x81182a;
     const tyre=solid(plate,({turn,bar,box})=>{
       turn(0,0,0,[[-w,.03],[-w,.061,0xdccab1],[-.051,.065,ink],[-.046,.2,hue],[-.055,.214,dark],
         [-.057,.252,hue],[-.046,r],[.046,r],[.057,.252],[.055,.214],[.046,.2,dark],[.051,.065,hue],
         [w,.061,ink],[w,.03,0xdccab1],[-w,.03,ink]],hue,36);
       for(const j of [-1,1]){
         for(let k=0;k<6;k++){
           const a=PI*k/3;
           bar(.094*sin(a),j*.046,.094*cos(a),.094*sin(a),j*.052,.094*cos(a),.011,ink,8)
         }
         box(0,j*.057,.235,.067,.004,.009,white)
       }
     });
     tyre.rotation.z=PI*.5;
     shadows.push({prop:plate,radius:r});
     weights.push({s,plate,take:fittedHand(bar,'brolly',s,s*.322,-s*PI*.5)})
   }
   const phone=group(stage,'tripod');phone.position.set(.843,0,-1.487);phone.rotation.y=-.487;
   solid(phone,({bar,box})=>{
     for(let j=0;j<3;j++){
       const a=PI*j*2/3,x=.31*cos(a),z=.31*sin(a);
       bar(x,.007,z,0,.764,0,.011,ink,8);
       bar(x*.55,.345,z*.55,0,.518,0,.007,0x635952,6)
     }
     bar(0,.541,0,0,1.244,0,.014,0x393745,10);
     box(0,1.257,0,.078,.043,.058,ink);
     box(0,1.34,0,.24,.132,.022,ink);
     box(0,1.34,.013,.22,.112,.004,0x394358);
     bar(.079,1.375,-.009,.079,1.375,-.015,.013,0x080c17,10);
     box(0,1.301,.016,.19,.004,.002,white)
   });
   const lamp=part(phone,new T.SphereGeometry(.009,10,8),red,-.085,1.374,.017);
   lamp.material.emissive.setHex(0xff0501);
   const release=.392;
   // Evaluate the moving sleeve at the release time too. The heavier end
   // starts dropping the instant its opposite plate leaves the bar.
   function barAt(t,s){
     const lift=smooth(.268,1.095,t)*(1-smooth(3.117,3.883,t));
     const tip=s*(-.29*smooth(1.32,1.756,t)+.62*smooth(1.846,2.295,t)-.33*smooth(2.47,2.974,t));
     return {lift,tip,y:1.348+.602*lift-.36*abs(tip)+.007*sin(31*t)*lift,z:-.358+.105*smooth(.84,.997,lift)-.326*abs(tip)}
   }
   for(const at of [1.4,1.978]){
     const s=at===1.4?1:-1;
     cue(at+.287,'sleeveSlide',.8,s*.46);cue(at+release+.505,'weight',1,s*.7);cue(at+release+.703,'weight',.35,s*.8);
     cue(at+release+1.797,'weight',.49,s*.8)
   }
   return (t,s)=>{
     const {lift,tip,y,z}=barAt(t,s);
     bar.position.set(0,y,z);bar.rotation.z=tip;
     body.rotation.z+=tip*.44;
     const look=smooth(1.47,1.839,t)-2*smooth(2.1,2.427,t)+smooth(2.933,3.47,t);
     const phoneCheck=smooth(3.394,3.937,t)*(1-smooth(4.64,5.21,t));
     body.rotation.y+=-.196*phoneCheck-.16*s*look;
     for(const {s:hand,plate,take} of weights){
       take();
       const start=hand===s?1.4:1.978,q=t-start,air=q-release;
       const slide=.756+.43*clamp(q/release)**2;
       if(air<0){
         plate.rotation.set(0,0,tip,'ZXY');
         plate.position.set(hand*slide*cos(tip),y+hand*slide*sin(tip),z);
         continue
       }
       const drop=barAt(start+release,s);
       const roll=max(0,air-.505);
       const spin=1-Math.exp(-2.54*air),topple=smooth(.54,1.292,roll);
       const lean=drop.tip*(1-smooth(0,.505,air))+hand*(.186*sin(11*roll)*(1-topple)-topple*PI/2);
       const bottom=r*abs(cos(lean))+w*abs(sin(lean));
       const height=drop.y+hand*slide*sin(drop.tip);
       // The projection of a tipping cylinder onto the ground changes
       // from its radius to half its thickness. Keep the rim in contact.
       const bounce=roll<.198?4.905*roll*(.198-roll):0;
       const travel=1-Math.exp(-1.4*roll);
       plate.rotation.set(-3.45*travel,0,lean,'ZXY');
       plate.position.set(hand*(slide*cos(drop.tip)+.79*spin+.141*topple),
         bottom+(height-bottom)*(1-clamp(air/.505)**2)+bounce,
         drop.z-.131*spin-.913*travel)
     }
     lamp.visible=sin(t*8)>.03;
     focus.copy(bar.position);
     if(t>1.58&&t<3.49)focus.copy(weights[t<2.49?s>0?1:0:s>0?0:1].plate.position);
     head.rotation.y-=s*look*.779+.362*phoneCheck;
     head.rotation.x+=.185*lift-.616*smooth(1.733,2.26,t)*(1-smooth(3.151,3.681,t))-.179*phoneCheck;
     head.rotation.z+=.112*phoneCheck
   }
 }
 const pose=i===2?basketball():i===7?iceCream():press();
 let time=0,side=1,armed=true,seed=i*613,tempo=1,said=false;
 function end(){
   if(stage.visible)for(const {wrist,fingers,elbow} of limbs){
     wrist.visible=true;wrist.quaternion.identity();fingers.quaternion.identity();elbow.rotation.y=0
   }
   stage.visible=false;return false
 }
 return {
   get focus(){return stage.visible&&time<3.7?focus:null},
   get shadows(){return stage.visible?shadows:null},
   get attention(){return smooth(3.87,4.86,time)},
   get load(){
     if(i===2)return (.47+.311*sin(time*PI/.73)**2)*(1-smooth(1.41,1.916,time))+.26*smooth(2.09,2.296,time)*(1-smooth(2.54,3.22,time));
     if(i===7)return .285*smooth(1.934,2.11,time)*(1-smooth(2.16,2.48,time));
     return .59*smooth(0,.221,time)*(1-smooth(.247,.754,time))+.19*smooth(3.471,3.838,time)*(1-smooth(3.915,4.27,time))
   },
   aside(){
     if(said||!stage.visible||time<2.32)return '';
     said=true;
     return i===2?'That’s my third rebound today. First one with my face.':
       i===7?'That gull knows what time I get paid.':'Please tell me I forgot to hit record.'
   },
   play(dt,d,interrupt,face,sound){
     if(d>17||interrupt){armed=true;time=0;return end()}
     if(armed&&d<11.3){
       armed=false;said=false;stage.visible=true;this.angle=face;
       seed=(Math.imul(seed,1664525)+1013904223)>>>0;
       side=seed&256?1:-1;tempo=.94+.12*(seed/4294967296)
     }
     if(!stage.visible)return false;
     const last=time;time=min(5.36,time+dt*tempo);
     if(time>=5.36&&d>12)return end();
     if(sound&&time>last&&d<14)for(const {at,kind,force,pan} of cues){
       if((at>last||!last&&!at)&&at<=time)sound(kind,force*(1-smooth(2,14,d)),side*pan)
     }
     return true
   },
   pose(){pose(time,side)}
 }
}
