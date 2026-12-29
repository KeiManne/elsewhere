import {figure} from './cityHero.js';
import {duet} from './linerTwins.js';
const {PI,sin,cos,min,max,exp,abs,hypot}=Math;

// The ivory hood folds back on itself at the brass lining. The face sits a little
// behind the brow, so the rim still frames it at an angle in the crew portrait.
function hood(T,head){
 const stages=[
   [-.392,.009,.327,.309,0x372336],[-.489,.02,.366,.35,0x593a35],
   [-.492,.024,.384,.369,0xffad37],[-.48,.033,.407,.396,0xffedc8],
   [-.36,.052,.431,.421,0xffe3af],[-.162,.062,.459,.436,0xfff0cb],
   [.116,.049,.467,.434,0xffedc1],[.332,.009,.391,.385,0xefd49e],
   [.463,-.074,.313,.316,0xefd6ad],[.514,-.152,.21,.218,0xcb9860],
   [.573,-.295,0,0,0xa06b41]
 ];
 const pos=[],tint=[],idx=[],N=36;
 stages.forEach(([z,y,w,h,c],j)=>{
   for(let i=0;i<N;i++){
     const a=i*2*PI/N,b=sin(a),x=cos(a),bend=.018*cos(a*6);
     const v=j*N+i,next=j*N+(i+1)%N;
     const drape=max(0,1-j/5),gather=max(0,(j-4)/6);
     pos.push(x*w*(1-.12*b)*(1+bend),y+b*h-.042*abs(x)*drape,z-.063*b*drape+gather*(.023*cos(8*a)*w-.043*b*h));
     const color=new T.Color(c).multiplyScalar(1+bend*2+gather*.126*cos(a*8));
     tint.push(color.r,color.g,color.b);
     if(j)idx.push(v-N,next-N,v,next-N,next,v)
   }
 });
 const cloth=new T.BufferGeometry();
 cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 cloth.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 cloth.setIndex(idx);cloth.computeVertexNormals();
 head.add(new T.Mesh(cloth,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,shininess:14,specular:0x2d2021})))
}

// The two moons are sewn into the cloth. Folding the mesh bends the embroidery too.
function mantle(T,core,reduced){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const c=canvas.getContext('2d');
 const wash=c.createLinearGradient(0,0,0,512);
 wash.addColorStop(0,'#167685');wash.addColorStop(.54,'#10475f');wash.addColorStop(1,'#142640');
 c.fillStyle=wash;c.fillRect(0,0,512,512);
 for(const [pad,w,paint] of [[5,10,'#c7862d'],[20,5,'#ffd681'],[35,3,'#a76b29']]){
   c.strokeStyle=paint;c.lineWidth=w;c.strokeRect(pad,pad,512-2*pad,512-2*pad)
 }
 const orbit=(x,y,r,fill)=>{
   c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=fill;c.fill()
 };
 const gilt='#ffdf8f';
 c.save();c.translate(256,202);c.rotate(-.49);
 c.lineWidth=8;c.strokeStyle=gilt;
 c.beginPath();c.ellipse(0,0,142,36,0,0,PI*2);c.stroke();
 orbit(0,0,75,'#123a55');orbit(0,0,65,gilt);orbit(23,-20,57,'#123a55');
 orbit(26,-20,17,'#fff8d9');orbit(132,14,14,gilt);
 c.restore();
 for(const [x,y,w,h] of [[256,98,11,27],[256,349,20,44],[256,421,7,16],[102,202,6,13],[410,202,6,13]]){
   c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h);c.closePath();c.fillStyle=gilt;c.fill()
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const cols=30,rows=16,geo=new T.PlaneGeometry(1,1,cols,rows);
 const mat=new T.MeshPhongMaterial({map,side:T.DoubleSide,shininess:11,specular:0x171820,emissiveMap:map,emissive:0x85fbff});
 const cape=new T.Mesh(geo,mat);cape.frustumCulled=false;core.add(cape);
 const pos=geo.attributes.position;pos.setUsage(T.DynamicDrawUsage);
 let lag=0,sway=0;
 return (dt,t,speed,turn,jumping,glide)=>{
   lag+=(speed-lag)*(1-exp(-dt*6));
   sway+=(turn-sway)*(1-exp(-dt*8));
   mat.emissiveIntensity=.135+glide*.96;
   for(let j=0;j<=rows;j++){
     const v=j/rows;
     for(let i=0;i<=cols;i++){
       const u=i*2/cols-1,edge=u*u;
       const pleat=.049*sin(u*PI*3.5+.57)*(.6+v);
       const wind=reduced?0:.048*sin(6*t-5*v+3*u)+.017*sin(11*t-4*u);
       const lift=v*v*(.37*lag+.19*jumping+.49*glide);
       const x=u*(.303+.129*v+.38*glide*v)+v*v*(sway*.28+.056*sin(t*2.45));
       const y=.635-v*1.24+edge*.072*v+lift*.59+v*v*wind;
       const z=.202-.14*edge+v*.214+pleat+lift+wind*v*v;
       pos.setXYZ(j*(cols+1)+i,x,y,z)
     }
   }
   pos.needsUpdate=true;geo.computeVertexNormals()
 }
}

