import {cityHero} from './cityHero.js';
import {locks} from './locks.js';
import {grip} from './cityGags.js';
import {utensils} from './comal.js';
import {armPose,guestHair} from './houseShift.js';
import {cook,uniform} from './kitchenShift.js';
import {castMap,headShape} from './portFaces.js';
import {scenery} from './boardwalk.js';
import {seats,tables,servingWare,agua} from './taqueriaRoom.js';
import locals from './surfaces/nami.webp';
import portraits from './surfaces/supper.webp';
import fitted from './supperHeads.json' with {type:'json'};

const {PI,sin,cos,atan2,hypot,acos,max,min,abs,exp}=Math;
const clamp=x=>max(0,min(1,x));
const smooth=x=>{const u=clamp(x);return u*u*(3-2*u)};
const moment=(x,a,b,k)=>smooth((x-a)/k)*smooth((b-x)/k);
const NOOP=()=>{};
const skinBucket=hex=>{
 const l=((hex>>16)&255)*.3+((hex>>8)&255)*.59+(hex&255)*.11;
 return l<125?0:l<162?1:l<180?2:3
};
const shoeBucket=hex=>{
 const r=(hex>>16)&255,g=(hex>>8)&255,b=hex&255,l=r*.3+g*.59+b*.11;
 return l<90?0:l>175?3:r>b+14?2:1
};
function toU16Index(T,geo){
 const idx=geo.index;
 if(!idx||geo.attributes.position.count>65535||idx.array instanceof Uint16Array)return;
 geo.setIndex(new T.Uint16BufferAttribute(Uint16Array.from(idx.array),1))
}
// Interleave portrait face attributes into 4 GPU buffers (position + Uint16 norm
// uv/color + Float16 muscle/lid/normal/surface + Uint16 index) with 4-byte aligned
// offsets for WebGL2/Metal, halving GL buffers per face (8 -> 4).
function packFaceGeo(T,geo){
 if(geo.userData.__packed||!geo.attributes.muscle)return geo;
 const {position:pos,normal:norm,uv,color:col,muscle:mus,surface:surf,lid}=geo.attributes;
 const n=pos.count,uvCol=new Uint16Array(n*6),hf=new Uint16Array(n*16);
 const rawUV=uv.array,rawCol=col.array,u16UV=rawUV instanceof Uint16Array,u16Col=rawCol instanceof Uint16Array;
 for(let i=0;i<n;i++){
   const o=i*6,u2=i*2,c3=i*3;
   if(u16UV){uvCol[o]=rawUV[u2];uvCol[o+1]=rawUV[u2+1]}
   else{uvCol[o]=Math.round(clamp(rawUV[u2])*65535);uvCol[o+1]=Math.round(clamp(rawUV[u2+1])*65535)}
   if(u16Col){uvCol[o+2]=rawCol[c3];uvCol[o+3]=rawCol[c3+1];uvCol[o+4]=rawCol[c3+2]}
   else{
     uvCol[o+2]=Math.round(clamp(rawCol[c3])*65535);
     uvCol[o+3]=Math.round(clamp(rawCol[c3+1])*65535);
     uvCol[o+4]=Math.round(clamp(rawCol[c3+2])*65535)
   }
 }
 const rawMus=mus.array,rawLid=lid.array,rawSurf=surf.array,rawNorm=norm.array;
 const u16Mus=rawMus instanceof Uint16Array,u16Lid=rawLid instanceof Uint16Array,u16Surf=rawSurf instanceof Uint16Array;
 const i16Norm=rawNorm instanceof Int16Array;
 const half=T.DataUtils.toHalfFloat;
 for(let i=0;i<n;i++){
   const o=i*16,m4=i*4,n3=i*3;
   if(u16Mus){hf[o]=rawMus[m4];hf[o+1]=rawMus[m4+1];hf[o+2]=rawMus[m4+2];hf[o+3]=rawMus[m4+3]}
   else{hf[o]=half(rawMus[m4]);hf[o+1]=half(rawMus[m4+1]);hf[o+2]=half(rawMus[m4+2]);hf[o+3]=half(rawMus[m4+3])}
   if(u16Lid){hf[o+4]=rawLid[m4];hf[o+5]=rawLid[m4+1];hf[o+6]=rawLid[m4+2];hf[o+7]=rawLid[m4+3]}
   else{hf[o+4]=half(rawLid[m4]);hf[o+5]=half(rawLid[m4+1]);hf[o+6]=half(rawLid[m4+2]);hf[o+7]=half(rawLid[m4+3])}
   if(i16Norm){hf[o+8]=half(rawNorm[n3]/32767);hf[o+9]=half(rawNorm[n3+1]/32767);hf[o+10]=half(rawNorm[n3+2]/32767)}
   else{hf[o+8]=half(rawNorm[n3]);hf[o+9]=half(rawNorm[n3+1]);hf[o+10]=half(rawNorm[n3+2])}
   if(u16Surf){hf[o+12]=rawSurf[n3];hf[o+13]=rawSurf[n3+1];hf[o+14]=rawSurf[n3+2]}
   else{hf[o+12]=half(rawSurf[n3]);hf[o+13]=half(rawSurf[n3+1]);hf[o+14]=half(rawSurf[n3+2])}
 }
 const uvBuf=new T.InterleavedBuffer(uvCol,6);
 const hfBuf=new T.InterleavedBuffer(hf,16);
 hfBuf.isFloat16BufferAttribute=true;
 geo.setAttribute('uv',new T.InterleavedBufferAttribute(uvBuf,2,0,true));
 geo.setAttribute('color',new T.InterleavedBufferAttribute(uvBuf,3,2,true));
 geo.setAttribute('muscle',new T.InterleavedBufferAttribute(hfBuf,4,0));
 geo.setAttribute('lid',new T.InterleavedBufferAttribute(hfBuf,4,4));
 geo.setAttribute('normal',new T.InterleavedBufferAttribute(hfBuf,3,8));
 geo.setAttribute('surface',new T.InterleavedBufferAttribute(hfBuf,3,12));
 toU16Index(T,geo);
 geo.userData.__packed=true;
 return geo
}
// Interleave static body/limb/prop meshes into 2-3 GPU buffers while preserving
// HDR vertex colours (Float16 on large meshes, Float32 on small/sewn meshes)
// and skipping dynamic wrists or UV-mapped hero fabrics.
function packMeshGeo(T,geo){
 if(!geo||geo.userData.__packed)return geo;
 const attrs=geo.attributes;
 if(attrs.muscle)return packFaceGeo(T,geo);
 const {position:pos,normal:norm,color:col,seam}=attrs;
 if(!pos||!norm||!col||attrs.uv||pos.usage===T.DynamicDrawUsage)return geo;
 for(const k in attrs)if(k!=='position'&&k!=='normal'&&k!=='color'&&k!=='seam')return geo;
 const n=pos.count;
 if(n<1000||seam){
   const stride=seam?10:9,buf=new Float32Array(n*stride);
   for(let i=0;i<n;i++){
     const o=i*stride;
     buf[o]=pos.getX(i);buf[o+1]=pos.getY(i);buf[o+2]=pos.getZ(i);
     buf[o+3]=norm.getX(i);buf[o+4]=norm.getY(i);buf[o+5]=norm.getZ(i);
     buf[o+6]=col.getX(i);buf[o+7]=col.getY(i);buf[o+8]=col.getZ(i);
     if(seam)buf[o+9]=seam.getX(i)
   }
   const ib=new T.InterleavedBuffer(buf,stride);
   geo.setAttribute('position',new T.InterleavedBufferAttribute(ib,3,0));
   geo.setAttribute('normal',new T.InterleavedBufferAttribute(ib,3,3));
   geo.setAttribute('color',new T.InterleavedBufferAttribute(ib,3,6));
   if(seam)geo.setAttribute('seam',new T.InterleavedBufferAttribute(ib,1,9))
 }else{
   const hf=new Uint16Array(n*8),half=T.DataUtils.toHalfFloat;
   for(let i=0;i<n;i++){
     const o=i*8;
     hf[o]=half(norm.getX(i));hf[o+1]=half(norm.getY(i));hf[o+2]=half(norm.getZ(i));
     hf[o+4]=half(col.getX(i));hf[o+5]=half(col.getY(i));hf[o+6]=half(col.getZ(i))
   }
   const ib=new T.InterleavedBuffer(hf,8);
   ib.isFloat16BufferAttribute=true;
   geo.setAttribute('normal',new T.InterleavedBufferAttribute(ib,3,0));
   geo.setAttribute('color',new T.InterleavedBufferAttribute(ib,3,4))
 }
 toU16Index(T,geo);
 geo.userData.__packed=true;
 return geo
}
const cast=[
 [0,0xc37d54,0x1c1410,0x527387,'bun','shirt',.947,.887],
 [1,0xd18c68,0x101114,0x9cbad1,'crop','shirt',.949,.97],
 [4,0xbb7e54,0x35302b,0x7393a9,'crop','polo',.995,1.039],
 [5,0xc47a45,0x201b14,0x262627,'knot','tee',.902,.883],
 [6,0xe4ab8c,0x281913,0xe6ddd0,'brushed','tee',.976,1.022],
 [10,0xc28b65,0x171514,0x2d7e62,'wave','shirt',.903,.89],
 [7,0xd5a284,0x663a22,0xc69c71,'plait','tank',.957,.901],
 [12,0xe6b28b,0x352319,0x48393a,'bob','shirt',.889,.861],
 [3,0x87513b,0x382e2b,0x2d3534,'curl','tee',.941,1.047],
 [2,0xf4b98d,0x864132,0x1e222a,'knot','tank',.914,.883],
 [9,0xdaa278,0x352522,0x6796ac,'wave','shirt',1.004,.995],
 [11,0xda9866,0x4d4138,0xebdfd2,'brushed','tee',.926,.963],
 [15,0xd69572,0x1b1612,0x4d5867,'parted','shirt',.942,.972],
 [14,0xb97a55,0x251f1b,0x546d64,'crop','tee',1.011,.985],
 [8,0xca8560,0x1b1712,0xc5ad85,'crop','tee',.962,1.021],
 [13,0xebaf87,0x876b5f,0xe4f0ea,'brushed','polo',.96,.951],
 [12,0xe1a383,0x1c191b,0x273746,'bob','shirt',.93,.901]
];

