import {footpath,kerbEdge} from './footpath.js';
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
 [0x93472d,0x171a22,0x3f9272,0x27485a,0x95d3cb,'shirt','wave',.98,1.01],
 [0xb06d44,0x321119,0xe4b889,0x2b3a41,0x9d583c,'shirt','bob',.948,.92],
 [0xa36342,0x958074,0x2d5568,0xac9b71,0xb09053,'polo','crop',1.02,1.12],
 [0xcd895a,0x1d1419,0x765b94,0x27233e,0xf4da8c,'tank','bun',.97,.9]
];
const staff={
 boris:[0xc58766,0x3d302d,0x242230,0x252536,0x8e172d,'suit','wave',1.045,1.111],
 clerk:[0xa96743,0x281d22,0xa3362a,0x24202b,0xd4ab6e,'polo','cap',.965,.99],
 surf:[0x84402e,0x201a18,0xffecd3,0x34435d,0x235257,'tee','curl',.97,1.03],
 vendor:[0xcd8056,0x45312e,0x117477,0x552f35,0xffcc52,'polo','cap',.96,1.04]
};
export function human(T,id,reduced,cast,haircut){
 const [skin,hair,top,jean,trim,fit,style,scale,width]=staff[id]||locals[id%locals.length]||locals[0];
 const face=id==='boris'?13:id==='clerk'?14:id==='vendor'?1:id==='surf'?5:id;
 const clerk=id==='clerk',crown=cast&&haircut?haircut(style,skin,cast.rows):null;
 const shorts=id===2||id===7||id===8,hands=clerk||id==='vendor'||id==='surf'||shorts&&!reduced;
 const actor=cityHero(T,reduced,{local:id,cast,face,hands,articulated:hands,workshirt:clerk,crown,skin,hair,top,jean,trim,fit,style,shorts,slim:width<.95,shades:id===3||id===8});
 actor.root.scale.set(width,scale,scale);
 return {skin,root:actor.root,ticket:actor.ticket,body:actor.body,limbs:actor.limbs,head:actor.head,feet:actor.feet,seat:actor.seat,update(dt,t,speed=0,look=0,gesture=0,duck=0,fall=null){
   actor.update(dt,t,speed/scale,0,0,look,gesture,duck,fall)
 }}
}
export function resident(T,scene,x,z,i,reduced,cast){
 const actor=human(T,i,reduced,cast),{root}=actor;
 root.position.set(x,0,z);root.rotation.y=x<0?-PI*.5:PI*.5;
 scene.add(root);
 const act=reduced?null:streetAct(T,i,actor);
 return {x,z,...actor,index:i,fright:0,hurt:false,down:null,act,step:i===11||!(i%2)?1:-1,wait:0,attention:0,wave:0,pause:0,hello:0,checking:0,reduced}
}
// A nearby impact interrupts conversations and performances. Keep the
// reaction with the resident so leaving camera range cannot reset it.
const calls={Zia:'Get down!',Ari:'Oi! Watch it!',Eli:'Hey! Look out!',Pia:'Get off the pier!',
 Idris:'Get inside, now!',Mira:'Run for it!',Sol:'Move, move!',Vic:'Nell, come on!',Nell:'Dad, look out!',Mae:'Get back inside!'};
const later={Zia:'I’m walking. Give me a minute.',Ari:'Mate, I’ve got my little sister up there.',
 Eli:'That was right by my ear.',Luka:'Everyone all right?'};
