// The off-duty patrol keep their armoured castings. Each joint also becomes
// one loose part for the scoring gag, so it returns to its own hinge.
import {louvre} from './linerVault.js';
import {foundry} from './sunPatrol.js';
const {min,max,sin,cos,exp,atan2,hypot,abs,acos,PI}=Math;
const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
// Two bars of footwork, a held point, then a reply. On the second pass
// they swap leads. The follower is half a beat late and checks the other.
function ease(n){n=max(0,min(1,n));return n*n*(3-2*n)}
export function duet(count,side){
 const lead=(count%32<16)===(side<0),q=count%16;
 const late=lead?0:.5;
 const held=ease((q-7.54-late)*2.4)*ease((11.45+late-q)*2);
 const peek=ease((q-9.1)*3)*ease((11.1-q)*3);
 const weight=side*sin(PI*count)*(1-held);
 const kick=ease(q-3.3)*ease(7.8-q)+ease((q-11.9)*2)*ease(15.74-q);
 const leadArm=side*(lead?1:-1);
 return {weight,held,peek,kick,leadArm}
}
// An invitation lasts one phrase. The audio clock normally leads, but a
// mute, tab switch or late audio unlock must not restart the dance.
export function chorus(api,finish){
 let joined=false,previous=0,elapsed=0,last=-1;
 const pose={count:0,amount:0};
 const action={label:'Dance with the twins',run(){
   if(joined){leave();return}
   joined=true;elapsed=0;last=-1;previous=pose.count;action.label='Step out'
 }};
 function leave(){
   joined=false;action.label=api.has('liner-dance')?'Dance again':'Dance with the twins'
 }
 leave();
 function update(dt,count,free){
   pose.count=count;
   if(joined&&!free)leave();
   if(joined){
     const delta=count-previous;
     elapsed+=delta>=0&&delta<.75?delta:dt*141/60;
     previous=count;
     const step=Math.floor(count);
     if(last!==step){
       if(step%4===1||step%4===3)api.foley('clap',.39,step%4===1?-.43:.43);
       if(elapsed>=16){
         leave();
         if(!api.has('liner-dance'))api.discover('liner-dance','');
         action.label='Dance again';finish()
       }
       last=step
     }
   }
   pose.amount=max(0,min(1,pose.amount+dt*(joined?2.19:-3.94)))
 }
 return {action,update,get active(){return joined},get pose(){return pose.amount?pose:null}}
}

