import {cityHero} from './cityHero.js';
import {castMap} from './portFaces.js';
import faces from './surfaces/nami.webp';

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
 const actor=cityHero(T,api.reduced,{local:'ren',face:15,cast:castMap(T,faces),skin:0xc48b64,hair:0x1a1415,style:'part',fit:'suit',top:0x29202b,trim:0x5e2025,jean:0x241e25});
 const {body,head,root,limbs}=actor;
 const X=-3.119,Z=-1.686,counter=1.076,bar=-1.208,edge=-.465;
 const V=(...p)=>new T.Vector3(...p);
 root.position.set(X,0,Z);root.rotation.y=PI;scene.add(root);
 const soft=new T.HemisphereLight(0xffebce,0x854e47,.55);
 const paper=new T.PointLight(0xffdfb6,2.46,3.47),fill=new T.PointLight(0x98caff,1.36,2.21);
 paper.position.set(-3.83,2.163,-.846);fill.position.set(-2.369,1.98,-2.176);scene.add(soft,paper,fill);
 const group=()=>{const o=new T.Group();scene.add(o);return o};
 const metal=new T.MeshPhongMaterial({color:0xc4964c,shininess:76,specular:0xffc879});
 const glass=new T.MeshPhongMaterial({color:0xf7d59c,transparent:true,opacity:.086,depthWrite:false,shininess:99,specular:0xffedce});
 const rim=new T.MeshBasicMaterial({color:0xffda92,transparent:true,opacity:.26,depthWrite:false});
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
 for(const mat of [glass,ice,brown])mat.userData.finish='glass';
 whiskey.userData.finish='malt';
 mesh(bottle,bottleForm,brown);
 const band=mesh(bottle,new T.CylinderGeometry(.0688,.0688,.127,32,1,true),new T.MeshPhongMaterial({map:skin,shininess:12}),0,-.065);
 band.rotation.y=PI;
 cyl(bottle,.023,.062,.148,metal);ring(bottle,.024,.198,.003,metal);
 const tumbler=group();
 cyl(tumbler,.073,.018,.01,glass);
 mesh(tumbler,new T.CylinderGeometry(.077,.072,.166,32,1,true),glass,0,.092);
 ring(tumbler,.076,.175,.0026,rim);ring(tumbler,.072,.017,.0034,rim);
 const drink=cyl(tumbler,.070,1,0,whiskey);
 const skinTop=cyl(tumbler,.069,.001,.031,new T.MeshPhongMaterial({color:0x7c3804,emissive:0x331201,shininess:146}));
 ring(skinTop,.0695,0,.0017,rim);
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
 const pad=shadow(tumbler,0,.002,0,.312,.239);
 const palms=[shadow(scene,X+.199,counter+.002,-1.133,.18,.269),shadow(scene,X-.242,counter+.002,-1.178,.18,.269)];
 // A second water glass turns inside a folded cloth. When a customer
 // approaches the bar Ren sets it down before taking their order.
 const spare=group();
 mesh(spare,new T.CylinderGeometry(.062,.054,.15,24,1,true),glass,0,.075);
 ring(spare,.062,.15,.003,rim);cyl(spare,.054,.009,.005,glass);
 // Fold the towel over the lip and into the spare glass.
 const linen=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const cloth=new T.PlaneGeometry(1,1,22,22),folds=cloth.attributes.position;
 const weave=[];
 for(let i=0;i<folds.count;i++){
   const across=folds.getX(i),over=folds.getY(i)+.5,pleat=cos(23*across+sin(5*over));
   const r=.061+.013*Math.tanh(17*(over-.49))+.006*pleat;
   folds.setXYZ(i,r*sin(1.87*across),.171-.137*Math.abs(2*over-1)**1.22+.012*across+.008*pleat,r*cos(1.87*across));
   const tone=Math.abs(across)>.39&&Math.abs(across)<.45?.17:.65+.13*pleat;
   weave.push(tone,.86*tone,.72*tone)
 }
 cloth.setAttribute('color',new T.Float32BufferAttribute(weave,3));cloth.computeVertexNormals();
 const towel=mesh(spare,cloth,linen);
 const stream=mesh(scene,new T.CylinderGeometry(.006,.0036,1,12),new T.MeshPhongMaterial({color:0xb4530e,emissive:0x4c1602,transparent:true,opacity:.88,shininess:62}));
 // The two arms share a fixed-length shoulder and elbow solve. Coordinates
 // for each palm come from the actual bottle and from the back of the glass.
 const q=new T.Quaternion(),hand=new T.Quaternion(),down=V(0,-1,0),v=V(),pole=V(),forearm=V();
 const level=new T.Quaternion().setFromAxisAngle(V(1,0,0),PI/2),axis=V(0,0,1);
 // A rolled wrist puts the palm flat on the wood or against the glass.
 // Solve for the wrist, then rotate the palm in the forearm's frame.
 function hold(side,x,y,z,weight,roll,curl){
   const i=side>0?1:0,{arm,elbow,wrist,fingers}=limbs[i];
   // Lift off the wood before turning the palm. Blending the joint
   // rotations directly takes the short path through the counter.
   const sit=1-weight;
   x=x*weight+palms[i].position.x*sit;
   y=y*weight+(counter+.026)*sit+.078*sin(PI*weight);
   z=z*weight+palms[i].position.z*sit-.079*sit;
   roll=roll*weight+side*PI/2*sit;
   palms[i].material.opacity=.66*sit*sit;
   v.set(X-x,y,Z-z).sub(body.position).applyQuaternion(q.copy(body.quaternion).invert()).divide(body.scale).sub(arm.position);
   const d=min(.566,max(.04,v.length())),along=(.297**2-.27**2+d*d)/(2*d);
   v.normalize();pole.set(side*.49,-.83,.56).addScaledVector(v,-pole.dot(v)).normalize();
   pole.multiplyScalar(sqrt(max(0,.297**2-along**2))).addScaledVector(v,along);
   forearm.copy(v).multiplyScalar(d).sub(pole).normalize();
   arm.quaternion.setFromUnitVectors(down,pole.normalize());
   hand.setFromUnitVectors(down,forearm);
   elbow.quaternion.copy(arm.quaternion).invert().multiply(hand);
   q.copy(body.quaternion).multiply(hand).invert();
   wrist.quaternion.copy(q).multiply(hand.setFromAxisAngle(axis,roll)).multiply(level);
   fingers.rotation.z=-side*(curl*weight+.104*sit)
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
 let jaw=0,gaze=0,glance=0,brow=0,leanIn=0,polish=0,close=0,age=Infinity,served=prior!=null,previous=false,steer=false;
 // The glass in Ren’s call is still at the bar when you come back.
 let welcome=served,pending=false;
 let melted=served&&api.has('ren-call')&&!api.storage.getItem('km.chiefs.refill');
 const serving=()=>age<3.46||pending||api.speaker==='Ren';
 function order(){
   if(serving())return;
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
   const meet=a(2.983,3.749),approach=a(3.192,3.928),pour=a(.63,1.19)*(1-a(2.11,2.66));
   const follow=a(2.28,2.874)*(1-meet);
   if(close){
     wide.copy(camera.quaternion);
     service.set(X+.113-.078*follow+.151*approach,1.551+.05*meet-.129*follow,-.071+.358*follow-.392*approach);
     camera.position.lerp(service,close).lerp(from,1-a(0,.64));
     focus.set(X+.029*meet,1.477+.077*meet-.147*pour-.362*follow,-1.258-.186*meet+.724*follow);
     camera.lookAt(focus);
     camera.quaternion.slerp(wide,1-close).slerp(sourceCamera,1-a(0,.64))
   }
   // Keep the glass and the neck in the same sharp plane. Focus follows
   // Ren back to the far side of the counter while he sets the bottle down.
   scene.userData.focusAmount=close*.811;
   scene.userData.focusDepth=1.247-.198*approach-.51*follow;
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
   const slide=clamp((age-2.533)/.639),ease=1-(1-slide)**2;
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
   brow+=((.71*jaw+.42*thinking)-brow)*(1-Math.exp(-dt*11));
   leanIn+=(((quote||pending)&&!gone?1:0)-leanIn)*(1-Math.exp(-dt*5));
   actor.update(dt,t,0);head.talk(jaw,brow,glance);
   const resting=api.reduced?0:leanIn;
   const aside=resting*thinking;
   body.rotation.x-=.164*lean+.105*sin(slide*PI)+.113*resting;
   body.rotation.z+=.054*resting-.026*aside;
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
   towel.rotation.z=-1.48*(1-polish);
   towel.position.set(.086*(1-polish),.058*(1-polish),0);
   const wiping=polish>.001&&!busy;
   if(wiping){
     head.rotation.x-=.17*polish;
     hold(1,spare.position.x-.058,spare.position.y+.037,spare.position.z,polish,0,.83);
     hold(-1,spare.position.x+.079,spare.position.y+.111-.032*wipe,spare.position.z,polish,0,.87)
   }
   const angle=2.094*tilt;
   bottle.rotation.z=-angle;
   bottle.position.set(-3.648+.524*lift-.203*sin(angle),counter+.152+.354*lift,-1.239+.031*lift);
   if(!wiping)hold(1,bottle.position.x-.082*cos(angle),bottle.position.y+.082*sin(angle),bottle.position.z-.065,a(.015,.391)*(1-a(2.41,2.953)),angle,.89);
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
   // Ice lags the slide, rocks against the near wall and settles.
   const since=max(0,age-2.54);
   const rock=since<1.9&&!api.reduced?sin(since*13.3)*Math.exp(-2.47*since):0;
   cube.position.set(.004,.069+.047*amount+.011*rock,-.026*rock);
   cube.rotation.set(.197-.303*rock,.391+.224*amount,.129+.105*rock);
   skinTop.rotation.x=.092*rock;
   drink.rotation.x=.087*rock;
   if(!wiping)hold(-1,X+.092-.06*slide,1.167,min(-1.16,z-.06),a(.062,.533)*(1-a(2.579,2.869)),0,.951);
   neck.set(0,.201,0).applyQuaternion(bottle.quaternion).add(bottle.position);
   const flow=a(.918,1.004)*(1-a(1.94,2.041));
   stream.visible=flow>.002;
   if(stream.visible){
     const h=neck.y-(counter+top);
     stream.position.set(neck.x,neck.y-h*.5,neck.z);stream.scale.set(flow,h,flow)
   }
 }
 return {target,order,update,get busy(){return serving()},get served(){return served},
   reset(){age=Infinity;close=0;steer=pending=false;subtitle.hidden=true;subtitle.classList.remove('pouring')},
   dispose(){subtitle.remove()}}
}
