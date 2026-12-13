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
function companion(T,scene,d){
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
 function animate(dt,t,yaw,speed,awake,driven,wake){
   const local=atan2(sin(yaw-pip.rotation.y),cos(yaw-pip.rotation.y));
   focus+=(max(-1.91,min(1.91,local))-focus)*(1-exp(-dt*8.2));
   head.rotation.y=focus+(awake?.18*sin(t*2.16):-.163)+wake*.687*sin(wake*8);
   head.rotation.x=(awake?.012:.035)*cos(t*3.1);
   body.rotation.z=awake?-.012+.053*sin(t*2.7)+.08*speed:0;
   body.rotation.x=(driven?.13:.08)*speed;
   reply.visible=awake&&(wake>.01||sin(t*2.71)>.411);signal.visible=!reply.visible;
   tool.rotation.y=-1.82+1.65*wake;tool.scale.z=.24+.76*wake;
   for(const [i,foot] of feet.entries()){
     foot.rotation.x=-.231*speed+.039*speed*sin(t*14+i*PI);
     foot.rotation.z=sides[i]*(.061*speed+.119*wake)
   }
 }
 return {pip,socket,animate}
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
function musicians(T,scene,d){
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
     // Teal kettle drummer wearing cork-padded bronze earphones.
     drum(jade,0,.114,0,.833,.532);
     globe(jade,0,.353,0,.864,.316,.854);
     drum(brass,0,.328,0,.875,.044);
     drum(brass,0,-.143,0,.846,.055);
     round(black,0,.136,.364,.659,.281,.242);
     for(const s of sides){
       bezel(brass,s*.143,.149,.474,.199,.066);
       bezel(graphite,s*.143,.149,.515,.164,.036);
       bezel(aqua,s*.143,.149,.537,.106,.026,true);
       part(cap,ivory,s*.131,.178,.555,.042,.033,.012,0,0,0,true);
       side(black,s*.424,.105,0,.391,.125);
       side(brass,s*.491,.105,0,.346,.092);
       side(copper,s*.55,.105,0,.235,.044)
     }
     wire(brass,.033,[-.526,.146,0],[-.479,.477,.002],[0,.645,.002],[.479,.477,.002],[.526,.146,0]);
     for(let j=-2;j<=2;j++)strip(ivory,j*.062,-.068,.414,.033,.057,.029)
   }else{
     // Brushed vermilion horn player, binocular lenses under a peaked hood.
     round(wine,0,.133,0,.836,.566,.633);
     round(brass,0,.371,.095,.99,.084,.844,-.052);
     round(wine,0,.446,0,.734,.146,.621);
     for(let j=0;j<3;j++)peg(alloy,(j-1)*.219,.546,-.076,.106,.074);
     for(const s of sides){
       side(brass,s*.434,.099,.02,.255,.141);
       bezel(brass,s*.179,.174,.348,.286,.197);
       bezel(graphite,s*.179,.174,.462,.226,.042);
       bezel(ivory,s*.179,.174,.491,.154,.041,true);
       bezel(black,s*.154,.18,.519,.076,.018)
     }
     for(let j=-2;j<=2;j++)box(graphite,j*.06,-.044,.319,.023,.126,.024)
   }
   const head=mount(strand,0,i===1?.983:.82,0);
   const hands=[],tools=[];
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
       mount(strand);
       peg(alloy,0,0,0,.034,.112);peg(ivory,0,.066,0,.101,.041);
       tools.push(mount(strand,j*.124,.551,.714))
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
   function act(t,phase,reach){
     const swaying=1-reach,pulse=sin(phase*2);
     strand.rotation.z=.074*sin(phase*.5)*swaying;
     head.rotation.set(.071+.067*pulse,.223*sin(phase*.37)*swaying,.048*sin(phase+1));
     for(let j=0;j<2;j++){
       const s=sides[j],stroke=.5+.5*cos(phase+s*PI/2);
       const hand=hands[j];
       if(i===0){
         hand.rotation.x=mix(-.403,.248,stroke)*swaying;
         hand.rotation.y=s*.19*sin(phase*.25);
         tools[j].rotation.x=.142+.095*sin(phase*4)*stroke
       }else if(i===1){
         hand.rotation.x=(.044+.093*pulse*s)*swaying;hand.rotation.y=.317*sin(phase*.43+j);
         hand.position.x=s*.564+.167*cos(phase*.31)
       }else hand.rotation.x=-.221+.036*sin(phase*.83+j)
     }
     if(i===2){
       const q=t/beat,k=Math.floor(q),melody=score[Math.floor(k/4)%score.length][2];
       const note=melody[k%4*2+(q-k>=.626?1:0)];
       for(let j=0;j<tools.length;j++)tools[j].position.y=.549-((note>>j)&1)*.048
     }
   }
   return {root,act}
 }
 const creamHead=0xf6ddb0,mix=(a,b,t)=>a+(b-a)*t;
 return [player(0),player(1),player(2)]
}

