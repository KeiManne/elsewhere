import {roomLight} from './roomLight.js';
import {bartender} from './bartender.js';
import {doorway} from './doorway.js';
import {decal} from './placements.js';
import {reflection} from './reflections.js';
import {terminal} from './computer.js';
import {create} from '../src/jazz.js';
import {walking} from './walking.js';
export function jazz(T,scene,camera,api){
 const room=create({THREE:T,scene,camera,externalGait:true});
 const gait=walking(api.foley);
 reflection(T,scene,new T.PlaneGeometry(3.35,2.48),'glass').position.set(2.34,1.98,-3.405);
 decal(T,scene,'sleeve',.928,.928,-.43,2.085,3.699,Math.PI);
 room.targets.push({kind:'computer',name:'Keith’s computer',pos:terminal(T,scene)});
 const exit=doorway(T,scene,camera,api,true);
 room.targets.push({kind:'exit',name:'Downstairs',pos:exit.position.clone().setY(1.55)});
 if(api.has('pier')){
   // Zia left Ren her cancelled ferry ticket.
   const paper=document.createElement('canvas');paper.width=384;paper.height=174;
   const c=paper.getContext('2d');
   c.fillStyle='#ffe5aa';c.fillRect(0,0,384,174);
   c.fillStyle='#25384b';c.fillRect(0,0,384,41);c.font='bold 25px monospace';
   c.fillStyle='#fff1b2';c.fillText('PORT NAMI  /  NORTH PIER',11,29);
   c.fillStyle='#212435';c.font='bold 44px Georgia';c.fillText('One way',18,100);
   c.font='bold 20px monospace';c.fillText('ZIA     06.00     BERTH 3',18,147);
   c.translate(266,101);c.rotate(-.34);c.strokeStyle=c.fillStyle='#ae3120';c.lineWidth=5;
   c.strokeRect(-91,-29,180,49);c.font='bold 29px monospace';c.fillText('CANCELLED',-80,6);
   const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;
   const ticket=new T.Mesh(new T.PlaneGeometry(.293,.133),new T.MeshStandardMaterial({map}));
   ticket.rotation.set(-Math.PI/2,0,.29);ticket.position.set(-2.254,1.084,-.558);scene.add(ticket)
 }
 const ren=bartender(T,scene,camera,api,room);
 room.targets.push(ren.target);
 const freeLight=roomLight(T,scene,'jazz');
 const previous=room.player.clone();
 let near=null,vinyl=false,needle=0;
 function record(){
   vinyl=!vinyl;room.setRecord(vinyl);needle=vinyl?.49:.08;
   if(!vinyl)return;
   if(!api.audible)api.audio(true);
   api.discover('record',touch?'Tap the keys to play along.':'Play along on keys 1 to 8.')
 }
 const keyboard=document.createElement('div');
 keyboard.style.cssText='position:absolute;left:50%;bottom:21px;display:flex;gap:3px;transform:translateX(-50%);padding:6px;background:#210d09b8;border-radius:3px';
 const notes=[261.63,293.66,311.13,329.63,392,440,466.16,523.25];
 const touch=api.mobile();
 if(touch)keyboard.style.cssText+=';bottom:27px;left:auto;right:16px;transform:none;max-width:56%;flex-wrap:wrap;justify-content:flex-end';
 const keys=notes.map((f,i)=>{
   const key=document.createElement('button');
   key.style.cssText='display:flex;align-items:end;width:'+(touch?30:35)+'px;min-height:'+(touch?42:46)+'px;background:'+(i===2||i===6?'#231b18;color:#fff2d4':'#f6e6ca;color:#321918')+';font-size:12px;padding-bottom:4px;border-radius:1px';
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
   if(needle>0&&(needle-=dt)<=0)api.foley('needle');
   if(exit.moving){exit.walk(dt);return}
   previous.copy(room.player);room.update(dt,t,input);
   if(Math.hypot(room.player.x+3.119,room.player.z+1.686)<.43){
     room.player.copy(previous);camera.position.copy(previous)
   }
   gait.step(dt,room.player.distanceTo(previous),camera,input.aim?0:api.motion.amount);
   ren.update(dt,t,input);
   let best=Infinity;near=null;
   room.targets.forEach((s,i)=>{
     const d=room.player.distanceTo(s.pos);
     if(d<best&&d<[2.85,2.53,2.44,2.08,1.41,2.66][i]){best=d;near=i}
   });
   if(near===0&&vinyl)labels[0]='Lift the needle';else labels[0]='Put a record on';
   labels[5]=ren.busy?'':ren.served?'Order another from Ren':'Order a drink from Ren';
   api.prompt(near===null?'':labels[near]);
   keyboard.hidden=!vinyl||near!==0;
 }
 function action(name){
   if(name.startsWith('digit')&&+name.slice(-1)<9){play(+name.slice(-1)-1);return}
   if(name!=='use'||near===null)return;
   if(near===5){ren.order();return}
   if(near===4){exit.leave();return}
   room.focus(room.targets[near].pos);
   if(near===0){
     record()
   }else if(near===3){api.browse()}else if(near===1){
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
   {id:'vinyl',name:'Late set',icon:'vinyl',active:vinyl,action:vinyl?'Lift needle':'Play record',description:'A seven-inch pressing from the shelf behind the bar.'},
   {id:'computer',name:'Keith’s computer',icon:'computer',action:'Browse',description:'Open Keith’s site without leaving the bar.'},
   {id:'keys',name:'Pocket piano',icon:'radio',action:'Play riff',description:touch?'Tap to hear the opening notes.':'Play along with the number keys, 1 to 8.'}
 ]}
 function equip(id){
   if(id==='computer')api.browse();
   else if(id==='vinyl')record();
   else {
     if(!api.audible)api.audio(true);
     clearRiff();
     riff=[0,3,4,7,6,4].map((n,i)=>setTimeout(()=>{if(api.audible&&!document.hidden)play(n)},i*144))
   }
 }
 let riff=[];
 function clearRiff(){riff.forEach(clearTimeout);riff=[]}
 return {action,update,chart,items,equip,get soundArea(){return vinyl?'jazz':'lounge'},dispose(){clearRiff();ren.dispose();freeLight()},recover(){room.reset();gait.reset();ren.reset()},get entering(){return exit.moving}}
}
