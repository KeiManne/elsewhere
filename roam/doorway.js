import {backstairs} from './backstairs.js';
// A short walk to the threshold, in the same camera as the rest of the room.
export function doorway(T,scene,camera,api,grain){
 const night=!!grain;
 const frame=new T.Group(),leaf=new T.Group();
 frame.position.set(...(night?[-4.014,0,3.71]:[5.48,0,1.93]));
 frame.rotation.y=night?Math.PI:-Math.PI/2;scene.add(frame);
 leaf.position.set(.577,0,night?-.03:.086);frame.add(leaf);
 const stairs=night&&backstairs(T,frame,leaf,grain,api.fromStreet);
 if(!night)houseDoor(T,frame,leaf);
 const label=document.createElement('canvas');label.width=384;label.height=96;
 const g=label.getContext('2d');g.fillStyle=night?'#29201d':'#2e2825';g.fillRect(0,0,384,96);
 g.textAlign='center';g.fillStyle='#ffe7b1';g.font='bold 48px monospace';
 g.fillText(night?'DOWNSTAIRS':'SIROCCO',192,65);
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(night?.651:.88,night?.167:.22),new T.MeshBasicMaterial({map,toneMapped:false}));
 sign.position.set(-.575,1.71,.079);leaf.add(sign);
 const eye=new T.Vector3(),toward=new T.Quaternion();
 const end=frame.localToWorld(new T.Vector3(0,1.57,.42));
 let phase=0;
 function leave(){
   if(api.reduced||night&&!api.motion.amount){api.exit();return}
   eye.copy(camera.position);toward.copy(camera.quaternion);
   phase=.001;api.clear();api.prompt('');api.foley(night?'latch':'metal',night?.81:.38,night?.17:0)
 }
 function walk(dt){
   if(stairs){
     phase=Math.min(1,phase+dt/2.07);
     stairs.walk(phase,eye,toward,camera,api);
   }else{
     phase=Math.min(1,phase+dt*1.52);
     const u=phase*phase*(3-2*phase);
     leaf.rotation.y=1.46*Math.min(1,u*1.47);
     camera.position.lerpVectors(eye,end,u*u);
     camera.quaternion.slerpQuaternions(toward,frame.quaternion,Math.min(1,u*1.96));
   }
   if(phase===1){phase=0;api.exit()}
 }
 return {position:frame.position,leave,walk,get open(){return phase},get moving(){return phase>0}}
}

function houseDoor(T,frame,leaf){
 const cube=new T.BoxGeometry();
 const timber=0x7d3923,trim=0x412218;
 function wood(root,x,y,z,w,h,d,color){
   const part=new T.Mesh(cube,new T.MeshBasicMaterial({color}));
   part.position.set(x,y,z);part.scale.set(w,h,d);root.add(part);return part
 }
 for(const side of [-1,1])wood(frame,.63*side,1.22,0,.105,2.44,.15,trim);
 wood(frame,0,2.46,0,1.37,.105,.15,trim);
 wood(frame,0,1.21,.01,1.17,2.42,.024,0xffc48c);
 // Stairs and light falling through the slats of the outside landing.
 for(let i=0;i<8;i++)wood(frame,0,.059+i*.123,.027,1.17,.1,.01,0xc27b4a);
 for(let i=0;i<9;i++)wood(frame,-.49+.12*i,1.7,.028,.046,1.4,.01,0xd29265);
 wood(leaf,-.576,1.21,0,1.148,2.42,.074,timber);
 for(const y of [.55,1.72]){
   wood(leaf,-.575,y,.04,.872,.815,.023,trim);
   wood(leaf,-.575,y,.06,.795,.745,.024,timber)
 }
 wood(leaf,-1.009,1.086,.055,.096,.292,.038,0xb78846);
 wood(leaf,-.923,1.12,.119,.244,.042,.052,0xe5ba79);
}
