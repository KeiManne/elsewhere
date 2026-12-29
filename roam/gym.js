import {gymCoffee} from './gymCoffee.js';
import {reliefMap} from './relief.js';
import hide from './surfaces/grainLeather.webp';
import {roomLight} from './roomLight.js';
import probe from './gymLight.json' with {type:'json'};
import {gymRoom} from './gymRoom.js';
import {fighter,gymCast} from './gymFighters.js';
import {knockout} from './knockout.js';
import {createSparState} from './gymSpar.js';

const {PI,sin,cos,atan2,hypot,min,max,exp,abs}=Math;
const clamp=(x,a=0,b=1)=>max(a,min(b,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const face=(a,b)=>atan2(a.x-b.x,a.z-b.z);
const turn=(a,b,k)=>a+k*atan2(sin(b-a),cos(b-a));
const reach=kind=>kind==='kick'?1.48:1.23;
function boxer(T,scene,phil,api,cast){
 const body=fighter(T,phil,api.reduced,cast),pos=body.root.position,previous=pos.clone();
 scene.add(body.root);
 const gait={cycle:0,forward:1,side:0,rate:1.54};
 let action='',age=0,duration=1,last=0;
 function play(kind,seconds){
   action=kind;age=0;duration=seconds||1;
   if(kind==='punch'||kind==='kick')api.foley('sleeve',kind==='kick'?1.17:.82,phil?.32:-.26)
 }
 function advance(dt,contact){
   if(!action)return;
   const mark=duration*.45;
   if(age<mark&&age+dt>=mark&&(action==='punch'||action==='kick'))contact(action);
   age+=dt;if(age>=duration)action=''
 }
 function show(t,stance='idle',speed=0,contactDepth=null,ropes=0){
   const dt=t-last,dx=pos.x-previous.x,dz=pos.z-previous.z,d=hypot(dx,dz);
   previous.copy(pos);last=t;
   if(!action&&speed&&dt>0&&d>.0005&&d<.24){
     const a=body.root.rotation.y,run=stance==='run';
     gait.forward=(-dx*sin(a)-dz*cos(a))/d;gait.side=(dx*cos(a)-dz*sin(a))/d;
     speed=min(7,d/dt);gait.rate=run?2.08:clamp(1.02+.237*speed,1.18,2.08);
     const contact=run?clamp(1.63/speed,.22,.411):.504;
     const before=Math.floor(2*gait.cycle+contact);
     gait.cycle+=dt*gait.rate;
     if(Math.floor(2*gait.cycle+contact)!==before){
       const turf=pos.y<.08&&pos.x>3.72&&pos.x<6.32&&pos.z< -3;
       const strength=(phil?.36:.64)*clamp(speed*.37,.43,1.28);
       api.foley(turf?'grass':pos.y>.5?'canvas':'mat',strength,phil?.26:-.14);
       if(!turf&&abs(gait.side)>.53)api.foley('scrape',strength*.24,gait.side*.29)
     }
   }
   gait.depth=contactDepth;gait.ropes=ropes;
   body.pose(action||stance,age/duration,t,speed,0,gait)
 }
 return {...body,pos,play,show,advance,get action(){return action}}
}
export function* gym(T,scene,camera,api){
 const cast=gymCast(T);
 const room=yield* gymRoom(T,scene,camera,api,cast),{ring,gate,trouble,bags}=room;
 yield;
 const me=boxer(T,scene,false,api);
 yield;
 const phil=boxer(T,scene,true,api,cast),p=me.pos,q=phil.pos;
 const coffee=gymCoffee(T,scene,api);
 const freeLight=roomLight(T,scene,'gym',undefined,reliefMap(T,scene,hide),probe);
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const hud=document.createElement('div'),call=document.createElement('div'),sparStyle=document.createElement('style');
 sparStyle.textContent=`
   .round-clock.counter{box-shadow:0 0 0 2px #ffcf6e,0 0 20px #ffaa3390!important}
   .round-call.counter{background:#341c0be8!important;color:#ffe296!important;border:1px solid #ffcf6e}
   .counter-bar{position:absolute;left:50%;top:calc(var(--top) + 110px);translate:-50% 0;width:136px;height:4px;border-radius:3px;background:#1a111a99;overflow:hidden;pointer-events:none}
   .counter-bar i{display:block;height:100%;background:linear-gradient(90deg,#ff9e42,#ffe78a);transform-origin:0 50%;transform:scaleX(var(--win,0))}
   .counter-flash{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 9vw rgba(255,204,96,var(--glow,0))}
 `;
 const counterBar=document.createElement('div');counterBar.className='counter-bar';counterBar.innerHTML='<i></i>';counterBar.hidden=true;
 const counterFlash=document.createElement('div');counterFlash.className='counter-flash';
 const stepOutBtn=document.createElement('button');stepOutBtn.type='button';stepOutBtn.className='spar-exit';stepOutBtn.hidden=true;
 stepOutBtn.innerHTML='Step out <kbd>Esc</kbd>';stepOutBtn.setAttribute('aria-label','Step out of the ring');
 hud.className='round-clock';hud.hidden=true;
 hud.innerHTML='<div>Keith <em>0</em></div><b>0:30</b><div><em>0</em> Phil</div>';
 call.className='round-call';call.setAttribute('role','status');call.hidden=true;
 api.hud.append(sparStyle,counterFlash,hud,stepOutBtn,counterBar,call);
 const [mine,his]=hud.querySelectorAll('em'),clock=hud.querySelector('b');
 const bout=createSparState();
 const ringFighters=[{x:0,z:0,push:0},{x:0,z:0,push:0}];
 let breakaway=false,runTime=0,bagFocus=0,glow=0;
 let best=Number(api.storage.getItem('integr8.hits')||0);
 let bestCleanStreak=Number(api.storage.getItem('km.gym.streak.v1')||0);
 let cleanStreak=0,roundBestStreak=0;
 let state,age,heading,pitch,target,bag,tip,side,round,loss,score,tally,guard,next,combo,flash=0;
 let bet=false,won=false;
 let carry=0,back=0,rock=0,bump=0;
 const rope=ring.z-ring.half+.219;
 const origin=V(),start=V(),aim=V(),oldCamera=V(),oldView=new T.Quaternion();
 function say(text,seconds,accent=false){
   if(text.startsWith('“')){api.speak('Phil',text);text=''}
   call.classList.toggle('counter',accent);
   call.textContent=text;call.hidden=!text;tip=seconds
 }
 function phase(name){
   state=name;age=0;target='';api.prompt('');api.note('');say('',0);
   api.root.classList.toggle('phil',name!=='floor');api.root.classList.toggle('latte',name==='coffee');
   hud.hidden=name!=='spar';stepOutBtn.hidden=name!=='spar';counterBar.hidden=true;hud.classList.remove('counter');api.clear()
 }
 function reset(rematch=false){
   phase('floor');room.reset();coffee.reset();bout.reset();bet=won=false;api.vehicle('','WASD move  ·  E use  ·  X punch  ·  G kick  ·  Space guard');
   p.set(rematch?gate.x:0,0,rematch?-6.13:-1.53);q.set(ring.x,ring.y,rope);
   phil.root.rotation.y=PI;me.root.rotation.y=heading=0;pitch=.09;
   me.play('',0);phil.play('',0);bag=null;flash=glow=bagFocus=0;loss=null;
   score=tally=combo=carry=back=rock=bump=cleanStreak=roundBestStreak=0;guard=false;next=1.2;side=0;round=0;
   hud.classList.remove('late','counter');clock.textContent='0:30';mine.textContent=his.textContent='0';
   counterFlash.style.setProperty('--glow','0')
 }
 function stepOut(){
   if(state!=='spar'||loss)return;
   reset(true);walkView();
   api.foley('wood',.6);
   api.note('Stepped out of the ring.',2.2)
 }
 stepOutBtn.onclick=stepOut;
 function onKeyDown(e){
   if(e.code!=='Escape'||state!=='spar'||loss)return;
   if(document.querySelector('#book')?.open)return;
   const dep=document.querySelector('#departures');
   if(dep&&!dep.hidden)return;
   e.preventDefault();e.stopPropagation();
   stepOut()
 }
 window.addEventListener('keydown',onKeyDown);
 reset();
 function listener(){
   const m=camera.matrixWorld.elements,dx=q.x-camera.position.x,dz=q.z-camera.position.z;
   // The scripted climb from the turf ends at the ring. A player on
   // that route is still listening even if the path takes them round a post.
   const listener=state==='trouble'?trouble:state==='climb'?ring:p;
   return {x:listener.x,z:listener.z,deck:'gym',range:hypot(q.x-listener.x,q.z-listener.z),pan:.71*(dx*m[0]+dz*m[2])/max(1,hypot(dx,dz))}
 }
 function chart(){
   return {x:p.x,z:p.z,yaw:heading,hide:state!=='floor',points:[
     {...gate,name:'Spar with Phil',icon:'gym'},{...trouble,name:'Phil’s kick shields',icon:'gym'},
     {...bags[2],name:'Heavy bags',icon:'gym'},{x:0,z:0,name:'Ocean Drive',icon:'city'},
     ...(coffee.pending()?[{x:coffee.spot.x,z:coffee.spot.z,name:'Your coffee',icon:'gym'}]:[])]}
 }
 function items(){
   return [{id:'round',name:'Spar with Phil',icon:'gym',description:'One round. Thirty seconds. See how many clean hits you can land.'+(api.has('phil-spar')?' Your best so far is '+best+'.':''),action:'Show ring'},
    {id:'pads',name:'Phil’s kick shields',icon:'gym',description:'“Oh, mate, I just stacked those!”',action:'Show shields'},
    {id:'heavy',name:'Heavy bags',icon:'gym',description:'Walk up to a bag and try a punch or a kick.',action:'Show bags'}]
 }
 function equip(id){api.route(chart().points[{round:0,pads:1,heavy:2}[id]].name)}
 function action(key){
   if(state==='trouble'&&age>.28){
     if(['use','primary','boost'].includes(key))breakaway=true;
     return
   }
   if(state!=='floor'&&state!=='spar')return;
   const use=key==='use'||key==='primary';
   if(state==='floor'&&use&&target){
     if(target==='exit'){api.exit();return}
     if(target==='coffee'){
       phase('coffee');start.copy(p);me.play('',0);
       oldCamera.copy(camera.position);oldView.copy(camera.quaternion);return
     }
     if(target==='ring'){
       bet=api.has('phil-spar')&&!api.has('phil-coffee');
       phase('climb');room.setOpen();start.copy(p);oldCamera.copy(camera.position);oldView.copy(camera.quaternion);
       me.play('',0);api.foley('wood');api.speak('Phil',bet?'Beat your best and I’ll buy you a coffee.':'Easy round, yeah?');return
     }
   }
   const kind=key==='tool'||key==='secondary'?'kick':key==='swing'||key==='primary'||key==='use'&&target==='bag'?'punch':'';
   if(state==='floor'&&target==='pads'&&(use||kind)){
     phase('trouble');breakaway=false;runTime=0;api.vehicle('',' ');start.copy(p);me.root.rotation.y=face(p,trouble);
     me.play('kick',.64);api.foley('switch');return
   }
   if(!kind||me.action||state==='spar'&&round>=29.12)return;
   if(state==='floor'&&bag)me.root.rotation.y=face(p,bag);
   me.play(kind,kind==='kick'?.62:.365)
 }
 function lens(fov){
   if(abs(camera.fov-fov)>.02){camera.fov=fov;camera.updateProjectionMatrix()}
 }
 function walkView(){
   const narrow=camera.aspect<.86,r=narrow?3.6:3.08;
   const s=sin(heading),c=cos(heading),off=narrow?.32:.58;
   const dx=s*r+c*off,dz=c*r-s*off;
   const dist=hypot(dx,dz),ux=dx/dist,uz=dz/dist,nx=-uz,nz=ux;
   const hit=(x,z)=>abs(x)>8.4||z< -24.4||z>-.35||room.blocked(x,z)||
     (abs(x-ring.x)<3.55&&abs(z-ring.z)<3.55)||bags.some(b=>hypot(x-b.x,z-b.z)<.44);
   let f=1;
   // Keep a clear boom inside the perimeter, reception desk and front wall.
   for(let i=.04;i<=1;i+=.025){
     const x=p.x+dx*i,z=p.z+dz*i;
     if(hit(x,z)||hit(x+ux*.24,z+uz*.24)||
        (i>=.25&&(hit(x+nx*.14,z+nz*.14)||hit(x-nx*.14,z-nz*.14)))){
       f=max(.04,i-.025);break
     }
   }
   camera.position.set(clamp(p.x+dx*f,-8.35,8.35),1.6+pitch*r+.95*(1-f),min(-.35,p.z+dz*f));
   aim.set(p.x-s*2.45,1.31-pitch*1.65,p.z-c*2.45);
   if(narrow&&p.x>3.4){
     const pull=ease((3.65-distance(p,trouble))/1.7)*.57;
     aim.x+=(trouble.x-aim.x)*pull;aim.z+=(trouble.z-aim.z)*pull
   }
   if(narrow&&bagFocus)aim.x+=bagFocus;
   camera.lookAt(aim);
   lens(narrow?73:62)
 }
 function floor(dt,t,input){
   heading-=input.lookX*.0049;pitch=clamp(pitch+input.lookY*.0028,-.19,.63);
   const speed=(input.boost?6.52:3.93)*(me.action?.26:input.jump?.45:1)/max(1,hypot(input.x,input.z));
   const dx=speed*(input.x*cos(heading)-input.z*sin(heading)),dz=speed*(-input.x*sin(heading)-input.z*cos(heading));
   const x=p.x,z=p.z;
   const n=1+Math.floor(speed*dt/.11);
   for(let i=0;i<n;i++){
     if(!room.blocked(p.x+dx*dt/n,p.z))p.x+=dx*dt/n;
     if(!room.blocked(p.x,p.z+dz*dt/n))p.z+=dz*dt/n
   }
   if(abs(p.x)<1.1&&p.z>-.16&&dz>0){api.exit();return}
   const amount=hypot(p.x-x,p.z-z),pace=amount/max(.001,dt);
   if(amount>.001&&!me.action)me.root.rotation.y=turn(me.root.rotation.y,atan2(-dx,-dz),1-exp(-dt*18));
   bag=null;
   for(const b of bags)if(distance(b,p)<(bag?distance(bag,p):1.55))bag=b;
   const focus=bag?(bag.x-p.x)*.63:0;
   bagFocus+=(focus-bagFocus)*(1-exp(-dt*12));
   let depth=null;
   if(bag&&me.action){
     const centre=room.bagCentre(bag,me.action==='kick');
     me.root.rotation.y=turn(me.root.rotation.y,face(p,centre),1-exp(-dt*14));
     depth=distance(p,centre)-.225
   }
   const onSide=p.x>3.12&&p.x<6.32&&abs(p.z-ring.z)<3.08;
   target=coffee.pending()&&p.x> -3.11&&distance(p,coffee.spot)<1.61?'coffee':distance(p,trouble)<2.12?'pads':distance(p,gate)<2.05||onSide?'ring':bag?'bag':abs(p.x)<1.47&&p.z> -1.06?'exit':'';
   api.prompt(({coffee:'Pick up your coffee',pads:'Knock over Phil’s kick shields',ring:api.has('phil-spar')?'Spar again · Your best is '+best:'Spar with Phil · 30 sec',exit:'Back to Ocean Drive',bag:'Hit the bag'})[target]||'');
   me.advance(dt,kind=>{
     if(!bag)return;
     const force=kind==='kick'?1:.69;
     if(room.hitBag(p.x,p.z,force)){
       api.foley('bagThud',force,-.14)
     }
   });
   me.show(t,input.jump?'block':pace>4.31?'run':pace>.17?'walk':'idle',pace,depth);
   phil.show(t,'idle',0,null,1);
   walkView()
 }
 function pickup(dt,t){
   const {spot}=coffee,gather=ease(age/.62);
   p.lerpVectors(start,origin.set(spot.x+.55,0,spot.z),gather);
   me.root.rotation.y=turn(me.root.rotation.y,PI/2,ease(age/.46));
   me.show(t,gather<1?'walk':'idle',gather<1?1.83:0);phil.show(t,'idle',0,null,1);
   const weight=coffee.place(age);
   if(weight>0){me.hold(coffee.grips,weight,.13*weight,.065*weight);me.head.rotation.x-=weight*.42}
   if(age>=1.48&&age-dt<1.48){
     api.remember('phil-lid');room.scorecard(best);
     api.foley('lid')
   }
   if(age>=2.06&&age-dt<2.06)api.speak('Phil','Take the gloves off first, mate.');
   const narrow=camera.aspect<.85;
   const blend=api.reduced?1:ease(age/.77);
   camera.position.set(spot.x-(narrow?.771:.579),1.459,spot.z-(narrow?.052:.056));
   camera.lookAt(spot.x+.084,1.257,spot.z);
   if(age<.77){
     camera.position.lerp(oldCamera,1-blend);camera.position.y+=.42*sin(blend*PI);camera.quaternion.slerp(oldView,1-blend)
   }
   if(age>=2.97){
     oldCamera.copy(camera.position);oldView.copy(camera.quaternion);walkView();
     const leave=api.reduced?1:ease((age-2.97)/.74);
     camera.position.lerp(oldCamera,1-leave);camera.quaternion.slerp(oldView,1-leave);
     if(leave>=1)phase('floor')
   }
 }
 function ringView(dt){
   const narrow=camera.aspect<.85;
   side=turn(side,face(p,q),api.reduced?1:1-exp(-dt*10));
   const a=side+(narrow?.63:1.13),d=distance(p,q);
   const r=(narrow?3.22:2.95)+max(0,d-1.3)*(narrow?.81:.46);
   const x=(p.x+q.x)*.5,z=(p.z+q.z)*.5;
   rock+=(flash-rock)*(1-exp(-dt*26));
   const recoil=api.motion.impacts*.081*rock;
   const floor=ring.y;
   camera.position.set(x+sin(a)*(r+recoil),floor+1.169+.142*d+recoil,z+cos(a)*(r+recoil));
   camera.lookAt(x,floor+.876,z);
   lens(narrow?62:44)
 }
 const pivot=V(3.53,0,-6.05);
 const mitts=[V(-.109,1.224,-.434),V(.109,1.224,-.434)];
 const corner=V(),cornerAim=V(),view=new T.Quaternion();
 function onRopes(){
   if(state==='climb')return 1-ease((age-.343)/.373);
   if(state==='trouble')return 1-ease((age-.205)/.296);
   return state==='floor'||state==='coffee'?1:0
 }
 function climb(dt,t){
   // The turf also leads to the front steps. Walk round the post before climbing.
   const via=start.x>2.9;
   const bend=via?distance(start,pivot)/5.32:0,lead=via?bend+.781:0;
   const u=clamp((age-lead)/1.47);
   if(age<lead){
     if(age<bend)p.lerpVectors(start,pivot,age/bend);
     else p.lerpVectors(pivot,origin.set(gate.x,0,-6.1),(age-bend)/.781);
     me.root.rotation.y=turn(me.root.rotation.y,age<bend?face(start,pivot):PI/2,1-exp(-dt*19))
   }else{
     p.x=(via?gate.x:start.x)+(gate.x-(via?gate.x:start.x))*ease(u*2.7);
     p.z=(via?-6.1:start.z)*(1-u)+(ring.z+1.07)*u;
     p.y=ring.y*ease((-p.z-6.79)/1.28);me.root.rotation.y=0
   }
   const step=ease((age-.428)/(lead+1.042)),rest=onRopes();
   q.z=rope+(ring.z-.47-rope)*step;
   phil.root.rotation.y=PI;me.show(t,age<lead?'run':'walk',3);
   phil.show(t,step>0&&step<1?'walk':'idle',step>0&&step<1?2.23:0,null,rest);
   const touch=ease((age-.673)/.209)*(1-ease((age-.91)/.29));
   if(!api.reduced){
     if(touch>0)phil.hold(mitts,touch,.017*touch,.014*touch);
     if(age-dt<.88&&age>=.88)api.foley('glove',.21,.05)
   }
   if(age>=lead&&p.z< -8.52)room.setOpen(false);
   side=0;ringView(dt);
   const blend=ease((age-lead+.01)/1.35);
   if(age<lead){heading=turn(heading,me.root.rotation.y,1-exp(-dt*5));walkView();oldCamera.copy(camera.position);oldView.copy(camera.quaternion)}
   else{camera.position.lerp(oldCamera,1-blend);camera.quaternion.slerp(oldView,1-blend)}
   // Take the invitation from inside the ropes. Come back to the
   // normal ring view before the bell, on the same simulation tick.
   if(!api.reduced&&api.motion.amount&&age<1.45){
     const portrait=api.motion.amount*(1-ease((age-.92)/.519)),narrow=camera.aspect<.86;
     const inClose=ease((age-.291)/.607);
     corner.set(q.x+.79-.389*inClose,q.y+.968+.585*inClose,q.z+(narrow?3.46-1.8*inClose:2.699-1.41*inClose));
     cornerAim.set(q.x+.016,q.y+.88+.626*inClose,q.z+.071+.062*inClose);
     view.copy(camera.quaternion);
     camera.position.lerp(corner,portrait);
     camera.lookAt(cornerAim);camera.quaternion.slerp(view,1-portrait)
   }
   if(u>=1){
     bout.reset();cleanStreak=roundBestStreak=0;
     phase('spar');api.vehicle('','W S move  ·  A D circle  ·  X punch  ·  G kick  ·  Space guard');room.ringBell();
     say(api.has('phil-spar')?'Beat your best of '+best+'. Time Space to counter.':'Land clean hits. Time Space to counter.',1.9);
     mine.textContent=his.textContent='0'
   }
 }
 function within(a){
   const range=ring.half-.45;
   a.x=clamp(a.x,ring.x-range,ring.x+range);a.z=clamp(a.z,ring.z-range,ring.z+range)
 }
 function move(a,angle,forward,right){
   a.x+=right*cos(angle)-forward*sin(angle);a.z-=right*sin(angle)+forward*cos(angle);within(a)
 }
 function spar(dt,t,input){
   round+=dt;clock.textContent='0:'+String(max(0,Math.ceil(30-round))).padStart(2,'0');
   if(round>=20&&round-dt<20)api.speak('Phil','Ten seconds!');
   if(round>25)hud.classList.add('late');
   const final=round>=29.06;
   const facing=face(p,q);
   // Follow through over several steps. The feet slide a little before
   // taking the weight back, even when both fighters reach the ropes.
   const fraction=1-exp(-dt*12);
   if(back>.0001){move(p,facing,-back*fraction,0);back*=1-fraction}
   if(carry>.0001){move(q,facing+PI,-carry*fraction,0);carry*=1-fraction}
   guard=input.jump&&!me.action&&!final;
   bout.tick(dt,guard);
   const step=(!final?dt:0)*(guard?1.36:me.action?.97:input.boost?3.17:2.53)/max(1,hypot(input.x,input.z));
   move(p,facing,step*input.z,step*input.x);
   const gap=distance(p,q),a=face(q,p);
   const advance=clamp((gap-1.065)*6,-1.7,final?11:3.26);
   const pace=final?1:phil.action?.22:1;
   move(q,a,advance*pace*dt,final?0:sin(round*2.42)*.71*pace*dt);
   const separation=.91-distance(p,q);
   if(separation>0){move(p,facing,-separation*.5,0);move(q,a,-separation*.5,0)}
   me.root.rotation.y=face(p,q);phil.root.rotation.y=face(q,p);
   if(final){
     if(round>=29.645&&phil.action!=='kick')phil.play('kick',.78)
   }else if(!phil.action&&round>=next&&distance(p,q)<1.34&&round<28.73){
     combo++;const kick=combo%3===0;
     phil.play(kick?'kick':'punch',kick?.83:.595);
     next=round+(combo%4===1?.741:1.35+.36*cos(combo*.84));
   }
   me.advance(dt,kind=>{
     if(final||distance(p,q)>reach(kind))return;
     const parry=phil.action==='block'||!phil.action&&(score+combo)%4===3;
     const hit=bout.onPlayerStrike({philBlocked:parry});
     if(!hit.landed){
       api.foley('leather',.43,.18);flash=.34;
       phil.play('block',.31);say('Phil blocked it.',.48);return
     }
     cleanStreak++;
     if(cleanStreak>roundBestStreak)roundBestStreak=cleanStreak;
     if(cleanStreak>bestCleanStreak){
       bestCleanStreak=cleanStreak;
       api.storage.setItem('km.gym.streak.v1',String(bestCleanStreak))
     }
     score+=hit.points;
     mine.textContent=String(score);
     if(hit.counter){
       api.foley('smack',.95,.18);
       api.foley('clap',.68,-.34);
       if(hit.multiplier>=3)room.ringBell(.42);
       room.cheer(1);
       flash=1;glow=.92;
       phil.play('hit',.34);
       carry=kind==='kick'?.48:.29;
       say(hit.multiplier>=3?'Counter x3! +3':'Counter! +2',.95,true)
     }else{
       api.foley('leather',.89,.18);flash=.64;
       if(hit.streak>=3){room.cheer(.6);say('Clean combo ('+hit.streak+')',.55)}
       if(!phil.action||kind==='kick'&&combo%2===0)phil.play('hit',.271);
       carry=kind==='kick'?.32:.14
     }
     if(score>=1&&score<=hit.points&&round<17)api.speak('Phil',api.has('phil-spar')?'There you go. You got me.':'Ah! Nice one!')
   });
   phil.advance(dt,kind=>{
     if(final||distance(p,q)>reach(kind))return;
     const defence=bout.onIncoming(guard);
     if(defence.outcome==='perfect'){
       api.foley('leather',.54,-.12);
       api.foley('bell',.36,.24);
       room.cheer(.85);
       flash=.72;glow=.82;
       phil.play('hit',.24);
       carry=.12;
       say('Perfect guard! Counter now',.9,true);
       return
     }
     api.foley('leather',defence.outcome==='blocked'?.37:1,-.18);
     flash=defence.outcome==='blocked'?.23:1;
     if(defence.outcome==='blocked'){say('Blocked',.38);return}
     cleanStreak=0;
     his.textContent=String(++tally);me.play('hit',.286);
     back=kind==='kick'?.35:.12
   });
   const openCounter=bout.counterWindow>0&&!final;
   hud.classList.toggle('counter',openCounter);
   counterBar.hidden=!openCounter;
   if(openCounter)counterBar.style.setProperty('--win',bout.counterRatio.toFixed(3));
   const speed=step*hypot(input.x,input.z)/max(dt,.001);
   const range=distance(p,q);
   me.show(t,guard?'block':speed>.1?'walk':'idle',speed,range-(phil.action==='block'?.485:.153));
   const shuffle=hypot(advance,final?0:sin(round*2.42)*.71);
   phil.show(t,shuffle>.26?'walk':'idle',shuffle,range-(guard?.485:.153));
   ringView(dt);
   if(round>=30){
     phase('down');api.foley('leather',1.37,-.12);
     won=bet&&score>best;
     if(won)api.remember('phil-coffee');
     best=max(best,score);api.storage.setItem('integr8.hits',String(best));room.scorecard(best);
     api.passport?.submit('gym_spar',score);
     api.passport?.submit('gym_streak',roundBestStreak);
     const line=api.has('phil-spar')?'I reckon you had me that time.':'You warmed up yet?';
     api.speak('Phil',line);loss=knockout(api,'“'+line+'”')
   }
 }
 function down(dt,t){
   if(!bump&&age>.655){bump=1;api.foley('canvas',2.1,-.26)}
   me.pose('down',clamp(age/.87),t);phil.pose('win',clamp((age-.44)/.75),t);
   ringView(dt);
   if(api.motion.amount){const b=api.motion.amount*ease(age/2.8);camera.translateY(b*1.16);camera.rotateX(-b*.22)}
   if(loss.update(dt)){
     const result=!score?'Phil hasn’t broken a sweat.':score===1?'You landed one clean hit.':('You landed '+score+' clean hits.');
     const prize=won;
     reset(true);walkView();
     if(prize)api.speak('Phil','Latte’s on the counter.');
     api.discover('phil-spar',result+(coffee.pending()?' Your coffee’s at reception.':''))
   }
 }
 function troubleRun(dt,t,input){
   if(age<=.51){
     const d=distance(start,trouble);
     p.lerpVectors(start,aim.set(trouble.x,0,trouble.z),max(0,1-1.33/d)*ease(age/.267))
   }
   me.advance(dt,()=>{room.knock();api.foley(api.reduced?'pads':'leather');say(api.has('phil-chase')?'“Go on, outside!”':'“Oh, mate, I just stacked those!”',1.86);room.setOpen()});
   const u=clamp((age-.51)/1.36);
   q.set(ring.x,ring.y*(1-ease((u-.69)/.27)),rope+(ring.z+5.52-rope)*u);
   // Let Phil get out of the ring even if the player hesitates.
   if(u>.76)room.setOpen(false);
   if(u===1)q.x+=4.26*ease((age-1.87)/1.17);
   if(age<=.51){me.show(t);phil.show(t,'idle',0,null,onRopes());walkView();return}
   if(age-dt<=.51){
     start.copy(p);api.prompt('Run outside');api.vehicle('','W to run  ·  E to head for the door');
     oldCamera.copy(camera.position);oldView.copy(camera.quaternion)
   }
   if(input.z||input.boost||age>5.85)breakaway=true;
   if(!breakaway){
     if(!api.has('phil-chase')&&age>=3.1&&age-dt<3.1)say('“Go on, outside!”',2.6);
     me.root.rotation.y=turn(me.root.rotation.y,PI,dt*6);me.show(t);
     phil.root.rotation.y=u<1?PI:face(q,p);phil.show(t,age<3.1?'run':'idle',4.7);
     // Orbit the stack once it has come down. A straight line between
     // these views passes through Keith's head and the flying shields.
     const w=api.reduced?1:ease((age-.85)/1.02),r=distance(oldCamera,p);
     const end=min(1.28,8.32-p.x),radius=r+(hypot(end,3.01)-r)*w;
     const from=face(oldCamera,p),to=atan2(end,-3.01);
     let arc=turn(from,to,1)-from;
     if(p.x>6.22&&abs(arc)>1.73&&sin(from+arc*.5)>0)arc-=Math.sign(arc)*2*PI;
     const angle=from+w*arc;
     camera.position.set(clamp(p.x+sin(angle)*radius,3.19,8.42),oldCamera.y+(2.34-oldCamera.y)*w+.38*sin(w*PI),p.z+cos(angle)*radius);
     aim.set(0,0,-r).applyQuaternion(oldView).add(oldCamera);
     // Keep Keith in portrait framing even when kicking from the wall.
     const line=p.x-end*(-4.45-p.z)/3.01;
     aim.lerp(origin.set(p.x,1.04,p.z),ease(w*2.3)).lerp(origin.set(clamp(2.74,line-1.26,line+1.26),1.11,-4.45),ease((w-.82)/.18));
     camera.lookAt(aim);lens(camera.aspect<.86?72:62);
     return
   }
   // The first input commits Keith to the route around the corner post.
   if(!runTime){api.prompt('');api.vehicle('',' ');say('',0)}
   runTime+=dt;
   const turnAt=origin.set(4.71,0,-4.46);
   if(runTime<1.36){
     p.lerpVectors(start,turnAt,runTime/1.36);me.root.rotation.y=face(start,turnAt)
   }else{
     const v=clamp((runTime-1.36)/1.05);
     p.lerpVectors(turnAt,aim.set(0,0,0),v);me.root.rotation.y=face(turnAt,aim);
     q.lerp(aim.set(1,0,-1.56),v)
   }
   phil.root.rotation.y=u<1?PI:face(q,p);
   phil.show(t,age<3.04||runTime>1.36?'run':'idle',5.5);me.show(t,'run',6);
   camera.position.set(p.x-1.54,2.62,p.z+3.69);
   camera.lookAt((p.x*3+q.x)/4,1.11,p.z-.4);lens(camera.aspect<.86?76:64);
   if(runTime>=2.41){api.camp.phil=true;api.exit()}
 }
 let jaw=0,look=0,nod=0;
 function update(dt,t,input){
   const speech=api.mouth('Phil');
   jaw+=(speech-jaw)*(1-exp(-dt*(speech>jaw?38:18)));
   age+=dt;flash=max(0,flash-dt*5.42);
   glow=max(0,glow-dt*2.4);
   counterFlash.style.setProperty('--glow',api.reduced?'0':(glow*.42).toFixed(3));
   if(tip>0&&(tip-=dt)<=0)call.hidden=true;
   if(state==='floor')floor(dt,t,input);
   else if(state==='coffee')pickup(dt,t);
   else if(state==='climb')climb(dt,t);
   else if(state==='spar')spar(dt,t,input);
   else if(state==='down')down(dt,t);
   else troubleRun(dt,t,input);
   const inRing=state==='spar'||state==='down';
   if(!api.reduced){
     // Track the player crossing the turf before the shoulders catch up.
     const listening=state==='floor'||state==='climb'||state==='coffee';
     const delta=face(q,p)-phil.root.rotation.y;
     const target=listening?clamp(atan2(sin(delta),cos(delta)),-.62,.62):0;
     look+=(target-look)*(1-exp(-dt*12));
     const pitch=listening?atan2(p.y-q.y,max(1.2,distance(p,q))):state==='down'?-.39*ease(age/.72):0;
     nod+=(pitch-jaw*.074-nod)*(1-exp(-dt*9));
     const glance=state==='climb'?1-ease((age-.182)/.277):state==='floor'?1-ease((12-distance(p,q))*.4):0;
     phil.head.rotation.y+=look-.531*glance;
     phil.head.rotation.x+=nod+.062*glance
   }
   const at=api.spokenTime('Phil');
   const offer=state==='climb'?sin(PI*ease((at-.14)/.65)):0;
   phil.head.express(dt,api.spokenLine,at,speech,.66*jaw+.63*offer,api.reduced?0:look*.84-.32*offer,offer*.49);
   ringFighters[0].x=p.x;ringFighters[0].z=p.z;ringFighters[0].push=back;
   ringFighters[1].x=q.x;ringFighters[1].z=q.z;ringFighters[1].push=carry;
   room.update(dt,t,p,inRing||state==='climb'&&p.y>=ring.y&&p.z< -8.11,inRing?Math.ceil(max(0,30-round)):null,onRopes(),inRing?ringFighters:null)
 }
 function dispose(){window.removeEventListener('keydown',onKeyDown);stepOutBtn.remove();sparStyle.remove();counterFlash.remove();hud.remove();counterBar.remove();call.remove();freeLight();loss?.dispose();api.root.classList.remove('phil','latte');room.dispose?.()}
 return {portrait:me.root,update,listener,items,equip,action,chart,dispose,recover:()=>reset(),get locked(){return state!=='floor'},get caught(){return !!loss}}
}
