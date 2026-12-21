import {streetPlate} from './streetPlate.js';
import nightMail from './surfaces/night-mail.webp';
import {postalEnamel} from './linerPatina.js';
import {pressDrive,sentInk} from './pressDrive.js';
import {droidKit} from './linerDroids.js';

const dark=0x1e2533,lead=0x10131e,tin=0x657788,rust=0xa34b24;
const brass=0xf3ab45,nickel=0xc5c6c5;
const cream=0xe4d7bd,seal=0xa12417,teal=0x3d99a4;
const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));

// Low parcel scales replace a row of freight blocking the view back to the
// flight deck. The mail press faces the most frequently used cross passage.
export function outgoing(T,hold,camera,api,tex,block,use){
 const {box,round,disc,part,peg,strip,mount,pool}=droidKit(T,tex,postalEnamel(T));
 const root=new T.Group(),spot=12.24;
 root.position.set(spot,6.45,47.74);hold.add(root);
 const roller=new T.CylinderGeometry(.5,.5,1,20);
 const turned=(c,x,y,z,w,h)=>part(roller,c,x,y,z,w,h,w);
 // Only the near half of the outgoing belt is powered. Give every roller
 // its own axis without issuing a draw for each tyre.
 const rubber=roller.clone();
 const grid=rubber.attributes.uv;
 const tint=new T.BufferAttribute(new Float32Array(grid.count*3),3);
 for(let j=0;j<grid.count;j++){
   const v=grid.getX(j)===.25?.147:.29;
   tint.setXYZ(j,v,v*1.21,v*1.51)
 }
 rubber.setAttribute('color',tint);
 const feed=new T.InstancedMesh(rubber,new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.39}),18);
 const shaft=new T.Object3D();
 feed.receiveShadow=true;root.add(feed);
 function drive(belt){
   shaft.scale.set(.232,.909,.232);
   shaft.rotation.set(Math.PI/2,belt/.116,0,'XYZ');
   for(let j=0;j<feed.count;j++){
     shaft.position.set(-1.44-j*.246,.973,-.318);shaft.updateMatrix();feed.setMatrixAt(j,shaft.matrix)
   }
   feed.instanceMatrix.needsUpdate=true
 }
 drive(0);
 // Preserve the view over the low belt between the sleeves.
 block(spot,47.74,14.74,2.25,0,7.68);
 block(spot,47.74,2.73,2.25,0,9.07);
 for(const s of [-1,1]){
   block(spot+6.51*s,47.74,1.69,2.11,0,9.25);
   // Belt, rubber edges, guide rails and service hatches.
   box(dark,s*4.13,.41,0,6.11,.82,1.52);
   box(lead,s*4.24,.825,0,6.107,.181,1.746);
   for(let j=0;j<24;j++){
     const x=s*(1.44+j*.246);
     if(s<0&&j<18)part(roller,j%5?tin:dark,x,.973,.457,.232,.634,.232,Math.PI/2);
     else part(roller,j%5?tin:dark,x,.973,0,.232,1.55,.232,Math.PI/2)
   }
   for(const a of [-1,1]){
     box(dark,s*4.078,.95,a*.808,6.294,.251,.145);
     box(tin,s*4.078,1.051,a*.821,6.29,.048,.153);
     for(let j=0;j<24;j++)disc(j%5?tin:brass,s*(1.44+j*.246),.978,a*.882,.088,.023);
     for(let j=0;j<5;j++){
       const x=s*(1.975+j*1.115);
       box(tin,x,.52,a*.791,1.03,.504,.123);
       box(dark,x,.563,a*.855,.411,.106,.024);
       strip(j===2?0xffcf85:0x69ddfa,x-.364,.736,a*.856,.11,.042,.022);
       box(rust,x+.452,.367,a*.846,.056,.688,.059)
     }
   }
   // Felt curtains inside the pneumatic transfer sleeves.
   round(rust,6.51*s,1.974,0,1.69,1.656,2.11);
   box(dark,5.693*s,1.899,0,.19,1.472,1.86);
   for(const a of [-1,1]){
     box(rust,6.51*s,1.01,a*.962,1.69,.45,.164);
     for(let j=0;j<5;j++)disc(nickel,6.51*s,1.24+j*.315,1.057*a,.074,.031)
   }
   for(let j=0;j<13;j++)if(s===1||j>=8)box(j%2?lead:dark,5.565*s,1.739,(j-6)*.122,.173,1.244,.129,.025,j*.013,.029);
   strip(0xffb341,5.58*s,2.471,0,.074,.076,1.61);
   for(const d of [-1,1])box(tin,6.43*s+d*.48,1.03,-1.042,.118,1.931,.129)
 }
 // Express parcels are waiting either side of the press.
 for(let i=0;i<4;i++){
   const x=i<2?-4.46+i*1.43:2.17+(i-2)*1.51,z=i<2?.465:Math.sin(i*3.845)*.19;
   const w=i===2?.731:1.079,h=[.72,.48,.91,.56][i],y=1.091+h*.5;
   round([0xaa713f,0x906044,0xb58757,0xbe8849][i],x,y,z,w,h,i<2?.588:.944);
   box(cream,x-.078,y,z,.164,h+.017,i<2?.595:.951);
   box(cream,x+.152,y,z-(i<2?.30:.476),.34,.239,.02);
   for(let n=0;n<5;n++)box(dark,x+.067+.036*n,y,z-(i<2?.308:.49),n%3?.016:.029,.16,.017);
   box(i%2?seal:teal,x-w*.31,y+.029,z-(i<2?.305:.477),.193,h*.701,.024)
 }
 round(lead,0,.484,0,2.64,.966,2.091);
 box(rust,0,.433,-1.037,2.391,.796,.104);
 for(let j=0;j<12;j++)box(dark,.031+j*.087,.641,-1.086,.051,.34,.041);
 for(let i=0;i<2;i++){
   disc(lead,-.899+i*.423,.654,-1.09,.32,.072);
   disc(i?0xa9411d:0x319685,-.899+i*.423,.654,-1.135,.237,.05)
 }
 // The press standard sits behind the path of the paper. A cantilever
 // reaches out from it over the left corner of the picture.
 for(const s of [-1,1])for(const a of [-1,1]){
   peg(nickel,s*.95,.961,a*.604,.13,.228);
   peg(lead,s*.95,.882,a*.604,.174,.207)
 }
 round(tin,-.059,1.182,.791,2.642,.257,.319);
 peg(tin,-1.071,1.927,.624,.216,1.497);
 peg(rust,-1.071,1.429,.624,.37,.276);
 round(rust,-1.071,2.483,.263,.327,.266,.995);
 round(rust,-.742,2.483,-.064,.954,.266,.363);
 round(0xc65b23,-.782,2.476,-.246,.566,.143,.033);
 for(const x of [-.991,-.563])disc(nickel,x,2.472,-.26,.053,.024);
 for(let i=0;i<5;i++)disc(brass,-.719-i*.041,2.475,-.263,.024,.022);
 for(let j=0;j<6;j++)peg(j%2?nickel:tin,-1.071,1.69+j*.093,.624,.254,.051);
 for(let j=0;j<3;j++)turned(lead,-.436,2.3+.068*j,-.065,.45,.028);
 turned(lead,-.436,2.415,-.065,.427,.408);
 turned(tin,-.436,2.254,-.065,.381,.128);
 turned(brass,-.436,2.205,-.065,.409,.037);
 box(dark,0,.97,1.029,2.435,1.844,.226);
 box(lead,0,1.566,.911,1.87,.326,.046);
 for(let j=0;j<7;j++)strip(j<4?0x71dbce:0xe5b062,.416-.131*j,1.662,.876,.092,.037,.051);
 // Two warm task lights, a row of thumb wheels and the infeed guides.
 for(const s of [-1,1]){
   const x=s*.809;
   peg(lead,x,1.961,.913,.074,.342);
   round(tin,x,2.154,.808,.306,.185,.422);
   strip(0xffe3b1,x,2.061,.707,.228,.031,.188);
   for(let j=0;j<2;j++){
     const x=s*(1.166-.246*j);
     peg(nickel,x,1.316,.704,.061,.021);
     box(lead,x,1.328,.704,.035,.009,.007,0,s*(j+.4)*.618)
   }
 }
 for(let j=0;j<5;j++){
   disc(lead,-.314+.153*j,1.477,.882,.128,.074);
   disc(tin,-.314+.153*j,1.477,.848,.112,.052)
 }
 const bed=mount(root);bed.name='press';

 // Sliding felt strips at the mouth of the transfer chute.
 for(let j=0;j<8;j++){
   const z=(j-6)*.122;
   box(j%2?lead:dark,0,-.645,z,.136,1.29,.129,0,0,.016);
   box(j%2?tin:rust,.016,-1.231,z,.129,.054,.119)
 }
 const felt=mount(root,-5.565,2.37);
 round(tin,0,-.107,0,2.596,.127,1.681);
 box(dark,0,-.024,-.093,2.572,.048,1.384);
 // Register rule along the near edge of the sliding bed.
 box(0xad6836,0,-.033,-.804,2.49,.061,.089);
 for(let j=-28;j<=28;j++){
   const w=j%5?.031:.064;
   box(j%5?nickel:cream,j*.041,-.001,-.768-w*.5,.006,.005,w)
 }
 for(const s of [-1,1]){
   box(lead,1.16*s,-.054,-.853,.081,.05,.028);
   peg(brass,.913*s,-.011,.509,.059,.026)
 }
 const platen=mount(root,0,1.3255,0);

 // Extension spring between the head and the moving die.
 const loops=[];
 for(let j=0;j<=96;j++){
   const a=j*.39269908;
   loops.push(new T.Vector3(.127*Math.cos(a),j/96,.127*Math.sin(a)))
 }
 part(new T.TubeGeometry(new T.CatmullRomCurve3(loops),96,.021,5),brass,0,0,0,1,1,1);
 const spring=mount(root,-.436,0,-.065);
 turned(tin,0,.495,0,.164,.88);
 turned(brass,0,.918,0,.194,.037);
 turned(lead,0,.941,0,.146,.014);
 box(nickel,0,.945,0,.104,.012,.022,0,-.16);
 turned(nickel,0,.123,0,.334,.046);
 turned(rust,0,0,0,.393,.209);
 for(let j=0;j<3;j++)turned(j===2?brass:lead,0,-.086+j*.077,0,.401,.015);
 for(let j=0;j<10;j++){
   const a=j*Math.PI*.2;
   box(tin,.192*Math.sin(a),.028,.192*Math.cos(a),.019,.076,.014,0,a)
 }
 turned(lead,0,-.145,0,.423,.083);
 turned(0x711418,0,-.179,0,.416,.014);
 const punch=mount(root,-.436,1.914,-.065);

 const print=streetPlate(T,nightMail);print.colorSpace=T.SRGBColorSpace;print.anisotropy=4;
 const card=mount(root,.23,1.336,-.137);
 const paper=new T.Mesh(new T.BoxGeometry(1.491,.021,.88),new T.MeshStandardMaterial({color:0xfff1d6,roughness:.74}));
 paper.receiveShadow=true;card.add(paper);
 const photo=new T.Mesh(new T.PlaneGeometry(1.302,.732),new T.MeshBasicMaterial({map:print}));
 photo.rotation.set(-Math.PI/2,Math.PI,0,'YXZ');photo.position.set(.008,.012,.024);card.add(photo);
 const imprint=sentInk(T);
 imprint.rotation.set(-Math.PI/2,Math.PI+.31,0,'YXZ');imprint.position.set(-.568,.014,.072);
 imprint.scale.setScalar(.391);card.add(imprint);
 const shade=pool(card,.732,.673,.017);
 // The die dims the paper as it comes down, even in direct light mode.
 function pose(t){
   const {bed,x,z,stroke,belt,curtain}=pressDrive(t);
   punch.position.y=1.914-stroke;
   spring.position.y=punch.position.y+.143;
   spring.scale.y=2.19-spring.position.y;
   platen.position.y=bed;
   card.position.set(x,(belt>2.34?1.089:bed)+.0105,z);
   shade.position.set(-.436-x,.017,-.065-z);
   shade.material.opacity=(.14+.82*stroke/.3725)*(1-ease((t-2.12)/.18));
   shade.visible=shade.material.opacity>.001;
   felt.scale.y=1-.204*curtain;
   if(t>=2.26&&t<=3.59)drive(belt)
 }
 const eye=new T.PerspectiveCamera();
 let age=-1,framing=false;
 const key='liner-sent',title='Send a postcard home';
 const post=use(spot,46.58,api.has(key)?'Check the mail press':title,()=>{
   if(age>=0){framing=false;post.label='';return}
   if(api.has(key)){api.note('Your postcard’s on the bookshelf at home.');api.foley('paper',.51);return}
   framing=true;age=0;
   post.label='Step back';api.foley('liftSlide',.31)
 },0,3.34);
 const settle=()=>{
   card.visible=!api.has(key);imprint.visible=false;
   pose(0);age=-1;
   post.label=card.visible?title:'Check the mail press'
 };
 settle();
 return {
   post,
   step(dt,free){
     if(age<0)return false;
     const before=age;age+=dt;pose(age);
     if(!free){framing=false;post.label=''}
     imprint.visible=age>=1.495;
     if(before<1.495&&age>=1.495){
       api.remember(key);api.foley('stamp',.78);
     }
     if(before<2.13&&age>=2.13)api.foley('paper',.81);
     if(before<3.16&&age>=3.16)api.foley('liftSlide',.4,-.6);
     if(age>=3.93){settle();return false}
     if(!framing)return false;
     // Slide left with the paper through the transfer opening.
     const shift=api.reduced?0:ease((age-2.188)/1.16);
     eye.position.set(spot-.44+shift*.452,9.991+shift*.262,45.989-shift*1.317);
     const pan=Math.max(0,.103-card.position.x);
     // Lead the press carriage by half the width of the seal once it has
     // lifted. In portrait the card reaches the frame edge in under 80 ms.
     const offset=(camera.aspect<.87?.044:.288)*ease((age-2.031)/.5);
     eye.lookAt(spot+.103-(api.reduced?0:Math.min(pan-offset,5.417)),7.863-shift*.204,47.619-shift*.291);
     const f=api.reduced?1:ease(age/.414)*(1-ease((age-3.48)/.43));
     camera.position.lerp(eye.position,f);camera.quaternion.slerp(eye.quaternion,f);
     camera.fov+=(camera.aspect<.87?77-camera.fov:45-camera.fov)*f;
     camera.updateProjectionMatrix();
     return true
   }
 }
}
