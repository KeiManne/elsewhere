import {gymMark} from './gymMark.js';
import {figure} from './cityHero.js';
import {castMap} from './portFaces.js';
import mat from './surfaces/volga.webp';
import portraits from './volgaHeads.json' with {type:'json'};

const {sin,cos,PI,max,min,sqrt}=Math,turn=2*PI;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x));
function ease(a,b,p){const x=clamp((p-a)/(b-a));return x*x*(3-2*x)}

// Share the same portrait texture with everyone in the gym. On Ocean
// Drive only the chase needs it, so leave the street arrival alone.
export function gymCast(T){return castMap(T,mat,portraits.heads)}

function printing(T,body,phil){
 const c=document.createElement('canvas');c.width=1024;c.height=192;
 const ctx=c.getContext('2d'),ink=phil?'#141c32':'#104f8d';
 gymMark(ctx,16,18,992,ink);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const cotton=new T.MeshStandardMaterial({map,alphaTest:.29,roughness:.92});
 for(const side of phil?[-1]:[-1,1]){
   const geometry=new T.PlaneGeometry(1,1,20,3),p=geometry.attributes.position;
   const width=phil?.138:(side<0?.354:.297)*.9;
   for(let i=0;i<p.count;i++){
     const x=p.getX(i)*width*side,y=(phil?.072:.431)+p.getY(i)*width*c.height/c.width;
     const z=(phil?.13-(y-.072)*.31:.159)*sqrt(1-(x/(phil?.17:.226))**2);
     p.setXYZ(i,x,y,side*z-.009)
   }
   geometry.computeVertexNormals();body.add(new T.Mesh(geometry,cotton))
 }
}

// The coach's silhouette comes from the ringside photo. Build one
// continuous surface from the waistband through the clavicles to the jaw.
function coach(rig){
 const {batches,body,skin,cut}=rig;
 const {abs,exp}=Math;
 const sections=[
   [.751,.062,.065,.004],[.698,.063,.068,.006],[.643,.065,.069,.007],
   [.61,.08,.08,.004],[.581,.14,.09,.003],[.554,.19,.103,.003],
   [.523,.222,.12,.003],[.468,.227,.124,.002],[.426,.213,.121,.001],
   [.388,.196,.12,.002],[.344,.191,.117,.002],[.288,.171,.113,.004],
   [.235,.154,.107,.004],[.174,.144,.11,.005],[.103,.146,.109,.004],[.05,.157,.103,.006]
 ];
 const {p,c}=batches.get(body),start=p.length;
 const rings=[];
 for(let i=1;i<sections.length;i++){
   const a=sections[i-1],b=sections[i],n=Math.ceil((a[0]-b[0])/.007);
   for(let j=0;j<n;j++)rings.push(a.map((v,k)=>mix(v,b[k],j/n)))
 }
 rings.push(sections.at(-1));
 const n=84;
 cut(body,skin,rings,0,n);
 const curve=x=>exp(-x*x);
 for(let k=start;k<p.length;k+=3){
   const x=abs(p[k]),y=p[k+1],a=turn*((k-start)/3%n)/n;
   const front=max(0,-cos(a)),back=max(0,cos(a)),centre=curve(x/.014);
   const muscle=curve((x-.104)/.092)*curve((y-.465+.007*cos(17*x))/.077)*(1-.58*centre);
   const ribs=curve((x-.137)/.041)*curve((y-.35)/.073);
   const bone=curve((y-.54-.205*x+.003*sin(39*x))/.011)*curve((x-.091)/.107);
   const throat=curve((x-.018-(y-.566)*.32)/.013)*curve((y-.626)/.053);
   const stomach=curve((x-.039)/.043)*curve((y-.265)/.112);
   const tendon=curve((x-.109-.226*(y-.266))/.013)*curve((y-.259)/.092);
   const pit=curve((y-.147)/.008)*curve(x/.008);
   const nipple=curve((x-.117)/.009)*curve((y-.425)/.0085);
   const line=curve((y-.402+.011*cos(26*x))/.012)*curve((x-.099)/.089);
   const fold=sin(y*84-9*x);
   p[k+2]-=front*(.041*muscle-.004*line+.007*bone+.005*throat+
     (.013+.0035*fold)*stomach+.003*ribs*sin(129*y-49*x)-.005*tendon-.005*pit+.0023*nipple);
   p[k+2]+=back*curve((y-.435)/.118)*(.022*curve((x-.108)/.087)-.009*centre);
   const shade=.99-.29*ease(.57,.686,y)-.075*back+front*(.065*muscle-.137*line+
     .055*bone-.08*centre-.072*tendon+.047*fold*stomach-.43*pit);
   for(let j=0;j<3;j++)c[k+j]*=shade*(1-nipple*(j?.64:.48))
 }
}

