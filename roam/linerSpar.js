// Two spring-loaded sparring partners. Every coloured brick belongs to the robot
// before, during and after the bout, so the debris can rebuild in reverse.
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const {sin,cos,exp,PI,abs,hypot,min,max}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
export function sparring(T,scene,api,tex,award,shove){
 const bots=[],crates=[],ink=0x20182b,orange=0xff961a,cream=0xffe9bd;
 const shell=new RoundedBoxGeometry(1,1,1,1,.09);
 const pin=new T.CylinderGeometry(1,1,1,10);
 const plastic=new T.MeshPhongMaterial({shininess:62,specular:0x8a7162});
 const lit=new T.MeshBasicMaterial({toneMapped:false});
 const shadow=new T.MeshBasicMaterial({color:0x190920,map:tex,transparent:true,opacity:.81,depthWrite:false});
 const form=new T.Object3D(),tmp=new T.Vector3(),colour=new T.Color();
 const warning=new T.RingGeometry(.83,.91,32);
 let active=false,cooldown=0,hearts=3,hurt=0,previous='',score=0,display=0,move='';
 for(const side of [-1,1,-2,2,-3,3,-4,4]){
   const crate=abs(side)>=2,cargo=abs(side)>=3;
   const red=side<0,coat=red?0xe94135:0x2495bf,mouth=red?0xf6ff7a:0x6dfbff;
   const baseX=cargo?(side===-3?-5.73:side*.95):crate?(red?-8:-10.65):red?-9.09:-10.25;
   const baseZ=cargo?(abs(side)===3?4.2:-10.1):crate?(red?41.1:49.24):45.67+side*1.95;
   const b={x:baseX,z:baseZ,baseX,baseZ,side,crate,cargo,floor:cargo?.02:6.5,hp:3,vx:0,vz:0,blink:0,wind:0,delay:red?1.4:2.6};
   const pieces=[];
   function piece(c,x,y,z,w,h,d,studs=0,health=0,mitt=0,neon=false){
     pieces.push({c,x,y,z,w,h,d,studs,health,mitt,neon,air:-1,at:new T.Vector3(),rot:new T.Quaternion()})
   }
   if(crate){
     for(const s of [-1,1]){
       piece(ink,0,.65+s*.47,0,1.32,.29,1.23,3);
       piece(orange,s*.38,.65,0,.247,.82,1.27,1);
       piece(cream,0,.65,s*.634,.26,.26,.073,0,0,0,true)
     }
     piece(coat,0,.65,0,1.25,.728,1.18);
   }else{
     piece(ink,0,.4,0,.59,.53,.54);
     piece(coat,0,.83,0,.86,.53,.62,2);
     piece(cream,0,.76,.322,.59,.158,.06);
     piece(ink,0,1.16,0,.58,.18,.54);
     piece(coat,0,1.46,0,red?.96:1.12,red?.62:.5,.81,2);
     piece(ink,0,1.49,.403,.859,.307,.094);
     piece(mouth,0,1.316,.449,.27,.036,.035,0,0,0,true);
     piece(red?cream:orange,0,1.836,0,.705,.144,.61,2,3);
     for(const s of [-1,1]){
       piece(ink,s*.252,.172,.086,.36,.328,.551);
       piece(orange,s*.255,.242,.322,.345,.112,.102);
       piece(mouth,s*.19,1.524,.464,.112,.154,.031,0,0,0,true);
       piece(orange,s*.51,1.489,.049,.222,.325,.295,1,2);
       piece(ink,s*.486,.89,.196,.183,.327,.5);
       piece(cream,s*.53,.958,.516,.372,.375,.327,0,0,s);
       piece(red?0xff5639:0x22d5e2,s*.525,1.018,.731,.461,.417,.383,1,0,s)
     }
     for(let i=-1;i<=1;i++)piece(mouth,i*.148,.756,.36,.102,.097,.03,0,0,0,true);
   }
   const boxes=new T.InstancedMesh(shell,plastic,pieces.length);
   boxes.castShadow=boxes.receiveShadow=true;
   const studs=new T.InstancedMesh(pin,plastic,16);
   const lamps=new T.InstancedMesh(shell,lit,8);
   for(const batch of [boxes,studs,lamps]){
     batch.instanceMatrix.setUsage(T.DynamicDrawUsage);batch.frustumCulled=false;scene.add(batch)
   }
   const ring=new T.Mesh(warning,new T.MeshBasicMaterial({color:0xff5734,transparent:true,depthWrite:false,toneMapped:false}));
   const shade=new T.Mesh(new T.PlaneGeometry(2.14,2.14),shadow);
   ring.rotation.x=shade.rotation.x=-PI/2;
   scene.add(shade,ring);
   Object.assign(b,{pieces,boxes,studs,lamps,ring,shade});
   (crate?crates:bots).push(b)
 }
 const panel=document.createElement('div');panel.className='sparDisplay';panel.hidden=true;
 panel.innerHTML='<style>.sparDisplay{position:absolute;top:calc(var(--top) + 66px);left:var(--pad);display:flex;gap:9px;align-items:center;color:#ffefc6;background:#1d182bed;border:2px solid #ffda8b;padding:6px 10px;border-radius:7px;box-shadow:0 2px 0 2px #1d1420;font:700 15px/1.1 monospace}.sparDisplay i{font-style:normal;letter-spacing:2px;color:#ff6254;font-size:21px;text-shadow:0 1px #ffedd5}.sparDisplay[hidden]{display:none}@container(max-width:700px){.sparDisplay{gap:4px;padding:5px;font-size:12px}.sparDisplay i{font-size:15px;letter-spacing:0}}@container(max-width:520px){.sparDisplay span{display:none}}@media(max-width:520px){.sparDisplay span{display:none}.sparDisplay{font-size:12px;gap:4px}.sparDisplay i{font-size:15px;letter-spacing:0}}@media(pointer:coarse),(max-width:650px){.sparDisplay{top:calc(var(--top) + 102px);left:auto;right:var(--pad)}}@media(max-height:490px) and (pointer:coarse){.sparDisplay{top:calc(var(--top) + 50px);right:calc(var(--pad) + 200px)}}</style><i></i><span></span><b></b>';
 api.hud?.append(panel);
 function board(combo){
   move=combo;
   const status=score+':'+hearts+':'+combo;
   if(previous===status)return;
   previous=status;
   panel.querySelector('i').textContent='♥'.repeat(hearts)+'♡'.repeat(3-hearts);
   panel.querySelector('span').textContent=combo;
   panel.querySelector('b').textContent=score?score.toLocaleString('en'):''
 }
 const loot=spill(T,scene,api,n=>{
   score+=n;if(!n)hearts=min(3,hearts+1);
   display=2.3;panel.hidden=false;board(active?move:'Points')
 });
 function scatter(b,dx,dz){
   loot.burst(b,b.hp?3:10);
   for(const p of b.pieces){
     if(p.air>=0||p.health<b.hp)continue;
     p.air=0;p.origin=p.at.clone();
     p.spd=new T.Vector3(dx*2+(Math.random()-.5)*5,2.4+Math.random()*3.76,dz*2+(Math.random()-.5)*5);
     p.roll=3+Math.random()*7
   }
 }
 function end(win){
   active=false;panel.hidden=true;cooldown=4.3;
   for(const b of bots){b.wind=0;b.vx=b.vz=0}
   if(win){award();api.beep(880,.48)}
   else api.note('The twins take this round. Give them a second to reset.',2.8)
 }
 const inBar=(x,z)=>x< -4.48&&x> -17.4&&z>36&&z<54;
 function blocked(x,z){
   return crates.some(c=>c.hp&&abs(x-c.x)<.93&&abs(z-c.z)<.93)
 }
 function hit(x,z,combo,slam,deck){
   if(deck)return;
   const spin=combo===3||slam;
   const radius=slam?5.47:spin?4.63:3.73;
   for(const c of crates){
     if(!c.hp||hypot(c.x-x,c.z-z)>radius-.67)continue;
     c.hp=0;c.reset=6.3;scatter(c,0,0);api.beep(117,.19)
   }
   if(cooldown||!inBar(x,z))return;
   const rivals=bots.filter(b=>b.hp>0).sort((a,b)=>hypot(a.x-x,a.z-z)-hypot(b.x-x,b.z-z));
   const lead=rivals[0];if(!lead)return;
   const look=Math.atan2(x-lead.x,z-lead.z);
   if(hypot(x-lead.x,z-lead.z)>radius)return;
   if(!active){active=true;hearts=3;panel.hidden=false;api.note('')}
   board(slam?'Drop':combo===3?'Spin':combo===2?'Return':'Strike');
   for(const b of rivals){
     const length=hypot(b.x-x,b.z-z);
     if(length>radius||b!==lead&&!spin)break;
     const dx=(b.x-x)/max(length,.01),dz=(b.z-z)/max(length,.01);
     b.hp=max(0,b.hp-(spin?2:1));
     b.blink=.28;b.vx=dx*5.33;b.vz=dz*5.33;b.wind=0;b.delay=.96;
     scatter(b,dx,dz);api.beep(b.hp?244+combo*62:95,.17)
   }
   if(bots.every(b=>!b.hp))end(true);
   return look
 }
 function pose(b,dt,t,x,z){
   const {boxes,studs,lamps,side,blink,wind,floor}=b;
   const count=[0,0,0];
   const yaw=b.crate?PI/2:Math.atan2(x-b.x,z-b.z),wobble=api.reduced||b.crate?0:sin(t*6.45+side);
   const load=clamp(wind*1.76,0,1),jab=max(0,1-abs(wind-.14)*8);
   const wait=b.crate?b.reset:cooldown;
   const reform=wait>0&&wait<.78?1-wait/.78:0;
   const rise=reform*reform*(3-2*reform);
   b.shade.position.set(b.x,floor+.014,b.z);b.shade.visible=!!b.hp||rise>.3;
   b.ring.position.set(b.x,floor+.023,b.z);b.ring.visible=wind>0;
   b.ring.scale.setScalar(1.4+.9*load);b.ring.material.opacity=1-load*.59;
   for(let i=0;i<b.pieces.length;i++){
     const p=b.pieces[i];
     const dx=p.x+p.mitt*load*.094,dz=p.z+(p.mitt===side?jab*.77-load*.23:0);
     const ax=b.x+dx*cos(yaw)+dz*sin(yaw),az=b.z+dz*cos(yaw)-dx*sin(yaw);
     const y=floor+p.y*(1-.12*load+.12*blink)+.05*(1+wobble)+blink*.52;
     if(p.air<0){
       p.at.set(ax,y,az);form.rotation.set(0,yaw,side*(blink*.63+.048*wobble),'YXZ');
       p.rot.copy(form.quaternion)
     }else{
       p.air+=dt;
       const stop=floor+p.h/2+.018;
       if(p.air<1.69){
         p.spd.y-=15*dt;p.origin.addScaledVector(p.spd,dt);
         if(p.origin.y<stop){
           if(p.spd.y< -2.8&&i%5===0)api.beep(415+i*15,.055);
           p.origin.y=stop;p.spd.y*=-.36;p.spd.x*=.69;p.spd.z*=.69
         }
         if(b.cargo){
           p.origin.x=clamp(p.origin.x,-6,6);p.origin.z=clamp(p.origin.z,-16,6.45)
         }else{p.origin.x=clamp(p.origin.x,-16.4,-5.15);p.origin.z=clamp(p.origin.z,38.9,53.64)}
         const angle=p.roll*p.air;
         form.rotation.set(0,yaw+angle,min(1,max(0,p.origin.y-stop))*sin(angle)*2.4,'YXZ');
         p.rot.copy(form.quaternion)
       }
       if(rise>0){form.rotation.set(0,yaw,0);p.rot.slerp(form.quaternion,rise)}
       p.at.set(ax,y,az).lerp(p.origin,1-rise);
       p.at.y+=sin(PI*rise)*1.04
     }
     const mode=p.neon?2:0,idx=count[mode]++,batch=p.neon?lamps:boxes;
     form.position.copy(p.at);form.quaternion.copy(p.rot);form.scale.set(p.w,p.h,p.d);form.updateMatrix();
     colour.set(p.neon&&wind?0xff5b23:blink>.17?0xfff2a3:p.c);
     batch.setMatrixAt(idx,form.matrix);batch.setColorAt(idx,colour);
     for(let j=0;j<p.studs;j++){
       tmp.set((j-(p.studs-1)/2)*.36,p.h*.5+.048,0).applyQuaternion(p.rot);
       form.position.copy(p.at).add(tmp);form.scale.set(.102,.101,.102);form.updateMatrix();
       studs.setMatrixAt(count[1],form.matrix);studs.setColorAt(count[1]++,colour)
     }
   }
   for(const [k,batch] of [boxes,studs,lamps].entries()){
     batch.count=count[k];batch.instanceMatrix.needsUpdate=true;if(batch.count)batch.instanceColor.needsUpdate=true
   }
 }
 function update(dt,t,x,z,alt,base){
   display=max(0,display-dt);hurt=max(0,hurt-dt);
   if(!display&&!active&&!panel.hidden)panel.hidden=true;
   loot.update(dt,x,z,base+.94+alt);
   for(const c of crates){
     if(!c.hp){
       c.reset=max(hypot(x-c.x,z-c.z)<1.55?.8:0,c.reset-dt);
       if(!c.reset){for(const p of c.pieces)p.air=-1;c.hp=3}
     }
     if(!c.hp||!c.init){pose(c,dt,t,x,z);c.init=!!c.hp}
   }
   if(cooldown>0){
     cooldown=max(0,cooldown-dt);
     if(!cooldown){
       for(const b of bots){
         b.hp=3;b.blink=0;b.delay=b.side<0?1.4:2.6;
         for(const p of b.pieces)p.air=-1
       }
       if(inBar(x,z))api.beep(621,.22)
     }
   }
   if(active&&!inBar(x,z)){
     active=false;cooldown=1.2;panel.hidden=true;
     for(const b of bots)b.vx=b.vz=0
   }
   for(const b of bots){
     const r=max(.001,hypot(x-b.x,z-b.z));
     const dx=(x-b.x)/r,dz=(z-b.z)/r;
     b.blink=max(0,b.blink-dt);
     if(!active){
       b.wind=0;
       const k=1-exp(-dt*3.7);b.x+=(b.baseX-b.x)*k;b.z+=(b.baseZ-b.z)*k
     }else if(b.hp){
       b.delay-=dt;
       if(b.wind>0){
         const old=b.wind;b.wind=max(0,b.wind-dt);
         if(old>.19&&b.wind<=.19){
           b.vx=dx*9.6;b.vz=dz*9.6;
           if(r<2.96&&alt<.81&&!hurt){
             hurt=.8;hearts--;board('Dodge');shove(dx,dz);
             if(!hearts)end(false)
           }
         }
         if(!b.wind)b.delay=1.44
       }else if(r<2.37&&b.delay<=0&&b.blink<=0){
         b.wind=.86;api.beep(160,.13)
       }else if(!b.blink){
         const speed=clamp((r-1.65)*3.6,-3.4,3.2);
         b.x+=dx*dt*speed;b.z+=dz*dt*speed
       }
       b.x=clamp(b.x+b.vx*dt,-15.91,-5.5);b.z=clamp(b.z+b.vz*dt,39.16,49.2);
       b.vx*=exp(-dt*7);b.vz*=exp(-dt*7)
     }
     pose(b,dt,t,x,z)
   }
 }
 return {hit,update,blocked,get active(){return active},get hurt(){return hurt},dispose(){panel.remove()}}
}

