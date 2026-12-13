import {stationSite} from './sky.js';
import {deathStar} from './deathStar.js';
import {convoy} from './convoy.js';
const {PI,sin,cos,min,max}=Math;
const smooth=x=>(x=min(1,max(0,x)),x*x*(3-2*x));
export function transfer(T,scene,camera,api,port,area,sx,sz){
 const sky=area.sky.material.uniforms;
 const station=deathStar(T,sky),traffic=convoy(T,scene);
 const {shuttle,ramp}=port,base=shuttle.position.y;
 station.scale.setScalar(stationSite.r);station.position.copy(stationSite);station.rotation.set(.26,.18,0);
 area.station=station;
 camera.far=14500;camera.updateProjectionMatrix();
 scene.add(station);
 const centre=new T.Vector3(0,910,0),flying=new T.Vector3();
 const skip=document.createElement('button');
 skip.id='skip-trip';skip.textContent='Skip flight  →';skip.hidden=true;
 api.root.appendChild(skip);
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
   api.clear();api.prepare('liner',data);api.note('');api.prompt('');
   go=true;skip.hidden=false;api.root.classList.add('taking-off');
   api.speak('Pilot','Next stop, the Death Star. Keep your hands and feet inside the shuttle.',null,null,true);
   api.foley('arrive');api.beep(77,1.12)
 }
 function update(dt){
   age+=dt;
   if(age>6.9){dock();return}
   const narrow=camera.aspect<.93;
   if(age<2.15){
     const v=age/2.15,up=max(0,v-.23)**2;
     ramp.rotation.x=.34-1.89*smooth(age/.62);
     shuttle.position.set(0,base+52*up,-10-18*up);shuttle.rotation.x=.34*up;
     camera.position.set(sx-4.24+v*8.8,base+1.95+26*up,sz+12.74-3*v);
     camera.lookAt(sx,base+4.2+50*up,sz-10-9*up);
     camera.fov=narrow?84:54;camera.updateProjectionMatrix();return
   }
   if(!cut){
     cut=true;area.space.value=1;sky.shuttle.value=1;sky.lightAxis.value.set(-34,20,28).normalize();scene.fog=null;scene.attach(shuttle);
     station.position.copy(centre);station.scale.setScalar(100);station.rotation.set(0,0,0);
     area.sun.color.set(0xbedaff);area.sun.castShadow=false;
     scene.children.forEach(o=>{if(o.isHemisphereLight){o.color.set(0x7b96bb);o.groundColor.set(0x647599)}});
     api.foley('windup',.5)
   }
   // Keep the airframe at a fixed scale from the orbital cut. Brake
   // before the lip, lower the feet first, then let the camera settle.
   const u=(age-2.15)/4.75,v=smooth(u+.34*u*(1-u)),wide=(1-v)**2;
   const dockView=smooth((u-.734)/.266),lower=smooth((u-.747)/.221);
   if(age-dt<5.49&&age>=5.49)api.foley('flyby',.36,-.45);
   if(age-dt<6.72&&age>=6.72){api.foley('liftSlide',.48);api.foley('metal',.84)}
   const z=485-402*v;
   const cx=wide*91+1.74*dockView,cy=wide*62-13-.59*dockView;
   traffic(v,centre);
   camera.position.set(cx,centre.y+cy,z);camera.lookAt(64*wide,centre.y-13+23*wide-2.48*dockView,68*dockView);
   camera.rotateZ(.036*sin(u*6.28)*api.motion.amount);camera.fov=(narrow?78:45)+11*smooth((u-.38)/.42)-(narrow?1:8)*dockView;
   camera.updateProjectionMatrix();
   flying.set(69*wide,-15.3+wide*50-2.51*lower,z-69+v*54);
   station.userData.apron.copy(flying).multiplyScalar(.01);
   shuttle.position.copy(flying).add(centre);
   shuttle.rotation.set(-.05*wide,.24*wide,-.33*sin(u*PI*2)*wide);
   shuttle.scale.setScalar(.605);
   area.sun.target.position.copy(shuttle.position);area.sun.position.copy(shuttle.position).addScaledVector(sky.lightAxis.value,48)
 }
 return {board,update,dock,orbit:traffic.orbit,fighter:traffic.fighter,get active(){return go},dispose(){skip.remove();api.root.classList.remove('taking-off')}}
}
