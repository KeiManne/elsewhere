import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

import {postalEnamel} from "./linerPatina.js";

const {PI,cos,sin,min,max,atan2,hypot}=Math;
const steel=0x657788,ash=0x242f43,ink=0x0c1425,cream=0xffe8bd,orange=0xff6722,
      brass=0xf3ab45,white=0xffffda,ice=0x7efaff;
const nickel=0xc5c6c5,copper=0xad6836,saffron=0xd96a16,sky=0x177c9a,glass=0x0a3043,
      teal=0x078998,red=0xff3631,amber=0xffbe57,verm=0xd94622;
const sides=[-1,1];

// Each joint is a single painted assembly with separate self-lit inserts.
// All the little axles, studs, hoses and hubs are baked once on entry.
export function droidKit(T,tex,finish){
 const paint=finish||new T.MeshPhongMaterial({vertexColors:true,shininess:44,specular:0x615a51});
 const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const cube=new T.BoxGeometry(),shell=new RoundedBoxGeometry(1,1,1,1,.16);
 const tube=new T.CylinderGeometry(.5,.5,1,12),cap=new T.SphereGeometry(.5,12,7);
 const colour=new T.Color(),dummy=new T.Object3D();
 const panels=[[],[]];
 function part(shape,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,lit=false){
   dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'YXZ');
   dummy.scale.set(w,h,d);dummy.updateMatrix();
   // Cloning a bevelled box or arch runs its constructor a second time.
   // The joint only needs the finished triangles, never the shape generator.
   const g=shape.index?shape.toNonIndexed():new T.BufferGeometry().copy(shape);
   if(finish&&!lit){
     const p=g.attributes.position,m=new Float32Array(p.count*4);
     const metal=c===nickel||c===steel||c===copper||c===brass?.92:c===ink||c===ash?.53:c===glass?.84:.06;
     for(let i=0;i<p.count;i++){
       m[i*4]=p.getX(i);m[i*4+1]=p.getY(i);m[i*4+2]=p.getZ(i);m[i*4+3]=metal
     }
     g.setAttribute("machining",new T.BufferAttribute(m,4))
   }
   g.deleteAttribute('uv');g.applyMatrix4(dummy.matrix);
   const n=g.attributes.position.count,a=new Float32Array(n*3);
   colour.setHex(c);for(let i=0;i<n;i++)colour.toArray(a,3*i);
   g.setAttribute('color',new T.BufferAttribute(a,3));panels[+lit].push(g)
 }
 const box=(...args)=>part(cube,...args),round=(...args)=>part(shell,...args);
 const disc=(c,x,y,z,r,h,lit=false)=>part(tube,c,x,y,z,r,h,r,PI/2,0,0,lit);
 const peg=(c,x,y,z,w,h)=>part(tube,c,x,y,z,w,h,w);
 const side=(c,x,y,z,r,h)=>part(tube,c,x,y,z,r,h,r,0,0,PI/2);
 const strip=(c,x,y,z,w,h,d)=>part(cube,c,x,y,z,w,h,d,0,0,0,true);
 function mount(parent,x=0,y=0,z=0){
   const joint=new T.Group();joint.position.set(x,y,z);parent.add(joint);
   panels.forEach((list,k)=>{
     if(!list.length)return;
     const m=new T.Mesh(mergeGeometries(list),k?light:paint);
     m.receiveShadow=!k;m.castShadow=!!finish&&!k;joint.add(m);list.length=0
   });
   return joint
 }
 const poolPlane=new T.PlaneGeometry();
 function pool(parent,w,d,y,c=0){
   const material=new T.MeshBasicMaterial({map:tex,color:c,transparent:true,opacity:c?.52:.89,depthWrite:false,blending:c?T.AdditiveBlending:T.NormalBlending});
   const p=new T.Mesh(poolPlane,material);p.rotation.x=-PI/2;p.scale.set(w,d,1);p.position.y=y;parent.add(p);return p
 }
 return {part,box,round,disc,peg,side,strip,pool,mount,tube,cap}
}

