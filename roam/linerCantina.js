import {session,swing,reflections} from './music/session.js';
import {water} from './linerCellar.js';
import {oddNuts as score} from './scores.js';
import clayPlate from './surfaces/clay.jpg';
import {regulars} from './linerRegulars.js';
import {vault,drop,floorAtBar} from './linerVault.js';
import {chorus} from './linerTwins.js';
import {droidKit} from './linerDroids.js';
import {postalEnamel} from './linerPatina.js';

const {PI,cos,sin,atan2,hypot,min,max,abs,exp}=Math;
const cobalt=0x123072,blue=0x244b9e,snow=0xf1eee4,alloy=0xc5c6c5,steel=0x657788,
 graphite=0x242f43,black=0x0c1425,brass=0xf3ab45,copper=0xad6836,glass=0x0a3043;
const aqua=0x53fcff,scarlet=0xf32b27,ivory=0xfff5cd,sides=[-1,1];
const ease=n=>max(0,min(1,n));

function workshop(T){
 const d=droidKit(T,null,postalEnamel(T)),{part}=d;
 const sphere=new T.SphereGeometry(.5,28,17),barrel=new T.CylinderGeometry(.5,.5,1,32);
 const hoop=new T.TorusGeometry(.5,.027,5,30);
 function wire(c,r,...points){
   const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   part(new T.TubeGeometry(path,points.length*3,r,6),c,0,0,0,1,1,1)
 }
 const drum=(c,x,y,z,w,h,d=w,rx=0,lit=false)=>part(barrel,c,x,y,z,w,h,d,rx,0,0,lit);
 const bezel=(c,x,y,z,w,h,lit=false)=>drum(c,x,y,z,w,h,w,PI/2,lit);
 const ring=(c,x,y,z,w,rx=0)=>part(hoop,c,x,y,z,w,w,w,rx);
 const globe=(c,x,y,z,w,h,b,lit=false)=>part(sphere,c,x,y,z,w,h,b,0,0,0,lit);
 return {...d,wire,drum,bezel,ring,globe}
}

// The passenger has a white service barrel, a blue segmented dome, two
// independently sprung outriggers and a tool that unfolds on waking.
export function companion(T,scene,d=workshop(T)){
 const {part,cap,round,box,peg,side,strip,mount,drum,bezel,ring,wire}=d;
 const pip=mount(scene),body=mount(pip);body.rotation.y=PI/2;pip.name='Pip';
 drum(snow,0,.279,0,1.064,1.126);
 part(new T.CylinderGeometry(.526,.432,.113,32),alloy,0,-.324,0,1,1,1);
 for(const [y,r,h,c] of [[-.262,1.09,.036,alloy],[-.216,1.082,.018,snow],[.809,1.071,.036,alloy],[.851,1.055,.034,graphite]])drum(c,0,y,0,r,h);
 // Narrow geometry follows the curved barrel. There are service panels
 // on the back too, visible when the player takes over.
 function plate(a,y,w,h,r,c){
   const m=new T.CylinderGeometry(.5,.5,1,9,1,true,a-w*.5,w);
   part(m,c,0,y,0,r*2,h,r*2)
 }
 for(const a of [0,PI])for(const s of sides){
   for(const [i,w] of [.207,.119,.285,.217,.18].entries()){
     const x=a+s*(.448+[0,.181,.402,.681,.899][i]);
     plate(x,.216,w+.025,.757,.535,steel);
     plate(x,.216,w,i===1?.706:.736,.541,snow);
     plate(x,-.114,w-.026,.046,.545,alloy)
   }
   plate(a+s*.414,.604,.13,.192,.545,snow);
   for(let i=0;i<9;i++)plate(a+s*.419,.552-i*.037,.074,.02,.55,i%3?steel:graphite);
   for(let i=0;i<6;i++)plate(a+s*(.744+i*.06),.02,.035,.17,.548,cobalt)
 }
 for(const s of sides){
   for(const j of [0,1]){
     const y=.706-.173*j;
     plate(s*.242,y,.194,.082,.546,cobalt);
     plate(s*.309,y,.068,.042,.554,blue);
     plate(s*.09,y,.183,.122,.552,cobalt);
     plate(PI+s*.216,y,.341,.045,.545,cobalt)
   }
   for(let i=0;i<3;i++)plate(PI+s*(.068+i*.098),.211,.065,.389,.548,i===1?blue:alloy)
 }
 round(alloy,0,.192,.536,.347,.47,.071);
 round(cobalt,0,.201,.561,.234,.424,.046);
 for(const y of [.105,.309]){
   round(alloy,0,y,.589,.208,.188,.039);
   round(graphite,0,y,.609,.167,.155,.026);
   for(let i=-1;i<=1;i++)box(steel,0,y+i*.043,.625,.148,.014,.022,-.3)
 }
 round(cobalt,0,-.119,.548,.163,.163,.061);
 bezel(alloy,0,-.119,.582,.123,.021);bezel(black,0,-.119,.599,.099,.018);
 for(let i=0;i<4;i++)box(alloy,0,-.119,.609,.112,.014,.011,0,0,i*PI/4);
 round(alloy,0,-.088,-.547,.311,.167,.046);
 for(let i=0;i<6;i++)box(graphite,0,-.14+i*.021,-.575,.257,.012,.014);
 round(cobalt,0,.476,-.54,.332,.095,.062);
 for(let j=0;j<5;j++)strip(j===4?scarlet:aqua,.112-j*.056,.476,-.575,.029,.049,.018);
 const shell=mount(body);
 // Silver spun-metal skin under individual blue wedges, rather than a decal.
 const hemisphere=new T.SphereGeometry(.5,40,18,0,PI*2,0,PI/2);
 part(hemisphere,alloy,0,.044,0,1.092,1.098,1.092);
 drum(alloy,0,.03,0,1.092,.09);drum(cobalt,0,.049,0,1.104,.03);
 function wedge(a,width,low,length,c){
   const tile=new T.SphereGeometry(.5,10,5,PI/2+a-width/2,width,low,length);
   part(tile,c,0,.044,0,1.104,1.111,1.104)
 }
 for(let i=0;i<6;i++)wedge(i*PI/3-.023,.914,.267,.409,cobalt);
 for(let i=0;i<18;i++)wedge((i+.13)*PI/9,i===1?.241:.306,1.19,.304,i%4?cobalt:blue);
 drum(cobalt,0,.586,0,.261,.037);
 drum(steel,0,.607,0,.194,.016);
 // Rotating optical turret. The black glass has a crisp sky reflection.
 round(cobalt,-.045,.327,.454,.312,.246,.132,-.459,-.076);
 bezel(steel,-.046,.328,.505,.192,.053);
 bezel(black,-.046,.331,.538,.171,.054);
 part(cap,glass,-.046,.336,.563,.14,.14,.097);
 part(cap,0xe2ffff,-.069,.362,.606,.034,.025,.011,0,0,0,true);
 part(cap,aqua,-.028,.318,.61,.018,.013,.008,0,0,0,true);
 for(const [x,y,z] of [[.258,.17,.468],[-.27,.183,-.47]]){
   const s=Math.sign(x);
   for(const [c,w,d] of [[steel,.155,0],[alloy,.13,.037],[black,.089,.067],[glass,.055,.079]])
     part(new T.CylinderGeometry(.5,.5,1,20),c,x+s*d*.43,y,z+s*d,w,.041,w,PI/2,s>0?.39:3.53)
 }
 round(graphite,-.271,.158,.48,.136,.143,.039,0,-.5);
 for(let j=-1;j<=1;j++)part(cap,j?ivory:aqua,-.287,.159+j*.039,.501,.074,.018,.022,0,-.47,0,true);
 bezel(steel,.012,.164,.546,.122,.029);
 const head=mount(body,0,.855,0);
 bezel(0xff4029,.012,.164,.565,.093,.023,true);
 const signal=mount(head);
 bezel(0x55ffff,.012,.164,.566,.093,.023,true);
 const reply=mount(head);
 for(let s of sides){
   side(alloy,s*.561,.604,0,.34,.144);
   side(snow,s*.655,.604,0,.334,.186);
   side(steel,s*.752,.604,0,.211,.027);
   side(blue,s*.769,.604,0,.159,.019);
   side(alloy,s*.784,.604,0,.072,.021)
 }
 mount(body);
 const feet=[];
 for(const s of sides){
   round(snow,0,-.256,0,.173,.574,.296);
   round(snow,0,-.632,0,.14,.492,.19);
   round(cobalt,s*.086,-.363,.014,.042,.426,.197);
   round(alloy,s*.112,-.345,.012,.032,.331,.129);
   for(const z of [-.047,.047])peg(steel,s*.131,-.346,z,.021,.309);
   round(snow,0,-.894,0,.193,.341,.264);
   side(blue,s*.104,-.871,0,.199,.056);
   side(alloy,s*.138,-.871,0,.141,.027);
   part(new T.CylinderGeometry(.52,.785,.208,4),snow,0,-1.13,.074,.381,1,.61,0,PI/4);
   round(alloy,0,-1.231,.071,.409,.058,.634);
   round(black,0,-1.272,.071,.385,.043,.594);
   round(cobalt,-s*.102,-1.128,.296,.116,.14,.164);
   side(alloy,s*.097,-1.127,.225,.115,.218);
   for(const j of [-1,1])wire(j>0?copper:brass,.015,[s*.117,-.877,j*.054],[s*.211,-1.028,.085*j],[s*.208,-1.18,.166],[s*.102,-1.154,.245]);
   strip(aqua,0,-1.29,.012,.269,.029,.409);
   feet.push(mount(body,s*.67,.606,0))
 }
 round(alloy,0,-.422,0,.178,.249,.127);
 part(new T.CylinderGeometry(.52,.827,.169,4),snow,0,-.582,.037,.275,1,.395,0,PI/4);
 round(black,0,-.678,.046,.294,.042,.424);
 strip(0xaeffff,0,-.704,.043,.218,.018,.329);
 mount(body);
 // A hinged socket-driver and two brass fingers fold into the service panel.
 box(steel,0,0,.18,.048,.047,.387);
 round(alloy,0,0,.376,.116,.126,.126);
 for(const s of sides)round(brass,s*.067,0,.435,.034,.044,.159,0,-s*.172);
 const tool=mount(shell,-.298,.211,.457);
 const socket=new T.Object3D();socket.position.set(.41,-.08,.91);socket.rotation.set(0,-PI/2,0);pip.add(socket);
 let focus=0;
 function animate(dt,t,yaw,speed,awake,driven,wake,music){
   const local=atan2(sin(yaw-pip.rotation.y),cos(yaw-pip.rotation.y));
   focus+=(max(-1.91,min(1.91,local))-focus)*(1-exp(-dt*8.2));
   head.rotation.y=focus+(awake?.18*sin(t*2.16):-.163)+wake*.687*sin(wake*8);
   head.rotation.x=(awake?.012:.035)*cos(t*3.1);
   body.rotation.z=awake?-.012+.053*sin(t*2.7)+.08*speed:0;
   body.rotation.x=(driven?.13:.08)*speed;
   if(music!=null){
     // Even the little unit on the table knows the last four beats.
     const nod=sin(PI*music);
     head.rotation.x+=.097*nod;
     head.rotation.y+=.41*nod*Math.max(0,-sin(PI*music/4));
     body.rotation.z+=.05*nod
   }
   reply.visible=awake&&(wake>.01||sin(t*2.71)>.411);signal.visible=!reply.visible;
   tool.rotation.y=-1.82+1.65*wake;tool.scale.z=.24+.76*wake;
   for(const [i,foot] of feet.entries()){
     foot.rotation.x=-.231*speed+.039*speed*sin(t*14+i*PI);
     foot.rotation.z=sides[i]*(.061*speed+.119*wake)
   }
 }
 return {pip,socket,animate,tool}
}

