// Articulated timber, bone and fibre. Each kind has one reusable skeleton.
// Visible parts are copied into two batches, one for cloth and one for light.
const {PI,sin,cos,max,min,abs}=Math;
const ink=0x241b23,ivory=0xfee3ac,lead=0x464151,copper=0xc06536;
function burster({add,joint},root){
 const body=joint(root,0,.58,0),fan=joint(body,0,.42,0);
 add(body,0x367c38,0,0,0,.812,.83,.714);
 add(body,0x68ae2b,0,.024,0,.64,.797,.912);
 add(body,0x92bf35,0,.007,0,.638,.994,.561);
 add(body,0x3f5528,0,-.087,-.411,.72,.288,.15);
 for(let i=0;i<8;i++){
   const leaf=joint(body,0,0,0);leaf.rotation.y=i*PI/4;
   add(leaf,i%2?0x9eca43:0x74a832,0,.178,.421,.153,.45,.099).rotation.x=.19;
   add(leaf,0xd2dc74,0,.188,.501,.063,.157,.112).rotation.x=-.24;
   add(leaf,0x356834,0,-.242,.411,.157,.218,.086).rotation.x=-.24;
   if(i%2)add(leaf,0x3d5024,0,-.477,.282,.146,.128,.212)
 }
 for(const s of [-1,1]){
   add(body,0xfcf2b3,s*.162,-.064,-.504,.085,.11,.042).userData.lit=true;
   add(body,0x17241a,s*.162,-.15,-.502,.122,.019,.064);
   add(body,0x4f6025,s*.143,.039,-.497,.203,.061,.064).rotation.z=s*.24;
   add(fan,0x5b982f,s*.18,.096,0,.37,.11,.248).rotation.z=s*.38;
   add(fan,0xd8c357,s*.351,.177,0,.13,.104,.158).rotation.z=s*.38
 }
 add(fan,0x8d4b27,0,.19,0,.088,.397,.082);
 const ember=add(fan,0xffb441,0,.4,0,.152,.137,.135);
 ember.userData.lit=true;
 return (a,t)=>{
   const k=a.fuse,hop=Math.abs(sin(a.step));
   body.rotation.z=(1-k)*.31*sin(a.step);
   body.rotation.x=.12*sin(a.step*2);
   body.position.y=.58+hop*.119+.18*k;
   body.scale.setScalar(1+.36*k+(a.flash?.11:0));
   fan.rotation.z=.12*cos(t*6)+.14*k*sin(t*14);
   ember.scale.setScalar(.094+.17*k+.045*sin(9*t));
   ember.updateMatrix()
 }
}

function silk({joint,add},root){
 const body=joint(root,0,.436,0),legs=[];
 const shell=0x161321,jointColor=0x473342;
 add(body,shell,0,.09,.209,.758,.527,.68);
 add(body,0x332537,0,.33,.248,.566,.118,.422);
 add(body,0x0e1019,0,.031,-.342,.604,.413,.51);
 for(const s of [-1,1]){
   add(body,0xdd2f22,.124*s,.079,-.602,.131,.129,.055).userData.lit=true;
   for(let i=0;i<2;i++)add(body,0xff6038,.233*s,.055+.085*i,-.603,.047,.043,.022).userData.lit=true;
   add(body,ivory,.116*s,-.209,-.552,.065,.205,.067).rotation.x=.18;
   add(body,0x8a3030,.154*s,.399,.225,.102,.023,.203).rotation.y=s*.23;
   for(let i=0;i<4;i++){
     const leg=joint(body,.246*s,-.05,(i-1.5)*.178);
     const knee=joint(leg,.459*s,.216,0);
     add(leg,shell,.24*s,.116,0,.55,.124,.124).rotation.z=s*.405;
     add(knee,jointColor,0,0,0,.137,.134,.142);
     add(knee,0x15131a,.126*s,-.259,0,.076,.619,.082).rotation.z=s*.441;
     add(knee,0x2b1d21,.23*s,-.568,-.02,.103,.14,.122);
     legs.push({leg,knee,i,s})
   }
 }
 return a=>{
   body.position.y=.44+.034*sin(a.step*2)-.133*a.wind;
   body.rotation.x=.18*a.wind;
   for(const {leg,knee,i,s} of legs){
     const ph=a.step+PI*i+(s<0?PI:0);
     leg.rotation.y=s*((1.5-i)*.553+.22*sin(ph));
     leg.rotation.z=s*(.22*max(0,cos(ph))-.09*a.wind);
     knee.rotation.z=-.15*s*max(0,cos(ph))
   }
 }
}

