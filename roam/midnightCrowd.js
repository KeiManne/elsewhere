import {pedestrians,respond} from './streetCrowd.js';
import {makeRoom,notice} from './sidestep.js';
import {joints,pedestrian} from './commuters.js';
import {masonry} from './civic.js';
import {neon} from './timesLight.js';
import {stair,bottom} from './timesStreet.js';

const {sin,cos,PI,hypot,min,max,atan2,abs,floor,exp}=Math;
const tau=2*PI;
const colourways=[0x2e3037,0x17161f,0x194477,0x2c2928,0x33322d,0xa67448,0x763540,0x181820,0xe09b36,
 0x332d33,0x28565a,0x393859,0xba3526,0x243141,0x34313f,0x20212d,0xcbb59f,0x464039,0x312931,0x756f5d];
const denim=[0x1f3448,0x1f1d21,0x394962,0x27282e,0x625744,0x3b3746,0x222533];
const random=i=>{const f=sin(i*247.784+72.454)*42435.894;return f-floor(f)};

function reflected(T,light){
 const ink=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 ink.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,light.shared);
   shader.vertexShader='varying vec3 address;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     address=(instanceMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   shader.fragmentShader=neon+'varying vec3 address;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 v=normalize(cameraPosition-address);
     vec3 norm=inverseTransformDirection(normal,viewMatrix);
     float rim=pow(max(0.,1.-abs(dot(v,norm))),3.);
     vec3 wash=splash(address,norm);
     float stair=(1.-smoothstep(7.52,10.92,abs(address.x+20.)))*(1.-smoothstep(8.94,11.42,abs(address.z+135.5)));
     float height=address.y-max(0.,(-address.z-126.87)*.2834);
     vec3 bounce=vec3(.93,.027,.037)*stair*(1.-smoothstep(.02,1.74,height))*(.33+.83*max(-norm.y,0.));
     vec3 skin=(vec3(.105,.094,.123)+1.25*wash+bounce)*diffuseColor.rgb;
     // Fibres on dark cloth pick up the wet street below and the signs
     // behind the viewer, even when the face of the coat is in shadow.
     vec3 signs=splash(address,-v);
     float weave=1.-smoothstep(.025,.127,dot(diffuseColor.rgb,vec3(.213,.715,.072)));
     skin+=.151*bounce+rim*(.029+.223*signs);
     skin+=weave*(.021+.018*max(-norm.y,0.))*(.41*wash+.59*signs+vec3(.038,.046,.075));
     outgoingLight=mist(address,skin);
     #include <opaque_fragment>`)
 };
 return ink
}

function rainGear(T,scene,ink,capacity){
 const point=new T.Vector3(),tint=new T.Color(),rod=new T.Object3D();
 const parts=[];
 function clothing(draw){
   const item=masonry(T,new T.Group(),ink);draw(item);
   const g=item.finish(false).geometry,attr=g.getAttribute('dye');
   const rgb=new T.Uint8BufferAttribute(new Uint8Array(attr.count*3),3,true);
   for(let i=0;i<attr.count;i++)rgb.setXYZ(i,attr.getX(i),attr.getY(i),attr.getZ(i));
   g.deleteAttribute('dye');g.setAttribute('color',rgb);
   const m=new T.InstancedMesh(g,ink,capacity);
   m.frustumCulled=false;scene.add(m);parts.push(m);
   m.setColorAt(0,tint);m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   return (mat,c)=>{
     m.setMatrixAt(m.count,mat);m.setColorAt(m.count++,tint.set(c))
   }
 }
 const coat=clothing(({turn,bar,box})=>{
   turn(0,0,0,[[-.182,0],[-.178,.21],[-.136,.213],[.163,.19],[.313,.211],[.48,.232],[.56,.192],[.576,.089],[.593,0]],0xffffff,10,.785);
   turn(0,.527,0,[[.016,.129],[.093,.119],[.114,.137],[.111,.067]],0xd6d6df,10,1.227);
   bar(0,-.142,-.163,0,.571,-.153,.012,0x8e8988,4);
   for(const s of [-1,1])box(.121*s,.017,-.131,.056,.107,.021,0x9b928c,.42*s)
 });
 const rain=clothing(({turn,bar,face})=>{
   const steel=0x99999a;
   bar(0,-.132,0,0,1.183,0,.009,steel,6);
   turn(0,0,0,[[0,.022],[.081,.018],[.11,.009]],0x392f2d,6);
   turn(0,0,0,[[1.146,.018],[1.194,.015],[1.204,0]],steel,6);
   const p=(i,t)=>{
     const a=i*tau/9;
     const d=.731*t;
     return [d*sin(a),1.169-.295*t*t+.032*t**3*sin(PI*i)**2,d*cos(a)]
   };
   for(let i=0;i<9;i++){
     bar(0,.984,0,...p(i,.673),.005,0x858585,3);
     for(let j=0;j<4;j++){
       const u=i+j*.25,v=u+.25;
       for(let k=0;k<3;k++){
         const r=k/3,q=r+1/3;
         face(p(u,r),p(u,q),p(v,q),k?p(v,r):null,j%3?0xffffff:0xd0ccd0)
       }
     }
   }
 });
 return {
   parts,
   jacket(n,root){coat(root,n.body)},
   canopy(n,hand){
     point.set(0,-.368,0).applyMatrix4(hand);
     rod.position.copy(point);rod.rotation.set(-.129-.052*cos(n.phase),n.yaw,.136*sin(n.key));
     rod.scale.setScalar(n.scale.y);rod.updateMatrix();rain(rod.matrix,n.umbrella)
   },
   begin(){for(const m of parts)m.count=0},
   finish(){for(const m of parts){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}}
 }
}

