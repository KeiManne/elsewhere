import {droidKit} from './linerDroids.js';

const {PI,sin,cos,atan2,hypot}=Math;
// Turn the profiles in the local frame of the instrument. Each moving
// assembly has one vertex buffer, including ferrules, pads and springs.
function bench(T,finish){
 const kit=droidKit(T,null,finish);
 function spindle(x,y,z,rows,tint,angle=0,n=36){
   const shape=new T.LatheGeometry(rows.map(([r,h])=>new T.Vector2(r,h)),n);
   kit.part(shape,tint,x,y,z,1,1,1,0,0,angle)
 }
 function pin(x,y,z,a,b,c,r,tint){
   const u=a-x,v=b-y,w=c-z;
   kit.part(kit.tube,tint,(x+a)*.5,(y+b)*.5,(z+c)*.5,r*2,hypot(u,v,w),r*2,
     atan2(hypot(u,w),v),atan2(u,w))
 }
 function tube(points,r,tint,n=20){
   const line=new T.CatmullRomCurve3(points.map(([x,y,z=0])=>new T.Vector3(x,y,z)));
   kit.part(new T.TubeGeometry(line,n,r,12),tint,0,0,0,1,1,1)
 }
 return {...kit,spindle,pin,tube}
}

// The insulated bag hangs open from two small hooks beneath the rail.
// The mouth is a real opening so the glass can drop inside it.
export function nightBag(T,scene){
 const leather=new T.MeshStandardMaterial({vertexColors:true,roughness:.716,side:T.DoubleSide});
 const {part,box,disc,pin,round,tube,mount}=bench(T,leather);
 const body=0x863f29,piping=0xbb8356,trim=0x432619,brass=0xe3ab5b;
 const bottom=.476,lip=.844;
 // A slack gusset, stitched along the top. The lining folds back
 // inside the outer shell, clear of the passing tumbler.
 const shape=n=>Math.sign(n)*Math.pow(Math.abs(n),.51);
 function seam(u,h,inset){
   const a=u*2*PI,s=shape(sin(a)),c=shape(cos(a)),wave=sin(PI*h);
   const fold=.006*wave*sin(7*a+2*h)+.004*wave*cos(18*h+3*a);
   return [s*(.167+fold+.016*wave-inset),
     bottom+(lip-bottom)*h-.028*h*h*(1-s*s)+.004*h*cos(6*a+1),
     c*(.115+fold+.013*wave-inset)+.011*wave]
 }
 for(const inner of [false,true]){
   const shell=new T.PlaneGeometry(1,1,72,32),p=shell.attributes.position;
   for(let j=0;j<p.count;j++)p.setXYZ(j,...seam(.5+p.getX(j),.5+p.getY(j),inner?.009:0));
   shell.computeVertexNormals();
   part(shell,inner?0x24170d:body,0,0,0,1,1,1)
 }
 for(const [h,r,c] of [[1,.006,piping],[.955,.004,trim],[.073,.004,trim]]){
   tube(Array.from({length:73},(_,j)=>seam(j/72,h,h===1?.004:0)),r,c,94)
 }
 round(0x301b19,0,bottom,0,.299,.041,.193);
 for(const s of [-1,1]){
   // A short leather handle, looped on a brass button in the apron.
   const x=.144*s;
   pin(x,.918,-.255,x,.918,-.083,.007,brass);
   disc(brass,x,.918,-.079,.026,.012);
   tube([[x,.802,-.085],[x,.926,-.112],[x,.916,-.079],[x,.814,-.069]],.009,trim);
   tube([[.11*s,.51,.094],[.106*s,.65,.137],[.106*s,.786,.113],[.121*s,.81,.095]],.012,trim);
   disc(brass,.106*s,.767,.13,.014,.009);
   disc(brass,.106*s,.558,.127,.014,.009)
 }
 round(trim,0,.597,.131,.174,.158,.044);
 round(0x9e5532,0,.663,.156,.183,.062,.018);
 round(brass,0,.635,.166,.029,.035,.009);
 disc(0x56301d,0,.634,.173,.013,.007);
 for(let i=0;i<15;i++)box(piping,(i-7)*.011,.683,.166,.006,.002,.002);
 const hook=new T.Group();scene.add(hook);
 hook.position.set(-3.232,.918,-.223);mount(hook,0,-.918,.09);
 return hook
}