// Most of the first view of the room is a row of backs. Carry the weave,
// sling strap and cardigan creases with their owners when they lean in.
function wardrobe(T,who,paint,i){
 const {body}=who;
 const {position,color}=body.children.find(o=>o.isMesh).geometry.attributes;
 for(let j=0;j<position.count;j++){
   const x=position.getX(j),y=position.getY(j),z=position.getZ(j);
   if(z<.059||y>.565||y<.015)continue;
   const bias=y+.19*x*sin(1.543*i)+.036*sin(6.*x+i);
   const fold=sin(75*bias)+.472*cos(bias*48+3.321*i+sin(17*x))+.361*sin(94*x-22*y);
   const fall=.814+.147*fold;
   position.setZ(j,z+.0053*fold);
   color.setXYZ(j,color.getX(j)*fall,color.getY(j)*fall,color.getZ(j)*fall)
 }
 if(i===4||i===8||i===10||i===12||i===14){
   const material=body.children.find(o=>o.isMesh).material;
   material.userData.fabric=i
 }
 if(i===9){
   // Faded blue dress ties behind the neck, flaring onto the seat.
   const dress=servingWare(T,body,paint(8));
   for(const s of [-1,1]){
     dress.bar(.077*s,.589,.091,.173*s,.198,.113,.014,0x5180af,7);
     dress.bar(.173*s,.198,.113,.154*s,.13,.133,.014,0x4f79ad,7)
   }
   dress.turn(0,0,.006,[[-.104,.239],[-.079,.242,0x34597e],[.031,.221],[.125,.194],[.177,.183,0x4f7292]],0x4872a4,27,.79);
   dress.finish()
 }
 if(i===6){
   const sling=servingWare(T,body,paint(1));
   const strap=[[-.135,.54,-.041],[-.134,.57,.008],[-.124,.537,.071],[-.101,.487,.116],
     [-.069,.426,.143],[-.018,.349,.147],[.031,.276,.134],[.081,.209,.116],[.118,.148,.098],[.157,.081,.058]];
   for(let k=1;k<strap.length;k++)sling.bar(...strap[k-1],...strap[k],.012,0x5b3122,10);
   sling.box(.061,.24,.129,.039,.048,.009,0xa77946);
   sling.box(.06,.24,.135,.026,.026,.006,0x4b2c1e);
   sling.finish()
 }
}