function watch({joint,add},root,archer){
 const body=joint(root,0,.778,0),head=joint(body,0,.764,0),arms=[],legs=[];
 const hull=archer?0xd1bc97:0x39605d,trim=archer?ivory:0x619787,cloth=archer?0x463b4c:0x2e3c47;
 if(archer){
   add(body,0x98856f,0,.318,.018,.119,.76,.099);
   for(let j=0;j<4;j++){
     for(const s of [-1,1]){
       add(body,hull,s*.14,.164+.124*j,.001,.208,.046,.226).rotation.z=s*.17;
       add(body,ivory,s*.094,.126+.124*j,-.124,.129,.055,.066).rotation.z=s*.251
     }
   }
   add(body,cloth,0,.62,0,.523,.096,.436);
   add(body,0x824034,0,.639,-.105,.487,.132,.269);
   add(body,0x73312b,.176,.279,.197,.176,.72,.059).rotation.z=.088;
   add(head,hull,0,.219,0,.481,.394,.372);
   add(head,ivory,0,.317,-.188,.544,.136,.119);
   add(head,ink,0,.174,-.191,.394,.147,.079);
   add(head,0xddc099,0,.066,-.231,.234,.216,.113);
   for(let k=-1;k<=1;k++)add(head,0x866245,k*.069,.017,-.29,.022,.103,.018);
   for(const s of [-1,1]){
     add(head,0x86e9f3,.132*s,.182,-.24,.077,.053,.022).userData.lit=true;
     add(head,hull,.254*s,.406,.063,.09,.323,.111).rotation.z=-s*.246;
     add(head,0xcbab80,.324*s,.506,.066,.189,.082,.098);
     add(head,ivory,.398*s,.589,.071,.051,.211,.073).rotation.z=-s*.19
   }
   add(body,0x743d27,-.23,.42,.229,.177,.77,.196).rotation.z=.28;
   for(let j=0;j<3;j++){
     const x=-.38+.05*j;
     add(body,0xb37635,x,.91,.244,.027,.42,.027).rotation.z=.28;
     add(body,ivory,x-.05,1.1,.255,.043,.128,.037).rotation.z=.28
   }
 }else{
   add(body,cloth,0,.29,0,.547,.698,.356);
   add(body,0x765237,0,.22,.268,.453,.424,.26);
   add(body,0x2d5356,0,.226,-.173,.384,.411,.053);
   add(head,hull,0,.124,0,.517,.476,.477);
   add(head,0x2a3f40,0,-.024,-.187,.463,.166,.166);
   add(head,0x8fa47c,0,.018,-.241,.079,.124,.088);
   add(head,0x5d422e,0,.371,0,.597,.21,.548);
   add(head,copper,0,.314,-.036,.691,.075,.669);
   add(head,0x412d2a,0,.38,-.318,.201,.212,.089);
   add(head,0xffbf53,0,.38,-.372,.138,.123,.046).userData.lit=true;
   for(let j=0;j<3;j++)add(head,0x334747,-.131+.132*j,-.09,-.205,.077,.134+(j%2)*.1,.086);
   for(const s of [-1,1]){
     add(body,0x896545,.142*s,.438,-.199,.091,.418,.049).rotation.z=-s*.13;
     add(body,0xf4ad46,.148*s,.301,-.226,.114,.088,.025);
     add(head,0x172527,s*.132,.126,-.241,.132,.105,.044);
     add(head,0xc0f7c8,s*.121,.127,-.265,.055,.061,.019).userData.lit=true
   }
 }
 add(body,0x66452b,0,0,0,.477,.121,.357);
 for(const s of [-1,1]){
   const arm=joint(body,s*.335,.534,0),leg=joint(body,s*.149,-.013,0);
   const w=archer?.093:.201;
   add(arm,archer?hull:cloth,0,-.161,0,w,.388,w);
   add(arm,trim,0,-.501,-.025,w*.78,.382,w*.78);
   add(arm,archer?hull:0x705035,0,-.653,-.04,w*1.25,.144,w*1.25);
   add(leg,archer?hull:cloth,0,-.315,0,w,.698,w);
   add(leg,archer?ivory:0x6b4835,0,-.343,0,w*1.27,.103,w*1.27);
   add(leg,archer?hull:ink,0,-.673,-.046,w*1.21,.15,w*1.73);
   arms.push(arm);legs.push(leg)
 }
 const bow=joint(arms[1],0,-.666,-.039);
 if(archer){
   add(bow,0xc78b4a,0,.019,0,.081,.069,.882);
   for(const s of [-1,1]){
     add(bow,0xa26e35,0,.108,s*.498,.059,.248,.062).rotation.x=s*-.59;
     add(bow,ivory,0,.215,s*.281,.012,.012,.566)
   }
 }else{
   add(bow,0x6d4a32,0,-.007,.15,.078,.078,.706);
   add(bow,0xa26c42,0,0,.461,.415,.095,.129);
   for(const s of [-1,1])add(bow,0x536667,s*.227,0,.41,.093,.117,.231)
 }
 return (a,t)=>{
   const walk=sin(a.step),v=a.speed/2.2,wind=a.wind;
   body.position.y=.778+abs(walk)*.049*v+.016*sin(3*t);
   body.rotation.x=archer?.011:-.14+.052*walk-.28*a.attack;
   body.rotation.y=archer?.51*wind:.056*walk;
   head.rotation.y=-body.rotation.y-.095*walk;
   head.rotation.x=.039*sin(t*4)+.14*wind;
   legs[0].rotation.x=.57*walk*v;legs[1].rotation.x=-.57*walk*v;
   arms[0].rotation.z=.065;
   arms[1].rotation.z=-.072;
   if(archer){
     arms[1].rotation.x=.8+.74*wind;
     arms[0].rotation.x=.93+.35*wind;
     arms[0].rotation.z=.47+.79*wind;
     arms[0].rotation.y=-.46*wind
   }else{
     arms[0].rotation.x=1.13+.185*walk+.17*wind;
     arms[1].rotation.x=.89+1.36*wind-1.05*a.attack-.19*walk
   }
 }
}

