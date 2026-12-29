import {masonry} from './civic.js';
import {grasp} from './grasp.js';

const {PI,min,max,hypot}=Math;
const centre=.594;
const ease=t=>{const f=max(0,min(1,t));return f*f*(3-2*f)};

// Work in the handle's coordinates. The red crossbar runs between two
// brass cheeks, leaving enough space for the knuckles above the bar.
function bellHand(T,parent,mat,shared){
 const wrist=[47,-11,83];
 const palm=pads=>grasp(T,wrist,.422,.04,pads,-1,.14);
 const closed=palm([
   [[-16,18,22],[-.67,-.67,-.37],[-28,58,24]],
   [[-24,25,11],[-.28,.07,.96],[-9,34,-57]],
   [[-25,3,15],[-.14,.05,.99],[-13,6,-55]],
   [[-23,-17,11],[-.19,-.05,.98],[-11,-18,-51]],
   [[-18,-36,7],[-.41,-.03,.91],[-1,-37,-42]]
 ]);
 const open=palm([
   [[-16,44,33],[-.71,.16,-.44],[-26,62,18]],
   [[-36,33,-36],[-.91,.16,.23],[23,38,-89]],
   [[-42,7,-38],[-.97,.08,.26],[24,6,-82]],
   [[-38,-20,-36],[-.93,-.13,.32],[11,-27,-72]],
   [[-29,-40,-27],[-.86,-.19,.48],[12,-53,-68]]
 ]);
 const p=closed.attributes.position,skin=new T.Color(0xb8754c),tint=[];
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),r=hypot(x,z);
   if(r>0&&r<.022)p.setXYZ(i,x*.022/r,p.getY(i),z*.022/r);
   const shade=(.48+.52*ease((r-.02)/.024))*(.69+.31*ease((z+.035)/.071));
   tint.push(skin.r*shade,skin.g*shade,skin.b*shade,12)
 }
 closed.deleteAttribute('color');closed.deleteAttribute('finish');
 closed.setAttribute('dye',new T.Float32BufferAttribute(tint,4));
 closed.computeVertexNormals();
 const fingers=['position','normal'].map(key=>{
   const attr=closed.attributes[key];attr.setUsage(T.DynamicDrawUsage);
   return {attr,end:attr.array.slice(),start:open.attributes[key].array}
 });
 open.dispose();
 const hand=new T.Mesh(closed,mat);
 hand.receiveShadow=true;parent.add(hand);
 let bicep,cuff;
 if(shared?.bicep){
   bicep=shared.bicep.clone();cuff=shared.cuff.clone();parent.add(bicep,cuff)
 }else{
   const upper=masonry(T,parent,mat),sleeve=masonry(T,parent,mat);
   const leather=0xb514d50,welt=0xbb69873,hem=0xb272434;
   upper.turn(0,0,0,[[-.072,0],[-.06,.058],[-.039,.072],[.02,.081],[.058,.077],[.077,.085],
     [.088,.086],[.118,.081],[.192,.093],[.24,.091],[.279,.103],[.311,.101],[.367,.061],[.375,0]],leather,18);
   sleeve.turn(0,0,0,[[-.008,.029],[-.005,.043,hem],[.001,.044,welt],[.005,.044],[.008,.042],
     [.036,.043],[.038,.044,welt],[.041,.044],[.043,.042],[.055,.041],[.056,.049,hem],
     [.065,.053],[.076,.057],[.084,.052],[.102,.051],[.116,.057],[.13,.06],[.14,.057],
     [.167,.062],[.232,.068],[.269,.073],[.28,.069],[.305,.075],[.348,.064],[.369,0]],leather,24,.91);
   bicep=upper.finish(false);cuff=sleeve.finish(false);
   if(shared){shared.bicep=bicep;shared.cuff=cuff}
 }
 const up=new T.Vector3(0,1,0),shoulder=new T.Vector3(-.23,1.995,.59);
 const elbow=new T.Vector3(),joint=new T.Vector3(),axis=new T.Vector3(),pole=new T.Vector3();
 let old=-1;
 return (age,y)=>{
   const reach=ease(age/.235)*ease((.82-age)/.268),curl=ease((age-.124)/.109)*ease((.641-age)/.123);
   hand.visible=cuff.visible=bicep.visible=reach>0;
   if(!hand.visible)return;
   if(old!==curl){
     for(const {attr,end,start} of fingers){
       for(let i=0;i<end.length;i++)attr.array[i]=start[i]+curl*(end[i]-start[i]);
       attr.needsUpdate=true
     }
     old=curl
   }
   hand.position.set(-.157+.375*reach,y-.108-.769*(1-reach),centre+.109*(1-reach));
   hand.rotation.x=PI/2-.72*(1-reach);
   joint.set(-.047,-.011,.083).applyQuaternion(hand.quaternion).add(hand.position);
   axis.subVectors(joint,shoulder);
   const len=axis.length();axis.normalize();
   pole.set(-.4,-.69,-1);
   pole.addScaledVector(axis,-axis.dot(pole)).normalize();
   elbow.lerpVectors(shoulder,joint,.5).addScaledVector(pole,Math.sqrt(max(0,.322*.322-.25*len*len)));
   bicep.position.copy(elbow);cuff.position.copy(joint);
   bicep.quaternion.setFromUnitVectors(up,axis.subVectors(shoulder,elbow).normalize());
   cuff.quaternion.setFromUnitVectors(up,axis.subVectors(elbow,joint).normalize())
 }
}

