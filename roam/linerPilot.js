import {figure} from './cityHero.js';

const {PI,sin,cos,abs,exp,max,min}=Math;
const sides=[-1,1],orange=0xc35626,fold=0x853921,black=0x201d22,web=0x433d39;
const cream=0xe5d4af,steel=0x96999a,brass=0xb88445;
const ramp=x=>(x=max(0,min(1,x)),x*x*(3-2*x));

// A first posting. Milo wears his harness to dinner and won't let go of
// the helmet. The forearms aim at the handles as the weight shifts.
export function flightCadet(T,parent,cloth){
 const {root,head,eyes,body,skin,joint,cut,box,oval,solid,finish}=figure(T,{
   local:'milo',skin:0xb76c47,hair:0x231b1b,style:'curl'
 },true);
 parent.add(root);root.rotation.y=PI;
 head.scale.set(.987,.981,.994);
 const tube=new T.CylinderGeometry(1,1,1,16);
 function lug(node,c,x,y,z,r,w){
   solid(node,tube,c,x,y,z,r,w,r,PI/2)
 }
 cut(body,orange,[[.575,.092,.082],[.542,.191,.109],[.497,.221,.126],[.377,.197,.143,-.012],
   [.226,.164,.116],[.154,.162,.126],[.112,.181,.131],[.097,.166,.126],[.042,.179,.152],[-.077,.183,.138],[-.137,.14,.121],[-.155,.013,.019]],.021,24);
 cut(body,skin,[[.707,.067,.071,.016],[.591,.065,.067,.01],[.523,.099,.092]],.006);
 cut(body,black,[[.609,.088,.094],[.603,.119,.112],[.561,.14,.128],[.53,.149,.133]]);
 cut(body,cream,[[.586,.127,.123],[.558,.146,.135]]);
 const rib=(y,w,d,c)=>cut(body,c,[[y,w,d],[y-.013,w+.003,d+.002]],0,24);
 for(let i=0;i<3;i++)rib(.552-i*.012,.144+i*.005,.128+i*.004,web);
 cut(body,web,[[.119,.178,.148],[.067,.189,.154]]);
 box(body,black,0,.35,-.145,.018,.432,.022);
 box(body,steel,.004,.483,-.157,.022,.056,.014);
 box(body,steel,0,.091,-.161,.098,.053,.012);
 box(body,black,0,.091,-.17,.076,.028,.011);
 for(const s of sides){
   // Overlapping boot, gaiter and cargo pockets. A little more weight
   // stays on his right foot when he turns to look at the window.
   const a=s*.115;
   const leg=joint(root,a,.938,s===1?.044:-.038);
   leg.rotation.y=s*.11;
   cut(leg,orange,[[.012,.106,.108],[-.155,.11,.122],[-.302,.099,.111,-.017],[-.38,.091,.098,-.031],[-.421,.093,.094,-.037],
    [-.473,.097,.102,-.021],[-.526,.087,.081],[-.544,.091,.078],[-.629,.087,.093,.021],[-.745,.069,.074,.013]],.035,18);
   box(leg,fold,s*.097,-.22,-.008,.034,.191,.149);
   box(leg,orange,s*.115,-.161,-.008,.014,.055,.158);
   oval(leg,web,0,-.427,-.101,.083,.113,.048);oval(leg,fold,0,-.424,-.124,.068,.091,.032);
   cut(leg,black,[[-.675,.085,.094,.008],[-.823,.078,.09],[-.873,.086,.16,-.061],[-.917,.089,.173,-.068],[-.935,.083,.171,-.066]],.005);
   cut(leg,web,[[-.712,.086,.093,.008],[-.742,.086,.094,.008],[-.754,.084,.091,.008]]);
   oval(leg,0x302c2a,0,-.873,-.122,.085,.053,.113);
   // Shoulder straps, their adjusters, and the worn high points of the webbing.
   for(const [y,x,z,h,pitch] of [[.52,.134,-.094,.143,.54],[.333,.109,-.139,.243,0],[.177,.088,-.136,.136,-.12]]){
     box(body,web,s*x,y,z,.061,h,.026,-s*.19,pitch);
     for(const edge of sides)box(body,0x746451,s*x+edge*.023,y,z-.014,.003,h,.003,-s*.19,pitch)
   }
   box(body,steel,s*.117,.419,-.156,.073,.058,.012,-s*.19);
   box(body,black,s*.117,.419,-.163,.054,.039,.009,-s*.19);
   box(body,steel,s*.117,.419,-.171,.063,.008,.006,-s*.19);
   oval(body,orange,s*.213,.487,.007,.091,.076,.108);
   const upper=joint(body,s*.219,.486,.007);upper.rotation.z=s*.161;
   cut(upper,orange,[[.062,.042,.054],[.037,.081,.093],[-.034,.085,.092],[-.125,.074,.078],[-.231,.076,.071],[-.28,.068,.066],[-.312,.061,.06]],.034,16);
   cut(upper,cream,[[-.078,.083,.094],[-.119,.082,.089]]);
   lug(upper,black,s*.075,-.124,0,.054,.016);lug(upper,brass,s*.085,-.124,0,.044,.008);
   for(let k=0;k<3;k++)box(upper,cream,s*.09,-.112-k*.012,0,.005,.005,.055-k*.011);
   // Flight headset under the curls.
   lug(head,black,s*.114,.102,.013,.053,.041);
   lug(head,brass,s*.135,.104,.013,.045,.012);
   lug(head,web,s*.143,.104,.013,.031,.008);
   lug(head,steel,s*.148,.104,.013,.012,.009)
 }
 box(head,black,-.116,.082,-.058,.009,.011,.137,0,-.168,.306);
 box(head,black,-.075,.071,-.131,.009,.011,.089,0,-.092,1.088);
 oval(head,web,-.039,.062,-.154,.019,.014,.014);

 const shell=joint(body,0,.103,-.319);
 const dome=new T.SphereGeometry(1,32,18);
 solid(shell,dome,cream,0,0,0,.178,.202,.201);
 // A dark visor with two narrow reflections from the observation ports.
 solid(shell,dome,black,0,.008,-.046,.184,.132,.184);
 solid(shell,dome,0x123044,0,.011,-.054,.186,.117,.183);
 for(const s of sides){
   oval(shell,0x41718a,s*.086,.059,-.193,.047,.01,.011,-s*.072,.02,-s*.55);
   lug(shell,web,s*.181,-.012,-.002,.068,.029);
   lug(shell,orange,s*.196,-.012,-.002,.053,.016);
   oval(shell,black,s*.197,-.037,.004,.059,.063,.046);
   for(let j=0;j<4;j++)oval(shell,0x342f2d,s*.194,-.071+.023*j,-.036,.039,.014,.023,0,.183,-s*.118);
   oval(shell,web,s*.167,.012,-.036,.026,.023,.048,-s*.39,.52);
   box(shell,orange,s*.061,.168,-.083,.014,.017,.07,0,-.532)
 }
 cut(shell,black,[[-.148,.128,.144],[-.184,.144,.159],[-.198,.128,.145]]);
 const fore=sides.map(s=>{
   const sleeve=joint(body,s*.273,.189,.006);
   cut(sleeve,orange,[[.072,.039,.041],[.032,.072,.068],[-.056,.073,.077],[-.122,.066,.065],[-.183,.07,.067],[-.236,.056,.055]],.034,16);
   cut(sleeve,web,[[-.198,.068,.064],[-.222,.061,.062],[-.269,.057,.058],[-.322,.044,.044]]);
   cut(sleeve,cream,[[-.226,.063,.064],[-.243,.062,.063]]);
   return sleeve
 });
 finish(()=>cloth);
 const down=new T.Vector3(0,-1,0),grip=new T.Vector3();
 let jaw=0,turn=0;
 return (dt,t,time,voice,moon,reduced)=>{
   const glance=ramp((time-1.547)*2.56)*ramp((4.179-time)*3.6);
   turn+=(glance-turn)*(1-exp(-dt*6.7));
   jaw+=(voice-jaw)*(1-exp(-dt*(voice>jaw?39:15)));
   const breath=sin(t*2.85);
   body.position.y=.95+.006*breath;
   body.rotation.y=moon*.349*turn;
   head.rotation.set(.027+.043*breath+.022*turn-.049*jaw,.059*sin(t)+moon*.499*turn,.034*cos(t*1.48)+.067*turn);
   eyes.scale.y=reduced?1:1-.923*ramp(1-abs(t%3.87-.86)/.088);
   eyes.position.x=-.004*glance*Math.sign(moon);
   head.talk(jaw);
   shell.rotation.set(-.091+.066*breath,-.113+.094*sin(t*1.3),.127*cos(t*2.36)-.146*turn);
   shell.position.y=.113+.014*breath-.026*turn;
   for(let i=0;i<2;i++){
     const arm=fore[i];
     grip.set(sides[i]*.196,-.042,.022).applyQuaternion(shell.quaternion).add(shell.position).sub(arm.position);
     arm.scale.y=grip.length()/.316;
     arm.quaternion.setFromUnitVectors(down,grip.normalize())
   }
 }
}
