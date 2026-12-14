import {cityHero} from './cityHero.js';
import {streetAct} from './cityGags.js';
const {atan2,sin,cos,hypot,min,max,abs,exp,PI}=Math;
const wrap=x=>atan2(sin(x),cos(x));
// Skin, hair, top, trousers, trim, cut, hairstyle, height and shoulder width.
// A consistent wardrobe keeps the named locals recognisable across visits.
const locals=[
 [0xba7048,0x301c27,0xa53725,0x34455c,0xc59957,'tank','bun',.93,.88],
 [0xde975e,0x25151c,0x2e3849,0x645544,0xad6b43,'shirt','wave',1,.99],
 [0x75412d,0x17131b,0xdd982f,0x284643,0xf4dba3,'tee','crop',1.02,1.08],
 [0xe8ac80,0x9b3f26,0x409e92,0x222939,0xf1b566,'tank','bob',.89,.85],
 [0xb26744,0x281a24,0x8d4a75,0x4a3646,0xd9c5ab,'shirt','bun',.96,.89],
 [0x84402e,0x1d171c,0xf8dbb2,0x5c3944,0x385371,'tee','curl',.97,1.03],
 [0xd99569,0x7a4e28,0x51828e,0x413b46,0xfda553,'shirt','crop',1.04,1.02],
 [0x773d2c,0x301e22,0xd04d47,0x363653,0xffbd48,'tank','curl',.95,.92],
 [0xd48c5d,0x49322a,0x344970,0xd0915f,0xd86e35,'tee','cap',.99,1.03],
 [0x93472d,0x171a22,0x3f9272,0x27485a,0x95d3cb,'shirt','wave',.98,1.01]
];
const staff={
 boris:[0xd6885d,0x4e352e,0x222132,0x252536,0xb42537,'suit','wave',1.035,1.16],
 clerk:[0xaf6241,0x281d22,0xb3262c,0x2c3541,0xffcd68,'polo','cap',.965,.99],
 vendor:[0xdf9667,0x45312e,0x117477,0x552f35,0xffcc52,'polo','cap',.96,1.04]
};
export function human(T,id,reduced){
 const [skin,hair,top,jean,trim,fit,style,scale,width]=staff[id]||locals[id%locals.length]||locals[0];
 const actor=cityHero(T,reduced,{local:typeof id==='number'?id:null,skin,hair,top,jean,trim,fit,style,shorts:id===2||id===7||id===8,slim:width<.95,shades:id==='boris'||id===3||id===8});
 actor.root.scale.set(width,scale,scale);
 return {root:actor.root,body:actor.body,limbs:actor.limbs,head:actor.head,feet:actor.feet,seat:actor.seat,update(dt,t,speed=0,look=0,gesture=0,duck=0,fall=null){
   actor.update(dt,t,speed/scale,0,0,look,gesture,duck,fall)
 }}
}
export function resident(T,scene,x,z,i,reduced){
 const actor=human(T,i,reduced),{root}=actor;
 root.position.set(x,0,z);root.rotation.y=x<0?-PI*.5:PI*.5;
 scene.add(root);
 const act=reduced?null:streetAct(T,i,actor);
 return {x,z,...actor,index:i,fright:0,hurt:false,down:null,act,step:i%2?-1:1,wait:0,attention:0,wave:0,pause:0,hello:0,checking:0,reduced}
}
// A nearby impact interrupts conversations and performances. Keep the
// reaction with the resident so leaving camera range cannot reset it.
const calls={Zia:'Get down!',Ari:'Oi! Watch it!',Eli:'Hey! Look out!'};
export function alarmStreet(residents,point,radius,api){
 let voice,closest=radius;
 for(const n of residents){
   if(!n.root.visible||n.down||n.root.userData.seated)continue;
   const a=n.root.position,d=hypot(a.x-point.x,a.z-point.z);
   if(d>=radius)continue;
   if(!n.fright){
     n.startled=true;
     if(d<closest&&calls[n.name]){voice=n;closest=d}
   }
   n.fright=max(n.fright||0,3.8+.37*(n.index%6))
 }
 if(voice&&!api.speaker)api.speak(voice.name,calls[voice.name])
}
export function knockDown(n,side){
 // A single impact may touch several samples in the same frame.
 if(n.down&&(n.down.fatal||n.down.time<.1))return;
 if(n.down)n.down.fatal=true;
 else n.down={side,time:0,fall:0,fatal:!!n.hurt};
 n.hurt=true;n.startled=false;n.pause=n.wave=n.checking=n.wait=0;
 n.fright=6;n.hello=2;
 n.act?.play(0,0,true,0)
}
export function walkResidents(residents,dt,t,p,car,velocity,away,pierfront,clear,view=0){
 let best=3.55,near=null;
 const heading=car?.root.rotation.y||0;
 for(let i=0;i<residents.length;i++){
   const n=residents[i],root=n.root,a=root.position;
   const d=hypot(p.x-a.x,p.z-a.z);
   if(i===0&&away)continue;
   root.visible=d<51;
   n.fright=max(0,(n.fright||0)-dt);
   if(n.down){
     const down=n.down;
     down.time+=dt;
     // Let the hips settle before the elbow takes the weight on the rise.
     // A fatal fall lasts for this visit. It never writes a quest flag.
     down.fall=min(.495,down.time)+(down.fatal?0:max(0,down.time-2.6));
     if(down.fall<1.36){
       if(root.visible)n.update(dt,down.fall,0,0,0,0,down);
       continue
     }
     n.down=null;n.startled=true;n.alarm=0
   }
   // One retreat per burst. A constant commotion mustn't herd people off the map.
   n.alarm=max(0,(n.alarm||0)-dt);
   const startled=n.startled&&!n.alarm&&root.visible;
   if(n.startled){n.startled=false;n.alarm=startled?1.6:max(n.alarm,.5)}
   if(!root.visible)continue;
   if(startled){n.wave=n.checking=0;n.hello=1.5}
   const reacting=n.alarm>.65||n.fright>0;
   const duck=reacting&&!n.reduced?max(min(1,(1.6-n.alarm)*9,(n.alarm-.65)*3),
     n.fright&&!n.pause?min(.72,n.fright*2):0):0;
   const face=atan2(a.x-p.x,a.z-p.z);
   const chat=!car&&d<3.5&&!n.fright;
   const stationary=i<2;
   const safe=(x,z)=>!pierfront.collision(x,z)&&(!clear||clear(x,z));
   // Project the oncoming car along the street before choosing a side to jump to.
   const side=(a.x-p.x)*cos(heading)-(a.z-p.z)*sin(heading);
   const ahead=(p.x-a.x)*sin(heading)+(p.z-a.z)*cos(heading);
   // Leave enough time to cross the full width of a lane, even when the
   // car arrives at a run. Someone in front of a stopped bonnet still moves.
   const danger=car&&abs(side)<1.99&&(
     abs(ahead)<car.length+.89||
     abs(velocity)>1.3&&ahead*velocity>0&&abs(ahead)<car.length+.85+abs(velocity)*.63
   );
   const blocked=!safe(a.x,a.z);
   n.pause=max(0,n.pause-dt);
   const flee=startled&&(!stationary||n.fright)&&(!n.reduced||n.fright);
   if((flee||danger||blocked||(!car&&d<.78))&&(!n.pause||!safe(n.escapeX,n.escapeZ))){
     const yaw=danger?heading+(side>0?PI/2:-PI/2):face;
     const distance=danger?max(1.28,2.34-abs(side)):n.fright?3.4+(i%4)*.74:1.28;
     for(const shift of [0,.64,-.64,PI,PI+.64,PI-.64,1.57,-1.57]){
       const x=a.x+sin(yaw+shift)*distance,z=a.z+cos(yaw+shift)*distance;
       // A clear landing is no help if reaching it means running through a car.
       if(!safe(x,z))continue;
       let open=true;
       if(!blocked)for(let u=.24;u<distance;u+=.24){
         if(!safe(a.x+sin(yaw+shift)*u,a.z+cos(yaw+shift)*u)){open=false;break}
       }
       if(open){
         n.escapeX=x;n.escapeZ=z;n.pause=n.fright?distance/4.8+.26:.88;break
       }
     }
   }
   const playing=n.act?.play(dt,d,reacting||n.pause>0||n.hurt,face);
   // Approach the ends of the pavement at a walk. Settle for a moment
   // before turning, rather than sliding backwards through the turn.
   const range=n.x< -8?1.83:i===9?4.6:i===3||i===4?3.8:2.67;
   const destination=n.z+(n.step??1)*range;
   n.wait=max(0,(n.wait??0)-dt);
   const targetX=n.pause?n.escapeX:n.x;
   const targetZ=n.pause?n.escapeZ:stationary?n.z:destination;
   const dx=targetX-a.x,dz=targetZ-a.z,dist=hypot(dx,dz);
   const waiting=reacting||chat&&(!stationary||hypot(p.x-n.x,p.z-n.z)<1.38||d<1.12);
   const course=atan2(-dx,-dz),turning=wrap(course-root.rotation.y);
   const pace=(n.hurt?.72:1.13+.12*(i%4))*min(1,dist*3.2)*max(0,cos(turning));
   const step=n.pause?4.8:waiting||playing||n.wait?0:pace;
   const stride=dist>.012?min(1,dt*step/dist):0;
   let moved=0;
   if(stride&&(blocked||safe(a.x+dx*stride,a.z+dz*stride))){
     a.x+=dx*stride;a.z+=dz*stride;moved=stride*dist/max(dt,.001)
   }
   a.y=pierfront.deck(a.x,a.z)?.033:0;
   if(!stationary&&!waiting&&!n.wait&&!playing&&!n.pause&&(dist<.051||(stride&&!moved))){
     n.step*=-1;n.wait=1.03+.37*(i%5)
   }
   const travelling=(n.pause||(!n.wait&&!playing&&!waiting))&&dist>.051;
   const facing=travelling?course:playing?n.act.angle:d<5?face:stationary?(n.x<0?-PI*.5:PI*.5):root.rotation.y;
   const diff=wrap(facing-root.rotation.y);
   const yaw=diff*(1-exp(-dt*(n.pause?15:7)));
   root.rotation.y+=n.pause?yaw:max(-dt*4.3,min(dt*4.3,yaw));
   const gaze=!playing&&d<6?max(-.76,min(.76,wrap(face-root.rotation.y))):0;
   n.attention+=(gaze-n.attention)*(1-exp(-dt*9));
   if(d>6)n.hello=0;
   if(chat)n.hello+=dt;
   const wave=!n.reduced&&!n.hurt&&i===0&&chat&&n.hello<1.48?1:0;
   n.wave+=((n.pause?-.43:wave)-n.wave)*(1-exp(-dt*8));
   n.update(dt,t+i*.88,moved,n.attention,duck?-.77*duck:n.wave,duck);
   if(n.fright&&n.limbs){
     // Some cover an ear, others look back over a shoulder as they run.
     const side=i%2?1:0,{arm,elbow}=n.limbs[side];
     const flinch=min(1,n.fright*2);
     arm.rotation.x+=(.84-arm.rotation.x)*flinch;
     arm.rotation.z+=((side?1:-1)*.42-arm.rotation.z)*flinch;
     elbow.rotation.x+=(2.24-elbow.rotation.x)*flinch;
     n.head.rotation.x-=.24*flinch;
     if(n.pause)n.head.rotation.y+=(side?-.5:.5)*flinch
   }
   if(playing)n.act.pose();
   if(stationary&&!n.reduced&&n.limbs){
     // Zia checks her ferry tickets. Ari checks the time. Both put their
     // attention back on a visitor as soon as a conversation is possible.
     const glance=!reacting&&!chat&&!n.pause&&moved<.06&&(t+3*i)%10.7<2.24;
     n.checking+=((glance?1:0)-n.checking)*(1-exp(-dt*7));
     const w=n.checking,{arm,elbow}=n.limbs[1];
     arm.rotation.x+=(.34-arm.rotation.x)*w;
     arm.rotation.z+=(.35-arm.rotation.z)*w;
     elbow.rotation.x+=((i===0?1.82:1.37)-elbow.rotation.x)*w;
     elbow.rotation.z+=(-.98-elbow.rotation.z)*w;
     n.head.rotation.x-=.44*w;
     n.head.rotation.y-=.121*w
   }
   // Keep the conversation prompt on the person in view. Looking away
   // dismisses it, and coming to a stop in traffic never opens a dialogue.
   if(chat&&d<best&&cos(face-view)<-.18&&!pierfront.collision((p.x+a.x)/2,(p.z+a.z)/2)){
     best=d;near=n
   }
 }
 return near
}