export function witnessLine(n){
 if(!n.saw)return;
 n.saw=false;
 return n.family?.down?.fatal?(n.name==='Vic'?'Nell? Where’s Nell?':'Have you seen my dad? He was right here.'):later[n.name]
}
export function alarmStreet(residents,point,radius,api,loud=false){
 let voice,reply,closest=radius;
 for(const n of residents){
   if(!n.root.visible||n.down||n.root.userData.seated)continue;
   const a=n.root.position,d=hypot(a.x-point.x,a.z-point.z);
   if(d>=radius)continue;
   if(!n.fright){
     n.startled=true;
     if(d<closest&&calls[n.name]){voice=n;closest=d}
   }
   if(loud&&!n.flight){
     // A few people freeze before following the others. Hold the source
     // still so the entire street doesn't turn when the player turns.
     n.flight={x:point.x,z:point.z,delay:.07+.008*d+(n.index%4)*.09,run:2.6+.42*(n.index%5)};
     n.startled=true;if(!n.root.userData.commuter)n.wait=0;
     n.alarm=0;n.saw=true;
     if(d<16&&n.family&&!n.family.down)reply=n
   }
   n.fright=max(n.fright||0,(loud?7.2:3.8)+.37*(n.index%6))
 }
 if(voice&&(!api.speaker||loud))api.speak(voice.name,calls[voice.name]);
 if(reply&&voice){
   const other=voice===reply?reply.family:reply;
   if(other.flight)other.flight.call=1.24
 }
}
export function knockDown(n,side,impact){
 // A single impact may touch several samples in the same frame.
 if(n.down&&(n.down.fatal||n.down.time<.1))return;
 const yaw=n.root.rotation.y,dx=impact?.x??sin(yaw),dz=impact?.z??cos(yaw);
 const toward=dx*sin(yaw)+dz*cos(yaw)<0?-1:1;
 n.health=max(0,(n.health??1)-(impact?.damage??.55));
 const speed=impact?(n.health>0?1.75:3.15):0;
 n.down={side,time:n.down?min(n.down.time,.48):0,fall:0,fatal:!n.health,toward,
   vx:dx*speed,vz:dz*speed,yaw:atan2(dx*toward,dz*toward),spread:(n.index*7%13)/13};
 n.hurt=true;n.startled=false;n.pause=n.wave=n.checking=n.wait=0;
 n.flight=null;n.fright=6;n.hello=2;
 n.act?.play(0,0,true,0)
}
export function settle(n,dt,safe,ground){
 const b=n.down,root=n.root,a=root.position;
 if(b.time<1){
   // Test the last few centimetres at a kerb at the same interval on a
   // 30 Hz display and a 120 Hz one, including the change in friction.
   for(let u=0;u<dt-1e-8;u+=1/120){
     const drag=b.time+u<.4-1e-8?3.6:12;
     const damp=exp(-min(dt-u,1/120)*drag),step=(1-damp)/drag;
     const dx=b.vx*step,dz=b.vz*step;
     if(safe(a.x+dx,a.z))a.x+=dx;else b.vx*=-.16;
     if(safe(a.x,a.z+dz))a.z+=dz;else b.vz*=-.16;
     b.vx*=damp;b.vz*=damp
   }
   a.y=ground(a.x,a.z);
   root.rotation.y+=wrap(b.yaw-root.rotation.y)*(1-exp(-dt*8.5))
 }
 b.time+=dt;
 // A bystander who falls can get up on one elbow. A death lasts for
 // the entire visit. Neither outcome writes a permanent quest flag.
 b.fall=min(.495,b.time)+(b.fatal?0:max(0,b.time-2.6));
 if(b.fall>=1.36)return false;
 return true
}
export function walkResidents(residents,dt,t,p,car,velocity,away,pierfront,clear,view=0,api,door){
 let best=3.55,near=null;
 const heading=car?.root.rotation.y||0;
 const ud=residents[0]?.root.parent?.userData;
 const compact=!!(ud?.touchAuto||ud?.lowPower);
 const fastDrive=compact&&!!car&&abs(velocity)>3;
 for(const n of residents){
   const i=n.index,root=n.root,a=root.position;
   const d=hypot(p.x-a.x,p.z-a.z);
   if(i===0&&away)continue;
   const visRange=compact?((n.fright||n.down)?44:fastDrive?32:35):51;
   root.visible=d<visRange;
   n.fright=max(0,(n.fright||0)-dt);
   if(n.down){
     if(settle(n,dt,(x,z)=>!pierfront.collision(x,z)&&(!clear||clear(x,z)),(x,z)=>pierfront.deck(x,z)?.033:footpath(x,z))){
       const b=n.down;
       if(!b.resting){n.update(dt,b.fall,0,0,0,0,b);b.resting=b.fatal&&b.time>=1.1}
       n.cup?.pose(dt,t);continue
     }
     n.down=null;n.startled=true;n.alarm=0
   }
   // One retreat per burst. A constant commotion mustn't herd people off the map.
   n.alarm=max(0,(n.alarm||0)-dt);
   const startled=n.startled&&!n.alarm&&root.visible;
   if(n.startled){n.startled=false;n.alarm=startled?1.6:max(n.alarm,.5)}
   if(!n.fright)n.flight=null;
   if(!root.visible){
     n.act?.play(0,d,true,0);continue
   }
   if(compact){
     const wantCast=d<18;
     if(n._cast!==wantCast){
       n._cast=wantCast;
       root.traverse(o=>{if(o.isMesh)o.castShadow=wantCast})
     }
   }else if(n._cast===false){
     n._cast=true;
     root.traverse(o=>{if(o.isMesh)o.castShadow=true})
   }
   if(startled){n.wave=n.checking=0;n.hello=1.5}
   const flight=n.flight;
   if(flight){
     if(flight.delay>0)flight.delay-=dt;else flight.run-=dt;
     if(flight.call&&(flight.call-=dt)<=0){
       if(d<22&&api&&!api.speaking&&!n.family?.down)api.speak(n.name,calls[n.name]);
       flight.call=0
     }
   }
   const running=flight&&flight.delay<=0&&flight.run>0;
   const reacting=n.alarm>.65||n.fright>0;
   const duck=reacting&&!n.reduced?max(min(1,(1.6-n.alarm)*9,(n.alarm-.65)*3),
     n.fright&&!n.pause?min(.72,n.fright*2):0):0;
   const face=atan2(a.x-p.x,a.z-p.z);
   const chat=!car&&d<3.5&&!n.fright;
   const stationary=i<2;
   const inDoor=(x,z)=>door&&abs(x-door.x)<1.93&&abs(z-door.z)<1.17;
   const yielding=inDoor(a.x,a.z);
   const safe=(x,z)=>!inDoor(x,z)&&!pierfront.collision(x,z)&&(!clear||clear(x,z));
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
   const flee=flight?running:startled&&(!stationary||n.fright)&&(!n.reduced||n.fright);
   // Make room across the pavement before we meet. Stepping straight
   // away from the player can send someone down the road into traffic.
   const edge=chat&&a.x>3.95&&!reacting&&!blocked&&!n.pause?kerbEdge(a.z):Infinity;
   const passing=edge<4.42&&abs(p.z-a.z)<1.56&&abs(a.x-p.x)<.91;
   let aside=0;
   if(passing){
     const inside=5.229,outside=edge+.128;
     // Keep the chosen side through small course corrections. If a car
     // takes that spot, fall back to the ordinary clear-path search.
     const middle=(inside+outside)*.5;
     const side=abs(p.x-middle)<.04&&n.aside?n.aside:p.x<middle?inside:outside;
     if(safe(side,a.z))aside=side
   }
   n.aside=aside;
   if((flee||danger||blocked||(!car&&!aside&&d<.78))&&(!n.pause||!safe(n.escapeX,n.escapeZ))){
     // A free path down the pavement beats crossing into traffic.
     const along=running&&a.x> -8&&abs(a.x-Math.round(a.x/30)*30)<7;
     // Open a path on the far side of the threshold. Picking the nearest
     // side can put a pedestrian directly in the courier's path.
     const past=yielding&&(abs(p.z-door.z)>.72?p.z>door.z:a.z<door.z);
     const yaw=yielding?(past?PI:0):danger?heading+(side>0?PI/2:-PI/2):along?(a.z>=flight.z?0:PI):
       running?atan2(a.x-flight.x,a.z-flight.z):face;
     const distance=yielding?1.51+(a.z-door.z)*(past?1:-1):danger?max(1.28,2.34-abs(side)):running?min(3.5,max(1,flight.run*4.8)):n.fright?3.4+(i%4)*.74:1.28;
     for(const shift of [0,.64,-.64,PI,PI+.64,PI-.64,1.57,-1.57]){
       const x=a.x+sin(yaw+shift)*distance,z=a.z+cos(yaw+shift)*distance;
       // A clear landing is no help if reaching it means running through a car.
       if(!safe(x,z))continue;
       let open=true;
       if(!blocked)for(let u=.24;u<distance;u+=.24){
         if(!safe(a.x+sin(yaw+shift)*u,a.z+cos(yaw+shift)*u)){open=false;break}
       }
       if(open){
         n.escapeX=x;n.escapeZ=z;
         n.pause=running?distance/4.8+.06:n.fright?distance/4.8+.26:.88;break
       }
     }
   }
   const playing=n.act?.play(dt,d,reacting||n.pause>0||n.hurt,face,api?.foley);
   // Approach the ends of the pavement at a walk. Settle for a moment
   // before turning, rather than sliding backwards through the turn.
   const range=n.x< -8?1.83:i===9?4.6:i===3||i===4?3.8:2.67;
   const destination=n.z+(n.step??1)*range;
   n.wait=max(0,(n.wait??0)-dt);
   const targetX=n.pause?n.escapeX:aside||n.x;
   const targetZ=n.pause?n.escapeZ:aside?a.z:stationary?n.z:destination;
   const dx=targetX-a.x,dz=targetZ-a.z,dist=hypot(dx,dz);
   const waiting=reacting||chat&&(!stationary||hypot(p.x-n.x,p.z-n.z)<1.38||d<1.12);
   const course=atan2(-dx,-dz),turning=wrap(course-root.rotation.y);
   const pace=(n.hurt?.72:1.13+.12*(i%4))*min(1,dist*3.2)*max(0,cos(turning));
   const step=n.pause?yielding&&!running?2.56:running?4.8*max(.12,cos(turning)):4.8:aside?min(2.47,dist*9):waiting||playing||n.wait?0:pace;
   const stride=dist>.012?min(1,dt*step/dist):0;
   let moved=0;
   if(stride&&(blocked||safe(a.x+dx*stride,a.z+dz*stride))){
     a.x+=dx*stride;a.z+=dz*stride;moved=stride*dist/max(dt,.001)
   }
   a.y=pierfront.deck(a.x,a.z)?.033:footpath(a.x,a.z);
   if(!stationary&&!waiting&&!n.wait&&!playing&&!n.pause&&(dist<.051||(stride&&!moved))){
     n.step*=-1;n.wait=n.family?1.65:1.03+.37*(i%5)
   }
   const travelling=(n.pause||(!n.wait&&!playing&&!waiting))&&dist>.051;
   const companion=n.family?.root.position;
   const glance=companion&&!reacting&&!chat&&hypot(a.x-companion.x,a.z-companion.z)<2;
   const facing=travelling?course:playing?n.act.angle:d<5?face:glance?atan2(a.x-companion.x,a.z-companion.z):stationary?(n.x<0?-PI*.5:PI*.5):root.rotation.y;
   const diff=wrap(facing-root.rotation.y);
   const yaw=diff*(1-exp(-dt*(n.pause?15:7)));
   root.rotation.y+=n.pause?yaw:max(-dt*4.3,min(dt*4.3,yaw));
   const gaze=glance?sin(2*t)>.1?(i===10?.69:-.69):0:
     d<6?(playing?n.act.attention:1)*max(-.76,min(.76,wrap(face-root.rotation.y))):0;
   n.attention+=(gaze-n.attention)*(1-exp(-dt*9));
   if(d>6)n.hello=0;
   if(chat)n.hello+=dt;
   const wave=!n.reduced&&!n.hurt&&i===0&&chat&&!api?.speaking&&n.hello<1.48?1:0;
   n.wave+=((n.pause?-.43:wave)-n.wave)*(1-exp(-dt*8));
   // On compact mobile tiers, keep nearby visible pedestrians at 60 Hz while
   // pacing distant or behind-camera bone/limb updates to ~15-20 Hz.
   let poseDt=dt,runPose=true;
   if(compact&&dt>0){
     const behind=d>=6&&cos(face-view)>.35;
     if(behind&&d>10&&n._posed&&!n.fright){
       runPose=false;n._poseDt=(n._poseDt||0)+dt
     }else if(d>=18||behind){
       n._poseDt=(n._poseDt||0)+dt;
       if(n._posed&&n._poseDt<.055){runPose=false}
       else{poseDt=n._poseDt;n._poseDt=0}
     }else if(n._poseDt){
       poseDt+=n._poseDt;n._poseDt=0
     }
   }
   if(runPose){
     n._posed=true;
     n.update(poseDt,t+i*.88,moved,n.attention,duck?-.77*duck:n.wave,playing?n.act.load:duck);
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
     n.cup?.pose(poseDt,t);
     if(stationary&&!n.reduced&&n.limbs){
       // Zia checks her ferry tickets. Ari checks the time. Both put their
       // attention back on a visitor as soon as a conversation is possible.
       const glance=!reacting&&!chat&&!n.pause&&moved<.06&&(t+3*i)%10.7<2.24;
       n.checking+=((glance?1:0)-n.checking)*(1-exp(-poseDt*7));
       const w=n.checking,{arm,elbow}=n.limbs[1];
       arm.rotation.x+=(.34-arm.rotation.x)*w;
       arm.rotation.z+=(.35-arm.rotation.z)*w;
       elbow.rotation.x+=((i===0?1.82:1.37)-elbow.rotation.x)*w;
       elbow.rotation.z+=(-.98-elbow.rotation.z)*w;
       n.head.rotation.x-=.44*w;
       n.head.rotation.y-=.121*w
     }
   }
   // Keep the conversation prompt on the person in view. Looking away
   // dismisses it, and coming to a stop in traffic never opens a dialogue.
   if(chat&&d<best&&cos(face-view)<-.18&&!pierfront.collision((p.x+a.x)/2,(p.z+a.z)/2)){
     best=d;near=n
   }
 }
 return near
}

