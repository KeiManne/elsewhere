import {armPose,fabric} from './houseShift.js';
import {portrait} from './housePortrait.js';
import {receipt,slide,paperBeat,palmOnCounter} from './afterglow.js';
import {register} from './register.js';
import {top} from './counterRoom.js';
import {scenery} from './boardwalk.js';
const {min,max,exp,PI}=Math;
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));

// The counter stays visible through the shop window. Only a customer
// coming back from Boris needs the first-person arm and printed receipt.
export function checkout(T,room,clerk,api,enamel){
 const till=register(T,room,enamel),{head,body}=clerk;
 const drawer=new T.Group();room.add(drawer);
 const tray=scenery(T,drawer);
 tray.box(0,0,0,.565,.049,.28,0x2c2526);
 tray.box(0,.019,-.153,.586,.076,.029,0x645754);
 for(let j=-1;j<2;j++){
   tray.box(j*.18,.029,0,.161,.011,.211,j===1?0x9d6647:0x587257);
   tray.box(j*.18,.041,.025,.018,.012,.137,0xa68b57)
 }
 tray.finish();drawer.visible=false;
 const name=document.createElement('canvas');name.width=256;name.height=90;
 const c=name.getContext('2d');
 c.fillStyle='#fff2cb';c.fillRect(0,0,256,90);
 c.fillStyle='#94291b';c.fillRect(0,0,256,40);
 c.textAlign='center';c.fillStyle='#fff2cb';c.font='bold italic 39px Georgia';c.fillText('Afterglow',128,31);
 c.fillStyle='#2d1d21';c.font='bold 36px sans-serif';c.fillText('NIGHT SHIFT',128,80);
 const map=new T.CanvasTexture(name);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const tag=new T.Mesh(new T.PlaneGeometry(.09,.0316),new T.MeshBasicMaterial({map,color:0xd1c5b4}));
 tag.position.set(-.048,.353,-.201);tag.rotation.set(0,PI,-.068);body.add(tag);
 const express=head.children.some(o=>o.geometry?.attributes.muscle)?portrait(T,head):null;
 fabric(T,clerk,null,true);
 const right=clerk.limbs[1],pose=armPose(T),loadPalm=palmOnCounter(T,room,right.wrist);
 const basis=new T.Matrix4(),local=new T.Matrix4(),target=new T.Vector3(),rotation=new T.Quaternion(),axis=new T.Quaternion();
 const angle=new T.Euler(),guide=new T.Vector3(.5,-.84,.33);
 let paper,copy=0,attention=0;
 function prepare(){
   till.light();loadPalm();
   if(api.has('boss')&&!paper)paper=receipt(T,room,api,till)
 }
 function reset(){
   paper?.clear();copy=attention=0;
   drawer.visible=false;till.readout.value=api.has('holdup')?1:0
 }
 function serve(){
   prepare();
   const offer='Keep the receipt. I’ve got a copy.';
   api.speak('Clerk',offer);
   copy=api.spokenLine===offer?2:3;
   paper.clear()
 }
 function work(dt,time,age,opening,chat,knows,point,motion){
   drawer.visible=opening>.001;
   drawer.position.set(-3.652,1.13,2.834-.25*opening);
   till.readout.value=copy?2:api.has('holdup')&&age>.25?1:0;
   if(!chat&&copy){copy=0;paper.clear()}
   const t=copy?max(0,time):0,delayed=motion?.delay??0;
   const press=api.reduced||age>=1.31?0:smooth(age/.234)*(1-smooth((age-.39)/.862));
   const pass=copy?smooth((t-.131)/.54)*(1-smooth((t-delayed-1.624)/.68)):0;
   const down=smooth((t-.548)/.266)*(1-smooth((t-delayed-1.49)/.202));
   // Before the paper has moved, the leading fingertips are just ahead
   // of the cutter. Follow the tape at the same speed until the release.
   const move=motion?.push??0;
   const interest=api.reduced?0:max(pass,press);
   attention+=(interest-attention)*(1-exp(-dt*(interest>attention?21:11)));
   head.rotation.x-=.394*attention;
   head.rotation.y-=.47*attention;
   body.rotation.y-=.114*attention;
   body.rotation.x-=(.128+.097*move)*attention;
   clerk.root.position.x=-2.997+(api.reduced?0:.079*move*pass);
   if(express)express(dt,api.spokenLine,time,api.mouth('Clerk'),knows,.39*attention-.66*point,knows*.77);
   else head.talk(api.mouth('Clerk'),knows,.39*attention-.66*point);
   // Solve the wrist in torso space after the idle breath, lean and
   // turn. The arm has a fixed length even when the cashier leans in.
   body.updateWorldMatrix(true,false);
   local.copy(body.matrixWorld).invert().multiply(room.matrixWorld);
   axis.setFromRotationMatrix(basis.extractRotation(local));
   const grip=api.reduced?0:pass;
   const stroke=api.reduced?0:down;
   const u=grip*move;
   const x=-3.076-.319*press-.024*grip+slide*u;
   const y=top+.091+.198*press+.048*grip-.106*stroke;
   const z=2.555-.076*press+.142*grip;
   target.set(x,y,z).applyMatrix4(local);
   angle.set(0,-1.052-.658*press+.608*grip,.5*PI-.293+.031*press+.106*grip+.187*stroke,'YXZ');
   rotation.setFromEuler(angle).premultiply(axis);
   pose(right,target,rotation,0,guide);
   till.palm.set(x+.126*grip,y-.03,z+.042);
   if(copy)paper.show(motion,copy)
 }
 return {prepare,light:till.light,work,serve,reset,get copy(){return copy},
   motion(time){return copy?paperBeat(max(0,time),copy):null}}
}
