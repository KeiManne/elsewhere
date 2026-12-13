// The pier's lost-and-found. Both prizes work on the three carnival stars,
// and the rest of the street stays ordinary scenery.
const {PI,sin,cos,max,min,abs,hypot}=Math;
export function streetKit(T,scene,camera,api,hero,p,cutaway){
 const V=(...a)=>new T.Vector3(...a),group=new T.Group();scene.add(group);
 const gold=0xffbf36,cream=0xfff6c3,aqua=0x53eee1,blue=0x1395bc,pink=0xff5680,ink=0x30182c;
 const candy=new T.MeshPhongMaterial({shininess:44,specular:0xffdfc2,emissive:0x150a0c});
 const glow=new T.MeshBasicMaterial({toneMapped:false});
 candy.onBeforeCompile=glow.onBeforeCompile=cutaway;
 const ball=new T.SphereGeometry(1,16,12),ring=new T.TorusGeometry(1,.179,7,24),cube=new T.BoxGeometry();
 const d=new T.Object3D(),colour=new T.Color();
 function draw(root,material=candy){
   const batches=new Map();
   function part(shape,c,x,y,z,w,h,l,rx=0,ry=0,rz=0){
     d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(rx,ry,rz);d.updateMatrix();
     if(!batches.has(shape))batches.set(shape,[]);
     batches.get(shape).push([c,d.matrix.clone()])
   }
   function finish(){
     for(const [shape,parts] of batches){
       const mesh=new T.InstancedMesh(shape,material,parts.length);
       parts.forEach(([c,m],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colour.set(c))});
       root.add(mesh)
     }
   }
   return {part,finish}
 }
 function prize(soap){
   const model=new T.Group(),{part:add,finish}=draw(model);
   if(soap){
     // Blue puffer fish with a hollow bubble wand in its mouth.
     add(ball,blue,0,.024,.025,.134,.155,.213);
     add(ball,cream,0,-.023,.016,.139,.112,.187);
     add(ball,aqua,0,.075,.005,.152,.131,.211);
     add(ring,gold,0,.07,-.213,.095,.095,.121);
     add(ball,ink,0,.07,-.179,.07,.066,.015);
     add(ball,blue,0,-.112,.052,.064,.139,.067,-.24);
     for(const side of [-1,1]){
       add(ball,aqua,0,.076+side*.046,.248,.032,.052,.082,-side*.49);
       add(ball,blue,side*.144,.042,.063,.057,.033,.1,-.41);
       add(ball,cream,side*.122,.128,-.081,.05,.054,.05);
       add(ball,ink,side*.155,.129,-.104,.022,.029,.024);
       add(ball,cream,side*.168,.14,-.115,.007,.009,.008);
       for(let j=0;j<3;j++)add(ball,cream,side*.125,.143-j*.009,.009+j*.043,.014,.015,.016)
     }
     add(ball,gold,0,.192,.046,.039,.06,.098,-.32)
   }else{
     // A concertina party horn with a daisy at the end.
     add(ball,pink,0,-.093,.104,.065,.14,.07,-.33);
     for(let i=0;i<7;i++)add(ball,[pink,gold,cream][i%3],0,.064,.146-i*.053,.091+i*.008,.091+i*.008,.066);
     add(ring,aqua,0,.064,-.168,.131,.131,.146);
     for(let j=0;j<9;j++){
       const a=j*PI*2/9;
       add(ball,j%2?pink:gold,.131*sin(a),.064+.131*cos(a),-.2,.049,.09,.033,0,0,-a)
     }
     add(ball,ink,0,.064,-.22,.088,.088,.019);
     add(ring,cream,0,.064,-.229,.08,.08,.083);
     for(let j=0;j<5;j++)add(cube,[pink,aqua,gold][j%3],sin(j*5)*.082,.063+cos(j*5)*.081,-.28,.023,.021,.129,.4*cos(j*5),-.37*sin(j*5))
   }
   finish();return model
 }
 const devices=[
   {id:'bubbles',name:'Bubble gun',x:-6.56,z:9.23,icon:'orbit',location:'on the pavement by the Pier 8 sign',verb:'Blow bubbles'},
   {id:'confetti',name:'Confetti blaster',x:-14.47,z:8.51,icon:'ticket',location:'on the pier opposite Soft Serve',verb:'Throw confetti'}
 ];
 const drum=new T.CylinderGeometry(1,1,1,24);
 const limb=hero.limbs.find(l=>l.s===1);
 for(const [i,toy] of devices.entries()){
   const stand=new T.Group(),model=prize(!i),c=i?pink:aqua;
   group.add(stand);stand.position.set(toy.x,i?.064:.049,toy.z);stand.add(model);
   // Match the enamel and warm bulbs on the adjacent carnival stalls.
   const {part,finish}=draw(stand);
   part(drum,ink,0,.035,0,.32,.07,.32);
   part(drum,gold,0,.082,0,.29,.04,.29);
   part(drum,i?0x8f2148:0x136176,0,.383,0,.197,.58,.197);
   part(drum,ink,0,.672,0,.34,.091,.34);
   part(drum,cream,0,.725,0,.313,.026,.313);
   for(let j=0;j<12;j++){
     const a=j*PI/6;
     part(cube,c,.19*cos(a),.38,.19*sin(a),.022,.55,.023,0,-a);
   }
   finish();
   const bulbs=draw(stand,glow);
   for(let j=0;j<18;j++){
     const a=j*PI/9;
     bulbs.part(ball,j%2?cream:gold,.344*cos(a),.68,.344*sin(a),.022,.022,.022)
   }
   bulbs.finish();
   const held=model.clone();held.visible=false;limb.elbow.add(held);
   Object.assign(toy,{stand,model,held});
   model.scale.setScalar(1.5);model.position.y=1.07
 }
 // Bright rotating rosettes face the player. Each has a gold reverse side.
 const stars=[[-7.85,.81],[-15.11,.44],[-21.12,10.72]].map(([x,z],i)=>{
   const face=new T.Group(),spinner=new T.Group();face.add(spinner);group.add(face);
   face.position.set(x,2.79,z);
   const {part,finish}=draw(spinner,glow);
   for(let j=0;j<10;j++){
     const a=j*PI/5;
     part(cube,j%2?gold:cream,.475*sin(a),.475*cos(a),-.032,.078,.144,.083,0,0,-a)
   }
   part(ring,ink,0,0,0,.428,.428,.4);part(ring,i===1?aqua:pink,0,0,.02,.395,.395,.403);
   part(ball,ink,0,0,0,.372,.372,.08);
   for(let j=0;j<5;j++){
     const a=j*.4*PI;
     part(ball,gold,.145*sin(a),.145*cos(a),.072,.112,.19,.038,0,0,-a)
   }
   part(ball,gold,0,0,.079,.189,.192,.05);
   for(const s of [-1,1])part(ball,ink,s*.063,.026,.14,.017,.038,.019);
   finish();
   return {face,spinner,id:'pier-star-'+i,lit:false,pop:0}
 });
 const soapMaterial=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying vec3 N;varying float rim;
   void main(){
      vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
      N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
      rim=1.-max(0.,dot(N,normalize(-p.xyz)));gl_Position=projectionMatrix*p;
   }`,
   fragmentShader:`varying vec3 N;varying float rim;
   void main(){
      float shine=smoothstep(.965,.999,dot(N,normalize(vec3(-.41,.55,.73))));
      vec3 tint=.72+.28*cos(6.*N.y+rim*4.+vec3(0.,3.,5.));
      gl_FragColor=vec4(tint+shine,.12+.81*rim+shine);
   }`
 });
 const soap=new T.InstancedMesh(new T.SphereGeometry(1,12,10),soapMaterial,44);
 const paper=new T.InstancedMesh(new T.PlaneGeometry(.086,.159),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}),116);
 for(let i=0;i<paper.count;i++)paper.setColorAt(i,colour.set([aqua,pink,cream,gold,0xff763c][i%5]));
 for(const mesh of [soap,paper]){mesh.frustumCulled=false;mesh.count=0;group.add(mesh)}
 const particles=Array.from({length:160},()=>({life:0,pos:V(),velocity:V()}));
 const screen=V(),dir=V(),start=V(),end=V(),flight=V(),q=new T.Quaternion();
 let selected=null,near=null,focus=null,burst=null,recoil=0,active=false,live=false;
 const count=()=>stars.filter(s=>api.has(s.id)).length;
 function equip(id){
   const toy=devices.find(d=>d.id===id);
   if(!toy)return false;
   if(!api.has(id))api.route(toy.name);
   else{
     selected=selected===toy?null:toy;
     api.note(selected?selected.name+' ready. '+(count()===3?'The parade is on.':'Look for the three stars on Pier 8.'):'Back in the pack.',2.4)
   }
   return true
 }
 function items(){
   return devices.map(t=>{
     const found=api.has(t.id);
     return {id:t.id,icon:t.icon,name:t.name,model:t.model,active:t===selected,
       action:!found?'Mark on map':selected===t?'Put away':'Equip',
       description:!found?'Find the '+t.name.toLowerCase()+' '+t.location+'.':
         (api.mobile()?'Tap the view':'Press X')+' to play. '+(count()===3?'All three stars are lit. Both toys now make bubbles and confetti.':'Light up the three stars on Pier 8. You’ve lit '+count()+' so far.')}
   })
 }
 function scatter(pos,bubbles,n,power){
   live=true;
   let left=api.reduced?min(n,6):n;
   for(const f of particles){
     if(f.life>0)continue;
     const a=left*2.376,b=power*(.69+.54*sin(left*16.77));
     f.life=f.total=(bubbles?1.21:1.03)*(.93+.23*sin(left*6.91))*(api.reduced?.41:1);
     f.pos.copy(pos);f.bubble=bubbles;
     f.velocity.set(b*cos(a),bubbles?.73+.46*cos(a*2):power*(.71+.37*sin(left*2.83)),b*sin(a));
     if(!--left)break
   }
 }
 function play(){
   if(!active||!selected||burst)return;
   const bubbles=selected===devices[0];
   selected.held.updateWorldMatrix(true,false);
   start.set(0,.065,-.252).applyMatrix4(selected.held.matrixWorld);
   if(focus)end.copy(focus.face.position);
   else{
     camera.getWorldDirection(dir);dir.y=.18;
     end.copy(start).addScaledVector(dir,3.94)
   }
   recoil=.35;burst={age:0,time:api.reduced?.11:min(.65,.24+.035*end.distanceTo(start)),target:focus,bubbles};
   api.beep(bubbles?558:870,.083)
 }
 function use(){
   if(!active)return;
   if(near&&!api.has(near.id)){
     selected=near;near.stand.visible=false;near=null;
     api.discover(selected.id,selected.name+'! '+(api.mobile()?'Tap the view':'Press X')+(count()===3?' to start the parade.':' to light the three stars on Pier 8.'));
     scatter(selected.stand.position,false,26,3.1);
   }else play()
 }
 function cycle(){
   if(!active)return;
   const available=devices.filter(t=>api.has(t.id));
   if(!available.length)return;
   const next=available[available.indexOf(selected)+1]||selected;
   equip(next.id)
 }
 function update(dt,t,open){
   active=open;focus=near=null;recoil=max(0,recoil-dt);
   const time=api.reduced?0:t;
   for(const device of devices){
     const {stand,model,held}=device;
     stand.visible=!api.has(device.id);
     if(stand.visible){
       model.scale.setScalar(1.5);
       model.rotation.set(.09,-2.26+.42*sin(time*1.33),.13);
       model.position.y=1.07+.022*sin(time*2.8);
       const range=hypot(p.x-device.x,p.z-device.z);
       if(active&&range<2.32){
         near=device;
         if(camera.aspect<.78){
           // Leave room for the whole prize in a narrow side view.
           const f=min(1,2.32-range);
           model.scale.setScalar(1.5-f*.25)
         }
       }
     }
     held.visible=active&&device===selected;
     if(held.visible){
       const flex=api.reduced?0:sin(PI*recoil/.35);
       limb.arm.rotation.x=.31+.14*flex;limb.arm.rotation.z=.19;
       limb.elbow.rotation.x=1.15+.07*flex;
       limb.elbow.getWorldQuaternion(q);held.quaternion.copy(q.invert()).multiply(camera.quaternion);
       held.rotateX(.26+flex*.17);
       held.position.set(0,-.327,-.006).sub(dir.set(0,-.089,device===devices[0]?.052:.103).applyQuaternion(held.quaternion))
     }
   }
   let best=2;
   for(const star of stars){
     const {face,spinner}=star;
     face.visible=hypot(p.x-face.position.x,p.z-face.position.z)<47;
     if(!face.visible)continue;
     if(!star.lit&&api.has(star.id)){
       star.lit=true;
       const accent=spinner.children.find(o=>o.geometry===ring);
       accent.setColorAt(1,colour.set(gold));accent.instanceColor.needsUpdate=true
     }
     face.quaternion.copy(camera.quaternion);
     star.pop=max(0,star.pop-dt);
     const pulse=star.pop&&!api.reduced?sin(star.pop/.6*PI):0;
     spinner.rotation.z=star.pop&&!api.reduced?PI*2*(star.pop/.6)**2:.053*sin(time+face.position.z);
     face.position.y=2.79+.113*sin(time*1.6+face.position.x);
     face.scale.setScalar((star.lit?.69:1)+pulse*.3);
     if(!active||!selected||star.lit||p.x>-.8||p.distanceTo(face.position)>14.9)continue;
     screen.copy(face.position).project(camera);
     if(abs(screen.x)>.94||abs(screen.y)>.86||abs(screen.z)>1)continue;
     const score=abs(screen.x)+abs(screen.y)*.33;
     if(score<best){focus=star;best=score}
   }
   if(focus)focus.face.scale.multiplyScalar(1.25+.074*sin(time*6));
   if(!open){suspend();return}
   if(burst){
     const b=burst;b.age+=dt;
     const k=min(1,b.age/b.time);
     flight.lerpVectors(start,end,k);flight.y+=sin(k*PI)*.43;
     if(!api.reduced)scatter(flight,b.bubbles,b.bubbles?1:3,.52);
     if(k>=1){
       scatter(end,b.bubbles,b.bubbles?19:52,2.36);
       if(b.target&&!api.has(b.target.id)){
         b.target.pop=.6;
         const n=count()+1;
         api.discover(b.target.id,n===3?'All three stars are lit. Both toys now make bubbles and confetti.':n+' of 3 stars lit. Look along the pier for the next one.');
         if(n===3)for(const star of stars)scatter(star.face.position,false,23,3.31);
       }else{
         if(count()===3)scatter(end,!b.bubbles,b.bubbles?50:25,3.04);
         api.beep(b.bubbles?839:492,.068)
       }
       burst=null
     }
   }
   if(!live)return;
   soap.count=paper.count=0;
   for(const [i,f] of particles.entries()){
     if(f.life<=0)continue;
     f.life=max(0,f.life-dt);
     const mesh=f.bubble?soap:paper,k=f.life/f.total;
     f.velocity.y+=dt*(f.bubble?.16:-6.1);
     f.pos.addScaledVector(f.velocity,dt);f.pos.y=max(.052,f.pos.y);
     d.position.copy(f.pos);d.rotation.set(i+f.life*5.7,f.life*7,i*.31+f.life*4.1);
     d.scale.setScalar((f.bubble?.095+.105*abs(sin(i)):1)*min(1,k*4));d.updateMatrix();
     if(mesh.count<mesh.instanceMatrix.count)mesh.setMatrixAt(mesh.count++,d.matrix)
   }
   if(soap.count)soap.instanceMatrix.needsUpdate=true;
   if(paper.count)paper.instanceMatrix.needsUpdate=true;
   live=!!(soap.count||paper.count)
 }
 function suspend(){
   if(!active&&!burst&&!soap.count&&!paper.count)return;
   active=live=false;near=focus=burst=null;soap.count=paper.count=0;
   for(const toy of devices)toy.held.visible=false;
   for(const f of particles)f.life=0
 }
 return {update,use,play,cycle,items,equip,suspend,putAway(){selected=null;for(const toy of devices)toy.held.visible=false},
   points:()=>devices.filter(t=>!api.has(t.id)).map(({x,z,name,icon})=>({x,z,name,icon})),
   get near(){return near&&'Pick up '+near.name.toLowerCase()},
   get label(){return active&&selected?(focus?'Light star · '+count()+'/3':selected.verb):''},
   get selected(){return selected}}
}
