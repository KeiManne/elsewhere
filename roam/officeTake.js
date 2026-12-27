import {deskFan,fanZ,atSea,boatTravel,swing,takeFor} from './deskFan.js';
import {bench} from './studioBench.js';
import {frontage,storey,fastlaneDoor,backWall} from './palms.js';
import {inBay,inRoom,pit} from './pitBay.js';
import {ease} from './studioCast.js';
import {officeCall} from './officeCall.js';

const {sin,cos,PI,min,max,hypot}=Math;
const lines={
 Kev:['Could you give us a hand? Start the fan when it points at the mug.','That’s the shot. Look up.','Oh, it spun! Keep that.','Another take? I’ve still got the last one.'],
 Jock:['Can you read that from there? Oh. It’s upside down.','I’m keeping this card.'],
 Gaurav:['Last ferry home. Hang on. It’s the first ferry.','Did I make the cut?'],
 Anish:['Quick, close the lid.','That’s going on the big screen?'],
 Ryan:['We were using that fan, you know.','Can I get my fan back?'],
 Jackson:['Gentle breeze or small cyclone?','The fan gets a credit, right?'],
 Anakin:['You can still read the total on the sail.','That was my lunch receipt.'],
 Hindie:['Careful. That’s my good mug.','Ooh, clean landing.','Does that count as docking?'],
 Bahar:['Turn a coffee cup upside down and you’ve got a lighthouse.','That’s my thumb in the shot.']
};
const key='km.fastlane.take';
const aim={x:bench.x,z:fanZ},idle=-2,ready=-1;
export function officeTake(T,room,crew,camera,api,view){
 const fan=deskFan(T,crew.company,room.light);
 const call=officeCall(api);
 const screen=room.projector,focus=new T.Vector3(),walkingView=new T.Quaternion();
 let saved=api.storage.getItem(key),take='',committed=false;
 let x=0,z=0,yaw=0,age=idle,angle=0,timer=0,lift=0,near=null,waiting=false;
 let speaking=null,subject=null,visit=0,beat=-1,keys=0;
 let viewing='',look=0,tilt=0;
 function open(){
   screen.start(saved,api.reduced)
 }
 function stop(){
   call.stop();
   if(age!==idle||viewing){api.buttons('stairs');api.vehicle('','WASD walk  ·  Drag to look  ·  E interact')}
   viewing='';
   age=idle;committed=false;near=speaking=subject=null;visit=0;waiting=false;
   api.prompt('')
 }
 function reset(){
   stop();api.stopVoice();lift=visit=0;beat=-1
 }
 function pan(u,v){
   const d=hypot(u-x,v-z);
   return (cos(yaw)*(u-x)-sin(yaw)*(v-z))*.814/max(d,1)
 }
 function start(){
   api.stopVoice();api.clear();
   angle=0;timer=0;age=ready;committed=false;
   waiting=true;near=speaking=null;
   api.vehicle('','Move to cancel');
   if(api.reduced){
     api.buttons('fan');api.vehicle('','E straight  ·  V spin  ·  Move to cancel')
   }
   api.prompt(api.reduced?'Film it straight':'Start the fan');
   api.foley('switch',.32)
 }
 function act(cmd){
   if(viewing){
     if(cmd!=='use')return;
     if(viewing==='car')stop();
     else screen.next(saved,api.audible?api.output:null);
     api.foley('switch',.36);
     return
   }
   if(age===ready){
     if(cmd!=='use'&&!(api.reduced&&cmd==='view'))return;
     if(timer<.28)return;
     take=api.reduced?cmd==='view'?'spin':'straight':takeFor(angle);
     age=0;api.prompt('');api.buttons('stairs');
     api.foley('fan',.85);return
   }
   if(age!==idle){
     if(cmd==='use'&&committed){stop();api.stopVoice()}
     return
   }
   if(cmd!=='use'||!near||api.speaking||call.phase)return;
   if(near==='car'||near==='ads'){
     viewing=near;near=subject=null;waiting=true;look=0;tilt=-.283;
     api.clear();api.foley('switch',.36);
     if(viewing==='ads')screen.watch(api.audible?api.output:null);
     api.vehicle('',viewing==='car'?'Drag to look  ·  E step out':'Move to return to the room');
     api.prompt(viewing==='car'?'Step out':'Next ad');
     return
   }
   if(near===aim&&api.reduced){start();return}
   const director=near===aim||near.name==='Kev';
   const name=director?'Kev':near.name;
   let line=saved?1:0;
   if(name==='Hindie'&&saved==='spin')line=2;
   if(director)line=saved?3:0;
   speaking=near===aim?null:near;
   api.prompt('');
   if(call.talk(name)){waiting=true;return}
   if(director)api.speak(name,lines[name][line],saved?'Film another take':'Set up the fan',start);
   else api.speak(name,lines[name][line])
 }
 function note(){
   if(!saved)return '';
   return saved==='spin'?'The ferry spins on the way in.':'The ferry docks beside the mug.'
 }
 function replay(){
   if(!saved)return;
   reset();api.clear();
   age=3.237;take=saved;committed=true;beat=0;
   screen.roll(saved);
   api.vehicle('','Move to return to the room')
 }
 function listener(name){
   const speaker=crew.members.find(n=>n.name===name);
   return {x,z,range:speaker?hypot(speaker.x-x,speaker.z-z):undefined,pan:speaker?pan(speaker.x,speaker.z):0,deck:'fastlane'}
 }
 function nearby(){
   let found=null,best=2.11;
   for(const n of crew.members){
     const u=n.x-x,v=n.z-z,d=hypot(u,v);
     // No conversation across the central stairwell or through the desk.
     if(d>1.85||Math.abs(u)>1.675&&n.side||!d)continue;
     if(n.i===9&&z< -4.935)continue;
     const facing=-(sin(yaw)*u+cos(yaw)*v)/d;
     const score=d+.66*(1-facing);
     if(facing>-.12&&score<best){best=score;found=n}
   }
   const at=hypot(x-aim.x,z-aim.z);
   if(z>fanZ&&at<1.446&&at*.75<best&&cos(yaw)>.31)return aim;
   if(!found&&z< -7.48){
     const {u,v}=inBay(x,z);
     if(Math.abs(u+.11)<1.04&&Math.abs(v)<2.12&&v*cos(yaw-pit.yaw)>.58)return 'car';
     const dz=z-backWall;
     if(dz>1.77&&sin(yaw)*x+cos(yaw)*dz>.866*hypot(x,dz))return 'ads'
   }
   return found
 }
 function driver(input){
   look=max(-1.76,min(1.76,look-input.lookX*.0048));
   tilt=max(-.91,min(.77,tilt-input.lookY*.0036));
   const eye=inRoom(-.222,.035),aim=inRoom(-.222+cos(look),.035-sin(look));
   lens(eye.x,.773,eye.z,aim.x,.773+Math.tan(tilt),aim.z,76,94)
 }
 // The camera can cut to Kev's viewfinder. The player's feet stay put.
 function lens(u,h,v,toX,toY,toZ,wide,narrow){
   camera.position.set(frontage-v,storey+h,fastlaneDoor.z+u);
   focus.set(frontage-toZ,storey+toY,fastlaneDoor.z+toX);
   camera.lookAt(focus);camera.fov=camera.aspect<.83?narrow:wide;
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function callShot(){
   const {phase,time:t}=call,still=api.reduced||!api.motion.amount;
   const push=still?0:api.motion.amount;
   if(phase==='fork'&&t<1.14&&!still){
     lens(-4.35,1.332,-2.583,-4.584,camera.aspect<.83?1.259:1.214,-3.448,39,65)
   }else if(phase==='fork'&&!still){
     // Over Grace's shoulder. Keep the screen clear above both replies.
     lens(-4.915+.061*push*ease((t-1.14)/1.51),1.4,-3.062,-3.84,1.128,-3.515,34,78)
   }else if(phase==='share'&&(t<1.45||still)){
     lens(-2.389,1.146,-3.379,-2.981,.932,-3.54,31,65)
   }else if((phase==='share'||phase==='back')&&!still){
     const drift=phase==='back'?push*ease(t/3.24):0;
     lens(-3.279+.058*drift,1.43,-2.382-.171*drift,-2.609+.103*drift,1.075+.081*drift,-3.545,48-5*drift,88-5*drift)
   }else if(phase==='cable'&&!still){
     lens(-2.622,.94,-3.08,-2.909,.793,-3.291,27,68)
   }else return false;
   view.focusDepth=camera.position.distanceTo(focus);view.focusAmount=.94;
   return true
 }
 function finder(){
   if(committed){
     lens(1.581,1.309,-3.962,6.205,2.217,-3.913,38,102);
     return
   }
   const t=api.reduced?0:boatTravel(age);
   const k=api.reduced?0:ease((age-.08)/.891);
   const nose=atSea(t);
   const along=ease((t-.693)/.273);
   const move=1.049-.072*t-.197*along;
   const dx=.222*k*sin(t*PI);
   lens(bench.x+dx,1.514-.227*k-.198*along,nose+move,bench.x,1.018-.101*k-.039*along,nose-.289+.267*along,39-5*along,56+11*along)
 }
 function step(dt,time,u,v,heading,input,stairs){
   x=u;z=v;yaw=heading;
   const walking=input.x||input.z||input.jump;
   if(!walking)waiting=false;
   call.tick(stairs||walking&&!waiting||input.lookX||input.lookY);
   if(speaking&&(walking||input.lookX||input.lookY||!api.speaking))speaking=null;
   if((age!==idle||viewing)&&walking&&!waiting){
     stop();api.stopVoice();
   }
   if(beat>=0)beat+=dt;
   if(!stairs&&!viewing&&!api.speaking&&age===idle&&(keys-=dt)<=0){
     const i=Math.floor(time*2.312)%6,a=crew.members[i];
     api.foley('keys',.61/(1+.69*hypot(x-a.x,z-a.z)),pan(a.x,a.z));
     keys=.57+.412*(1+sin(time*4.29))
   }
   if(age===ready){
     timer+=dt;angle=api.reduced?0:swing(timer);
   }else if(age>=0){
     const before=age;age+=dt;
     if(!committed&&age>=(api.reduced?.57:3.237)){
       committed=true;saved=take;beat=0;
       api.storage.setItem(key,take);
       screen.roll(take);
       api.speak('Kev',lines.Kev[take==='spin'?2:1]);
       api.foley('cup',.66,.17);
       api.vehicle('','Move to return to the room')
     }
     if(committed){
       if(before<age&&beat>1.8&&beat-dt<=1.8)api.foley('edit',.6,pan(-4.127,-6.32));
       if(!api.speaking)api.prompt('Back to the room');
       if(beat>6.044)stop()
     }
   }
   const shooting=age!==idle&&!committed;
   lift+=((shooting?1:0)-lift)*(1-Math.exp(-dt*4));
   fan.run(dt,time,angle,age,take==='spin',api.reduced);
   crew.perform(dt,time,x,z,beat,api.reduced?0:ease(lift),api.reduced?-1:age,saved,call);
   screen.advance(dt,saved,api.reduced,viewing==='ads',api.audible&&!api.speaking?api.output:null);
   if(age!==idle){finder();return}
   if(stairs)return;
   if(viewing==='car'){driver(input);return}
   if(viewing==='ads'){
     lens(0,1.731,-7.538,0,2.581,backWall+.221,41,103);
     return
   }
   near=nearby();
   const tag=near==='car'?'Sit in No. 31':near==='ads'?'Watch the ads':
     near===aim?saved?'Film another take':'Film the paper ferry':near?'Talk to '+near.name:'';
   api.prompt(api.speaking||call.phase?'':tag);
   if(call.phase&&callShot()){subject=speaking=null;visit=0;return}
   if(speaking)subject=speaking;
   if(subject&&!api.reduced&&api.motion.amount){
     const a=subject,d=hypot(x-a.x,z-a.z);
     visit=max(0,min(1,visit+dt*(speaking?3.1:-4.59)));
     const frame=ease(visit)*api.motion.amount;
     if(d>.51&&frame>0){
       walkingView.copy(camera.quaternion);
       // Keep the whole expression and the hands in frame as the speaker
       // turns. Follow their actual eye line from the player's position.
       camera.position.set(frontage-z,storey+1.596,fastlaneDoor.z+x);
       a.head.localToWorld(focus.set(0,.127,-.079));
       const range=camera.position.distanceTo(focus),narrow=camera.aspect<.83;
       // The card is closer to the lens than Jock. Leave both hands
       // clear of the sides when the player holds their phone upright.
       const half=a.i===9?max(.504,min(.91,.309*range/(camera.aspect*max(.47,range-.213)))):narrow?.512:a.i===8?.384:.335;
       // Pull focus with the lens, keeping the screen behind the face soft.
       view.focusDepth=range;view.focusAmount=1.12*frame;
       focus.y-=half*(narrow?.068:a.i===9?.403:a.i===8?.348:.23);
       camera.lookAt(focus);
       const fov=2*Math.atan(half/range)*180/PI;
       camera.fov+=(min(camera.fov,max(narrow?32:23,fov))-camera.fov)*frame;
       camera.quaternion.slerp(walkingView,1-frame);
       camera.updateProjectionMatrix();camera.updateMatrixWorld()
     }else subject=null
   }else visit=0
 }
 return {act,step,open,reset,listener,note,replay,get viewing(){return !!viewing}}
}