// Keep a short trail on the walkable surface. In the open, the companion
// takes a shoulder. Through an arch it follows the last clear part of the
// player's route instead of cutting a corner through the wall.
function escort(T,api){
 const partner=new T.Vector3(),trail=[];
 let side=1;
 function follow(dt,x,z,yaw,first,arriving,blocked){
   const ox=partner.x,oz=partner.z;
   const last=trail[0],jump=arriving||!last||hypot(x-last.x,z-last.z)>4.25;
   if(jump){trail.length=0;partner.set(x,0,z)}
   if(jump||hypot(x-last.x,z-last.z)>.16){
     trail.unshift({x,z});if(trail.length>26)trail.pop()
   }
   function clear(a,b,u,v){
     if(!blocked)return true;
     const n=max(1,Math.ceil(hypot(u-a,v-b)/.18));
     for(let i=1;i<=n;i++)if(blocked(a+(u-a)*i/n,b+(v-b)*i/n))return false;
     return true
   }
   const c=cos(yaw),s=sin(yaw),ahead=first?1.83:-.77;
   let fx=x,fz=z;
   for(const [sign,offset,span] of [[side,ahead,1.19],[-side,ahead,1.19],[side,0,1.1],[-side,0,1.1],[side,-ahead,.95],[-side,-ahead,.95],[0,-1.04,0],[0,1.12,0]]){
     const shoulder=sign*span,a=x-c*shoulder-s*offset,b=z+s*shoulder-c*offset;
     if(!clear(x,z,a,b))continue;
     fx=a;fz=b;if(sign)side=sign;break
   }
   if(!jump&&!clear(ox,oz,fx,fz)){
     const corner=trail.find(p=>clear(ox,oz,p.x,p.z));
     if(corner){fx=corner.x;fz=corner.z}
     else{fx=x;fz=z;partner.set(x,0,z)}
   }
   const k=jump||api.reduced?1:1-exp(-dt*6.37);
   partner.x+=(fx-partner.x)*k;partner.z+=(fz-partner.z)*k
 }
 return {partner,follow}
}

