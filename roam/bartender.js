import {lens} from './graphics.js';
import {tumblers} from './tumbler.js';
import {combBack,waistcoat,dress,armPose,barTowel} from './houseShift.js';
import {pendantLight} from './pendant.js';
import {housePour} from './housePour.js';
import {cityHero} from './cityHero.js';

// Original item IDs and the spellings in Keith's saved Cosmos collection.
// Keep the excerpts local, including when the machine is offline.
const lines=[
 [752959975,'Miles Davis','Man, sometimes it takes you a long time to sound like yourself'],
 [1960704213,'Douglas Adams','Time is an illusion. Lunchtime doubly so.'],
 [572958117,'Oscar Wilde','We are all in the gutter, but some of us are looking at the stars.'],
 [621150898,'Marthe Troly-Curtin','The time you enjoy wasting is not wasted time.'],
 [1476759444,'Richard Feynman','Nearly everything is really interesting if you go into it deeply enough.'],
 [1980866633,'Robert Henri','The object isn’t to make art, it’s to be in that wonderful state which makes art inevitable.'],
 [1604190681,'Seneca','It’s a small part of life we really live. Indeed, all the rest is not life but merely time.']
];
const {min,max,sin,cos,PI,atan2}=Math;
const clamp=x=>min(1,max(0,x));
const soften=x=>clamp(x)**2*(3-2*clamp(x));
const key='km.chiefs.round';

