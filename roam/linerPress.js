import {streetPlate} from './streetPlate.js';
import nightMail from './surfaces/night-mail.webp';
import {postalEnamel} from './linerPatina.js';
import {droidKit} from './linerDroids.js';

const dark=0x1e2533,lead=0x10131e,tin=0x657788,rust=0xa34b24;
const cream=0xe4d7bd,seal=0xa12417,teal=0x3d99a4;
const ease=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));

// Low parcel scales replace a row of freight blocking the view back to the
// flight deck. The mail press faces the most frequently used cross passage.
export function outgoing(T,hold,camera,api,tex,block,use){
 const {box,round,disc,part,peg,strip,mount}=droidKit(T,tex,postalEnamel(T));
 const root=new T.Group(),spot=12.24;
 root.position.set(spot,6.45,47.74);hold.add(root);
 const roller=new T.CylinderGeometry(.5,.5,1,12);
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
     part(roller,j%5?tin:dark,x,.973,0,.232,1.55,.232,Math.PI/2)
   }
   for(const a of [-1,1]){
     box(dark,s*4.078,.95,a*.808,6.294,.251,.145);
     box(tin,s*4.078,1.051,a*.821,6.29,.048,.153);
     for(let j=0;j<5;j++){
       const x=s*(1.975+j*1.115);
       box(tin,x,.52,a*.791,1.03,.504,.123);
       box(dark,x,.563,a*.855,.411,.106,.024);
       strip(j===2?0xffcf85:0x69ddfa,x-.364,.736,a*.856,.11,.042,.022);
       box(rust,x+.452,.367,a*.846,.056,.688,.059)
     }
   }
   // Felt curtains inside the pneumatic transfer sleeves.
   round(rust,6.51*s,1.82,0,1.69,1.964,2.11);
   box(dark,5.693*s,1.775,0,.19,1.72,1.86);
   for(let j=0;j<13;j++)box(j%2?lead:dark,5.565*s,1.739,(j-6)*.122,.173,1.244,.129,.025,j*.013,.029);
   strip(0xffb341,5.58*s,2.471,0,.074,.076,1.61);
   for(const d of [-1,1])box(tin,6.43*s+d*.48,1.03,-1.042,.118,1.931,.129)
 }
 // Express parcels are waiting either side of the press.
 for(let i=0;i<4;i++){
   const x=i<2?-4.46+i*1.43:2.17+(i-2)*1.51,z=i<2?.401:Math.sin(i*3.845)*.19;
   const w=i===2?.731:1.079,h=[.72,.48,.91,.56][i],y=1.091+h*.5;
   round([0xaa713f,0x906044,0xb58757,0xbe8849][i],x,y,z,w,h,i<2?.678:.944);
   box(cream,x-.078,y,z,.164,h+.017,i<2?.685:.951);
   box(cream,x+.152,y,z-(i<2?.345:.476),.34,.239,.02);
   for(let n=0;n<5;n++)box(dark,x+.067+.036*n,y,z-(i<2?.355:.49),n%3?.016:.029,.16,.017);
   box(i%2?seal:teal,x-w*.31,y+.029,z-(i<2?.35:.477),.193,h*.701,.024)
 }
 round(lead,0,.618,0,2.64,1.217,2.091);
 box(rust,0,.516,-1.037,2.391,.845,.104);
 for(let j=0;j<12;j++)box(dark,.031+j*.087,.641,-1.086,.051,.34,.041);
 for(let i=0;i<2;i++){
   disc(lead,-.899+i*.423,.654,-1.09,.32,.072);
   disc(i?0xa9411d:0x319685,-.899+i*.423,.654,-1.135,.237,.05)
 }
 round(tin,0,1.202,0,2.723,.16,2.223);
 box(dark,.24,1.3,-.146,1.793,.051,1.362);
 for(const z of [-.832,.584])box(lead,.057,1.318,z,2.338,.055,.036);
 box(dark,0,.97,1.029,2.435,1.844,.226);
 box(lead,0,1.566,.911,1.87,.326,.046);
 for(let j=0;j<7;j++)strip(j<4?0x71dbce:0xe5b062,.416-.131*j,1.662,.876,.092,.037,.051);
 peg(tin,-1.071,1.927,-.1,.216,1.497);
 peg(rust,-1.071,1.429,-.1,.37,.276);
 round(rust,-.742,2.483,-.064,.954,.266,.363);
 peg(lead,-.436,2.415,-.065,.427,.408);
 peg(tin,-.436,2.254,-.065,.381,.128);
 // Two warm task lights, a row of thumb wheels and the infeed guides.
 for(const s of [-1,1]){
   const x=s*.809;
   peg(lead,x,1.961,.913,.074,.342);
   round(tin,x,2.154,.808,.306,.185,.422);
   strip(0xffe3b1,x,2.061,.707,.228,.031,.188);
   for(let j=0;j<4;j++){
     peg(tin,s*1.253,1.287,.479*j-.473,.061,.021);
     box(lead,s*1.253,1.301,.479*j-.473,.035,.011,.007,0,s*j*.618)
   }
 }
 for(let j=0;j<5;j++){
   disc(lead,-.314+.153*j,1.477,.882,.128,.074);
   disc(tin,-.314+.153*j,1.477,.848,.112,.052)
 }
 for(let j=0;j<6;j++)peg(j%2?0xc5c6c5:tin,-1.071,1.69+j*.093,-.1,.254,.051);
 for(let j=0;j<3;j++)peg(lead,-.436,2.3+.068*j,-.065,.45,.028);
 const bed=mount(root);
 bed.name='press';
 peg(0xc5c6c5,0,.318,0,.164,.81);
 for(let j=0;j<4;j++)peg(lead,0,.154+j*.036,0,.197,.014);
 peg(rust,0,0,0,.393,.209);
 peg(lead,0,-.145,0,.423,.083);
 const punch=mount(root,-.436,1.914,-.065);
 const print=streetPlate(T,nightMail);print.colorSpace=T.SRGBColorSpace;print.anisotropy=4;
 box(cream,0,0,0,1.491,.021,.976);
 box(0xffedcb,0,.013,0,1.477,.008,.956);
 const card=mount(root,.22,1.348,-.137);
 const photo=new T.Mesh(new T.PlaneGeometry(1.302,.732),new T.MeshBasicMaterial({map:print}));
 photo.rotation.set(-Math.PI/2,Math.PI,0,'YXZ');photo.position.set(.008,.019,.047);card.add(photo);
 // The sorting stamp clips the corner of the picture.
 const ink=document.createElement('canvas');ink.width=ink.height=192;
 const c=ink.getContext('2d');
 c.lineWidth=6;c.fillStyle=c.strokeStyle='#942814';
 for(const r of [81,68]){c.beginPath();c.arc(96,96,r,0,2*Math.PI);c.stroke()}
 c.font='bold 42px monospace';c.fillText('SENT',46,110);
 const mark=new T.CanvasTexture(ink);mark.colorSpace=T.SRGBColorSpace;
 const imprint=new T.Mesh(new T.PlaneGeometry(.419,.419),new T.MeshBasicMaterial({map:mark,transparent:true,opacity:.91,depthWrite:false}));
 imprint.rotation.set(-Math.PI/2,Math.PI+.4,0,'YXZ');imprint.position.set(-.568,.024,.097);
 card.add(imprint);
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
   punch.position.y=1.914;age=-1;
   post.label=card.visible?title:'Check the mail press'
 };
 settle();
 return {
   post,
   step(dt,free){
     if(age<0)return false;
     const before=age;age+=dt;
     if(!free){framing=false;post.label=''}
     const slide=ease((age-.74)/.372);
     const down=ease((age-1.306)/.197)*(1-ease((age-1.695)/.421));
     punch.position.y=1.914-.357*down;
     imprint.visible=age>=1.495;
     card.position.x=.23-.097*slide-2.36*ease((age-2.028)/.651)-3.935*ease((age-2.617)/.832);
     card.position.z=-.137-.275*ease((age-2.03)/.581);
     card.position.y=1.348-.201*ease((age-2.262)/.249);
     card.rotation.z=.181*Math.sin(Math.PI*ease((age-2.166)/.395));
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
