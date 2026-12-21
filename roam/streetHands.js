import {grasp,rest} from './grasp.js';

const {sin,cos,max,min,sqrt,hypot}=Math;
const poses={
 coffee:{
   wrist:[68,-15,76],yaw:.36,roll:.03,side:1,
   pads:[
     [[-15,21,43],[-.87,-.27,-.19],[23,55,46]],
     [[-18,25,-41],[-.91,.02,.41],[32,27,-65]],
     [[-23,4,-37],[-.86,.01,.51],[27,4,-65]],
     [[-19,-16,-38],[-.89,-.09,.47],[29,-17,-65]],
     [[-10,-35,-40],[-.94,-.18,.29],[32,-33,-61]]
   ]
 },
 handset:{
   wrist:[63,-52,53],yaw:.66,roll:.18,side:-1,
   pads:[
     [[-4,4,16],[-.91,-.35,-.07],[-3,45,21]],
     [[-27,22,-14],[-.97,.1,.04],[16,19,-28]],
     [[-31,1,-14],[-.97,.07,.07],[18,1,-29]],
     [[-22,-20,-14],[-.94,.06,.14],[19,-27,-26]],
     [[-5,-43,-14],[-.97,-.03,.18],[21,-47,-26]]
   ]
 },
 brolly:{
   wrist:[49,-14,83],yaw:.4,roll:.04,side:1,
   pads:[
     [[-18,14,23],[-.57,-.72,-.36],[-22,62,21]],
     [[-24,23,10],[-.14,.05,.98],[-4,30,-58]],
     [[-23,2,14],[-.07,.05,.99],[-11,7,-54]],
     [[-21,-19,10],[-.15,-.04,.99],[-8,-17,-48]],
     [[-16,-38,4],[-.45,-.05,.89],[-1,-39,-41]]
   ]
 }
};

// Bake the hands in object space once. A grip stays on the same part
// of the paper sleeve, phone case or handle throughout the performance.
function model(kind){return poses[kind==='cone'?'coffee':kind==='strap'?'brolly':kind]}
export function wristAt(T,kind,side){
 const [x,y,z]=model(kind).wrist;
 return new T.Vector3(side*x*.001,y*.001,z*.001)
}
export function hold(T,kind,side=model(kind).side){
 const {wrist,yaw,roll,pads}=model(kind);
 const g=grasp(T,wrist,yaw,roll,pads,side,.19);
 g.deleteAttribute('finish');
 const {position:p,color:c}=g.attributes;
 for(let i=0;i<p.count;i++){
   let x=p.getX(i),y=p.getY(i),z=p.getZ(i),gap;
   if(kind==='handset'){
     const dx=Math.abs(x)-.039,dz=Math.abs(z)-.007;
     gap=max(dx,dz,Math.abs(y)-.077);
     if(gap<0){
       if(dx>dz)x=Math.sign(x)*.039;
       else z=Math.sign(z)*.007
     }
   }else{
     const radius=kind==='coffee'?.0388+.082*y:kind==='cone'?.039+.274*y:kind==='strap'?.022:.016;
     const d=hypot(x,z);
     gap=d-radius;
     if(gap<0&&d>0){x*=radius/d;z*=radius/d}
   }
   p.setXYZ(i,x,y,z);
   const light=.61+.39*T.MathUtils.smoothstep(gap,-.004,.012);
   c.setXYZ(i,light,light*.964,light*.937)
 }
 g.computeVertexNormals();
 return g
}

export function relaxed(T,side){
 const g=grasp(T,[0,0,0],0,.04,rest,side,0);
 g.deleteAttribute('finish');
 g.rotateX(-Math.PI/2);
 return g
}

export function takeaway({turn,bar}){
 turn(0,0,0,[[-.066,0],[-.066,.029],[-.062,.032],[-.057,.032],[-.055,.031],[-.039,.033],
   [-.038,.036,0x74422a],[-.031,.036,0xb76b36],[.026,.041,0xc3844a],[.028,.041,0xa5673b],[.03,.039],
   [.054,.041],[.057,.044,0x342323],[.062,.044,0x1b1616],[.063,.041,0x574b45],[.07,.04,0x282426],
   [.072,.038,0x332f2c],[.069,.031,0x211a19],[.069,0,0x191516]],0xfff4da,20);
 bar(0,.071,.034,0,.073,.034,.005,0x090a0a,8);
 bar(0,.005,-.038,0,.005,-.041,.016,0x562922,16);
 for(let i=0;i<3;i++)bar(-.009,.009-.004*i,-.041,.009-.002*i,.009-.004*i,-.041,.001,0xffe1ac,4)
}
export function handset({box,bar}){
 box(0,0,0,.076,.154,.013,0x20242c);
 for(const s of [-1,1]){
   box(.038*s,0,0,.002,.146,.009,0x756d63);
   box(.039*s,.013*s,0,.003,.024,.005,0xaea8a2)
 }
 box(0,0,.006,.068,.144,.003,0x3d5167);
 for(let j=0;j<4;j++){
   box((j%2-.5)*.012,.046-.023*j,.008,.046,.016,.001,j%2?0x8caee0:0xe7ebef);
   box(-.008,.046-.023*j,.009,.019,.002,.001,0x676e77)
 }
 box(0,.065,.008,.018,.006,.002,0x191818);
 box(.015,.051,-.007,.036,.036,.004,0x44454c);
 for(const [x,y] of [[.006,.058],[.022,.05],[.006,.042]]){
   bar(x,y,-.009,x,y,-.012,.0077,0x96999a,10);
   bar(x,y,-.012,x,y,-.013,.0057,0x0c0f1a,10)
 }
}