export function knight(T,scene,texture,reduced,heading){
 const rig=figure(T),{root:body,body:core,head,eyes,cut,oval,box,joint,finish}=rig;
 const socket=new T.Group(),paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.76});
 const ivory=0xffebc3,linen=0xd4ae7b,gold=0xf4b64a,ink=0x211c2d,sea=0x0c6474,gem=0x52fff7,leather=0x612c23;
 scene.add(body);
 core.position.y=.957;
 head.position.set(0,.726,-.054);head.scale.setScalar(1.23);
 const cowl=new T.Group();head.add(cowl);
 cowl.position.set(0,.142,.034);cowl.scale.set(.439,.444,.398);hood(T,cowl);
 cut(core,linen,[[.74,.095,.09],[.64,.19,.14],[.6,.261,.149],[.45,.25,.18],[.28,.21,.143],[.18,.219,.15],[.033,.226,.17],[-.07,.26,.18],[-.19,.266,.192]],.031);
 cut(core,sea,[[.738,.133,.13,-.022],[.644,.237,.165,-.018],[.593,.23,.175],[.435,.188,.179]],.018);
 for(const s of [-1,1]){
   oval(core,ivory,s*.047,.412,-.158,.092,.327,.052,s*-.474);
   oval(core,gold,s*.02,.412,-.205,.009,.29,.011,s*-.474);
   oval(core,ivory,s*.178,.615,.042,.178,.081,.188,s*-.14);
   oval(core,gold,s*.223,.602,-.131,.036,.039,.015)
 }
 cut(core,leather,[[.219,.221,.178],[.196,.239,.188],[.105,.238,.18],[.092,.217,.162]]);
 cut(core,gold,[[.147,.243,.191],[.129,.245,.19]]);
 box(core,leather,-.195,.124,-.117,.097,.149,.09,0,0,.7);
 box(core,gold,0,.15,-.202,.122,.108,.03);
 box(core,ink,0,.15,-.223,.078,.075,.021);
 box(core,gem,0,.15,-.237,.039,.039,.011,PI/4);
 const dress=mantle(T,core,reduced);
 const star=joint(cowl,0,-.144,.535);
 box(star,gold,0,0,0,.206,.206,.047,PI/4);
 box(star,sea,0,0,.031,.139,.139,.043,PI/4);
 box(star,gem,0,0,.065,.081,.081,.027,PI/4);
 const limbs=[];
 for(const s of [-1,1]){
   const leg=joint(core,.119*s,0,0),knee=joint(leg,0,-.448,-.017);
   cut(leg,ink,[[.044,.113,.126],[-.157,.124,.134],[-.33,.093,.109],[-.45,.084,.082,-.018]],.037);
   cut(leg,ivory,[[.072,.125,.177],[-.06,.142,.19],[-.22,.153,.211,.018,.013*s],[-.302,.161,.228,.02,.021*s,ivory],[-.316,.159,.229,.02,.022*s,linen],[-.339,.161,.225,.02,.023*s,linen]],.033);
   oval(knee,ink,0,0,0,.088,.087,.092);
   cut(knee,leather,[[-.041,.107,.105],[-.09,.103,.112,.018],[-.24,.085,.092,.027],[-.37,.077,.089,.008],[-.428,.09,.102,-.006]],.012);
   for(const y of [-.054,-.104,-.34])cut(knee,y===-.104?gold:ink,[[y,.112,.116,.012],[y-.015,.111,.115,.012]]);
   oval(knee,leather,0,-.427,-.052,.098,.07,.162,.01,.07);
   oval(knee,ink,0,-.476,-.054,.099,.033,.165);
   const arm=joint(core,.275*s,.547,0);
   oval(arm,sea,0,-.078,0,.111,.172,.136);
   cut(arm,gold,[[-.125,.113,.141],[-.154,.11,.136]]);
   cut(arm,ivory,[[-.14,.092,.113],[-.217,.094,.101],[-.302,.083,.086],[-.366,.093,.097],[-.409,.082,.088,-.021]],.056);
   const elbow=joint(arm,0,-.36,-.02),forearm=joint(elbow,0,.36,.02);
   cut(forearm,leather,[[-.371,.083,.098],[-.439,.083,.088,-.022],[-.61,.062,.057,-.093]]);
   for(const y of [-.389,-.437,-.565])cut(forearm,gold,[[y,.087,.091,(y+.371)*.36],[y-.02,.086,.09,(y+.371)*.36]]);
   oval(forearm,ink,0,-.642,-.107,.065,.085,.069,.04,.32);
   for(let i=0;i<4;i++)oval(forearm,leather,s*.031,-.656,-.155+i*.03,.049,.058,.022,.21*s,.3);
   oval(forearm,ink,-.044*s,-.629,-.149,.037,.057,.029,.19*s,.38);
   if(s>0){forearm.add(socket);socket.position.set(.011,-.654,-.112)}
   limbs.push({leg,knee,arm,elbow,s})
 }
 finish(()=>paint);

 const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0x080626,map:texture,transparent:true,opacity:.91,depthWrite:false}));
 scene.add(shadow);
 let facing=heading,landing=0,spin=0,previous=0,glide=0;
 return {
   model:body,socket,hide(){body.visible=shadow.visible=false},
   spring(second){if(second&&!reduced)spin=1},
   update(dt,t,x,y,z,alt,vx,vz,elapsed,armed,sweep,hide,partner,slope,soaring,{pinOn,twirl,chain,look,hurt,lock,dance}){
     const speed=min(1,hypot(vx,vz)*.147),stride=sin(elapsed*2.38)*speed,jumping=alt>.01;
     let turn=0;
     star.visible=pinOn;
     if(speed>.1||look!==null){
       const aim=look??Math.atan2(-vx,-vz);
       if(lock)facing=aim;
       turn=Math.atan2(sin(aim-facing),cos(aim-facing));
       facing+=turn*(reduced?1:1-exp(-dt*18))
     }
     glide+=(Number(soaring)-glide)*(reduced?1:1-exp(-dt*11));
     if(previous>.01&&!jumping)landing=1;
     previous=alt;landing=max(0,landing-dt*6.8);
     const press=reduced?0:sin(landing*PI)*.093;
     if(!jumping)spin=0;
     spin=max(0,spin-dt*2.85);
     const bob=reduced?0:abs(stride)*.048+.014*sin(t*2.65);
     body.visible=!hide;shadow.visible=!hide;
     body.position.set(x,y+alt+bob,z);
     const twist=chain===2?-1:1,recoil=max(0,(hurt-.58)/.22);
     body.rotation.y=facing+2*PI*spin*spin*(3-2*spin);
     if(!reduced)body.rotation.y+=PI*2*twirl;
     paint.emissive.set(recoil>.1?0xb3301e:0x0b070a);
     body.scale.set(1+press*.4,1-press,1+press*.4);
     core.rotation.set(-.129*speed-.085*glide+recoil*.42,.26*sweep*twist,stride*.034);
     head.rotation.set(.08*speed,.107*sin(t*1.36)-stride*.089,.024*cos(t*2.61));
     dress(dt,t,speed,reduced?0:sin(turn),Number(jumping),glide);
     eyes.scale.y=reduced?1:1-.95*max(0,1-abs(t%4.1-3)*17);
     // Join the same phrase as the red twin. The support leg stays long
     // while the other knee folds and the boot lifts on the offbeat.
     const step=dance&&duet(dance.count,-1);
     const groove=step?dance.amount*(reduced?.39:1):0;
     if(step){
       const dip=Math.abs(step.weight);
       core.rotation.x+=groove*(.11*dip+.084*step.held);
       core.rotation.y+=groove*(.147*step.weight+.26*step.leadArm*step.held);
       core.rotation.z+=groove*.112*step.weight;
       head.rotation.y+=groove*(step.peek*.69*step.leadArm-.182*step.weight);
       head.rotation.x-=groove*.108*dip
     }
     for(const {leg,knee,arm,elbow,s} of limbs){
       elbow.rotation.x=0;
       knee.rotation.x=jumping?-.64:-.63*max(0,s*cos(elapsed*2.38))*speed;
       leg.rotation.x=jumping?s*.43+.109-glide*.43:s*stride*.72;
       arm.rotation.x=armed&&s>0?.87+.23*sweep+.075*stride:jumping?.073:-s*stride*.69;
       arm.rotation.z=s*(.113+(jumping?.47:0)+(armed&&s>0?.23:0)+glide*.59);
       arm.rotation.y=s>0?.57*sweep*twist:0;
       if(!armed&&chain&&s===twist)arm.rotation.x+=1.61*sweep;
       if(step){
         const lift=groove*max(0,s*step.weight);
         const cue=s===step.leadArm?step.held:0;
         const point=cue*groove;
         leg.rotation.x+=lift*(.56+.45*step.kick)-core.rotation.x;
         knee.rotation.x-=lift*(.96+.29*step.kick);
         leg.rotation.z=-core.rotation.z;
         arm.rotation.z+=s*(.38*groove+point*1.71+.33*lift);
         arm.rotation.x+=groove*(.19*step.weight*s-.15*cue);
         elbow.rotation.x=groove*(1.24+.34*s*step.weight)*(1-cue)
       }else leg.rotation.z=0;
       if(lock){
         const brace=lock.pressure;
         arm.rotation.set(1.41+.157*brace,.21*s,-.061*s);
         knee.rotation.x=-.16*(1-s*.47)*(1-.58*brace);
         leg.rotation.x=.19*s+.074;
         core.rotation.set(-.081-.183*brace,.035+.041*brace,0)
       }
     }
     shadow.position.set(x,y+.071,z);shadow.rotation.x=-PI/2-slope;
     shadow.scale.setScalar((partner?1.78:2.12)+alt*.24);shadow.material.opacity=.91/(1+alt*.6)
   }
 }
}

