import {frontSteps} from './frontSteps.js';
import {backstairs} from './backstairs.js';
// A short walk to the threshold, in the same camera as the rest of the room.
export function doorway(T,scene,camera,api,grain,joinery){
 const night=!!grain;
 const frame=new T.Group(),leaf=new T.Group();
 frame.position.set(...(night?[-4.014,0,3.71]:[5.48,0,1.93]));
 frame.rotation.y=night?Math.PI:-Math.PI/2;scene.add(frame);
 leaf.position.set(.577,0,night?-.03:-.071);frame.add(leaf);
 const stairs=night?backstairs(T,frame,leaf,grain,api.fromStreet):frontSteps(T,frame,leaf,joinery);
 const label=document.createElement('canvas');label.width=384;label.height=96;
 const g=label.getContext('2d');g.fillStyle=night?'#29201d':'#2e2825';g.fillRect(0,0,384,96);
 g.textAlign='center';g.fillStyle='#ffe7b1';g.font='bold 48px monospace';
 g.fillText(night?'DOWNSTAIRS':'SIROCCO',192,65);
 const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;
 const sign=new T.Mesh(new T.PlaneGeometry(night?.651:.88,night?.167:.22),new T.MeshBasicMaterial({map,toneMapped:false}));
 sign.position.set(-.575,1.71,.079);leaf.add(sign);
 const eye=new T.Vector3(),toward=new T.Quaternion();
 frame.updateMatrixWorld();
 let phase=0;
 function leave(){
   if(phase>0)return;
   if(api.reduced||!api.motion.amount){api.exit();return}
   eye.copy(camera.position);toward.copy(camera.quaternion);
   phase=.001;api.clear();api.prompt('');if(!night)api.note('');api.foley('latch',night?.81:.67,night?.17:-.32)
 }
 function walk(dt){
   phase=Math.min(1,phase+dt/(night?2.07:2.32));
   stairs.walk(phase,eye,toward,camera,api);
   if(phase===1)api.exit()
 }
 return {position:frame.position,leave,walk,get open(){return phase},get moving(){return phase>0}}
}
