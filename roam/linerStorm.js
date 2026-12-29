import {squall} from './squall.js';
import {gale} from './gale.js';
import {watchModels} from './linerWatch.js';
import {telegraphState,deflectCheck} from './linerCombat.js';
const {min,max,abs,hypot,PI,sin,cos,atan2,exp}=Math;
const clamp=n=>max(0,min(1,n)),smooth=n=>clamp(n)**2*(3-2*clamp(n));
const X=-13.6,Z=-3;
// Both the stick and the camera use these axes on the apron.
const bearing=.521,S=sin(bearing),C=cos(bearing);
const desk={x:-9.1,z:-2.95,icon:'relay',name:'Bay 02'};
const point=(x,z)=>({x:X+x,z:Z+z});

// The empty berth is also the weather crew's training floor. Amber circles
// call the next discharge. The violet wave sweeps out across the whole pad.
export function* weatherWatch(T,scene,camera,api,tex,use,arrive,defeated,chartLight,growLight,apronLight,onImpact){
 const {root,suits}=watchModels(T,scene,tex,apronLight);
 // Moss and Clove meet new arrivals. After the cantina visit they
 // rejoin the night shift in Bay 02, out of sight of the band.
 root.visible=false;
 yield;
 suits.push(yield* gale(T,root,tex,api,chartLight,growLight));
 const visits=()=>api.has('liner-cantina');
 const reduced=api.reduced;
 let active=false,boss=false,elapsed=0,hurt=0,lives=4,keys='',line='',clock=0,phase=0,cycle=0;
 let focusX=0,focusZ=0,span=7.2,tilt=.51,kick=0,drop=0;
 let progress=api.has('liner-watch'),won=api.has('liner-storm'),worn=won;
 const idle=[point(2.6,-2.41),point(-2.6,-2.41),point(-3.3,.58),point(.68,.37),point(0,-2)];
 const ramp=[{x:2.04,z:10.66},{x:-2.03,z:11.51}];
 const names=['Moss','Clove','Beacon','Rupert','Gale'];
 const quips=['“I do the forecast. I’ve got an excellent view of yesterday.”','“I’m on cloud duty. It’s one cloud.”','“He only wanted the band to turn it down.”','“I asked for a transfer. They moved me two metres left.”','“I had a lovely time. I’m going back to bed.”'];
 const bots=suits.map((rig,i)=>{
   const pos=idle[i];
   const chat=use(pos.x,pos.z,'Talk to '+names[i],()=>api.speak(names[i],i===4&&!won?'“I’ve been trying to get some sleep since Thursday.”':quips[i]),0,0,names[i]);
   return {rig,i,...pos,hp:0,chat,wind:0,impact:0,hit:0,delay:0}
 });
 const chief=bots[4];
 const guardBots=bots.slice(0,4);
 const booth=use(desk.x,desk.z,'Challenge the night shift',start,0,0);
 const panel=document.createElement('div');panel.hidden=true;panel.className='weatherWatch';
 panel.innerHTML='<style>.weatherWatch{position:absolute;top:calc(var(--top) + 57px);left:var(--left,16px);padding:10px 15px;color:#fff5ce;font:600 14px/1.3 var(--mono);white-space:nowrap;background:linear-gradient(100deg,#0d111dee,#11142dd9);border-radius:5px;box-shadow:0 4px 16px #0003}.weatherWatch strong{color:#ff795d;margin-right:12px}.weatherWatch small{display:block;color:#ffffff;font:18px/1.5 var(--serif)}.weatherWatch i{display:block;margin-top:6px;height:3px;background:#ffcd86;transform-origin:left}.nightwatch .linerCrew,.nightwatch #radar,.nightwatch #markers,.nightwatch #reticle,.nightwatch #thumbs [data-control=tool]{display:none!important}.nightwatch #toast{top:calc(var(--top) + 135px);font-size:16px}@media(pointer:coarse),(max-width:660px){.weatherWatch{top:calc(var(--top) + 87px);font-size:13px;left:50%;translate:-50% 0;text-align:center;padding:6px 14px}.nightwatch #toast{top:calc(var(--top) + 168px)}}@container(max-height:465px){.weatherWatch{top:calc(var(--top) + 42px);left:var(--left,16px);translate:0;text-align:left;padding:3px 9px;font-size:12px}.weatherWatch small{font-size:11px}.nightwatch #toast{top:calc(var(--top) + 109px)}}</style><strong></strong><b></b><small></small><i></i>';
 api.hud.append(panel);
 const [hearts,title,hint,meter]=panel.querySelectorAll('strong,b,small,i');
 function board(text){
   let left=chief.hp,down=0;
   if(!boss){
     left=0;
     for(const b of guardBots){left+=b.hp;if(!b.hp)down++}
   }
   const status=lives+' '+left+' '+text+boss;
   if(status===line)return;
   line=status;hearts.textContent='♥'.repeat(lives)+'♡'.repeat(4-lives);
   title.textContent=boss?'GALE   '+left+'/10':'NIGHT SHIFT   '+down+'/4';
   hint.textContent=text;meter.style.transform='scaleX('+(left/(boss?10:12))+')'
 }
 const beams=squall(T,root,tex,reduced),scraps=debris(T,root);
 const ringGeos=[],ringMats=[];
 const circle=(col,size=.027)=>{
   const geo=new T.TorusGeometry(1,size,5,64),mat=new T.MeshBasicMaterial({color:col,toneMapped:false});
   ringGeos.push(geo);ringMats.push(mat);
   const m=new T.Mesh(geo,mat);
   m.rotation.x=PI/2;root.add(m);return m
 };
 const fillGeo=new T.RingGeometry(.1,.96,48);ringGeos.push(fillGeo);
 const fillDisc=col=>{
   const mat=new T.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false});
   ringMats.push(mat);
   const m=new T.Mesh(fillGeo,mat);
   m.rotation.x=-PI/2;m.visible=false;root.add(m);return m
 };
 const border=circle(0x90eaff,.008),warning=circle(0xff832b),warnFill=fillDisc(0xff9b38);
 border.position.set(X,.083,Z);border.scale.setScalar(6.25);
 const rings=bots.map(()=>circle(0xff8a32));
 const fillRings=bots.map(()=>fillDisc(0xff9b38));
 const rain=keepsake(T,scene,camera);
 function prepare(b){
   Object.assign(b,idle[b.i],{hp:b.i===4?10:3,delay:1.18+.56*b.i,wind:0,impact:0,hit:0,pace:0});
   b.x0=b.x;b.z0=b.z
 }
 // At two points in the fight both actors brace. Aim both props at the
 // same world-space contact, even if the approach came from behind Gale.
 const joint=new T.Vector3(),gripPosition=new T.Vector3(),up=new T.Vector3(0,1,0);
 const spark=new T.Sprite(new T.SpriteMaterial({map:tex,color:0xffefce,blending:T.AdditiveBlending,depthWrite:false}));
 spark.visible=false;scene.add(spark);
 const sparks=new T.BufferGeometry(),streaks=new T.BufferAttribute(new Float32Array(18*6),3);
 sparks.setAttribute('position',streaks);
 const flare=new T.LineSegments(sparks,new T.LineBasicMaterial({color:0xffecae,toneMapped:false,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
 flare.frustumCulled=false;flare.visible=false;scene.add(flare);
 function shower(age){
   flare.position.copy(joint);flare.visible=!reduced;
   if(reduced)return;
   for(let i=0;i<18;i++){
     const a=i*2.4+Math.floor(age*3+i*.34)*1.63,life=(age*3+i*.34)%1;
     const dx=cos(a),dy=sin(a)+.42,dz=sin(i*2.73),r=life*(.34+.22*cos(i*5.1));
     const tail=r*(.61+.39*life);
     streaks.setXYZ(2*i,dx*r,r*(dy-life),dz*r);
     streaks.setXYZ(2*i+1,dx*tail,tail*(dy-life+.09),dz*tail)
   }
   streaks.needsUpdate=true
 }
 const push=document.createElement('button');push.className='bind';push.hidden=true;api.hud.appendChild(push);
 push.innerHTML='<kbd>X</kbd><span>Push back</span><i></i><i></i><i></i>';
 const notches=push.querySelectorAll('i');
 let lock=null,binds=0;
 function breakLock(win){
   if(!lock)return;
   lock=null;push.hidden=true;flare.visible=spark.visible=false;panel.hidden=false;
   // Both holds end the current charge. The first opens up the full
   // width of the deck for a returning wave, even on a perfect run.
   phase=3;clock=binds===1?1.82:.28;chief.hit=win?.41:0;
   api.foley('snapRing',1);kick=.79;
   if(win){chief.hp=max(1,chief.hp-1);scraps.scatter(chief,13)}
   else damage()
 }
 function pushBack(){
   if(!lock||lock.age-lock.last<.09)return;
   lock.last=lock.age;notches[lock.n++].classList.add('set');
   api.foley('brace',.41+lock.n*.18);
   if(lock.n===3)breakLock(true)
 }
 push.onclick=pushBack;
 function engage(x,z){
   const a=atan2(x-chief.x,z-chief.z);
   lock={a,dx:sin(a),dz:cos(a),age:0,n:0,last:-1,pressure:0};
   if(!binds)api.speak('Gale','I asked for one quiet night.',null,null,true);
   binds++;notches.forEach(dot=>dot.classList.remove('set'));push.hidden=false;
   panel.hidden=true;api.foley('snapRing',1)
 }
 function brace(dt,t,x,z){
   const m=lock;m.age+=dt;
   if(m.age>(reduced?6:3.8)){breakLock(false);return}
   m.pressure+=(m.n*.5-m.pressure)*(reduced?1:1-exp(-dt*17));
   const shift=.172*m.pressure+(reduced?0:.012*sin(22*t));
   joint.set(x-m.dx*(1.11+shift),1.73+shift,z-m.dz*(1.11+shift));
   shower(m.age);spark.visible=true;spark.position.copy(joint);spark.scale.setScalar(reduced?.58:.68+.083*cos(t*23)+.26*max(0,1-(m.age-m.last)*6));
   chief.x=x-2.13*m.dx;chief.z=z-2.13*m.dz;
   chief.rig.pose(chief.x,chief.z,m.a,t,0,0,0,0,0,1,joint,m.pressure);
   push.style.setProperty('--time',Math.max(0,1-m.age/(reduced?6:3.8)))
 }
 function align(saber){
   if(!lock)return;
   saber.getWorldPosition(gripPosition);
   saber.quaternion.setFromUnitVectors(up,gripPosition.subVectors(joint,gripPosition).normalize())
 }

 function next(){
   binds=0;
   boss=true;drop=0;lives=4;elapsed=cycle=phase=clock=0;hurt=0;prepare(chief);
   for(const b of guardBots)b.hp=0;
   api.speak('Gale','Do you know what time it is down there?',null,null,true);
   api.foley('gust',.7);board('Gale is coming down')
 }
 function start(){
   if(active)return;
   api.clear();api.note('');api.prompt('');
   keys=api.root.querySelector('#keys')?.textContent||'';
   active=true;panel.hidden=false;api.root.classList.add('nightwatch');
   api.vehicle('Withdraw','X swing  ·  Space jump  ·  F withdraw');
   focusX=0;focusZ=1.44;span=7.79;tilt=.51;kick=drop=0;elapsed=hurt=0;lives=4;line='';boss=false;
   if(progress&&!won)next();
   else{
     for(const b of bots)prepare(b);
     board(api.mobile()?'Tap Swing near a sentry':'Get close and press X')
   }
   arrive(X+3.81*S,Z+3.81*C)
 }
 function finish(outcome=''){
   if(!active)return;
   lock=null;flare.visible=spark.visible=false;push.hidden=true;active=false;panel.hidden=true;api.root.classList.remove('nightwatch');
   api.vehicle('',keys);api.clear();hurt=0;
   if(outcome==='won'){
     won=worn=true;
     api.discover('liner-storm','You kept Gale’s rain cloud.');api.speak('Gale','Could they play a little quieter?',null,null,true)
   }
   arrive(desk.x+.18,desk.z)
 }
 function attack(x,z,combo,drop){
   if(lock||!active||elapsed<.36)return;
   if(boss&&(phase!==3||clock<.08))return;
   let look=null,nearest=Infinity;
   const spin=combo===3||drop;
   const hitRadius=drop?5:spin?4.52:3.75;
   const candidates=boss?[chief]:guardBots.filter(b=>b.i<2||!bots[0].hp&&!bots[1].hp);
   candidates.sort((a,b)=>hypot(x-a.x,z-a.z)-hypot(x-b.x,z-b.z));
   for(const b of candidates){
     const d=hypot(x-b.x,z-b.z);
     if(!b.hp||d>hitRadius||!spin&&look!==null)continue;
     if(d<nearest){look=atan2(x-b.x,z-b.z);nearest=d}
     const parry=!boss&&deflectCheck(x,z,b.x,b.z,b.wind,.91,hitRadius);
     const deflected=!!parry?.deflected;
     if(deflected){
       api.foley('snapRing',.94,max(-.8,min(.8,(b.x-x)*.27)));
       api.foley('brace',.76)
     }
     b.hp=max(0,b.hp-(spin?2:1));b.hit=.245;b.wind=0;b.delay=deflected?1.26:.73;
     api.foley('plating',b.hp?.59:.93,max(-.81,min(.81,(b.x-x)*.27)));
     kick=deflected?.52:b.hp?.34:.61;scraps.scatter(b,b.hp?(deflected?9:5):22);
     onImpact?.({
       x:parry?parry.midX:x+(b.x-x)*.55,
       y:1.28,
       z:parry?parry.midZ:z+(b.z-z)*.55,
       floor:.05,
       yaw:parry?parry.yaw:atan2(b.x-x,b.z-z),
       deflect:deflected,
       heavy:spin||!b.hp
     })
   }
   if(boss&&chief.hp&&binds<2&&chief.hp<=(binds?3:8)&&look!==null)engage(x,z);
   if(boss&&!chief.hp)finish('won');
   else if(!boss&&guardBots.every(b=>!b.hp)){
     progress=true;api.discover('liner-watch','');next()
   }
   return look
 }
 function damage(){
   if(hurt)return;
   lives--;hurt=1.18;kick=.78;api.foley('glove',.73);
   if(!lives)defeated(boss?'Gale wins. Try again at Bay 02.':'The night shift wins. Try again at Bay 02.')
 }
 function sentries(dt,t,x,z,alt){
   const pair=bots[0].hp||bots[1].hp?0:2;
   let caution=false,imminentNear=false;
   for(const b of guardBots){
     const on=b.i>=pair&&b.i<pair+2&&!!b.hp;
     b.rig.full.visible=on;
     if(!on)continue;
     const dx=x-b.x,dz=z-b.z,d=max(.01,hypot(dx,dz));
     b.delay-=dt;b.hit=max(0,b.hit-dt);b.impact=max(0,b.impact-dt);
     const waiting=b.wind>0||b.hit||b.impact;
     const pace=waiting?0:min(d-1.7,dt*3.45);
     if(!waiting){b.x+=dx/d*max(-dt*1.62,pace);b.z+=dz/d*max(-dt*1.62,pace)}
     if(!waiting&&d<2.74&&b.delay<=0){b.wind=.91;b.x0=x;b.z0=z;api.foley('clutch',.72,max(-.8,min(.8,-dx*.4)))}
     if(b.wind){
       caution=true;b.wind=max(0,b.wind-dt);
       const tele=telegraphState(b.wind,.91);
       if(tele.imminent&&d<3.75)imminentNear=true;
       const ring=rings[b.i],fill=fillRings[b.i];
       ring.visible=true;ring.position.set(b.x0,.117,b.z0);ring.scale.setScalar(1.88);
       ring.material.color.setHex(tele.colour);
       fill.visible=true;fill.position.set(b.x0,.095,b.z0);
       fill.scale.setScalar(1.88*tele.fillScale);
       fill.material.color.setHex(tele.colour);
       fill.material.opacity=.16+.34*tele.pulse;
       if(!b.wind){
         b.impact=.284;b.delay=1.3;api.foley('post',.28);
         if(hypot(x-b.x0,z-b.z0)<1.88&&alt<.61)damage()
       }
     }
     b.rig.pose(b.x,b.z,atan2(dx,dz),t,pace>0?1:0,b.wind?1-b.wind/.91:0,b.impact/.284,b.hit/.245,0,1);
     if(!active)return
   }
   board(imminentNear?(api.mobile()?'Tap Swing to deflect or step clear':'Press X to deflect or step clear'):caution?'Move clear of the orange circle':api.mobile()?'Tap Swing near a sentry':'Get close and press X')
 }
 // Gale alternates a fixed cloudburst and a low expanding wave. A short
 // recharge opens a window for the player. No damage happens on the cue.
 function storm(dt,t,x,z,alt){
   const g=chief;
   for(const b of bots)b.rig.full.visible=b===chief;
   g.hit=max(0,g.hit-dt);clock+=dt;
   const pulse=cycle%2===1,fast=g.hp<=5;
   const prepareTime=fast?1.02:1.34;
   if(phase===0&&clock>=1.18){phase=1;clock=0;g.x0=x;g.z0=z;api.foley('corona',fast?.78:1)}
   if(phase===1&&clock>=prepareTime){phase=2;clock=0;kick=.68;api.foley(pulse?'gust':'squall',.88)}
   const charging=phase===1?smooth(clock/prepareTime):0;
   const radius=(fast?9.8:8.29)*clock;
   if(phase===1||phase===2){
     if(pulse){
       beams.swell(g.x,g.z,phase===1?.79+charging*.59:1.38+radius,t,phase===1?.21+charging*.79:1-smooth(clock-1))
       if(phase===2&&abs(hypot(x-g.x,z-g.z)-1.38-radius)<.62&&alt<.57)damage()
     }else{
       const tele=phase===1?telegraphState(prepareTime-clock,prepareTime):{colour:0xfff0a3,fillScale:1,pulse:1};
       warning.visible=true;warning.position.set(g.x0,.134,g.z0);warning.scale.setScalar(2.32);
       warning.material.color.setHex(tele.colour);
       warnFill.visible=true;warnFill.position.set(g.x0,.102,g.z0);
       warnFill.scale.setScalar(2.32*tele.fillScale);
       warnFill.material.color.setHex(tele.colour);
       warnFill.material.opacity=.18+.36*tele.pulse;
       if(phase===2&&clock<.36&&hypot(x-g.x0,z-g.z0)<2.32&&alt<1.31)damage()
     }
     if(!active)return;
     if(phase===2&&clock>(pulse?1.15:.56)){phase=3;clock=0;api.foley('releaseAir',.74)}
   }
   if(phase===3&&clock>2.11){
     cycle++;phase=0;clock=.48;g.fromX=g.x;g.fromZ=g.z
   }
   let rise=charging*.49;
   if(phase===0){
     if(!cycle)rise=4.39*(1-smooth(clock/.93));
     else{
       const n=smooth((clock-.48)/.7);
       g.x=g.fromX+(X+2.21*sin(cycle*2.3)-g.fromX)*n;
       g.z=g.fromZ+(Z-1.76*cos(cycle*1.84)-g.fromZ)*n;
       rise=sin(n*PI)*(reduced?.35:1.29)
     }
   }
   const exposed=phase===3;
   const landed=drop>0&&rise<=0&&phase===0;
   if(landed){kick=.56;api.foley('masonry',.55)}
   drop=rise;
   const cue=exposed?(api.mobile()?'Get close and tap Swing':'Get close and press X'):phase===0?cycle?'Watch the floor':'Gale is coming down':pulse?'Jump over the violet wave':'Leave the orange circle';
   board(cue);
   const impact=phase===2?1-smooth((clock-.14)/.39):0;
   const crouch=phase===0&&!cycle?sin(PI*clamp((clock-.85)/.33)):0;
   g.rig.pose(g.x,g.z,atan2(x-g.x,z-g.z),t,0,charging,impact,g.hit/.245,rise,1,null,0,crouch);
   if(!exposed&&!(pulse&&phase===2))beams.draw(g.rig.palm,t,charging,phase===2,g.x0,g.z0,clock)
 }
 function update(dt,t,x,z,alt,deck,base){
   const greet=!active&&!visits()&&!progress;
   root.visible=!deck&&(active||greet&&z<32||hypot(x-X,z-Z)<24);
   rain.update(t,x,base+alt,z,worn&&!active);
   chief.rig.illuminate(root.visible&&(active?boss:progress)&&z<18);
   if(!root.visible)return;
   border.visible=active;warning.visible=warnFill.visible=false;
   beams.hide();for(const r of rings)r.visible=false;for(const f of fillRings)f.visible=false;
   scraps.update(dt,!!lock);
   booth.r=visits()?3.21:0;
   booth.label=won?'Replay the night shift':progress?'Challenge Gale':'Challenge the night shift';
   if(!active){
     for(const b of bots){
       const post=greet&&ramp[b.i];
       const visible=b.i===4?progress:!progress||won;
       b.rig.full.visible=visible;
       b.chat.r=visible?1.97:0;
       if(!visible)continue;
       const pos=post||idle[b.i];
       b.x=b.chat.x=pos.x;b.z=b.chat.z=pos.z;
       if(post)b.rig.greet(b.x,b.z,x,z,t,dt,reduced);
       else b.rig.pose(b.x,b.z,atan2(x-b.x,z-b.z),t,0,0,0,0,0,1);
       if(b!==chief){
         const partner=post&&names[1-b.i]===api.speaker;
         b.rig.voice(dt,api.spokenTime(names[b.i]),api.mouth(names[b.i]),partner,reduced)
       }
     }
     return
   }
   hurt=max(0,hurt-dt);elapsed+=dt;
   if(lock){brace(dt,t,x,z);return}
   if(boss)storm(dt,t,x,z,alt);else sentries(dt,t,x,z,alt)
 }
 function frame(dt,x,z){
   const narrow=camera.aspect<.86;
   if(lock){
     const {dx,dz,age}=lock,d=(narrow?2.93/camera.aspect:3.99)-(reduced?0:.26*smooth(age/.69));
     const second=binds>1;
     const dolly=second?(narrow?.93:.81):1;
     const slide=second?.42:-.89;
     camera.position.set(joint.x+dz*d*dolly+dx*slide,second?1.087:1.575,joint.z-dx*d*dolly+dz*slide);
     camera.lookAt(joint.x,second?1.646:1.39,joint.z);
     camera.fov=narrow?51:38;camera.updateProjectionMatrix();return
   }
   // Frame the people who are still on the floor. Hold the screen axes
   // steady so a sidestep on the stick always moves in the same direction.
   let left=(x-X)*C-(z-Z)*S,right=left,front=(z-Z)*C+(x-X)*S,back=front;
   for(const b of bots)if(b.rig.full.visible){
     const sx=(b.x-X)*C-(b.z-Z)*S,sz=(b.z-Z)*C+(b.x-X)*S;
     left=min(left,sx);right=max(right,sx);front=max(front,sz);back=min(back,sz)
   }
   const centreX=(left+right)*.5,centreZ=(front+back)*.5;
   const width=right-left,depth=front-back;
   const falling=boss&&phase===0&&!cycle?smooth((1.11-clock)/.76):0;
   const wide=boss&&cycle%2&&(phase===1||phase===2);
   const k=reduced?1:1-exp(-dt*7.8);
   const aim=(narrow?1.31:1.17)+1.64*falling;
   const vertical=(narrow?5.89:5.58)+depth*.63+1.93*falling+(wide?1.21:0);
   const horizontal=(width+3.18)/((narrow?1.29:1.06)*camera.aspect)+depth*.34;
   const distance=max(horizontal,vertical);
   span+=(distance-span)*k;
   tilt+=((narrow?.49:.412)+.165*smooth(depth/8)+.15*Number(wide)-.22*falling-tilt)*k;
   focusX+=(centreX-focusX)*k;focusZ+=(centreZ-focusZ)*k;
   // Bounded lens recoil. No noise on the aiming axis.
   const recoil=kick*api.motion.amount*api.motion.impacts;
   kick*=exp(-dt*11);
   const cx=X+focusX*C+focusZ*S,cz=Z+focusZ*C-focusX*S,d=span*cos(tilt)+recoil*.27;
   camera.position.set(cx+S*d,aim+span*sin(tilt)+recoil*.096,cz+C*d);
   camera.lookAt(cx,aim,cz)
 }
 function blocked(x,z){
   if(active)return hypot(x-X,z-Z)>6.14;
   if(!root.visible)return false;
   return bots.some(b=>b.rig.full.visible&&hypot(x-b.x,z-b.z)<(b===chief?1.1:.83))
 }
 return {bearing,point:desk,blocked,get lock(){return lock},align,pushBack,get active(){return active},get hurt(){return hurt},update,frame,attack,finish,
   source(name){
     const b=bots[names.indexOf(name)];
     if(root.visible&&b?.rig.full.visible)return [b.x,b.z]
   },
   get greeting(){
     if(!root.visible||active)return null;
     const b=bots[names.indexOf(api.speaker)];
     return b!==chief&&b?.rig.full.visible?b:null
   },
   get unlocked(){return visits()},get cleared(){return won},get worn(){return worn},cloud:rain.cloud,
   toggle(){worn=!worn},
   brief(){api.foley('knock',.34);api.speak('Drummer',won?'“Gale’s finally got some sleep. Do you want to play the encore?”':'“Gale called in a storm because we skipped his request. Get past the four sentries in Bay 02 and find out what he wanted.”',
     'Ride to Bay 02',()=>arrive(desk.x+.18,desk.z))},
   dispose(){
     push.remove();panel.remove();if(active)api.root.classList.remove('nightwatch');
     spark.removeFromParent();spark.material.dispose();
     flare.removeFromParent();sparks.dispose();flare.material.dispose();
     scraps.dispose();rain.dispose();
     for(const g of ringGeos)g.dispose();for(const m of ringMats)m.dispose()
   }}
}

// Segments share a pale core and are bent in world space. Only opted-in
// encounters use them, with no full-screen flashes or flicker.
function debris(T,scene){
 const pool=Array.from({length:88},()=>({life:0}));
 const boxGeo=new T.BoxGeometry(),boxMat=new T.MeshPhongMaterial({shininess:63});
 const batch=new T.InstancedMesh(boxGeo,boxMat,pool.length);
 batch.frustumCulled=false;scene.add(batch);
 const m=new T.Object3D(),c=new T.Color();
 let index=0;
 function scatter(bot,n){
   for(let j=0;j<n;j++){
     const o=pool[index++%pool.length],a=j*2.4;
     Object.assign(o,{life:1.35,x:bot.x,y:1.18+j%6*.22,z:bot.z,vx:cos(a)*3.4,vy:1.24+j%4*.87,vz:sin(a)*3.4,colour:[0xffc982,0x314054,0xb6ffff,0xff642e,0x923a76][j%5]})
   }
 }
 function update(dt,hidden){
   batch.visible=!hidden;let n=0;
   for(const o of pool){
     if(o.life<=0)continue;
     o.life-=dt;o.vy-=dt*16;o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;
     if(o.y<.118){o.y=.118;o.vy*=-.41;o.vx*=.58;o.vz*=.58}
     m.position.set(o.x,o.y,o.z);m.rotation.set(o.life*6,o.life*7,o.vx);
     m.scale.set(.233,.171,.205).multiplyScalar(clamp(o.life*3));
     m.updateMatrix();batch.setMatrixAt(n,m.matrix);batch.setColorAt(n++,c.setHex(o.colour))
   }
   batch.count=n;
   if(n)batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
 }
 return {scatter,update,dispose(){batch.removeFromParent();boxGeo.dispose();boxMat.dispose()}}
}
function keepsake(T,scene,camera){
 const cloud=new T.Group();scene.add(cloud);
 const puff=new T.SphereGeometry(1,10,8),mat=new T.MeshPhongMaterial({color:0x665d98,emissive:0x241141});
 for(let j=-2;j<3;j++){
   const ball=new T.Mesh(puff,mat);ball.position.set(j*.187,.147*cos(j*1.571),.086*sin(j*2));ball.scale.set(.272,.222,.227);cloud.add(ball)
 }
 const dropGeo=new T.BoxGeometry(.018,.128,.017),dropMat=new T.MeshBasicMaterial({color:0x96ddff});
 const drops=new T.InstancedMesh(dropGeo,dropMat,12);
 cloud.add(drops);drops.frustumCulled=false;
 const m=new T.Matrix4();
 function update(t,x,y,z,on){
   cloud.visible=on;if(!on)return;
   const a=atan2(camera.position.x-x,camera.position.z-z);
   cloud.position.set(x+1.07*cos(a),y+2.62+.065*sin(t*2.4),z-1.07*sin(a));
   cloud.rotation.y=a;
   for(let j=0;j<12;j++)drops.setMatrixAt(j,m.makeTranslation(.471*cos(j*2.39),-.27-(t*1.62+j*.388)%1,.183*sin(j*2.39)));
   drops.instanceMatrix.needsUpdate=true
 }
 return {cloud,update,dispose(){cloud.removeFromParent();puff.dispose();mat.dispose();dropGeo.dispose();dropMat.dispose()}}
}