// Eight gores, a short peak and a covered button. Tilt the edge up
// at the brow and tuck each seam just below the nap of the wool.
export function regular({head,limbs,batches,cut,oval,drape}){
 const wool=0x665246,welt=0x30231e,peak=0x403026;
 const {p,c}=batches.get(head),start=p.length;
 cut(head,wool,[[.271,.003,.003,.034],[.267,.05,.066,.032],[.249,.091,.109,.031],
   [.223,.123,.14,.022],[.194,.136,.161,.006],[.171,.137,.165,-.002],
   [.162,.133,.164,-.002],[.153,.118,.145,.01,0,peak],[.132,.119,.146,.01,0,welt],
   [.13,.102,.124,.011,0,welt]],0,112);
 for(let i=start;i<p.length;i+=3){
   const a=(i-start)*2*PI/(112*3),notch=Math.pow(cos(4*a),30);
   const x=p[i],y=p[i+1],z=p[i+2];
   const v=Math.min(1,Math.max(0,(y-.151)*62));
   p[i+1]+=x*.061-z*(.143-.24*v)-.0028*v*notch;
   const fade=1+v*(.044*sin(7*a)-.37*notch);
   for(let j=i;j<i+3;j++)c[j]*=fade
 }
 const brim=p.length;
 cut(head,peak,[[.165,.109,.064,-.113],[.161,.112,.07,-.112],[.156,.11,.067,-.112,0,welt],
   [.151,.03,.022,-.1,0,welt]],0,64);
 for(let i=brim;i<p.length;i+=3)p[i+1]+=.061*p[i]-1.7*p[i]*p[i];
 oval(head,wool,0,.274,.034,.009,.004,.009);
 const shirt=0x783c32,cream=0xe8c78e,gold=0xc58243;
 for(const {arm,s} of limbs)drape(arm,s,shirt,[
   [-.078,.087,.089,0,0,.003],[-.099,.091,.094,0,0,-.008],[-.103,.09,.093,0,0,-.008,cream],
   [-.111,.09,.093,0,0,-.008,cream],[-.112,.09,.093,0,0,-.008],[-.125,.093,.095,0,0,.008],
   [-.126,.093,.095,0,0,.008,gold],[-.132,.093,.095,0,0,.008,gold],[-.133,.093,.095,0,0,.008],
   [-.143,.092,.095,0,0,.005],[-.16,.092,.094,0,0,.005],[-.166,.088,.093,0,0,.006,welt],
   [-.167,.073,.075,0,0,.006,welt]],.017)
}

