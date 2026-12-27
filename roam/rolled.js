import {cityHero} from './cityHero.js';
import {grip} from './cityGags.js';
import {knockout} from './knockout.js';
import {warning} from './melbourneEdge.js';
import {blocksFoot,elevation} from './riverWalk.js';

const {sin,cos,PI,min,max,acos,atan2,hypot}=Math;
const clamp=t=>min(1,max(0,t));
const mix=(a,b,u)=>a+(b-a)*u;
function ease(start,end,age){
 const t=clamp((age-start)/(end-start));return t*t*(3-2*t)
}

// The shoes in the hand share Keith's actual tread, laces and materials.
// The actors stay on the road. In the narrow lanes the camera shoots
// along the lane instead of pulling through the shop wall.
function castScene(T,scene,hero,{cast,shade},reduced){
 const thief=cityHero(T,reduced,{local:6,face:6,cast,hands:true,articulated:true,skin:0xd99569,
   hair:0x513422,top:0x293736,jean:0x20202a,trim:0xc2cba8,style:'crop',fit:'tee'});
 const {root,limbs,body,pelvis,head}=thief;
 const stage=new T.Group(),hand=grip(T,thief),brace=grip(T,hero);
 stage.visible=false;scene.add(stage);stage.add(root);root.rotation.y=PI;
 const sock=new T.MeshStandardMaterial({color:0x938e81,roughness:.95});
 const shoes=hero.feet.map(foot=>{
   const pair=foot.clone();
   stage.add(pair);
   const liner=new T.Mesh(new T.SphereGeometry(1,14,9),sock);
   liner.scale.set(.06,.062,.138);liner.position.set(0,-.038,-.068);
   foot.add(liner);
   return {foot,pair,liner,uppers:foot.children.filter(n=>n!==liner)}
 });
 const handle=new T.Mesh(new T.BoxGeometry(.029,.037,.156),new T.MeshStandardMaterial({color:0x4d2822}));
 const blade=new T.BufferGeometry();
 blade.setAttribute('position',new T.Float32BufferAttribute([-.006,.022,0,.006,.022,0,0,-.027,0,0,.019,-.201],3));
 blade.setIndex([0,1,3,0,3,2,2,3,1,0,2,1]);blade.computeVertexNormals();
 const steel=new T.Mesh(blade,new T.MeshStandardMaterial({color:0xbacdce,metalness:.38,roughness:.29,side:T.DoubleSide,flatShading:true}));
 handle.add(steel);steel.position.z=-.076;handle.position.set(0,-.057,0);
 limbs[0].wrist.add(handle);
 const point=new T.Vector3(),target=new T.Vector3(),q=new T.Quaternion(),carry=new T.Quaternion();
 const showShoes=taken=>{
   for(const {pair,liner,uppers} of shoes){
     pair.visible=liner.visible=taken;
     for(const mesh of uppers)mesh.visible=!taken
   }
 };
 let width,side;
 function start(p,lane){
   const {yaw}=lane;
   stage.rotation.y=yaw;
   // Leave room to step in even if Keith ran against the end stop.
   stage.position.set(p.x+1.91*sin(yaw),0,p.z+1.91*cos(yaw));
   if(lane.name==='Flinders Street')stage.position.z=-198.4;
   if(lane.name==='the side lane')stage.position.z=-823.39;
   if(lane.name==='Celestial Avenue')stage.position.x=117.28;
   stage.position.y=elevation(stage.position.x,stage.position.z);
   stage.visible=true;stage.updateMatrixWorld();
   width=0;side=1;
   for(const sign of [1,-1]){
     for(let x=.26;x<2.86;x+=.1){
       stage.localToWorld(point.set(sign*x,0,-.31));
       if(blocksFoot(point.x,point.z))break;
       if(x>width+.01){width=x;side=sign}
     }
   }
   hero.root.visible=true;
   hero.root.position.copy(stage.position);hero.root.rotation.y=yaw
 }
 function pose(dt,time,t,camera,motion,api){
   const shove=ease(.72,1.02,t),drop=ease(.97,1.41,t),bend=ease(1.14,1.72,t)-ease(2.14,2.66,t);
   const pull=ease(1.83,2.29,t),tuck=ease(2.21,2.67,t);
   const lunge=ease(2.74,3.04,t),strike=ease(2.962,3.134,t)-ease(3.19,3.51,t),down=ease(3.13,3.66,t);
   hero.update(dt,time,0,0,0,0,0,0,{fall:shove*.68+.12*drop,side:1,turn:0,plant:0});
   hero.body.rotation.x+=.88*down;
   hero.head.rotation.x-=.35*down;
   hero.body.rotation.z-=.33*down;
   hero.body.position.y-=.065*drop;hero.pelvis.position.y-=.065*drop;
   for(const {s,hip,knee,shoe} of hero.limbs){
     hip.position.y=hero.pelvis.position.y;
     // Straighten both knees as he pulls the shoes off by the tongues.
     hip.rotation.x=mix(hip.rotation.x,2.054+.045*s,drop);
     hip.rotation.z=mix(hip.rotation.z,.074*s,drop);
     knee.rotation.x=mix(knee.rotation.x,-1.181+.048*s,drop);
     shoe.rotation.x=mix(shoe.rotation.x,-.84-.38*pull,drop);
     // One hand hits the paving. The other guards the chest instead
     // of crossing the attacker's face when he bends for the laces.
     if(s<0)brace(s,-.225,.102,.157,drop);
     else brace(s,.348,.49-.187*down,-.281,drop)
   }
   const distance=1.51-.813*shove+.675*drop-.278*lunge;
   root.position.z=-distance;
   thief.update(dt,time,0);
   const reach=shove-drop,coil=ease(2.39,2.76,t)-lunge;
   const height=.978-.6*bend-.338*lunge;
   body.position.set(0,height,0);pelvis.position.copy(body.position);
   body.rotation.set(-.092-.251*reach-.94*bend-.628*lunge-.149*strike,.117*coil-.21*strike,0);
   head.rotation.set(-.28+.19*reach+.04*bend+.128*lunge,.091*cos(4*t),-.044);
   head.express(dt,api.spokenLine,api.spokenTime('Stranger'),api.mouth('Stranger'),.28*(1-shove),.26*reach);
   for(const {s,hip,knee,shoe} of limbs){
     const step=s<0?.196:-.12,toe=step*(.57+.43*max(bend,lunge)),dy=height-.1;
     const angle=acos(clamp(hypot(dy,toe)/.914));
     hip.position.y=height;
     hip.rotation.set(atan2(toe,dy)+angle,s*.12,s*(.091+.195*bend));
     knee.rotation.set(-2*angle,0,0);shoe.rotation.set(-hip.rotation.x-knee.rotation.x,0,0);
     const gathered=s<0?tuck:0;
     const x=s*(.187+.061*bend+.124*tuck);
     const handY=1.11+.232*reach-.945*bend-.185*tuck-.26*lunge;
     hand(s,mix(x,-.29,gathered),mix(handY,.931-.357*lunge,gathered),
       -.136-.381*reach-.353*bend-.199*tuck,clamp(reach+bend+pull))
   }
   handle.visible=t>2.56;
   if(handle.visible){
     q.setFromAxisAngle(point.set(1,0,0),1.15*coil-.2*strike);
     hand(-1,-.318+.202*strike,.98+.196*coil-.236*lunge-.171*strike,-.26+.21*coil-.49*strike,ease(2.56,2.72,t),q)
   }
   showShoes(t>=1.83);
   if(t>=1.83){
     // Match each lace to its wrist, then collect the pair in one hand.
     hero.root.updateMatrixWorld();root.updateMatrixWorld();
     for(let i=0;i<2;i++){
       const {pair,foot}=shoes[i],sign=i?1:-1;
       limbs[1-i].wrist.getWorldPosition(point);
       limbs[1].wrist.getWorldPosition(target);
       stage.worldToLocal(point.lerp(target,tuck));
       point.x+=sign*.074*tuck;
       point.y-=.088+.05*tuck;
       point.z+=.056;
       stage.worldToLocal(foot.getWorldPosition(pair.position));
       pair.position.lerp(point,ease(1.83,2.09,t));
       q.copy(stage.quaternion).invert().multiply(foot.getWorldQuaternion(carry));
       carry.setFromEuler(pair.rotation.set(-1.34+.25*sin(10*t)*motion,.13*sign,-.14*sign));
       pair.quaternion.copy(q).slerp(carry,pull)
     }
   }
   const portrait=camera.aspect<.89;
   let lens=portrait?58:41;
   if(!motion){
     point.set(side*min(1.29,width),1.28,1.79);target.set(0,.83,-.721);
     lens=portrait?72:54
   }else if(t<1.35){
     point.set(side*(.415+.139*shove),1.523-.467*shove,.32+.617*shove);
     target.set(0,1.608-.513*shove,-distance);
   }else{
     const rise=ease(1.87,2.63,t),range=(portrait?1.83:1.34)+(portrait?1.04:.91)*rise;
     const sideways=min(width,range*(portrait?.84:.972));
     point.set(side*sideways,.718+.373*rise,-.667+Math.sqrt(max(.01,range*range-sideways*sideways)));
     target.set(.023,.386+.549*rise-.28*down,-.751+.179*rise);
     lens=portrait?73:49
   }
   stage.localToWorld(camera.position.copy(point));camera.lookAt(stage.localToWorld(target));
   if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
   for(const actor of [hero,thief]){
     const pos=actor.root.getWorldPosition(point),axis=stage.rotation.y,floor=stage.position.y;
     shade(pos.x,floor,pos.z,.94,1.26,axis);
     for(const foot of actor.feet){
       foot.localToWorld(point.set(0,0,-.061));
       const close=clamp(1.48-(point.y-floor)*4);
       if(close)shade(point.x,floor,point.z,.303*close,.79*close,axis)
     }
   }
 }
 function stop(){stage.visible=false;showShoes(false)}
 return {start,pose,stop}
}

