import {passage,blockedWalk} from './passage.js';
import {mountKeepsake} from './keepsakeProp.js';
import {printCopy} from './afterglow.js';
import {coffee,receiptKey} from './encounters.js';
import {takeaway} from './takeaway.js';
import {liftEye} from './volgaLift.js';
import {lookout,obstruction,lookoutView} from './lifeguard.js';
import {beach,sampleRoad} from './roadBed.js';
import {footpath,liftDoor,shopDoor} from './footpath.js';
import {setback} from './clubDoor.js';
import {lens} from './graphics.js';
import {castMap} from './portFaces.js';
import faces from './surfaces/nami.webp';
import {waterBus} from './waterBus.js';
import {ferryGuest,landing} from './ferry.js';
import {streetActions} from './streetActions.js';
import {slots} from './weaponWheel.js';
import {southPass} from './portHills.js';
import {passingTraffic} from './portGlazing.js';
import {sceneLight,linkStreet} from './cityLight.js';
import {cityFoot} from './cityFoot.js';
import {driveContact,resetContact} from './roadContact.js';
import {driveView} from './driveView.js';
import {streetProps} from './streetProps.js';
import {philChase} from './philChase.js';
import {gymDoor} from './portArchitecture.js';
import {cityHUD} from './cityHUD.js';
import {promenade,queue} from './boardwalk.js';
import {market} from './mart.js';
import {lanes} from './lanes.js';
import {carDoor,seated,approach as pathToCar} from './carDoor.js';
import {warnings} from './rightOfWay.js';
import {flock} from './flock.js';
import {resident,walkResidents,alarmStreet,witnessLine,kerbTalk} from './cityPeople.js';
import {nightShift} from './night.js';
import {create} from '../sun/port.js';
import {coast} from './coast.js';
import {trunkMap} from './portPalms.js';
import {cityHero} from './cityHero.js';
import {buildMotorPool,gearbox} from './cars.js';
import {garage,bay,carryCooler} from './garage.js';
import {printReceipt} from './garageReceipt.js';
import {office} from './office.js';
import {fastlaneDoor} from './palms.js';
import {penthouse} from './penthouse.js';
const {PI,sin,cos,min,max,hypot,abs,atan2,exp}=Math;
export function* buildCity(T,scene,camera,api,saved){
 // Cut a soft window around Keith when the shoulder camera passes behind
 // a pedestrian, palm or pole. Leave their shadows and hit tests alone.
 const sight=new T.Vector3(),chaseEye=new T.Vector3();
 function cutaway(shader){
   shader.uniforms.walker={value:sight};
   shader.vertexShader='uniform vec3 walker; varying vec3 gap;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     vec4 aim=viewMatrix*vec4(walker,1.);
     float t=mvPosition.z/min(-.1,aim.z);
     gap=walker.y>0. && aim.z<-.1 && aim.z>-5.5 ? vec3(mvPosition.xy-aim.xy*t,t) : vec3(2.);
   `);
   shader.fragmentShader='varying vec3 gap;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     if(gap.z<1.){
       float mask=length(gap.xy*vec2(2.57,.97));
       float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
       if(mask<gap.z*(.85+.31*grain))discard;
     }
   `)
 }
 // Decoding the portraits can overlap the street build on a return
 // from Chiefs. Nothing in town loads from the desert side of the gate.
 const cast=castMap(T,faces);
 const shore=coast(T,scene,cutaway);
 // Hand off resources that aren't reachable by traversing a half-built scene.
 yield {dispose(){shore.shade.dispose();shore.clouds.dispose()}};
 const town=create(T,scene,camera,{promenade:true,coast:shore,foley:api.foley});
 const renderer=yield town;
 const staged=api.arrival?.from==='dunes'||!!api.camp.gymReturn;
 const night=nightShift(T,scene,api.reduced,shore.gloss,cutaway,shore.shade,shore.pools);
 const early=staged&&renderer?linkStreet(T,renderer,scene,camera):[];
 yield;
 const pool=yield* buildMotorPool(T,scene);
 yield;
 const streetHero=cityHero(T,api.reduced);
 let hero=streetHero,chase=null,parked,controls='city';
 const p=new T.Vector3(saved?.x??-5.18,0,saved?.z??12.7);scene.add(hero.root);
 const V=(...a)=>new T.Vector3(...a);
 yield;
 const firstDeck=scene.children.length;
 const pierfront=promenade(T,scene,town.blocked,trunkMap(shore.trees),shore,cutaway,cast);
 yield;
 const altima=pool.cars.at(-1),shop=garage(T,scene);
 // Wood, painted steel and the garage walls share the same sunlight.
 const timber=new T.MeshStandardMaterial({roughness:.82});
 const compactBuild=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const replacedBasics=new Set();
 for(const part of scene.children.slice(firstDeck))part.traverse(o=>{
   if(!o.isInstancedMesh||!o.material.isMeshBasicMaterial||o.material.map)return;
   replacedBasics.add(o.material);
   o.material=timber;
   o.castShadow=!(compactBuild&&o.userData.noMobileShadow);
   o.receiveShadow=true
 });
 for(const m of replacedBasics)m.dispose();
 yield;
 const shuttle=waterBus(T,scene,camera,api,shore,streetHero,p,saved?.berth);
 const ferryView=lookoutView(T,camera,api,shore,shuttle,p);
 yield;
 const road=lanes((x,z,vehicle)=>pierfront.collision(x,z,vehicle)||shop.blocked(x,z)||blockedWalk(x,z,vehicle),pool.cars,pool.traffic);
 const props=streetProps(T,scene,saved?.props,road,shore.gloss,cutaway),motion=api.motion,view=driveView(camera,motion);
 const motor=gearbox(),dash=cityHUD(api);
 let follow=0,cameraSpeed=0,braking=false,drifting=false,bodyRoll=0,crossing=false,wheel=0;
 const floorAt=(x,z)=>pierfront.deck(x,z)?.033:x< -22?lookout(x,z):footpath(x,z);
 const feet=cityFoot(floorAt);
 let runCam=0,reverseCam=0,lookDelay=0,shoulderView=0;
 const warn=warnings(api);
 let shoulderStep=0,heelStep=0,lastPass=-1,lastSkid=-10,lastKerb=-10;
 yield;
 const parcel=carryCooler(T,hero);
 const groceries=market(T,scene,camera,api,hero,parcel,cast,town.windows.shopGlass);
 let mart;
 function stockShop(){
   const step=groceries.next();
   if(step.done)mart=step.value
 }
 if(!staged)while(!mart){stockShop();if(!mart)yield}
 const studio=office(T,scene,camera,api,town.office);
 yield;
 const den=penthouse(T,scene,camera,api,hero,parcel,cast);
 const carrying=()=>api.has('parcel')&&!api.has('boss');
 const working=()=>api.has('altima')&&!api.has('parcel');
 const ready=()=>!api.has('altima')&&close===altima&&!car;
 const returning=()=>carrying()&&atShop()&&close===altima&&!car;
 let getaway=0,ride=0,viewAngle=0,viewPitch=0;
 const distTo=q=>hypot(q.x-p.x,q.z-p.z);
 const stepHit={};
 const onBeach=()=>beach(p.x,p.z);
 const atPassage=()=>!car&&!chase&&!getaway&&!carrying()&&distTo(passage)<3.686;
 function southbank(){
   heading=yaw=PI/2;
   api.go('melbourne')
 }
 const atOffice=()=>!car&&!chase&&!getaway&&!carrying()&&distTo(fastlaneDoor)<2.71;
 const atGym=()=>!getaway&&distTo(gymDoor)<3.65;
 const atShop=()=>distTo(shopDoor)<(car&&working()?7:3.73),atRide=()=>distTo(queue)<3.71;
 const atLift=()=>api.has('parcel')&&distTo(liftDoor)<(car?7:3.73);
 let boom=0,tilt=0,slide=0,impact=0,gesture=null,stopping=null;
 const streetSound={pan:0,traffic:0,surf:0,propulsion:0,ferryPan:0};
 function listen(){
   // Weight each moving car by speed and range. Rotate with the listener
   // so turning round on the same pavement also swaps the stereo image.
   const m=camera.matrixWorld.elements,ear=studio.active?camera.position:shuttle.active?shuttle.position:p;
   let power=0,bearing=0;
   for(const other of pool.traffic){
     const x=other.x-ear.x,z=other.z-ear.z,d=x*x+z*z;
     if(d>=1024||other.pace<=0)continue;
     const tyre=(1-d/1024)*min(1,other.pace/12)/(1+d/32);
     bearing+=tyre*(x*m[0]+z*m[2])/Math.sqrt(1+d);power+=tyre
   }
   streetSound.contact=car?.tyres;
   streetSound.pan=bearing/max(.04,power);
   streetSound.traffic=min(1,power)*(studio.active?.22:1);
   const dx=shore.wake.x-ear.x,dz=shore.wake.y-ear.z,distance=hypot(dx,dz);
   streetSound.propulsion=abs(shore.wake.w)*max(0,1-distance/64)**2;
   streetSound.ferryPan=(dx*m[0]+dz*m[2])/max(4,distance);
   streetSound.surf=studio.active?.08:min(1,max(0,(9-ear.x)/32));
   streetSound.nearBand=distTo(jazz)<8||api.has('parcel')&&distTo(liftDoor)<12;
   return streetSound
 }
 const baseLens=()=>lens(camera.aspect);
 yield {dispose(){mart?.dispose();town.dispose?.()}};
 const locals=[
   [-4.06,9.77,'Zia','Hey, are you going to North Pier? My ferry’s in five minutes. Give me a lift and the spare ticket’s yours.'],
   [3.7,1.4,'Ari','See the orange lanterns up the road? Take the red doors and go upstairs to Chiefs. I’m keeping a seat for you.'],
   [-4,-12,'Idris','I’m practising for the harbour league. They’ve asked me to practise further from the harbour.'],
   [-4,-36,'Mira','Keith lives in the southwest corner of the desert. Go past the high dunes and you’ll see his house.'],
   [4,-52,'Noor','I took a towel on my first trip to Alba. Turns out the guide was right about that.'],
   [26,-30,'Sol','A bloke from Minecraft offered to fix my roof. He started by punching a tree.'],
   [34,11,'Jude','I’ve spent an hour looking for my cab. You’d think a yellow car would be easier to spot.'],
   [-20.63,6.9,'Pia','Win the soda run at Afterglow Mart and they’ll let you ride the Pacific Wheel for free.'],
   [-13.96,-3.6,'Luka','Get the three gold cans at Afterglow Mart, then run straight to the wheel. Watch out for the floor polishers.'],
   [-4,23,'Eli','Look for the old Altima at Lucky’s Garage by South Beach. That dent was there when I found it.'],
   [-9.53,5.84,'Nell','We missed the ferry. My dad still wants to wave.'],
   [-10.49,5.84,'Vic','There she goes. Give her a wave.'],
   [4.44,-8.55,'Mae',coffee.first]
 ];
 const residents=[];
 const gulls=flock(T,scene,api,[[-15.72,.033,14.86,-2.7,5],[-16.37,.033,-58.51,Math.PI,3]]);
 function addLocal(i){
   const [x,z,name,text]=locals[i],person=resident(T,scene,x,z,i,api.reduced,cast);
   if(name==='Mae')person.cup=takeaway(T,person,api);
   const surfaces=new Set();
   person.root.traverse(m=>{
     if(!m.isMesh)return;
     m.layers.enable(2);
     const material=m.material;
     if(surfaces.has(material))return;
     surfaces.add(material);
     // Keep the face's grazing light when the shoulder mask is enabled.
     const light=material.onBeforeCompile,key=material.customProgramCacheKey()+'-walker';
     material.customProgramCacheKey=()=>key;
     material.onBeforeCompile=function(shader,renderer){
       light.call(this,shader,renderer);cutaway(shader)
     }
   });
   residents.push(Object.assign(person,{name,text}))
 }
 // South Gate and Integr8 both face the south end of Ocean Drive.
 // Keep Eli and the two nearest stops in view. Stock the shop after the cut.
 const later=[];
 for(let i=0;i<locals.length;i++){
   if(!staged||i<2||i===9)addLocal(i);else later.push(i);
   if(!staged&&i%3===2)yield
 }
 function family(){
   residents.sort((a,b)=>a.index-b.index);
   residents[10].family=residents[11];residents[11].family=residents[10]
 }
 if(!staged)family();
 yield;
 function meetAtPier(){
   const zia=residents[0];
   zia.x=landing.x;zia.z=landing.z;zia.root.position.set(zia.x,0,zia.z)
 }
 if(api.has('pier'))meetAtPier();
 const kitStart=scene.children.length;
 const kit=streetActions(T,scene,camera,api,streetHero,p,road,props,residents,pool.traffic);
 const kitFX=scene.children.slice(kitStart);
 yield;
 const reflection=passingTraffic(T,scene,[streetHero.root,...pool.cars.map(c=>c.root),pool.convoy,pool.beacons],town.windows);
 const light=sceneLight(T,scene,reflection,null,early);
 yield;
 southPass(T,scene);
 const jazz=V(4.83,0,9.19),pier=V(-3.4,0,-59);
 const pin=document.createElement('button');pin.className='pin';pin.innerHTML='<span>'+api.icons.vinyl+' Chiefs</span>';api.markers.append(pin);
 let car=null,close=null,near=null,heading=saved?.yaw??(camera.aspect<.73?-.112:0),look=0,pitch=-.078,yaw=heading,v=0,velocity=0,alt=0,turn=0;
 let fare=!!saved?.fare&&!api.has('pier'),drop=false,board=false,approach=null,chiefs=0,lastLabel='-',game=null;
 if(saved?.cars){
   pool.cars.forEach(({root},i)=>{const [x,z,a]=saved.cars[i];root.position.set(x,0,z);root.rotation.y=a});
   car=pool.cars[saved.seat]||null;
   if(car)car.side=saved.side||car.side
 }
 function arrive(inlet){
   // Carry the lane and forward speed across the skiff-to-car handoff.
   dash.suspend();
   // Leave the full chase boom on the road side of the arch in portrait.
   // Clear the garage pier on the left and Midnight on the right.
   const lane=inlet.lane||0,strip=inlet.ride?max(-1.02,min(1.25,lane)):max(-1.2,min(2.6,lane));
   p.set(strip,0,inlet.z==null?55:53.2);heading=yaw=0;car=inlet.ride?pool.cars[0]:null;
   if(car){
     car.root.position.copy(p);car.root.rotation.y=0;
     velocity=min(21,max(0,Number(inlet.speed)||0))
   }
   boom=0;resetHandling()
 }
 if(api.camp.garage){
   delete api.camp.garage;
   const door=api.has('boss')?null:api.has('parcel')?liftDoor:api.has('altima')?shopDoor:null;
   if(door){
     altima.root.position.set(2.92,0,door.z-3.7);altima.root.rotation.y=0;
     p.set(4.67,0,door.z);heading=yaw=-PI/2
   }else{
     p.set(bay.x+1.14,0,bay.z+3.94);heading=yaw=.173;
     if(!api.has('boss'))api.note('There’s a note on the windscreen. “Please steal this car.”',3.6)
   }
 }else if(api.camp.beach){
   delete api.camp.beach;
   arrive({ride:true,lane:1.25,z:58,speed:8})
 }else if(api.arrival)arrive(api.arrival);
 function resetHandling(){
   resetContact(road);view.reset(velocity);impact=0;
   motor.reset();follow=heading;cameraSpeed=abs(velocity);braking=drifting=false;bodyRoll=tilt=wheel=0;
   runCam=reverseCam=lookDelay=shoulderStep=heelStep=0;feet.reset(yaw)
 }
 resetHandling();
 // Old saves may have been parked half inside a shop.
 if(!road.safe(p.x,p.z,car,heading))rescue(false);
 if(api.camp.jazzReturn){
   delete api.camp.jazzReturn;
   car=null;street(jazz,{x:setback,yaw:PI/2});walkDoor(jazz,true)
 }
 if(api.camp.gymReturn){
   delete api.camp.gymReturn;
   car=null;street(gymDoor,{x:4.98,yaw:api.camp.phil||api.reduced?0:PI/2});
   if(api.camp.phil){
     delete api.camp.phil;
     chase=philChase(T,scene,camera,api,road,p,shore.trees);
     parked=pool.cars.map(c=>({position:c.root.position.clone(),angle:c.root.rotation.y}));
     streetHero.root.visible=false;hero=chase.hero
   }else if(!api.reduced)walkDoor(gymDoor,true)
 }
 const guest=ferryGuest(residents[0],road,api);
 if(api.has('pier'))residents[0].ticket.visible=false;
 if(fare&&car)guest.seat(car,-car.side);
 else if(fare&&saved.guest&&road.safe(...saved.guest)){
   const [x,z]=saved.guest;residents[0].root.position.set(x,0,z)
 }
 pool.start(road,p,car);
 const arrow=document.createElement('div');arrow.className='port-route';arrow.style.cssText='position:absolute;top:29%;left:50%;translate:-50%;background:#170e1ed9;padding:9px 14px;color:#ffe1a4;border-radius:3px;text-align:center';api.hud.append(arrow);arrow.hidden=true;
 const routeStyle=document.createElement('style');
 routeStyle.textContent=`
   @media(max-width:660px),(pointer:coarse){
     #stage[data-place=city] #weapons[data-stowed]{display:none}
     #stage[data-place=city] #special .port-route.driving{top:calc(var(--top) + 202px)!important;max-width:calc(100cqw - 32px);padding:7px 11px}
   }
   @container(max-height:460px){
     #stage[data-place=city] #special .port-route.driving{top:calc(var(--top) + 96px)!important;max-width:38cqw}
   }
 `;
 api.hud.append(routeStyle);
 const needle=document.createElement('span'),mileage=document.createTextNode('');
 needle.style.display='inline-block';needle.textContent='↑';
 function park(chosen){
   // Always pick a street with turning room and avoid parked vehicles.
   const shoulders=road.roadside(p,chosen,pool.parking);
   if(!shoulders.length)return;
   const [x,z,a]=shoulders.find(([x,z])=>pool.cars.every(c=>c===chosen||hypot(c.root.position.x-x,c.root.position.z-z)>4.4))||shoulders[0];
   heading=yaw=a;look=velocity=v=alt=turn=boom=tilt=slide=0;resetHandling();pitch=-.078;
   p.set(x,0,z);
   car=chosen;hero.root.scale.setScalar(1);
   if(car){car.root.position.copy(p);car.root.rotation.y=a}
   if(fare)guest.seat(car,-(car?.side||-1))
 }
 function rescue(announce=true){
   if(shuttle.active){shuttle.command('reset');return}
   if(gesture||stopping||guest.busy||approach||feet.fall)return;
   if(studio.active){studio.home();return}
   if(den.inside){den.home();return}
   if(mart?.inside){mart.home();return}
   if(ride){endRide();return}
   park(car);if(announce)api.note(car?'You’re back on the road.':'You’re back on the pavement.',2)
 }
 function street(door,exit){
   lastLabel='-';boom=0;pitch=-.151;heading=yaw=exit?.yaw??0;look=alt=v=0;
   const first=exit?.x??4.65,z=exit?.z??door.z;
   // Cars stay where the driver stopped. Choose a clear spot on the pavement.
   // At Volga, a long stop can put the rear bumper across the first
   // choice. Walk around it before turning south, clear of the palm.
   if(door===liftDoor)for(let i=0;i<=7;i++){
     const exitZ=z-.32*i;
     if(road.safe(first,exitZ)&&road.safe(first,exitZ+.19)){
       p.set(first,0,exitZ);resetHandling();return
     }
   }
   for(let i=0;i<17;i++){
     const dz=Math.ceil(i/2)*(i%2?.44:-.44);
     for(const x of [first,4.19,4.98,3.54,2.7,1.65,.52,-.73,-2.14]){
       if(road.safe(x,z+dz)){p.set(x,0,z+dz);resetHandling();return}
     }
   }
   park(null)
 }
 function disembark(done,t=0){
   if(done==='leave'){
     // Step out on the walking line. The palms at x=5.32 need room for
     // their trunk and the player's shoulders on the way back to the shop.
     den.leave();street(liftDoor,{x:4.49,yaw:-PI/2});
     if(!api.reduced){walkDoor(liftDoor,true);approach?.(0,t)}
   }
 }
 function retry(){shopping('retry')}
 function shopping(done){
   if(done==='retry'){
     getaway=0;mart.enter();api.note('Time’s up. You can try again from the shop.',3.1);return
   }
   if(!done)return;
   if(done==='escape')getaway=mart.remaining;
   const exit=mart.exitPoint;
   mart.leave();api.clear();street(shopDoor,exit);
   if(!getaway&&api.has('altima')&&!api.has('boss')){
     api.note(carrying()?'Take the Altima north to the Volga.':'You can finish the job at Afterglow Mart.',2.8);return
   }
   heading=yaw=PI/2;
   api.note(getaway?'Run across the street to the Pacific Wheel.':'',2.2)
 }
 function boardRide(){
   if(car){drive(boardRide,queue);return}
   p.set(queue.x,0,queue.z);
   pierfront.board();ride=.001;viewAngle=viewPitch=0;hero.root.visible=false;lastLabel='-';
   api.vehicle('','Drag to look around  ·  E step off');api.prompt('Step off');api.note('Pacific Wheel',2)
 }
 function endRide(){
   ride=0;heading=yaw=-PI/2;look=boom=0;pitch=-.157;resetHandling();lastLabel='-';hero.root.visible=true
 }
 const carNotes=[
   'Take the red coupé up the long straight on Ocean Drive.',
   'The yellow cab turns more tightly than either coupé.',
   'You sit high enough to see over the parked cars.',
   'Look for the green wagon in the sand at South Beach.',
   'The white coupé is the fastest car at South Beach.',
   'The Cabrillo is a touch quicker than the red coupé outside the bar.',
   'The grey Ranger turns a little more slowly than the cab.',
   'The navy coupé is parked outside Integr8 MMA. Phil usually walks.'
 ];
 function items(){
   const slip=api.storage.getItem('km.volga.receipt')?[{id:'invoice',name:'Garage receipt',icon:'ticket',description:'Eli’s bill for the dent in the Altima. Boris owes him $360.',action:'Read receipt'}]:[];
   const last=api.storage.getItem('km.volga.napkin');
   const callSaved=api.storage.getItem('km.volga.call');
   if(last)slip.push({id:'napkin',name:'Volga napkin',icon:'ticket',description:'The croupier wrote “'+last+'” on the corner. You called '+(callSaved==='black'?'black':callSaved==='zero'?'zero':'red')+'.'});
   if(api.storage.getItem(receiptKey))slip.push({id:'martCopy',name:'Afterglow receipt',icon:'ticket',description:'The clerk kept the original. This one’s yours.',action:'Read receipt'});
   if(studio.active){
     const actions=[{id:'landing',name:'Fastlane',icon:'city',description:'Return to the stairs at the front of the office.',action:'Find stairs'}];
     if(studio.film)actions.unshift({id:'showreel',name:'Kev’s cut',icon:'ticket',description:studio.film,action:'Play on the wall'});
     return actions
   }
   if(den.inside)return [{id:'down',name:'The Volga',icon:'city',description:'Take the lift down to Ocean Drive.',action:'Take lift'},...slip];
   if(mart?.inside){
     if(mart.below)return [{id:'leave',name:'Afterglow Mart',icon:'shop',description:'Head back up the stairs to the shop.',action:'Go upstairs'},...slip];
     const items=[{id:'leave',name:'Afterglow Mart',icon:'shop',description:mart.playing?'Stop the clock and head back outside.':'Step outside onto the waterfront.',action:'Leave shop'}];
     if(!mart.playing)items.push({id:'soda',name:'The Soda Job',icon:'wheel',description:'Grab three gold cans and reach the Pacific Wheel in 35 seconds.',action:'Play'});
     return items.concat(slip)
   }
   if(shuttle.active)return [{id:'land',name:shuttle.destination,icon:'ticket',description:'Step off at the next stop.',action:'Skip crossing'}];
   if(ride)return [{id:'step',name:'Pacific Wheel',icon:'wheel',description:'Return to the queue at Pier 8.',action:'Step off'}];
   return [
     ...(api.has('boss')?[{id:'mini',name:'Mini cooler',model:parcel.box,icon:'stash',description:'Boris packed a smaller cooler inside the one you delivered. You get to keep this one.'}]:
       carrying()?[{id:'parcel',name:'Daydream',model:parcel.box,icon:'stash',description:'Take the pink cooler to Boris Orlov. The lift at the Volga goes straight to his penthouse.',action:'Mark lift'}]:[]),
     ...slip,
     ...(!api.has('altima')?[{id:'garage',name:'Lucky’s Garage',icon:'key',description:'Look for the battered Nissan Altima in the garage at South Beach.',action:'Mark garage'}]:[]),
     ...pool.cars.map((a,i)=>({id:'car'+i,name:a.name,model:a.root,icon:i===0?'key':'car',action:a===car?'Repark':'Call car',active:a===car,
       locked:a===altima&&!api.has('altima'),
       description:a===altima?api.has('altima')?'You took the Altima from Lucky’s Garage. The dent came with it.':'Look for the red tool chest at Lucky’s Garage.':carNotes[i]})),
     ...(working()?[{id:'job',name:'Afterglow Mart',icon:'shop',description:api.has('holdup')?'Follow the stairs behind the fridges to the pink cooler.':'Find the clerk at the red counter in the corner shop on Ocean Drive.',action:'Mark shop'}]:[]),
     {id:'arcade',name:'Sunjack',icon:'jack',description:'Play Mox by Chiefs. Get as close to 11 as you can without going over. You win ties.',action:'Mark arcade'},
     {id:'orbit',name:'Low Orbit',icon:'orbit',description:'Look for the glowing planet above the cinema. The arcade machine is between the doors.',action:'Mark arcade'},
     {id:'radio',name:'Game sound',icon:'radio',description:'Turn voices, music and sound effects on or off.',active:api.audible,action:api.audible?'Mute':'Unmute'},
     {id:'wheel',name:'Pacific pass',icon:'wheel',action:'Take a ride',locked:!api.has('soda')||!!getaway,
       description:api.has('soda')?'Use your pass to go straight to a seat on the Pacific Wheel.':'Finish The Soda Job at Afterglow Mart to get a pass for the Pacific Wheel.'},
     {id:'ticket',name:'Ferry ticket',icon:'ticket',description:api.has('pier')?'Ride the Lyrebird between North Pier and Pier 8. Your ticket covers both ways.':'Give Zia a ride to the ferry to earn this ticket.',locked:!api.has('pier'),action:car?'Mark pier':'Visit pier'}
   ]
 }
 function equip(id){
   if(shuttle.active){if(id==='land')shuttle.command('reset');return}
   if(gesture||stopping||guest.busy||approach||feet.fall)return;
   if(id==='martCopy'&&api.storage.getItem(receiptKey)){
     const copy=Number(api.storage.getItem(receiptKey))===3?3:2;
     const message=copy===3?'Tax invoice. You can’t claim the dent, Keith.':'No returns. Especially this one.';
     api.read({title:'Afterglow Mart',kicker:'Ocean Drive  /  Copy 0'+copy,
       body:'<img style="display:block;margin:auto;width:min(100%,31vh)" alt="One pink cooler to B. Orlov. Total $0.00. '+message+'" src="'+printCopy(copy).toDataURL()+'">'});
     return
   }
   if(id==='invoice'&&api.storage.getItem('km.volga.receipt')){
     api.read({title:'Lucky’s Garage',kicker:'GTA 5.5  /  Job 0818',
       body:'<img style="display:block;margin:auto;width:min(100%,34vh)" alt="Remove dent $180. Put dent back $180. Boris owes Eli $360." src="'+printReceipt().toDataURL()+'">'});
     return
   }
   if(studio.active){if(id==='landing')studio.home();if(id==='showreel')studio.replay();return}
   if(den.inside){if(id==='down')disembark('leave');return}
   if(mart?.inside){if(id==='leave')mart.exit();if(id==='soda')mart.start();return}
   if(id==='arcade'||id==='orbit'||id==='job'){api.route({arcade:'Sunjack',orbit:'Low Orbit',job:'Afterglow Mart'}[id]);return}
   if(id==='garage'){api.route('Lucky’s Garage');return}
   if(id==='parcel'){api.route('The Volga');return}
   if(ride){if(id==='step')endRide();return}
   if(id==='wheel'&&api.has('soda')&&!getaway){boardRide();return}
   if(id==='radio'){api.audio(!api.audible);return}
   if(id==='ticket'&&api.has('pier')){
     if(car){api.route('North ferry');return}
     p.set(-27.5,0,-59);heading=yaw=PI/2;boom=look=0;pitch=-.141;resetHandling();api.note('Board at the end of the pier.');return
   }
   const index=pool.cars.findIndex((c,i)=>id==='car'+i);
   if(index>=0&&(pool.cars[index]!==altima||api.has('altima'))){park(pool.cars[index]);api.foley('carKeys',.83);api.note(car.name+' is ready.',1.8)}
 }
 // Keep dialogue in the room where it started. Map position deliberately
 // stays on Ocean Drive so the next visit resumes at the parked car.
 function listener(name){
   if(studio.active)return studio.listener(name);
   const {x,z}=hero.root.position;
   if(!mart?.inside&&!den.inside){
     const n=residents.find(person=>person.name===name);
     if(n?.down)return null;
     let pan=0,range;
     if(n){
       const {x,z}=n.root.position,m=camera.matrixWorld.elements,dx=x-p.x,dz=z-p.z;
       range=hypot(dx,dz);pan=.85*(m[0]*dx+m[2]*dz)/max(1,range)
     }
     return {x:p.x,z:p.z,deck:'street',pan,range}
   }
   const clerk=mart?.inside,source=clerk?mart.clerk:den.speaker(name);
   const right=camera.matrixWorld.elements,dx=source.x-x,dz=source.z-z;
   const pan=.72*(right[0]*dx+right[2]*dz)/max(1,hypot(dx,dz));
   return {x,z,deck:clerk?'mart':'volga',pan,range:hypot(dx,dz)}
 }
 function chart(){
   const points=pool.cars.filter(c=>c!==car&&(c!==altima||api.has('altima'))).map(c=>({x:c.root.position.x,z:c.root.position.z,name:c.name,icon:'car'}));
   if(!api.has('altima'))points.push({...bay,name:'Lucky’s Garage',icon:'key'});
   if(api.has('parcel'))points.push({...liftDoor,name:'The Volga',icon:'city'});
   points.push(passage,{...fastlaneDoor,name:'Fastlane',icon:'city'},{...gymDoor,name:'Integr8 MMA',icon:'gym'},{x:0,z:63,name:'Arrakis',icon:'sun'},{...shopDoor,name:'Afterglow Mart',icon:'shop'},{...queue,name:'Pacific Wheel',icon:'wheel'});
   if(fare||api.has('pier'))points.push({x:pier.x,z:pier.z,name:'North ferry',icon:'ticket'});
   if(api.has('pier'))points.push({x:-30,z:19,name:'Pier 8 ferry',icon:'ticket'});
   if(!fare&&!residents[0].down)points.push({x:residents[0].root.position.x,z:residents[0].root.position.z,name:'Zia',icon:'person'});
   points.push({x:5.2,z:4,name:'Sunjack',icon:'arcade'},{x:35.1,z:-31,name:'Low Orbit',icon:'arcade'});
   if(api.has('jazz'))points.push({x:jazz.x,z:jazz.z,name:'Chiefs',icon:'vinyl'});
   const indoors=mart?.inside||den.inside||studio.active;
   return {x:p.x,z:p.z,yaw:heading+look,indoors,hide:indoors||!!ride||shuttle.active,speed:car?Math.round(abs(velocity)*3.6):null,points}
 }
 function freeHands(){
   return !shuttle.active&&!car&&!chase&&!getaway&&!carrying()&&!gesture&&!stopping&&!guest.busy&&!feet.fall&&!approach&&!mart?.inside&&!den.inside&&!studio.active&&!ride
 }
 const legend=()=>{
   const armed=kit.armed&&freeHands();
   const next=car?'driving':chase?'chase':armed?(kit.id==='bat'?'bat':'armed'):'city';
   if(controls!==next){controls=next;api.buttons(next)}
   const label=gesture||stopping||guest.busy||feet.fall?'':car?'Get out':ready()?'Steal Altima':close?'Drive '+close.name:'';
   const key=label+(armed?kit.id:'');
   if(key!==lastLabel){lastLabel=key;api.vehicle(label,car?'WASD drive  ·  Space handbrake  ·  Shift boost':chase?'Shift run  ·  X punch  ·  G kick':armed?(kit.id==='bat'?'X swing':'X fire')+'  ·  0 unarmed  ·  Drag to look':'Shift sprint  ·  C walk  ·  Space jump')}
 };
 function drive(after,target){
   if(gesture||stopping||guest.busy||chase?.braking||!car&&!close)return;
   if(alt>0||feet.fall){api.note('Land first.',1.1);return}
   api.note('');api.prompt('');api.clear();
   if(car&&abs(velocity)>.08){
     stopping={after,target};legend();return
   }
   gesture=carDoor(road,p,car||close,!!car,heading+look,hero,api,after,target);
   if(!gesture){
     if(after===retry){api.route('Afterglow Mart');api.note('Time’s up. Head back to Afterglow Mart to try again.',3.2)}
     else api.note(car?'Both doors are blocked. Pull forward a little.':'Walk round to the other door.',2.2);
     legend();return
   }
   if(fare&&!chase)guest.driver(gesture);
   // At the two delivery stops the usual orbit would pass through the shop
   // awning or the hotel facade. Follow the passenger along the pavement.
   const centre=gesture.car.root.position;
   if(centre.x>-.5&&centre.x<4.3&&[shopDoor,liftDoor].some(d=>abs(d.z-centre.z)<9))
     gesture.kerb=cos(gesture.car.root.rotation.y)>=0?1:-1;
   velocity=turn=slide=alt=v=0;braking=false;lastLabel='-';legend()
 }
 function finishDoor(){
   const {exit,car:chosen,after,side,foot}=gesture;
   chosen.door(side,0);
   if(gesture.cancelled){
     gesture=null;hero.root.scale.setScalar(1);resetHandling();legend();return
   }
   gesture=null;heading=yaw=chosen.root.rotation.y;
   velocity=look=alt=v=turn=slide=0;pitch=-.14;if(!chase)api.clear();
   if(exit){
     car=null;close=chosen;p.set(foot.x,0,foot.z);hero.root.scale.setScalar(1)
   }else{
     car=chosen;car.side=side;p.copy(car.root.position);p.y=0;
     if(car===altima&&!api.has('altima'))api.discover('altima','Drive north to Afterglow Mart.');
     api.foley('starter',car===altima?1.24:.85)
   }
   resetHandling();legend();after?.(chosen,side)
 }
 function enterShop(kind='use'){
   if(martLinking){stageGen?.return();stageGen=null;martLinking=false}
   while(!mart)stockShop();
   mart.room.visible=true;
   mart.enter({p,yaw,heading,kind})
 }
 // Keep p on the last safe stretch of pavement for a return from upstairs.
 // The actor walks through the real doorway and rises with each tread.
 function stopAt(door){drive((parked,side)=>walkDoor(door,false,parked,side),door)}
 function walkDoor(door,out=false,parked,side){
   const gym=door===gymDoor,lift=door===liftDoor,martDoor=door===shopDoor;
   const z=door.z,pace=lift||martDoor?3.96:3.38;
   const club=door===jazz,officeDoor=door===fastlaneDoor;
   // Align in front of the swept arc before opening the double doors.
   const start=V(lift?6.688:6.77,0,z),kerb=V(club?setback:4.986,0,z);
   const clear=(a,b)=>{
     const n=Math.ceil(a.distanceTo(b)*6);
     for(let i=1;i<=n;i++)if(!road.safe(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
     return true
   };
   let path=[p.clone(),kerb,start];
   if(!clear(p,kerb)){
     // Reverse the same clear route used to reach this door handle.
     // The driver may have stepped out on the traffic side of a skewed car.
     const detour=parked&&pathToCar(road,kerb,parked,side,false);
     const via=detour||[p.z,z-3.23,z+3.23].map(y=>V(kerb.x,0,y)).find(q=>clear(p,q)&&clear(q,kerb));
     if(detour)path.splice(1,0,...detour.slice(1,-1).reverse().map(q=>V(q.x,0,q.z)));
     else if(via)path.splice(1,0,via);
     else if(!out){api.note('The entrance is blocked. Try the other side of the car.',2.6);return}
   }
   if(officeDoor)studio.approach();
   if((gym||club)&&!out)api.reserve?.(gym?'gym':'jazz');
   if(martDoor||officeDoor)path.pop();
   if(out)path.reverse();
   const cameraStart=camera.position.clone(),rotation=camera.quaternion.clone();
   const body=hero.root,pos=body.position;
   const returning=gym&&!out&&cameraStart.x>5.38&&abs(cameraStart.z-z)<1.12&&abs(p.z-z)<.87;
   const distance=path.reduce((sum,q,i)=>i?sum+q.distanceTo(path[i-1]):0,0);
   api.clear();api.note('');api.prompt('');api.vehicle('','');
   lastLabel='-';board=false;look=alt=v=0;
   body.visible=true;pos.copy(path.shift());
   if(out)body.rotation.y=PI/2;
   let elapsed=0,opening=out&&!lift?1:0,closing=false;
   if(lift)den.portal(opening,pos);
   if(club)chiefs=opening;
   approach=(dt,t)=>{
     elapsed+=dt;
     // Show the closed street doors once before moving them upstairs.
     const shut=closing&&opening===0;
     if(lift){
       if(!closing&&hypot(pos.x-5.53,pos.z-z)<2.41){
         if(!opening&&dt)api.foley('liftSlide',.67,.11);
         opening=min(1,opening+dt*2.64)
       }
       if(closing)opening=max(0,opening-dt*2.26);
       den.portal(opening,pos)
     }
     walkResidents(residents,dt,t,pos,null,0,fare||guest.walking,pierfront,road.clear,0,null,door);
     if(martDoor)mart?.street(dt,t,pos,true);
     let stride=dt*pace;
     if(club&&!out&&path.length===1){
       opening=api.reduced?1:min(1,opening+dt*2.86);
       chiefs=opening*opening*(3-2*opening);
       if(opening<.23)stride=0
     }
     if(lift&&opening<.83&&(out||path.length===1))stride=0;
     while(path.length){
       const q=path[0],d=hypot(pos.x-q.x,pos.z-q.z);
       if(d>.001){
         const a=atan2(pos.x-q.x,pos.z-q.z)-body.rotation.y;
         body.rotation.y+=atan2(sin(a),cos(a))*(1-exp(-dt*17));
       }
       if(stride<d){pos.x+=(q.x-pos.x)*stride/d;pos.z+=(q.z-pos.z)*stride/d;break}
       pos.copy(path.shift());stride-=d
     }
     pos.y=lift||martDoor||officeDoor?footpath(min(pos.x,5.55),pos.z):gym?.047*min(1,max(0,(pos.x-5.31)*3.9)):max(0,(pos.x-5.799)*.582);
     hero.update(dt,t,path.length&&stride?min(4.1,pace):0);
     if(body.userData.footfall)api.foley(pos.x>5.88?'wood':'stone',.73);
     if(lift){
       // One shoulder-height take from the passenger door to the lobby.
       // Stay outside the cabin so the panels close cleanly across the lens.
       const f=out||api.reduced?1:min(1,elapsed/.46),a=f*f*(3-2*f);
       const back=closing&&out?1-opening:0;
       const shoulder=min(.66,camera.aspect*.57)*3.52/(4.66+(camera.aspect<.86?.26:0));
       const offset=min(.77,camera.aspect*.84)*(1-back)+shoulder*back;
       const pull=out?1-min(1,elapsed/.554):closing?1-opening:0;
       const seal=pull*pull*(3-2*pull),range=liftEye(camera.aspect,baseLens());
       const behind=min(2.91,pos.x-3.52),target=pos.z+(z-pos.z)*.204;
       camera.position.set(behind+(5.53-range-behind)*seal,2.095-.414*seal-.109*back,(pos.z+offset)*(1-seal)+z*seal);
       if(out)camera.position.y=road.aboveCars(camera.position,pos);
       camera.lookAt(pos.x+.39,1.26+.421*seal-.138*back,target+(z-target)*seal+shoulder*back);
       camera.position.lerp(cameraStart,1-a);camera.quaternion.slerp(rotation,1-a)
     }else if(gym&&(out||returning)){
       // Retrace the step through the sliders if the player doubles back
       // while looking out to sea. Keep the camera on the gym side.
       const u=min(1,elapsed*pace/distance),pull=u*u*(3-2*u);
       camera.position.set(pos.x+2.74,1.832+.11*pull,pos.z-min(.438,.58*camera.aspect));
       camera.rotation.set(-.106-.096*pull,PI/2,0,'YXZ');
       if(returning){
         camera.position.lerp(cameraStart,1-.46*pull);
         camera.quaternion.slerp(rotation,1-pull)
       }
     }else if(out&&club){
       // Stay between the leaves. Walk the lens through the opening before
       // they shut so the first sidestep on the street never crosses a wall.
       const u=min(1,(6.77-pos.x)/2.52),k=u*u*(3-2*u);
       camera.position.set(pos.x+1.19-.21*k,1.716+pos.y*.66+.376*k,pos.z-.411*(1-k));
       camera.rotation.set(-.151-.143*k,PI/2,0,'YXZ');
       if(!path.length){
         opening=api.reduced?0:max(0,opening-dt*3.35);
         chiefs=opening*opening*(3-2*opening);
         camera.position.z-=min(.34,.55*camera.aspect)*max(0,1-3*chiefs);
         if(chiefs>0)return
       }
     }else if(out){
       const range=min(3.89,7.987-pos.x);
       camera.position.set(pos.x+range,1.716+pos.y*.66,pos.z-.411);
       camera.rotation.set(-.151,PI/2,0,'YXZ')
     }else{
       const f=min(1,elapsed*pace/min(distance*.65,1.99)),a=f*f*(3-2*f);
       const lead=martDoor&&!api.reduced?.57*Math.tanh((pos.z-z)/2.9):0;
       camera.position.set(pos.x-3.083*cos(lead),2.01+pos.y*.53,pos.z+.404+3.083*sin(lead)).lerp(cameraStart,1-a);
       camera.rotation.set(-.154,-PI/2+lead*1.21,0,'YXZ');camera.quaternion.slerp(rotation,1-a);
     }
     camera.fov=baseLens();camera.updateProjectionMatrix();camera.updateMatrixWorld();
     if(!path.length){
       if(lift&&(opening>0||!out&&!shut)){
         if(!closing)api.foley('liftSlide',.6);
         closing=true;return
       }
       if(out){
         approach=null;boom=club?.98:gym?2.74:lift?3.52:3.89;
         if(lift){yaw=body.rotation.y;feet.reset(yaw)}
         api.clear()
       }
       else if(lift){approach=null;den.enter()}
       else if(officeDoor){approach=null;p.copy(kerb);yaw=heading=-PI/2;studio.enter(hero)}
       else if(martDoor){approach=null;p.copy(kerb);yaw=heading=-PI/2;enterShop()}
       else api.go(gym?'gym':'jazz',()=>{
         approach=null;chiefs=0;p.copy(kerb);pos.copy(kerb);
         yaw=heading=-PI/2;feet.reset(yaw)
       })
     }
   }
 }
 function tickets(){
   if(residents[0].down){api.note('The ticket office is closed. Try again next visit.',3);return}
   if(!fare)api.route('Zia');
   api.note(fare?'Drive Zia to North Pier to get your ticket.':'Zia has a spare ticket. Look for the yellow dot on the map.',4.4)
 }
 const talk=kerbTalk(T,camera,p,road,api);
 function offerShop(){
   if(!atShop()||getaway||car&&carrying())return false;
   if(car||working()||carrying())return true;
   if(sin(heading)>.65)return false;
   if(near?.cup&&(api.speaking||sin(heading)>-.58))return false;
   return true
 }
 function greet(){
   if(feet.fall||alt>0)return;
   if(freeHands()&&!kit.armed&&ferryView.use())return;
   if(!car&&!getaway&&shuttle.board(tickets))return;
   if(atPassage()){southbank();return}
   if(atOffice()){walkDoor(fastlaneDoor);return}
   if(atGym()){
     if(car)stopAt(gymDoor);else walkDoor(gymDoor);
     return
   }
   if(ready()||returning()){drive();return}
   if(atLift()&&!getaway){if(car)stopAt(liftDoor);else walkDoor(liftDoor);return}
   if(offerShop()){
     if(car)stopAt(shopDoor);
     else if(abs(p.z-shopDoor.z)>1.13||p.x<4.23)walkDoor(shopDoor);
     else enterShop();
     return
   }
   if(atRide()&&!getaway){boardRide();return}
   if(drop){
     drop=false;stopping={pier:true};api.prompt('');legend();
     return
   }
   if(board){if(car)stopAt(jazz);else walkDoor(jazz);return}
   if(game){api.play(game);return}
   if(!car&&!near&&tape.use())return;
   if(near&&!near.fright&&!near.down&&!api.speaking){
     const ask=near===residents[0]&&!api.has('pier')&&!fare;
     talk.start(near,ask);
     let line=near.text;
     if(near===residents[0]&&api.has('pier'))line=api.has('jazz')?'You found Chiefs. Did Ren give you a quote instead of a receipt?':'The express left early. Take the Lyrebird. Same ticket, better view.';
     if(near===residents[1]&&api.has('jazz'))line='I asked the pianist at Chiefs if he took requests. He said he’d already taken mine twice.';
     if(near===residents[3]&&api.has('coordinates'))line='If you’re off to Alba, take a pen. Keith’s always looking for one.';
     if(near===residents[7]&&api.has('soda'))line='You got a pass too? I’ve had mine seven years. They’ve never once checked the date.';
     if(near===residents[9]&&api.has('altima'))line=carrying()?'The lift at the Volga goes all the way up. Boris will take the cooler off your hands.':
       working()?'Take that Altima up Ocean Drive to Afterglow Mart. Ask the clerk at the red counter.':'Boris gave you the car? He still owes me for the dent.';
     const aside=near.act?.aside();
     if(aside)line=aside;
     const reaction=witnessLine(near);
     if(reaction){api.speak(near.name,reaction);return}
     if(near.cup){near.cup.offer();return}
     api.speak(near.name,line,ask?'Give Zia a lift':null,()=>{fare=true;api.note(api.mobile()?'Get in a car. Take Zia to North Pier.':'Press F by a car. Take Zia to North Pier.',4)})
   }
 }
 pin.onclick=()=>{if(board)greet();else api.note('The stairs are behind the red doors by the orange lanterns.')};
 function action(name){
   if(name!=='use')ferryView.stop();
   if(shuttle.active){shuttle.command(name);return}
   if(chase?.finishing){chase.action(name);return}
   if(gesture||stopping||guest.busy||approach||feet.fall)return;
   if(studio.active){studio.use(name);return}
   if(den.inside){disembark(den.use(name));return}
   if(mart?.inside){if(mart.below)mart.command(name);else if(name==='use')shopping(mart.use());return}
   if(ride){if(name==='use')endRide();return}
   if(name==='switch')drive();
   if(name==='jump'&&!car)feet.jump(chase);
   if(chase){if(!car&&!gesture)chase.action(name);return}
   if(freeHands()){
     if(/^digit[0-4]$/.test(name)){kit.pick(slots[Number(name.at(-1))]);return}
     if(kit.armed){
       if(name==='primary'||name==='swing')kit.trigger();
       else if(name==='use')greet();
       return
     }
   }
   // A click after dragging the camera should never open a conversation.
   // E and the labelled touch prompt both send “use”.
   if(name==='use')greet();
 }
 const ray=V(),dest=V(4.91,4.07,jazz.z);
 const tape=mountKeepsake(T,scene,api,'city',{isPaused:()=>!!(indoorsNow()||car||chase||approach||ride||gesture||stopping||guest.busy)});
 function trafficHonk({x:hx,z:hz,reason}){
   const dx=hx-p.x,dz=hz-p.z,r=hypot(dx,dz);
   if(r>26)return;
   const m=camera.matrixWorld.elements,pan=max(-.9,min(.9,(dx*m[0]+dz*m[2])/max(2,r)));
   api.foley('horn',(reason==='cutoff'?.92:.74)*max(.25,1-r/28),pan)
 }
 let activeAtmosphere='default',wasIndoors=false,photoActive=false;
 let cityTick=0,poolAccDt=0,gullAccDt=0,tapeAccDt=0;
 const indoorsNow=()=>!!(mart?.inside||den.inside||studio.active);
 function atmosphere(preset){
   activeAtmosphere=preset||'default';
   if(!indoorsNow())shore.applyMood(activeAtmosphere,false)
 }
 function photoMode(on){
   photoActive=!!on;
   if(photoActive)sight.y=0
 }
 function update(dt,t,input){
   const insideNow=indoorsNow();
   if(wasIndoors&&!insideNow)shore.applyMood(activeAtmosphere,false);
   wasIndoors=insideNow;
   reflection.time=t;
   reflection.speed=car?abs(velocity)*3.6:0;
   const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
   cityTick++;
   if(!compact||(cityTick&1)===0){
     shore.pools.tick(dt+poolAccDt,!api.reduced&&!scene.userData.lowPower);
     poolAccDt=0
   }else poolAccDt+=dt;
   scene.userData.focusAmount=0;
   advance(dt,t,input);
   if(!mart?.inside){
     parcel.box.visible=hero===streetHero&&carrying()&&!car&&(!gesture||gesture.walking);
     if(parcel.box.visible)parcel.hold()
   }
 }
 function advance(dt,t,input){
   sight.y=0;
   const {x,z,boost,lookX,lookY}=input;
   shore.motionTime.value=api.reduced?0:t;
   shore.track(mart?.inside?mart.position:p,t);
   if(!freeHands()&&kit.armed)kit.suspend()
   if(chase?.finishing){
     dash.suspend();
     town.update(dt,t,p);
     if(chase.capture(dt,t,car,input)){
       chase.dispose();chase=null;api.buttons('city');controls='city';car=null;near=close=stopping=null;
       // A joke ending must not strand a borrowed car across town.
       pool.cars.forEach((c,i)=>{
         const {position,angle}=parked[i];
         if(road.safe(position.x,position.z,c,angle)){
           c.root.position.copy(position);c.root.rotation.y=angle
         }
       });
       parked=null;
       streetHero.root.visible=true;hero=streetHero;
       velocity=turn=slide=bodyRoll=0;braking=false;resetHandling();
       street(gymDoor,{x:4.98,yaw:0});
       api.discover('phil-chase','Phil’s put the pads back. You can go in again.');
       update(0,t,{x:0,z:0,lookX:0,lookY:0,jump:false,boost:false})
     }
     return
   }
   if(approach){
     dash.suspend();pin.hidden=arrow.hidden=true;
     pierfront.update(dt,api.reduced,0);town.update(dt,t,hero.root.position,chiefs);
     pool.update(dt,road,p,null,residents,null,t);
     approach(dt,t);return
   }
   if(studio.active){
     dash.suspend();pin.hidden=arrow.hidden=true;
     pierfront.update(dt,api.reduced,0);town.update(dt,t,p);
     pool.update(dt,road,p,null,residents,null,t);
     walkResidents(residents,dt,t,p,null,0,fare||guest.walking,pierfront,road.clear,0,null,shopDoor);
     if(studio.update(dt,t,input)){
       street(fastlaneDoor,{x:4.688,yaw:PI/2});feet.reset(yaw);
       pitch=-.162;controls='city';lastLabel=null;legend()
     }
     return
   }
   if(den.inside){
     dash.suspend();pin.hidden=arrow.hidden=true;
     disembark(den.update(dt,t,input),t);return
   }
   if(mart?.inside){
     dash.suspend();pin.hidden=true;
     if(mart.below){arrow.hidden=true;mart.update(dt,t,input);return}
     pierfront.update(dt,api.reduced,0);town.update(dt,t,mart.position);
     pool.update(dt,road,p,null,residents,null,t,mart.playing&&mart.count()===3?shopDoor:null);
     walkResidents(residents,dt,t,mart.position,null,0,fare||guest.walking,pierfront,road.clear,0,null,shopDoor);
     const event=mart.update(dt,t,input);
     arrow.classList.remove('driving');
     arrow.hidden=!mart.playing;arrow.style.top='13%';
     if(mart.playing)arrow.textContent=(mart.count()===3?'Get outside':mart.count()+' / 3 gold cans')+' · '+Math.ceil(mart.remaining)+' s';
     if(event)shopping(event);
     return
   }
   const sailing=shuttle.active;
   const ashore=shuttle.operate(dt,t,input);
   pierfront.update(dt,api.reduced,ride,car||ride?null:p,p);
   if(sailing){
     dash.suspend();arrow.hidden=pin.hidden=true;
     town.update(dt,t,shuttle.position);
     pool.update(dt,road,p,null,residents,null,t);
     walkResidents(residents,dt,t,p,null,0,false,pierfront,road.clear);
     night.update(dt,t,p,null,0,0,api.reduced,residents,hero);
     if(ashore){
       heading=yaw=-PI/2;boom=look=velocity=v=alt=0;pitch=-.162;
       controls=lastLabel='-';resetHandling();legend()
     }
     return
   }
   shop.update(dt,p,api.reduced,api.has('altima'));
   if(ride){
     dash.suspend();ride+=dt;arrow.hidden=pin.hidden=true;
     viewAngle-=lookX*.0049+x*dt*1.45;viewPitch=max(-.69,min(.93,viewPitch-.003*lookY+z*dt));
     pierfront.ride(camera,api.reduced,viewAngle,viewPitch);
     town.update(dt,t,p);pool.update(dt,road,p,car,residents,null,t);
     if(ride>=20)endRide();
     return
   }
   if(getaway&&!gesture&&!stopping){
     getaway=max(0,getaway-dt);
     if(!getaway){
       if(car)drive(retry,shopDoor);else retry();return
     }
     if(atRide()){
       getaway=0;api.discover('soda','You made it with all three cans. Your pass for the wheel is in your pack.')
     }
   }
   let dx=0,yawStep=0;
   if(!car||gesture)props.step(p,null,heading,0,dt);
   if(!gesture){
     pitch=max(-.74,min(.24,pitch-.003*lookY));
     const oldZ=p.z;
     let impactTest;
     if(car){
       const step=motor.step(dt,stopping||guest.busy||chase?.braking?{x:0,z:0,jump:true}:input,car,velocity,onBeach());
       if(stopping||guest.busy||chase?.braking)step.velocity=Math.sign(velocity)*max(0,abs(velocity)-dt*max(32,abs(velocity)*4));
       yawStep=step.yaw;turn=step.turn;velocity=step.velocity;slide=step.slip;
       braking=step.braking;drifting=step.drifting;bodyRoll=step.roll;wheel=step.wheel;
       if(drifting&&car.tyres.locked&&abs(velocity)>6&&t-lastSkid>1.15&&!onBeach()){
         api.foley('skid',min(.72,abs(velocity)/22),Math.sign(slide)*.24);
         lastSkid=t
       }
       look-=lookX*.0046;
       lookDelay=lookX?.66:max(0,lookDelay-dt);
       impactTest=driveContact(road,p,car,heading,yawStep,slide,velocity,dt);
       if(!lookDelay&&abs(velocity)>1)look=atan2(sin(look),cos(look))*exp(-dt*4)
     }else{
       heading-=lookX*.0049;
       const ground=sampleRoad(p.x,p.z,stepHit);
       const wood=lookout(p.x,p.z)>0;
       feet.pace=wood?.72:ground.sand?.82:1;
       feet.traction=wood?1:ground.sand?.784:1-.39*ground.wet;
       impactTest=feet.step(dt,input,heading,p,road,!!chase);
       dx=feet.dx;yaw=feet.yaw;alt=feet.alt;v=feet.lift;
       if(feet.hit)api.foley('glove',.71);
       if(feet.thump)api.foley('tumble',onBeach()?.62:1)
     }
     heading=impactTest.angle;
     if(car){
       const direction=Math.sign(velocity);
       const contact=props.step(p,car,heading,impactTest.velocity,dt,residents);
       velocity=contact.velocity;
       const hit=(contact.hit?.speed||0)>(impactTest.hit?.speed||0)?contact.hit:impactTest.hit;
       if(impactTest.hit?.other){
         const h=impactTest.hit;
         pool.shunt(h.other,h.nx,h.nz,h.speed,road,car)
       }
       impact=max(0,impact-dt);
       if(hit&&hit.speed>.46&&!impact){
         const force=min(1,hit.speed/19);
         impact=.074+force*.106;
         car.impact(hit.side,direction,force);
         view.kick(force,hit.side,direction);
         api.collision(hit);
         if(hit.speed>5){
           const reach=min(12,3+.53*hit.speed);
           alarmStreet(residents,p,reach,api)
         }
         if(force>.31&&motion.impacts&&api.mobile())navigator.vibrate?.(Math.round(12+force*22))
       }
       view.update(dt,velocity,bodyRoll)
     }
     // During a pivot Keith takes a half-step forward. Require input into the door too.
     const entering=!chase&&!car&&!getaway&&!alt&&!feet.fall&&dx>.1&&p.x>4.75&&
       input.x*cos(heading)-input.z*sin(heading)>.1;
     if(entering&&atPassage()&&p.x>68.121&&abs(p.z-passage.z)<1.729){southbank();return}
     if(entering&&atOffice()&&abs(p.z-fastlaneDoor.z)<.686){
       walkDoor(fastlaneDoor);return
     }
     if(entering&&abs(p.z-gymDoor.z)<1.016){
       walkDoor(gymDoor);return
     }
     if(entering&&abs(p.z-shopDoor.z)<1.2){
       enterShop('walk');return
     }
     if(entering&&abs(p.z-liftDoor.z)<.87&&api.has('parcel')){
       walkDoor(liftDoor);return
     }
     if(entering&&abs(p.z-jazz.z)<.96){
       walkDoor(jazz);return
     }
     if(!chase&&!stopping&&!crossing&&abs(p.x)<4.62&&p.z>=62.48&&p.z-oldZ>.1*dt&&api.cross){
       crossing=true;api.cross('dunes',{ride:!!car,speed:car?abs(velocity):0,lane:p.x});return
     }
     hero.root.visible=true;
     const height=floorAt(p.x,p.z);
     if(!car){hero.root.position.copy(p);hero.root.position.y=alt+height;hero.root.rotation.y=yaw;hero.update(dt,t,feet.speed,alt,v,0,0,feet.load,feet);
       if(hero.root.userData.footfall){
         const force=feet.land?1.32:.42+.073*feet.speed;
         const {x,z,sand,wet}=sampleRoad(feet.stepX,feet.stepZ,stepHit);
         const wood=pierfront.deck(x,z)||lookout(x,z)>0;
         if(sand&&!wood)night.print(x,z,yaw,feet.leading,force,api.reduced);
         if(wet>.2)shore.pools.tap(x,z,force*wet*1.4);
         api.foley(wood?'wood':sand?'shore':wet>.2?'wetStone':'stone',force)
       }
     }
     if(car){
       car.root.position.copy(p);car.root.position.y=0;car.root.rotation.y=heading;
       hero.update(dt,t,0);seated(hero,car,turn);
       if(stopping&&abs(velocity)<=.08){
         const {after,target,pier}=stopping;stopping=null;
         if(!pier)drive(after,target);
         else if(!guest.drop())api.note('Zia needs room to open her door. Pull forward a little.',2.4)
       }
     }
   }
   if(fare&&(residents[0].down||residents[0].flight&&!guest.aboard&&!guest.busy))fare=false;
   const riding=(fare||guest.walking)&&!residents[0].down&&!chase;
   if(riding&&guest.tick(dt,t,p,car,velocity,turn,gesture)){
     fare=false;api.foley('ferry');
     api.discover('pier','Walk to the end of the pier to board the Lyrebird.');
     api.speak('Zia','This one’s yours. Hang on to it. It’ll get you back, too.')
   }
   if(gesture&&gesture.tick(dt,t)){
     finishDoor();
     if(mart?.inside||den.inside||ride||approach)return
   }
   mart?.street(dt,t,p);
   close=null;let nearest=4.6;
   for(const a of pool.cars){
     const dist=a.root.position.distanceTo(p);
     if(dist<nearest){close=a;nearest=dist}
     a.update(dt,t,a===car?velocity:0,a===car?turn:0,a===car,a===car&&braking,a===car?bodyRoll:0,a===car?wheel:0,dist)
   }
   if(car){
     view.surface(car.tyres,velocity);
     if(abs(car.tyres.jolt)>.042&&abs(velocity)>3.5&&t-lastKerb>.24){
       const side=Math.sign(car.tyres.bleed)||1,kick=min(.5,abs(car.tyres.jolt)*5.5);
       car.impact(side*.45,Math.sign(velocity)*.3,kick);
       api.foley('railJoint',min(.68,abs(velocity)/24),side*.25);
       lastKerb=t
     }
   }
   // The shop accepts a stop up to seven metres away. The same car must be reachable on the way out.
   if(!car&&((carrying()&&atShop())||atLift())&&distTo(altima.root.position)<8.7)close=altima;
   pool.update(dt,road,p,car,residents,guest.busy?b=>gesture?.reserve(b)||guest.reserve(b):gesture?.reserve,t,getaway&&!car&&p.x> -1.5?shopDoor:null,car||gesture?null:feet,trafficHonk,car?velocity:0,follow+look);legend();
   shore.tail.set(sin(heading),cos(heading),car?(braking?1:.115):0,car===altima?0:1);
   dash.update(dt,p,car,velocity,braking,boost,drifting);
   cameraSpeed+=(abs(velocity)-cameraSpeed)*(1-exp(-dt*4.2));
   const moving=min(1,cameraSpeed/30)*motion.speed;
   reverseCam+=((car?min(1,max(0,-velocity/4)):0)-reverseCam)*(1-exp(-dt*5.6));
   runCam+=((!car&&!gesture?motion.amount*min(1,feet.speed/9):0)-runCam)*(1-exp(-dt*5));
   const delta=heading+motion.amount*(slide*.42-bodyRoll*.095*moving)-follow;
   if(!car||!motion.amount)follow=heading;
   else follow+=atan2(sin(delta),cos(delta))*(1-exp(-dt*(13-6.5*moving)));
   const angle=gesture?.angle??(follow+look);
   warn(pool.traffic,p,angle,t);
   // Trigger one pass at the shoulder, including an overtake in either direction.
   for(const b of pool.traffic){
     const x=b.x-p.x,z=b.z-p.z,along=x*sin(b.yaw)+z*cos(b.yaw);
     const closing=dt?(b.along-along)/dt:0;
     if(t-lastPass>.55&&abs(closing)>4&&abs(closing)<65&&x*x+z*z<56&&
        (along<0)!==(b.along<0)&&b.pace>2){
       const pan=(x*cos(angle)-z*sin(angle))/6;
       api.foley('passing',min(1,abs(closing)/13)*(1-hypot(x,z)/9),max(-.9,min(.9,pan)));
       lastPass=t
     }
     b.along=along
   }
   const weight=gesture?.weight??(car?1:0),focus=gesture?.focus||p;
   // Start the chase camera inside the palm line, then let it pull back
   // as the car clears the roller door.
   const tightBay=(gesture?.car||car)===altima?max(0,1-distTo(bay)/6):0;
   const framing=kit.armed&&freeHands()?motion.amount:0;
   shoulderView+=(framing-shoulderView)*(1-exp(-dt*11));
   // Keep the lens coupled to the planted foot, even when the player
   // moves sideways. The amount switch also gates the landing response.
   const step=!car&&!gesture&&!chase&&!framing&&!feet.fall?motion.amount:0;
   shoulderStep+=((feet.sway||0)*step-shoulderStep)*(1-exp(-dt*16));
   heelStep+=((feet.dip||0)*step-heelStep)*(1-exp(-dt*18));
   // Leave space for the whole sign as the player crosses from Lucky's.
   // Keep the normal shoulder distance when looking back along Ocean Drive.
   const shopView=!car&&!gesture&&!framing&&camera.aspect<.72
     ?max(0,min(1,(.72-camera.aspect)*4.1,3*(-sin(angle)-.61),1.75-distTo(fastlaneDoor)*.24)):0;
   const range=4.66+shopView*max(0,min(2.18,focus.x-2.33))-1.26*shoulderView+runCam*.35+weight*(1.85+moving*1.28+reverseCam*.93-2.11*tightBay)+(camera.aspect<.86?.26+weight*(.74-tightBay):0);
   const doorway=!car&&!gesture&&focus.x>0&&abs(focus.z-shopDoor.z)<.76&&sin(angle)>.94;
   let offset=(1-weight)*min(doorway?.48:.66+shoulderStep*motion.amount,camera.aspect*.57+.38*shoulderView)+.212*shopView;
   let clearance=doorway?range:road.distance(focus,angle+atan2(offset,range),hypot(range,offset))*range/hypot(range,offset);
   // If only the shoulder clips a shopfront, slide towards the centre
   // before lifting the camera over the player.
   if(!car&&!gesture&&!doorway&&clearance<range-.31){
     const central=road.distance(focus,angle,range);
     if(central>clearance+.38){offset=0;clearance=central}
   }
   // The street collision mask treats the glazed frontage as a solid wall.
   // While the sliders are open, limit the boom against the nearer jamb.
   const latch=!car&&!gesture?max(0,min(1,(focus.x-2.7)*1.6,(.94-abs(focus.z-gymDoor.z))*4)):0;
   if(latch&&sin(angle)>-.14){
     const side=cos(angle),gap=.79-(focus.z-gymDoor.z)*Math.sign(side);
     clearance+=latch*max(0,min(2.74,gap/max(.01,abs(side)))-clearance)
   }
   if(focus.x< -14){
     const across=sin(angle)+cos(angle)*offset/range,along=cos(angle)-sin(angle)*offset/range;
     for(let i=.16;i<clearance;i+=.16)if(obstruction(focus.x+across*i,focus.z+along*i)){
       clearance=max(.19,i-.178);break
     }
   }
   // Shorten immediately on approach. Ease back out after clearing a corner.
   boom=!boom||clearance<boom?clearance:boom+(clearance-boom)*(1-exp(-dt*8));
   const tight=max(0,1-boom/(3.25+2.55*weight));
   // The awnings continue past Integr8. Backing against the next window
   // should keep the lens below its striped valance all the way to the pier.
   const threshold=!car&&!gesture&&focus.x>0&&focus.x<5.6
     ?max(0,latch,min(1,focus.x,3*(sin(angle)-.66))):0;
   const rise=(2.1+2.5*weight-.99*threshold)*tight;
   const base=1.18+motion.amount*heelStep+.16*shoulderView+weight*(.32+moving*.43+reverseCam*.66)+alt*.38+runCam*.065-motion.amount*feet.drop;
   const groundY=max(.48,base-sin(pitch)*boom)+feet.eye(dt,!car&&!gesture?floorAt(p.x,p.z):0,0,true);
   const natural=pitch-weight*reverseCam*.103-atan2(rise,max(.8,boom))*(.8-.57*threshold);
   const newPitch=natural+weight*(-atan2(groundY+rise-.53,boom)-natural)*min(1,tight*4);
   tilt+=(bodyRoll*.028-tilt)*(1-exp(-dt*9));
   // Tuck the player to the left of the vanishing point and make room
   // for the action prompt. Re-centre when a wall shortens the boom.
   const shoulder=(offset*boom/range+min(.293,camera.aspect*.46)*tight*threshold)*(1-.79*latch*abs(cos(angle)));
   camera.position.set(focus.x+sin(angle)*boom+cos(angle)*shoulder,groundY+rise,focus.z+cos(angle)*boom-sin(angle)*shoulder);
   // On foot the chase eye swings out over Ocean Drive. Carry it over
   // the roofs across the whole lane, without bobbing for each passing car.
   const lane=!car&&!gesture?max(0,min(1,(4.72-abs(camera.position.x))/1.32)):0;
   const laneLift=lane*lane*(3-2*lane)*max(0,1.986-camera.position.y);
   const lift=car||gesture?0:max(laneLift,road.aboveCars(camera.position,focus)-groundY-rise);
   camera.position.y+=lift;
   camera.rotation.set(max(-1.48,newPitch-atan2(lift,max(2.16,boom))),angle,motion.amount*tilt,'YXZ');
   if(gesture?.kerb){
     // Hold the eye below the canopy through the reach for the handle.
     // At full seat weight it coincides with the normal chase view.
     const a=gesture.car.root.rotation.y;
     const x=min(4.12,focus.x+.72*gesture.side*gesture.kerb);
     const z=focus.z+gesture.kerb*(camera.aspect<.86?3.41:3.98);
     const w=weight*weight*(3-2*weight);
     camera.position.set(x,2.06,z);
     camera.position.lerp(chaseEye.set(focus.x+sin(a)*range,1.5-sin(pitch)*range,focus.z+cos(a)*range),w);
     camera.lookAt(focus.x,1.08+.42*w,focus.z);
     boom=range
   }
   if(!car&&!gesture&&!chase&&!photoActive)sight.set(p.x,1.04+hero.root.position.y,p.z);
   if(car&&!gesture&&!chase?.finishing)view.apply(angle,max(0,clearance-boom));
   if(riding)guest.follow(camera,dt,p,car,input);
   near=walkResidents(residents,dt,t,p,car,velocity,riding,pierfront,road.clear,angle,api);
   if(getaway||alt>.06||chase||gesture||stopping||guest.busy||feet.fall)near=null;
   const closeUp=talk.frame(dt,input,!car&&!chase&&!gesture&&!stopping&&!feet.fall&&!alt);
   if(closeUp){
     sight.y=0;hero.root.visible=false;
     const a=talk.speaker.root.position;
     scene.userData.focusDepth=hypot(camera.position.x-a.x,camera.position.z-a.z)-.116;
     scene.userData.focusAmount=1.04
   }
   const lookoutFree=!closeUp&&freeHands()&&!kit.armed&&!alt;
   const ferryLens=ferryView.frame(dt,input,hero,lookoutFree,boom,angle,pitch,baseLens());
   const fov=closeUp||ferryLens||baseLens()+runCam*3.25*motion.speed+(car?moving*7:0);
   if(abs(fov-camera.fov)>.03){camera.fov=fov;camera.updateProjectionMatrix()}
   town.update(dt,t,p);camera.updateMatrixWorld();
   const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
   for(const n of residents){
     const a=n.root.position;
     if(n!==talk.speaker){
       if(n.down)n.head.talk(0);
       else if(n.root.visible&&(!compact||api.speaker===n.name||(a.x-p.x)**2+(a.z-p.z)**2<16*16)){
         n.head.express(dt,api.spokenLine,api.spokenTime(n.name),api.mouth(n.name))
       }
     }
     const thud=n.down&&n.down.time>=.409&&n.down.time-dt<.409;
     if(!n.root.visible||!thud&&!(n.fright&&n.root.userData.footfall))continue;
     const dx=a.x-p.x,dz=a.z-p.z,r=hypot(dx,dz);
     if(r>14)continue;
     const m=camera.matrixWorld.elements,pan=(dx*m[0]+dz*m[2])/max(1,r);
     api.foley(thud?'tumble':pierfront.deck(a.x,a.z)?'boards':'running',(thud?1.3:.87)*(1-r/15),pan)
   }
   if(!compact||(cityTick&1)===0){
     gulls(dt+gullAccDt,p,angle,car?abs(velocity):feet.speed,kit.uses,residents);
     gullAccDt=0
   }else gullAccDt+=dt;
   night.update(dt,t,p,car,velocity,turn,api.reduced,residents,hero);
   if(chase){
     pin.hidden=arrow.hidden=true;api.prompt('');
     if(chase.follow(dt,t,car,gesture||stopping)){
       velocity=bodyRoll=turn=slide=alt=v=0;
       car?.update(0,t,0,0,true,true);dash.suspend()
     }
     return
   }
   if(gesture||stopping||guest.busy||feet.fall){board=false;pin.hidden=arrow.hidden=true;api.prompt('');return}
   if(freeHands())kit.update(dt,input.firing,feet);
   if(near?.fright||near?.down)near=null;
   board=!getaway&&p.distanceTo(jazz)<3.4;
   game=hypot(p.x-5.2,p.z-4)<2.87?'jack':hypot(p.x-35.1,p.z+31)<3.2?'orbit':null;
   drop=fare&&!!car&&guest.aboard===car&&p.distanceTo(pier)<4.8;
   const signal=lookoutFree&&ferryView.prompt();
   if(signal){pin.hidden=arrow.hidden=true;api.prompt(signal);return}
   const sailingTo=!car&&!getaway&&shuttle.prompt();
   if(closeUp){pin.hidden=arrow.hidden=true;api.prompt('');return}
   if(!compact||(cityTick&1)===0){
     tape.update(dt+tapeAccDt,t,p.x,p.y,p.z,angle);
     tapeAccDt=0
   }else tapeAccDt+=dt;
   api.prompt(sailingTo||(atPassage()?'Walk to Melbourne':atOffice()?'Go upstairs to Fastlane':atGym()?'Enter Integr8 MMA':returning()?'Get back in the Altima':atLift()&&!getaway?'Take the lift to Boris':offerShop()?'Enter Afterglow Mart':atRide()&&!getaway?'Ride the Pacific Wheel':drop?'Drop Zia at the pier':board?'Go upstairs':game?'Play '+(game==='jack'?'Sunjack':'Low Orbit'):near&&!api.speaking?'Talk to '+near.name:!car?tape.prompt:''));
   const job=carrying()&&!atLift()?liftDoor:working()&&!atShop()?shopDoor:!api.has('altima')&&!ready()&&!atOffice()&&distTo(bay)<35?bay:null;
   arrow.classList.toggle('driving',!!car);
   arrow.hidden=!fare&&!getaway&&!job;arrow.style.top=getaway||threshold>.45?'16%':'29%';
   if(!arrow.hidden){
     const missing=fare&&car&&guest.aboard!==car;
     const goal=getaway?queue:missing?residents[0].root.position:fare?pier:job;
     const title=getaway?'Wheel · '+Math.ceil(getaway)+' s':missing?'Zia':fare?'Ferry':goal===bay?'Garage':goal===liftDoor?'Volga lift':'Afterglow Mart';
     const a=atan2(p.x-goal.x,p.z-goal.z)-angle;
     if(needle.parentNode!==arrow)arrow.replaceChildren(needle,mileage);
     needle.style.transform='rotate('+-a+'rad)';
     const label=' '+title+' · '+Math.round(distTo(goal))+' m';
     if(mileage.data!==label)mileage.data=label
   }
   ray.copy(dest).project(camera);
   pin.hidden=board||!arrow.hidden||!api.has('jazz')||ray.z>=1||abs(ray.x)>.81||abs(ray.y)>.69;
   pin.style.left='clamp(85px,'+(1+ray.x)*50+'%,calc(100% - 85px))';pin.style.top=(1-ray.y)*50+'%'
 }
 let upstairs=false,firstStreet=true,stageStarted=false,martLinking=false,stageGen;
 let lastRenderAt=0,lastRenderWork=0,stagePace=0;
 function* stageStreet(renderer){
   if(staged){
     while(later.length){
       addLocal(later.shift());
       if(!later.length)family();
       yield
     }
   }
   const kitTargets=kit.root?[kit.root]:[...kitFX,streetHero.body];
   for(const target of kitTargets){
     if(target)yield* light.firstFigure(renderer,camera,target)
   }
   if(staged){
     while(!mart){
       stockShop();
       yield
     }
     // Link the shop's materials incrementally across frames so walking
     // along Ocean Drive never stalls on a synchronous compile/flush.
     martLinking=true;
     try{
       yield* light.firstFigure(renderer,camera,mart.room)
     }finally{
       martLinking=false
     }
   }
 }
 function render(renderer,...args){
   const now=performance.now();
   const frameDt=typeof args[3]==='number'?args[3]:0;
   const wallGap=lastRenderAt?now-lastRenderAt:0;
   const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
   const calm=frameDt<=.024&&wallGap<=24&&lastRenderWork<=12;
   if(!firstStreet){
     if(!stageStarted){
       stageStarted=true;
       stageGen=stageStreet(renderer)
     }
     const drivingFast=compact&&!!car&&abs(velocity)>3&&distTo(shopDoor)>35;
     if(stageGen&&calm&&!drivingFast&&(!compact||(++stagePace%3===0))){
       if(stageGen.next().done)stageGen=null
     }
     if(martLinking&&mart&&!mart.inside&&distTo(shopDoor)>32)mart.room.visible=false
   }
   firstStreet=false;
   if(!approach&&distTo(fastlaneDoor)>9.6)studio.retire();
   if(compact&&!approach&&!den.inside&&!carrying()&&distTo(liftDoor)>36){
     den.retire();upstairs=false
   }
   if(!compact||calm||approach){
     studio.prepare(renderer,light);
     mart?.prime(renderer,light)
   }
   // A courier needs the suite as soon as the basement lights come off.
   // After delivery, the old 43 m radius also covered the shop and till.
   if(!upstairs&&!mart?.below&&api.has('parcel')&&(carrying()||distTo(liftDoor)<(car?32:21))){
     upstairs=den.prepare(renderer,light)
   }
   light.draw(renderer,...args);
   lastRenderWork=performance.now()-now;
   lastRenderAt=now
 }
 return {lighting:light,render,portrait:hero.root,update,action,arrive,chart,listener,items,equip,recover:rescue,atmosphere,photoMode,
   cancelDoor(){if(!chase){gesture?.cancel();if(gesture?.cancelled)guest.cancel()}},
   get weapons(){return freeHands()?kit:null},
   get upstairs(){return studio.active},
   get inside(){return indoorsNow()},
   pauseFilm:studio.pauseFilm,
   leaveOffice(){if(!studio.active)return false;studio.down();return true},
   get wheel(){return studio.active||chase||mart?.below||((car||gesture)&&api.mobile())?null:kit},
   get vehicle(){return car?.root},get character(){return hero.root},
   get locked(){return !!chase||mart?.lost},get caught(){return !!chase?.cinematic||mart?.lost},get entering(){return !!(gesture||stopping||guest.busy||approach)},get soundPan(){return den.inside?den.soundPan():0},get ambience(){return den.inside?den.muffled:mart?.inside?mart.depth:listen()},get soundArea(){return mart?.inside?'shop':den.inside?'penthouse':'city'},get motorSpeed(){return car&&!chase?.finishing&&!mart?.inside&&!den.inside?velocity:null},get speed(){return velocity},dispose(){stageGen?.return();stageGen=null;tape.dispose();routeStyle.remove();studio.dispose();groceries.return();mart?.dispose();den.dispose();chase?.dispose();pool.dispose?.();town.dispose?.()},snapshot:()=>({berth:shuttle.pier,x:p.x,z:p.z,yaw:heading,fare,guest:fare?[residents[0].root.position.x,residents[0].root.position.z]:null,side:car?.side,props:props.snapshot(),seat:pool.cars.indexOf(car),cars:pool.cars.map(({root})=>[root.position.x,root.position.z,root.rotation.y])})}
}