export function droids(T,scene,tex){
 const {part,box,round,disc,peg,side,strip,pool,mount,tube,cap}=droidKit(T,tex,postalEnamel(T));
 const ring=new T.TorusGeometry(.5,.036,6,26);
 const collar=new T.CylinderGeometry(.5,.5,1,24),cowl=new T.CylinderGeometry(.39,.5,1,24);
 const half=new T.SphereGeometry(.5,22,12,0,PI*2,0,PI*.5);
 const edge=(c,x,y,z,d)=>part(ring,c,x,y,z,d,d,d);
 const hoop=(c,x,y,z,d)=>part(ring,c,x,y,z,d,d,d,PI/2);
 const bezel=(c,x,y,z,d,l)=>part(collar,c,x,y,z,d,l,d,PI/2);
 const taper=(c,x,y,z,w,h,d)=>part(cowl,c,x,y,z,w,d,h,PI/2);
 const lamp=(c,x,y,z,w,h=w)=>part(cap,c,x,y,z,w,h,w*.58,0,0,0,true);
 function hose(c,r,...knots){
   const path=new T.CatmullRomCurve3(knots.map(q=>new T.Vector3(...q)));
   part(new T.TubeGeometry(path,knots.length*3,r,5),c,0,0,0,1,1,1)
 }
 function grille(x,y,z,w,h,n){
   box(ink,x,y,z,w,h,.026);
   for(let j=0;j<n;j++)box(steel,x,y+h*((j+.5)/n-.5),z+.021,w*.97,h/n*.37,.045,-.33)
 }
 function studs(x,y,z,r,n=6){
   for(let i=0;i<n;i++){
     const a=(i+.5)*PI*2/n;
     disc(i%2?steel:nickel,x+r*sin(a),y+r*cos(a),z,.029,.022)
   }
 }
 // Glass recessed in a series of stepped barrels. The inner iris moves
 // independently and the two tiny highlights follow it across the glass.
 function optic(x,y,z,d,trim,colour){
   bezel(ink,x,y,z,d,.152*d);
   bezel(trim,x,y,z+.074*d,d*.93,.067*d);
   bezel(ash,x,y,z+.132*d,d*.796,.093*d);
   edge(nickel,x,y,z+.165*d,d*.738);
   bezel(ink,x,y,z+.181*d,d*.667,.056*d);
   part(half,glass,x,y,z+.194*d,.593*d,.181*d,.593*d,PI/2);
   edge(colour,x,y,z+.236*d,d*.523);
   if(d>.39)studs(x,y,z+.106*d,d*.428,8)
 }
 function iris(parent,x,y,z,d,colour){
   part(ring,colour,0,0,0,d*.411,d*.411,d*.41,0,0,0,true);
   disc(colour,0,0,.008,d*.242,.019,true);
   lamp(white,0,0,.021,d*.137);
   lamp(white,-.105*d,.113*d,.022,d*.068);
   return mount(parent,x,y,z+.294*d)
 }

 // Latch has long, low tank treads and a sprung neck. Its orange castings
 // continue around the back where the inspector stands at the ramp.
 const station=mount(scene,-2.81,0,4.23);
 pool(station,4.41,3.79,.07);
 round(ink,0,.443,0,1.46,.55,1.214);
 round(saffron,0,.782,0,1.362,.661,1.279);
 round(ash,0,.821,.622,1.108,.386,.094);
 grille(.045,.85,.68,.801,.231,5);
 box(steel,0,.527,.699,1.155,.105,.155);
 for(const s of sides){
   const x=s*.734;
   round(ink,x,.363,0,.451,.626,1.61);
   for(const u of [-.49,0,.49]){
     side(steel,x+s*.217,.347,u,.446,.063);
     side(ash,x+s*.254,.347,u,.348,.06);
     side(u?saffron:brass,x+s*.283,.347,u,.242,.045);
     side(steel,x+s*.317,.347,u,.109,.035)
   }
   for(let i=0;i<8;i++)for(const q of sides)
     box(steel,x,.363+q*.306,-.613+i*.176,.445,.052,.107);
   for(const q of sides)for(let j=0;j<7;j++){
     const a=(j-3)*.435;
     box(ash,x,.363+.28*sin(a),q*(.61+.258*cos(a)),.461,.119,.061,-q*a);
     box(steel,x,.363+.299*sin(a),q*(.61+.281*cos(a)),.364,.038,.071,-q*a)
   }
   round(ash,x,.748,0,.536,.125,1.807);
   round(saffron,x,.814,0,.511,.11,1.791);
   for(const a of [-.664,-.49,.49,.664])box(cream,x,.869,a,.386,.017,.079,0,s*.19);
   round(ink,x,.802,.869,.388,.126,.11);
   strip(white,x,.807,.933,.23,.048,.034);
   for(const a of sides)disc(nickel,x+a*.16,.8,.929,.026,.018);
   box(ink,s*.489,.647,.662,.072,.242,.052);
   disc(red,s*.489,.655,.697,.054,.023,true);
   hose(copper,.024,[s*.56,.946,.502],[s*.64,1.15,.421],[s*.46,1.184,.22],[s*.366,1.11,.131]);
   peg(ash,s*.571,.985,-.11,.166,.344)
 }
 peg(ash,0,1.112,0,.944,.171);peg(nickel,0,1.217,0,.801,.071);
 peg(ink,0,1.397,0,.454,.477);
 for(let i=0;i<4;i++)peg(i===1?copper:steel,0,1.272+i*.074,0,.527,.039);
 for(const s of sides){
   peg(steel,s*.281,1.305,.069,.083,.32);
   peg(nickel,s*.281,1.489,.069,.059,.284)
 }
 const chassis=mount(station);
 // Asymmetric inspection head. The off-axis rangefinder has a separate
 // motor, and the counterweight at the back doubles as a cooling grille.
 round(ash,0,.006,-.059,1.128,.668,.811);
 round(saffron,0,.038,-.003,1.26,.622,.82);
 round(ink,0,.003,.319,1.196,.542,.317);
 round(saffron,-.121,.331,.01,1.189,.143,.956,-.047);
 box(cream,-.421,.407,.01,.174,.011,.863,-.047);
 box(steel,-.053,.261,-.453,.969,.063,.085);
 for(let i=0;i<7;i++)box(ash,-.363+.119*i,.002,-.44,.071,.342,.047);
 for(const s of sides){
   side(ink,s*.618,.009,-.023,.515,.105);
   side(steel,s*.685,.009,-.023,.419,.067);
   side(saffron,s*.728,.009,-.023,.336,.051);
   side(copper,s*.765,.009,-.023,.158,.032);
   side(ash,s*.792,.009,-.023,.077,.032);
   hose(ink,.029,[s*.466,.153,-.316],[s*.598,.224,-.491],[s*.596,-.104,-.55],[s*.357,-.18,-.419])
 }
 optic(-.173,.003,.504,.704,brass,sky);
 grille(.372,-.147,.474,.256,.129,3);
 for(let j=0;j<3;j++)strip(j===0?ice:brass,-.59,.104-j*.074,.486,.056,.026,.019);
 peg(ash,-.439,.433,-.065,.111,.159);peg(nickel,-.439,.628,-.065,.032,.287);
 part(cap,brass,-.439,.774,-.065,.096,.115,.096,0,0,0,true);
 const head=mount(chassis,0,1.865,.117);
 const pupil=iris(head,-.173,.003,.504,.704,ice);
 bezel(steel,0,0,-.035,.323,.158);
 optic(0,0,.035,.306,nickel,saffron);
 lamp(amber,0,0,.131,.086);
 const finder=mount(head,.36,.101,.531);
 const arms=[];
 for(const s of sides){
   side(ink,0,0,0,.357,.252);side(brass,s*.137,0,0,.224,.06);
   side(nickel,s*.174,0,0,.127,.05);
   round(saffron,0,.104,-.278,.184,.214,.576,.39);
   box(steel,0,.231,-.616,.113,.127,.371,.39);
   hose(ink,.027,[s*.046,.166,0],[s*.07,.301,-.297],[s*.04,.377,-.519],[s*.015,.303,-.791]);
   side(ink,0,.308,-.794,.217,.195);side(nickel,s*.109,.308,-.794,.132,.097);
   box(cream,-s*.134,.322,-.867,.318,.103,.176);
   for(const j of sides)box(ash,-s*.283,.33+j*.081,-.911,.088,.081,.211,-j*.364);
   arms.push(mount(chassis,s*.811,1.073,0))
 }
 round(ink,0,0,0,1.17,.207,.88);
 for(const s of sides){
   round(saffron,s*.574,.103,0,.126,.212,.88);
   box(steel,s*.47,-.06,.332,.113,.328,.32);
   strip(ice,s*.571,.179,.419,.092,.082,.054)
 }
 for(let i=0;i<5;i++)side(nickel,0,.135,-.327+.163*i,.112,1.021);
 const tray=mount(station,0,1.431,-.981);

 // Zip's airframe is a pair of ducted fans joined by a cargo cradle.
 // The rear rack is open so the three catches are visible against the sky.
 const zip=mount(scene);
 round(ash,0,.085,0,1.78,.489,1.362);
 round(teal,0,.128,0,1.87,.409,1.461);
 round(ink,0,.392,0,1.564,.238,1.231);
 grille(0,.086,.738,.94,.217,4);
 for(const s of sides){
   box(nickel,s*.593,.507,.007,.056,.033,1.14);
   side(ash,s*1.047,.176,0,.427,.583);
   side(copper,s*1.039,.176,0,.479,.094);
   round(cream,s*.799,.462,0,.174,.342,1.382);
   round(orange,s*.757,.289,.693,.243,.463,.132);
   box(ash,s*.763,.302,.763,.197,.195,.053);
   lamp(white,s*.763,.302,.798,.112);
   for(let j=0;j<3;j++)box(cream,s*(.382-j*.137),.338,.746,.061,.104,.032,0,0,s*.417);
   box(steel,s*.687,.961,-.578,.118,1.293,.203);
   peg(copper,s*.691,1.094,-.433,.073,1.084);
   box(teal,s*.684,1.364,-.544,.196,.391,.211);
   hose(ash,.035,[s*.718,.565,.466],[s*.732,.754,.196],[s*.719,.788,-.241],[s*.707,1.252,-.559]);
   hose(orange,.023,[s*.702,.569,.238],[s*.78,.845,-.064],[s*.838,.93,-.43],[s*.726,1.27,-.546]);
   peg(ash,s*.399,1.632,-.623,.124,.625);
   peg(nickel,s*.399,1.772,-.623,.085,.454);
   peg(brass,s*.399,1.656,-.623,.168,.077);
   box(steel,0,.971,-.696,.061,1.558,.073,0,0,s*.879);
   for(const y of [.588,1.421])box(ash,0,y,-.603,1.34,.103,.163)
 }
 const tub=mount(zip);
 // Encased binoculars, an overhanging sunshade and two swept aerials.
 round(ash,0,0,-.028,1.498,.526,.572);
 round(teal,0,.046,-.105,1.454,.641,.597);
 round(ink,0,.003,.231,1.38,.432,.296);
 round(cream,0,.298,.106,1.633,.113,.707,-.113);
 box(teal,.394,.365,.074,.23,.028,.653,-.113);
 box(ash,0,-.248,.29,.322,.115,.163);
 for(let j=0;j<3;j++)strip(j===1?amber:ice,-.088+.088*j,-.245,.379,.04,.031,.018);
 for(const s of sides){
   side(ink,s*.718,-.021,-.024,.397,.186);side(steel,s*.829,-.021,-.024,.284,.064);
   side(teal,s*.875,-.021,-.024,.213,.048);
   part(tube,ash,s*.752,.247,-.253,.106,.528,.106,0,0,-s*.534);
   part(tube,copper,s*.914,.52,-.253,.047,.266,.047,0,0,-s*.534);
   lamp(amber,s*.974,.631,-.253,.072);
   optic(s*.313,.019,.381,.423,nickel,sky)
 }
 const visor=mount(zip,0,1.978,-.506);
 for(const s of sides){
   lamp(ice,s*.313,.022,0,.116,.144);lamp(white,s*.313-.009,.042,.021,.064)
 }
 const scan=mount(visor,0,0,.503);
 const jets=[],fans=[];
 for(const s of sides){
   part(cowl,ash,0,-.064,0,.949,.694,.949);
   part(collar,teal,0,.102,0,.914,.421,.914);
   hoop(nickel,0,.271,0,.934);hoop(ink,0,.144,0,.931);
   hoop(cream,0,.063,0,.938);hoop(copper,0,-.332,0,.946);
   part(collar,ink,0,.312,0,.857,.073,.857);
   for(let j=0;j<12;j++){
     const a=j*PI/6;
     box(steel,.441*cos(a),-.157,.441*sin(a),.059,.231,.084,0,-a)
   }
   part(collar,ink,0,-.403,0,.997,.075,.997);
   part(collar,sky,0,-.455,0,.803,.048,.803,0,0,0,true);
   part(collar,white,0,-.481,0,.581,.049,.581,0,0,0,true);
   peg(ash,0,-.494,0,.297,.149);
   const motor=mount(zip,s*1.528,.128,0);
   jets.push(motor);
   for(let j=0;j<10;j++){
     const a=j*PI/5;
     box(j?steel:brass,.24*cos(a),0,.24*sin(a),.298,.039,.083,.374,-a)
   }
   peg(ash,0,0,0,.232,.139);peg(brass,0,.081,0,.129,.055);
   fans.push(mount(motor,0,.396,0))
 }
 const shadow=pool(scene,5.12,2.8,.075),wash=pool(scene,3.26,2.38,.082,ice);
 // Three hand-sorted parcels, each bound with its own paper band.
 const boxes=[orange,brass,0x3cbbc0].map(c=>{
   round(c,0,0,0,1.01,.322,.782);
   for(const s of sides){
     box(cream,s*.317,0,0,.075,.334,.798);
     box(ash,0,0,s*.398,.333,.118,.018)
   }
   box(cream,.039,.169,0,.344,.02,.442);
   for(let i=0;i<4;i++)box(ash,-.075+i*.043,.181,-.03,.015,.008,.21);
   for(const s of sides)for(const a of sides)peg(c,s*.436,.176,a*.28,.082,.036);
   return mount(scene)
 });
 // Flight-deck reward, previewed from the same model in the pack.
 for(const s of sides){
   round(orange,s*.27,.01,0,.241,.62,.228);
   box(cream,s*.27,.32,0,.234,.142,.228);
   strip(ice,s*.27,.4,0,.195,.035,.212);
   for(let j=0;j<3;j++)box(ash,s*.27,.04+j*.051,0,.255,.032,.238)
 }
 round(orange,0,-.261,0,.773,.253,.228);
 disc(ink,0,-.261,-.114,.211,.072);
 disc(ice,0,-.261,-.155,.143,.03,true);
 const magnet=mount(scene);magnet.visible=false;

 // Dot's cancellation wheel is built around a glass reader. Twin hinged
 // flight vanes fold up to clear the letter as it comes out of the slot.
 bezel(ash,0,.036,-.076,.842,.487);
 taper(cream,0,.063,.122,.921,.896,.372);
 edge(copper,0,.057,.254,.737);
 bezel(ash,0,.041,-.279,.801,.143);
 bezel(verm,0,.036,-.347,.579,.122);
 optic(0,.08,.308,.601,verm,brass);
 for(const s of sides){
   side(ink,s*.439,.014,0,.331,.169);
   side(copper,s*.523,.014,0,.243,.058);
   hose(ash,.021,[s*.289,-.194,.202],[s*.421,-.263,.161],[s*.336,-.437,.119],[s*.234,-.354,.102]);
   lamp(s>0?ice:amber,s*.369,.149,.267,.046)
 }
 peg(ash,0,.473,-.123,.074,.208);
 peg(nickel,0,.634,-.123,.028,.158);
 lamp(amber,0,.731,-.123,.063);
 round(verm,0,-.312,.18,.652,.253,.455);
 box(ink,0,-.332,.418,.543,.092,.069);
 part(cowl,steel,0,-.441,-.046,.416,.241,.416);
 hoop(copper,0,-.518,-.046,.421);
 part(collar,ice,0,-.582,-.046,.339,.071,.339,0,0,0,true);
 const dot=mount(scene),wings=[],fins=[];
 const reader=iris(dot,0,.08,.308,.601,amber);
 box(cream,0,-.13,0,.47,.26,.036);
 for(const s of sides)box(verm,s*.112,-.067,.023,.257,.019,.009,0,0,s*.53);
 disc(copper,0,-.124,.039,.066,.017);
 const letter=mount(dot,0,-.352,.462);letter.rotation.x=-.286;
 for(const s of sides){
   round(ash,s*.166,0,0,.387,.11,.34);
   round(verm,s*.179,.052,0,.381,.063,.311);
   side(copper,s*.296,.018,.162,.091,.146);
   part(tube,nickel,s*.246,.009,-.138,.063,.329,.063,0,0,PI/2);
   const wing=mount(dot,s*.509,.028,-.019);wings.push(wing);
   for(let j=0;j<3;j++){
     const len=.51-j*.091;
     round(j===0?cream:steel,s*len*.5,-.012,.124-j*.138,len,.073,.118,0,s*.202,.03*s);
     box(verm,s*len*.761,.028,.096-j*.138,.078,.013,.117,0,s*.202)
   }
   lamp(s<0?amber:ice,s*.466,.023,.042,.06);
   fins.push(mount(wing,s*.354,.013,0))
 }
 const dotShade=pool(scene,2.51,1.51,6.53);
 function animate(t,x,z,working,kick,celebrate,dt,reduced,escort){
   // Frame-rate independent servos. Coarse head movement trails the eye by
   // a fraction of a second. A quicker nod confirms each successful catch.
   if(reduced){t=0;kick=celebrate=0}
   const follow=reduced?1:1-Math.exp(-dt*8.9),fast=reduced?1:1-Math.exp(-dt*17.4);
   const limit=(n,range)=>max(-range,min(n,range));
   const blink=(t,phase)=>reduced?1:max(.13,min(1,Math.abs(sin(t+phase))*22));
   const engaged=hypot(x-station.position.x,z-station.position.z)<6.7;
   const yaw=engaged?atan2(x-station.position.x,z-station.position.z):.31+.212*sin(t*.79);
   const turn=working?1.736+.091*sin(t*2.19):limit(yaw,1.368);
   head.rotation.y+=(turn-head.rotation.y)*follow;
   head.rotation.x=working?.045+.146*kick:.049+.044*sin(t*1.581);
   head.rotation.z=.031*sin(t*2.672)+.182*celebrate;
   head.position.y=1.875+.032*sin(t*1.86)+.096*celebrate;
   finder.rotation.x=.219*kick+.061*sin(t*2.6);
   finder.rotation.y+=(limit(turn-head.rotation.y,.271)-finder.rotation.y)*fast;
   pupil.position.x=-.173+finder.rotation.y*.118;
   pupil.position.y=.003+.011*sin(t*1.78);
   pupil.scale.y=blink(t*1.014,1.12);
   for(let i=0;i<2;i++){
     arms[i].rotation.x=.619*kick+.111*celebrate+(working?0:.045*sin(t*2.41+i));
     wings[i].rotation.z=sides[i]*(.105+.076*sin(t*4.49)+.173*escort);
     fins[i].rotation.z=sides[i]*(.203+.121*sin(t*4.49-.68)-.3*escort);
     jets[i].rotation.z=-zip.rotation.z*.77;
     jets[i].rotation.x=-zip.rotation.x*.58+.068*sin(t*1.7);
     fans[i].rotation.y=sides[i]*t*12.64
   }
   tray.rotation.x=.473*kick;
   tub.rotation.z=.027*celebrate;
   visor.rotation.z=.034*sin(t*2.1)+.207*celebrate;
   visor.position.y=1.973+.052*cos(t*2.92)+.115*celebrate;
   const toward=working?atan2(station.position.x-zip.position.x,station.position.z-zip.position.z):atan2(x-zip.position.x,z-zip.position.z);
   visor.rotation.y+=(limit(toward-zip.rotation.y,.637)-visor.rotation.y)*follow;
   visor.rotation.x=working?.064+.188*celebrate:.175+.055*sin(t*1.36);
   scan.scale.y=blink(t*1.17,.697);
   scan.position.x=.023*sin(t*2.4)+.056*limit(toward-visor.rotation.y,.55);
   reader.position.x=.029*sin(t*1.91);reader.position.y=.08+.024*cos(t*1.33);
   reader.scale.y=blink(t*1.49,.096);
   letter.scale.y=.84+.16*cos(t*1.41)+.14*escort;
   shadow.position.set(zip.position.x,.065,zip.position.z);wash.position.copy(shadow.position);
   wash.position.y+=.012;wash.material.opacity=min(.45,.41/zip.position.y);
   const floor=min(6.45,(dot.position.z-6.55)*.38);
   dotShade.visible=dot.visible;
   dotShade.rotation.x=-PI/2-(floor<6.45?Math.atan(.38):0);
   dotShade.position.set(dot.position.x,floor+(floor<6.45?.13:.074),dot.position.z);
   shadow.visible=wash.visible=zip.visible&&zip.position.y<4
 }
 return {station,zip,dot,magnet,boxes,animate}
}