function hound({add,joint},root){
 const body=joint(root,0,.708,0),head=joint(body,0,.213,-.398);
 const grey=0x819099,cream=0xfceace,legs=[];
 add(body,grey,0,0,.027,.494,.541,.916);
 add(body,0x414957,0,.23,.071,.407,.176,.701);
 add(body,cream,0,-.15,-.358,.503,.467,.334);
 add(head,grey,0,.047,-.044,.538,.475,.466);
 add(head,cream,0,-.063,-.229,.506,.222,.201);
 add(head,cream,0,-.007,-.37,.23,.179,.273);
 add(head,ink,0,.055,-.507,.182,.125,.072);
 for(const s of [-1,1]){
   add(head,0x49525d,s*.173,.326,.026,.152,.202,.133);
   add(head,grey,s*.193,.467,.021,.101,.108,.092);
   add(head,0xab7570,s*.173,.34,-.056,.066,.129,.032);
   add(head,0x38404b,s*.13,.125,-.273,.116,.081,.036);
   add(head,ink,s*.138,.092,-.307,.053,.087,.029);
   add(head,ivory,s*.149,.106,-.321,.021,.024,.01);
   for(const k of [-1,1]){
     const leg=joint(body,s*.169,-.147,.296*k);
     legs.push(leg);
     add(leg,grey,0,-.18,0,.141,.383,.179);
     add(leg,cream,0,-.437,-.044,.159,.214,.24)
   }
 }
 const tail=joint(body,0,.158,.44);
 add(tail,grey,0,0,.193,.148,.143,.418);add(tail,cream,0,0,.433,.128,.121,.121);
 const collar=joint(body,0,.133,-.388);
 add(collar,0xcf3025,0,0,0,.559,.252,.339);
 add(collar,0xffb946,0,-.11,-.173,.135,.127,.051);
 return (a,t)=>{
   collar.visible=a.tame;
   legs.forEach((leg,i)=>leg.rotation.x=(i===1||i===2?1:-1)*sin(a.step)*.59*min(1,a.speed));
   body.position.y=.708+Math.abs(sin(a.step)*.063)*min(1,a.speed);
   tail.rotation.y=sin(t*(a.tame?8:2))*.49;tail.rotation.x=a.tame?-.71:.36;
   head.rotation.z=a.tame?0:.24*sin(1.51*t);head.rotation.x=.047*sin(3*t)+.33*a.attack
 }
}

