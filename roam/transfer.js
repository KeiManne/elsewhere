import {approach,cutAt} from './berth.js';
import {stationSite} from './sky.js';
import {deathStar,stationRadius,bayOrigin} from './deathStar.js';
import {convoy} from './convoy.js';
const {PI,sin,min,max}=Math;
const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
export function* transfer(T,scene,camera,api,port,area,sx,sz){
 const sky=area.sky.material.uniforms;
 const station=deathStar(T,sky);
 yield;
 const traffic=convoy(T,scene);
 const {shuttle,ramp,fans}=port,base=shuttle.position.y;
 station.scale.setScalar(stationSite.r);station.position.copy(stationSite);station.rotation.set(.26,.18,0);
 area.station=station;
 camera.far=14500;camera.updateProjectionMatrix();
 scene.add(station);
 const centre=new T.Vector3(0,910,0),flying=new T.Vector3();
 const skip=document.createElement('button');
 skip.id='skip-trip';skip.textContent='Skip flight  →';skip.hidden=true;
 let age=0,go=false,cut=false,done=false,info;
 function dock(){
   if(done)return;
   done=true;skip.hidden=true;api.cross('liner',info)
 }
 skip.onclick=dock;
 function board(data){
   if(go)return;
   info=data;
   if(api.reduced){dock();return}
   station.userData.loadSurface();
   api.clear();api.prepare('liner',data);api.note('');api.prompt('');
   go=true;skip.hidden=false;api.root.classList.add('taking-off');
   api.speak('Pilot','Next stop, the Death Star. Keep your hands and feet inside the shuttle.',null,null,true);
   api.foley('arrive');api.beep(77,1.12)
 }
 function update(dt){
   age+=dt;
   if(age>cutAt){info={...info,berthing:true};dock();return}
   const narrow=camera.aspect<.93;
   for(const fan of fans)fan.rotation.z+=dt*min(age*9.6,8.9);
   if(age<2.15){
     const v=age/2.15,up=max(0,v-.23)**2;
     ramp.rotation.x=.34-1.89*smooth(age/.62);
     shuttle.position.set(0,base+52*up,-10-18*up);shuttle.rotation.x=.34*up;
     camera.position.set(sx-4.24+v*8.8,base+1.95+26*up,sz+12.74-3*v);
     camera.lookAt(sx,base+4.2+50*up,sz-10-9*up);
     camera.fov=narrow?84:54;camera.updateProjectionMatrix();return
   }
   if(!cut){
     cut=true;area.space.value=1;sky.shuttle.value=1;sky.lightAxis.value.set(89,48,17).normalize();scene.fog=null;scene.attach(shuttle);
     // The planet in this shot is the sky model. The local desert tile
     // would peek through its lower limb on tall phone screens.
     for(const object of scene.children){
       if(!object.isLight&&object!==area.sky&&object!==station&&object!==shuttle)object.visible=false
     }
     // Keep the threshold at the same world point as the larger shell.
     station.position.set(0,centre.y-13-stationRadius*bayOrigin.y,100-stationRadius*bayOrigin.z);
     station.scale.setScalar(stationRadius);station.rotation.set(0,0,0);
     area.sun.color.set(0xbedaff);area.sun.castShadow=false;
     scene.children.forEach(o=>{if(o.isHemisphereLight){o.color.set(0x7b96bb);o.groundColor.set(0x647599)}});
     api.foley('windup',.5)
   }
   // Keep the airframe at a fixed scale from the orbital cut. Brake
   // before the lip, lower the feet first, then let the camera settle.
   const {u,v,wide,gap,z,height}=approach(age);
   const dockView=smooth((u-.734)/.266);
   if(age-dt<5.89&&age>=5.89)api.foley('flyby',.36,-.45);
   // The outer curve absorbs the long approach. Across the threshold
   // the camera and the feet follow the original landing trajectory.
   const cx=wide*(narrow?12:36)+1.74*dockView,cy=wide*134-13-.59*dockView;
   const yaw=(narrow?.032:.308)*wide;
   traffic(v,centre,cx,cy,z,narrow);
   camera.position.set(cx,centre.y+cy,z);
   camera.lookAt(cx+yaw*100-11.6*dockView,centre.y+cy+2.2*wide-12.6*dockView,z-100);
   camera.rotateZ(.036*sin(u*6.28)*api.motion.amount);camera.fov=(narrow?78:45)+11*smooth((u-.38)/.42)-(narrow?1:8)*dockView;
   camera.updateProjectionMatrix();
   flying.set(cx+(yaw+(narrow?.039:.139)*wide)*gap-1.74*dockView,-17.81+height,z-gap);
   station.userData.apron.copy(flying).multiplyScalar(.01);
   shuttle.position.copy(flying).add(centre);
   shuttle.rotation.set(-.05*wide,.24*wide,-.33*sin(u*PI*2)*wide);
   shuttle.scale.setScalar(.605);
   area.sun.target.position.copy(shuttle.position);area.sun.position.copy(shuttle.position).addScaledVector(sky.lightAxis.value,48)
 }
 // While the ramp lifts, link the exact fog-free flight variants.
 // These are references only. The shuttle remains in the market scene.
 function departure(){
   const sky=new T.Scene();
   sky.add(new T.DirectionalLight(),new T.HemisphereLight());
   for(const group of [shuttle,station,area.sky,...traffic.fleet.children]){
     group.traverseVisible(o=>{if(o.material)sky.children.push(o)})
   }
   return sky
 }
 return {skip,board,update,dock,departure,orbit:traffic.orbit,fighter:traffic.fighter,get active(){return go},dispose(){skip.remove();if(go)api.root.classList.remove('taking-off')}}
}
