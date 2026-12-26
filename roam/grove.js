import {B} from './seams.js';
import {overalls} from './mine.js';
import {workClothes,joiner} from './joiner.js';
import {teaReply} from './encounters.js';

// Check the whole footprint, including short steps at the water's edge.
// Broad hooves cannot balance on the centre of one floating block.
export function footing(get,liquid,x,y,z){
 const u=floor(x-.446),v=floor(z-.446),endX=floor(x+.446),endZ=floor(z+.446);
 for(let i=u;i<=endX;i++)for(let k=v;k<=endZ;k++){
   if(!get(i,y-1,k)||get(i,y,k)||get(i,y+1,k)||y<6&&liquid(i+.5,k+.5))return false
 }
 return true
}
const floor=Math.floor;
export const keeperMark={x:2.78,z:12.35,name:'Yui',icon:'person'};

// Small block rigs share one geometry and a palette of dyed timber and wool.
export function creatures(T,scene,api,get,liquid,canReach,cloth,pack){
 const {PI,sin,cos,hypot,atan2,min,max,exp}=Math;
 const cube=new T.BoxGeometry(),paints=new Map();
 function joint(parent,x,y,z){
   const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o
 }
 function add(root,c,x,y,z,w,h,d){
   if(!paints.has(c))paints.set(c,new T.MeshLambertMaterial({color:c}));
   const o=new T.Mesh(cube,paints.get(c));o.castShadow=true;o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o);return o
 }
 // Cool skylight under the boughs. Keep the long sun shadows aligned
 // with the bright opening above the western bank.
 const dome=new T.HemisphereLight(0xb2cff9,0xfac1a8,1.51);scene.add(dome);
 const sun=new T.DirectionalLight(0xffe1b6,4.77);sun.position.set(-39,38,-28);sun.castShadow=true;
 const mobileShadow=scene.userData.touchAuto||scene.userData.lowPower;
 const resolution=mobileShadow?1024:api.mobile()?1536:2048;
 sun.shadow.mapSize.set(resolution,resolution);
 if(mobileShadow){sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true}
 Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:132});
 sun.shadow.bias=-.00012;sun.shadow.normalBias=.023;scene.add(sun);
 const blue=0x1b424c,ink=0x2c2022,ochre=0xcc8449,rust=0xb53119,gold=0xf2ac37,cream=0xffefd4;
 // Keep one draw per joint, including embroidery and individual whiskers.
 const material=new T.MeshLambertMaterial();
 material.onBeforeCompile=cloth;
 function bind(...nodes){
   for(const node of nodes){
     const parts=node.children.filter(b=>b.isMesh);
     const mesh=new T.InstancedMesh(cube,material,parts.length);
     parts.forEach((b,i)=>{
       b.updateMatrix();mesh.setMatrixAt(i,b.matrix);mesh.setColorAt(i,b.material.color);
       node.remove(b)
     });
     mesh.castShadow=mesh.receiveShadow=true;node.add(mesh)
   }
 }
 function person(coat,hood,role){
   const keith=role==='Keith',builder=role==='Moss';
   const root=joint(scene,0,0,0),head=joint(root,0,1.55,0);
   add(root,coat,0,1.004,0,.55,.68,.33);add(root,ink,0,.78,0,.59,.096,.34);
   add(root,gold,0,.78,-.181,.125,.096,.026);
   const skin=keith?0xbe7950:ochre;
   add(head,skin,0,.05,-.017,.497,.49,.483);
   if(keith){
     // A stepped wool cuff, close beard, folded collar and dotted KM.
     add(head,hood,0,.259,0,.531,.121,.535);
     add(head,0x141416,0,.332,0,.446,.047,.456);
     add(head,0x25252a,0,.206,0,.556,.082,.556);
     for(let i=-5;i<=5;i++){
       add(head,hood,i*.048,.206,-.279,.017,.073,.005);
       add(head,hood,i*.048,.206,.279,.017,.073,.005)
     }
     add(head,hood,0,.036,.216,.498,.27,.095);
     add(head,hood,0,-.168,-.205,.222,.063,.12);
     add(head,hood,0,-.071,-.265,.177,.025,.025);
     add(head,cream,0,-.1,-.263,.12,.022,.018);
     add(head,hood,0,.047,-.284,.044,.016,.019);
     add(root,0xfff9e8,0,1.064,-.167,.134,.542,.018);
     for(const side of [-1,1]){
       add(root,0x83868b,side*.074,1.032,-.174,.012,.464,.018);
       add(root,0x40434b,side*.104,1.274,-.176,.095,.126,.041);
       add(head,skin,side*.261,-.003,-.117,.061,.111,.092);
       // Octagonal glasses keep the timber silhouette and round wire profile.
       const x=side*.11;
       for(let j=0;j<8;j++){
         const a=j*Math.PI/4;
         add(head,ink,x+.083*sin(a),.038+.083*cos(a),-.287,.081,.016,.017).rotation.z=-a
       }
       add(head,ink,side*.214,.048,-.287,.058,.016,.017);
       add(head,ink,side*.256,.048,-.201,.017,.016,.189);
       add(head,ink,side*.095,-.086,-.267,.027,.035,.023);
       add(head,ink,side*.103,.145,-.261,.114,.022,.017)
     }
     add(head,gold,.273,-.073,-.151,.019,.065,.023);
     add(head,gold,.315,-.073,-.12,.019,.065,.023);
     for(const y of [-.048,-.098])add(head,gold,.294,y,-.135,.068,.018,.021).rotation.y=-.60;
     for(const [x,y] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]])
       add(root,cream,(x-2)*.059,1.105-y*.059,.168,.029,.029,.013)
   }else if(builder)workClothes(add,root,head);
   else if(role==='Bea')overalls(add,root,head);
   else{
     add(head,hood,0,.271,.012,.548,.157,.538);
     add(head,hood,0,.046,.169,.556,.37,.229);
     add(head,hood,-.16,.152,-.244,.17,.119,.041);
     add(head,rust,0,-.185,-.029,.59,.126,.542);
     // Straw brim with a stitched edge and a cherry pinned to the ribbon.
     add(head,0xc4812c,0,.284,0,.919,.063,.799);
     add(head,0xf0b84b,0,.33,0,.84,.063,.71);
     add(head,0xe4a139,0,.411,0,.621,.14,.566);
     add(head,rust,0,.383,0,.642,.072,.582);
     for(let i=-6;i<=6;i++)add(head,cream,i*.067,.285,-.401,.037,.014,.009);
     add(head,0xffb4b8,-.307,.391,-.319,.185,.077,.052);
     add(head,0xffadc1,-.307,.391,-.32,.076,.171,.062);
     add(head,gold,-.307,.392,-.351,.056,.056,.025);
     for(const side of [-1,1]){
       add(head,hood,side*.235,.04,-.213,.056,.222,.124);
       add(head,ink,side*.124,.118,-.263,.095,.017,.022);
       add(head,0xea8a60,side*.167,-.03,-.257,.084,.044,.016);
       add(root,0xf9c585,side*.181,1.064,-.175,.027,.446,.021);
       add(root,0x4c8082,side*.149,.884,-.187,.09,.037,.026)
     }
     add(root,0x264553,0,1.076,-.176,.332,.36,.019);
     add(root,rust,-.081,1.279,-.203,.123,.218,.042).rotation.z=-.35;
     add(root,gold,0,1.093,-.211,.052,.052,.029);
     add(root,cream,0,1.093,-.198,.106,.023,.03);
     add(root,cream,0,1.093,-.198,.023,.106,.03);
     add(root,0x804126,0,1.08,.21,.414,.412,.162);add(root,ochre,0,1.186,.298,.435,.181,.081);
     add(root,gold,0,1.107,.344,.06,.108,.036);
   }
   const legs=[],arms=[],eyes=!role?joint(head,0,0,0):null;
   for(const side of [-1,1]){
     add(head,cream,side*(keith?.11:.126),.041,-.264,keith?.077:.104,.079,.035);
     add(eyes||head,ink,side*.104,.041,-.282,keith?.045:.052,.079,.013);
     add(eyes||head,cream,side*.104-.009,.066,-.291,.018,.019,.009);
     const arm=joint(root,.36*side,1.298,0),leg=joint(root,side*.139,.712,0);
     add(arm,coat,0,-.235,0,.188,.51,.25);
     if(builder)add(arm,cream,0,-.362,0,.2,.14,.258);
     add(arm,skin,0,-.56,0,.19,.179,.222);
     add(arm,keith?0x323842:blue,0,-.465,0,.195,.061,.26);
     add(leg,keith?0x303c52:blue,0,-.33,0,.237,.646,.27);
     add(leg,ink,0,-.614,-.029,.254,.192,.345);legs.push(leg);arms.push(arm)
   }
   if(eyes)bind(eyes);
   bind(root,head,...arms,...legs);
   function gait(time,step,jump,swipe){
     legs.forEach((el,i)=>{
       const a=(i?-1:1)*(step*sin(time)*.76+jump*.4);
       el.rotation.x=a;arms[i].rotation.x=-a+(i?swipe*1.25:0)
     })
   }
   return {root,head,arms,legs,eyes,gait}
 }
 const hero=person(0x1b202a,0x17171a,'Keith'),keeper=person(0xb96831,0x512b25);
 const moss=joiner(scene,api,person(0x426b58,ink,'Moss'),add,joint,bind,get,canReach);
 const pin=joint(hero.root,.201,1.165,-.177);
 add(pin,0xffa5b7,0,0,0,.086,.034,.021);
 add(pin,0xf88aa7,0,0,0,.035,.087,.022);
 add(pin,gold,0,0,-.016,.025,.025,.017);
 bind(pin);
 const {x:kx,z:kz}=keeperMark;
 keeper.root.position.set(kx,6,kz);keeper.root.rotation.y=Math.PI;
 const mouth=add(keeper.head,ink,0,-.069,-.265,.099,.016,.019);
 const lids=joint(keeper.head,0,.041,-.296);
 for(const side of [-1,1]){
   add(lids,ochre,side*.127,0,0,.11,.086,.01);
   add(lids,ink,side*.127,-.016,-.008,.102,.013,.01);
   add(keeper.head,ink,side*.054,-.057,-.266,.022,.018,.018)
 }
 bind(lids);
 const board=joint(keeper.arms[1],0,-.61,0);
 add(board,0x205863,0,-.11,.037,.32,.084,.306);
 add(board,0x60dca6,0,-.115,.044,.299,.104,.284);
 for(const s of [-1,1]){
   add(board,gold,s*.136,-.11,.037,.025,.11,.303);
   for(const row of [-1,1])add(board,cream,s*.05,-.174,.033+.074*row,.117,.018,.032).rotation.y=-s*.57
 }
 bind(board);
 // A red collar bell caught under the footbridge. The cord follows its
 // plank. If someone takes the plank, the bell comes to rest on the bed.
 function bell(parent,x,y,z,size){
   const b=joint(parent,x,y,z);
   add(b,gold,0,0,0,.24,.205,.24);
   add(b,0xffdb75,0,.104,0,.14,.064,.14);
   add(b,ink,0,-.036,0,.25,.027,.25);
   add(b,gold,0,-.096,0,.192,.099,.192);
   add(b,rust,0,.174,0,.06,.1,.056);
   add(b,cream,.095,.036,-.08,.059,.034,.089);
   bind(b);b.scale.setScalar(size);
   return b
 }
 const foundBell=bell(scene,.5,4.3,6.63,1.16);
 const cord=add(foundBell,rust,0,.408,0,.049,.432,.046);
 let rang=false;
 function ring(pan,volume){
   if(!api.audible||!api.output)return;
   const ctx=api.output.context,now=ctx.currentTime,ear=ctx.createStereoPanner?.();
   if(ear){ear.pan.value=pan;ear.connect(api.output)}
   for(const [hz,amp,delay] of [[1468,.043,0],[3789,.013,0],[1847,.023,.085]]){
     const oscillator=ctx.createOscillator(),gain=ctx.createGain(),start=now+delay;
     oscillator.frequency.value=hz;oscillator.connect(gain);gain.connect(ear||api.output);
     gain.gain.setValueAtTime(0,start);
     gain.gain.linearRampToValueAtTime(amp*volume,start+.005);
     gain.gain.exponentialRampToValueAtTime(.00001,start+.45);
     oscillator.start(start);oscillator.stop(start+.46);
     oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();if(delay)ear?.disconnect()}
   }
 }
 // A short call, with a low fundamental and a nasal harmonic that
 // falls away as the mouth closes. The game bus handles mute and fades.
 function low(){
   if(!api.audible||!api.output)return;
   const ctx=api.output.context,t=ctx.currentTime;
   const voice=ctx.createOscillator(),mouth=ctx.createBiquadFilter(),env=ctx.createGain();
   voice.type='triangle';mouth.type='lowpass';mouth.Q.value=3.7;
   voice.frequency.setValueAtTime(157,t);
   voice.frequency.linearRampToValueAtTime(201,t+.16);
   voice.frequency.exponentialRampToValueAtTime(122,t+.74);
   mouth.frequency.setValueAtTime(578,t);mouth.frequency.linearRampToValueAtTime(271,t+.68);
   env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(.069,t+.13);
   env.gain.linearRampToValueAtTime(.053,t+.48);env.gain.exponentialRampToValueAtTime(.0001,t+.79);
   voice.connect(mouth);mouth.connect(env);env.connect(api.output);
   voice.onended=()=>{voice.disconnect();mouth.disconnect();env.disconnect()};
   voice.start(t);voice.stop(t+.8)
 }
 // Long hind feet, folding ears and a short white tail distinguish the
 // hares on the two banks even when they're still.
 function hare(root,head,coat){
   const ears=[],legs=[];
   add(root,coat,0,.282,.029,.377,.373,.526);
   add(root,cream,0,.257,-.149,.304,.304,.228);
   add(head,coat,0,0,0,.38,.344,.358);
   add(head,cream,0,-.068,-.166,.284,.161,.139);
   add(head,0xc36762,0,-.022,-.245,.075,.05,.027);
   for(const side of [-1,1]){
     add(head,ink,side*.142,.046,-.172,.058,.08,.05);
     add(head,0xfff8de,side*.15,.067,-.199,.022,.028,.011);
     const ear=joint(head,side*.098,.133,.019);ears.push(ear);
     add(ear,coat,0,.197,0,.118,.393,.088);
     add(ear,0xe68c86,0,.188,-.044,.067,.281,.012);
     add(ear,0x5e4237,0,.394,0,.102,.058,.077);
     const leg=joint(root,side*.142,.153,.143);legs.push(leg);
     add(leg,coat,0,.014,0,.15,.263,.241);
     add(leg,cream,0,-.102,-.082,.13,.108,.35);
     add(root,cream,side*.082,.106,-.188,.095,.207,.13)
   }
   const tail=joint(root,0,.298,.304);
   add(tail,cream,0,0,0,.152,.159,.144);
   bind(root,head,tail,...ears,...legs);
   return {tail,legs,ears}
 }
 const pets=[];
 for(const [i,x,z] of [[0,-2.7,16],[1,-4.9,19],[2,4.7,-3],[3,1.77,-15],[4,-11.7,10.4]]){
   const root=joint(scene,x,6,z),head=joint(root,0,.562,-.256),tone=i%2?cream:0xe3731c;
   if(i===1||i===3){
     const parts=hare(root,head,i===1?0x9f7360:cream);
     pets.push({root,head,...parts,x,z,i,stroke:0,stride:0,pace:0});
     continue
   }
   add(root,tone,0,.34,0,.45,.405,.659);add(head,tone,0,0,0,.497,.419,.386);
   add(root,cream,0,.242,-.286,.32,.226,.125);
   add(head,cream,0,-.098,-.19,.33,.161,.175);add(head,ink,0,-.04,-.274,.09,.061,.053);
   const legs=[];
   for(const side of [-1,1]){
     add(head,tone,side*.169,.257,0,.142,.181,.15);
     add(head,ink,side*.17,.361,0,.091,.076,.117);
     add(head,0xffb39a,side*.169,.264,-.076,.069,.086,.016);
     add(head,cream,side*.203,-.081,-.132,.122,.119,.152);
     add(head,ink,side*.14,.031,-.202,.051,.069,.033);
     add(head,cream,side*.14+.009,.049,-.223,.015,.021,.011);
     for(const j of [-1,1]){
       const leg=joint(root,side*.151,.215,j*.209);
       add(leg,ink,0,-.091,0,.132,.248,.132);
       add(leg,tone,0,-.011,0,.141,.139,.141);
       add(leg,ink,0,-.171,-.046,.136,.086,.113);legs.push(leg)
     }
   }
   const tail=joint(root,0,.393,.242);
   add(tail,tone,0,.025,.213,.197,.207,.45);
   add(tail,tone,0,.025,.343,.233,.233,.241);
   add(tail,cream,0,.025,.509,.19,.193,.121);
   add(tail,cream,0,.025,.594,.12,.125,.061);
   bind(root,head,tail,...legs);
   const collar=!i&&add(root,rust,0,.413,-.251,.471,.072,.251);
   pets.push({root,head,legs,tail,collar,x,z,i,stroke:0,stride:0,pace:0})
 }
 // Two neighbours on the east pasture and a second pair beyond the water.
 // Feet use the same edited column and flood tests as the fox and hares.
 function grazer(x,z,calf,field,young=false){
   const i=pets.length,root=joint(scene,x,6,z),head=joint(root,0,1.09,-.626);
   const eyes=joint(head,0,.043,0),legs=[],listening=[],butter=0xffdea0,red=0x9f4c2f,hoof=0x392431;
   const wool=calf?red:cream,skin=calf?0xd88858:0x74503c;
   add(root,wool,0,.799,0,.8,.65,1.19);
   add(root,calf?cream:0xe2d4bb,0,.678,.029,.743,.432,1.247);
   add(head,skin,0,0,0,.646,.589,.56);
   add(head,calf?0xf1a58d:0xb78c68,0,-.134,-.306,.466,.233,.207);
   add(head,cream,0,.22,-.184,calf?.193:.681,calf?.287:.242,.31);
   for(const s of [-1,1]){
     add(eyes,ink,s*.208,0,-.291,.079,.096,.043);
     add(eyes,cream,s*.193,.026,-.317,.027,.027,.012);
     add(head,hoof,s*.105,-.142,-.414,.052,.048,.022);
     const ear=joint(head,s*.283,.17,-.04);
     add(ear,skin,s*.097,0,0,.233,.124,.158);
     add(ear,calf?0xfbcca7:0xf4c8ba,s*.11,-.008,-.081,.153,.069,.019);
     add(ear,calf?0x95412a:0x77513c,s*.204,0,0,.04,.118,.124);
     bind(ear);listening.push(ear);
     add(head,calf?0xd77a52:0xa87b56,s*.249,-.058,-.284,.127,.031,.014);
     if(calf){
       add(head,butter,s*.236,.35,.039,.097,.192,.109);
       add(root,cream,s*.411,.89,.146*s,.032,.481,.519);
       add(root,cream,s*.406,1.041,.146*s+.2,.028,.164,.47);
       add(root,0x7f3924,s*.408,.613,.387*s,.029,.109,.149);
       add(root,0xb16540,s*.414,.903,-s*.377,.033,.159,.225);
       if(s>0)add(head,cream,.031,.117,-.293,.105,.188,.031)
     }else{
       for(let k=-2;k<=2;k++){
         const y=.896+.032*cos(k*1.9);
         add(root,k%2?cream:0xf8eed7,s*.321,y,.243*k,.29,.491+.09*cos(k*1.9),.245);
         add(root,k%2?0xe3d1b9:0xefdfc6,s*.363,y-.214,.243*k,.227,.25,.222);
         add(root,k%2?0xffefce:0xf6e4c0,s*.191,y+.228,.243*k,.386,.199,.248)
       }
       add(head,cream,s*.252,.238,-.018,.201,.273,.478)
     }
     for(const end of [-1,1]){
       const leg=joint(root,s*.251,.513,end*.389);
       add(leg,skin,0,-.172,0,.187,.46,.214);
       add(leg,hoof,0,-.449,-.027,.202,.128,.239);
       legs.push(leg)
     }
   }
   const tail=joint(root,0,.999,.651);
   add(tail,wool,0,calf?-.186:0,0,.118,calf?.429:.222,.139);
   if(calf)add(tail,ink,0,-.429,0,.172,.161,.156);
   else{
     add(root,0x227877,0,1.023,-.463,.86,.188,.117);
     add(root,gold,0,.722,-.637,.19,.225,.153)
   }
   bind(root,head,eyes,tail,...legs);
   root.scale.setScalar((calf?1:.84)*(young?.52:field==='orchard'?1.09:1));
   root.rotation.y=PI*.69;
   const pet={root,head,eyes,tail,legs,listening,x,z,i,bend:0,kind:calf?'calf':'sheep',field,stroke:0,stride:0,pace:0,young,fed:0};
   pets.push(pet);return pet
 }
 grazer(3.77,23.91,false,'east');grazer(6.69,18.77,true,'east');
 grazer(-6.9,-8.3,true,'west');grazer(-4.79,-6.07,false,'west');
 grazer(7.02,22.63,true,'orchard');grazer(5.72,26.38,false,'orchard');
 const herd='km.vale.herd.';
 function birth(kind,parent){
   const calf=kind==='calf',x=calf?6.42:4.95,z=calf?21.7:25.24;
   const child=grazer(x,z,calf,'young',true);
   const adult=parent||pets.find(a=>a.kind===kind);
   child.parent=adult;
   const pos=adult.root.position;
   for(const [i,k] of [[1.58,0],[-1.58,0],[0,1.58],[0,-1.58]]){
     if(footing(get,liquid,pos.x+i,Math.round(pos.y),pos.z+k)){
       child.root.position.set(pos.x+i,pos.y,pos.z+k);break
     }
   }
 }
 for(const kind of ['calf','sheep'])if(api.storage.getItem(herd+kind))birth(kind);
 function feed(a){
   if(!pack.consume(B.fruit))return;
   const calf=a.kind==='calf';
   api.foley('fruit',.41);a.stroke=1;a.fed=85;
   if(calf)low();else ring(0,.48);
   if(api.storage.getItem(herd+a.kind)){
     api.note(calf?'The calf takes the entire thing. Including the sticker.':'She goes straight back to checking your pockets.',2.1);return
   }
   const pair=pets.find(b=>b!==a&&b.kind===a.kind&&b.fed>0&&a.root.position.distanceTo(b.root.position)<6);
   if(!pair){
     api.note(calf?'Lead another cow over with an apple and feed them both.':'Find her a mate. A second apple should do it.',3.2);
     return
   }
   a.fed=pair.fed=0;birth(a.kind,a);
   api.storage.setItem(herd+a.kind,'1');
   api.note(calf?'A new calf. It’s got her ears.':'A lamb! It’s already after your map.',3.1);ring(.16,.64)
 }
 const charm=bell(pets[0].root,0,.334,-.353,.41);
 // A stepped contact patch pins each moving figure to the voxel below it.
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x241522,transparent:true,opacity:.18,depthWrite:false,toneMapped:false}),(pets.length+5)*3);
 shadows.frustumCulled=false;scene.add(shadows);
 const stub=new T.Object3D();stub.rotation.x=-Math.PI/2;
 function contact(pos,width){
   let y=floor(pos.y+.04);
   while(y>0&&!get(floor(pos.x),y-1,floor(pos.z)))y--;
   if(y<5.74||pos.y-y>4)return;
   const size=width/(1+max(0,pos.y-y)*.31);
   stub.position.set(pos.x+.08,y+.014,pos.z-.035);
   for(let i=0;i<3;i++){
     stub.scale.set(size*(1-i*.26),size*(.46+i*.21),1);
     stub.updateMatrix();shadows.setMatrixAt(shadows.count++,stub.matrix)
   }
 }
 let recovered=api.has('vale-bell');
 let stroking=null;
 let offer=0,bow=0,point=0,listen=0,tilt=0,heardBell=false,closest=null,tame=api.has('grove-fox'),fed=api.storage.getItem('km.yui.gift')==='yes';
 const invitation='Tea’s in the little house across the river. Here, take a springboard. I usually go in through the roof.',question='Did you leave me any tea?';
 const {full:leftTea,empty:drankTea}=teaReply;
 const ringing='Oh, listen. I can hear him coming again.';
 function talk(){
   const tea=api.storage.getItem('km.valley.tea');
   if(!fed){
     api.speak('Yui',invitation,'Take the springboard',()=>{
       fed=true;bow=1;api.foley('wood',.33);api.gift();api.storage.setItem('km.yui.gift','yes')
     })
   }else if((tea==='empty'||tea==='full')&&api.storage.getItem('km.yui.tea')!==tea){
     const full=tea==='full';
     api.speak('Yui',question,full?'I left you a cup.':'I drank it all.',()=>{
       api.speak('Yui',teaReply[tea])
     })
   }else api.speak('Yui',tame&&recovered?ringing:'That fox stole my bed. I tried to sleep outside, but apparently there are monsters nearby.')
 }
 // Stop at the animal’s shoulder. Never block a jump over it, or
 // movement away if a respawn put us inside its footprint.
 function obstructs(p,dx,dz,radius){
   if(moss.obstructs(p,dx,dz,radius))return true;
   const q=keeper.root.position,u=p.x-q.x,v=p.z-q.z;
   if(p.y<q.y+1.91&&p.y+1.56>q.y&&u*dx+v*dz<0&&(u+dx)**2+(v+dz)**2<(radius+.36)**2)return true;
   for(const pet of pets){
     if(!pet.kind)continue;
     const q=pet.root.position,x=p.x-q.x,z=p.z-q.z;
     if(p.y>=q.y+1.3||p.y+1.51<=q.y||x*x+z*z>3)continue;
     // Follow the shoulder and nose as the animal turns. Leave room to
     // pass its flank, even if the grazer backs up against a tree.
     const scale=pet.root.scale.x,a=pet.root.rotation.y,s=sin(a),c=cos(a);
     const along=max((-.76-.16*pet.bend)*scale,min(.29*scale,(x+dx)*s+(z+dz)*c));
     const u=x-along*s,v=z-along*c,limit=radius+.385*scale;
     if(u*dx+v*dz<0&&(u+dx)**2+(v+dz)**2<limit*limit)return true
   }
   return false
 }
 let shadowClock=-1;
 function update(dt,t,p,yaw,pitch,bob,step,jumping,swing,third){
   if(sun.shadow.autoUpdate===false&&(shadowClock<0||t-shadowClock>=(scene.userData.lowPower?1/10:1/15)||t<shadowClock)){
     sun.shadow.needsUpdate=true;shadowClock=t
   }
   shadows.count=0;
   hero.root.visible=third;
   pin.visible=api.has('valley-letter');
   if(third){
     contact(p,1.02);hero.root.position.copy(p);hero.root.rotation.set(0,yaw,0,'YXZ');hero.head.rotation.x=pitch;
     hero.gait(bob,step,jumping,stroking?sin(PI*stroking.stroke):swing)
   }
   let bed=4;while(bed>0&&!get(0,bed-1,6))bed--;
   cord.visible=get(0,5,6)===2;
   foundBell.position.y=cord.visible?4.29:bed+.18;
   foundBell.visible=!recovered&&!get(0,floor(foundBell.position.y),6);
   foundBell.rotation.z=cord.visible&&!api.reduced?.061*sin(t*2):0;
   charm.visible=recovered&&tame;
   charm.rotation.z=api.reduced?0:sin(pets[0].stride)*.32;
   const reach=foundBell.visible&&p.y<4.55&&foundBell.position.distanceTo(p)<2.82&&
     canReach(.5,foundBell.position.y,6.63);
   if(reach&&!rang&&dt){rang=true;ring(0,.31)}
   const dx=kx-p.x,dz=kz-p.z,near=hypot(dx,dz),d=atan2(dx,dz)-keeper.root.rotation.y;
   const angle=atan2(sin(d),cos(d));
   keeper.root.rotation.y+=angle*(1-exp(-dt*5));
   const line=api.spokenLine,at=api.spokenTime('Yui'),voice=api.mouth('Yui');
   const giving=line===invitation,ringingNow=line===ringing&&at>=0;
   const fox=pets[0].root.position;
   if(!ringingNow)heardBell=false;
   else if(at>1.18&&!heardBell){
     heardBell=true;ring(max(-.8,min(.8,(cos(yaw)*(fox.x-p.x)-sin(yaw)*(fox.z-p.z))*.37)),.88)
   }
   // Her eyes go across the river before the arm reaches out. On the
   // return she listens for the collar and follows the fox in the grass.
   const weight=1-exp(-dt*9);
   const roof=giving&&(at>.19&&at<1.65||at>4.6&&at<5.48)||line===leftTea&&at>2.18&&at<3.7;
   const aside=line===drankTea&&at>.76||line===leftTea&&at>.28&&at<1.24;
   point+=((roof?1:0)-point)*weight;
   listen+=((ringingNow&&at>.71?1:0)-listen)*weight;
   tilt+=((line===question?.14:aside?-.17:0)-tilt)*weight;
   bow=max(0,bow-dt);
   const presenting=giving&&(at>2.04||at<0);
   offer+=((fed?0:presenting?1:near<3.2?.36:0)-offer)*weight;
   board.visible=!fed;
   const aimX=kx-(listen>.01?fox.x:14),aimZ=kz-(listen>.01?fox.z:-11.5);
   const turn=atan2(aimX,aimZ)-keeper.root.rotation.y;
   const glance=max(-.94,min(.94,atan2(sin(turn),cos(turn))))*max(point,listen);
   const left=max(0,-glance)*point*(fed?1:0),right=max(0,glance)*point;
   keeper.arms[1].rotation.x=.14+offer*1.48+left*1.61;
   keeper.arms[1].rotation.z=-.116*offer+.41*left;
   keeper.arms[0].rotation.x=.065+(api.reduced?0:.05*sin(t*2))+right*1.72+listen*.64;
   keeper.arms[0].rotation.z=-.38*right;
   keeper.eyes.position.x=-.026*glance;
   keeper.head.rotation.y=max(-.61,min(.61,angle))*.72+glance*.81;
   keeper.head.rotation.x=(api.reduced?0:.021*sin(t*2)-.28*sin(PI*bow))+.12*point-.49*listen-.081*offer+.051*voice;
   keeper.head.rotation.z=tilt-.125*listen;
   lids.visible=!api.reduced&&((t+.13*sin(t*1.82))%4.58<.117||bow>.35&&bow<.61);
   mouth.scale.y=.016+.055*voice;mouth.scale.x=.104-.027*voice;
   let floorY=floor(keeper.root.position.y);
   while(floorY>0&&!get(2,floorY-1,12))floorY--;
   while(get(2,floorY,12))floorY++;
   keeper.root.position.y=floorY;
   contact(keeper.root.position,.92);
   const atBench=moss.update(dt,t,p,yaw,pitch,contact);
   if(stroking&&(!stroking.stroke||step>.47||jumping))stroking=null;
   closest=null;let best=2.57;
   for(const pet of pets){
     const {root,head,legs,tail,ears,collar,x,z,i}=pet;
     const lead=pet.kind&&pack.selected===B.fruit&&Math.abs(p.y-root.position.y)<3.1;
     if(pet.fed>0)pet.fed=max(0,pet.fed-dt);
     const pos=root.position,dist=hypot(pos.x-p.x,pos.z-p.z),follow=!i&&tame&&p.y>2||lead&&dist<9||pet.young;
     const grazing=pet.kind&&!follow&&!api.reduced&&sin(t*(pet.kind==='calf'?.72:1.15)+i)>.12;
     const retreat=pet.kind&&!follow&&dist<(pet.kind==='calf'?2.12:1.85)&&!pet.stroke;
     const flee=retreat||!pet.kind&&dist<4&&step>.92&&!follow,curious=dist<2.52&&!flee;
     const orbit=pet.kind?.36:1;
     const byBoots=!i&&follow&&ringingNow;
     const parent=pet.parent?.root.position;
     const lane=i%2?1:-1;
     const goalX=parent?parent.x+lane*1.09:lead?p.x+lane*.89*cos(yaw)+1.6*sin(yaw):p.x-1.18*cos(yaw);
     const goalZ=parent?parent.z+.906:lead?p.z-lane*.89*sin(yaw)+1.6*cos(yaw):p.z+1.18*sin(yaw);
     const tx=byBoots?kx-.86:follow?goalX:flee?pos.x+(pos.x-p.x)*1.63:x+orbit*1.97*cos(t*.51+i),
       tz=byBoots?kz-.12:follow?goalZ:flee?pos.z+(pos.z-p.z)*1.63:z+orbit*1.25*sin(t*.79+i);
     const a=atan2(pos.x-tx,pos.z-tz),dr=hypot(pos.x-tx,pos.z-tz);
     pet.stroke=max(0,pet.stroke-dt);
     const pause=(pet.stroke>0||curious&&!follow||grazing||lead&&dist<1.96||pet.young&&dr<.52)&&!retreat;
     const goal=pause?0:min(dr*2.3,follow?pet.kind?3.64:6.4:pet.kind?(retreat?1.84:.64):flee?4.3:1.54);
     pet.pace+=(goal-pet.pace)*(1-exp(-dt*11));
     // Store the hop phase independently of the ground sample so the
     // animal can't climb a two-block wall at the top of its stride.
     if(ears&&dt)pet.stride=(pet.stride+dt*(flee?3.75:2.13))%1;
     const spring=ears?max(0,sin(PI*min(1,pet.stride*1.44))):0;
     const speed=pet.pace*(ears?2.26*spring:1);
     const u=pos.x-speed*dt*sin(a),v=pos.z-speed*dt*cos(a);
     let ground=floor(pos.y+.02);
     while(ground>0&&!get(floor(u),ground-1,floor(v)))ground--;
     while(get(floor(u),ground,floor(v)))ground++;
     const water=liquid(u,v)&&ground<6;
     // A wide body needs two blocks of headroom. Refuse the step before
     // a shoulder reaches a new wall or the nose drops over a wet bank.
     const clear=!pet.kind||footing(get,liquid,u,ground,v);
     const moving=clear&&!water&&ground>=1&&ground<=pos.y+1.1&&max(Math.abs(u),Math.abs(v))<39;
     if(moving){
       pos.x=u;pos.z=v;pos.y+=(ground-pos.y)*(1-exp(-dt*18));
       if(!ears)pet.stride+=speed*dt*7
     }else if(pet.kind&&!footing(get,liquid,pos.x,Math.round(pos.y),pos.z)){
       // Only search when a player has actually dug under this animal.
       // Find a dry neighbouring square without stepping through a wall.
       for(const [dx,dz] of [[0,1],[-1,0],[0,-1],[1,0]]){
         const a=floor(pos.x)+dx+.5,b=floor(pos.z)+dz+.5,h=Math.round(pos.y);
         if(footing(get,liquid,a,h,b)){pos.set(a,h,b);break}
       }
     }else if(!pet.kind&&follow&&dist>8&&!jumping&&!liquid(p.x,p.z)){
       // Catch up on solid ground behind the player when a channel cuts the route.
       const bx=p.x+1.8*sin(yaw),bz=p.z+1.8*cos(yaw),ix=floor(bx),iz=floor(bz),iy=floor(p.y);
       if(get(ix,iy-1,iz)&&!get(ix,iy,iz))pos.set(bx,iy,bz)
     }
     contact(pos,pet.kind?1.523*root.scale.x:ears?.703:.91);
     const desired=byBoots&&dr<.32?atan2(pos.x-kx,pos.z-kz)-.68:curious||pet.stroke||retreat?atan2(pos.x-p.x,pos.z-p.z):a,d=desired-root.rotation.y;
     root.rotation.y+=atan2(sin(d),cos(d))*(1-exp(-dt*8));
     const lean=sin(PI*pet.stroke),slow=api.reduced?.21:1;
     const perk=i?0:listen;
     head.rotation.x+=((curious?.29:.067*sin(t*2.8+i))-.12*lean+perk*.31-head.rotation.x)*(1-exp(-dt*8));
     head.rotation.z=lean*.35*slow+perk*.26;
     if(pet.kind){
       const eating=pet.fed>83.8||grazing&&!curious&&!pet.stroke&&!flee;
       pet.bend+=((eating?1:0)-pet.bend)*(1-exp(-dt*5.4));
       const bend=pet.bend,chew=.048*sin(t*7.42+i)*bend;
       head.position.set(0,1.09-.706*bend+chew+.063*lean,-.652-.163*bend);
       const lift=curious||retreat?min(.29,max(-.23,(p.y+1.52-pos.y-head.position.y)*.65)):0;
       head.rotation.x=-1.07*bend+chew+.21*lean+lift*(1-bend);
       head.rotation.z=(pet.side||1)*lean*.215;
       const blink=max(0,1-10*Math.abs(pet.stroke-.68),1-9*Math.abs((t+.731*i)%4.4-.28));
       pet.eyes.scale.y=1-.82*blink*slow;
       for(let j=0;j<2;j++){
         const ear=pet.listening[j],side=j?1:-1;
         const flick=slow*Math.pow(max(0,sin(2.35*t+i+.73*j)),19);
         ear.rotation.z=side*((curious?.097:-.143)-.38*flick-.49*lean*(side===pet.side?1:.19));
         ear.rotation.y=side*(.08+.25*flick+.13*bend)
       }
       tail.rotation.z=sin(t*(pet.kind==='calf'?3.2:6.9)+i)*(.167+.57*lean)*slow;
       legs.forEach((o,j)=>o.rotation.x=(j===0||j===3?1:-1)*sin(pet.stride)*min(.46,speed*.68)*(moving?1:0))
     }else if(ears){
       const hop=moving?.269*spring*min(1,pet.pace*.78):0;
       // Keep the root on the ground. All the visible pieces rise together.
       for(const node of root.children){
         node.userData.restY??=node.position.y;
         node.position.y=node.userData.restY+hop
       }
       head.position.y=.479+hop-.103*lean;
       ears.forEach((ear,j)=>{
         ear.rotation.z=(j?1:-1)*(.134+lean*(j?.28:.93));
         ear.rotation.x=.097+.115*slow*sin(t*2.74+j*2.91)+hop*2.97+lean*.83
       });
       for(const leg of legs)leg.rotation.x=-hop*2.48;
     }else{
       head.position.z=-.256-.091*lean*slow;
       tail.rotation.x=-.4-.423*lean*slow;
       tail.rotation.y=sin(t*(curious?11:4)+i)*(.32+lean*.39)*slow;
       if(collar)collar.visible=tame;
       legs.forEach((o,j)=>o.rotation.x=(j===0||j===3?1:-1)*sin(pet.stride)*min(.58,speed*.47)*(moving?1:0));
     }
     if(dist<best&&Math.abs(p.y-pos.y)<2.35&&canReach(pos.x,pos.y+(pet.kind?.97*root.scale.x:.52),pos.z)){
       best=dist;closest=i
     }
   }
   shadows.instanceMatrix.needsUpdate=true;
   if(reach)return 'Take the bell';
   if(near<2.65&&Math.abs(p.y-floorY)<3&&canReach(kx,floorY+1.42,kz))return 'Talk to Yui';
   if(atBench)return 'Talk to Moss';
   const found=pets[closest];
   if(found?.kind){
     if(found.young)return found.kind==='calf'?'Scratch the little calf':'Pet the lamb';
     if(pack.selected===B.fruit&&!found.fed)return found.kind==='calf'?'Feed the cow':'Feed the sheep';
     return found.kind==='calf'?'Scratch the calf':'Pet the sheep'
   }
   if(closest!==null)return pets[closest].ears?'Pet the hare':!closest&&!tame?'Befriend the fox':'Pet the fox';
   return ''
 }
 function use(prompt){
   if(prompt==='Talk to Moss')return moss.talk();
   if(prompt==='Take the bell'&&!recovered){
     recovered=true;ring(0,.87);
     api.discover('vale-bell',tame?'You found the fox’s bell. He’s got it back on his collar.':'Tiny teeth marks on the cord. The fox might want this back.')
   }else if(prompt==='Talk to Yui'){
     talk()
   }else if(closest!==null){
     const friend=pets[closest];
     if(friend.kind){
       if(prompt.startsWith('Feed')&&pack.selected===B.fruit&&!friend.fed)return feed(friend);
       const calf=friend.kind==='calf',key='km.vale.'+friend.kind+'.'+friend.field,known=api.storage.getItem(key);
       api.note(calf?(known?'That’s the spot.':'The calf leans in. Wrong ear. Try the other one.'):(known?'She checks your pockets again.':'She eats the corner of your map.'),2.3);
       friend.side=known?1:-1;
       if(!known)api.storage.setItem(key,'yes');
       if(!calf)ring(0,.48);
       else low();
     }else if(!closest&&!tame){
       tame=true;api.discover('grove-fox',recovered?'The bell fits. The fox follows you.':'The little fox will follow you around the grove.')
     }else api.note(pets[closest].ears?'The hare folds one ear over your thumb.':'The fox leans into your hand.',1.7);
     stroking=friend;friend.stroke=1;api.foley('grass',.35);
     if(!closest&&recovered)ring(0,.87)
   }
 }
 function petHand(camera,held,elbow,pat,tips,thumb){
   if(!stroking||!stroking.stroke||api.reduced)return;
   const animal=stroking,side=animal.side||1;
   const rub=.043*sin(animal.stroke*PI*5);
   if(animal.kind){
     touch.set(side*.136,.06+rub,-.108);
     animal.listening[side===1?1:0].localToWorld(touch)
   }else{
     touch.set(side*.186,.16+rub,-.19);
     animal.head.localToWorld(touch)
   }
   touch.sub(camera.position);
   if(touch.dot(camera.getWorldDirection(forward))<.35)return;
   const f=min(1,sin(PI*animal.stroke)*1.48);
   touch.setLength(.83).add(camera.position);
   // The fingertips follow the ear. The wrist rises and the elbow drops
   // on each return stroke so the forearm never crosses the animal's face.
   const sideOfView=animal.kind?-side:1,ratio=min(1,camera.aspect);
   offset.set(sideOfView*(.36+.17*ratio+.6*rub),-.28+.8*rub,-.43).applyQuaternion(camera.quaternion).add(camera.position);
   forward.subVectors(touch,offset).normalize();
   turn.setFromUnitVectors(axis,forward);
   held.quaternion.slerp(turn,f);
   const width=.61;
   held.scale.lerp(offset.set(width,width,.623),f);
   offset.set(0,-.016*width,-.2).applyQuaternion(held.quaternion);
   held.position.lerp(touch.sub(offset),f);
   pat.visible=elbow.visible=true;
   thumb.position.x=-.086*sideOfView;
   pat.scale.z=.57+.43*f;
   pat.position.z=-.174*(1-pat.scale.z);
   for(let i=0;i<3;i++)tips[i].rotation.x=-.55+.09*i+rub*5;
   offset.set(0,-.105,.256);held.localToWorld(offset);
   touch.set(sideOfView*(.31+.19*ratio),-.78,-.196).applyQuaternion(camera.quaternion).add(camera.position);
   forward.subVectors(offset,touch);
   elbow.position.lerpVectors(offset,touch,.5);
   elbow.scale.set(.136,.151,forward.length()+.059);
   elbow.quaternion.setFromUnitVectors(axis,forward.normalize())
 }
 const touch=new T.Vector3(),forward=new T.Vector3(),offset=new T.Vector3();
 const turn=new T.Quaternion(),axis=new T.Vector3(0,0,-1);
 function occupied(i,j,k){
   const y=keeper.root.position.y;
   return i===2&&k===12&&j>=y&&j<y+2||moss.occupied(i,j,k)
 }
 function facingPet(){
   const pet=pets[closest];
   if(!pet)return false;
   const q=pet.root.position;
   return canReach(q.x,q.y+(pet.kind?.97*pet.root.scale.x:.52),q.z,.91)
 }
 return {facingPet,kit:{add,bind,joint,person,material,cube,sun,dome,hero},update,use,obstructs,occupied,yui:keeper.root.position,moss:moss.position,get listen(){return listen},petHand,get petting(){return !!stroking},model:hero.root,preview(on){hero.root.visible=!on;shadows.visible=!on}}
}
