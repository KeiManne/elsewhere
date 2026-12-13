import {cityHero} from './cityHero.js';
import {scenery} from './boardwalk.js';

// Looking past the bar you see a profile against a pool of amber light.
// Model the drape folds so they overlap and catch the light at grazing angles.
function drape(T,root){
 const geo=new T.PlaneGeometry(2.83,2.31,196,32),pos=geo.attributes.position;
 const colours=new Float32Array(pos.count*3),amber=new T.Color(0xffbd53),wine=new T.Color(0x5b150c);
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),angle=31*x+.44*Math.sin(7*x+y)+.15*Math.sin(19*x-3*y);
   const fold=Math.sin(angle)+.32*Math.sin(2*angle);
   pos.setZ(i,.061*fold);
   const beam=Math.exp(-1.9*(x-.18+.12*y)**2-.97*(y-.15)**2);
   const edge=.44+.56*(.5+.5*Math.cos(angle-.73));
   wine.clone().lerp(amber,beam).multiplyScalar((.28+1.63*beam)*edge).toArray(colours,3*i)
 }
 geo.setAttribute('color',new T.BufferAttribute(colours,3));
 const cloth=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 cloth.position.set(-2.03,2.082,-3.224);root.add(cloth)
}

export function lateSet(T,scene,still){
 drape(T,scene);
 const feet=new T.Group(),coat=new T.Group();
 feet.position.set(-2.208,.947,-2.798);feet.rotation.y=-.16;scene.add(feet);
 coat.position.y=.837;feet.add(coat);
 const ink=0x120c11,silk=0x281519,gold=0xffce6c,tan=0x753b20,edge=0xa65422;
 const legs=scenery(T,feet);
 for(const side of [-1,1]){
   const knee=.071+side*.066,heel=side*.154,z=side*.118;
   legs.oval(heel+.033,.053,z,.161,.058,.068,ink);
   legs.rod(heel,.079,z,knee,.446,z,.139,ink);
   legs.oval(knee/2,.644,z,.111,.269,.091,ink,knee*2.26);
   legs.rod(heel-.067,.093,z,knee-.07,.43,z,.011,edge)
 }
 legs.finish();
 const body=scenery(T,coat),{rod,oval,dot}=body;
 oval(-.018,.202,0,.159,.391,.205,ink,.101);
 oval(-.037,.389,0,.154,.183,.231,ink);
 // Rouched collar, face in profile, swept hair and round glasses.
 rod(-.028,.411,0,.017,.603,0,.14,tan);
 oval(.006,.677,0,.12,.155,.113,0x57261a,.14);
 oval(.051,.621,0,.092,.103,.09,0x612814);
 oval(-.026,.749,0,.142,.11,.132,ink,-.21);
 for(let i=0;i<8;i++)dot(.096-i*.035,.78+.035*Math.sin(i*.55),.022,.052-i*.0015,ink);
 oval(-.071,.683,.008,.072,.111,.106,ink);
 oval(.13,.675,0,.028,.053,.024,edge,.28);
 oval(.139,.624,0,.02,.01,.028,tan);
 oval(.107,.704,.075,.034,.044,.04,ink);
 rod(.006,.704,.112,.129,.719,.109,.011,gold);
 oval(.077,.58,.006,.072,.05,.08,ink);
 rod(-.018,.529,.094,.082,.463,.127,.058,0xf5be80);
 rod(.01,.481,.188,.119,.205,.166,.052,silk);
 rod(.007,.493,.209,.13,.177,.178,.009,edge);
 rod(-.133,.47,.103,-.179,.324,.149,.012,edge);
 // The neck, keys and the flare of the bell are fixed to his hands.
 const brass=new T.MeshPhongMaterial({color:0xffbe4e,emissive:0x632407,specular:0xffe6a1,shininess:35});
 const curve=new T.CatmullRomCurve3([[.136,.622],[.237,.595],[.27,.506],[.276,.32],[.29,.048],[.361,-.026],[.448,.012],[.483,.137]].map(([x,y])=>new T.Vector3(x,y,0)));
 coat.add(new T.Mesh(new T.TubeGeometry(curve,34,.028,10,false),brass));
 const bell=new T.Mesh(new T.LatheGeometry([[.027,0],[.042,.076],[.072,.133],[.117,.158],[.122,.167],[.112,.171],[.067,.144],[.031,.076]].map(([x,y])=>new T.Vector2(x,y)),24),brass);
 bell.position.set(.474,.113,0);bell.rotation.z=-.616;coat.add(bell);
 oval(.571,.252,0,.11,.016,.112,0x83360b,-.616);
 rod(.47,.329,.017,.674,.188,.017,.014,gold);
 rod(.308,.521,.023,.332,.05,.023,.008,gold);
 rod(.24,.512,.036,.26,.039,.036,.008,0xe5872e);
 for(let i=0;i<11;i++)dot(.289-i*.002,.056+.04*i,.039,.016,i%3===2?0xffedc1:0xe79d3b);
 rod(.035,.532,.103,.263,.273,.01,.011,ink);
 for(const side of [-1,1]){
   const y=side===1?.18:.393,z=side*.207;
   rod(-.035,.39,z,-.026,.103,z+.033*side,.117,ink);
   oval(-.042,.312,z,.094,.179,.083,ink);
   rod(-.026,.103,z+.033*side,.246,y,side*.054,.113,side===1?silk:ink);
   oval(.229,y,side*.082,.034,.054,.04,0xebb787,.19);
   oval(.269,y,side*.046,.05,.061,.043,tan);
   for(let i=0;i<3;i++)rod(.277,y-.02+i*.019,side*.073,.32,y-.023+i*.019,side*.041,.014,edge)
 }
 body.finish();
 // The mic stays put when he leans into the phrase.
 const stand=scenery(T,feet);
 stand.oval(.79,.013,.15,.126,.014,.126,ink);
 stand.rod(.79,.016,.15,.79,1.061,.15,.018,ink);
 stand.rod(.79,1.03,.15,.668,1.238,.015,.018,silk);
 stand.rod(.737,1.267,.014,.615,1.213,.011,.042,ink);
 stand.dot(.619,1.219,.011,.032,0x70564a);stand.finish();
 // Seated listeners use the same collision footprint as the stools.
 const listeners=[
   [-3.72,.21,-.34,0x72382d,0x885032,'curl'],
   [3.455,-1.316,1.914,0x222837,0xc18561,'wave'],
   [3.455,-.439,1.241,0x375556,0xb67549,'curl']
 ].map(([x,z,yaw,top,skin,style],i)=>{
   const guest=cityHero(T,still,{skin,hair:0x201515,style,fit:i===1?'suit':'shirt',top,trim:0xaa7230,jean:0x221929});
   guest.root.position.set(x,i?.12:.431,z);guest.root.rotation.y=yaw;scene.add(guest.root);
   return guest
 });
 let rest=0;
 return (dt,t,onBreak)=>{
   rest+=(Number(onBreak)-rest)*(1-Math.exp(-dt*4));
   const sway=still?0:(.051*Math.sin(t*1.597)+.021*Math.sin(3.194*t))*(1-rest);
   coat.rotation.z=sway-rest*.208;coat.rotation.y=.061+1.29*sway;
   listeners.forEach((guest,i)=>{
     const nod=still?0:Math.sin(t*6.3887-.61+i*2.1);
     const lean=still?0:Math.sin(t*1.597+i*2.1);
     // The pair on the window bench exchange a glance when the record starts.
     const glance=i===1?.44:i===2?-.47:0;
     guest.update(dt,t+i,0);guest.seat(1);
     guest.body.rotation.x=-.143+.061*lean;
     guest.body.rotation.z=.062*lean;
     guest.head.rotation.set(-.025+.071*nod+.174*rest,(i===2?-.102:0)+.133*lean+(.15+glance)*rest,.052);
     for(const {s,arm,elbow,hip,knee,shoe} of guest.limbs){
       hip.rotation.x=i?1.49:1.055;knee.rotation.x=i?-1.754:-1.943;shoe.rotation.x=i?.28:.525;
       arm.rotation.x=.46;arm.rotation.z=s*.21;elbow.rotation.x=.66+(s===1?.077*nod:0)
     }
   })
 }
}