// The stage faces +X. In local coordinates each musician looks down +Z.
// The drummer's sticks, the pianist's fingers and the horn valves have
// separate pivots driven by the same swung pattern as the rag.
function musicians(T,scene,d,api){
 const {box,round,part,peg,side,strip,mount,drum,bezel,ring,wire,globe,cap}=d;
 const jade=0x096268,wine=0xad3726,gilt=0xe2a84e;
 const brassBell=new T.LatheGeometry([[.064,0],[.072,.165],[.107,.241],[.18,.309],[.32,.372],[.325,.387],[.302,.393],[.17,.33],[.094,.252],[.056,.13],[.051,0]].map(a=>new T.Vector2(...a)),26);
 function player(i){
   const root=mount(scene),strand=mount(root),paint=[jade,brass,wine][i],shell=i===1?brass:steel;
   root.rotation.y=PI/2;
   for(const s of sides){
     // Hinged hip covers, dark bellows and paired toes under the keys.
     side(graphite,s*.295,-.533,0,.279,.223);
     round(paint,s*.237,-.774,.043,.289,.41,.297,-.21);
     round(black,s*.238,-1.032,.092,.287,.379,.302);
     round(paint,s*.24,-1.25,.167,.301,.167,.474);
     for(let j=-1;j<=1;j++)box(shell,s*.24+j*.076,-1.211,.373,.042,.055,.063)
   }
   drum(graphite,0,-.378,0,.584,.459);
   for(let j=0;j<12;j++){
     const a=j*PI/6,x=sin(a)*.266,z=cos(a)*.267;
     wire([copper,alloy,wine,blue,brass][j%5],.017,[x,-.607,z],[x+.054,-.381,z+.02],[x*.72,-.136,z*1.19])
   }
   drum(shell,0,-.576,0,.744,.118);
   part(new T.CylinderGeometry(.456,.367,.506,25),paint,0,.035,0,1,1,.861);
   globe(paint,0,.316,0,1.087,.533,.686);
   for(const s of sides){
     globe(shell,s*.567,.353,0,.308,.34,.344);
     side(graphite,s*.693,.354,0,.236,.094);
     side(paint,s*.749,.354,0,.204,.052);
     side(shell,s*.78,.354,0,.105,.032)
   }
   for(const [j,r] of [.329,.283,.226,.174,.083].entries())bezel(j%2?copper:brass,0,.017,.353+j*.018,r,.029);
   for(const y of [.558,.614,.675])drum(y===.614?graphite:brass,0,y,0,.326,.057);
   const torso=mount(strand);
   if(i===1){
     // Gold protocol pianist. Twin radial shutters, sprung cheek plates
     // and the exposed throat drive above the waist wiring.
     globe(brass,0,.158,-.008,.686,.693,.616);
     globe(gilt,0,-.035,.068,.566,.535,.508);
     ring(copper,0,.176,.004,.698,PI/2);
     for(const s of sides){
       side(copper,s*.324,.06,.04,.172,.098);
       side(brass,s*.379,.06,.04,.105,.033);
       round(brass,s*.174,-.043,.227,.162,.258,.145,0,-s*.397,-s*.457);
       round(gilt,s*.133,.207,.277,.218,.077,.071,0,s*.223,s*.267);
       for(const [j,r] of [.213,.201,.174,.148].entries())bezel([copper,brass,graphite,ivory][j],s*.133,.091,.306+j*.018,r,.024,j===3);
       for(let k=-3;k<=3;k++)box(copper,s*.133+k*.019,.091,.381,.006,.121-.023*abs(k),.007);
       bezel(graphite,s*.133,.09,.389,.043,.023);
       bezel(ivory,s*.123,.104,.404,.016,.007,true);
       wire(copper,.014,[s*.23,.009,.298],[s*.227,-.079,.263],[s*.116,-.21,.249]);
       wire(brass,.016,[s*.27,.233,.155],[s*.319,.19,.083],[s*.289,-.036,.086])
     }
     round(brass,0,.023,.297,.06,.191,.082,-.23);
     round(brass,0,-.146,.244,.291,.119,.131);
     box(graphite,0,-.12,.315,.206,.034,.017);
     strip(0xffb036,0,-.122,.326,.164,.009,.006);
     round(brass,0,-.237,.179,.221,.098,.154);
     peg(steel,.048,.508,0,.026,.117)
   }else if(i===0){
     // A repurposed survey head. The old scope moves with the downbeat.
     drum(graphite,0,-.089,0,.829,.192);
     part(new T.SphereGeometry(.5,28,12,0,PI*2,0,PI/2),alloy,0,-.044,0,.896,1.055,.896);
     for(let j=0;j<10;j++){
       const plate=new T.SphereGeometry(.5,6,4,j*PI/5,.544,.33,j%2?.68:.491);
       part(plate,jade,0,-.044,0,.916,1.075,.916)
     }
     drum(jade,0,-.029,0,.924,.143);drum(copper,0,-.113,0,.929,.037);
     bezel(graphite,-.092,.168,.392,.276,.112);
     bezel(brass,-.092,.168,.457,.231,.04);
     globe(glass,-.092,.168,.474,.192,.193,.094);
     bezel(aqua,-.139,.204,.519,.039,.012,true);
     bezel(scarlet,.138,.02,.448,.063,.024,true);
     for(const s of sides){
       side(black,s*.424,.105,0,.391,.125);
       side(brass,s*.491,.105,0,.346,.092);
       side(copper,s*.55,.105,0,.235,.044)
     }
     wire(brass,.033,[-.526,.146,0],[-.479,.477,.002],[0,.645,.002],[.479,.477,.002],[.526,.146,0]);
   }else{
     // The horn player still wears the ivory flight mask from the mail run.
     globe(ivory,0,.223,-.024,.817,.814,.804);
     drum(black,0,.161,0,.823,.195,.841);
     drum(wine,0,.301,0,.847,.067);
     round(black,0,.112,.399,.143,.316,.112);
     for(const s of sides){
       round(ivory,s*.186,-.004,.218,.287,.213,.32,-.18,0,s*.24);
       side(steel,s*.384,.12,0,.296,.117);
       side(wine,s*.452,.12,0,.224,.031);
       for(let j=0;j<3;j++)box(graphite,s*(.141+j*.047),-.017,.387,.019,.079,.022,0,0,s*.24);
       wire(copper,.026,[s*.376,.089,.064],[s*.39,-.087,.143],[s*.224,-.161,.236],[s*.079,-.079,.262])
     }
     bezel(graphite,0,-.052,.299,.159,.061);
     bezel(brass,0,-.052,.352,.102,.064)
   }
   const head=mount(strand,0,i===1?.983:.82,0);
   const hands=[],tools=[],horn=i===2?mount(strand,0,.778,.282):null;
   if(i===0){
     // Kick and two toms, tension rods, snare wire and a crash cymbal.
     bezel(wine,0,-.707,1.054,1.261,.584);
     for(const z of [.769,1.354])ring(brass,0,-.707,z,1.244);
     bezel(ivory,0,-.707,1.352,1.202,.018);
     ring(copper,0,-.707,1.37,.537);
     for(const s of sides){
       drum(wine,s*.562,-.034,1.046,.788,.546);
       drum(creamHead,s*.562,.243,1.046,.788,.036);
       for(const dy of [-.28,.216])drum(brass,s*.562,dy,1.046,.817,.051);
       for(let j=0;j<8;j++)peg(alloy,s*.562+.396*sin(j*PI/4),-.056,1.046+.396*cos(j*PI/4),.023,.431);
       peg(steel,s*1.23,-.314,.682,.045,2.022);
       for(let k=-1;k<=1;k++)wire(alloy,.023,[s*1.23,-.94,.682],[s*1.23+k*.321,-1.334,.682+(k?.189:-.339)]);
       mount(root);
       globe(brass,0,0,0,.942,.072,.942);globe(gilt,0,.048,0,.231,.115,.231);
       peg(black,0,.087,0,.046,.166);
       tools.push(mount(root,s*1.23,.654,.682))
     }
   }
   if(i===2){
     // The tube loops back past the three valves to the spun flared bell.
     wire(brass,.048,[0,.778,.282],[.025,.72,.501],[.225,.58,.631],[.295,.101,.64],[.047,-.117,.636],[-.267,.087,.638],[-.245,.331,.674],[.071,.314,.637],[.25,.298,.868]);
     wire(gilt,.038,[-.266,.221,.683],[-.347,.171,.72],[-.067,-.034,.719],[.234,.077,.739],[.128,.371,.701]);
     part(brassBell,brass,.25,.298,.868,.92,1.21,.92,1.46,.633);
     bezel(copper,0,.771,.328,.118,.102);
     for(let j=-1;j<=1;j++){
       peg(gilt,j*.124,.328,.714,.088,.398);
       // Rotate the bell and valves as one piece from the mouthpiece.
       mount(horn,0,-.778,-.282);
       peg(alloy,0,0,0,.034,.112);peg(ivory,0,.066,0,.101,.041);
       tools.push(mount(horn,j*.124,-.227,.432))
     }
     mount(strand)
   }
   for(const s of sides){
     // The two-link forearms rotate around different elbow pivots.
     const length=i===2?.477:.853;
     wire(shell,.085,[0,0,0],[s*.097,-.128,.269],[s*.108,-.111,.446]);
     globe(graphite,s*.108,-.11,.446,.218,.204,.203);
     wire(shell,.078,[s*.109,-.11,.446],[s*.032,-.063,.521],[-s*(i===2?.31:.084),.04,length]);
     round(paint,-s*(i===2?.33:.094),.053,length,.188,.124,.187);
     if(i===0){
       wire(0xf7c874,.024,[0,.009,.706],[-s*.12,.136,.886],[-s*.118,.263,1.27]);
       globe(ivory,-s*.118,.263,1.27,.071,.071,.092)
     }else for(let n=-1;n<=2;n++){
       const x=-s*(i===2?.35:.10)+.043*n;
       wire(i===1?brass:alloy,.02,[x,.064,length],[x,.048,length+.074],[x,-.035,length+.151])
     }
     hands.push(mount(torso,s*.557,.362,0))
   }
   const name=['Drummer','Pianist','Horn player'][i];
   let speaking=0,level=0;
   function act(dt,t,phase,reach,age){
     const spoken=api.spokenTime(name),k=api.reduced?1:1-exp(-dt*9);
     speaking+=(Number(spoken>=0)-speaking)*k;
     level+=(api.mouth(name)-level)*k;
     const swaying=1-reach,pulse=sin(phase*2);
     strand.rotation.z=.074*sin(phase*.5)*swaying;
     const cue=i===1?-1:i===0?1:0;
     head.rotation.set(.071+.067*pulse*(1-speaking)+level*.147-speaking*.071,
       .223*sin(phase*.37)*swaying*(1-speaking)+speaking*cue*.44,.048*sin(phase+1)+speaking*.1);
     if(horn){
       // He catches the upside-down mark just before he turns it over.
       const glance=api.reduced?0:ease((age-.52)*4)*ease((1.58-age)*4);
       head.rotation.x-=.31*glance;
       head.rotation.y+=.54*glance;
       horn.rotation.x=.37*speaking+.18*glance
     }
     for(let j=0;j<2;j++){
       const s=sides[j],stroke=.5+.5*cos(phase+s*PI/2);
       const hand=hands[j];
       if(i===0){
         hand.rotation.x=mix(-.403,.248,stroke)*swaying;
         if(j&&spoken>0)hand.rotation.x-=.56*ease((spoken-2.67)*4)*ease((4.32-spoken)*3);
         hand.rotation.y=s*.19*sin(phase*.25);
         tools[j].rotation.x=.142+.095*sin(phase*4)*stroke
       }else if(i===1){
         hand.rotation.x=(.044+.093*pulse*s)*swaying;hand.rotation.y=.317*sin(phase*.43+j);
         hand.position.x=s*.564+.167*cos(phase*.31)
       }else hand.rotation.x=-.221+.036*sin(phase*.83+j)+.297*speaking
     }
     if(i===2){
       const q=t/beat,k=Math.floor(q),melody=score[Math.floor(k/4)%score.length][2];
       const note=melody[k%4*2+(q-k>=.626?1:0)];
       for(let j=0;j<tools.length;j++)tools[j].position.y=-.229-((note>>j)&1)*.048*(1-speaking)
     }
   }
   return {root,act}
 }
 const creamHead=0xf6ddb0,mix=(a,b,t)=>a+(b-a)*t;
 return [player(0),player(1),player(2)]
}