// A short reverse angle from Keith's side of the pavement. Walk or look
// to release the shot. The normal walking camera stays on its own heading.
export function kerbTalk(T,camera,p,road,api){
 const eye=new T.Vector3(),target=new T.Vector3();
 let actor,age=0,offer,elapsed=0;
 const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
 function start(person,tickets){
   actor=person;age=elapsed=0;offer=tickets;person.hello=1.5;person.wave=0;api.note('')
 }
 function frame(dt,input,free){
   if(!actor)return 0;
   const {x,z,lookX,lookY,jump}=input;
   if(!free||!api.speaking||api.speaker&&api.speaker!==actor.name||actor.down||actor.fright||x||z||lookX||lookY||jump){
     actor=null;return 0
   }
   age+=dt;
   const a=actor.root.position,narrow=camera.aspect<.86;
   const side=a.x>0?-1:1,from=atan2(p.x-a.x,p.z-a.z)+side*.31;
   const range=(actor.cup?(narrow?1.42:1.21):narrow?1.38:1.12)+.09*api.motion.amount*exp(-age*1.37);
   if(road.distance(a,from,range)<range-.03){actor=null;return 0}
   const spoken=api.spokenTime(actor.name),voice=api.mouth(actor.name);
   elapsed=spoken<0?elapsed+dt:spoken;
   const t=elapsed,signal=(start,end)=>smooth((t-start)*3.4)*smooth((end-t)*3.1);
   // Let the eyes lead each turn. Her question, glance down the street
   // and offer follow the recording even when the first samples arrive late.
   const glance=offer?signal(1.42,2.76):0;
   let turn=.64*glance,nod=0;
   const {index,family}=actor;
   if(index===1&&!api.has('jazz'))turn=-.56*signal(.22,1.99);
   if(index===2)nod=.085*signal(.08,1.43);
   if(index===9)turn=.43*signal(.58,2.4);
   if(actor.cup){
     nod=.34*actor.cup.glance;
     turn=.11*actor.cup.glance
   }
   if(family&&!family.down){
     const b=family.root.position;
     turn=max(-.84,min(.84,wrap(atan2(a.x-b.x,a.z-b.z)-from-PI)))*signal(index===10?1.4:.02,3.48);
     nod=-.08*signal(2.16,3.75)
   }
   const show=offer?smooth((t-3.48)*1.49):0;
   const pitch=show*smooth((4.85-t)*2.74);
   const eyebrows=offer?smooth((1.6-t)*3)+.8*smooth((t-4.18)*3)*smooth((5.8-t)*3):.47*voice;
   const look=actor.reduced?0:.105*sin(t*4.3)-1.26*turn+.5*pitch;
   actor.head.express(dt,api.spokenLine,spoken,voice,eyebrows,look,offer?.37*signal(3.72,5.55):0);
   if(!actor.reduced){
     const h=actor.head.rotation;
     const toward=wrap(from+PI-actor.root.rotation.y-actor.body.rotation.y);
     h.y=max(-1.04,min(1.04,toward-side*.105+turn-.17*pitch+.02*sin(t*2.8)));
     h.x=.028-.03*voice-.133*pitch+.022*sin(t*3.42)-nod;
     h.z=h.z*.25+.061*eyebrows-.037*show;
     actor.body.rotation.y+=.12*turn;
     if(index===11&&family&&!family.down){
       const w=signal(.24,2.94),{arm,elbow}=actor.limbs[0];
       arm.rotation.x+=(.69-arm.rotation.x)*w;
       arm.rotation.z+=(-.97-arm.rotation.z)*w;
       elbow.rotation.x+=(2.32-elbow.rotation.x)*w;
       elbow.rotation.z+=(-.52*sin(8*t)-elbow.rotation.z)*w;
       actor.body.rotation.z+=.083*sin(16*t)*signal(2.7,3.45)
     }
     if(show){
       const {arm,elbow}=actor.limbs[1];
       arm.rotation.x+=(.67+.055*sin(t*3.8)-arm.rotation.x)*show;
       arm.rotation.z+=(.27-arm.rotation.z)*show;
       arm.rotation.y+=(-.087-arm.rotation.y)*show;
       elbow.rotation.x+=(2.27+.108*sin(t*3.91)-elbow.rotation.x)*show;
       elbow.rotation.z+=(-.19-elbow.rotation.z)*show
     }
   }
   const height=a.y+actor.root.scale.y*1.72;
   eye.set(a.x+sin(from)*range,height+.015,a.z+cos(from)*range);
   const edge=actor.cup?0:side*(narrow?.032:.097);
   target.set(a.x-cos(from)*edge,height-(actor.cup?(narrow?.071:.155):narrow?-.036:.127),a.z+sin(from)*edge);
   camera.position.copy(eye);camera.lookAt(target);
   return narrow?51:41
 }
 return {start,frame,get speaker(){return actor}}
}