export function drink(n,time){
 const t=(time+n.key*3.731)%(10.7+2.61*sin(n.key*7.39));
 return min(1,max(0,t/.79),max(0,(2.37-t)/.89))
}

// The wrist is a constraint, not a free end of a swinging limb.
// Solve both sleeves in chest coordinates, then apply the body's sway.
export function streetArms(T){
 const V=()=>new T.Vector3(),M=()=>new T.Matrix4();
 const axis=V(),side=V(),to=V(),joint=V(),start=V(),down=V().set(0,-1,0);
 const q=new T.Quaternion(),item=M(),rot=M(),upper=M(),lower=M(),rim=V();
 const hand={};
 for(const [kind,{side}] of Object.entries(poses)){
   hand[kind]=wristAt(T,kind,side)
 }
 function link(matrix,a,b){
   q.setFromUnitVectors(down,axis.subVectors(b,a).normalize());
   matrix.makeRotationFromQuaternion(q).setPosition(a)
 }
 function solve(s,shoulder){
   start.set(s*.202,shoulder,0);
   axis.subVectors(to,start);
   const distance=axis.length();axis.normalize();
   side.set(s*.56,-1,.63);
   side.addScaledVector(axis,-side.dot(axis)).normalize();
   joint.lerpVectors(start,to,.5).addScaledVector(side,sqrt(max(0,.31*.31-.25*distance*distance)));
   link(upper,start,joint);link(lower,joint,to)
 }
 function carry(kind,n,time,shoulder,mouth,look,sip,scroll,picture){
   const {key,pace,phase}=n;
   const sway=sin(time*2.1+key),walk=cos(phase)*pace;
   if(kind==='coffee'){
     const tip=T.MathUtils.smoothstep(sip,.77,1);
     item.makeRotationY(look*sip).multiply(rot.makeRotationX(.047+.49*tip-.028*walk*(1-sip)));
     rim.set(0,.072,.037).applyMatrix4(item);
     rim.subVectors(mouth,rim);
     rim.z-=.044*(1-tip);
     const cruise=(n.seat?.395:n.car?.279:.152)+.023*sway+.023*walk;
     rim.set(.109+(rim.x-.109)*sip,cruise+(rim.y-cruise)*sip,-.338+(rim.z+.338)*sip-.052*sin(sip*Math.PI));
     item.setPosition(rim)
   }else if(kind==='handset'){
     const read=max(scroll,picture);
     item.makeRotationY(.322-.171*read-.137*picture+.023*sway)
       .multiply(rot.makeRotationX(-.997+.337*read+.832*picture+.033*sway))
       .multiply(rot.makeRotationZ(-.113+.11*read-.035*walk));
     item.setPosition(-.159+.103*read,(n.seat?.361:n.car?.192:.067)+(n.seat?.063:.252)*read+.497*picture+.019*walk,-.307-.162*read-.028*sway)
   }else{
     const tuck=n.tuck||0;
     item.makeRotationY(.078*sin(phase)).multiply(rot.makeRotationX(-.111-.04*walk-.651*tuck))
       .multiply(rot.makeRotationZ(.093*sin(key)+.023*sway+(n.wind||0)-.134*tuck));
     item.setPosition(.234+.017*sway+.066*tuck,.233-.022*walk-.141*tuck,-.271-.021*walk-.035*tuck)
   }
   to.copy(hand[kind]).applyMatrix4(item);
   solve(poses[kind].side,shoulder)
 }
 // Move the wrist in an arc round the passenger's shoulder. Once closed,
 // the grip has exactly the angle and position of the bar, in both directions.
 function hang(bar,chest,reach){
   item.copy(chest).invert().multiply(bar);
   to.copy(hand.brolly).applyMatrix4(item);
   if(reach<1){
     const f=1-reach,arc=sin(Math.PI*reach);
     to.x+=(.269-to.x)*f+.059*arc;
     to.y+=(-.137-to.y)*f;
     to.z+=(-.019-to.z)*f-.273*arc;
     item.multiply(rot.makeRotationX(-2.76*f));
     rim.copy(hand.brolly).applyMatrix4(item.setPosition(0,0,0));
     item.setPosition(rim.subVectors(to,rim))
   }
   solve(1,.453+.027*reach)
 }
 function restOn(s,knee){
   to.copy(knee);to.y+=.099;to.z+=.023;to.x+=.063*s;
   solve(s,.443)
 }
 return {carry,restOn,hang,upper,lower,item,to}
}