// Sweep one surface over each bare limb. Carry the cross-section
// around the bend so a turning wrist can't open a seam at the elbow.
function skinLimb(T,rig,limb,arm){
 const {s}=limb;
 const joint=arm?limb.arm:limb.hip,bend=arm?limb.fore:limb.leg;
 const hinge=arm?.313:.447,fillet=arm?.054:.066;
 const profile=arm?[
   [-.103,.054,.059],[-.082,.066,.072],[-.046,.074,.08],[-.025,.08,.081],
   [0,.087,.08],[.025,.087,.079],[.052,.081,.073],[.092,.071,.068],
   [.131,.061,.065],[.163,.062,.069],[.196,.063,.068],[.236,.056,.06],
   [.268,.05,.051],[.287,.048,.049],[.302,.047,.047],[.317,.048,.046],
   [.334,.05,.048],[.352,.053,.052],[.382,.056,.054],[.409,.052,.05],
   [.45,.046,.044],[.477,.04,.04],[.516,.036,.034]
 ]:[
   [.146,.091,.093],[.218,.107,.108],[.278,.093,.099],[.322,.083,.089],
   [.368,.074,.081],[.402,.065,.075],[.428,.063,.069],[.449,.061,.064],
   [.47,.06,.063],[.491,.057,.06],[.53,.059,.062],[.593,.064,.071],
   [.641,.06,.07],[.69,.051,.059],[.766,.039,.047],[.815,.031,.039],
   [.863,.034,.039],[.89,.036,.042]
 ];
 const n=20,layer=rig.joint(rig.root);
 rig.cut(layer,rig.skin,profile.map(([d,r,w])=>[-d,r,w]),0,n);
 const V=()=>new T.Vector3();
 const tangent=V(),last=V(),up=V(),depth=V(),entry=V(),upper=V(),lower=V(),centre=V();
 const tr=new T.Quaternion();
 const rings=Array.from({length:n},(_,i)=>[sin(turn*i/n),cos(turn*i/n)]);
 return ()=>{
   const g=layer.children[0].geometry,attr=g.attributes.position;
   entry.set(s,0,0).applyQuaternion(rig.body.quaternion);
   upper.subVectors(bend.position,joint.position).normalize();
   lower.set(0,-1,0).applyQuaternion(bend.quaternion);
   if(arm)up.set(0,1,0).applyQuaternion(rig.body.quaternion);
   else up.set(s,0,0).addScaledVector(upper,-upper.x*s).normalize();
   last.copy(arm?entry:upper);
   let j=0;
   for(const [d,r,w] of profile){
     // One quadratic round at the shoulder and one at the elbow or knee.
     const cap=arm&&d<.095,m=cap?.086:fillet,h=cap?d:d-hinge;
     const a=cap?entry:upper,b=cap?upper:lower,v=clamp(.5+.5*h/m);
     centre.copy(cap?joint.position:bend.position)
       .addScaledVector(a,h< -m?h:-m*(1-v)**2)
       .addScaledVector(b,h>m?h:m*v*v);
     tangent.lerpVectors(a,b,v).normalize();
     up.applyQuaternion(tr.setFromUnitVectors(last,tangent));
     depth.crossVectors(tangent,up);
     last.copy(tangent);
     for(const [y,z] of rings){
       attr.setXYZ(j++,centre.x+r*y*up.x+w*z*depth.x,
         centre.y+r*y*up.y+w*z*depth.y,centre.z+r*y*up.z+w*z*depth.z)
     }
   }
   attr.needsUpdate=true;
   g.computeVertexNormals();
   if(!g.boundingSphere)g.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.65)
 }
}