const beat=60/141;
function jumpTune(api){
 let ctx,bus,pan,filter,reed,piano,band,room,meter,step=0,next=0,active=false,last=0;
 const wave=partials=>ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials));
 function play(key,at,len,vol,tone,bend=0){
   const o=ctx.createOscillator(),g=ctx.createGain(),hz=440*2**((key-69)/12);
   if(tone)o.setPeriodicWave(tone);
   o.frequency.setValueAtTime(hz*(1-bend),at);
   o.frequency.exponentialRampToValueAtTime(hz,at+.043);
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.009);
   g.gain.exponentialRampToValueAtTime(.00006,at+len);
   o.connect(g);g.connect(bus);o.start(at);o.stop(at+len+.021)
 }
 return {
   levels(){
     if(!active||!ctx?.createAnalyser)return;
     if(!meter){
       const analyser=ctx.createAnalyser();analyser.fftSize=256;analyser.smoothingTimeConstant=.58;
       filter.connect(analyser);meter={analyser,bins:new Uint8Array(analyser.frequencyBinCount)}
     }
     meter.analyser.getByteFrequencyData(meter.bins);
     return meter.bins
   },
   fill(){
     if(!active||!band.ready)return;
     // Two brushes in the gap before Nessa says who is playing.
     const at=ctx.currentTime+.013;
     band.play(bus,'snare',59,at,.225,.62);
     band.play(bus,'snare',62,at+beat*.373,.234,.89)
   },
   verdict(){
     if(!active)return;
     const start=ctx.currentTime+.17;
     // Two high notes and a flat one. The drummer corrects it a beat later.
     for(const [key,offset] of [[78,0],[81,.18],[62,.36],[86,1.41]])
       if(band.ready)band.play(bus,offset>1?'reed':'trumpet',key,start+offset,.421,.31,.064);
       else play(key,start+offset,.49,.115,reed,.074)
   },
   update(on,volume=0,side=0,openness=1){

     if(!on&&!active)return;
     if(!ctx){
       if(!api.output)return;
       ctx=api.output.context;band=session(ctx);bus=ctx.createGain();bus.gain.value=0;
       pan=ctx.createStereoPanner?.();filter=ctx.createBiquadFilter();filter.Q.value=.37;
       bus.connect(filter);filter.connect(pan||api.output);pan?.connect(api.output);
       room=reflections(filter,api.output);
       reed=wave([0,1,.24,.45,.09,.21,.011,.08]);piano=wave([0,1,.47,.16,.12,.08,.02])
     }
     const now=ctx.currentTime;
     if(active!==on){
       active=on;last=-1;
       if(!on){bus.gain.setTargetAtTime(0,now,.047);return}
       step=0;next=now+.028;
     }
     if(now-last>.057){
       last=now;bus.gain.setTargetAtTime(volume*api.musicGain,now,.071);
       filter.frequency.setTargetAtTime(480+10300*openness,now,.094);
       pan?.pan.setTargetAtTime(side,now,.091)
     }
     if(next<now-.2)next=now+.03;
     while(next<now+.18){
       if(band.ready){swing(band,bus,score,step++,next,beat);next+=beat;continue}
       const [bass,chord,melody]=score[Math.floor(step/4)%score.length],b=step%4;
       play(bass+(b===2?7:b%2?12:0),next,b%2?.26:.49,b%2?.042:.107,piano);
       if(b%2)chord.forEach((n,i)=>play(n,next+.009*i,.225,.036,piano));
       for(const i of [0,1]){
         const key=melody[b*2+i],at=next+i*beat*.626;
         if(key)play(key,at,i?.19:.345,i?.058:.071,reed,i?.014:.042);
         play(i?98:96,at,.054,.009,piano,.24)
       }
       next+=beat;step++
     }
     // next already includes the scheduling lookahead. Back out that lead
     // so the band and the dancers land on what the player can hear.
     return max(0,step+(now-next)/beat)
   },
   dispose(){room?.disconnect();bus?.disconnect();filter?.disconnect();pan?.disconnect()}
 }
}
export function* cantina({T,scene,fleck,camera,box,neon,part,sign,spot,block,use,flush,group,cyl,lens,oct,api,takeAmber,leaveStool}){
 const {PI,sin,cos}=Math,ink=0x2a2423,cream=0xffe2ad,brass=0xd49a50,ocean=0x355358;
 const song=jumpTune(api);
 let met=api.has?.('liner-pip')||false,playing=false,inside=false,arriving=met,count=0,hint=0;
 const club=new T.Group();scene.add(club);
 flush();group(club);
 function cluster(){
   flush();const g=new T.Group();club.add(g);group(g);return g
 }
 club.position.y=-drop;
 const room=vault(T,club,fleck,block,clayPlate),{doorway,walls}=room;
 // Smooth the cantina spotlight volumetric shaft before first shader compile
 // so the louvre cone has soft penumbra instead of checkerboard dither stippling.
 const hazeOld=/float haze=0\.;[\s\S]*?colour\+=vec3\(\.031,\.025,\.0136\)\*haze\*length\(path\)\*\.095;/;
 const hazeNew=`float haze=0.;
       vec3 path=(cameraPosition-p)*min(1.,18./max(.001,length(cameraPosition-p)));
       float dither=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
       for(int i=0;i<12;i++){
         vec3 q=p+(float(i)+.32+.36*dither)*(1./12.)*path;
         vec2 luv=vec2(q.x-(54.-q.z)*.38,q.y+(54.-q.z)*.617);
         float lframe=1.-smoothstep(.76,1.16,max(abs(luv.x+13.8)*.256,abs(luv.y-11.82)*1.06));
         float lrib=.54+.46*cos((luv.x+13.8)*3.5814);
         float lbar=smoothstep(0.,.18,abs(luv.y-11.72));
         haze+=lframe*lrib*lbar*(1.-smoothstep(-8.,-6.,q.x));
       }
       colour+=vec3(.031,.025,.0136)*haze*length(path)*.063;`;
 const patched=new Set();
 club.traverse(o=>{
   const m=o.material;
   if(m?.isShaderMaterial&&!patched.has(m)&&typeof m.fragmentShader==='string'&&hazeOld.test(m.fragmentShader)){
     m.fragmentShader=m.fragmentShader.replace(hazeOld,hazeNew);
     patched.add(m)
   }
 });
 // Frame the person across the table, or the object being handled. The
 // chase camera keeps tracking underneath this shot. A look or step ends it.
 const eye=new T.PerspectiveCamera();
 let glance='',age=0,blend=0,rival=-1,turnTo=null,cutaway=false;
 function frame(name){
   const narrow=camera.aspect<.86;
   switch(name){
     case 'Drummer':case 'Pianist':case 'Horn player':{
       const z=sources[name][1],dz=name==='Pianist'?.86:name==='Drummer'?-1.33:1.31;
       eye.position.set(-14.94,9.34,z+dz);eye.lookAt(-17.7,narrow&&name==='Drummer'?8.83:8.415,z);break
     }
     case 'Kit':
       eye.position.set(-12.21,8.48,50.82);eye.lookAt(-14.19,7.96,52.47);break;
     case 'Ollo':
       eye.position.set(-8.86,8.38,50.91);eye.lookAt(-7.09,7.95,52.51);break;
     case 'Roz':
       eye.position.set(-13.44,8.79,39.43);eye.lookAt(-12.72,8.125,37.08);break;
     case 'Receipt':
       eye.position.set(-8.46,8.74,49.79);eye.lookAt(-8.442,7.014,50.65);break;
     case 'Tap':
       eye.position.set(-9.639,8.394,narrow?39.919:40.138);eye.lookAt(narrow?-9.86:-9.993,8.136,38.256);break;
     default:return
   }
   if(narrow)eye.translateZ(name==='Tap'?1.12:.54)
 }
 function focus(name){
   glance=name;age=0;turnTo=null;cutaway=false;
   rival=name==='Red twin'?0:name==='Blue twin'?1:-1;
   frame(name)
 }
 yield;
 const patrons=regulars(T,club,api,use,focus,room.light);
 yield;
 group(club);
 spot(-7.84,7.9188,38.463,.86,.67,0,.94);
 spot(-7.478,7.9189,38.388,.528,.484,0,.78);
 const sources={Roz:[-12.87,37.04],Ollo:[-7.01,52.54],Kit:[-14.22,52.48],
   'Red twin':[-9.09,43.72],'Blue twin':[-10.25,47.62],Pianist:[-17.89,45.59],Drummer:[-17.89,41.5],'Horn player':[-17.89,49.68]};
 group(doorway);
 sign('CANTINA',-4.46,12.84,45.7,3.61,.77,'#eac497',PI/2);
 group(club);
 const stage=[-1,0,1].map(i=>{
   const z=45.59+4.09*i;
   spot(-17.91,7.326,z,2.85,3.44,0,.86);
   const bounce=spot(-19.22,9.67,z,4.05,5.16,i===0?0xffca7c:0xe49044,.26,true);
   bounce.rotation.y=PI/2;return bounce
 });
 // A dark walnut upright with worn ivory keys.
 const keys=cluster();
 box(-16.998,8.008,45.552,.911,1.414,5.37,0x523322);
 for(const s of [-1,1]){
   const z=45.55+s*2.54;
   part(cyl,-16.72,7.68,z,.138,1.89,.138,0x3a2217);
   for(const y of [6.843,7.2,8.46])part(cyl,-16.72,y,z,.164,.121,.164,brass);
   part(cyl,-16.72,6.62,z,.194,.31,.194,ink);
   spot(-16.64,6.464,z,1.92,1.42,0,.92)
 }
 box(-16.47,8.64,45.55,.39,.19,5.53,0x452318);
 box(-16.532,7.846,45.55,.131,.81,4.79,0x2d1a13);
 for(const y of [7.54,8.51])box(-16.626,y,45.552,.094,.056,5.21,brass);
 for(let k=0;k<18;k++){
   const z=43.01+k*.298;
   box(-16.75,8.84,z,.74,.16,.28,cream,0,0,-.36);
   if(![2,6].includes(k%7))box(-16.61,8.88,z+.121,.48,.076,.113,ink,0,0,-.36);
   box(-16.452,7.89,z,.041,.531,.034,k%5?0x624432:brass)
 }
 flush();group(club);keys.scale.z=.684;keys.position.z=45.55*(1-keys.scale.z);
 const serve=water(T,club,room.light);
 let fill=0;
 for(const x of [-8.22,-13.02]){
   const z=50.96;
   part(cyl,x,7,z,.23,1.04,.23,brass);
   part(cyl,x,7.56,z,1.22,.21,1.22,ocean);
   part(cyl,x,7.46,z,1.23,.056,1.23,brass);
   spot(x,6.532,z,4.93,3.88,0,.84);
   block(x,z,2.14,2.14)
 }
 // The receipt is readable on the table. Its ink changes once, on payment.
 const paper=document.createElement('canvas');paper.width=256;paper.height=384;
 const receipt=new T.CanvasTexture(paper);receipt.colorSpace=T.SRGBColorSpace;receipt.anisotropy=4;receipt.userData.keepCanvas=true;
 const slip=new T.Mesh(new T.PlaneGeometry(.668,1.002),new T.MeshBasicMaterial({map:receipt,toneMapped:false}));
 slip.position.set(-8.22,7.69,50.72);slip.rotation.set(-PI/2,PI+.3,0,'YXZ');club.add(slip);
 function printBill(paid){
   const c=paper.getContext('2d');
   c.fillStyle='#eaddbc';c.fillRect(0,0,256,384);c.fillStyle='#38291c';
   c.textAlign='center';c.font='bold 30px Georgia';c.fillText('The Odd Nuts',128,53);
   c.font='bold 15px monospace';c.fillText('TABLE 04   /   PIP',128,88);
   c.fillRect(25,105,206,2);c.fillRect(25,223,206,2);
   c.font='bold 19px monospace';c.textAlign='left';
   c.fillText('3   Soda water',26,148);c.fillText('1   Bowl of nuts',26,184);
   c.font='italic 18px Georgia';c.fillText(paid?'Thank you, Pip.':'Please ring the bell.',30,343);
   c.strokeStyle='#74482e28';c.lineWidth=5;
   c.beginPath();c.arc(246,123,64,1.79,4.28);c.stroke();
   if(paid){
     c.save();c.translate(122,275);c.rotate(-.129);c.fillStyle=c.strokeStyle='#9d2b19';
     c.lineWidth=6;c.strokeRect(-76,-35,152,70);c.textAlign='center';c.font='bold 49px monospace';c.fillText('PAID',0,16);c.restore()
   }
   receipt.needsUpdate=true
 }
 // The empty round and the remains of the bowl on Pip's bill.
 const rim=new T.TorusGeometry(1,.077,6,24),nut=new T.TorusGeometry(1,.392,5,6);
 for(const [x,z] of [[-7.61,51.08],[-7.853,51.388],[-7.542,51.44]]){
   part(cyl,x,7.674,z,.178,.015,.178,0x231d19);
   part(cyl,x,7.84,z,.127,.324,.127,0x604332);
   part(cyl,x,8.004,z,.115,.012,.115,ink);
   for(const y of [7.719,7.954,8.012])part(rim,x,y,z,.126,.126,.094,brass,0,PI/2)
 }
 part(cyl,-8.476,7.73,51.621,.236,.127,.236,0x904734);
 part(rim,-8.476,7.807,51.621,.244,.244,.192,brass,0,PI/2);
 for(let i=0;i<9;i++){
   const u=i*2.41,r=i*.018;
   part(nut,-8.466+r*cos(u),7.806+.017*cos(u),51.621+r*sin(u),.037,.037,.058,i%3?brass:0xa7bcc7,u,1.23+cos(u)*.3,.25)
 }
 for(const s of [-1,1]){
   part(cyl,-8.463+s*.052,7.849,51.554,.017,.139,.017,0xadb9bf,.86*s,PI/2);
   part(oct,-8.415+s*.052,7.849,51.554+s*.048,.042,.037,.042,0xadb9bf,.86*s,PI/2)
 }
 part(cyl,-8.87,7.69,51.22,.312,.041,.312,ink);
 part(cyl,-8.87,7.724,51.22,.291,.064,.291,brass);
 part(lens,-8.87,7.792,51.22,.252,.184,.252,brass);
 const plunger=cluster();
 part(cyl,0,.034,0,.031,.131,.031,ink);
 part(cyl,0,.09,0,.084,.04,.084,brass);
 plunger.position.set(-8.87,7.954,51.22);
 const seal=cluster();
 part(new T.TorusGeometry(.089,.031,7,24),0,0,0,1,1,.498,0xadb9bf,0,PI/2);
 flush();group(club);
 seal.visible=api.has('liner-tab');seal.position.set(-8.518,7.706,50.616);
 const paidAt=seal.position.clone(),release=new T.Vector3(),reachBell=new T.Vector3(),beside=new T.Vector3(-9.88,7.273,50.977);
 let tip=-1,ring=-1,ding=0,pipHint=false,approach=0;
 const departure=new T.Vector3();
 // Work about the rim. A straight chord from Ollo's side goes through
 // the tabletop and a late change in the escort's shoulder swaps sides.
 const bearing=p=>atan2(p.z-50.96,-8.22-p.x);
 function roundTable(p,origin,k){
   const angle=bearing(origin)*(1-k)+bearing(beside)*k;
   const r=max(1.66,hypot(origin.x+8.22,origin.z-50.96))*(1-k)+1.66*k;
   p.set(-8.22-r*cos(angle),origin.y+(beside.y-origin.y)*k+.32*sin(PI*k),50.96+r*sin(angle))
 }
 function finishPayment(){
   seal.visible=true;seal.position.copy(paidAt);seal.rotation.x=0;
   tip=-1;tool.rotation.x=0;bill.label='Read the receipt'
 }
 function bell(){ring=0;api.foley('deskBell',.91,.16)}
 printBill(seal.visible);
 yield;
 const kit=workshop(T);
 const trio=musicians(T,club,kit,api);
 yield;
 // The house band doubles as the judging panel. The last player has a
 // perfectly respectable nine, once he gets his paddle the right way up.
 let encore=-1,notice='',floorShot=0;
 const dance=chorus(api,()=>{
   notice='';encore=0;song.fill();
   api.foley('encore',.64)
 });
 const cards=trio.map((_,i)=>{
   const arm=cluster();
   part(cyl,0,.95,0,.057,1.9,.057,brass);
   const card=cluster();
   box(0,0,0,.133,1.42,1.49,ink);
   neon(.074,0,0,.026,1.356,1.416,brass);
   flush();group(club);
   const paper=document.createElement('canvas');paper.width=paper.height=192;
   const ctx=paper.getContext('2d');
   ctx.fillStyle='#ffedbc';ctx.fillRect(0,0,192,192);
   ctx.fillStyle='#30192a';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.font='900 145px monospace';ctx.fillText(i===2?'9':'10',96,108);
   const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;
   const face=new T.Mesh(new T.PlaneGeometry(1.32,1.26),new T.MeshBasicMaterial({map,toneMapped:false}));
   face.rotation.y=PI/2;face.position.x=.092;card.add(face);
   arm.visible=card.visible=false;
   return {arm,card}
 });
 // Pip can follow the courier through the rest of the ship.
 flush();group(scene);
 const {pip,socket,animate,tool}=companion(T,scene,kit);
 const {partner,follow}=escort(T,api);
 pip.scale.setScalar(.56);pip.position.set(-13,8.064,51);
 const shade=spot(0,0,0,1.9,1.52,0,.85),wash=spot(0,0,0,1.05,.91,0x66ffff,.39);
 let waking=0;
 const amber=cluster();
 part(cyl,0,-.03,0,.066,.5,.066,ink);
 for(let i=0;i<7;i++)part(cyl,0,-.22+i*.057,0,.076,.034,.076,i%3?brass:cream);
 part(cyl,0,.18,0,.093,.111,.093,cream,0,0,0,true);
 part(cyl,0,.786,0,.051,1.12,.051,0xff9f34,0,0,0,true);
 part(cyl,.022,.786,0,.037,1.12,.037,0xfff5dd,0,0,0,true);
 const glow=spot(0,.77,0,1.5,2.32,brass,.86,true);glow.rotation.y=PI/2;
 amber.position.set(-13,7.88,45.7);
 flush();group(club);
 part(oct,-13,6.97,45.7,.52,1.03,.52,brass);
 part(cyl,-13,7.51,45.7,.5,.082,.5,cream,0,0,0,true);
 block(-13,45.7,.86,.86);
 flush();group(scene);
 const bladeAction=use(-13,45.7,'Take the amber saber',takeAmber,0,3.56);
 const friend=use(-13,51,'Wake the little droid',()=>{
   if(met)return;
   focus('Pip');met=arriving=true;bill.label='Settle Pip’s bill';waking=api.reduced?0:1;api.foley('servo',.68);
   api.speak?.('Pip','You’re picking up the bill, right?');
   api.discover('liner-pip','');pipHint=true
 },0,3.48);
 const bill=use(-8.22,51,seal.visible?'Read the receipt':met?'Settle Pip’s bill':'Check the bill',()=>{
   if(tip>=0)return;
   if(!met||seal.visible)bell();
   if(seal.visible){
     api.read({kicker:'The Odd Nuts  /  Table 4',title:'Paid in full',body:'Three sparkling waters, a bowl of nuts and one small washer for Roz. Signed, Pip.'});
     return
   }
   if(met){
     focus('Receipt');bill.label='';tip=0;waking=0;
     departure.copy(pip.position);
     approach=max(.414,.241*abs(bearing(departure)));
     // Ring on the next eighth after Pip reaches the edge of the table.
     ding=beat*(Math.ceil(2*(count+(approach+.053)/beat))*.5-count);
     api.discover('liner-tab','');
     return
   }
   api.read?.({kicker:'The Odd Nuts  /  Table 4',title:'One small repair',body:'“Someone left a little blue droid at the next table. Could you wake him up? He’s the only one who knows how to pay the bill.”'})
 },0,2.88,'Roz');
 let seated=false,panned=false;
 function stand(){
   if(!seated)return;
   leaveStool(eye.rotation.y,eye.rotation.x,panned);
   seated=false;api.root.classList.remove('at-bar');stool.label='Sit at the bar';api.foley('stool',.5);
   if(glance==='Stool'){glance='';if(api.reduced)blend=0}
 }
 function lookAround(dx,dy){
   if(!dx&&!dy)return;
   eye.rotation.z=0;
   eye.rotation.y-=dx*.0028;
   eye.rotation.x=max(-1.36,min(1.34,eye.rotation.x-dy*.0028));
   panned=true
 }
 block(-6.64,39.57,.59,.59);
 const stool=use(-6.74,40.03,'Sit at the bar',()=>{
   if(seated){stand();return}
   if(api.speaking)return;
   seated=true;api.root.classList.add('at-bar');panned=false;focus('Stool');fromStool();stool.label='Stand up';
   api.foley('stool',.78)
 },0,1.35);
 stool.stop=true;
 function fromStool(){
   const steady=!api.motion.amount||api.reduced;
   const u=ease((age-1.58)/2.57);
   const scan=steady?Number(age>=2.18):u*u*(3-2*u);
   eye.rotation.order='YXZ';
   eye.position.set(-6.78,7.916,39.476);
   eye.lookAt(-7.845,7.493,38.49);
   const {x,y}=eye.rotation;
   eye.lookAt(-17.89,8.26,45.66);
   // A seated pan turns at the neck. Keep the counter and stage level.
   eye.rotation.set(x+(eye.rotation.x-x)*scan,y+(eye.rotation.y-y)*scan,0,'YXZ');
 }
 const tap=use(-10,37.8,'Fill a glass',()=>{
   if(fill>0&&fill<1)return;
   focus('Tap');fill=.001;api.foley('switch');api.foley('pour',.8)
 },0,3.2);
 return {
   invitation(x,z){
     if(!playing&&!glance&&encore<0&&!api.speaking&&x< -6.54&&x> -10.26&&abs(z-45.68)<1.28)return dance.action
   },
   get steps(){return dance.pose},get floorShot(){return floorShot},
   source:name=>name==='Pip'?[pip.position.x,pip.position.z]:sources[name],
   verdict(message){notice=message;encore=0;song.verdict()},
   focus,stand,lookAround,get seated(){return seated},get reply(){return !!glance&&glance!=='Tap'&&(api.speaking||glance==='Receipt'&&tip>=0)},
   get close(){return blend>.55&&rival<0},get waking(){return glance==='Pip'||waking>0||tip>=0},get framing(){return blend>0||dance.active||floorShot>.01},get look(){return dance.active||floorShot>.1?-PI/2:glance?turnTo:null},
   get inside(){return inside},silence(){song.update(false)},get playing(){return playing},get met(){return met},model:pip,socket,partner,
   item:()=>({id:'pip',name:'Pip',icon:'robot',description:met?'Pip hovers after a jump and pulls in loose nuts.':'Wake the robot on a cantina table.',action:playing?'Play as knight':'Play as Pip',locked:!met,active:playing}),
   hidden:(a,taken)=>a===bladeAction&&taken||a===friend&&met||a===stool&&api.speaking,
   equip(id){
     if(id!=='pip')return;
     if(!met){api.note('Wake Pip at a table in the cantina.');return}
     // Hand control over immediately. The bill was saved when it was paid.
     if(tip>=0){
       if(tip<ding+.619)printBill(true);
       finishPayment();glance='';blend=0
     }
     playing=!playing;arriving=true;waking=0;api.foley(playing?'servo':'stow',.8);
     api.note(playing?'Pip can hover and pull in loose nuts.':'You’re back with the knight.')
   },
   levels:song.levels,fill:song.fill,get songBeat(){return count},
   rhythm(t,x,z,yaw,deck,broadcast){
     const here=!deck&&x< -4.5&&z>35.75&&z<54.38;
     // Outside the room, only the sound passing through the arch reaches you.
     const range=hypot(x+17.89,z-45.59),opening=hypot(x+4.5,z-45.68);
     const through=deck||z<35.75||z>54.38?0:ease((-x-3.41)/3.03);
     const clear=deck?0:ease(1-opening/16);
     const level=((1-through)*.19*clear*clear+through*(.55-.013*range))*(api.speaker?.43:1);
     const listener=seated?eye.rotation.y:yaw;
     const azimuth=((-17.89-x)*cos(listener)-(45.59-z)*sin(listener))/max(1,range);
     const air=broadcast&&!here;
     const playing=(air||!!clear||here)&&api.audible&&!document.hidden;
     const position=air?song.update(playing,api.speaker?.109:.361,0,.207)
       :song.update(playing,level,.58*azimuth,through+(1-through)*(.031+.18*clear));
     // The band and dancers are visible through the arch from the
     // postal deck. Keep their place in the tune when the sound is off.
     count=position??max(0,t/beat);
     return !deck&&!(rival>=0&&glance)?count:null
   },
   update(dt,t,x,z,base,yaw,taken,first,alt,vx,vz,blocked,twins,free,impact){
     const here=x< -4.5&&z>35.75&&z<54.38;
     if(glance){
       age+=dt;
       const paid=glance==='Receipt';
       const voice=paid?'Roz':glance;
       const spoken=api.spokenTime(voice);
       const hold=seated||glance==='Tap'&&age<2.23||paid&&tip>=0||spoken>=0||glance==='Pip'&&api.speaking&&!api.speaker;
       // At the pause after "washer", cut across the room to Roz. Never
       // interpolate through the dancers and the bar on the way back.
       if(paid&&!cutaway&&spoken>1.36&&tip<0){frame('Roz');cutaway=true}
       if(!here||first&&!seated||!free||alt>.05||!hold){
         stand();
         if(cutaway)blend=0;
         glance=''
       }
     }
     if(!here||first&&!seated)blend=0;
     if(seated){
       if(!panned)fromStool();
       if(age>=.52&&!api.has('liner-twelve')){
         api.remember('liner-twelve');
         if(api.has('liner-fruit'))api.note('There’s number twelve.',2.14)
       }
     }
     if(glance||blend){
       if(glance==='Pip'){
         const p=pip.position;
         eye.position.set(p.x-1.01,7.98+.31*(p.y-6.55),p.z-(camera.aspect<.86?2.74:1.96));
         eye.lookAt(p.x,p.y+.13,p.z)
       }
       if(glance==='Receipt'&&!cutaway&&tip>=0&&api.motion.amount&&!api.reduced){
         // Bring the little brass fingers into view, then follow the washer.
         const v=ease((tip-ding-.03)/.61),s=v*v*(3-2*v);
         eye.position.set(-9.217+.757*s,8.36+.38*s,48.874+.916*s);
         eye.lookAt(-9.074+.632*s,7.235-.221*s,50.65);
         if(camera.aspect<.86)eye.translateZ(1.81-1.27*s)
       }
       if(rival>=0&&glance){
         // Both brothers step aside for passing players. Track the shoulder
         // they actually planted rather than the empty spot at their mark.
         const b=twins[rival],narrow=camera.aspect<.86;
         turnTo=atan2(x-b.x,z-b.z);
         const a=turnTo-b.side*.678,d=narrow?3.674:2.621;
         eye.position.set(min(-5.5,b.x+d*sin(a)),7.711,b.z+d*cos(a));
         eye.lookAt(b.x+.193*sin(turnTo),7.239,b.z+.193*cos(turnTo))
       }
       blend=api.motion.amount===0||api.reduced&&seated?Number(!!glance):glance?min(1,blend+dt*2.94):max(0,blend-dt*4.2);
       const k=blend*blend*(3-2*blend);
       camera.position.lerp(eye.position,k);camera.quaternion.slerp(eye.quaternion,k)
     }
     club.visible=z>17&&z<65;
     dance.update(dt,count,here&&free&&!first&&!alt&&!playing&&!glance&&twins[0].hp&&twins[1].hp);
     const judges=!notice&&encore>=0&&encore<3.51&&floorShot>.99&&free;
     if(!judges)floorShot=dance.active?dance.pose?.amount??0:max(0,floorShot-dt*3.51);
     if(floorShot&&!first){
       const still=api.motion.amount===0;
       const k=still?Number(dance.active||judges):floorShot;
       // Keep the three pairs of boots in shot, including on portrait.
       const spread=camera.aspect<.86;
       const lift=still?Number(judges):notice||encore<0?0:ease(encore*1.54);
       eye.position.set((spread?2.17:-2.01)+lift*.72,(spread?7.72:7.31)+lift*.98,45.68-(still?0:.39*cos(count*PI/8)));
       eye.lookAt(-8.84,7.02+lift*.97,45.68);
       const mix=k*k*(3-2*k);
       camera.position.lerp(eye.position,mix);camera.quaternion.slerp(eye.quaternion,mix)
     }
     if(club.visible)room.update(x,base+1+alt,z,twins);
     if(club.visible)patrons(dt,t,x,z,encore>=0&&encore<2.6,fill,impact);
     if(fill>0&&fill<1){
       fill=min(1,fill+dt*.91);
       if(fill===1){tap.label='Refill your glass';if(here)api.foley('glass',.74)}
       else tap.label=''
     }
     if(pipHint&&!api.speaking){
       if(here&&!playing)api.note('Choose Pip in Inventory to hover and collect nuts.',3.5);
       pipHint=false
     }
     const lastTip=tip;
     if(tip>=0){
       tip=api.reduced||playing&&!glance?ding+1.2:tip+dt;
       if(lastTip<ding&&tip>=ding)bell()
     }
     if(ring>=0){
       ring+=dt;
       plunger.position.y=7.954-(api.reduced?0:.056*sin(PI*min(1,ring/.24)));
       if(ring>=.24)ring=-1
     }
     if(club.visible)serve(t,fill,api.reduced,here&&hypot(x+10.08,z-38.363)<5.6);
     // Cut away only the side wall when the chase arm trails outside the room.
     walls[0].visible=first||!here||camera.position.z>36.1;
     walls[1].visible=first||!here||camera.position.z<53.9;
     if(here!==inside){
       inside=here;hint=0;
       if(here&&!api.has('liner-cantina'))api.discover('liner-cantina','')
     }
     // Leave the first two bars to the dancers. Only offer the side game
     // when someone has stopped to watch and nothing else needs a reply.
     if(here&&hint>=0){
       if(!free||dance.active||!twins[0].hp||!twins[1].hp||hypot(x+9.67,z-45.68)>3.2)hint=-1;
       else if((hint+=dt)>beat*8&&!api.speaker&&!glance&&hypot(vx,vz)<.1){
         if(!api.has('liner-pin'))api.note(api.mobile?.()?'Tap Swing near a twin to spar.':'Press X near a twin to spar.',2.6);
         hint=-1
       }
     }
     if(encore>=0){
       encore+=dt;
       if(encore>3.95||!here){if(here&&notice)api.note(notice,3.2);encore=-1}
     }
     for(let i=0;i<3;i++){
       const phase=count*PI+i*1.7;
       const player=trio[i],actor=player.root;
       actor.visible=here||z>29&&z<60;
       if(actor.visible)actor.position.set(-17.89,8.62,45.59+(i-1)*4.09);
       const {arm,card}=cards[i],age=encore-.18*i;
       arm.visible=card.visible=age>=0&&encore<3.87;
       const lift=card.visible?(api.reduced?1:Math.min(1,age/.24,(3.87-encore)/.32)):0;
       const reach=1-(1-lift)**3;
       if(actor.visible){
         player.act(dt,count*beat,phase,reach,age);
         stage[i].material.opacity=api.reduced?.19:.14+.07*(.5+.5*cos(phase))+.071*reach
       }
       if(!card.visible)continue;
       const z0=actor.position.z+(1-i)*1.07;
       arm.position.set(-17.21,8.76,z0);arm.scale.y=reach;
       card.position.set(-17.19,8.76+1.92*reach,z0);
       card.scale.setScalar(reach);
       const flip=i===2?ease((age-1.07)/.29):1;
       if(i===2&&age>=1.36&&age-dt<1.36)api.foley('switch',.39,-.54);
       card.rotation.x=api.reduced?(flip<.5?PI:0):PI*(1-flip*flip*(3-2*flip))+.076*sin(phase)*reach
     }
     // Clear the lens on the way out, like the other floor pickups.
     const lensPosition=camera.position;
     const range=hypot(lensPosition.x+13,lensPosition.z-45.7,max(0,abs(lensPosition.y-7.91)-.81));
     const size=first?1:T.MathUtils.smoothstep(range,1.15,2.62);
     amber.visible=!taken&&size>0;
     amber.scale.setScalar(size);
     amber.position.y=7.88+.06*sin(t*2.4);
     const speed=min(1,hypot(vx,vz)/7);
     const wasUp=waking>.39;
     waking=max(0,waking-dt*.67);
     let look=atan2(51-z,x+13),floor=7.665-drop;
     if(met){
       follow(dt,x,z,yaw,first,arriving,blocked);
       const dx=partner.x-x,dz=partner.z-z;
       look=atan2(dz,-dx);
       floor=playing?base:partner.z>=30?floorAtBar(partner.x,partner.z):base;
       if(!playing&&base<6.46&&abs(partner.x)<4.44&&partner.z<23.72)floor=min(6.45,max(0,(partner.z-6.55)*.38));
       const face=playing?(speed>.01?atan2(-vz,vx):yaw+PI/2):look;
       if(playing)look=face;
       else if(glance==='Pip')look=2.08;
       pip.rotation.y+=atan2(sin(face-pip.rotation.y),cos(face-pip.rotation.y))*(arriving||api.reduced?1:1-exp(-dt*4.37));
       arriving=false;pip.visible=!(playing&&first);
       pip.scale.setScalar(playing?.759:.613);
       pip.position.set(playing?x:partner.x,floor+.708*pip.scale.y+(playing?alt:0),playing?z:partner.z);
       if(waking>.39&&here){
         // Pip swivels on the table before he hops down beside you.
         const u=ease((.92-waking)/.53),s=u*u*(3-2*u);
         const table=7.665-drop;
         pip.position.x=-13+(partner.x+13)*s;pip.position.z=51+(partner.z-51)*s;
         pip.position.y+=(table-floor)*(1-s)+.74*sin(u*PI);
         if(hypot(pip.position.x+13,pip.position.z-51)<1.22)floor=table
       }else if(wasUp&&here)api.foley('metal',.63)
     }else{
       pip.visible=here||z>28&&z<60;
       pip.position.set(-13,floor+.708*pip.scale.y,51);pip.rotation.y=.798
     }
     let hand=0;
     if(tip>=0&&!api.reduced){
       const arrive=ease(tip/approach),away=ease((tip-ding-.59)/.36);
       const move=arrive*(1-away),k=move*move*(3-2*move);
       roundTable(pip.position,away?pip.position:departure,k);
       pip.rotation.y+=atan2(-sin(pip.rotation.y),cos(pip.rotation.y))*k;
       look+=atan2(sin(.386-look),cos(.386-look))*k;
       hand=ease((tip-approach+.201)/.213)*ease((ding+.52-tip)/.249)
     }
     shade.visible=pip.visible;wash.visible=met&&pip.visible;
     shade.position.set(pip.position.x,floor+.058,pip.position.z);
     wash.position.set(pip.position.x,floor+.063,pip.position.z);
     if(pip.visible)animate(dt,t,look,met?speed:0,met,playing,waking,here&&!api.reduced&&!playing&&!waking&&speed<.02?count:null);
     if(tip>=0){
       // Keep the washer in the gripper until release, then integrate its
       // flight for .46 seconds. The dialogue can be interrupted at any time.
       const flight=tip-ding-.159,u=ease(flight/.46);
       if(hand){
         // The washer pushes the button down. Aim in the panel's space,
         // so head movement and the alternate playable scale keep contact.
         reachBell.copy(plunger.position);
         reachBell.y+=.128-drop+.109*ease((ding-tip)/.144);
         tool.parent.worldToLocal(reachBell).sub(tool.position);
         const {x,y,z}=reachBell;
         tool.rotation.order='YXZ';
         tool.rotation.y+=(atan2(x,z)-tool.rotation.y)*hand;
         tool.rotation.x=-hand*(atan2(y,hypot(x,z))+.29*ease(flight/.118));
         tool.scale.z+=hand*(reachBell.length()/.484-tool.scale.z)
       }else tool.rotation.x=0;
       if(u===0||flight<=dt){
         tool.localToWorld(release.set(0,0,.484));
         release.y+=drop
       }
       seal.visible=tip>.294;
       seal.position.lerpVectors(release,paidAt,u);
       seal.position.y+=1.037*u*(1-u);
       seal.rotation.x=PI*2*(u-1);
       if(lastTip<ding+.619&&tip>=ding+.619){
         printBill(true);
         if(here)api.foley('washer',.92,-.12);
         if(glance==='Receipt'||here&&first&&!api.speaking)api.speak('Roz','He tipped me a washer. I’ve been looking for one that size.')
       }
       if(flight>=.95)finishPayment()
     }
   },
   dispose(){api.root.classList.remove('at-bar');song.dispose()}
 }
}