export function brassSection(T,parent){
 const lacquer=new T.MeshPhongMaterial({vertexColors:true,specular:0x91785b,shininess:67,side:T.DoubleSide});
 lacquer.userData.finish='horn';
 const {spindle,pin,tube,disc,side,part,mount}=bench(T,lacquer);
 const gold=0xe7a038,keys=0xf4cc78,dark=0x6e3913,reed=0x211913;
 // The neck goes into the receiver. Widen the bore below the octave key.
 tube([[.184,.616],[.234,.605],[.257,.573],[.268,.502]],.0168,0xe8ad4f);
 const rod=(y,r,h,c)=>pin(.286-(y-.05)*.04,y,0,.286-(y+h-.05)*.04,y+h,0,r,c);
 spindle(.288,.044,0,[[.041,0],[.04,.057],[.033,.216],[.027,.388],[.021,.478]],gold,.043);
 for(const y of [.461,.501,.521])rod(y,.023,.009,keys);
 for(const y of [.039,.057])rod(y,.043,.004,keys);
 tube([[.287,.058],[.294,.01],[.335,-.036],[.393,-.039],[.437,-.01],[.461,.035],[.469,.102]],.042,gold,36);
 pin(.467,.087,0,.482,.124,0,.043,gold);
 spindle(.477,.108,0,[[.042,-.014],[.043,.016],[.047,.059],[.056,.098],[.067,.125],
   [.081,.148],[.099,.16],[.117,.165],[.121,.167],[.12,.17],[.116,.171],[.097,.165],
   [.078,.152],[.064,.128],[.053,.099],[.044,.059],[.04,.016],[.001,.007]],gold,-.616,52);
 const rim=new T.TorusGeometry(.119,.0027,8,64).rotateX(PI/2);
 part(rim,keys,.477+.168*sin(.616),.108+.168*cos(.616),0,1,1,1,0,0,-.616);
 for(const y of [.068,.077])pin(.466,y,0,.466,y+.005,0,.044,keys);
 // The front rod carries the pads. Each pearl button is supported by the
 // opposite stack of levers, just inside the player's curled fingertips.
 for(const s of [-1,1]){
   pin(.322,.044,s*.028,.291,.488,s*.028,.0038,keys);
   pin(.296,.043,s*.047,.273,.47,s*.039,.0027,gold);
   for(let i=0;i<10;i++){
     const y=.064+.0412*i,x=.289-.043*y,z=.046-.017*y;
     pin(x-.016,y,0,x+.033,y,s*.03,.004,dark);
     pin(x+.031,y,s*.03,x+.009,y,s*z,.0035,keys);
     disc(dark,x+.005,y,s*(z-.007),.034,.013);
     disc(gold,x+.005,y,s*z,.031,.007);
     disc(keys,x+.005,y,s*(z+.004),.024,.003);
     disc(dark,x+.005,y,s*(z+.006),.006,.002)
   }
   for(let i=0;i<4;i++){
     const y=(s>0?.18:.363)+i*.022,z=s*(i===0?.033:.018);
     pin(.295,y,s*.044,.269,y,s*.044,.0039,keys);
     pin(.269,y,s*.044,.245,y,z,.0035,keys);
     side(dark,.247,y,z,.021,.005);
     side(0xfff6d7,.244,y,z,.016,.003)
   }
   // Bell brace and the two long key guards near the bend.
   tube([[.299,.094,s*.024],[.344,.089,s*.032],[.405,.09,s*.029],[.458,.107,s*.019]],.0059,gold,10);
   tube([[.31,.059,s*.034],[.32,.008,s*.053],[.372,-.02,s*.055],[.422,-.002,s*.053],[.452,.066,s*.037]],.0036,keys,17);
   for(const y of [.025,.066]){
     disc(dark,.456,y,s*.041,.044,.015);
     disc(keys,.456,y,s*.049,.039,.006);
     disc(gold,.456,y,s*.053,.032,.005);
     pin(.33,y,s*.038,.457,y,s*.055,.004,keys)
   }
 }
 // Ligature over an ebonite mouthpiece.
 spindle(.146,.619,0,[[.001,-.043],[.009,-.043],[.011,-.018],[.017,.011],[.017,.049],[.013,.052]],
   reed,-1.7,24);
 for(const d of [.003,.02,.047])pin(.146+d,.619-d*.13,0,.151+d,.618-d*.13,0,.0183,keys);
 tube([[.177,.634],[.228,.63],[.263,.598],[.278,.557]],.0028,keys,18);
 mount(parent)
}

export function microphone(T,feet){
 const ink=0x242226,black=0x161217,satin=0x857e71,silver=0xd8cab0,brass=0xc2a577;
 const metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.314,metalness:.26});
 const {spindle,pin,tube,part,peg,box,disc,mount}=bench(T,metal);
 // The cable terminates at the loop on the stage, below the clutch.
 spindle(.79,0,.15,[[.002,0],[.124,0],[.127,.004],[.126,.014],[.122,.02],
   [.089,.028],[.041,.032],[.034,.041],[.026,.041],[.022,.055],[.001,.055]],ink,0,56);
 peg(satin,.79,.009,.15,.253,.002);
 peg(ink,.79,.536,.15,.019,1.01);
 peg(satin,.79,.27,.15,.023,.421);
 for(const y of [.054,.493,1.025]){
   peg(black,.79,y,.15,.031,.056);
   for(let k=-1;k<=1;k++)peg(k?satin:brass,.79,y+.019*k,.15,.032,.003)
 }
 pin(.792,1.045,.15,.663,1.233,.017,.01,satin);
 pin(.804,1.028,.162,.754,1.104,.114,.015,ink);
 disc(black,.79,1.048,.15,.059,.045);disc(silver,.79,1.048,.175,.037,.01);
 box(ink,.79,1.048,.184,.044,.007,.013,0,0,.38);
 tube([[.762,1.276,.014],[.818,1.292,.013],[.852,1.239,.02],[.814,1.022,.135],
   [.808,.72,.161],[.812,.39,.166],[.82,.091,.164],[.852,.034,.159],[.912,.01,.125]],.0043,black,50);
 mount(feet,.152);
 // The grille is a continuous turned cap. Steel ribs run around the mesh.
 spindle(0,0,0,[[.014,-.116],[.018,-.104],[.027,-.074],[.029,-.018],[.032,.001],[.03,.014],[.001,.014]],ink);
 spindle(0,0,0,[[.032,.009],[.04,.015],[.044,.026],[.043,.046],[.039,.062],
   [.031,.073],[.022,.078],[.002,.082]],0x4b4541,0,42);
 for(const [y,d,h,tint] of [[-.119,.022,.012,satin],[-.071,.054,.004,silver],
   [-.047,.056,.024,black],[-.008,.063,.009,brass],[.012,.08,.004,silver],[.042,.09,.004,silver]]){
   peg(tint,0,y,0,d,h)
 }
 for(let i=0;i<20;i++){
   const a=i*PI/10,x=sin(a),z=cos(a);
   tube([[.041*x,.017,.041*z],[.045*x,.033,.045*z],[.043*x,.054,.043*z],[.033*x,.071,.033*z],[.015*x,.08,.015*z]],.0013,satin,7)
 }
 part(new T.TorusGeometry(.014,.002,6,28),silver,0,.08,0,1,1,1,PI/2);
 peg(black,0,.082,0,.022,.003);
 const capsule=mount(feet,.152+.659,1.229,.014);
 capsule.rotation.z=2.001
}