function tie(T,body,_,{cut,cord}){
 // A waist tie leaves the kitchen name visible across the shoulders.
 cut(body,0x27343c,[[.146,.192,.128],[.129,.216,.149],[.103,.217,.148],
   [.101,.211,.147,0,0,0x192126],[.087,.213,.146],[.069,.224,.146],[.04,.228,.149],
   [-.051,.23,.153],[-.198,.226,.158],[-.201,.222,.149]],.014,27);
 cut(body,0x85a5b9,[[.622,.072,.082],[.614,.085,.083],[.604,.102,.087],[.599,.11,.092]],.005,28);
 for(const s of [-1,1]){
   cord(body,0x19242b,.012,[[0,.112,.143],[.073*s,.104,.165],[s*.057,.131,.167],[0,.109,.158],
     [s*.044,.062,.158],[s*.074,-.023,.179],[.045*s,-.136,.175]])
 }
}

function cap(T,who,i){
 const hat=scenery(T,who.head),c=i===1?0x303a31:0x1b1b1a;
 hat.oval(0,.183,.008,.135,.096,.144,c);
 hat.oval(0,.268,.013,.014,.008,.014,0x232425);
 for(let j=0;j<7;j++){
   const a=(j-3)*.286;
   hat.dot(.124*sin(a),.205,.011+.132*cos(a),.004,0x211a17)
 }
 hat.box(0,.155,.145,.097,.021,.009,0x202628);
 hat.box(.023,.154,.152,.029,.018,.006,0x987444);
 hat.oval(0,.19,-.131,.105,.01,.092,c,.06);
 hat.oval(0,.246,-.09,.021,.019,.01,0xa76528);
 hat.finish()
}
function palm(a,side,open,bend=0){
 const {wrist,fingers}=a.limbs[side>0?1:0];
 wrist.rotateY(-side*open);
 fingers.rotation.set(-.134,-side*.043,-side*bend)
}
function sit(a,t,sway,lean){
 const {body,pelvis,height,low,limbs}=a,hip=(low?.577:.934)/height;
 pelvis.position.set(0,hip,0);
 pelvis.rotation.set(0,0,0);
 body.position.set(.005*sin(t*.778),hip+.003*sin(t*1.817),0);
 body.rotation.set(-lean,sway,.013*sin(t*.89));
 for(const {s,hip:thigh,knee,shoe} of limbs){
   const reach=low?.449+.032*s:.328+.09*sin(a.i*.718+s);
   const drop=hip-(low?.093:.393)/height;
   const theta=atan2(reach,drop),bend=acos(clamp(hypot(reach,drop)/.914));
   thigh.position.set(.1*s,hip,0);
   thigh.rotation.set(theta+bend,-s*(low?.209:.126),.072*s,'YXZ');
   knee.rotation.x=-2*bend;shoe.rotation.set(bend-theta,-s*.132,-.072*s)
 }
}
// A glass starts in the room's frame. Bring its near rim to the lip in
// the head's frame. Solve the elbow down even as the wrist passes the chin.
function aguaFresca(T,company,paint,actor,i,glasses){
 const {root,limbs,body,head}=actor;
 const slot=i%3;
 let glass;
 if(glasses[slot]){
   glass=new T.Mesh(glasses[slot],paint(7));
   glass.userData.loose=true;
   company.add(glass)
 }else{
   const vessel=servingWare(T,company,paint(7));
   agua(vessel,0,0,0,[0xb7904c,0xb77654,0xd5ac6b][slot]);
   glass=vessel.finish();
   glasses[slot]=packMeshGeo(T,glass.geometry)
 }
 const side=i===5||i===9?-1:1;
 const start=new T.Vector3(root.position.x+side*.191,1.068,-5.046+.039*sin(i*5.11));
 const mouth=new T.Vector3(),hand=new T.Vector3(),off=new T.Vector3(),turn=new T.Quaternion();
 const hold=new T.Quaternion(),place=armPose(T),guide=new T.Vector3(side*.61,-1,-.077);
 const joint=limbs[side>0?1:0],pose=new T.Euler();
 const upper=new T.Quaternion(),lower=new T.Quaternion(),palm=new T.Quaternion();
 return (reach,sip,tilt)=>{
   const lift=.081*sin(PI*sip);
   mouth.set(0,.043,-.153).multiply(head.scale).applyQuaternion(head.quaternion).add(head.position);
   mouth.multiply(body.scale).applyQuaternion(body.quaternion).add(body.position);
   mouth.multiply(root.scale).applyQuaternion(root.quaternion).add(root.position);
   glass.rotation.set(.645*tilt,root.rotation.y+head.rotation.y+body.rotation.y,0,'YXZ');
   off.set(0,.132,.046).applyQuaternion(glass.quaternion);
   glass.position.copy(start).lerp(mouth.sub(off),sip);
   glass.position.y+=lift;
   if(reach<=0)return;
   hand.set(.062*side,.047,.042).applyQuaternion(glass.quaternion).add(glass.position);
   hand.sub(root.position).applyQuaternion(turn.copy(root.quaternion).invert()).divide(root.scale);
   hand.sub(body.position).applyQuaternion(turn.copy(body.quaternion).invert()).divide(body.scale);
   const {arm,elbow,wrist,fingers}=joint;
   upper.copy(arm.quaternion);lower.copy(elbow.quaternion);palm.copy(wrist.quaternion);
   turn.multiply(hold.copy(root.quaternion).invert()).multiply(glass.quaternion);
   turn.multiply(hold.setFromEuler(pose.set(PI/2,side*.219,0,'YXZ')));
   place(joint,hand,turn,0,guide);
   arm.quaternion.slerp(upper,1-reach);
   elbow.quaternion.slerp(lower,1-reach);
   wrist.quaternion.slerp(palm,1-reach);
   fingers.rotation.z+=reach*(-side*1.137-fingers.rotation.z)
 }
}
// Across the small tables, both diners take their timing from the same
// exchange. Let the listener react before they start their reply.
function atTable(a,time,t){
 const {i,head,root,hold,height,width}=a;
 const pair=(i-11)>>1,first=i%2===1;
 const period=16.73+pair*1.78,beat=(time+pair*5.4+1.12)%period;
 const story=moment(beat,.22,5.49,.71)+moment(beat,6.02,7.02,.37);
 const reply=moment(beat,7.44,12.83,1.08);
 const talk=first?story:reply,hear=first?reply:story;
 const nod=first?moment(beat,10.48,11.05,.27):moment(beat,4.67,5.29,.29)+.78*moment(beat,5.29,5.76,.23);
 const laugh=moment(beat,12.48+(first?.27:0),14.56,.52);
 const down=moment(beat,14.45,period-.14,.98);
 const lean=.366+.147*cos(i*3.82)+.142*hear-.129*talk+.136*down-.184*laugh;
 sit(a,t,.068*sin(t*.771)+.108*talk,lean);
 root.rotation.y=(first?PI:0)+.203+.076*sin(i*2.11);
 a.body.rotation.z+=.075*cos(i*4.5)-.043*hear+.021*laugh*sin(15.43*t);
 head.rotation.set(lean+.029+.042*sin(3.172*t)-.161*nod-.51*down+.117*laugh,
   -.097*talk-.046*sin(.771*t)-.068*cos(i*2.11),.089*hear-.049*talk);
 const syllable=max(0,sin(13.741*t)+.328*cos(t*18.37));
 head.talk(.242*talk*syllable+(.293+.095*cos(t*13.17))*laugh,.21*talk+.15*hear,.085*sin(.771*t));
 for(const s of [-1,1]){
   const gesture=s===(pair===2?1:-1)?talk:0;
   const lift=gesture*(.79+.21*cos(5.57*t+.54*sin(1.98*t)));
   const x=s*(.136+.058*gesture+.031*sin(3.62*t)*lift);
   const y=.718+.187*lift+.022*laugh;
   const z=.431-.037*s+.017*cos(i*2.78)-.088*lift;
   hold(s,x/width,y/height,-z/height);
   palm(a,s,-1.477+1.861*lift,-.422+.954*lift)
 }
}
function dine(a,time,motion){
 const {root,i,head,hold,width,height,side}=a;
 const t=motion*time+i*1.317;
 if(a.low)return atTable(a,time*motion,t);
 const beat=(t*(.834+.0384*(i%5))+i*.481)%(13.167+.791*(i%4));
 const chat=moment(beat,.37,5.793,1.092),reach=moment(beat,6.347,11.316,.673);
 const sip=moment(beat,7.134,10.547,1.147);
 const tilt=moment(beat,8.304,9.388,.527);
 const nod=moment(beat,2.7,3.51,.392);
 const turn=side*chat;
 const company=i===10?.286:i===8||i===5?-.158:0;
 sit(a,t,.381*turn+.156*cos(i*2.11)+.044*sin(t*.664),.327-.13*sip+.086*reach-.137*chat+.13*sin(i*11)+.045*sin(t*1.13));
 root.rotation.y=a.yaw+turn*.181+.136*sin(i*3.879)+company;
 a.body.rotation.z+=.084*sin(i*7.769)+.064*turn;
 const talking=chat*max(0,sin(12.118*t)+.454*cos(t*17))*.272;
 head.rotation.set(.108-.217*reach+.379*sip+.294*chat-.18*nod+.039*cos(2.823*t),turn*.649+company+.084*sin(t*.933),.095*turn+.04*sin(.784*t));
 head.talk(talking,.14*chat,.204*turn);
 for(const s of [-1,1]){
   const carry=s===side?chat:0;
   const y=1.117+.079*carry*(.94+.733*cos(5.706*t));
   const z=.506+.028*cos(1.83*t)-.031*s;
   hold(s,s*(.137+.043*carry)/width,y/height,-z/height);
   palm(a,s,-1.493+.869*carry,-.374)
 }
 a.sip?.(reach,sip,tilt)
}
function onGrill(T,company,paint,pan){
 const tool=utensils(servingWare(T,company,paint(7)),pan);
 packMeshGeo(T,tool.geometry);
 const v=new T.Vector3(),q=new T.Quaternion();
 function gripTool(a,s,x,y,z,fromTool){
   v.set(x,y,z);
   if(fromTool)v.applyQuaternion(tool.quaternion).add(tool.position);
   v.sub(a.root.position).applyQuaternion(q.copy(a.root.quaternion).invert()).divide(a.root.scale);
   a.hold(s,v.x,v.y+.026,v.z);
   palm(a,s,-1.267,1.066)
 }
 return (a,t)=>{
   const time=t%(pan?13.614:10.467);
   const check=moment(time,3.57,7.493,1.21);
   const pause=pan?moment(time,8.822,12.762,1.334):moment(time,5.031,7.139,.741);
   const sweep=2.96*t+.69*sin(t*1.247);
   const stir=(.52+.48*check)*(1-pause);
   const tilt=pan?.4*pause:.4*check;
   a.body.rotation.set(-.233-.063*check+.055*pause,.117*sin(t*.69)-.204*stir+.28*tilt,.033*cos(t*1.81));
   a.head.rotation.set(-.484+.029*sin(t*2.317)+tilt,.116*cos(t*.733)+1.76*tilt,-.031*sin(1.894*t));
   a.head.talk(.167*tilt*max(0,sin(t*10.9)),.14*tilt);
   if(pan){
     tool.position.set(.716+.087*stir*sin(sweep),1.093+.018*stir+.042*pause,-7.948+.076*stir*cos(sweep));
     tool.rotation.set(-.587-.151*check+.064*sin(t*3.21),.33+.173*cos(sweep)*stir,.096*sin(sweep),'YXZ');
     gripTool(a,1,.004,.022,.316,true);
     gripTool(a,-1,.537,1.165,-7.641,false)
   }else{
     const lift=.133*check+.015*pause*sin(18.751*t);
     tool.position.set(2.158,1.092+lift,-7.961+.065*check);
     tool.rotation.set(-.26*check,check*.23*sin(3.42*t),.038*sin(12.77*t)*pause);
     for(const s of [-1,1])gripTool(a,s,.147*s,.092,.209,true)
   }
 }
}
function prep(a,t){
 const {i,head,height,hold}=a;
 const prep=cos(t*2.738);
 const call=moment(t%17,4.92,8.64,1.478);
 a.body.rotation.x=-.184+.04*prep;
 a.body.rotation.y=.157*sin(.801*t)+.192*call;
 head.rotation.set(-.315+.315*call+.057*sin(2.6*t),.913*call+.127*cos(.771*t),.04*sin(2.46*t));
 head.talk(.255*call*max(0,cos(t*9.118)),.224*call);
 for(const s of [-1,1]){
   const shake=s>0?prep:sin(t*.852);
   const y=(i===3?1.153:1.184)+.064*shake+.126*call;
   hold(s,s*.133+.082*cos(t*1.204),y/height,-.515+.045*shake);
   palm(a,s,s===-1?-1.231:-1.453,-.589-.379*shake)
 }
}