// A short bounce gives each piece time to land before it arcs into the player's hand.
function spill(T,scene,api,gain){
 const take=[],tmp=new T.Object3D(),col=new T.Color(),cap=88;
 const shape=new T.Shape();
 shape.moveTo(0,-.22);
 shape.bezierCurveTo(-.45,.09,-.137,.33,0,.126);
 shape.bezierCurveTo(.137,.33,.45,.09,0,-.22);
 const heart=new T.ExtrudeGeometry(shape,{depth:.073,bevelSegments:2,bevelThickness:.033,bevelSize:.024,curveSegments:7});
 const paint=new T.MeshPhongMaterial({shininess:90,specular:0xffffd6,emissive:0x2a1b10});
 const chips=new T.InstancedMesh(new T.CylinderGeometry(.203,.203,.103,10),paint,cap);
 const edges=new T.InstancedMesh(new T.TorusGeometry(.153,.018,4,10),new T.MeshBasicMaterial({color:0xffffce,toneMapped:false}),cap);
 const hearts=new T.InstancedMesh(heart,new T.MeshPhongMaterial({color:0xff2627,emissive:0x8e020a,shininess:70}),cap);
 for(const set of [chips,hearts,edges]){set.frustumCulled=false;set.count=0;scene.add(set)}
 let chime=0;
 function burst(b,n){
   for(let j=0;j<n&&take.length<cap;j++){
     const a=j*2.4,r=2.71+Math.random()*3.74;
     take.push({x:b.x,y:b.floor+1.09,z:b.z,floor:b.floor+.35,cargo:b.cargo,vx:cos(a)*r,vz:sin(a)*r,vy:3.17+Math.random()*4.19,age:0,hop:0,
       type:n>5&&!j?3:j%3})
   }
 }
 function update(dt,x,z,y){
   if(!take.length&&!chips.count&&!hearts.count)return;
   let items=0,h=0;
   chime=max(0,chime-dt);
   for(let i=take.length-1;i>=0;i--){
     const p=take[i];p.age+=dt;
     if(p.age>11){take.splice(i,1);continue}
     if(!p.hop){
       p.x=clamp(p.x+p.vx*dt,p.cargo?-6:-15.82,p.cargo?6:-5.58);
       p.z=clamp(p.z+p.vz*dt,p.cargo?-16:39.5,p.cargo?6.44:49.62);
       p.y+=(p.vy-=14*dt)*dt;
       if(p.y<p.floor){
         p.y=p.floor;p.vy*=-.39;p.vx*=.61;p.vz*=.61
       }
       if(p.age>.73&&hypot(x-p.x,z-p.z,y-p.y)<2.66)p.hop=.001
     }else p.hop+=dt*3.17;
     const u=p.hop;
     if(u>=1){
       gain([10,25,50,0][p.type]);
       if(!chime){chime=.056;api.beep([671,870,1050,1308][p.type],.112)}
       take.splice(i,1);continue
     }
     tmp.position.set(p.x+(x-p.x)*u,p.y+(y-p.y)*u+.46*sin(u*PI)+.08*sin(4*p.age+i),p.z+(z-p.z)*u);
     tmp.scale.setScalar(min(1,11-p.age)*(1-u*.63));
     const angle=api.reduced?1.25:4.1*p.age+i;
     if(p.type===3){
       tmp.rotation.set(0,angle,0);tmp.updateMatrix();hearts.setMatrixAt(h++,tmp.matrix)
     }else{
       tmp.rotation.set(PI/2,angle,0,'YXZ');tmp.updateMatrix();
       chips.setColorAt(items,col.set([0xf5ba17,0xdcefff,0x4c80ff][p.type]));chips.setMatrixAt(items,tmp.matrix);
       tmp.rotateX(-PI/2);tmp.translateZ(.054);tmp.updateMatrix();edges.setMatrixAt(items++,tmp.matrix)
     }
   }
   chips.count=edges.count=items;hearts.count=h;
   chips.instanceMatrix.needsUpdate=edges.instanceMatrix.needsUpdate=hearts.instanceMatrix.needsUpdate=true;
   if(items)chips.instanceColor.needsUpdate=true
 }
 return {burst,update}
}
