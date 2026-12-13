import {gymMark} from './gymMark.js';
import {figure} from './cityHero.js';

const {sin,cos,PI,max,min,sqrt}=Math,turn=2*PI;
const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x));
function ease(a,b,p){const x=clamp((p-a)/(b-a));return x*x*(3-2*x)}

function printing(T,body,phil){
 const c=document.createElement('canvas');c.width=1024;c.height=192;
 const ctx=c.getContext('2d'),ink=phil?'#eeeeed':'#104f8d';
 gymMark(ctx,16,18,992,ink);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const cotton=new T.MeshStandardMaterial({map,alphaTest:.29,roughness:.92});
 for(const side of [-1,1]){
   const geometry=new T.PlaneGeometry(1,1,20,3),p=geometry.attributes.position;
   const width=(side<0?.354:.297)*(phil?1:.9);
   for(let i=0;i<p.count;i++){
     const x=p.getX(i)*width*side,y=.431+p.getY(i)*width*c.height/c.width;
     const z=(phil?.184:.159)*sqrt(1-(x/(phil?.259:.226))**2);
     p.setXYZ(i,x,y,side*z-.009)
   }
   geometry.computeVertexNormals();body.add(new T.Mesh(geometry,cotton))
 }
}

// Both outfits use the same face rig as the street. The coach is an original
// character with a shaved head, heavy brow and a wider silhouette.
export function fighter(T,phil=false,reduced=false){
 const guest=phil?{skin:0xc48762,hair:0x281f20,style:'bald'}:null;
 const {root,pelvis,body,head,eyes,skin,cut,oval,box,joint,finish}=figure(T,guest);
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const navy=0x0f3f70,blue=0x175899,black=0x11151c,white=0xeeeeed;
 const top=phil?black:white,trim=phil?blue:navy,pad=phil?0x1664bc:0xe0362e,edge=phil?0x0b3269:0x992223;
 const chest=phil?.259:.226,depth=phil?.177:.152,shoulder=phil?.244:.212,waist=phil?.207:.183;
 if(phil){
   head.scale.set(1.035,1.026,1.03);
   cut(head,skin,[[.267,.001,.001,.011],[.264,.042,.046,.011],[.25,.073,.086,.009],[.226,.098,.112,.006],[.19,.111,.128,.004],[.15,.112,.128,.001],[.114,.109,.124,.006],[.086,.102,.116,.012],[.047,.086,.098,.01],[.012,.064,.064,.006],[-.007,.05,.044,.003]],0,32);
   cut(head,0x724841,[[.061,.088,.054,-.058],[.043,.094,.062,-.064],[.006,.084,.066,-.062],[-.011,.064,.063,-.059],[-.014,.046,.057,-.053],[-.015,.001,.001]],.007);
   oval(head,0x9c6146,0,.026,-.112,.047,.025,.016);
   const mouth=joint(head,0,.047,-.129);
   oval(mouth,0x472a25,0,0,0,.031,.0035,.005);
   head.talk=level=>{mouth.scale.y=1+2.9*level;mouth.position.y=.047-.009*level}
   for(const s of [-1,1]){
     oval(head,0x9d5e45,s*.046,.145,-.108,.048,.014,.013,s*.17,0,-.442*s);
     oval(head,guest.hair,s*.046,.145,-.119,.036,.007,.005,s*.237,0,-.44*s);
     oval(head,0x55372d,.021*s,.064,-.123,.022,.005,.006,-s*.134);
     oval(head,skin,s*.014,.087,-.129,.013,.01,.011)
   }
 }
 cut(body,skin,[[.715,.077,.077],[.659,.076,.075],[.604,.089,.087],[.537,.168,.118]]);
 cut(body,top,[[.62,.084,.09],[.59,shoulder*.765,.114],[.54,shoulder*1.09,depth*.87],[.471,chest,depth,-.009],[.385,chest,depth,-.009],[.309,chest*.948,depth*.9],[.184,waist,.137],[.117,waist*1.02,.139],[.079,waist*.99,.129],[.046,waist*.886,.108],[.026,waist*.807,.105],[.024,.001,.001]],.009,32);
 cut(body,trim,[[.625,.082,.091],[.618,.103,.097],[.613,.114,.1]],.004);
 cut(pelvis,black,[[.088,waist*.795,.119],[.078,waist*1.116,.164],[.042,waist*1.105,.165],[-.057,waist*1.115,.15],[-.113,waist,.132],[-.154,.156,.084],[-.159,.002,.001]],.012);
 cut(pelvis,0x303845,[[.038,waist*1.12,.168],[.022,waist*1.12,.168],[.015,waist*1.12,.168,0,0,white],[.008,waist*1.12,.168,0,0,white],[.003,waist*1.12,.168],[-.021,waist*1.126,.167]]);
 box(pelvis,trim,0,.005,-.169,.104,.059,.008);
 for(const y of [-.005,.014])oval(pelvis,white,0,y,-.176,.014,.012,.003);
 printing(T,body,phil);
 const limbs=[-1,1].map(s=>{
   const arm=joint(root),fore=joint(root),hip=joint(root),leg=joint(root),foot=joint(root);
   const girth=phil?1.16:1;
   cut(arm,skin,[[.022,.056,.056],[-.079,.084*girth,.081*girth],[-.16,.076*girth,.084*girth],[-.206,.078*girth,.079*girth],[-.272,.059,.065],[-.326,.059,.062],[-.35,.025,.031]],.004,18);
   cut(arm,top,[[.065,.006,.004],[.055,.055*girth,.052*girth],[.018,.086*girth,.081*girth],[-.034,.091*girth,.098*girth],[-.132,.086*girth,.094*girth],[-.166,.091*girth,.092*girth]],.013);
   cut(arm,trim,[[-.134,.092*girth,.099*girth],[-.142,.093*girth,.098*girth],[-.146,.093*girth,.098*girth,0,0,blue],[-.166,.093*girth,.096*girth,0,0,blue],[-.168,.079*girth,.085*girth]]);
   cut(fore,skin,[[.044,.035,.041],[.01,.063,.059],[-.054,.067*girth,.069*girth],[-.102,.069,.066],[-.171,.057,.054],[-.253,.047,.046]]);
   // Rolled cuffs, contrasting tape and a rounded thumb on the gloves.
   cut(fore,white,[[-.151,.063,.061],[-.205,.061,.059]]);
   cut(fore,edge,[[-.174,.063,.063],[-.18,.084,.082],[-.192,.086,.083],[-.197,.086,.083,0,0,white],[-.203,.086,.083,0,0,white],[-.21,.086,.083],[-.255,.085,.081],[-.261,.078,.076]]);
   oval(fore,pad,0,-.331,0,.109,.137,.109);
   oval(fore,pad,-s*.075,-.311,-.033,.057,.086,.063,.27*s);
   oval(fore,edge,0,-.29,.081,.082,.067,.032);
   box(fore,white,s*.085,-.223,0,.005,.026,.058);
   cut(hip,skin,[[.038,.071,.067],[-.124,.11,.115],[-.232,.108,.112],[-.315,.091*girth,.091*girth],[-.412,.068,.076],[-.473,.06,.061],[-.487,.023,.021]],.008,18);
   cut(hip,black,[[.018,.085,.098],[-.062,.122,.139],[-.16,.127,.137],[-.247,.129,.132],[-.258,.126,.132,0,0,trim],[-.271,.126,.133,0,0,trim],[-.272,.122,.13]],.013);
   for(const z of [-.021,.013])box(hip,white,s*.124,-.161,z,.012,.193,.011);
   cut(leg,skin,[[.059,.023,.033],[.011,.068,.072],[-.055,.064,.069],[-.141,.077,.081,.018],[-.211,.066,.071,.016],[-.352,.041,.045],[-.432,.039,.042]]);
   cut(leg,black,[[-.047,.075,.081],[-.098,.08,.09],[-.145,.084,.092,.012],[-.207,.081,.081,.009],[-.33,.058,.062],[-.383,.054,.057]]);
   cut(leg,phil?navy:white,[[-.043,.022,.031,-.066],[-.063,.067,.049,-.062],[-.168,.074,.047,-.058],[-.282,.052,.04,-.056],[-.393,.045,.037,-.051],[-.414,.013,.027,-.042]]);
   for(let j=0;j<2;j++)box(leg,phil?white:navy,0,-.102-.03*j,-.109+.002*j,.066,.014,.006,s*.34);
   cut(foot,skin,[[.046,.046,.044],[.014,.054,.057],[-.026,.063,.098,-.042],[-.048,.069,.139,-.073],[-.072,.065,.141,-.074],[-.079,.06,.125,-.071],[-.08,.001,.001]],0,18);
   oval(foot,phil?navy:white,0,.002,-.074,.07,.047,.112,0,-.24);
   oval(foot,black,0,-.015,-.128,.069,.031,.057,0,-.24);
   for(let j=0;j<5;j++)oval(foot,skin,(j-2)*s*.026,-.056,-.206+j*.005,.016,.023,.034-j*.002);
   return {s,arm,fore,hip,leg,foot}
 });
 const gloss=new T.MeshStandardMaterial({vertexColors:true,roughness:.4});
 finish(node=>limbs.some(l=>l.fore===node||l.leg===node)&&gloss);
 // The street has its own shadows. On the mat, one draw covers the stance,
 // the two soles and the shoulders as the character reaches the canvas.
 const stamp=document.createElement('canvas');stamp.width=stamp.height=64;
 const ink=stamp.getContext('2d'),fade=ink.createRadialGradient(32,32,0,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.4,'#ffffff8c');fade.addColorStop(1,'#ffffff00');
 ink.fillStyle=fade;ink.fillRect(0,0,64,64);
 const shade=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
   map:new T.CanvasTexture(stamp),transparent:true,depthWrite:false,opacity:.46,color:0x040917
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
   const t=time,p=clamp(progress);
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
   const spring=quiet*(moving?.026*cos(phase*2):.009*sin(7.64*t));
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
   let x=sway-.048*flinch+.04*punch+.085*lifted+.04*step;
   let y=.866+.007*breath+spring-.043*guard-.037*wind+.032*punch+.041*lifted-.091*grab+.086*lift+.042*win;
   let z=-.026-(.132+max(0,punchDepth-1.088))*punch+.032*wind-.074*lifted-.089*kick+.092*flinch-.162*grab+.074*pull;
   x=mix(x,-.031,fall);y=mix(y,phil?.182:.162,fall)+.047*bounce;z=mix(z,.302,fall);
   const yaw=(chase?-.297*step:.324-.096*wind+.25*punch-.742*lifted-.127*kick+.186*flinch-.176*grab-.452*pull-.22*win+.042*breath)*(1-fall);
   const tilt=mix((chase?-.27:-.128)-.144*guard-.156*punch+.266*lifted+.293*flinch-.392*grab+.243*pull+.119*win,1.53,fall)-.136*bounce;
   const roll=.048*step-.052*breath+.184*flinch+.139*lifted-.079*grab+.119*win*sin(t*6)*quiet;
   // Cap the height by the supporting leg's reach before posing the torso.
   for(const l of limbs){
     const s=l.s,cycle=(cycleTime+(s<0?.5:0)+stance*.5)%1;
     const flight=clamp((cycle-stance)/(1-stance));
     const advance=cycle<stance?2*cycle/stance-1:cos(PI*flight);
     const air=moving?sin(PI*flight)*(1+.268*cos(PI*flight)):0;
     const high=s===-1?lifted:0,snap=s===-1?kick:0;
     const toe=high*.16+snap*.11-air*(chase?.627:.212)+flat*1.109-jump*(.266-.117*s);
     const slide=chase?0:-s*.193;
     const dx=mix(s*(chase?.115:.187)-advance*sideStep-.132*high+.058*snap+.062*flinch*s,s*.255,fall);
     const dz=mix(slide+advance*forward*(1-jump)-.137*jump*s-.125*punch*(s>0)-.43*high-(kickDepth-.237)*snap,-.418-s*.047,fall);
     const dy=.08*cos(toe)+max(-.241*sin(toe),.069*sin(toe))+air*(chase?.22:.081)+.64*high+.33*snap+.172*lift+jump*(.184+.067*s)+(s===1?.194*fall*(1-flat):0);
     l.foot.position.set(dx,dy,dz);l.foot.rotation.set(toe,-.138*s+.184*lifted,0);
     const radius=.883;
     if(!fall&&!high)y=min(y,dy+sqrt(max(.25,radius*radius-(dx-x-s*.104)**2-(dz-z)**2)))
   }
   shade.visible=true;shade.count=0;
   shadow(x,z,1.238,.978+.42*fall);
   for(const {foot} of limbs){
     const point=foot.position,contact=clamp(1.28-point.y*3.5);
     if(contact>0)shadow(point.x,point.z-.076*contact,.36*contact,.581*contact,foot.rotation.y)
   }
   if(flat)shadow(x,z+.526,1.008*flat,1.345*flat);
   shade.instanceMatrix.needsUpdate=true;
   pelvis.position.set(x,y,z);pelvis.rotation.set(.122*fall,.39*yaw,.13*roll);
   body.position.copy(pelvis.position);body.rotation.set(tilt,yaw,roll,'YXZ');
   head.position.set(0,.627+.003*breath,-.021);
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
     hand.set(mix(gx,.516*s,fall),mix(gy,.128,fall),mix(gz,.458+s*.105,fall));
     solve(arm,fore,hand,.313,.342,s*(.45+.52*fall),-1+1.16*fall,.235+.242*fall)
   }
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
