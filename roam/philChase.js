import {gymFinish} from './gymFinish.js';
import {fighter} from './gymFighters.js';
import {seated,approach} from './carDoor.js';
import {knockout} from './knockout.js';
import {gymDoor} from './portArchitecture.js';
const {PI,sin,cos,atan2,hypot,min,max,abs}=Math;
const clamp=u=>max(0,min(1,u));
const ease=u=>clamp(u)**2*(3-2*clamp(u));
const dist=(p,q)=>hypot(p.x-q.x,p.z-q.z);
const face=(p,q)=>atan2(p.x-q.x,p.z-q.z);

export function philChase(T,scene,camera,api,road,p,trees){
 const phil=fighter(T,true,api.reduced),keith=fighter(T,false,api.reduced);
 scene.add(phil.root,keith.root);
 const q=phil.root.position,k=keith.root.position,goal=p.clone(),at=p.clone(),end=p.clone(),start=p.clone();
 const trail=[p.clone()],hud=document.createElement('div');
 q.set(6.54,0,gymDoor.z);phil.root.rotation.y=PI/2;
 hud.className='pursuit';hud.innerHTML='<span>Phil’s coming. Run.</span><b></b>';
 api.hud.append(hud);api.root.classList.add('phil');
 let age=0,finish=0,loss,side,angle,step=0,swing='',punch=0,hit=0,carSound=false;
 let duelling=false,finisher,impact=false,landed=0,stun=0,flinch=0,blow=0;
 const timeline=[[.21,'punch'],[.82,'punch'],[1.54,'kick'],[2.68,'punch'],[3.29,'kick'],[4.36,'punch']];
 const centre=p.clone(),eye=p.clone();
 const roundLength=5.2;
 // Use the same door and seat transforms for Keith in his training gear.
 const hero={...keith,update(dt,t,speed,alt){
   if(swing)keith.pose(swing,punch,t,speed);
   else keith.update(dt,t,speed,alt)
 }};
 function action(key){
   if(swing||finish&&!duelling||stun>0)return;
   if(key==='swing'||key==='primary'||key==='tool'||key==='secondary'){
     swing=key==='tool'||key==='secondary'?'kick':'punch';punch=0
   }
 }
 // Running through the same gaps as the player keeps Phil on the right side
 // of buildings. Close the distance along the whole route before the grab.
 function follow(dt,t,car,busy){
   phil.head.express(dt,api.spokenLine,api.spokenTime('Phil'),api.mouth('Phil'));
   age+=dt;
   if(dist(p,trail.at(-1))>.33)trail.push(p.clone());
   let left=dist(q,trail[0]);
   for(let i=1;i<trail.length;i++)left+=dist(trail[i-1],trail[i]);
   const gap=dist(q,p),keep=car?3.16:1.06;
   const pace=age<.53?0:max(3.6+age*.86,(left-keep)/max(.24,6.4-age)*1.49);
   let stride=min(max(0,left-keep),pace*dt);
   const moving=stride>.014;
   if((step+=stride)>.94){api.foley('stone',.75*clamp(1-gap/12));step=0}
   while(stride>.001){
     const target=trail[0],len=dist(target,q);
     if(len<=stride){
       q.copy(target);stride-=len;
       if(trail.length===1)break;
       trail.shift()
     }else{q.lerp(target,stride/len);break}
   }
   q.y=0;
   phil.root.rotation.y=face(q,moving&&dist(q,trail[0])>.2?trail[0]:p);
   if(swing&&!car&&!busy){
     const progress=punch+dt/(swing==='kick'?.65:.38);
     if(punch<.45&&progress>=.45&&gap<1.58){hit=.38;api.foley('glove',.64)}
     punch=progress;
     if(gap<2)keith.root.rotation.y=face(p,q);
     if(punch>=1)swing=''
   }else swing='';
   hit=max(0,hit-dt);
   phil.pose(hit?'block':moving?'run':'idle',0,t,pace);
   hud.firstChild.textContent=car?(age<4?'He’s still coming.':'He’s gaining on the car.'):'Phil’s coming. Run.';
   hud.lastChild.textContent=Math.round(gap)+' m';
   if(age<6.82||busy)return false;
   // Stop at a usable door, even if the player has scraped a wall.
   start.copy(q);goal.copy(p);goal.y=0;
   if(car){
     side=car.side;
     if(!approach(road,p,car,side,true)&&approach(road,p,car,-side,true))side*=-1;
     const a=car.root.rotation.y;
     // Face along the kerb, behind the arc of the open door.
     goal.x+=1.71*side*cos(a)+.71*sin(a);goal.z+=-1.71*side*sin(a)+.71*cos(a);
     angle=a
   }else angle=face(q,p);
   // Leave enough space on both sides for Phil's feet and Keith's landing.
   let available;
   for(const turn of [0,.79,-.79,PI/2,-PI/2,2.36,-2.36,PI]){
     const a=angle+turn,x=sin(a),z=cos(a);
     if(!road.safe(goal.x+1.19*x,goal.z+1.19*z))continue;
     available??=a;
     if(road.safe(goal.x-1.26*x,goal.z-1.26*z)){available=a;break}
   }
   angle=available??angle;
   end.set(goal.x+1.19*sin(angle),0,goal.z+1.19*cos(angle));
   if(!car){k.copy(p);keith.root.rotation.y=angle+PI}
   finish=.001;swing='';api.clear();hud.hidden=true;api.vehicle('',' ');api.root.classList.add('caught');
   return true
 }
 function exchange(dt,t,u,input){
   if(!duelling){
     duelling=true;api.root.classList.remove('caught');api.root.classList.add('duelling');
     api.vehicle('','X punch  ·  G kick  ·  Space guard');api.buttons('duel');
     hud.hidden=false;hud.firstChild.textContent='Fight back';hud.lastChild.textContent='0 hits'
   }
   // Five seconds of live counters, with a small shuffle along the kerb.
   const shift=.225*input.x*ease((roundLength-u)/.25);
   const x=goal.x+shift*cos(angle),z=goal.z-shift*sin(angle);
   if(road.safe(x,z))k.set(x,0,z);
   const wind=timeline[blow];
   const guarding=input.jump&&!swing&&stun<=0;
   stun=max(0,stun-dt);flinch=max(0,flinch-dt);
   if(swing){
     const f=punch+dt/(swing==='kick'?.606:.362);
     if(punch<.45&&f>=.45){
       landed++;hud.lastChild.textContent=landed===1?'1 hit':landed+' hits';
       api.foley('glove',.78);flinch=.19
     }
     punch=f;if(f>=1)swing=''
   }
   let action='idle',progress=0;
   if(wind&&u>=wind[0]){
     action=wind[1];const length=action==='kick'?.782:.527;
     progress=(u-wind[0])/length;
     if(progress>=.45&&progress-dt/length<.45){
       api.foley('leather',guarding?.32:1,-.18);
       if(!guarding){stun=.221;swing=''}
     }
     if(progress>=1)blow++
   }
   if(flinch&&action==='idle')phil.pose('hit',1-flinch/.19,t);
   else phil.pose(action,progress,t);
   keith.pose(stun?'hit':swing||(guarding?'block':'idle'),stun?1-stun/.221:punch,t);
   hud.style.setProperty('--round',max(0,1-u/roundLength))
 }
 function capture(dt,t,car,input){
   finish+=dt;
   const a=finish,grab=car?1.35:0;
   // The hand reaches the handle first. Only then does the driver leave the seat.
   if(car&&a<grab+.51){
     const open=ease((a-.41)/.42)*(1-ease((a-1.38)/.41));
     car.door(side,open);
     if(a>=.49&&a<1.77&&!carSound){carSound=true;api.foley('switch')}
     if(a<grab){
       const seat=1-ease((a-.81)/.482);
       seated(hero,car,0,side,seat,open);
       k.lerp(goal,ease((a-1.03)/.32));
       if(a>.96)keith.pose('hit',clamp((a-.96)/.57),t)
     }else{
       k.copy(goal);keith.root.scale.setScalar(1);
       if(carSound&&a>=1.77){carSound=false;api.foley('metal')}
     }
   }
   const u=a-grab;
   if(car&&u<0){
     const reach=at.set(goal.x+.182*sin(angle),0,goal.z+.182*cos(angle));
     q.lerpVectors(start,reach,ease(a/.634)).lerp(end,ease((a-.76)/.56));
     phil.root.rotation.y=face(q,k);
     phil.pose(a<.44?'run':'grab',clamp((a-.44)/.97),t,5)
   }else{
     if(!car)q.lerpVectors(start,end,ease(a/.39));
     phil.root.rotation.y=angle;keith.root.rotation.y=angle+PI;
     if(u<.34)keith.pose('idle',0,t);
     if(u>=.34&&u<.34+roundLength)exchange(dt,t,u-.34,input);
     else if(u>=.34+roundLength&&!finisher){
       duelling=false;hud.hidden=true;api.clear();api.root.classList.remove('duelling');api.root.classList.add('caught');
       k.copy(goal);q.copy(end);
       finisher=gymFinish(T,scene,phil,keith,api.reduced,Math.sign(sin(view-angle))||1);
       api.foley('windup')
     }
   }
   at.lerpVectors(k,q,.5);at.y=1.04;
   if(view===null){
     // Test both fighters' sightlines once. A driving camera can look over
     // a parked car, but the low shot of the pad needs clear pavement.
     const mid=centre.lerpVectors(goal,end,.5);
     const palms=trees.filter(([x,z])=>hypot(mid.x-x,mid.z-z)<5);
     let best=-Infinity;
     for(const off of [1.54,-1.54,1.21,-1.21,1.88,-1.88,.86,-.86,2.23,-2.23]){
       const dir=angle+off,reach=road.distance(mid,dir,3.95);
       eye.set(mid.x+sin(dir)*reach,0,mid.z+cos(dir)*reach);
       let blocked=0,roof=0;
       for(const target of [goal,mid,end]){
         for(let i=1;i<=12;i++){
           const {x,z}=at.lerpVectors(target,eye,i/12);
           if(palms.some(([u,v])=>hypot(x-u,z-v)<.58)){blocked+=5;break}
           if(road.blocked(x,z)){blocked+=3;break}
           if(!road.clear(x,z,.18)){
             // The first bit of parked bodywork determines how far above
             // the roof we have to get, even if the eye itself is clear.
             roof=max(roof,min(3.63,.79+.87*12/i));break
           }
         }
       }
       const score=min(3.3,reach)-blocked-roof*.49-abs(abs(off)-1.49)*1.75+(car?cos(dir-car.root.rotation.y-PI/2*side)*.52:0);
       if(score>best){best=score;view=dir;clearRoof=roof}
     }
     at.lerpVectors(k,q,.5);at.y=1.04
   }
   const elapsed=u-.34-roundLength;
   const action=finisher?max(0,elapsed):0;
   // A short hold keeps the moment of contact readable at lower frame rates.
   const movie=action-clamp((action-1.05)/.136)*.136;
   if(finisher){
     finisher.update(min(4,movie),t);
     if(movie>=1.05&&!impact){impact=true;api.foley('smack')}
     if(movie>=2.6&&!loss&&car)api.speak('Phil','Can’t park there, mate.');
     if(movie>=2.6&&!loss)loss=knockout(api,car?'“Can’t park there, mate.”':'Phil counted that as your free trial.')
   }
   const back=ease((movie-2.09)/.72);
   const focus=api.reduced?0:ease((movie-1.05)/.365)*(1-ease((movie-2.05)/.66));
   const press=api.reduced?0:ease(movie/.95)*(1-ease((movie-.96)/.42));
   const wall=road.distance(at,view,4.48);
   const reach=min(wall,3.21+(car?1-ease(u):0)+back*.74-press*.38);
   // Stay below shop signs when the camera is backed against a building.
   const lift=max(clearRoof+.27*back,min(2.57,1.8+back*.97+max(0,2.96-reach)-press*.72));
   eye.set(at.x+sin(view)*reach,lift,at.z+cos(view)*reach);
   camera.position.copy(eye);
   if(finisher){
     centre.copy(finisher.headPoint);
     at.y+=.26*press-.36*back;
     at.lerp(centre,focus*.94);
     // Slide clear of the shop canopy as the lens tilts up, then ease
     // back down the same unobstructed sightline for the victory pose.
     const glide=min(reach*.55,max(0,reach+1-wall))*ease((at.y-2.6)/1.9);
     camera.position.x-=sin(view)*glide;
     camera.position.z-=cos(view)*glide;
     camera.position.y+=focus*1.05*ease((reach-2.6)/.6)
   }
   camera.lookAt(at);camera.fov=(camera.aspect<.82?68:49)+(finisher?7.5:0)-min(1,clearRoof/3.4)*8;camera.updateProjectionMatrix();
   if(loss?.update(dt)){
     if(car)car.door(side,0);
     return true
   }
   return false
 }
 let view=null,clearRoof=0;
 function dispose(){
   finisher?.dispose();loss?.dispose();hud.remove();phil.root.visible=keith.root.visible=false;
   api.root.classList.remove('phil','caught','duelling')
 }
 return {hero,action,follow,capture,dispose,get finishing(){return finish>0},get cinematic(){return !!finish&&!duelling},get braking(){return age>6.02}}
}
