// The off-duty patrol keep their armoured castings. Each joint also becomes
// one loose part for the scoring gag, so it returns to its own hinge.
import {foundry} from './sunPatrol.js';
const {min,max,sin,cos,exp,atan2,hypot,abs,acos,PI}=Math;
const turn=(a,b)=>atan2(sin(b-a),cos(b-a));
export function twinRig(T,scene,api,tex){
 const root=new T.Group();scene.add(root);
 const {frames,pieces,clock}=foundry(T,root,new T.Vector3(-.38,.617,1).normalize(),true);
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
 function pose(b,dt,t,x,z,load,jab,rise){
   const {floor,side,blink}=b;
   const aim=atan2(x-b.x,z-b.z);
   if(!b.feet){
     b.yaw=aim;b.feet=[{},{}];b.pivot=0
   }
   const feet=b.feet;
   b.yaw+=turn(b.yaw,aim)*(1-exp(-dt*7.8));
   const yaw=b.yaw,s=sin(yaw),c=cos(yaw),lean=blink*1.7;
   const breathe=api.reduced?0:sin(t*2.03+side*1.41);
   // One foot takes the weight until the opposite toe has landed. Positions
   // stay in deck space while the waist turns towards the player.
   let hip=1.142-.144*load+.014*breathe-.045*lean;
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
     f.offset=dx*c-dz*s;f.reach=dx*s+dz*c;
     f.y=.115+.125*sin(PI*f.phase);
     hip=min(hip,f.y+Math.sqrt(max(.33,4*l*l-f.reach*f.reach-(f.offset-dir*.167)**2))-.007)
   }
   local.position.set(b.x,floor+hip,b.z);local.rotation.set(0,yaw,0);local.updateMatrix();hips.copy(local.matrix);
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
   const twist=side*(.26*load-.48*jab)+.28*turn(yaw,aim);
   joint(chest,hips,0,0,0,.121+.23*load+.166*jab-.64*lean,twist,side*(.039*breathe+.172*lean),.82);body.copy(frame);
   joint(head,body,0,.652,.036,-.08+.062*breathe+.12*load,turn(yaw,aim)*.43-twist*.61,0,.37);
   for(let i=0;i<2;i++){
     const dir=i?1:-1,f=feet[i],strike=dir===side?jab:0;
     const raised=.5+side*dir*.13-.16*load+strike*1.04;
     joint(arms[i].upper,body,dir*.436,.619,0,-raised,dir*.066,dir*(.196+.19*load),.5);elbow.copy(frame);
     joint(stripe,elbow,0,-.123,.005,0,0,0,.16);
     joint(arms[i].lower,elbow,0,-.347,.027,-1.31+.23*breathe*dir+strike*1.21,-dir*.32,0,.45);
     const d=hip-f.y,angle=atan2(f.offset-dir*.167,d),down=hypot(d,f.offset-dir*.167);
     const bend=acos(min(1,hypot(down,f.reach)/(2*l))),slope=-atan2(f.reach,down)-bend;
     joint(thigh,hips,dir*.167,0,0,slope,0,angle,.46);
     // Roll the knee in the plane between hip and ankle.
     const knee=l*cos(slope);
     joint(shin,hips,dir*.167+knee*sin(angle),-knee*cos(angle),-l*sin(slope),slope+2*bend,0,angle,.37);
     joint(foot,hips,f.offset,-d,f.reach,0,turn(yaw,f.yaw)+dir*.096,0,.23);
     if(b.hp||rise>.5){
       local.position.set(f.x+.065*s,floor+.014,f.z+.065*c);local.rotation.set(-PI/2,f.yaw,0,'YXZ');local.updateMatrix();
       patch.setMatrixAt(patch.count++,local.matrix)
     }
   }
 }
 return {begin,finish,pose}
}