// The chase arm tests the line behind the actor. Low props do not force a camera cut.
export function follow(T,camera,reduced){
 const anchor=new T.Vector3(),eye=new T.Vector3();
 let reach=1,lastY,cruise=0,aisle=0;
 return function update(dt,x,y,z,yaw,pitch,alt,deck,travel,blocked,playingPip,speed,room=false){
   // Lift off the ramp while running. A slower return keeps brief stops from pumping the lens.
   const targetCruise=travel?0:min(1,speed/7.12);
   cruise=reduced?.38:cruise+(targetCruise-cruise)*(1-exp(-dt*(targetCruise>cruise?3.45:2.54)));
   const high=playingPip?.84:1.13;
   // Drop towards the eyeline of the band in the sunken room.
   // Leave room under the arch and pull up for active sparring.
   const viewing=Number(room)*(1-Math.min(1,speed/6.62));
   aisle=reduced||lastY===undefined?viewing:aisle+(viewing-aisle)*(1-exp(-dt*4.56));
   const tilt=max(.1,min(1.21,.446+.173*cruise-aisle*(camera.aspect<.86?.209:.273)-(pitch+.105)*.72));
   const length=camera.aspect<.86?6.84+1.71*cruise:7.14+2.28*cruise-.668*aisle;
   const back=length*cos(tilt);
   // Keep the centre of the stage visible over the player's shoulder.
   const rail=-1.46*aisle*max(0,min(1,(x+13)*.25))*max(0,sin(yaw));
   const dx=sin(yaw)*back+cos(yaw)*rail,dz=cos(yaw)*back-sin(yaw)*rail;
   const k=reduced||lastY===undefined||travel?1:1-exp(-dt*13);
   lastY=lastY===undefined?y:lastY+(y-lastY)*k;
   const focus=lastY+high+alt*.718;
   let target=1,headroom=Infinity;
   // Bring the arm inside the jambs before reaching them. Check the
   // whole sightline so the return trip clears the same lintel.
   if(!deck&&!travel&&z>34&&z<53){
     function passage(a,b,clear,pad){
       const side=(dz<0?-1:1)*(z-b);
       const gap=abs(x+dx*.5-a)-abs(dx)*.5;
       const weight=1-T.MathUtils.smoothstep(abs(side),clear+.4,clear+2.4);
       if(!weight)return;
       const opening=max(.37,clear-side)/max(.1,abs(dz));
       const squeeze=weight*Math.pow(1-T.MathUtils.smoothstep(gap,pad,10),.71);
       target=min(target,1-squeeze*max(0,1-opening));
       headroom=min(headroom,11.17+max(0,gap-1.34)*.74+5*(1-weight))
     }
     passage(21.02,42,1.82,1.2);
     passage(-4.87,45.68,2.16,.81)
   }
   const rise=sin(tilt)*length;
   const aimHeight=.81-.32*cruise;
   const beamLen=max(.001,hypot(dx,dz)),nx=-dz/beamLen,nz=dx/beamLen;
   const margin=room||(!deck&&z>34&&z<63)?.24:0;
   const hit=u=>{
     const cx=x+dx*u,cz=z+dz*u,ch=min(headroom,focus+aimHeight*(1-u)+rise*u);
     if(blocked(cx,cz,ch))return true;
     if(margin&&u>.14){
       if(blocked(cx+nx*margin,cz+nz*margin,ch)||blocked(cx-nx*margin,cz-nz*margin,ch))return true
     }
     return false
   };
   if(!travel)for(let i=1;i<=26;i++){
     let near=target*(i-1)/26,far=target*i/26;
     if(!hit(far))continue;
     // A coarse test alone moves the eye by a whole cell on each step.
     for(let j=0;j<4;j++){
       const mid=(near+far)*.5;
       if(hit(mid))far=mid;else near=mid
     }
     target=max(.055,near-.24/length);
     break
   }
   reach=target<reach||reduced?target:reach+(target-reach)*(1-exp(-dt*9.1));
   let h=min(headroom,focus+rise*reach+min(1.64,(1-reach)*3.5)+max(0,.22-reach)*5.32);
   if(deck===0&&!travel){
     const rear=z+dz*reach;
     // Clear the lintel for the entire sightline, including the frames
     // before the camera crosses the doorway and after the player passes it.
     const gap=abs((z+rear)*.5-30)-abs(z-rear)*.5;
     h=min(h,9.07+max(0,gap-1.2));
     // The returning player can still be under the gate even once the
     // camera is through. Limit the full segment and ease back up at both ends.
     const seal=abs((z+rear)*.5-60.13)-abs(z-rear)*.5;
     if(z>48)h=min(h,9.09+max(0,seal-3.91)*.49,10.32+max(0,67-z)*.31);
     // Keep the seed drawer, including its extended tray, below the eye on a turn.
     if(z>68)h=max(h,8.4+4.3*T.MathUtils.smoothstep(rear,73,78.22));
     if(rear>=32&&rear<=56.5)h=min(h,11.49+min(1.92,max(0,abs(x+dx*reach)-5.56)*.69))
   }
   eye.set(x+dx*reach,h,z+dz*reach);
   const ahead=(.69+.93*cruise)*(.57+.43*reach);
   anchor.set(x-sin(yaw)*ahead,focus+aimHeight*reach,z-cos(yaw)*ahead);
   camera.position.copy(eye);camera.lookAt(anchor);
   return reach
 }
}