// An original rag in swung eighths. Each bar is a bass note, a chord and a melody.
const score=[
 [38,[54,57,59],[74,78,81,0,83,81,78,74]],
 [35,[51,57,62],[75,78,83,0,0,81,78,75]],
 [40,[55,59,62],[76,0,79,83,86,83,81,79]],
 [33,[55,61,64],[78,0,76,73,69,0,73,76]],
 [38,[54,57,59],[74,78,81,0,86,85,83,81]],
 [42,[52,58,61],[82,0,78,76,73,78,0,82]],
 [35,[50,54,57],[83,81,78,74,71,0,74,78]],
 [33,[55,61,64],[81,0,79,76,73,0,0,73]],
 [31,[55,59,64],[74,79,83,86,88,86,83,79]],
 [36,[52,58,62],[82,0,79,76,74,0,70,72]],
 [38,[54,57,59],[74,0,78,81,83,0,86,83]],
 [35,[51,57,63],[87,0,83,81,78,0,75,71]],
 [40,[55,59,62],[76,79,83,0,86,0,83,79]],
 [33,[55,61,64],[81,79,76,73,69,0,73,76]],
 [38,[54,57,59],[74,0,69,74,78,0,81,78]],
 [33,[55,61,64],[76,0,73,76,69,0,0,73]]
];
const beat=60/141;
function jumpTune(api){
 let ctx,bus,reed,piano,step=0,next=0,active=false;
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
   verdict(){
     if(!active)return;
     const start=ctx.currentTime+.17;
     // Two high notes and a flat one. The drummer corrects it a beat later.
     for(const [key,offset] of [[78,0],[81,.18],[62,.36],[86,1.41]])
       play(key,start+offset,.49,.115,reed,.074)
   },
   update(on){
     if(!on&&!active)return;
     if(!ctx){
       if(!api.output)return;
       ctx=api.output.context;bus=ctx.createGain();bus.gain.value=0;bus.connect(api.output);
       reed=wave([0,1,.24,.45,.09,.21,.011,.08]);piano=wave([0,1,.47,.16,.12,.08,.02])
     }
     const now=ctx.currentTime;
     if(active!==on){
       active=on;bus.gain.setTargetAtTime(on?.56:0,now,.047);
       if(!on)return;
       step=0;next=now+.028;
     }
     if(next<now-.2)next=now+.03;
     while(next<now+.18){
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
   },
   dispose(){bus?.disconnect()}
 }
}
export function cantina({T,scene,camera,box,neon,part,sign,spot,block,use,flush,group,cyl,lens,oct,api,takeAmber}){
 const {PI,sin,cos}=Math,ink=0x1f1626,maroon=0x762534,red=0xc13830,cream=0xffe499,brass=0xf6a32f,mint=0x28fbd2,pink=0xff5766,ocean=0x147173;
 const song=jumpTune(api);
 let met=api.has?.('liner-pip')||false,playing=false,inside=false,arriving=met,downbeat=0;
 const club=new T.Group();scene.add(club);
 flush();group(club);
 function cluster(){
   flush();const g=new T.Group();club.add(g);group(g);return g
 }
 function brick(x,y,z,w,d,h,c,studs=true){
   box(x,y,z,w-.022,h-.018,d-.022,c);
   if(studs)for(let i=0;i<Math.round(w/.49);i++)for(let j=0;j<Math.round(d/.49);j++)
     part(cyl,x-w/2+.245+.49*i,y+h*.5+.048,z-d/2+.245+.49*j,.142,.114,.142,c)
 }
 const y0=6.45;
 // A tiled floor, masonry arch and a line of pendant lamps.
 for(let i=0;i<15;i++)for(let j=0;j<18;j++)
   box(-5.39-i,y0,36.25+j,.978,.049,.98,(i+j)%2?0x672f2b:0xcb6442);
 const doorway=cluster(),walls=[];
 for(const s of [-1,1]){
   walls.push(cluster());
   const wall=45+s*9.35;
   block(-12.42,wall,15.85,.41);
   block(-4.84,45.68+s*5.925,.59,6.15);
   for(let j=0;j<14;j++){
     for(let i=0;i<8;i++){
       const tint=[maroon,0x973834,0x8a2a25,0xab4934][(i+17*j)%4];
       brick(-19.8+2*i+(j%2)*.97,6.74+j*.52,wall,1.99,.49,.52,tint,j===13)
     }
   }
   flush();group(doorway);
   for(let j=0;j<14;j++){
     const span=2.85-Math.max(0,j-6)*.32;
     const count=9-span;
     for(let i=0;i<3;i++)
       brick(-4.84,6.74+j*.52,45.68+s*(span+count*(i+.5)/3),.55,count/3,.52,[red,maroon,0xbf5234][(i+j)%3],j===13);
     neon(-4.49,6.74+j*.52,45.68+s*(span+.09),.11,.46,.13,cream)
   }
   flush();group(club);
   for(let i=0;i<9;i++){
     const x=-5.8-1.63*i;
     neon(x,6.497,45.68+s*2.27,1.49,.029,.076,i%3?brass:cream);
     if(i%2===0){
       const z=45.66+s*4.67;
       part(cyl,x,12.88,z,.038,2.44,.038,ink);
       part(oct,x,11.57,z,.58,.58,.58,brass);
       part(lens,x,11.26,z,.36,.34,.36,cream,0,0,0,true);
       spot(x,6.533,z,4.7,4.7,brass,.34)
     }
   }
 }
 flush();group(doorway);
 sign('CANTINA',-4.44,11.94,45.7,5.05,1.22,'#ffc342',PI/2);
 group(club);
 // Rear stage, gilded organ pipes, piano and little seated musicians.
 box(-20.11,9.93,45.29,.29,7.28,18.63,maroon);
 for(const s of [-1,1]){
   for(let j=0;j<8;j++)box(-19.93,7.05+j*.93,45.25+s*7.89,.18,.92,2.87,j%2?0x8d3234:0x742935);
 }
 box(-18.6,6.87,45.4,3.56,.79,14,ocean);block(-18.6,45.4,3.56,14);
 for(let j=0;j<19;j++){
   const z=39.1+j*.69,h=2.67+1.9*(1+sin(j*.58));
   part(cyl,-19.75,7+h/2,z,.28,h,.28,brass);
   part(cyl,-19.75,7+h,z,.32,.14,.32,cream,0,0,0,true);
   neon(-16.79,6.87,z,.045,.12,.54,j%3?mint:pink)
 }
 sign('THE ODD NUTS',-18.62,11.72,45.58,6.69,1.1,'#ffbf5b',PI/2);
 // Three footlights follow the band. Each reflector is aimed at one player.
 const stage=[-1,0,1].map(i=>{
   const z=45.59+4.09*i,c=i===0?brass:i<0?mint:pink;
   part(cyl,-16.97,7.34,z,.26,.16,.26,ink);
   part(cyl,-16.97,7.432,z,.198,.041,.198,c,0,0,0,true);
   const bounce=spot(-19.37,9.67,z,5.1,6.6,c,.29,true);bounce.rotation.y=PI/2;
   return bounce
 });
 for(let k=0;k<18;k++){
   const z=43.01+k*.298;
   box(-16.91,8.008,z,.79,1.424,.28,ink);
   box(-16.75,8.84,z,.74,.16,.28,cream,0,0,-.36);
   if(![2,6].includes(k%7))box(-16.61,8.88,z+.121,.48,.076,.113,ink,0,0,-.36);
   neon(-16.506,7.96,z,.041,.11+.42*Math.abs(sin(k*1.21)),.081,k%5?brass:mint)
 }
 // Bar and shelves of bottles. A small brass service bell marks the companion.
 for(let i=0;i<8;i++){
   const x=-6.94-1.03*i;
   brick(x,7.09,37.86,1.03,1.46,1.24,i%3?ocean:maroon);
   brick(x,7.84,37.86,1.03,1.68,.22,brass);
   for(let j=0;j<3;j++){
     const y=7.94+j*.96;
     box(x,y,36.17,1.06,.12,.67,brass);
     for(const dx of [-.21,.19]){
       const c=[mint,cream,pink,0x6cb1ff][(i+j+(dx<0?1:0))%4];
       part(oct,x+dx,y+.263,36.18,.125,.412,.125,c,0,0,0,true);
       part(cyl,x+dx,y+.5,36.18,.068,.195,.068,c,0,0,0,true)
     }
   }
 }
 block(-10.5,37.86,8.24,1.68);
 // A drip tray, working soda tap and stacks of cups within reach of the counter.
 const tapX=-10.08;
 box(tapX,8.062,38.13,1.19,.112,.91,ink);
 for(let n=0;n<9;n++)box(tapX-.48+n*.12,8.127,38.13,.046,.034,.76,steel);
 part(cyl,tapX,8.78,37.77,.126,1.43,.126,brass);
 part(cyl,tapX,9.36,38.037,.094,.591,.094,brass,0,PI/2);
 part(cyl,tapX,9.28,38.31,.102,.22,.102,ink);
 part(lens,tapX,9.56,37.77,.168,.212,.168,mint,0,0,0,true);
 for(const s of [-1,1]){
   for(let k=0;k<4;k++){
     const x=tapX+s*(1.17+k*.5);
     part(cyl,x,8.22,38.21,.154,.355,.154,k%2?ocean:cream);
     part(cyl,x,8.397,38.21,.124,.013,.124,ink)
   }
 }
 part(cyl,tapX,8.23,38.31,.173,.174,.173,ocean);
 for(let k=0;k<7;k++){
   const a=2*k*PI/7;
   part(cyl,tapX+.17*cos(a),8.396,38.31+.17*sin(a),.015,.46,.015,cream)
 }
 const drink=cluster();
 part(cyl,0,.166,0,.146,.332,.146,mint,0,0,0,true);
 part(cyl,0,.33,0,.159,.05,.159,cream,0,0,0,true);
 drink.position.set(tapX,8.27,38.31);
 const pour=cluster();
 part(cyl,0,-.49,0,.039,.98,.039,ivory,0,0,0,true);
 pour.position.set(tapX,9.17,38.31);
 let fill=0;
 flush();group(club);
 for(const x of [-8.22,-13.02]){
   const z=50.96;
   part(cyl,x,7,z,.23,1.04,.23,brass);
   part(cyl,x,7.56,z,1.22,.21,1.22,ocean);
   part(cyl,x,7.46,z,1.23,.074,1.23,mint,0,0,0,true);
   spot(x,6.532,z,4.93,3.88,0,.84);
   block(x,z,2.14,2.14)
 }
 box(-8.22,7.681,50.72,.658,.024,.977,cream,.3);
 for(let i=0;i<5;i++)box(-8.22+.044*i-.09,7.699,50.42+i*.142,.417,.015,.034,ink,.3);
 part(cyl,-8.87,7.704,51.22,.291,.101,.291,brass);
 part(lens,-8.87,7.792,51.22,.252,.184,.252,brass);
 part(cyl,-8.87,7.99,51.22,.075,.12,.075,ink);
 const kit=workshop(T);
 const trio=musicians(T,club,kit);
 // The house band doubles as the judging panel. The last player has a
 // perfectly respectable nine, once he gets his paddle the right way up.
 let encore=-1,notice='';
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
   ctx.font='900 145px monospace';ctx.fillText(i?'10':'9',96,108);
   const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;
   const face=new T.Mesh(new T.PlaneGeometry(1.32,1.26),new T.MeshBasicMaterial({map,toneMapped:false}));
   face.rotation.y=PI/2;face.position.x=.092;card.add(face);
   arm.visible=card.visible=false;
   return {arm,card}
 });
 // Pip can follow the courier through the rest of the ship.
 flush();group(scene);
 const {pip,socket,animate}=companion(T,scene,kit);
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
 flush();group(scene);
 part(oct,-13,6.97,45.7,.52,1.03,.52,brass);
 part(cyl,-13,7.51,45.7,.5,.082,.5,cream,0,0,0,true);
 block(-13,45.7,.86,.86);
 const bladeAction=use(-13,45.7,'Take the amber saber',takeAmber,0,3.56);
 const friend=use(-13,51,'Wake the little droid',()=>{
   if(met)return;
   met=arriving=true;waking=1;api.beep(627,.14);
   api.speak?.('Pip','You’re picking up the bill, right?');
   api.discover('liner-pip','Open Inventory and choose Pip. He can hover and pull in nuts.')
 },0,3.48);
 use(-8.22,51,'Check the bill',()=>{
   api.foley('bell',.39);
   api.read?.({kicker:'The Odd Nuts  /  Table 4',title:'One small repair',body:'“Someone left a little blue droid at the next table. Could you wake him up? He’s the only one who knows how to pay the bill.”'})
 },0,2.88);
 use(-10,37.8,'Check the tap',()=>{
   if(!api.audible)api.audio?.(true);
   if(fill===0||fill===1){fill=api.reduced?1:.001;api.foley('switch')}
   api.note('Sparkling water. There’s a handwritten label on the tap. “Please stop asking for oil.”')
 },0,3.2);
 return {
   verdict(message){notice=message;encore=0;song.verdict()},
   get inside(){return inside},silence(){song.update(false)},get playing(){return playing},get met(){return met},model:pip,socket,partner,
   item:()=>({id:'pip',name:'Pip',icon:'robot',description:met?'Pip hovers after a jump and pulls in loose nuts.':'Wake the robot on a cantina table.',action:playing?'Play as knight':'Play as Pip',locked:!met,active:playing}),
   hidden:(a,taken)=>a===bladeAction&&taken||a===friend&&met,
   equip(id){
     if(id!=='pip')return;
     if(!met){api.note('Wake Pip at a table in the cantina.');return}
     playing=!playing;arriving=true;api.beep(playing?523:210,.15);
     api.note(playing?'Pip can hover and pull in loose nuts.':'You’re back with the knight.')
   },
   update(dt,t,x,z,base,yaw,taken,first,alt,vx,vz,blocked){
     const here=x< -4.5&&z>35.75&&z<54.38;
     club.visible=z>17&&z<64&&x<24;
     if(fill>0&&fill<1)fill=min(1,fill+dt*1.07);
     pour.visible=fill>0&&fill<1;pour.scale.y=.91-.32*fill;
     drink.visible=fill>0;drink.scale.y=.08+.92*fill;
     // Cut away only the near wall when the chase arm trails outside the room.
     doorway.visible=first||!here||camera.position.x< -5.6;
     walls[0].visible=first||!here||camera.position.z>36.1;
     walls[1].visible=first||!here||camera.position.z<53.9;
     if(here!==inside){
       inside=here;downbeat=t;
       if(here)api.discover('liner-cantina',api.mobile?.()?'Tap Swing near the twins to spar. Jump and swing for a diving strike.':'Press X near the twins to spar. Try three swings in a row or swing in midair.')
     }
     song.update(inside&&api.audible&&!document.hidden);
     if(encore>=0){
       encore+=dt;
       if(encore>3.95||!here){if(here)api.note(notice,3.2);encore=-1}
     }
     for(let i=0;i<3;i++){
       const phase=(t-downbeat)*PI/beat+i*1.7;
       const player=trio[i],actor=player.root;
       actor.visible=here||z>29&&z<60;
       if(actor.visible)actor.position.set(-17.89,8.62,45.59+(i-1)*4.09);
       const {arm,card}=cards[i],age=encore-.18*(2-i);
       arm.visible=card.visible=age>=0&&encore<3.87;
       const lift=card.visible?(api.reduced?1:Math.min(1,age/.24,(3.87-encore)/.32)):0;
       const reach=1-(1-lift)**3;
       if(actor.visible){
         player.act(t-downbeat,phase,reach);
         stage[i].material.opacity=api.reduced?.34:.27+.14*(.5+.5*cos(phase))+.13*reach
       }
       if(!card.visible)continue;
       const z0=actor.position.z+(1-i)*.58;
       arm.position.set(-17.21,8.76,z0);arm.scale.y=reach;
       card.position.set(-17.19,8.76+1.92*reach,z0);
       card.scale.setScalar(reach);
       const flip=i?1:Math.max(0,Math.min(1,(age-1.07)/.29));
       card.rotation.x=api.reduced?0:PI*(1-flip*flip*(3-2*flip))+.076*sin(phase)*reach
     }
     amber.visible=!taken;amber.position.y=7.88+.06*sin(t*2.4);
     const speed=min(1,hypot(vx,vz)/7);
     waking=max(0,waking-dt*.57);
     let look=atan2(51-z,x+13),floor=7.68;
     if(met){
       follow(dt,x,z,yaw,first,arriving,blocked);
       const dx=partner.x-x,dz=partner.z-z;
       look=atan2(dz,-dx);
       floor=base;
       if(!playing&&base<6.46&&abs(partner.x)<4.44&&partner.z<23.72)floor=min(6.45,max(0,(partner.z-6.55)*.38));
       const face=playing?(speed>.01?atan2(-vz,vx):yaw+PI/2):look;
       if(playing)look=face;
       pip.rotation.y+=atan2(sin(face-pip.rotation.y),cos(face-pip.rotation.y))*(arriving||api.reduced?1:1-exp(-dt*4.37));
       arriving=false;pip.visible=!(playing&&first);
       pip.scale.setScalar(playing?.759:.613);
       pip.position.set(playing?x:partner.x,floor+(playing?.623+alt:.727)+.061*sin(t*3)+.18*waking,playing?z:partner.z)
     }else{
       pip.visible=here||z>28&&z<60;
       pip.position.set(-13,8.075+.008*sin(t*1.7),51);pip.rotation.y=.798
     }
     shade.visible=pip.visible;wash.visible=met&&pip.visible;
     shade.position.set(pip.position.x,floor+.058,pip.position.z);
     wash.position.set(pip.position.x,floor+.063,pip.position.z);
     if(pip.visible)animate(dt,t,look,met?speed:0,met,playing,api.reduced?0:waking)
   },
   dispose(){song.dispose()}
 }
}