export function boundary(T,scene,camera,api,hero,walk){
 const alert=document.createElement('div'),clock=warning();
 alert.id='boundary';alert.hidden=true;alert.setAttribute('role','status');
 api.hud.append(alert);
 let lane,age=0,card,actors;
 function clear(){
   clock.clear();alert.hidden=true;
   if(!lane)return;
   api.stopVoice();card?.dispose();card=null;
   api.root.classList.remove('ambush');actors.stop();lane=null;age=0;api.clear()
 }
 function check(dt,p){
   const state=clock.advance(dt,p);
   if(!state){alert.hidden=true;return false}
   if(alert.hidden){
     api.note('');api.foley('warning');alert.hidden=false;
     if(!actors){actors=castScene(T,scene,hero,walk,api.reduced);actors.stop()}
   }
   const text='Turn back to '+state.lane.back+'.  '+state.left+' s';
   if(alert.textContent!==text)alert.textContent=text;
   if(state.left)return false;
   lane=state.lane;alert.hidden=true;
   api.clear();api.root.classList.add('ambush');api.discardNext();
   actors.start(p,lane);
   api.speak('Stranger','Oi. What size are those?',null,null,true);
   return true
 }
 function frame(dt,time){
   const last=age;
   age+=dt;
   const t=min(age,3.13)+min(.62,max(0,age-3.13)*.43);
   actors.pose(dt,time,t,camera,api.reduced?0:api.motion.amount,api);
   for(const [at,sound,level,pan] of [[.76,'bluestone',.74,-.22],[.94,'glove',.8,0],[1.29,'bagThud',.87,0],[1.89,'sleeve',1,.22],[2.16,'leather',.59,-.16],[2.65,'metal',.78,.21],[3.021,'sleeve',.9,.15],[3.134,'bagThud',1,0]]){
     if(last<at&&age>=at)api.foley(sound,level,pan)
   }
   if(!card&&age>=3.14){
     api.stopVoice();card=knockout(api,'Stabbed for your runners. Two sizes too big.','Rolled')
   }
   if(card?.update(dt)){
     const stop=lane.stop;clear();return stop
   }
 }
 return {check,frame,clear,get caught(){return !!lane},dispose(){clear();alert.remove()}}
}
