import {jolt} from './deckMotion.js';
import {mandarin} from './linerParcels.js';
import {glossGLSL} from './roomLight.js';
import {droidKit} from './linerDroids.js';
const {atan2,abs,sin,cos,exp,min,max,PI}=Math;
const ink=0x241d1c,cream=0xe9d5a9,brass=0xaf7746,black=0x161b24;
const sat=x=>min(1,max(0,x));

// These are faces, cloth and glazed cups, lit by the lamps at the booths.
// Keep the grain fixed on the turning head. The view through the arch and
// the warm table lights share the vault's irradiance and reflection probes.
function booth(T,uniforms){
 return new T.ShaderMaterial({uniforms,vertexColors:true,
   vertexShader:`
     varying vec3 p,n,tint,local;
     void main(){
       p=(modelMatrix*vec4(position,1.)).xyz;
       n=mat3(modelMatrix)*normal;
       tint=color;local=position;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying vec3 p,n,tint,local;
     uniform vec3 roomOrigin,roomSize;
     uniform highp sampler3D bounceVolume;
     uniform sampler2D grain;
     ${glossGLSL}
     void main(){
       vec2 uv=local.xy+local.z*vec2(.85,-.48);
       vec3 pits=texture2D(grain,uv*.54).rgb;
       float dye=texture2D(grain,uv*.066).g;
       bool peel=tint.r>.73&&tint.g>.12&&tint.g<.24&&tint.b<.02;
       vec3 pore=peel?texture2D(grain,uv*2.7).rgb:pits;
       vec3 N=normalize(normalize(n)+(peel?.286:.088)*(pore-.5)),V=normalize(cameraPosition-p);
       vec3 R=reflect(-V,N);
       float edge=pow(1.-max(0.,dot(V,N)),3.);
       vec3 sh=texture(bounceVolume,(p+.38*N-roomOrigin)/roomSize).rgb;
       bool bar=p.z<45.;
       vec3 lamp=bar?vec3(p.x< -10.7?-14.358:-6.737,7.81,38.222):vec3(p.x<-10.8?-12.073:-7.273,7.38,51.9);
       vec3 d=lamp-p,L=normalize(d);
       float key=clamp(.3+.7*dot(N,L),0.,1.)/(.88+dot(d,d));
       vec3 warm=vec3(1.,.565,.283);
       vec3 light=sh*sh*1.63+warm*key*(bar?(p.x< -10.7?6.65:2.78):6.36);
       vec3 skylight=vec3(.39,.62,.96);
       float rim=max(0.,dot(N,normalize(vec3(.73,.68,bar?-.72:.66))));
       light+=skylight*(.07+.98*rim*rim)+warm*max(0.,N.y)*.35;
       float polish=1.-smoothstep(.007,.027,tint.g);
       float fleck=.65+.31*pits.g+.34*dye;
       float highlight=pow(max(0.,dot(L,R)),mix(18.,72.,polish));
       vec3 colour=light*tint*fleck;
       if(peel)colour*=.694+.48*pore.r+.09*dye;
       // The peel rests on the saucer. Occlude the ceramic beneath it.
       float cover=1.;
       if(bar&&abs(p.y-7.4123)<.001){
         vec2 at=p.xz-vec2(-7.835,38.44);
         float base=smoothstep(.054,.144,length(at));
         float shade=smoothstep(.082,.17,length((at+vec2(.109,-.018))*vec2(.65,1.)));
         cover=mix(.07,1.,base)*mix(.34,1.,shade);
       }
       colour+=warm*(highlight*(.172+.63*polish)+.051*edge)+skylight*edge*rim*.48;
       colour+=roomReflection(p,R,.498-.338*polish)*(.031+.17*edge+.157*polish);
       gl_FragColor=vec4(colour*cover,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

// Two delayed pilots and the attendant behind the tap. Local +Z looks
// towards the table. The glass and its coaster share one resting point.
export function regulars(T,club,api,use,focus,light){
 const {mount,part,round,peg,disc}=droidKit(T,null,booth(T,light));
 const fold=new T.TorusGeometry(.33,.066,8,32),orb=new T.SphereGeometry(.5,18,13),cone=new T.CylinderGeometry(.34,.5,1,16);
 const oval=(...a)=>part(orb,...a);
 function patron(name,x,z,yaw,coat,skin,seat){
   const pilot=name==='Kit',server=!seat;
   const root=mount(club,x,seat?7.56:7.77,z);
   root.name=name;root.rotation.y=yaw;
   part(cone,coat,0,.368,0,.936,.918,.673);
   oval(coat,0,.731,.009,.96,.431,.63);
   oval(ink,0,.676,.151,.772,.163,.321);
   for(let i=0;i<4;i++)disc(brass,.068,.14+i*.122,.324,.047,.045);
   for(let j=0;j<3;j++){
     part(fold,j===1?cream:coat,0,.641+j*.081,.01,1.087-j*.071,.986-j*.039,.93,PI/2-.13,0,(1-j)*.093);
     oval(ink,.138,.117+j*.045,.25,.524,.025,.12,0,0,-.023)
   }
   for(const s of [-1,1]){
     round(ink,s*.227,.447,.291,.118,.72,.073,0,0,s*-.16);
     round(brass,s*.236,.34,.349,.133,.115,.033);
     oval(coat,s*.448,.648,.021,.318,.384,.381);
     if(seat){
       round(black,s*.253,.016,.41,.359,.259,.771,-.07,s*.212);
       round(black,s*.331,-.368,.733,.276,.818,.27,-.133);
       round(ink,s*.331,-.886,.893,.326,.347,.48,-.116)
     }
   }
   peg(skin,0,.882,0,.36,.401);
   const body=mount(root);
   oval(skin,0,.206,0,pilot?.54:server?.599:.743,.676,.586);
   if(server){
     // Folded fan crest and lacquer comb. The folds move with the head.
     for(let j=-3;j<=3;j++){
       oval(j%2?0x732717:0xb35128,j*.087,.55,0,.135,.407-abs(j)*.049,.388,.16,0,-j*.16);
       oval(brass,j*.107,.669-abs(j)*.021,.036,.042,.057,.081)
     }
     oval(ink,0,.377,.046,.646,.194,.573)
   }else if(pilot){
     oval(0x5d4937,0,.384,-.061,.644,.436,.661);
     for(const s of [-1,1]){
       oval(cream,s*.168,.566,-.105,.137,.571,.153,-.7,0,-s*.4);
       oval(ink,s*.32,.23,0,.152,.373,.419);
       oval(brass,s*.364,.234,.004,.077,.281,.311)
     }
     oval(0xc28043,0,.084,.346,.275,.17,.401,.174)
   }else{
     for(const s of [-1,1]){
       for(let j=0;j<3;j++)oval(0xa65c39,s*(.328+.047*j),.194-j*.079,-.116,.266,.089,.454,-.2,s*-.19,-s*.09);
       oval(skin,s*.213,.363,.108,.295,.32,.293)
     }
     oval(cream,0,.434,-.094,.374,.084,.347);
     for(let j=-2;j<=2;j++)oval(brass,j*.076,.461,.027,.052,.058,.048)
   }
   for(const s of [-1,1]){
     oval(skin,s*.168,.108,.209,.26,.185,.142,0,s*.21);
     oval(skin,s*.148,.266,.203,.277,.236,.182);
     oval(skin,s*.149,.353,.211,.243,.069,.123,-.21,0,s*.154);
     if(server){
       oval(0xb4562a,s*.274,.221,-.004,.069,.27,.18);
       oval(brass,s*.288,.043,.032,.066,.137,.039);
       for(let j=0;j<5;j++)oval(0x4b625e,s*(.158+j*.026),.136+.017*sin(j),.287-.012*j,.016,.014,.013)
     }else if(pilot){
       oval(0x412714,s*.075,.128,.479,.044,.022,.045);
       for(let i=0;i<6;i++)oval(0x39231b,s*(.131+i*.013),.168+i*.045,-.27,.059,.102,.056)
     }
   }
   if(!pilot){
     oval(skin,0,.14,.24,.154,.17,.19);
     for(const s of [-1,1])oval(ink,s*.038,.095,.316,.042,.026,.029);
   }
   oval(ink,0,.016,.251,server?.214:.301,.078,.088);
   const head=mount(body,0,1.017,.034);
   for(const s of [-1,1]){
     oval(pilot?brass:ink,s*.149,0,.252,.211,.168,.113);
     oval(black,s*.149,-.005,.271,.169,.14,.113);
     oval(server?0x8e4b24:pilot?0x8a9272:0x291c0f,s*.138,0,.308,.114,.111,.064);
     oval(0x0a090c,s*.138,0,.327,.072,.092,.055);
     oval(cream,s*.138+.026,.019,.348,.034,.033,.017)
   }
   const eyes=mount(head,0,.254,0);
   oval(pilot?0x9c5725:skin,0,-.012,pilot?.342:.218,.301,.121,pilot?.314:.192);
   if(!pilot)oval(server?0x784932:0x875034,0,.012,.301,.173,.031,.039);
   const jaw=mount(head);jaw.name='jaw';
   // Rest the left palm on the furniture. It must stay put while the
   // shoulders move with the breath. All measurements are local to root.
   const top=seat?.105:.148;
   round(coat,-.444,.392,.085,.252,.594,.256,-.26);
   round(coat,-.411,top+.116,.465,.234,.223,.674,.06,.103);
   oval(skin,-.366,top+.088,.808,.238,.176,.26);
   for(let j=0;j<4;j++)oval(skin,-.448+.053*j,top+.053,.917,.063,.102,.188,.112);
   if(seat){
     peg(ink,.112,top+.007,.963,.265,.014);
     peg(0x795537,.112,top+.015,.963,.245,.007)
   }
   mount(root);
   // Keep the grip and the object in the same local frame. Roz wipes
   // the curved counter. The pilots carry the rim all the way to the lip.
   if(seat){
     peg(brass,0,0,0,.186,.374);
     peg(ink,0,.185,0,.152,.012);
     oval(skin,.131,.018,-.038,.187,.203,.244);
     for(let i=0;i<3;i++)round(skin,.052,.064-.052*i,.08,.142,.044,.061);
     oval(skin,.103,.035,-.097,.074,.091,.165,.25,.44)
   }else{
     oval(skin,0,.136,0,.259,.206,.277);
     for(let j=0;j<4;j++)oval(skin,-.081+.052*j,.112,.119,.064,.104,.18,.37);
     for(let j=0;j<6;j++)round(j===1?coat:cream,0,.031+.005*sin(j),-.14+.056*j,.39,.055,.078)
   }
   const grip=mount(root);grip.name=seat?'cup':'cloth';
   function sleeve(width){
     round(coat,0,0,0,width,width,1);
     const arm=mount(root),axis=new T.Vector3(0,0,1),along=new T.Vector3();
     return (a,b)=>{
       arm.position.lerpVectors(a,b,.5);
       along.subVectors(b,a);arm.scale.z=along.length()+.112;
       arm.quaternion.setFromUnitVectors(axis,along.normalize())
     }
   }
   const upper=sleeve(.241),lower=sleeve(.214);
   const shoulder=new T.Vector3(),elbow=new T.Vector3(),wrist=new T.Vector3(),edge=new T.Vector3();
   const rest=new T.Vector3(.112,top+.2055,.963);
   const phase=x*1.8;
   let gaze=0,lift=0,say=0,voice=0,shrug=0,brassEnd=0,check=0,onTable=true,startle=0,reach=0;
   return (dt,t,px,pz,cheering,fill,impact)=>{
     const facing=atan2(px-x,pz-z)-yaw;
     const spoken=api.spokenTime(name),talking=spoken>=0;
     // The pilots pull their cups clear of the table. Roz stops wiping
     // to look at whoever made the racket, then resumes at the same beat.
     const kick=api.reduced?0:jolt(impact,x,z);
     startle=Math.max(kick,startle*exp(-dt*4.3));
     if(startle<.001)startle=0;
     const near=Math.hypot(px-x,pz-z)<4.15;
     const k=api.reduced?1:1-exp(-dt*8);
     say+=(Number(talking)-say)*k;
     voice+=(api.mouth(name)-voice)*(1-exp(-dt*23));
     check+=((server&&!near&&talking?sat((spoken-1.23)*3)*sat((2.66-spoken)*2):0)-check)*k;
     // Kit sinks into her scarf at "engines off". Ollo
     // checks the player on the end of the stage as he mentions him.
     shrug+=((pilot?sat((spoken-2.2)*2.7)*sat((4.3-spoken)*1.7):0)-shrug)*k;
     brassEnd+=((!server&&!pilot?sat((spoken-.48)*3)*sat((1.96-spoken)*2.3):0)-brassEnd)*k;
     const look=near||talking||cheering||startle>.04?max(-.94,min(.94,atan2(sin(facing),cos(facing)))):.27*sin(t*.85+phase);
     gaze+=(look*(1-.67*say)+brassEnd*.71-check*.29-gaze)*k;
     const sip=api.reduced||talking||!seat?0:sat(1.71-abs((t+26+phase)%8.7-4.1)*1.31);
     lift+=((cheering&&!api.reduced&&seat?.73:sip)-lift)*k;
     const wipe=api.reduced?0:.5+.5*sin(t*3.31);
     const blink=max(sat(1-abs((t+phase+45)%3.84-.24)*12),sat(kick*1.69));
     eyes.scale.y=1-.94*blink;
     body.rotation.y=gaze*.21;
     body.rotation.x=.043+.017*sin(t*1.3+phase)+say*.024+.091*shrug-.21*startle;
     body.position.y=.011*sin(t*2.23+phase);
     head.rotation.y=gaze*.79;
     head.rotation.x=.035*cos(t*2.41+phase)-.156*lift-.092*say+.117*voice+.214*check+.24*startle;
     head.rotation.z=.032*sin(t*1.59)+.143*shrug-.09*brassEnd+.085*check;
     jaw.position.y=-.071*voice;
     jaw.rotation.x=.097*voice;
     grip.rotation.x=0;
     if(seat){
       edge.set(0,-.009,pilot?.492:.315);
       for(const part of [jaw,head,body])edge.applyQuaternion(part.quaternion).add(part.position);
       const tilt=.91*lift;
       edge.y+=.089*sin(tilt)-.187*cos(tilt);
       edge.z+=.089*cos(tilt)+.187*sin(tilt);
       grip.position.lerpVectors(rest,edge,lift);
       grip.position.y+=sin(PI*lift)*.091+.102*shrug+.104*brassEnd+.26*startle*(1-lift);
       grip.rotation.x=-tilt;
       const gap=grip.position.y-rest.y;
       if(gap>.03)onTable=false;
       if(!onTable&&gap<.002){
         onTable=true;
         if(near&&!api.reduced)api.foley('glass',.21)
       }
       wrist.set(.131,.018,-.063).applyQuaternion(grip.quaternion).add(grip.position);
     }else{
       reach+=(Number(fill>0&&fill<1)-reach)*k;
       grip.position.set(.42-.527*wipe*(1-say)*(1-startle)-.34*reach,top,.714+.147*wipe-.09*startle);
       wrist.copy(grip.position);wrist.y+=.151;wrist.z-=.04
     }
     shoulder.set(.444,.619,.058).applyQuaternion(body.quaternion).add(body.position);
     elbow.set(.472+.19*lift,.29+.187*lift+.14*shrug,.278+.075*lift);
     if(!seat)elbow.x+=.38*(wrist.x-.27);
     upper(shoulder,elbow);lower(elbow,wrist)
   }
 }
 // A free stool beside the end of the rail. One of the twelve
 // mandarins from the nursery crate has already made it upstairs.
 const sx=-6.64,sz=39.57;
 peg(ink,sx,.064,sz,.683,.114);
 peg(brass,sx,.449,sz,.139,.82);
 peg(black,sx,.782,sz,.623,.112);
 peg(0x764336,sx,.889,sz,.653,.139);
 peg(ink,sx,.229,sz,.454,.044);
 peg(brass,sx,.253,sz,.47,.027);
 mount(club,0,6.45,0);
 const fruit=mandarin(T);
 const crockery=new T.CylinderGeometry(.5,.5,1,40);
 const disk=(c,x,y,z,d,h)=>part(crockery,c,x,y,z,d,h,d);
 disk(ink,0,.009,0,.479,.018);
 disk(brass,0,.022,0,.475,.021);
 disk(cream,0,.034,0,.432,.012);
 part(fruit,0xed7812,.032,.154,-.036,.298,.257,.267);
 peg(0x54391a,.032,.277,-.036,.017,.042);
 const leaf=new T.SphereGeometry(.5,20,14),blade=leaf.attributes.position;
 for(let j=0;j<blade.count;j++){
   const t=.5+blade.getX(j),z=blade.getZ(j);
   blade.setXYZ(j,t,.082*blade.getY(j)+.347*sin(t*PI)-.245*abs(z),z*sin(t*PI))
 }
 leaf.computeVertexNormals();
 part(leaf,0x435b1e,.033,.294,-.034,.168,.077,.093,0,.27,-.48);
 oval(0x84893c,.074,.29,-.045,.091,.004,.006,0,.27,-.16);
 // Three coins on the folded bill, with a thumbprint of water under the cup.
 round(cream,-.424,.003,.073,.233,.006,.311,0,.28);
 for(let i=0;i<5;i++)round(ink,-.445+.01*i,.007,-.008+i*.036,i===4?.087:.128,.002,.008,0,.28);
 for(let i=0;i<3;i++)peg(i===2?brass:0x767275,-.478+.057*i,.012,.163-.054*i,.077,.015);
 disk(0x524437,.421,.003,-.08,.279,.006);
 disk(0x4c3126,.421,.168,-.08,.221,.326);
 for(const h of [.021,.047,.313,.329])disk(brass,.421,h,-.08,.229,.012);
 disk(0x74442b,.421,.335,-.08,.211,.005);
 disk(0x321b11,.421,.338,-.08,.193,.004);
 for(let i=0;i<17;i++){
   const a=i*.167,r=.081+.008*cos(i*2.23),w=.011+.007*sin(i*7.93);
   oval(i%3?0xcd9656:0x804922,.421+r*cos(a),.34,-.08+r*sin(a),w,.004,w)
 }
 mount(club,-7.86,7.9175,38.471).scale.setScalar(.87);
 const kit=patron('Kit',-14.22,52.48,2.37,0x884627,0x76907c,true);
 const ollo=patron('Ollo',-7.01,52.54,-2.41,0x32454f,0xbf7947,true);
 const roz=patron('Roz',-12.87,37.04,.14,0x363232,0x839c94,false);
 function greet(name,line){focus(name);api.speak(name,line)}
 use(-14.66,50.53,'Talk to Kit',()=>greet('Kit','I told him my flight was delayed. He took the engines off to have a look.'),0,2.37,'Kit');
 use(-6.63,50.45,'Talk to Ollo',()=>greet('Ollo',api.has('liner-pin')||api.has('liner-dance')?'I’ve watched him give out sixes for twelve years.':'Watch the horn player when he holds up your score.'),0,2.14,'Ollo');
 use(-12.87,38.39,'Talk to Roz',()=>greet('Roz',api.has('liner-tab')?'You’re all square. Same again?':api.has('liner-pip')?'Quick, ring the bell on the next table before he nods off again.':'That blue droid ordered a round, then fell asleep when I brought the bill.'),0,2.67,'Roz');
 return (dt,t,x,z,cheer,fill,impact)=>{
   kit(dt,t,x,z,cheer,fill,impact);ollo(dt,t,x,z,cheer,fill,impact);roz(dt,t,x,z,cheer,fill,impact)
 }
}
