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
const {min,max,sin,cos,PI,atan2,sqrt}=Math;
const clamp=x=>min(1,max(0,x));
const soften=x=>clamp(x)**2*(3-2*clamp(x));
const key='km.chiefs.round';

export function bartender(T,scene,camera,api,room){
 const actor=cityHero(T,api.reduced,{local:'ren',skin:0xc48b64,hair:0x1a1415,style:'part',fit:'suit',top:0x29202b,trim:0x5e2025,jean:0x241e25});
 const {body,head,root,limbs}=actor;
 const X=-3.119,Z=-1.686,counter=1.076,bar=-1.208,edge=-.465;
 const V=(...p)=>new T.Vector3(...p);
 root.position.set(X,0,Z);root.rotation.y=PI;scene.add(root);
 const soft=new T.HemisphereLight(0xffebce,0x854e47,.55);
 const paper=new T.PointLight(0xffdfb6,2.46,3.47),fill=new T.PointLight(0x98caff,1.36,2.21);
 paper.position.set(-3.83,2.163,-.846);fill.position.set(-2.369,1.98,-2.176);scene.add(soft,paper,fill);
 const group=()=>{const o=new T.Group();scene.add(o);return o};
 const metal=new T.MeshPhongMaterial({color:0xc4964c,shininess:76,specular:0xffc879});
 const glass=new T.MeshPhongMaterial({color:0xf7d59c,transparent:true,opacity:.127,depthWrite:false,shininess:99,specular:0xffedce});
 const rim=new T.MeshBasicMaterial({color:0xffda92,transparent:true,opacity:.46,depthWrite:false});
 const ice=new T.MeshPhongMaterial({color:0xffe6c7,transparent:true,opacity:.473,shininess:72,specular:0xffefdb});
 const whiskey=new T.MeshPhongMaterial({color:0x7f3007,emissive:0x2f0e00,shininess:66,specular:0xffd36c});
 function mesh(parent,shape,material,x=0,y=0,z=0){
   const o=new T.Mesh(shape,material);o.position.set(x,y,z);parent.add(o);return o
 }
 const cyl=(p,r,h,y,m)=>mesh(p,new T.CylinderGeometry(r,r,h,28),m,0,y);
 function ring(parent,r,y,width,m){
   const row=mesh(parent,new T.TorusGeometry(r,width,5,36),m,0,y);
   row.rotation.x=PI/2
 }
 // A hand-painted label wraps the brown glass. Y=0 is the bartender's grip.
 const bottle=group(),label=document.createElement('canvas');label.width=512;label.height=192;
 const c=label.getContext('2d');c.fillStyle='#eed4a0';c.fillRect(0,0,512,192);
 c.fillStyle='#571d17';c.fillRect(0,5,512,4);c.fillRect(0,182,512,4);
 c.textAlign='center';c.font='italic 59px Georgia';c.fillText('Chiefs',256,102);
 c.font='bold 18px monospace';c.fillText('K O B E',256,142);
 const skin=new T.CanvasTexture(label);skin.colorSpace=T.SRGBColorSpace;
 const brown=new T.MeshPhongMaterial({color:0x50200e,emissive:0x180601,shininess:75,specular:0xbd7a42});
 const profile=[[.001,-.152],[.064,-.152],[.068,-.143],[.068,.016],[.062,.044],[.026,.074],[.021,.181],[.026,.19],[.026,.203],[.017,.203]];
 const bottleForm=new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),32);
 for(const mat of [glass,ice,brown,whiskey])mat.userData.finish='glass';
 mesh(bottle,bottleForm,brown);
 const band=mesh(bottle,new T.CylinderGeometry(.0688,.0688,.127,32,1,true),new T.MeshPhongMaterial({map:skin,shininess:12}),0,-.065);
 band.rotation.y=PI;
 cyl(bottle,.023,.062,.148,metal);ring(bottle,.024,.198,.003,metal);
 const tumbler=group();
 cyl(tumbler,.073,.018,.01,glass);
 mesh(tumbler,new T.CylinderGeometry(.077,.072,.166,32,1,true),glass,0,.092);
 ring(tumbler,.076,.175,.0026,rim);ring(tumbler,.072,.017,.0034,rim);
 const drink=cyl(tumbler,.070,1,0,whiskey);
 const skinTop=cyl(tumbler,.069,.002,.031,new T.MeshPhongMaterial({color:0xff962b,emissive:0x552000,shininess:87}));
 const shape=new T.BoxGeometry(.084,.088,.084,6,6,6),vertices=shape.attributes.position;
 const point=V(),centre=V();
 for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i);
   centre.copy(point).clampScalar(-.033,.033);
   const edge=point.sub(centre);
   if(edge.length()>.009)edge.setLength(.009);
   point.add(centre);vertices.setXYZ(i,point.x,point.y,point.z)
 }
 shape.computeVertexNormals();
 const cube=mesh(tumbler,shape,ice);
 const shadow=new T.MeshBasicMaterial({transparent:true,color:0x180800,opacity:.58,depthWrite:false});
 const pad=mesh(tumbler,new T.CircleGeometry(.093,32),shadow,0,.001);
 pad.rotation.x=-PI/2;pad.scale.set(1.24,1,1);
 // A second water glass turns inside a folded cloth. When a customer
 // approaches the bar Ren sets it down before taking their order.
 const spare=group();
 mesh(spare,new T.CylinderGeometry(.062,.054,.15,24,1,true),glass,0,.075);
 ring(spare,.062,.15,.003,rim);cyl(spare,.054,.009,.005,glass);
 const linen=new T.MeshLambertMaterial({color:0xeee2c5});
 const cloth=mesh(spare,new T.SphereGeometry(1,10,8),linen,.041,.091,.022);
 cloth.scale.set(.052,.081,.063);
 const fold=mesh(spare,new T.BoxGeometry(.094,.122,.012),linen,.048,.031,.064);
 fold.rotation.z=.18;
 const stream=cyl(scene,.006,1,0,new T.MeshBasicMaterial({color:0xffb846}));
 // The two arms share a fixed-length shoulder and elbow solve. Coordinates
 // for each palm come from the actual bottle and from the back of the glass.
 const q=new T.Quaternion(),hand=new T.Quaternion(),down=V(0,-1,0),v=V(),pole=V(),forearm=V();
 function hold(side,x,y,z,weight=1){
   const {arm,elbow}=limbs[side>0?1:0];
   v.set(X-x,y,Z-z).sub(body.position).applyQuaternion(q.copy(body.quaternion).invert()).sub(arm.position);
   const d=min(.623,max(.04,v.length())),along=(.297**2-.327**2+d*d)/(2*d);
   v.normalize();pole.set(side*.49,-.83,.56).addScaledVector(v,-pole.dot(v)).normalize();
   pole.multiplyScalar(sqrt(max(0,.297**2-along**2))).addScaledVector(v,along);
   forearm.copy(v).multiplyScalar(d).sub(pole).normalize();
   q.setFromUnitVectors(down,pole.normalize());arm.quaternion.slerp(q,weight);
   q.invert().multiply(hand.setFromUnitVectors(down,forearm));elbow.quaternion.slerp(q,weight)
 }
 const subtitle=document.createElement('figure');
 subtitle.className='renLine';subtitle.setAttribute('role','status');subtitle.hidden=true;
 subtitle.innerHTML='<style>#playing:has(.renLine.pouring) #reticle,#playing:has(#subtitles:not([hidden])) .renLine{display:none}.renLine{position:absolute;top:calc(var(--top) + 55px);left:50%;translate:-50% 0;width:max-content;max-width:min(83%,570px);margin:0;padding:11px 20px;background:#170c0ade;color:#fff1db;border-radius:3px;text-align:center}.renLine figcaption{font:400 12px/1 var(--mono);color:#f5c28b}@media(pointer:coarse),(max-width:660px){.renLine{top:calc(var(--top) + 97px);padding:9px 14px}}@container(max-height:475px){.renLine{top:calc(var(--top) + 42px);max-width:54%;padding:5px 10px}}</style><figcaption></figcaption>';
 api.hud.append(subtitle);
 const target={kind:'bartender',name:'Ren from Kobe',pos:V(X,1.41,-.79)};
 const focus=V(X,1.46,-1.287),service=V(),neck=V(),sourceCamera=new T.Quaternion();
 const wide=new T.Quaternion(),from=V();
 const prior=api.storage.getItem(key);
 let round=max(0,parseInt(prior,10)||0)%lines.length;
 let jaw=0,gaze=0,polish=0,close=0,age=Infinity,served=prior!=null,previous=false,steer=false;
 // The glass in Ren’s call is still at the bar when you come back.
 let welcome=served,pending=false;
 let melted=served&&api.has('ren-call')&&!api.storage.getItem('km.chiefs.refill');
 function order(){
   if(age<3.46||pending||steer&&api.speaking)return;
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
 function update(dt,t,input){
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
   subtitle.classList.toggle('pouring',close>.01);
   const meet=a(2.22,3.71);
   if(close){
     wide.copy(camera.quaternion);
     service.set(-2.816+.047*meet,1.551+.062*meet,.102-.712*meet);
     camera.position.lerp(service,close).lerp(from,1-a(0,.64));
     focus.set(X+.038*meet,1.46+.111*meet-.193*a(.81,1.26)*(1-a(2.1,2.79)),-1.287-.157*meet);
     camera.lookAt(focus);
     camera.quaternion.slerp(wide,1-close).slerp(sourceCamera,1-a(0,.64))
   }
   // Keep the glass and the neck in the same sharp plane. Focus follows
   // Ren back to the far side of the counter while he sets the bottle down.
   scene.userData.focusAmount=close*.811;
   scene.userData.focusDepth=1.391-.412*meet;
   if(before<1.002&&age>=1.002)api.foley('pour',.78);
   if(before<2.314&&age>=2.314)api.foley('wood',.24);
   if(before<3.13&&age>=3.13){
     if(melted){api.storage.setItem('km.chiefs.refill','1');melted=false}
     served=pending=true;api.foley('glass',.67)
   }
   // The glass arrives on cue even if the greeting took a moment to load.
   if(pending&&(!api.audible||!api.speaking)){pending=false;showLine()}
   if(!api.speaking||gone)subtitle.hidden=true;

   const lean=a(.091,.531)*(1-a(2.99,3.52));
   const tilt=a(.634,1.052)*(1-a(1.922,2.154));
   const lift=a(.366,.976)*(1-a(2.041,2.436));
   const slide=clamp((age-2.533)/.639),ease=1-(1-slide)**2;
   const look=atan2(camera.position.x-X,max(.12,camera.position.z-Z));
   const speech=api.mouth('Ren');
   jaw+=(speech-jaw)*(1-Math.exp(-dt*(speech>jaw?38:18)));
   gaze+=(look-gaze)*(1-Math.exp(-dt*8));
   actor.update(dt,t,0);head.talk(jaw);
   const resting=meet*close;
   const aside=resting*sin(PI*a(4.1,5.55));
   body.rotation.x-=.164*lean+.105*sin(slide*PI)+.113*resting;
   body.rotation.z+=.054*resting-.026*aside;
   if(resting>.001){
     hold(1,X-.242,counter+.072,-1.246,resting);
     hold(-1,X+.199,counter+.073,-1.206,resting)
   }
   head.rotation.x=-.026-.269*lean-.111*sin(PI*a(3.14,3.75));
   head.rotation.y=gaze*.89*(1-lean)-.16*tilt-.143*aside;
   if(!api.reduced){
     head.rotation.x-=.091*sin(Math.PI*a(3.22,3.87))+.053*jaw;
     head.rotation.z+=.089*tilt-.087*resting+.057*sin(Math.PI*a(3.49,5.77))
   }
   const dry=!busy&&age>11&&player.distanceTo(target.pos)>2.52&&!api.reduced;
   polish+=(Number(dry)-polish)*(1-Math.exp(-dt*6.1));
   const wipe=sin(6*t)*polish;
   spare.position.set(-2.706-.365*polish,counter+.146*polish,-1.238);
   spare.rotation.z=.32*wipe;
   if(polish>.001&&!busy){
     head.rotation.x-=.17*polish;
     hold(1,spare.position.x-.058,spare.position.y+.037,spare.position.z,polish);
     hold(-1,spare.position.x+.079,spare.position.y+.111-.032*wipe,spare.position.z,polish)
   }
   const angle=2.094*tilt;
   bottle.rotation.z=-angle;
   bottle.position.set(-3.648+.524*lift-.203*sin(angle),counter+.152+.354*lift,-1.239+.031*lift);
   hold(1,bottle.position.x-.051,bottle.position.y,bottle.position.z,a(.015,.391)*(1-a(2.41,2.953)));
   const fillRatio=busy?a(1.002,2.034):served?1:0;
   const z=busy?bar+(edge-bar)*ease:served?edge:bar;
   tumbler.position.set(X,counter,z);
   let amount=fillRatio;
   if(previous&&age<.493){
     pad.visible=false;
     const u=a(0,.32);amount=1;
     tumbler.position.set(X,counter+.14*sin(u*PI)-.32*u,edge+.302*u);
     tumbler.scale.setScalar(1-a(.11,.323));
     if(age>.328){amount=0;tumbler.position.set(X,counter,bar);tumbler.scale.setScalar(a(.329,.493))}
   }else{tumbler.scale.setScalar(1);pad.visible=true}
   const top=.022+.109*amount;
   drink.scale.y=.002+.109*amount;drink.position.y=.02+drink.scale.y/2;
   skinTop.visible=drink.visible=amount>.005;skinTop.position.y=top;
   cube.visible=!melted||age<3.13&&age>.328;
   cube.position.y=.073+.052*amount;cube.rotation.set(.197,.391+.224*amount,.129+.158*sin(slide*PI));
   hold(-1,-3.084,1.169,min(-1.091,z-.115),a(.062,.533)*(1-a(2.624,3.108)));
   neck.set(0,.201,0).applyQuaternion(bottle.quaternion).add(bottle.position);
   const flow=a(.918,1.004)*(1-a(1.94,2.041));
   stream.visible=flow>.002;
   if(stream.visible){
     const h=neck.y-(counter+top);
     stream.position.set(neck.x,neck.y-h*.5,neck.z);stream.scale.set(flow,h,flow)
   }
 }
 return {target,order,update,get busy(){return age<3.46||pending||steer&&api.speaking},get served(){return served},
   reset(){age=Infinity;close=0;steer=pending=false;subtitle.hidden=true;subtitle.classList.remove('pouring')},
   dispose(){subtitle.remove()}}
}