export function burrowModels(T,scene,kit){
 const solid=new T.InstancedMesh(kit.cube,kit.material,960);
 const shine=new T.InstancedMesh(kit.cube,new T.MeshBasicMaterial({toneMapped:false}),246);
 for(const m of [solid,shine]){m.frustumCulled=false;m.setColorAt(0,new T.Color());m.count=0;scene.add(m)}
 solid.castShadow=solid.receiveShadow=true;
 const templates={};
 for(const [key,make] of Object.entries({pod:burster,huntsman:silk,sentry:watch,miner:watch,wolf:hound})){
   const root=new T.Group(),pose=make(kit,root,key==='sentry');
   root.traverse(el=>{if(el.isMesh){el.updateMatrix();el.matrixAutoUpdate=false}});
   templates[key]={root,pose}
 }
 const tint=new T.Color(),red=new T.Color(0xff4024),dummy=new T.Object3D();
 function append(m,matrix,c){
   if(m.count>=m.instanceMatrix.count)return;
   m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,c)
 }
 function piece(m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
   append(m,dummy.matrix,tint.setHex(c))
 }
 function actor(a,t){
   const {root,pose}=templates[a.kind];
   root.position.set(a.x,a.y+a.lift,a.z);
   root.rotation.set(0,a.yaw,1.38*a.fall,'YXZ');
   const scale=1-.86*a.fall**4;
   root.scale.setScalar(scale);
   pose(a,t);root.updateMatrixWorld(true);
   root.traverseVisible(el=>{
     if(!el.isMesh)return;
     const hot=el.userData.lit;
     tint.copy(el.material.color);
     if(a.flash>0)tint.lerp(red,a.flash*.76);
     if(a.fuse)tint.lerp(red,.51*a.fuse);
     append(hot?shine:solid,el.matrixWorld,tint)
   });
   const w=a.kind==='huntsman'||a.kind==='wolf'?.91:.61;
   piece(solid,0x221923,a.x,a.y+.007,a.z,w,.011,w*.51,0,a.yaw);
   if(a.mark>0&&a.hp>0){
     const y=a.y+a.h+.29,k=a.hp/a.start;
     piece(solid,0x281b20,a.x,y,a.z,.87,.106,.04,0,a.yaw);
     piece(shine,0xe87549,a.x,y,a.z,.8*k,.055,.054,0,a.yaw)
   }
 }
 function moth(x,y,z,t){
   const flap=.91*sin(t*12);
   for(const s of [-1,1]){
     piece(shine,0x6ad9fd,x+s*.065,y,z,.119,.018,.137,0,t*.17,s*flap);
     piece(shine,0xffcc68,x+s*.052,y,z+.086,.061,.016,.042,0,0,s*flap)
   }
 }
 function arrow(a){
   const ry=Math.atan2(-a.vx,-a.vz),rx=Math.atan2(a.vy,Math.hypot(a.vx,a.vz));
   piece(solid,0xb7854e,a.x,a.y,a.z,.034,.035,.81,rx,ry);
   piece(shine,a.enemy?0xff8e52:0xa4ebff,a.x,a.y,a.z,.066,.062,.156,rx,ry)
 }
 return {actor,moth,arrow,reset(){solid.count=shine.count=0},upload(){
   for(const m of [solid,shine]){
     if(!m.count)continue;
     for(const a of [m.instanceMatrix,m.instanceColor]){
       a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
     }
   }
 }}
}