export function* midnightCrowd(T,scene,light,street,traffic){
 const crowd=[],crossers=[],posts=[];
 const {toe,back,count}=stair,run=(toe-back)/count,rise=stair.height/count;
 const ink=reflected(T,light),gear=rainGear(T,scene,ink,625);
 function person(x,z,yaw,open=false){
   const key=crowd.length,id=key*749+36,body=colourways[floor(random(id+17)*colourways.length)];
   const height=.892+.145*random(id+11),width=.844+.274*random(id+121);
   const n={...pedestrian(key),key,x,z,homeX:x,homeZ:z,y:0,body,yaw,
     pants:denim[floor(random(id)*denim.length)],shoes:key%5?0x282127:0xc4bfb2,
     scale:new T.Vector3(width,height,height),pack:key%6?0:0x695542,
     guest:true,phone:key%7===4,cup:!open&&key%9===0,
     canopy:open?gear.canopy:null,umbrella:colourways[floor(random(id+213)*colourways.length)],
     coat:key%4,jacket:null,phase:random(id+6)*tau,look:0,pace:0,speed:0,spaceX:0,spaceZ:0};
   crowd.push(n);return n
 }
 // Leave two ways up through the groups on the glass treads. Feet rest on
 // the tread below each seated visitor. Phones face the illuminated block.
 for(let i=1;i<=25;i+=2){
   const z=toe-(i-.83)*run;
   for(let j=1;j<13;j++){
     const x=bottom(z)+.28+j*.991+.23*random(i*47+j);
     if(x>stair.right-.816||abs(x+21.1)<1.488||abs(x+16.87)<.86||random(612*i+j)<.32)continue;
     const n=person(x,z,PI+.891*(random(46*i+j)-.5));
     n.seat=n.key%3?.327:0;
     n.y=rise*(i-(n.seat?1:0));n.step=true;n.facing=n.yaw;
     if(n.seat){n.phone=n.key%3===1;n.gaze=n.phone?0:.069+.13*random(n.key);n.cup=n.key%4===2&&!n.phone}
     else{n.homeZ-=.291;n.picture=1;n.phone=false;n.cup=false;n.gaze=.204}
     street.post(x,z+(n.seat?.243:0),.211,n)
   }
 }
 function free(x,z){
   return street.under(x,z)&&!street.blocked(x,z)&&!street.blocked(x+.552,z)&&!street.blocked(x-.552,z)&&
    !street.blocked(x,z+.55)&&!street.blocked(x,z-.55)&&!(z>186&&z<227&&abs(x-34)<4.6)
 }
 function gallery(l,r,from,to,count){
   let done=0;
   for(let k=0;k<count*8&&done<count;k++){
     const seed=k*317+l*13+from;
     const x=l+random(seed)*(r-l),z=from+(to-from)*random(seed+2);
     if(!free(x,z)||posts.some(n=>abs(n.x-x)<1.94&&abs(n.z-z)<2))continue;
     const angle=random(seed+14)*tau,dx=sin(angle),dz=cos(angle);
     const pair=random(seed+38)<.47&&free(x-dx*1.39,z-dz*1.39);
     const aim=pair?angle:atan2(x,z>6?1:-19);
     const n=person(x,z,aim,random(seed+5)<.241);posts.push(n);done++;
     if(pair){
       const m=person(x-dx*1.39,z-dz*1.39,angle+PI);
       m.peer=n;n.peer=m;posts.push(m);done++;
       m.phone=n.phone=false
     }else{
       n.picture=Number(n.key%3===1);n.gaze=n.picture?.258:.147;
       if(n.picture)n.phone=n.cup=false
     }
   }
 }
 gallery(-47,-7,-124,-84,49);
 gallery(-42,-31,-144,-124,8);
 gallery(-34,-10,-64,-7,35);
 gallery(8,28,16,75,31);
 gallery(8,43,98,155,41);
 gallery(10,59,175,234,44);
 yield;
 // Each long line has its own pace. Side-stepping a pedestrian changes
 // the lane locally and keeps the heel on a continuous walking cycle.
 function line(x,z,u,v,num,pace){
   const L=hypot(u-x,v-z),dx=(u-x)/L,dz=(v-z)/L;
   let from;
   for(let j=0;j<=L+.69;j+=.69){
     const a=x+dx*j,b=z+dz*j;
     const clear=j<=L&&free(a,b);
     if(clear&&from==null)from=j;
     if(!clear&&from!=null){
       const len=j-from-.69;
       if(len>5.63){
         const k=max(1,Math.round(num*len/L));
         for(let i=0;i<k;i++){
           const phase=((i+random(num*35+x+v))%k)/k,side=phase<.5?1:-1;
           const n=person(x+from*dx,z+from*dz,atan2(-dx*side,-dz*side),i%4===3);
           n.guest=false;n.dx=dx;n.dz=dz;n.path=len;n.cruise=pace;
           n.s=phase*2*(len+2.41)
         }
       }
       from=undefined
     }
   }
 }
 for(const [x,z,u,v,k] of [
   [-8,-145,-8,-83,11],[-11.8,-146,-11,-82,10],[-30,-142,-36,-87,7],[-33,-124,-13,-101,5],
   [-46,-118,-36,-87,6],[-13.1,-67,-13.1,-3,9],[-18.6,-64,-18.6,-5,7],[-28,-61,-21,-7,7],
   [10.36,-144,10.36,-82,8],[10,-68,10,-4,10],[10,16,10,76,10],[14.2,17,15.7,70,8],
   [16,39,19.5,72,5],[10.42,94,10.42,154,12],[16.7,97,16.1,156,7],[22,98,35,155,11],
   [25,98,39.48,151,7],[10.71,176,10.34,232,8],[20,174,30.23,219,5],[25.4,175,41,230,10],
   [32,174,49,234,10],[41,179,58,230,10],[46,176,58.5,223,6],
   [-12,12,-12,76,10],[-11.15,96,-11.15,154,9],[-11.41,174,-11.41,232,10]
 ])line(x,z,u,v,k,1.09+.582*random(x+v));
 for(const [i,b] of traffic.lights.entries()){
   for(const side of [-1,1]){
     if(i===5&&side>0)continue;
     const z=b.z+(i===5?-8.38:8.51*side);
     for(let index=0;index<5;index++){
       const a=index%2?1:-1;
       const x0=-(i===0&&side<0||i===2&&side<0?12.21:i<2?7.33:9.56);
       const x1=i===0||i===1?10.63:9.65;
       const offset=(index-2)*.619+.197*(random(index+2.9*i+side*.349)-.5);
       const n=person(a<0?x1:x0,z+offset,a*PI*-.5,index===0);
       n.cross=b;n.side=a;n.from=x0-random(index*3.94+i)*.637;
       n.to=x1+random(i*.582+index*5.42)*.819;
       n.lane=a>0?n.from:n.to;n.x=n.lane;n.start=index*.379;
       n.speed=0;n.wait=0;n.await=true;n.homeZ=n.z;n.cruise=1.494+random(index+i)*.374;
       n.y=street.ground(n.x,n.z)
     }
   }
 }
 const figures=yield* joints(T,scene,ink,crowd.length);
 const close=[];
 function update(dt,time,p,feet,water){
   gear.begin();figures.begin();crossers.length=0;close.length=0;
   for(const n of crowd){
     if(respond(n,dt,street)){
       const d=(n.x-p.x)**2+(n.z-p.z)**2;
       n.jacket=n.coat&&d<32*32?gear.jacket:null;
       if(d<206*206)figures.add(n,time,d<21*21);
       if(!n.down&&d<3.72*3.72)close.push(n);
       continue
     }
     if(n.cross){
       n.x=n.lane;n.z=n.homeZ;
       const b=n.cross;
       if(!b.walk)n.wait=0;
       else n.wait+=dt;
       if(n.await&&n.wait>n.start&&n.wait<3&&!b.vertical&&!n.crossed){n.await=false;n.crossed=true}
       if(!b.walk)n.crossed=false;
       if(!n.await){
         n.speed=min(n.cruise,n.speed+3.16*dt);
         n.x+=n.side*n.speed*dt;
         if(n.side===1?n.x>=n.to:n.x<=n.from){
           n.x=n.side>0?n.to:n.from;n.side*=-1;n.await=true;n.speed=0
         }else crossers.push(n)
       }
       n.lane=n.x;
       const facing=-n.side*PI*.5;
       n.yaw+=(facing-n.yaw)*(1-exp(-4.7*dt));
       n.y=street.ground(n.x,n.z)
     }else if(n.path){
       const half=n.path+2.41,step=n.s%half,side=n.s<half?1:-1,d=min(n.path,step);
       const offset=side>0?d:n.path-d;
       const turn=max(0,(step-n.path)/2.41);
       n.speed=n.cruise*min(1,max(0,n.path-step)*1.423,.16+step*1.38);
       const yaw=atan2(-n.dx*side,-n.dz*side)+turn*PI;
       n.yaw+=atan2(sin(yaw-n.yaw),cos(yaw-n.yaw))*(1-exp(-7.5*dt));
       n.s=(n.s+dt*n.cruise)%(half*2);
       n.x=n.homeX+n.dx*offset-.468*cos(n.yaw);
       n.z=n.homeZ+n.dz*offset+.468*sin(n.yaw)
     }else{n.x=n.homeX;n.z=n.homeZ}
     const x=n.x-p.x,z=n.z-p.z,r=x*x+z*z;
     if(r>206*206)continue;
     const k=time*.788+n.key*43.7;
     let pace=n.speed;
     if(!n.step&&(r<96||n.spaceX||n.spaceZ)){
       pace=makeRoom(n,p,feet,dt,street);
       n.y=street.ground(n.x,n.z)
     }
     n.pace=min(1,pace*.811);
     const left=n.phase<PI;
     n.phase=(n.phase+dt*tau*pace/(1.307*n.scale.y*max(.41,n.pace)))%tau;
     if(water&&r<34&&!n.step&&pace>.57&&left!==(n.phase<PI)){
       const side=left?.106:-.106;
       water.tap(n.x+side*cos(n.yaw)-.265*sin(n.yaw),n.z-side*sin(n.yaw)-.265*cos(n.yaw),.51,true)
     }
     n.look=.286*sin(k);
     // A few people notice the picture before the rest. On the steps
     // their feet stay planted while eyes and shoulders follow the light.
     if(n.step){
       const change=light.shared.change.value;
       const interest=max(0,min(1,(change-.518*random(n.key*3))/.416));
       n.turn=(n.turn||0)+(interest-(n.turn||0))*(1-exp(-(2.7+random(n.key)*3)*dt));
       const a=atan2(n.x-12,n.z+116.27)-n.facing;
       const turn=n.turn*atan2(sin(a),cos(a));
       n.yaw=n.facing+(n.seat?.229:.637)*turn;
       n.look=n.look*(1-.761*n.turn)+(n.seat?.647:.347)*turn;
       if(!n.seat){
         n.picture=max(n.turn,min(1,max(.11,.441+.732*sin(k*.61))));
         n.gaze=.204+.332*n.turn-.439*(1-n.picture)
       }else if(!n.phone)n.gaze=.108+.39*n.turn
     }else if(n.picture){
       n.picture=.58+.412*sin(k*.68);n.gaze=.287-.467*(1-n.picture)
     }
     if(n.peer)n.talking=max(0,sin(time*1.438+(n.key<n.peer.key?0:PI)+min(n.key,n.peer.key)));
     if(!n.step&&Math.abs(n.y-p.y)<1.6&&(r<64||n.attention))notice(n,p,feet,dt);
     else n.attention=n.brace=n.surprise=0;
     if(r<3.72*3.72)close.push(n);
     n.jacket=n.coat&&r<32*32?gear.jacket:null;
     figures.add(n,time,r<21*21)
   }
   gear.finish();figures.finish()
 }
 return {update,close,crossers,actors:[...gear.parts,...figures.parts],cast:figures.cast,people:pedestrians(crowd)}
}
