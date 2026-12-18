// Location shots are rendered from a second camera. World time carries on for
// atmosphere, but the player, timers and collisions wait until control resumes.
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
export const inspirations={dunes:'Inspired by Dune: Part Two',valley:'A tribute to Mojang Studios',liner:'Inspired by LEGO Star Wars II',city:'Inspired by Grand Theft Auto V & VI',circuit:'Inspired by Mario Kart Wii'};
export function director(T,$,api,places,inputs){
 const seen=new Set(),slate=$('#arrival'),title=slate.querySelector('div');
 const camera=new T.PerspectiveCamera(),target=new T.Vector3(),origin=new T.Vector3();
 const idle={x:0,z:0,lookX:0,lookY:0,jump:false,boost:false,crouch:false,mine:false};
 let take=null;
 function begin(id,player,level,crossing=false){
   const repeat=seen.has(id);
   if(api.reduced||level.locked||id==='city'&&level.entering||repeat&&!crossing&&id!=='moon')return;
   seen.add(id);
   const start=level.chart?.();
   take={id,player,level,elapsed:0,start,duration:id==='moon'?2.88+level.approach:repeat?2.15:id==='gym'?2.7:id==='house'||id==='jazz'?3.35:4.25};
   inputs.unlock();
   slate.querySelector('small').textContent=id==='dunes'?'A journey with '+api.player:id==='moon'?'Final delivery':id==='jazz'||id==='house'?'Off the map':'Elsewhere';
   slate.querySelector('h2').textContent=places[id].name;
   slate.querySelector('p').textContent=inspirations[id]||'';
   title.style.opacity='0';slate.hidden=false;api.root.classList.add('cinema');
   api.foley('arrive')
 }
 function stop(){
   if(!take)return;
   if(take.id==='moon'&&take.elapsed<2.8+take.level.approach)take.level.recover();
   if(take.id==='valley')take.level.preview(false);
   take=null;slate.hidden=true;api.root.classList.remove('cinema')
 }
 slate.querySelector('button').onclick=()=>{stop();$('#world').focus({preventScroll:true})};
 function draw(dt,t,renderer,scene){
   const shot=take,{level,player,id,start,duration}=shot;
   shot.elapsed+=dt;
   const u=shot.elapsed/duration;
   if(u>=1){stop();return false}
   const s=smooth(u),handoff=smooth((u-.57)/.43);
   level.update(id==='moon'?dt:0,t,idle);
   if(id==='valley')level.preview(true);
   camera.copy(player);
   const narrow=player.aspect<.85;
   const pose=(x,y,z,ax,ay,az,fov)=>{
     camera.position.set(x,y,z);
     camera.up.set(0,1,0);camera.lookAt(target.set(ax,ay,az));
     camera.fov=fov+(narrow?15:0)
   };
   if(id==='dunes'&&start.z>116&&Math.abs(start.x)<15){
     const y=player.position.y;
     pose(22-19*s,y+9-8*s,153-6*s,-8,y-3,87+30*s,47)
   }else if(id==='dunes'){
     camera.position.y+=4.2*(1-s)
   }else if(id==='city'){
     // The garage gets the opening shot until the Altima has left the bay.
     // Cut back to the player's view without flying through the street.
     const bay=start.points.find(p=>p.icon==='key');
     if(u<.54&&bay){
       const dolly=smooth(u/.54);
       pose(bay.x+9.55-3.95*dolly,2.84-.99*dolly,bay.z+13.2-1.93*dolly,
         bay.x-(narrow?.33:1.24),narrow?2.92:2.51,bay.z+2.35,narrow?51:44)
     }else if(u<.54)pose(-49+29*s,14-5*s,24+6*s,-10,6,-13,47);
     else{
       const a=player.position;
       player.getWorldDirection(target);
       origin.copy(a).addScaledVector(target,4);
       pose(a.x+1.14*(1-s),a.y+2.45*(1-s),a.z,origin.x,origin.y,origin.z,51)
     }
   }else if(id==='circuit'){
     // Skim the rail and pick up the driver's eyes before settling at the grid.
     const push=1-Math.pow(1-Math.min(1,u/.68),2.2),pan=smooth(u/.72);
     const a=start.yaw+1.02-.98*pan,d=(narrow?6.64:5.47)+12.9*(1-push);
     const frame=narrow?0:1.17*push;
     pose(start.x+Math.sin(a)*d,start.y+1.07+5.43*(1-push),start.z+Math.cos(a)*d,
       start.x-Math.cos(a)*frame,start.y+(narrow?1.17:1.435),start.z+Math.sin(a)*frame,47-5*pan);
     level.salute(camera.position,smooth((u-.22)/.274)*(1-smooth((u-.645)/.28)),
       smooth((u-.325)/.128)*(1-smooth((u-.587)/.127)),u)
   }else if(id==='liner'){
     if(start.z>32)pose(-1.85,9.5,42.5+4*s,-13,7.66,46.3,52);
     else if(level.berthing){
       // Start below the wing, look back into the airlock, then follow
       // the flight deck out to the stairs. Keep the rail below the lens.
       const r=smooth(u/.68),sweep=smooth((u-.14)/.64);
       const arc=smooth((u-.075)/.641);
       pose(-5.94+3.34*r+1.01*sweep,1.12+(narrow?9.61:8.84)*smooth(u/.555),2.59+17.81*arc+2.83*sweep,
         -13.61+10.4*sweep,2.86-1.17*smooth(u/.25)+3.62*sweep,16.87-3.54*smooth(u/.206)-4.51*sweep,narrow?68-8*r:48+11*r)
     }
     else pose(-8.93+8*s,3.82+6.8*s,23.1-1.3*s,-13.6+10*s,2.32+3*s,15-4*s,58)
   }else if(id==='valley'){
     pose(-.82+1.58*s,10.5-1.79*s,15.65+5.34*s,1.17-.61*s,7.68,1,51)
   }else if(id==='gym'){
     pose(5.12-s*3.21,2.28+s*.84,-8.6+5*s,-.7,1.98,-11.42,49)
   }else if(id==='jazz'){
     pose(-2.615+.98*s,1.658+.45*s,1.854+.23*s,-1.968+.39*s,2.17-.6*s,-2.74,55-9*s)
   }else if(id==='house'){
     pose(.1+2*s,1.24+.46*s,1.91+.81*s,-1.5+s,1.42,-1.61,53)
   }
   camera.position.lerp(player.position,handoff);
   camera.quaternion.slerp(player.quaternion,handoff);
   camera.fov+=(player.fov-camera.fov)*handoff;
   camera.updateProjectionMatrix();
   title.style.opacity=String(smooth((u-.025)/.13)*(1-smooth((u-.62)/.22)));
   title.style.transform='translateY('+(1-smooth(u/.27))*10+'px)';
   slate.style.setProperty('--matte',(1-smooth((u-.72)/.28))*6.1+'%');
   if(level.render)level.render(renderer,camera);else renderer.render(scene,camera);return true
 }
 // Preserve a held throttle at a seamless crossing. Releasing and pressing
 // again is a skip. A fresh press on the title still gets an establishing shot.
 function interrupt(input){
   const moving=!!(input.x||input.z);
   if(take.moving===undefined){take.moving=moving;return false}
   if(!moving)take.moving=false;
   return moving&&!take.moving||input.jump||input.lookX||input.lookY
 }
 return {get playing(){return !!take},begin,stop,draw,interrupt}
}
