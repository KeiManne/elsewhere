import {recordDeck} from './recordDeck.js';
import {reliefMap} from './relief.js';
import cedar from './surfaces/joinery.jpg';
import {castMap} from './portFaces.js';
import faces from './surfaces/nami.webp';
import {lateSet} from './lateSet.js';
import {roomLight} from './roomLight.js';
import probe from './jazzLight.json' with {type:'json'};
import {listeningRoom} from './clubLight.js';
export {bookRoom} from './clubLight.js';
import {bartender} from './bartender.js';
import {doorway} from './doorway.js';
import {decal} from './placements.js';
import {reflection} from './reflections.js';
import {terminal} from './computer.js';
import {buildLounge} from '../src/jazz.js';
import {walking} from './walking.js';
// A jacket tucked behind Zia's ticket. Ren has left the clean side up.
function sleeve(T,scene){
 const paper=document.createElement('canvas');paper.width=512;paper.height=512;
 const c=paper.getContext('2d');
 c.fillStyle='#e9d9ad';c.fillRect(0,0,512,512);
 c.fillStyle='#222425';c.font='bold 34px Georgia';c.fillText('THE',27,48);
 c.font='bold 85px Georgia';c.fillText('ODD NUTS',21,116,468);
 c.font='bold 18px monospace';c.fillText('CHIEFS   /   VOL. 02',244,44);
 c.save();c.beginPath();c.rect(26,132,460,327);c.clip();
 c.fillStyle='#b7351d';c.fillRect(0,132,512,340);
 for(let i=0;i<3;i++){
   c.save();c.translate(92+i*159,275+42*Math.cos(i*2.4));c.rotate((i-1)*.19);
   c.fillStyle='#181f27';c.fillRect(-69,3,139,269);c.beginPath();c.arc(0,4,70,0,Math.PI*2);c.fill();
   c.fillStyle='#deb960';c.fillRect(-69,20,138,8);
   for(const x of [-24,23]){
     c.fillStyle='#f5e5ba';c.beginPath();c.arc(x,-8,21,0,Math.PI*2);c.fill();
     c.fillStyle='#12161d';c.beginPath();c.arc(x+7,-8,13,0,Math.PI*2);c.fill()
   }
   c.restore()
 }
 c.restore();c.fillStyle='#222425';c.font='bold 21px monospace';c.fillText('LIVE IN GTA 5.5      SIDE B   33 ⅓',27,492,455);
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const cover=new T.Mesh(new T.BoxGeometry(.517,.517,.019),new T.MeshStandardMaterial({map,roughness:.73}));
 cover.rotation.set(-.19,-.07,0);cover.position.set(-2.19,1.336,-1.05);scene.add(cover)
}