export function bartender(T,scene,camera,api,room,cast){
 const actor=cityHero(T,api.reduced,{local:'ren',face:15,cast,crown:combBack,waistcoat,iris:0x3c281f,retouch:.37,skin:0xb78370,hair:0x1a1415,style:'part',fit:'suit',top:0x29202b,trim:0x5e2025,jean:0x241e25});
 const {body,head,root,limbs}=actor;
 head.scale.set(.822,.843,.831);head.position.set(0,.673,-.031);
 const express=dress(T,actor);
 const X=-3.119,Z=-1.623,counter=1.076,bar=-1.208,edge=-.465;
 const V=(...p)=>new T.Vector3(...p);
 root.position.set(X,0,Z);root.rotation.y=PI;scene.add(root);
 const soft=new T.HemisphereLight(0xffebce,0x854e47,.55);
 pendantLight(T,scene,[-3.83,2.163,-.846],[X,1.427,-1.294],0xffdfb6,2.63,.99,.44);
 const fill=new T.PointLight(0x98caff,1.36,2.21);
 fill.position.set(-2.369,1.98,-2.176);scene.add(soft,fill);
 const group=()=>{const o=new T.Group();scene.add(o);return o};
 const glass=new T.MeshPhongMaterial({color:0xf7d59c,transparent:true,opacity:.086,depthWrite:false,shininess:99,specular:0xffedce});
 const rim=new T.MeshBasicMaterial({color:0xffda92,transparent:true,opacity:.26,depthWrite:false});
 function mesh(parent,shape,material,x=0,y=0,z=0){
   const o=new T.Mesh(shape,material);o.position.set(x,y,z);parent.add(o);return o
 }
 const cyl=(p,r,h,y,m)=>mesh(p,new T.CylinderGeometry(r,r,h,28),m,0,y);
 function ring(parent,r,y,width,m){
   const row=mesh(parent,new T.TorusGeometry(r,width,5,36),m,0,y);
   row.rotation.x=PI/2
 }
 glass.userData.finish='glass';
 const bottle=group(),decant=housePour(T,bottle,scene);
 const tumbler=group(),last=group();
 const reflections=[V(),V()];
 const [fillGlass,leaveGlass]=tumblers(T,reflections,tumbler,last);
 last.visible=false;
 const contact=document.createElement('canvas');contact.width=contact.height=64;
 const ink=contact.getContext('2d'),fade=ink.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.57,'#ffffffba');fade.addColorStop(1,'#ffffff00');
 ink.fillStyle=fade;ink.fillRect(0,0,64,64);
 const shade=new T.CanvasTexture(contact);
 function shadow(p,x,y,z,w,h){
   const m=new T.MeshBasicMaterial({map:shade,transparent:true,color:0x170400,opacity:.68,depthWrite:false});
   const pad=mesh(p,new T.PlaneGeometry(w,h),m,x,y,z);pad.rotation.x=-PI/2;pad.renderOrder=-1;
   return pad
 }
 const pad=shadow(tumbler,0,.001,0,.245,.214);
 const ringMark=shadow(last,0,.001,0,.245,.214);
 // Project the dark foot and the patch of refracted light onto the
 // coaster. Both move with the glass, including on the second order.
 for(const mark of [pad,ringMark]){
   mark.position.y=.00136;
   mark.material.onBeforeCompile=s=>{
     s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
       vec2 d=(vMapUv-.5)*vec2(.245,.214);
       float r=length(d);
       float foot=1.-smoothstep(.072,.078,r);
       float angle=atan(d.x,d.y+.00001);
       vec2 spot=d-vec2(.028,-.016);
       float wedge=cos(angle*20.+.63*sin(angle*13.));
       float lip=length(spot)+.00187*wedge;
       float focus=smoothstep(.047,.079,r);
       float web=exp(-abs(lip-.066)*184.)*focus;
       float gleam=web*(.264+.856*pow(wedge*.5+.5,4.));
       float shade=(1.-smoothstep(.048,.104,length(spot)))*.47;
       diffuseColor.a*=max(max(foot,shade),.591*gleam);
       diffuseColor.rgb+=vec3(3.48,1.367,.197)*gleam;
     `)
   }
 }
 const base=shadow(bottle,0,-.1508,0,.191,.179);

 const palms=[shadow(scene,X+.199,counter+.002,-1.133,.18,.269),shadow(scene,X-.242,counter+.002,-1.178,.18,.269)];
 // A second water glass turns inside a folded cloth. When a customer
 // approaches the bar Ren sets it down before taking their order.
 const spare=group(),water=shadow(spare,0,.0024,0,.168,.169);
 mesh(spare,new T.CylinderGeometry(.062,.054,.15,24,1,true),glass,0,.075);
 ring(spare,.062,.15,.003,rim);cyl(spare,.054,.009,.005,glass);
 const towel=barTowel(T);spare.add(towel);
 // The two arms share a fixed-length shoulder and elbow solve. Coordinates
 // for each palm come from the actual bottle and from the back of the glass.
 const q=new T.Quaternion(),hand=new T.Quaternion(),v=V(),reach=armPose(T);
 const level=new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2),axis=V(0,0,1);
 // A rolled wrist puts the palm flat on the wood or against the glass.
 // Solve for the wrist, then rotate the palm in the forearm's frame.
 function hold(side,x,y,z,weight,roll,curl,passing=false){
   const i=side>0?1:0,{fingers,thumb}=limbs[i];
   // Lift off the wood before turning the palm. Blending the joint
   // rotations directly takes the short path through the counter.
   const sit=1-weight,arc=sin(PI*weight);
   // Swing the elbow up about the shoulder-to-wrist line so the base
   // of the bottle clears the forearm without shifting the fingers.
   const gripping=side>0&&curl<.8;
   const swivel=gripping?-.704*soften((roll-.34)/1.46):0;
   if(gripping){
     // Withdraw the fingertips behind the bottle before coming round
     // the shoulder. Reversing this path releases without crossing it.
     const around=soften((weight-.114)/.451),grasp=soften((weight-.534)/.447);
     x=palms[i].position.x*(1-around)+(x-.043*(1-grasp))*around;
     z=(palms[i].position.z-.097)*(1-soften(weight/.31))+(z-.216*(1-soften((weight-.42)/.388)))*soften(weight/.31);
   }else{
     x=x*weight+palms[i].position.x*sit+(passing?.145:.044)*arc;
     z=z*weight+(palms[i].position.z-.097)*sit-(passing?.034:.085)*arc
   }
   y=y*weight+(counter+.033)*sit+.051*arc;
   if(side<0&&previous&&age<.36){
     z-=.176*arc;
     x+=.09*arc;
     y+=.076*arc
   }
   roll=roll*weight+side*PI/2*sit;
   reflections[i].set(x,y,z+.04);
   palms[i].material.opacity=.66*sit*sit;
   v.set(X-x,y,Z-z).sub(body.position).applyQuaternion(q.copy(body.quaternion).invert()).divide(body.scale);
   reach(limbs[i],v,q.multiply(hand.setFromAxisAngle(axis,roll)).multiply(level),swivel);
   limbs[i].flex();
   fingers.rotation.z=-side*(curl*soften((weight-.821)/.179)-.03*sit);
   // Open the thumb before the web of the hand reaches the sloping
   // shoulder. Curl it over the bottle only after the knuckles clear.
   const wrap=gripping?soften((weight-.854)/.146):0;
   const spread=gripping?.524*soften((weight-.393)/.314)*(1-wrap):0;
   thumb.rotation.set(0,side*(.693*weight+.026+.24*wrap),-side*((side>0?1.037:1.417)*weight+.014+spread),'ZXY')
 }
 const subtitle=document.createElement('figure');
 subtitle.className='renLine';subtitle.setAttribute('role','status');subtitle.hidden=true;
 subtitle.innerHTML='<style>#playing:has(.renLine.pouring) #reticle,#playing:has(#subtitles:not([hidden])) .renLine{display:none}.renLine{position:absolute;top:calc(var(--top) + 55px);left:50%;translate:-50% 0;width:max-content;max-width:min(83%,570px);margin:0;padding:11px 20px;background:#170c0ade;color:#fff1db;border-radius:3px;text-align:center}.renLine figcaption{font:400 12px/1 var(--mono);color:#f5c28b}@media(pointer:coarse),(max-width:660px){.renLine{top:calc(var(--top) + 97px);padding:9px 14px}}@container(max-height:475px){.renLine{top:calc(var(--top) + 42px);max-width:54%;padding:5px 10px}}</style><figcaption></figcaption>';
 api.hud.append(subtitle);
 const target={kind:'bartender',name:'Ren from Kobe',pos:V(X,1.41,-.79)};
 const focus=V(X,1.46,-1.287),service=V(),sourceCamera=new T.Quaternion();
 const seat=V(),neighbour=V();
 const wide=new T.Quaternion(),from=V();
 const prior=api.storage.getItem(key);
 let round=max(0,parseInt(prior,10)||0)%lines.length;
 let jaw=0,gaze=0,glance=0,brow=0,leanIn=0,polish=0,close=0,age=Infinity,served=prior!=null,previous=false,steer=false,vibe=0;
 // The glass in Ren’s call is still at the bar when you come back.
 let welcome=served,pending=false;
 let melted=served&&api.has('ren-call')&&!api.storage.getItem('km.chiefs.refill');
 const serving=()=>age<3.46||pending||api.speaker==='Ren';
 // Once the line is over the player can lean in, move around the glass,
 // and get the same standing view back. Keep the original walking yaw.
 const centre=V(X,1.164,edge),view=V(),angleTo=V();
 let inspecting=false,zoom=0,azimuth=0,elevation=.35;
 function aiming(){
   if(inspecting)return true;
   if(!served||serving()||close||zoom||camera.position.distanceTo(centre)>2.1)return false;
   camera.getWorldDirection(view);
   return view.y<-.19&&view.dot(angleTo.subVectors(centre,camera.position).normalize())>.979
 }
 function cancel(){
   const active=inspecting;
   inspecting=false;
   return active
 }
 function examine(){
   if(cancel()||!aiming())return;
   inspecting=true;
   azimuth=max(-.67,min(.67,atan2(camera.position.x-X,camera.position.z-edge)));
   elevation=.35
 }
 function walkInput(input){
   if(!inspecting)return input;
   if(input.z||input.x){cancel();return input}
   azimuth=min(1.16,max(-1.16,azimuth-input.lookX*.006));
   elevation=min(1.31,max(.098,elevation+input.lookY*.004));
   return {...input,lookX:0,lookY:0}
 }
 function inspect(dt){
   if(!inspecting&&!zoom)return;
   zoom=api.reduced||!api.motion.amount?Number(inspecting):clamp(zoom+dt*(inspecting?1.84:-2.54));
   const k=soften(zoom),r=camera.aspect<.83?.354:.322,range=r*cos(elevation);
   service.set(X+range*sin(azimuth),centre.y+r*sin(elevation),edge+range*cos(azimuth));
   wide.copy(camera.quaternion);
   camera.position.lerp(service,k);
   camera.lookAt(centre);camera.quaternion.slerp(wide,1-k);
   scene.userData.focusDepth=camera.position.distanceTo(centre);
   scene.userData.focusAmount=k*.85
 }
 function order(){
   if(serving()||inspecting)return;
   zoom=0;
   sourceCamera.copy(camera.quaternion);from.copy(camera.position);
   steer=true;focus.set(X,1.46,-1.287);room.focus(focus);
   api.note('');subtitle.hidden=true;
   if(welcome){
     api.speak('Ren','Welcome back. The usual?');
     welcome=false
   }
   polish=0;previous=served;age=0
 }
 function showLine(){
   const [,author,text]=lines[round];
   api.speak('Ren',text,null,null,false,author);
   subtitle.querySelector('figcaption').textContent=author;
   subtitle.hidden=false;round=(round+1)%lines.length;api.storage.setItem(key,round);
   if(!api.reduced)subtitle.animate([{opacity:0},{opacity:1}],{duration:280})
 }
 function update(dt,t,input,jam){
   const gone=room.player.distanceTo(target.pos)>3.66;
   if(gone&&(age<3.13||pending)){pending=steer=false;age=Infinity}
   const before=age;age+=dt;
   const a=(lo,hi)=>soften((age-lo)/(hi-lo));
   const busy=age<3.43,player=room.player;
   // The pour leads into the line. Pull back when he has finished speaking.
   // Any movement gives the player the view back immediately.
   const moving=input.lookX||input.lookY||input.x||input.z;
   if(moving||age>3.42&&!pending&&!api.speaking||age>17)steer=false;
   close=steer&&!api.reduced?a(0,.64)*api.motion.amount:close*Math.exp(-dt*(moving?15:5.1));
   if(close<.001)close=0;
   const meet=a(3.198,3.836),approach=a(3.317,3.949),pour=a(.63,1.19)*(1-a(2.11,2.66));
   const slide=clamp((age-2.461)/.711),ease=(1-(1-slide)**2)*soften(slide/.242);
   const follow=ease*(1-meet);
   const catchHim=previous?a(.049,.663)*(1-a(1.823,2.611)):0;
   const dropView=a(1.134,1.756);
   const portrait=soften((1.1-camera.aspect)/.58);
   // Let the shoulders frame the pour. Leave enough room for the glass
   // to reach the near edge, then settle on the eyes for the line.
   const tighten=14+5*pour+5*follow+16*approach-6*catchHim;
   const fov=lens(camera.aspect,65,78)-lens(camera.aspect,tighten,10+7*approach)*close;
   if(Math.abs(camera.fov-fov)>.003){camera.fov=fov;camera.updateProjectionMatrix()}
   if(close){
     wide.copy(camera.quaternion);
     service.set(X+.159+.143*pour-.03*follow+.096*approach,1.556+.071*meet-.271*follow-.109*pour,-.069-.366*pour-.048*follow-.463*approach);
     service.lerp(seat.set(-2.468+.183*portrait,1.371+.071*portrait,.603+.155*portrait),catchHim);
     camera.position.lerp(service,close).lerp(from,1-a(0,.64));
     focus.set(X+.026*meet-.085*pour,1.454+.172*meet-(.155-.072*portrait)*pour-.317*follow,-1.258-.186*meet+.795*follow);
     focus.lerp(neighbour.set(-3.24-.185*portrait,1.24-.199*dropView,-.28+.268*portrait+.084*dropView),catchHim);
     camera.lookAt(focus);
     camera.quaternion.slerp(wide,1-close).slerp(sourceCamera,1-a(0,.64))
   }
   // Keep the glass and the neck in the same sharp plane. Focus follows
   // Ren back to the far side of the counter while he sets the bottle down.
   scene.userData.focusAmount=close*.811;
   scene.userData.focusDepth=1.213-.265*approach-.833*follow-.368*pour;
   scene.userData.focusDepth+=(1.125+.239*portrait-scene.userData.focusDepth)*catchHim;
   inspect(dt);
   subtitle.classList.toggle('pouring',close>.01||zoom>.01);
   if(before<1.002&&age>=1.002)api.foley('pour',.78);
   if(before<2.314&&age>=2.314)api.foley('wood',.24);
   if(before<3.13&&age>=3.13){
     if(melted){api.storage.setItem('km.chiefs.refill','1');melted=false}
     served=pending=true;api.foley('glass',.67)
   }
   // The glass arrives on cue even if the greeting took a moment to load.
   if(pending&&age>=3.418&&!api.speaking){pending=false;showLine()}
   if(!api.speaking||gone)subtitle.hidden=true;

   const lean=a(.091,.531)*(1-a(2.99,3.52));
   const tilt=a(.634,1.052)*(1-a(1.922,2.154));
   const lift=a(.366,.976)*(1-a(2.041,2.436));
   const look=atan2(camera.position.x-X,max(.12,camera.position.z-Z));
   const speech=api.mouth('Ren');
   jaw+=(speech-jaw)*(1-Math.exp(-dt*(speech>jaw?38:18)));
   gaze+=(look-gaze)*(1-Math.exp(-dt*8));
   const time=api.spokenTime('Ren'),quote=time>=0&&age>3.1&&!pending;
   // During a pause he checks the glass. His eyes come back a beat
   // before his chin. Time both from the recording, even on a slow link.
   const thinking=quote?sin(PI*soften((time-.51)/1.02)):0;
   const checking=tilt+.53*thinking;
   glance+=(-checking+.13*jaw-glance)*(1-Math.exp(-dt*19));
   const vibeTarget=jam&&!busy&&!api.reduced?max(jam.energy*.85,jam.answering*(.6+.4*(jam.quality||0))):0;
   vibe+=(vibeTarget-vibe)*(1-Math.exp(-dt*5.5));
   brow+=((.71*jaw+.42*thinking+.32*vibe)-brow)*(1-Math.exp(-dt*11));
   leanIn+=(((quote||pending)&&!gone?1:0)-leanIn)*(1-Math.exp(-dt*5));
   actor.update(dt,t,0);
   const smile=min(1,(quote?.29*thinking+.15*leanIn:time>=0?.59:.38*leanIn)+.42*vibe);
   express(dt,api.spokenLine,time,jaw,brow,glance,smile);
   const resting=api.reduced?0:leanIn;
   const aside=resting*thinking;
   const jamNod=vibe&&!api.reduced?sin(t*6.38)*.058*vibe:0;
   body.rotation.x-=.164*lean+.105*sin(slide*PI)+.113*resting;
   body.rotation.z+=.054*resting-.026*aside;
   head.rotation.x=-.026-.269*lean-.111*sin(PI*a(3.14,3.75))+jamNod;
   head.rotation.y=gaze*.89*(1-lean)-.16*tilt-.143*aside+(jam?.answering?-.28*vibe:.16*vibe);
   if(!api.reduced){
     head.rotation.x-=.091*sin(Math.PI*a(3.22,3.87))+.053*jaw;
     head.rotation.z+=.089*tilt-.087*resting+.057*sin(Math.PI*a(3.49,5.77))
   }
   const dry=!busy&&vibe<.18&&age>11&&player.distanceTo(target.pos)>2.52&&!api.reduced;
   polish+=(Number(dry)-polish)*(1-Math.exp(-dt*6.1));
   const wipe=sin(4.68*t+.58*sin(.78*t))*polish;
   spare.position.set(-2.706-.365*polish,counter+.146*polish,-1.238);
   spare.rotation.z=.32*wipe;
   water.visible=polish<.01;
   towel.rotation.y=.52+.419*polish+.366*wipe;
   towel.rotation.x=.018*wipe;
   const wiping=polish>.001&&!busy;
   if(wiping){
     head.rotation.x-=.17*polish;
     hold(1,spare.position.x-.058,spare.position.y+.037,spare.position.z,polish,0,.83);
     hold(-1,spare.position.x+.079,spare.position.y+.111-.032*wipe,spare.position.z,polish,0,.87)
   }
   const angle=2.094*tilt;
   const fillRatio=busy?a(1.161,2.183):served?1:0;
   decant(age,1.097+.109*fillRatio);
   base.visible=lift<.012;
   if(!wiping)hold(1,bottle.position.x-.088*cos(angle),bottle.position.y+.088*sin(angle),bottle.position.z-.071,a(.007,.354)*(1-a(2.448,2.966)),angle,.574);
   const z=busy?bar+(edge-bar)*ease:served?edge:bar;
   const mat=1-soften((z+1.156)/.074),coaster=soften((z+.638)/.086);
   const glassY=counter-.0019+.002*mat+.00386*coaster;
   tumbler.position.set(X,glassY,z);
   pad.material.opacity=.79-.28*mat;
   // The regular quietly helps himself to the last one. Ren reaches
   // behind the counter for a fresh glass while you're watching him.
   last.visible=previous&&age<1.941;
   if(last.visible){
     const pull=a(.57,1.18),down=a(1.16,1.59),rise=a(.53,.75);
     const drop=min(.366,4.905*max(0,age-1.666)**2);
     last.position.set(X-.113*pull-.067*sin(pull*PI),counter+.002+.079*rise-.286*down-drop,edge+.332*pull);
     ringMark.material.opacity=.79*(1-rise);
     leaveGlass(1,api.reduced?0:sin(pull*2*PI)*.24,melted);
     if(before<.56&&age>=.56)api.foley('glass',.24,-.63);
   }
   if(previous&&before<1.936&&age>=1.936)api.foley('leather',.076,-.52);
   const reload=previous&&age<1;
   if(reload){
     const raise=a(.361,.684),set=a(.829,.994);
     tumbler.position.set(X,glassY-.21*(1-raise)+.049*(raise-set),bar-.275*(1-a(.591,.926)));
     pad.visible=set>.93
   }else pad.visible=true;
   // Ice lags the slide, rocks against the near wall and settles.
   const since=max(0,age-2.54);
   const rock=since<1.9&&!api.reduced?sin(since*13.3)*Math.exp(-2.47*since):0;
   fillGlass(fillRatio,rock,melted&&!busy);
   if(!wiping)hold(-1,X+.094,reload?tumbler.position.y+.091:1.167,min(-1.139,tumbler.position.z-.071),
     (reload?a(.001,.35):a(.062,.533))*(1-a(2.529,2.869)),0,.523,age>2.45);
 }
 return {target,order,update,aiming,examine,cancel,walkInput,last,
   get second(){return previous?age:Infinity},
   get inspecting(){return inspecting},get busy(){return serving()},get served(){return served},
   reset(){age=Infinity;close=zoom=0;inspecting=steer=pending=false;subtitle.hidden=true;subtitle.classList.remove('pouring')},
   dispose(){subtitle.remove()}}
}