export function twinRig(T,scene,api,tex){
 const root=new T.Group();scene.add(root);
 const {frames,pieces,clock}=foundry(T,root,new T.Vector3(-.38,.617,1).normalize(),louvre);
 const {chest,head,arms,thigh,shin,foot,l}=frames[1];
 const stripe=new T.InstancedMesh(new T.CylinderGeometry(.14,.138,.104,16),new T.MeshPhongMaterial({shininess:28,emissive:0x191313}),4);
 const patch=new T.InstancedMesh(new T.PlaneGeometry(.77,1.02),new T.MeshBasicMaterial({map:tex,color:0x110c0a,transparent:true,depthWrite:false,opacity:.96}),4);
 root.add(stripe,patch);pieces.push(stripe,patch);
 for(const m of [stripe,patch])m.frustumCulled=false;
 const local=new T.Object3D(),frame=new T.Matrix4(),hips=new T.Matrix4(),body=new T.Matrix4(),elbow=new T.Matrix4(),colour=new T.Color();
 function begin(t,near){
   root.visible=near;clock.value=t;
   for(const part of pieces)part.count=0
 }
 function finish(){
   for(const part of pieces)if(part.count)part.instanceMatrix.needsUpdate=true;
   if(stripe.count)stripe.instanceColor.needsUpdate=true
 }
 function pose(b,dt,t,x,z,load,jab,rise,music){
   const {floor,side,blink}=b;
   const on=music!=null&&b.hp>0;
   b.swing??=0;
   b.swing+=(Number(on)-b.swing)*(1-exp(-dt*14));
   if(on)b.count=music;
   const amount=b.swing*(api.reduced?.21:1);
   const {weight,held,peek,kick,leadArm}=duet(b.count||0,side);
   const sway=weight*amount,point=held*amount;
   const bearing=atan2(x-b.x,z-b.z);
   const aim=bearing+turn(bearing,PI/2+side*.16)*amount*.86;
   if(!b.feet){
     b.yaw=aim;b.feet=[{},{}];b.pivot=0
   }
   const feet=b.feet;
   b.yaw+=turn(b.yaw,aim)*(1-exp(-dt*7.8));
   const yaw=b.yaw,s=sin(yaw),c=cos(yaw),lean=blink*1.7;
   const breathe=api.reduced?0:sin(t*2.03+side*1.41);
   // One foot takes the weight until the opposite toe has landed. Positions
   // stay in deck space while the waist turns towards the player.
   const shift=.152*sway-.098*side*point;
   let hip=1.142-.144*load+.014*breathe-.045*lean-amount*(.121-.085*weight*weight)+.065*point;
   for(let i=0;i<2;i++){
     const f=feet[i],dir=i?1:-1;
     const offset=dir*.235,reach=dir*side*.145;
     const tx=b.x+c*offset+s*reach,tz=b.z-s*offset+c*reach;
     if(f.x===undefined){f.x=tx;f.z=tz;f.yaw=yaw;f.phase=1}
     const miss=hypot(tx-f.x,tz-f.z);
     if(f.phase>=1&&(miss>.29||abs(turn(f.yaw,yaw))>.64)&&(b.pivot===0||miss>.61)){
       f.phase=0;f.ox=f.x;f.oz=f.z;b.pivot=dir
     }
     if(f.phase<1){
       f.phase=min(1,f.phase+dt*(5.7+miss*3.1));
       const a=f.phase*f.phase*(3-2*f.phase);
       f.x=f.ox+(tx-f.ox)*a;f.z=f.oz+(tz-f.oz)*a;
       f.yaw+=turn(f.yaw,yaw)*a;
       if(f.phase===1&&b.pivot===dir){
         b.pivot=0;
         if(b.hp&&hypot(x-b.x,z-b.z)<4.3&&!api.reduced)api.foley('metal',.19)
       }
     }
     const dx=f.x-b.x,dz=f.z-b.z;
     // The support foot stays in world space. Only the unloaded foot
     // leaves the floor. The existing two-link knee solver follows it.
     const lift=f.phase===1?max(0,-sway*dir)**2:0;
     f.offset=dx*c-dz*s-shift;f.reach=dx*s+dz*c+lift*(.09+.34*kick);
     f.y=.115+.125*sin(PI*f.phase)+lift*(.112+.207*kick);
     hip=min(hip,f.y+Math.sqrt(max(.33,4*l*l-f.reach*f.reach-(f.offset-dir*.167)**2))-.007)
   }
   b.hipX=b.x+shift*c;b.hipZ=b.z-shift*s;
   local.position.set(b.hipX,floor+hip,b.hipZ);local.rotation.set(0,yaw,0);local.updateMatrix();hips.copy(local.matrix);
   let index=0;
   function joint(mesh,parent,px,py,pz,rx=0,ry=0,rz=0,h=.28){
     local.position.set(px,py,pz);local.rotation.set(rx,ry,rz,mesh===shin||mesh===thigh?'ZXY':'YXZ');local.updateMatrix();
     frame.multiplyMatrices(parent,local.matrix);
     let piece=b.pieces[index++];
     if(!piece){piece={mesh,h,air:-1,at:new T.Vector3(),rot:new T.Quaternion(),target:new T.Vector3(),home:new T.Quaternion()};b.pieces.push(piece)}
     piece.target.setFromMatrixPosition(frame);piece.home.setFromRotationMatrix(frame);
     if(piece.air<0){piece.at.copy(piece.target);piece.rot.copy(piece.home)}
     if(mesh===stripe){
       colour.setHex(blink>.19?0xffe7b4:b.wind?0xff9b41:side<0?0xec4828:0x219ada);stripe.setColorAt(stripe.count,colour)
     }
     // Airborne joints are integrated by the same solver as the crates.
     piece.slot=mesh.count++;if(piece.air<0)mesh.setMatrixAt(piece.slot,frame)
   }
   const name=side<0?'Red twin':'Blue twin',spoken=api.spokenTime(name);
   const talk=spoken>=0&&!api.reduced;
   const voice=talk?api.mouth(name):0;
   const gesture=talk?ease(spoken*3)*ease((2.1-spoken)*2):0;
   const twist=side*(.26*load-.48*jab)+.28*turn(yaw,aim)+.37*sway+.34*point*leadArm;
   joint(chest,hips,0,0,0,.121+.23*load+.166*jab-.64*lean+.08*gesture,twist+side*.1*gesture,side*(.039*breathe+.172*lean)+.189*sway+.161*point*side,.82);body.copy(frame);
   joint(head,body,0,.652,.036,-.08+.062*breathe+.12*load+.16*voice,turn(yaw,aim)*.43-twist*.61+side*peek*amount,-.17*sway-side*.21*gesture,.37);
   for(let i=0;i<2;i++){
     const dir=i?1:-1,f=feet[i],strike=dir===side?jab:0;
     const raised=.5+side*dir*.13-.16*load+strike*1.04+(dir===side?.42*gesture:0);
     const high=dir===leadArm?point:0;
     const sweep=(.42+.39*dir*weight)*amount;
     const reach=.196+.19*load+sweep*(1-point)+high*2.09;
     joint(arms[i].upper,body,dir*.436,.619,0,-raised+.31*sway*dir+.42*high,dir*.066,dir*reach,.5);elbow.copy(frame);
     joint(stripe,elbow,0,-.123,.005,0,0,0,.16);
     joint(arms[i].lower,elbow,0,-.347,.027,-1.31+.23*breathe*dir+strike*1.21+1.21*high+.56*dir*sway,-dir*.32,dir*sweep*.39,.45);
     const d=hip-f.y,angle=atan2(f.offset-dir*.167,d),down=hypot(d,f.offset-dir*.167);
     const bend=acos(min(1,hypot(down,f.reach)/(2*l))),slope=-atan2(f.reach,down)-bend;
     joint(thigh,hips,dir*.167,0,0,slope,0,angle,.46);
     // Roll the knee in the plane between hip and ankle.
     const knee=l*cos(slope);
     joint(shin,hips,dir*.167+knee*sin(angle),-knee*cos(angle),-l*sin(slope),slope+2*bend,0,angle,.37);
     joint(foot,hips,f.offset,-d,f.reach,0,turn(yaw,f.yaw)+dir*.096,0,.23);
     if(b.hp||rise>.5){
       const shadow=1-.52*min(1,(f.y-.115)*3);
       local.position.set(f.x+.065*s,floor+.014,f.z+.065*c);local.rotation.set(-PI/2,f.yaw,0,'YXZ');
       local.scale.setScalar(shadow);local.updateMatrix();local.scale.setScalar(1);
       patch.setMatrixAt(patch.count++,local.matrix)
     }
   }
 }
 return {begin,finish,pose}
}