// Follow the first gong with a quick friendly double-ding when the
// driver spots a runner and holds the doors open an extra beat.
export function courtesyDing(car,dt){
 const left=car.courtesy||0;
 if(!left)return false;
 car.courtesy=max(0,left-dt);
 if(car.courtesy===0){car.ringing=true;return true}
 return false
}

export function bell(T,parent,mat,shared){
 const rope=masonry(T,parent,mat);
 const brass=0xae1af61,enamel=0x9cd381e;
 for(const s of [-1,1])rope.bar(.218,0,centre,.218,.104,1.921*s,.0095,0x997361e,10);
 let handle;
 if(shared?.handle){
   handle=shared.handle.clone();parent.add(handle)
 }else{
   const knob=masonry(T,parent,mat);
   for(const s of [-1,1]){
     const z=centre+s*.084;
     knob.bar(.218,-.014,centre,.218,-.039,z,.009,brass,8);
     knob.bar(.218,-.039,z,.218,-.108,z,.009,brass,8);
     knob.bar(.218,-.108,z-s*.011,.218,-.108,z+s*.011,.023,brass,14)
   }
   knob.turn(.218,0,centre,[[-.031,0],[-.028,.016],[-.013,.021],[.002,.019],[.014,.011],[.018,0]],brass,12);
   knob.bar(.218,-.108,centre-.08,.218,-.108,centre+.08,.022,enamel,18);
   handle=knob.finish(false);
   if(shared)shared.handle=handle
 }
 const cord=rope.finish(false),pose=bellHand(T,parent,mat,shared);
 const points=cord.geometry.attributes.position,rest=points.array.slice();
 // Move only the centre of the rope. Both far ends stay attached and
 // the weave keeps its original thickness even at full extension.
 let old;
 return (car,dt,reduced)=>{
   courtesyDing(car,dt);
   const last=car.pull||0;
   car.pull=max(0,last-dt);
   if(last>.504&&car.pull<=.504)car.ringing=true;
   const age=.82-car.pull;
   const tug=reduced?0:ease((age-.235)/.125)*ease((.563-age)/.18);
   if(old!==tug){
     for(let i=0;i<points.count;i++)if(Math.abs(points.getZ(i)-centre)<.05)points.setY(i,rest[i*3+1]-.131*tug);
     points.needsUpdate=true;old=tug
   }
   cord.position.y=2.57;
   handle.position.y=2.57-.131*tug;
   pose(reduced?0:age,handle.position.y)
 }
}