export function* jazz(T,scene,camera,api){
 const room=yield* buildLounge({THREE:T,scene,camera,externalGait:true,interior:listeningRoom});
 yield;
 const cast=castMap(T,faces);
 const gait=walking(api.foley),set=yield* lateSet(T,scene,api.reduced,cast);
 reflection(T,scene,new T.PlaneGeometry(3.35,2.48),'glass').position.set(2.34,1.98,-3.405);
 decal(T,scene,'sleeve',.928,.928,-.43,2.085,3.682,Math.PI);
 const pc=terminal(T,scene,api);
 room.targets.push({kind:'computer',name:'Keith’s computer',pos:pc.position});
 const grain=reliefMap(T,scene,cedar),exit=doorway(T,scene,camera,api,grain);
 room.targets.push({kind:'exit',name:'Downstairs',pos:exit.position.clone().setY(1.55)});
 if(api.has('pier')){
   // Zia left Ren her missed express ticket.
   const paper=document.createElement('canvas');paper.width=384;paper.height=174;
   const c=paper.getContext('2d');
   c.fillStyle='#ffe5aa';c.fillRect(0,0,384,174);
   c.fillStyle='#25384b';c.fillRect(0,0,384,41);c.font='bold 25px monospace';
   c.fillStyle='#fff1b2';c.fillText('GTA 5.5  /  NORTH PIER',11,29);
   c.fillStyle='#212435';c.font='bold 44px Georgia';c.fillText('One way',18,100);
   c.font='bold 20px monospace';c.fillText('ZIA     06.00     EXPRESS',18,147);
   c.translate(266,101);c.rotate(-.34);c.strokeStyle=c.fillStyle='#ae3120';c.lineWidth=5;
   c.strokeRect(-91,-29,180,49);c.font='bold 29px monospace';c.fillText('MISSED',-53,6);
   const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;
   const ticket=new T.Mesh(new T.PlaneGeometry(.293,.133),new T.MeshStandardMaterial({map}));
   ticket.rotation.set(-Math.PI/2,0,.29);ticket.position.set(-2.254,1.084,-.558);scene.add(ticket)
 }
 yield;
 const delivered=api.has('liner-vinyl');
 if(delivered)sleeve(T,scene);
 const ren=bartender(T,scene,camera,api,room,cast);
 room.targets.push(ren.target);
 yield;
 const deck=recordDeck(T,scene,camera,room,api);
 const freeLight=roomLight(T,scene,'jazz',undefined,grain,probe);
 const previous=room.player.clone();
 let near=null,vinyl=false,audible=false,needle=0,odd=delivered&&!api.has('ren-vinyl');
 function record(side=odd,local=false){
   vinyl=side!==odd||!vinyl;odd=side;deck.start(vinyl,odd,local);needle=vinyl?.49:.29;
   if(!vinyl)return;
   if(!api.audible)api.audio(true);
   if(odd&&!api.has('ren-vinyl')){
     api.discover('ren-vinyl','Ren found one side they hadn’t signed.');
     api.remember('record');return
   }
   api.discover('record',touch?'Play a few notes, then lift the needle.':'Play a few notes with 1 to 8, then lift the needle.')
 }
 const keyboard=document.createElement('div');
 keyboard.className='pocketKeys';
 const notes=[261.63,293.66,311.13,329.63,392,440,466.16,523.25];
 const touch=api.mobile();
 const keys=notes.map((f,i)=>{
   const key=document.createElement('button');
   key.textContent=i+1;key.setAttribute('aria-label','Play note '+(i+1));
   key.onclick=()=>play(i);keyboard.append(key);return key
 });
 function play(i){
   if(!keys[i])return;
   if(!api.audible)api.audio(true);
   api.piano(notes[i]);
   if(!api.reduced)keys[i].animate([{transform:'translateY(3px)',background:'#d8592c'},{transform:'none'}],{duration:260})
 }
 keyboard.hidden=true;api.hud.append(keyboard);
 const labels=['Put a record on','Look out the window','Read the note','Use Keith’s computer','Go downstairs','Order a drink from Ren'];
 function update(dt,t,input){
   if(needle>0&&(needle-=dt)<=0){audible=vinyl;api.foley('needle')}
   if(exit.moving){set(dt,t,vinyl,api.solo,ren);exit.walk(dt);return}
   previous.copy(room.player);
   if(room.update(dt,t,ren.walkInput(input))){
     const {x,z}=room.player;
     api.foley('carriage',.48/(1+.077*((x-2.62)**2+(z+3.5)**2)),.34)
   }
   if(Math.hypot(room.player.x+3.119,room.player.z+1.686)<.43){
     room.player.copy(previous);camera.position.copy(previous)
   }
   gait.step(dt,room.player.distanceTo(previous),camera,input.aim?0:api.motion.amount);
   ren.update(dt,t,input);
   deck.update(dt,input);
   set(dt,t,vinyl&&(audible||needle<.12),api.solo,ren);
   let best=Infinity;near=null;
   room.targets.forEach((s,i)=>{
     const d=room.player.distanceTo(s.pos);
     if(d<best&&d<[2.85,2.53,2.44,2.08,1.41,2.66][i]){best=d;near=i}
   });
   labels[0]=vinyl?'Lift the needle':odd?'Play The Odd Nuts':'Put a record on';
   labels[5]=ren.busy?'':ren.served?'Order another from Ren':'Order a drink from Ren';
   if(ren.aiming()){near=6;labels[6]=ren.inspecting?'Step back':'Look at the glass'}
   api.prompt(near===null?'':labels[near]);
   keyboard.hidden=!vinyl||!audible||near!==0;
 }
 function action(name){
   if(name.startsWith('digit')&&+name.slice(-1)<9){play(+name.slice(-1)-1);return}
   if(name!=='use'||near===null)return;
   if(near===6){ren.examine();return}
   if(near===5){ren.order();return}
   if(near===4){exit.leave();return}
   room.focus(room.targets[near].pos);
   if(near===0){
     record(odd,true)
   }else if(near===3){api.browse('resume')}else if(near===1){
     api.read({title:'Tokyo',image:3,body:'A print tucked into the window frame.',link:'gallery',linkText:'See Keith’s photographs'})
   }else if(api.has('sunflower')){
     api.foley('paper');
     api.read({title:'A second note',kicker:'On the back of the bill',body:'“Thanks for watering it. I can see the bloody thing from the bar.”',link:'letters',linkText:'Read the letters'})
   }else{
     api.read({title:'If I’m not here',kicker:'A note on the back of a bill',body:'“I’m southwest of the high dunes. Look for the house with the big windows. If you get there first, could you water the plant? It’s had a rough week.”',link:'letters',linkText:'Read the letters'})
   }
 }
 function chart(){return {x:room.player.x,z:room.player.z,yaw:camera.rotation.y,points:room.targets.map(o=>({x:o.pos.x,z:o.pos.z,name:o.name}))}}
 function items(){return [
   {id:'vinyl',name:'Late set',icon:'vinyl',active:vinyl&&!odd,action:vinyl&&!odd?'Lift needle':'Play record',description:'A seven-inch pressing from the shelf behind the bar.'},
   ...delivered?[{id:'pressing',name:'The Odd Nuts',icon:'vinyl',active:vinyl&&odd,action:vinyl&&odd?'Lift needle':'Play side B',description:'From Bay 01. A slower take on the tune from the cantina.'}]:[],
   {id:'computer',name:'Keith’s computer',icon:'computer',action:'Browse',description:'Open Keith’s site without leaving the bar.'},
   {id:'keys',name:'Pocket piano',icon:'radio',action:'Play riff',description:touch?'Tap to hear the opening notes.':'Play along with the number keys, 1 to 8.'}
 ]}
 function equip(id){
   if(id==='computer')api.browse('resume');
   else if(id==='vinyl'||id==='pressing')record(id==='pressing');
   else {
     if(!api.audible)api.audio(true);
     clearRiff();
     riff=[0,3,4,7,6,4].map((n,i)=>setTimeout(()=>{if(api.audible&&!document.hidden)play(n)},i*144))
   }
 }
 let riff=[];
 function clearRiff(){riff.forEach(clearTimeout);riff=[]}
 function listener(){
   const {x,z}=room.player,m=camera.matrixWorld.elements;
   const dx=ren.target.pos.x-camera.position.x,dz=ren.target.pos.z-camera.position.z;
   return {x,z,outOfRange:room.player.distanceTo(ren.target.pos)>3.66,pan:.69*(dx*m[0]+dz*m[2])/Math.max(1,Math.hypot(dx,dz))}
 }
 return {action,update,chart,items,equip,listener,refresh:pc.refresh,cancelPhoto:ren.cancel,
   get ambience(){return exit.open},
   get soundPan(){
     const x=(audible&&odd?-1.423:-1.86)-camera.position.x,z=(audible&&odd?-.76:-2.798)-camera.position.z,yaw=camera.rotation.y;
     return .74*(x*Math.cos(yaw)-z*Math.sin(yaw))/Math.max(1,Math.hypot(x,z))
   },
   get soundArea(){return audible?odd?'pressing':'jazz':'lounge'},
   dispose(){clearRiff();ren.dispose();freeLight()},recover(){room.reset();gait.reset();ren.reset();deck.cancel()},get entering(){return exit.moving}}
}