// The forearm is raised the whole time he plays. A little extra cloth piles
// up at the inside of that elbow. Two covered buttons sit along the vent.
export function tailoring({body,limbs,drape,cord,oval},wool,standing){
 const seam=0x54414b,jet=0x19191e;
 for(const {s,arm,elbow,knee} of limbs){
   drape(elbow,s,wool,[
     [.056,.021,.023],[.044,.048,.05],[.022,.064,.066],[.004,.069,.071],
     [-.016,.075,.074,0,0,.008],[-.033,.069,.073,.001,0,.012],
     [-.046,.074,.079,.002,0,.015],[-.061,.071,.074,0,0,.013],
     [-.082,.073,.076,0,0,.007],[-.118,.069,.071,0,0,-.012],
     [-.17,.062,.063,-.002,0,-.009],[-.231,.055,.056,0,0,.003],
     [-.243,.055,.055],[-.248,.054,.055],[-.25,.052,.053,0,0,0,jet],
     [-.25,.046,.046,0,0,0,jet]
   ],.018);
   cord(elbow,seam,.001,[[.054*s,-.113,.044],[.053*s,-.15,.038],
     [.051*s,-.205,.029],[.048*s,-.247,.026]]);
   for(let k=0;k<3;k++){
     const y=-.225+k*.017,x=(.054+k*.002)*s;
     oval(elbow,jet,x,y,.012,.004,.007,.007);
     oval(elbow,0x936747,x+.003*s,y+.001,.012,.0015,.002,.002)
   }
   cord(arm,seam,.0013,[[.051*s,.038,.043],[.066*s,-.018,.051],
     [.07*s,-.094,.049],[.062*s,-.19,.047],[.054*s,-.242,.047]]);
   if(!standing)continue;
   // A pressed crease at the knee opens into a break over the laces.
   drape(knee,s,0x292430,[
     [.067,.059,.057],[.038,.085,.089],[.009,.094,.101],
     [-.041,.097,.1,.001,0,.006],[-.075,.094,.099,.004,0,-.009],
     [-.121,.097,.104,.008,0,-.014],[-.219,.089,.094,.005,0,.006],
     [-.302,.086,.092,.0,0,.019],[-.326,.092,.101,-.009,0,.012],
     [-.349,.081,.089,-.006,0,.01],[-.368,.093,.097,-.005,0,-.01],
     [-.389,.089,.094,-.004,0,-.009],[-.412,.092,.105,-.011,0,.002],
     [-.43,.093,.101,-.011,0,.003],[-.432,.081,.099,0,0,.002,jet]
   ],.021);
   cord(knee,seam,.0015,[[.093*s,-.048,.009],[.094*s,-.118,.009],
     [.089*s,-.219,.011],[.087*s,-.3,.011]]);
 }
 if(standing)drape(body,1,wool,[[.162,.17,.114],[.104,.209,.134],
   [.048,.218,.155],[.014,.231,.16,0,0,-.004],[-.06,.237,.183,0,0,-.005],
   [-.123,.249,.198],[-.137,.247,.196],[-.141,.239,.189,0,0,.002,jet]
 ],.012)
}