export function* people(T,root,light,api){
 const company=new T.Group(),original=castMap(T,portraits,fitted.heads),visiting=castMap(T,locals);
 root.add(company);
 const compact=!!(root.parent?.userData?.touchAuto||root.parent?.userData?.lowPower);
 const shared=new Map(),glasses=[];
 function shareMesh(group,key){
   const mesh=group?.children.find(o=>o.isMesh);
   if(!mesh)return;
   const keep=shared.get(key);
   if(keep){
     const old=mesh.geometry;
     mesh.geometry=keep;
     if(old&&old!==keep)old.dispose()
   }else{
     shared.set(key,packMeshGeo(T,mesh.geometry))
   }
 }
 const roles=[
   [seats[3],-6.122,PI],[.53,-7.196,-.119],[2.177,-7.212,.074],[-3.123,-6.231,PI],
   ...seats.flatMap((x,i)=>i===3?[]:[[x,-4.491,0]]),
   ...tables.flatMap(z=>[[4.072,z-.593,PI-.086],[4.325,z+.593,.15]])
 ];
 const team=[];
 for(const [i,[x,z,yaw]] of roles.entries()){
   const [face,skin,hair,top,style,fit,height,width]=cast[i];
   const cookLine=i===1||i===2;
   const sheet=face<8?original:visiting;
   const length=i===5?.145:i===7?.321:i===16&&!compact?.198:0;
   const crown=locks(guestHair(style,skin,sheet.rows),style,length);
   const jean=i===9?0x3d608a:i%3===1?0x253449:0x292526;
   const opts={cast:sheet,face,skin,hair,style:style==='curl'?'crop':style,crown:i?NOOP:crown,fit:i<4&&!cookLine?'apron':fit,hands:true,
     workshirt:cookLine&&!compact,waistcoat:cookLine?tie:null,
     local:46+i,top,trim:i<4?i===3?0x462d25:0x242531:top,slim:width<.933,jean,...i===0&&uniform};
   const actor=cityHero(T,api.reduced,opts);
   const {root:node}=actor;
   if(i===0){node.name='Marisol';actor.service=cook(T,actor,light)}
   else{
     // Replace background diners' 4x-subdivided close faces with base landmark
     // resolution (preserving vertices 0..467, talk, blink and hair crowns),
     // and deduplicate shared lower limbs, forearms/hands and shoes immediately.
     const faceMesh=actor.head.children.find(o=>o.geometry?.attributes.muscle);
     if(faceMesh){
       const oldFace=faceMesh.geometry;
       faceMesh.geometry=packFaceGeo(T,headShape(T,{...opts,crown},false));
       oldFace.dispose()
     }
     shareMesh(actor.pelvis,`p:${jean}`);
     const sKey=skinBucket(skin),kShoe=shoeBucket(top);
     for(const l of actor.limbs){
       shareMesh(l.hip,`h:${l.s}:${jean}`);
       shareMesh(l.knee,`k:${l.s}:${jean}`);
       shareMesh(l.shoe,`s:${l.s}:${kShoe}`);
       shareMesh(l.elbow,`e:${l.s}:${sKey}`);
       shareMesh(l.wrist,`w:${l.s}:${sKey}`);
       shareMesh(l.fingers,`f:${l.s}:${sKey}`)
     }
   }
   node.scale.set(width,height,height);node.position.set(x,0,z);node.rotation.y=yaw;
   if(cookLine){
     cap(T,actor,i);
     actor.grill=onGrill(T,company,light.paint,i===1);
     actor.body.children.find(o=>o.isMesh).material.userData.fabric=1
   }
   // Only the cook and her tray cross the moving pool of light.
   if(i)node.traverse(o=>o.castShadow=false);
   if(i>=4)wardrobe(T,actor,light.paint,i);
   node.traverse(o=>{if(o.isMesh)packMeshGeo(T,o.geometry)});
   if(i>=4&&i<11){
     actor.sip=aguaFresca(T,company,light.paint,actor,i,glasses)
   }
   company.add(node);
   team.push({...actor,i,x,z,yaw,height,width,hold:grip(T,actor),low:i>10,side:i===6||i===8||i===10?1:-1});
   if(i%2)yield
 }
 light.cast(company,tables);
 let away=0,smile=0,tilt=0,listen=0,watch=0,staff=0;
 function move(dt,time,camera,slide,reaching,order,progress){
   const motion=api.reduced?0:1;
   for(const a of team){
     const t=time*motion+1.256*a.i;
     a.update(dt,t,0);
     if(a.i>=4){dine(a,time,motion);continue}
     if(a.grill){a.grill(a,t);continue}
     if(a.i){prep(a,t);continue}
     const {head,body,root:node,height,width,service}=a;
     const delta=camera.x-a.x;
     const turn=atan2(delta,max(.1,camera.z-a.z));
     const look=api.speaker==='Marisol';
     const lit=look?api.mouth('Marisol'):0;
     const yes=look?max(0,api.spokenTime('Marisol')):0;
     const greet=look?moment(yes,.016,1.286,.526):0;
     const damp=1-exp(-dt*6.9);
     away+=(min(1,hypot(delta,camera.z-a.z)*.29)*(look||order?0:1)-away)*damp;
     smile+=(lit-smile)*(1-exp(-dt*29));
     tilt+=((away*.264-.119+.316*reaching+.196*slide)-tilt)*damp;
     listen+=(turn*(1-away)-listen)*damp;
     watch+=((order&&!look&&!slide?.334:0)-watch)*damp;
     const step=.014*sin(t*1.81)-.057*reaching+.021*away;
     staff+=((order?1-away:0)-staff)*damp;
     body.position.x+=.094*slide-.027*staff;
     body.position.z-=.039*staff;
     body.position.y-=.026*reaching;
     body.rotation.set(-.086-.426*reaching-.135*slide-.048*staff+.009*sin(t*1.835),.256*listen-.395*away-.438*slide+.055*cos(t*.797)+.121*staff,step);
     head.rotation.set(-tilt-watch+smile*.063-.079*greet,listen*.627-.591*away-.371*slide-.109*staff+.028*cos(t*.86),-.096*greet-.017*sin(t*2.16));
     const glance=.26*listen-.59*slide+.107*sin(t*1.906);
     service.express(dt,api.spokenLine,look?yes:-1,smile,.054+.112*greet+.081*smile,glance,.35*greet+.135*look);
     node.position.z=a.z+.193*reaching+.123*slide;
     node.rotation.y=PI+listen*.226;
     // Rest the left palm on the counter. The right hand comes up from
     // the prep side, touches the rim, then draws back over the pass.
     service.palm(-1,(-.308-.012*reaching)/width,(1.104+.014*away+.015*greet)/height,
       (node.position.z+5.651)/height,-1.498,.053);
     const carry=progress>0?smooth((.931-progress)/.121):slide;
     const plate=light.served;
     const clear=progress>0?smooth((progress-.687)/.101):1;
     const dx=progress>0?node.position.x-plate.x+.133+.071*clear:.54;
     const dy=progress>0?plate.y-.033+.063*clear:1.107;
     const dz=progress>0?node.position.z-plate.z+.128:-.371;
     service.palm(1,((.267+.071*away)*(1-carry)+dx*carry)/width,
       (1.106+(.065*greet+.016*away)*(1-carry)+(dy-1.106)*carry+.039*sin(carry*PI))/height,
       -.384*(1-carry)+dz*carry/height,1.519-1.179*carry,.053-.18*carry,carry)
   }
   light.track(time,team[0].root.position.x)
 }
 return move
}