export function fighter(T,phil=false,reduced=false,cast=phil?gymCast(T):null){
 const guest=phil?{skin:0xc28e6d,hair:0x251914,style:'bald',local:'phil',face:10,cast}:null;
 const rig=figure(T,guest,true);
 const {root,pelvis,body,head,eyes,skin,batches,cut,oval,box,joint,finish}=rig;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const navy=0x0f3f70,blue=0x175899,black=0x11151c,white=0xeeeeed;
 const top=white,trim=navy,pad=phil?0x1e2028:0xe0362e,edge=phil?0x0c0e14:0x992223;
 const chest=.226,depth=.152,shoulder=phil?.202:.212,waist=.183;
 if(phil)head.scale.set(.828,.848,.855);
 // Wrinkles pull diagonally towards the seams. Work in each joint's
 // own coordinates so the tension in the jersey follows the torso.
 function jersey(node,dye,rows,fold,n=32){
   const {p,c}=batches.get(node),base=p.length;
   const rings=[rows[0]];
   for(let i=1;i<rows.length;i++){
     const a=rows[i-1],b=rows[i],count=Math.ceil((a[0]-b[0])/.012);
     for(let k=1;k<count;k++)rings.push([0,1,2,3].map(j=>mix(a[j]||0,b[j]||0,k/count)));
     rings.push(b)
   }
   cut(node,dye,rings,0,n);
   for(let i=base;i<p.length;i+=3){
     const y=p[i+1],a=turn*((i-base)/3%n)/n;
     const along=sin(a*4.1+11*y)+.61*sin(a*9-5*y);
     const pull=sin(81*y+2.67*sin(3*a-3*y)+.63*along);
     const crease=sin(166*y-4*sin(2*a+1.34*y));
     const loose=node!==body?.81:ease(.074,.163,y)*(1-.73*ease(.22,.39,y));
     const wr=(.53*along+pull+.45*crease)*loose;
     p[i]*=1+fold*wr;p[i+2]*=1+fold*wr;
     const shade=1-.18*loose+.114*wr;
     for(let j=0;j<3;j++)c[i+j]*=shade
   }
 }
 if(phil){
   coach(rig);
   // White elastic, indigo satin and a woven club patch on the belt.
   jersey(pelvis,black,[[.021,.161,.126],[.012,.169,.131],[-.034,.193,.146],[-.091,.196,.145],[-.13,.151,.078],[-.144,.004,.003]],.029);
   cut(pelvis,white,[[.115,.144,.108],[.113,.16,.119],[.104,.162,.12],[.097,.163,.12,0,0,0xd6d4d7],
     [.089,.164,.122],[.04,.178,.139],[.034,.178,.139,0,0,0xc5c4c9],[.028,.182,.145],[.017,.181,.143],[.014,.168,.133]],.005,56);
   printing(T,pelvis,true)
 }else{
   cut(body,skin,[[.715,.077,.077],[.659,.076,.075],[.604,.089,.087],[.537,.168,.118]]);
   jersey(body,top,[[.62,.084,.09],[.59,shoulder*.765,.114],[.54,shoulder*1.09,depth*.87],[.471,chest,depth,-.009],[.385,chest,depth,-.009],[.309,chest*.948,depth*.9],[.243,waist*1.018,.15],[.195,waist,.14],[.166,waist*1.01,.148],[.159,waist*.997,.14],[.136,waist,.14],[.116,waist*1.031,.144],[.106,waist*.97,.135],[.094,waist,.137],[.079,waist*.99,.129],[.046,waist*.886,.108],[.026,waist*.807,.105],[.024,.001,.001 ]],.026,56);
   cut(body,trim,[[.625,.082,.091],[.618,.103,.097],[.613,.114,.1]],.004);
   cut(pelvis,black,[[.088,waist*.795,.119],[.078,waist*1.116,.164],[.042,waist*1.105,.165],[-.057,waist*1.115,.15],[-.113,waist,.132],[-.154,.156,.084],[-.159,.002,.001]],.012);
   cut(pelvis,0x303845,[[.038,waist*1.12,.168],[.022,waist*1.12,.168],[.015,waist*1.12,.168,0,0,white],[.008,waist*1.12,.168,0,0,white],[.003,waist*1.12,.168],[-.021,waist*1.126,.167]]);
   box(pelvis,trim,0,.005,-.169,.104,.059,.008);
   for(const y of [-.005,.014])oval(pelvis,white,0,y,-.176,.014,.012,.003);
   printing(T,body,false)
 }
 const limbs=[-1,1].map(s=>{
   const arm=joint(root),fore=joint(root),hip=joint(root),leg=joint(root),foot=joint(root);
   if(phil){
     // The tape is wound obliquely. Shade its edges under the turn above.
     cut(fore,white,[[-.137,.048,.048],[-.148,.052,.052],[-.197,.05,.052],[-.245,.052,.053],[-.267,.076,.072]],.007,26);
     for(let i=0;i<6;i++){
       const y=-.142-i*.018;
       cut(fore,0xd7d3c7,[[y,.053,.054],[y-.002,.054,.055],[y-.005,.054,.055,0,0,white]],.006,26);
       for(let j=0;j<9;j++){
         const a=(j+i*.43)*turn/9;
         box(fore,0x615d58,.054*sin(a),y-.008,.055*cos(a),.005,.012,.002,s*.46,0,a)
       }
     }
   }else{
     cut(arm,skin,[[.022,.056,.056],[-.079,.084,.081],[-.16,.076,.084],[-.206,.078,.079],[-.272,.059,.065],[-.326,.059,.062],[-.35,.025,.031]],.004,18);
     jersey(arm,top,[[.065,.006,.004],[.055,.055,.052],[.018,.086,.081],[-.034,.091,.098],[-.132,.086,.094],[-.166,.091,.092]],.013);
     cut(arm,trim,[[-.134,.092,.099],[-.142,.093,.098],[-.146,.093,.098,0,0,blue],[-.166,.093,.096,0,0,blue],[-.168,.079,.085]]);
     oval(arm,skin,0,-.306,.006,.068,.073,.067);
     oval(fore,skin,0,.002,.002,.066,.066,.064);
     cut(fore,skin,[[.044,.035,.041],[.01,.063,.059],[-.054,.067,.069],[-.102,.069,.066],[-.171,.057,.054],[-.253,.047,.046]]);
     // Rolled cuffs, contrasting tape and a rounded thumb on the gloves.
     cut(fore,white,[[-.151,.063,.061],[-.205,.061,.059]]);
     cut(fore,edge,[[-.174,.063,.063],[-.18,.084,.082],[-.192,.086,.083],[-.197,.086,.083,0,0,white],[-.203,.086,.083,0,0,white],[-.21,.086,.083],[-.255,.085,.081],[-.261,.078,.076]]);
   }
   // The glove has a wide padded back and a thinner stitched palm.
   cut(fore,pad,[[-.238,.059,.062],[-.27,.089,.085],[-.309,.103,.097],
     [-.367,.108,.104,-.006],[-.411,.101,.087,-.01],[-.447,.079,.061,-.013],
     [-.462,.044,.03,-.014],[-.465,.001,.001,-.014]],.008,26);
   for(const y of phil?[-.268]:[-.186,-.246])cut(fore,edge,[[y,.087,.085],[y-.004,.088,.085],[y-.007,.087,.085,0,0,pad]],0,26);
   // Piping and little puckers where the thumb is bound to the mitt.
   cut(fore,edge,[[-.363,.108,.104,-.006],[-.366,.111,.107,-.006],[-.369,.109,.105,-.006]],0,42);
   cut(fore,edge,[[-.27,.089,.085],[-.277,.096,.09],[-.282,.096,.09]]);
   for(let k=0;k<36;k++){
     const a=k*turn/36;
     box(fore,phil?0xb6b4b0:0xf08a79,.109*sin(a),-.36,.105*cos(a)-.006,.011,.002,.0026,0,0,a)
   }
   oval(fore,pad,-s*.075,-.311,-.033,.057,.086,.063,.27*s);
   for(let i=-1;i<=1;i++)oval(fore,edge,-s*.119,-.311+.012*i,-.033,.018,.0028,.028,.222*s);
   oval(fore,edge,0,-.29,.081,.082,.067,.032);
   if(!phil)box(fore,white,s*.085,-.223,0,.005,.026,.058);
   if(phil){
     jersey(hip,0x1b1d28,[[-.014,.076,.104],[-.048,.11,.127],[-.124,.118,.131],[-.194,.115,.128]],.031);
     jersey(hip,white,[[-.181,.117,.131],[-.19,.119,.132],[-.263,.119,.132],[-.285,.121,.134],[-.291,.107,.129,0,0,0xb8b5b4]],.022);
     box(hip,white,s*.115,-.122,0,.009,.153,.029,s*.046)
   }else{
     cut(hip,skin,[[.038,.071,.067],[-.124,.11,.115],[-.232,.108,.112],[-.315,.091,.091],[-.412,.068,.076],[-.473,.06,.061],[-.487,.023,.021]],.008,18);
     jersey(hip,black,[[.018,.085,.098],[-.062,.122,.139],[-.16,.127,.137],[-.247,.129,.132],[-.258,.126,.132,0,0,trim],[-.271,.126,.133,0,0,trim],[-.272,.122,.13]],.013);
     for(const z of [-.021,.013])box(hip,white,s*.124,-.161,z,.012,.193,.011);
   }
   if(!phil){
     oval(leg,skin,0,0,-.014,.071,.073,.069);
     cut(leg,skin,[[.059,.023,.033],[.011,.068,.072],[-.055,.064,.069],[-.141,.077,.081,.018],[-.211,.066,.071,.016],[-.352,.041,.045],[-.432,.039,.042]]);
     cut(leg,black,[[-.047,.075,.081],[-.098,.08,.09],[-.145,.084,.092,.012],[-.207,.081,.081,.009],[-.33,.058,.062],[-.383,.054,.057]]);
     cut(leg,white,[[-.043,.022,.031,-.066],[-.063,.067,.049,-.062],[-.168,.074,.047,-.058],[-.282,.052,.04,-.056],[-.393,.045,.037,-.051],[-.414,.013,.027,-.042]]);
     for(let j=0;j<2;j++)box(leg,navy,0,-.102-.03*j,-.109+.002*j,.066,.014,.006,s*.34);
   }
   cut(foot,skin,[[.046,.046,.044],[.014,.054,.057],[-.026,.063,.098,-.042],[-.048,.069,.139,-.073],[-.072,.065,.141,-.074],[-.079,.06,.125,-.071],[-.08,.001,.001]],0,18);
   if(!phil){
     oval(foot,white,0,.002,-.074,.07,.047,.112,0,-.24);
     oval(foot,black,0,-.015,-.128,.069,.031,.057,0,-.24);
   }
   for(let j=0;j<5;j++)oval(foot,skin,(j-2)*s*.026,-.056,-.206+j*.005,.016,.023,.034-j*.002);
   return {s,arm,fore,hip,leg,foot}
 });
 const skinAt=phil?limbs.flatMap(l=>[skinLimb(T,rig,l,true),skinLimb(T,rig,l,false)]):[];
 const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:phil?.39:.46});
 gloss.userData.leather=true;
 finish(node=>limbs.some(l=>l.fore===node||!phil&&l.leg===node)&&gloss);
 // The street has its own shadows. On the mat, one draw covers the stance,
 // the two soles and the shoulders as the character reaches the canvas.
 const stamp=document.createElement('canvas');stamp.width=stamp.height=64;
 const ink=stamp.getContext('2d'),fade=ink.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.4,'#ffffff8c');fade.addColorStop(1,'#ffffff00');
 ink.fillStyle=fade;ink.fillRect(0,0,64,64);
 const shade=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false,opacity:.69,color:0x030511
 }),4);
 root.add(shade);shade.frustumCulled=false;
 const mark=new T.Object3D();mark.rotation.set(-PI/2,0,0,'YXZ');
 function shadow(x,z,w,h,yaw=0){
   mark.position.set(x,.012,z);mark.rotation.y=yaw;mark.scale.set(w,h,1);mark.updateMatrix();
   shade.setMatrixAt(shade.count++,mark.matrix)
 }
 // A common two-link solver keeps the shoes on the canvas and each glove
 // on its animation path. All targets are in the fighter's local frame.
 const direction=V(),bend=V(),end=V(),axis=V(),across=V(),front=V(),frame=new T.Matrix4();
 // Keep the seams facing outwards, including when an arm passes vertical.
 function orient(part,next){
   axis.subVectors(part.position,next).normalize();
   front.set(0,-axis.z,axis.y).normalize();
   across.crossVectors(axis,front);
   part.quaternion.setFromRotationMatrix(frame.makeBasis(across,axis,front))
 }
 function solve(a,b,target,length,reach,x,y,z){
   direction.subVectors(target,a.position);
   const distance=max(.025,min(length+reach-.0001,direction.length()));
   direction.normalize();end.copy(a.position).addScaledVector(direction,distance);
   const along=(distance*distance+length*length-reach*reach)/(2*distance);
   bend.set(x,y,z);bend.addScaledVector(direction,-bend.dot(direction)).normalize();
   b.position.copy(a.position).addScaledVector(direction,along).addScaledVector(bend,sqrt(max(0,length*length-along*along)));
   orient(a,b.position);orient(b,end)
 }
 const hand=V(),sole=V();
 function pose(action='idle',progress=0,time=0,speed=0,jump=0,gait=null){
   root.userData.seated=false;
   const t=time,p=clamp(progress),rest=gait?.ropes||0;
   const pulse=(start,peak,hold,finish)=>ease(start,peak,p)*(1-ease(hold,finish,p));
   const punch=action==='punch'?pulse(.14,.45,.486,.88):0;
   const wind=action==='punch'?pulse(0,.13,.135,.31):0;
   const lifted=action==='kick'?pulse(0,.29,.63,.96):0;
   const kick=action==='kick'?pulse(.235,.45,.49,.723):0;
   const guard=action==='block'?1:0;
   const flinch=action==='hit'?pulse(0,.24,.32,1):0;
   const fall=action==='down'?ease(.06,.812,p):0;
   const flat=action==='down'?ease(.49,.808,p):0;
   const bounce=action==='down'&&!reduced?pulse(.763,.858,.863,.99):0;
   const grab=action==='grab'?pulse(.04,.45,.51,.88):0;
   const pull=action==='grab'?pulse(.48,.754,.805,1):0;
   const win=action==='win'?ease(0,.43,p):0;
   const chase=action==='run',moving=chase||action==='walk'||guard&&Math.abs(speed)>.1;
   const stepRate=gait?.rate??(chase?2.08:1.54),cycleTime=gait?.cycle??t*stepRate;
   const phase=turn*cycleTime,step=moving?sin(phase):0;
   const quiet=reduced?0:1-fall,breath=quiet*sin(3.07*t+(phil?.85:0));
   const spring=quiet*(1-rest)*(moving?.026*cos(phase*2):.009*sin(7.64*t));
   const sway=quiet*.014*sin(4.7*t);
   const lift=win*quiet*max(0,sin(11*t));
   // In a planted phase, move the local ankle backwards at world speed.
   // A sprint shortens the contact time, keeping the stride in reach.
   const velocity=speed||(chase?5.15:1.48);
   const stance=chase?max(.22,min(.411,1.63/Math.abs(velocity))):.504;
   const stride=moving?Math.sign(velocity)*min(chase?.418:.296,Math.abs(velocity)*stance/(2*stepRate)):0;
   const sideStep=clamp(stride/.25)*.137*(gait?.side??0),forward=stride*(gait?.forward??1);
   // Fit the glove or the toes to the near face of the swinging bag.
   // The thumb and the ball of the foot extend beyond the joint targets.
   const depth=gait?.depth,punchDepth=depth==null?1.088:max(.41,min(1.23,depth-.118));
   const kickDepth=depth==null?1.111:max(.39,min(1.17,depth-.211));
   let x=sway*(1-.86*rest)-.048*flinch+.04*punch+.085*lifted+.04*step;
   let y=.866+.007*breath+spring-.043*guard-.037*wind+.032*punch+.041*lifted-.091*grab+.086*lift+.042*win;
   let z=-.026-(.132+max(0,punchDepth-1.088))*punch+.032*wind-.074*lifted-.089*kick+.092*flinch-.162*grab+.074*pull;
   x=mix(x,-.031,fall);y=mix(y,phil?.182:.162,fall)+.047*bounce;z=mix(z,.302,fall);
   x=mix(x,.022,rest);y=mix(y,.925+.003*breath,rest);z=mix(z,-.036,rest);
   const yaw=(1-rest)*(chase?-.297*step:.324-.096*wind+.25*punch-.742*lifted-.127*kick+.186*flinch-.176*grab-.452*pull-.22*win+.042*breath)*(1-fall);
   const tilt=.226*rest+mix((chase?-.27:-.128)-.144*guard-.156*punch+.266*lifted+.293*flinch-.392*grab+.243*pull+.119*win,1.53,fall)-.136*bounce;
   const roll=.048*step-(.052-.045*rest)*breath+.184*flinch+.139*lifted-.079*grab+.119*win*sin(t*6)*quiet;
   // Cap the height by the supporting leg's reach before posing the torso.
   for(const l of limbs){
     const s=l.s,cycle=(cycleTime+(s<0?.5:0)+stance*.5)%1;
     const flight=clamp((cycle-stance)/(1-stance));
     const advance=cycle<stance?2*cycle/stance-1:cos(PI*flight);
     const air=moving?sin(PI*flight)*(1+.268*cos(PI*flight)):0;
     const high=s===-1?lifted:0,snap=s===-1?kick:0;
     const toe=high*.16+snap*.11-air*(chase?.627:.212)+flat*1.109-jump*(.266-.117*s);
     const slide=chase?0:mix(-s*.193,-.12+.067*s,rest);
     const dx=mix(s*(chase?.115:.187-.068*rest)-advance*sideStep-.132*high+.058*snap+.062*flinch*s,s*.255,fall);
     const dz=mix(slide+advance*forward*(1-jump)-.137*jump*s-.125*punch*(s>0)-.43*high-(kickDepth-.237)*snap,-.418-s*.047,fall);
     const dy=.08*cos(toe)+max(-.241*sin(toe),.069*sin(toe))+air*(chase?.22:.081)+.64*high+.33*snap+.172*lift+jump*(.184+.067*s)+(s===1?.194*fall*(1-flat):0);
     l.foot.position.set(dx,dy,dz);l.foot.rotation.set(toe,-.138*s+.184*lifted,0);
     const radius=.883;
     if(!fall&&!high)y=min(y,dy+sqrt(max(.25,radius*radius-(dx-x-s*.104)**2-(dz-z)**2)))
   }
   shade.visible=true;shade.count=0;
   shadow(x,z,1.465,1.323+.42*fall);
   for(const {foot} of limbs){
     const point=foot.position,contact=clamp(1.28-point.y*3.5);
     if(contact>0)shadow(point.x,point.z-.076*contact,.40*contact,.618*contact,foot.rotation.y)
   }
   if(flat)shadow(x,z+.526,1.008*flat,1.345*flat);
   shade.instanceMatrix.needsUpdate=true;
   pelvis.position.set(x,y,z);pelvis.rotation.set(.122*fall,.39*yaw,.13*roll);
   body.position.copy(pelvis.position);body.rotation.set(tilt,yaw,roll,'YXZ');
   head.position.set(0,(phil?.683:.627)+.003*breath,-.021);
   head.rotation.set(-tilt*.61-.053-.154*guard+.195*flinch+.135*win+.876*flat,-yaw*.945+.041*breath+.268*flinch+.52*flat,-roll*.52+.112*win*quiet*sin(t*4));
   eyes.scale.y=1-.97*max(flat,reduced?0:clamp((sin(2.41*t+(phil?0:2))-.986)*79));
   for(const {arm,fore,hip,leg,foot,s} of limbs){
     hip.position.set(x+s*.104,y,z);
     sole.copy(foot.position);
     solve(hip,leg,sole,.447,.439,s*.206,s===-1?lifted:0,-1);
     foot.position.copy(end);
     arm.position.set(s*shoulder,.509,0).applyQuaternion(body.quaternion).add(body.position);
     if(chase){
       const swing=s*step;
       arm.rotation.set(-.145+.938*swing,.105*s,s*.142,'YXZ');
       fore.position.set(0,-.313,0).applyQuaternion(arm.quaternion).add(arm.position);
       fore.rotation.set(arm.rotation.x+1.457-.139*swing,.238*s,s*.06,'YXZ');
       continue
     }
     const lead=s===1,reach=lead?punch:0,raise=win*(lead?1:.86);
     let gx=s*(.154+.028*breath+.064*wind+.046*lifted+.148*flinch)-.111*reach;
     let gy=y+.552+.022*s+.025*breath-.023*wind+.008*reach-.147*flinch-.078*lifted;
     let gz=-.39-.094*s-(punchDepth-.484)*reach-(lead?0:.066*punch)+.044*wind+.262*flinch-lifted*(lead?.044:.243);
     if(guard){gx=x+s*.118-.056;gy=y+.695;gz=-.537-.019*s}
     if(moving){gy-=.083;gz+=.063*s*step}
     gx=mix(gx,s*.217,grab);gy=mix(gy,1.191+.058*s,grab);gz=mix(gz,-1.042+.091*s,grab);
     gx+=.203*pull;gy-=.102*pull;gz+=.062*pull;
     gx=mix(gx,s*(.327+.183*quiet*sin(t*6)),raise);
     gy=mix(gy,y+1.137-.082*s*quiet*cos(t*6),raise);gz=mix(gz,-.084,win);
     // At rest each glove sits just above the top cord. Release
     // upwards before bringing the wrists into the guard.
     if(rest){
       gx=mix(gx,.022+s*.72,rest);
       gy=mix(gy,1.275+.002*s,rest)+.076*sin(rest*PI);
       gz=mix(gz,.217,rest)
     }
     hand.set(mix(gx,.516*s,fall),mix(gy,.128,fall),mix(gz,.458+s*.105,fall));
     solve(arm,fore,hand,.313,.342,s*(.45+.52*fall-.38*rest),-1+1.16*fall,.235+.242*fall+.417*rest)
   }
   for(const update of skinAt)update()
 }
 // Pose an animated prop with both gloves, using its actual handle centres.
 // Targets are in this fighter's local frame and follow the pad as it turns.
 function hold(grips,weight,twist,crouch){
   body.position.y-=crouch;pelvis.position.y-=crouch;
   body.rotation.y+=twist;body.rotation.x-=crouch*1.2;
   pelvis.rotation.y+=twist*.32;head.rotation.y-=twist*.8;
   for(const {s,arm,fore,hip,leg,foot} of limbs){
     hip.position.y-=crouch;
     solve(hip,leg,foot.position,.447,.439,s*.206,0,-1);
     hand.set(0,-.342,0).applyQuaternion(fore.quaternion).add(fore.position).lerp(grips[s<0?0:1],weight);
     arm.position.set(s*shoulder,.509,0).applyQuaternion(body.quaternion).add(body.position);
     solve(arm,fore,hand,.313,.342,s*.53,-1,.29)
   }
   for(const update of skinAt)update()
 }
 // Door and seat poses use vehicle-local dimensions from carDoor.seated.
 // Solve the knees again as the driver crosses the sill on either side.
 function seat(f=1,turn=0,open=0,side=-1){
   const m=clamp(f),door=clamp(open),over=sin(PI*m);
   root.userData.footfall=false;root.userData.seated=m>.72;shade.visible=false;
   const y=mix(.868,.47,m);
   body.position.set(side*.054*door,y,-.024*door);pelvis.position.copy(body.position);
   pelvis.rotation.set(0,-side*.364*door,0);
   body.rotation.set(mix(-.136-.37*door,.084,m),-side*.27*door,-.222*side*door,'YXZ');
   head.rotation.set(-.036,m*(-turn*.186-side*.47*door),0);
   for(const {arm,fore,hip,leg,foot,s} of limbs){
     hip.position.set(body.position.x+s*.104,y,body.position.z);
     const lead=s===side?1:0,step=lead?ease(.201,.827,m):ease(0,.712,m);
     const sill=sin(PI*step),floor=.39+.87*(1-root.scale.y);
     sole.set(s*mix(.187,.116,step)+side*.103*over,
       mix(.08,floor,step)+.147*sill,mix(-s*.193,-.768,step)-.038*sill);
     solve(hip,leg,sole,.447,.439,s*.22,m,-1);
     foot.position.copy(end);foot.rotation.set(step*.33,-s*.108,0);
     arm.position.set(s*shoulder,.509,0).applyQuaternion(body.quaternion).add(body.position);
     const reach=door*lead;
     hand.set(mix(s*.184,s*.168,m)+side*.304*reach*m,
       mix(.906+.026*s,.886+.088*s*turn,m),mix(-.34-.412*reach,-.461,m)+.224*reach*m);
     solve(arm,fore,hand,.313,.342,.41*s,-1,.19)
   }
   for(const update of skinAt)update()
 }
 let previousStep=-1;
 function update(dt,t,speed=0,altitude=0){
   const action=speed>3.84?'run':speed>.18?'walk':'idle';
   pose(action,0,t,speed,ease(0,.4,altitude));
   const step=Math.floor(t*(action==='run'?4.16:3.08));
   root.userData.footfall=action!=='idle'&&altitude<=.001&&previousStep!==step;
   previousStep=step;
   // Outside, the street renderer batches every pedestrian's contact.
   shade.visible=false
 }
 pose();
 return {root,head,hold,pose,seat,update,feet:limbs.map(l=>l.foot)}
}
