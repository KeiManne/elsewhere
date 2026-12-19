import {cabins} from './cabins.js';

// The sedans and estate cars share an axle spacing, headlamp height and
// bumper line. All dimensions are inside the same collision hull.
const {sin,cos,sqrt,PI,abs,max}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const paint=0xffffff,seal=0x15161c,steel=0x8b9196,glass=0x1c3043;

const radius=z=>.913+.023*sin(PI*z/2.44)**2-.132*max(0,(abs(z)-1.45)/.44)**2.41;
export const flank=(y,z)=>radius(z)-.41*(y-.565)**2-.052*max(0,(y-.674)/.31)**2;

export function shell(body,estate,windows){
 const {patch,box}=body;
 const sill=z=>.231+sqrt(max(0,.466**2-((abs(z)-1.22)*1.15)**2));
 const belt=z=>.831+.051*z-.097*max(0,(-z-1.36)/.56)**1.4;
 const x=z=>flank(belt(z),z);
 const deck=(q,z)=>belt(z)+.064*(1-abs(q)**7)+.012*sin(PI*q)**2;
 const hem=q=>.018*max(0,(abs(q)-.78)/.22)**2;
 const edge=(s,q)=>s*(1.932-.061*q**4);
 const top=estate?1.432:1.338,tail=estate?1.204:.61,end=estate?1.671:1.388;
 const roof=(q,v)=>top+.037*(1-q**4)+.025*sin(v*PI);
 box(seal,0,.309,0,1.50,.184,3.65);
 for(const s of [-1,1]){
   // Continuous shoulder, wheel openings and front/rear valances.
   patch(paint,64,8,(u,v)=>{
     const z=(2*u-1)*1.871,y=mix(sill(z),belt(z),v);
     return [s*flank(y,z),y,z]
   });
   for(const axle of [-1,1]){
     patch(seal,22,1,(u,v)=>{
       const z=1.22*axle+.405*cos(PI*u),y=sill(z);
       return [s*mix(.69,flank(y,z),v),y,z]
     });
     patch(paint,24,3,(u,v)=>{
       const z=1.22*axle+(.404+.022*v)*cos(PI*u),y=.231+(.466+.012*v)*sin(PI*u);
       return [s*(flank(y,z)+.006+.009*sin(PI*v)),y,z]
     })
   }
   const from=s>0?end:-1.058;
   patch(paint,24,5,(u,v)=>{
     const q=u*2-1,z=mix(from,s*1.871,v);
     return [q*x(z),deck(q,z)-.012*v**6*(1-q**4),mix(from,edge(s,q),v)]
   });
   patch(paint,24,7,(u,v)=>{
     const q=u*2-1,z=s*1.871,y=mix(.246,deck(q,z)-.012*(1-q**4),v);
     return [q*mix(flank(y,z),x(z),v**8),y,edge(s,q)+s*(.024*sin(PI*v)*(1.-q**6)-hem(q)*sin(PI*v))]
   });
   patch(paint,2,12,(u,v)=>{
     const z=mix(-1.058,end,v);
     return [s*mix(.831,x(z),u),deck(mix(.831/x(z),1,u),z),z]
   });
   const pane=(u,v,lift=0)=>{
     const z=mix(mix(-1.058,-.437,v),mix(end,tail,v),u);
     return [s*(.832+lift-.146*v+.019*sin(PI*v)),mix(deck(.831/x(z),z),roof(1,u),v),z]
   };
   windows.patch(glass,12,6,(u,v)=>pane(s>0?1-u:u,v));
   for(const [a,b,tint] of [[0,.048,paint],[.048,.069,seal],[.454,.515,seal],[.783,.801,seal],[.903,.949,seal],[.949,1,paint]]){
     patch(tint,2,6,(u,v)=>pane(mix(a,b,u),v,.009))
   }
   for(const [a,b,tint] of [[0,.058,seal],[.056,.078,steel],[.913,.962,seal],[.96,1,paint]]){
     patch(tint,8,1,(u,v)=>pane(u,mix(a,b,v),.012))
   }
   // Windscreens roll into the roof and taper towards both pillars.
   const screen=(u,v,rise=0)=>{
     const q=u*2-1,z=mix(from,s>0?tail:-.437,v);
     return [q*mix(.831,.686,v),mix(deck(.831*q/x(from),from),top+.037*(1-q**4),v),z+s*(.04*(1-q*q)*sin(v*PI)+rise)]
   };
   windows.patch(glass,14,8,(u,v)=>screen(s<0?1-u:u,v));
   for(const edge of [0,.947])patch(paint,2,4,(u,v)=>screen(edge+.053*u,v,.011));
   for(const edge of [.052,.933])patch(seal,1,4,(u,v)=>screen(edge+.015*u,v,.012));
   for(const edge of [0,.92])patch(seal,12,1,(u,v)=>screen(u,edge+.08*v,.009));
   if(s>0){
     for(let r=0;r<6;r++)patch(0x373338,6,1,(u,v)=>screen(.067+.866*u,.177+.115*r+.013*v,.009));
     patch(0x972319,4,1,(u,v)=>screen(.367+.266*u,.935+.036*v,.026))
   }else{
     for(const side of [-1,1])patch(seal,4,1,(u,v)=>screen(.315+side*.21+.32*u,.062+.081*u+.025*v,.022))
   }
   for(const z of [-.055,.773]){
     const y=belt(z)-.084;
     box(seal,s*flank(y,z),y-.006,z,.026,.034,.18);
     box(steel,s*(flank(y,z)+.014),y,z,.028,.021,.164)
   }
   patch(0x505052,62,1,(u,v)=>{
     const z=mix(-1.69,1.739,u),y=belt(z)-.034+.008*v;
     return [s*(flank(y,z)+.006),y,z]
   });
   for(const z of [-.792,.168,.911])patch(0x49433c,1,7,(u,v)=>{
     const y=mix(sill(z),belt(z),v);return [s*(flank(y,z)+.003),y,z+u*.006]
   });
   box(seal,s*.892,.279,0,.081,.085,1.593);
   box(seal,s*.864,.894,-.735,.152,.049,.079,0,0,s*.17);
   patch(paint,12,6,(u,v)=>[s*(.952+.104*cos(u*PI*2)*sin(v*PI)),.937+.058*cos(v*PI),-.715+.077*sin(u*PI*2)*sin(v*PI)]);
   box(seal,s*.951,.93,-.665,.173,.069,.043,0,s*.14);
   box(steel,s*.954,.933,-.641,.147,.051,.007,0,s*.14);
   if(estate)box(seal,s*.541,top+.035,.453,.039,.046,1.686);
   for(const back of [false,true]){
     const panel=optic(s,back);
     // The bezel follows the corner panel into the wing. The lamp and
     // trim share this curve, even when the suspension is moving.
     patch(back?0x53131b:0x25262a,10,2,(u,v)=>panel(u,v));
     for(const e of [0,1])patch(back?0x331016:seal,1,2,(u,v)=>{
       const [x,y,z]=panel(e,v);return [x,y,z+(back?-1:1)*.049*u]
     });
     patch(back?0x331016:0x46484c,10,1,(u,v)=>panel(u,.94+.06*v,.001));
     patch(back?0x331016:steel,10,1,(u,v)=>panel(u,.074*v,.002));
     patch(back?0x331016:seal,10,1,(u,v)=>{
       const [x,y,z]=panel(u,0);
       return [x,y-.015*v,z+(back?-1:1)*.065*v]
     })
   }
   box(seal,s*.578,.297,1.925,.164,.072,.091);
   box(steel,s*.578,.294,1.969,.135,.041,.018);
   box(seal,s*.578,.295,1.978,.115,.028,.009)
 }
 patch(paint,14,8,(u,v)=>[(2*u-1)*.686,roof(2*u-1,v),mix(-.437,tail,v)]);
 // Fascias turn under at the bottom lip and meet the wing at either end.
 for(const sign of [-1,1]){
   patch(paint,20,5,(u,v)=>{
     const q=2*u-1;
     return [.775*q,.258+.244*v+.029*q*q,sign*(1.932-.066*q**4+.055*sin(PI*v))]
   });
   patch(seal,16,3,(u,v)=>{
     const q=2*u-1;
     return [.779*q,.223+.056*v+.026*q*q,sign*(1.943-.067*q**4+.018*sin(PI*v))]
   })
 }
 patch(seal,16,2,(u,v)=>{
   const q=2*u-1;return [(.698-.062*v)*q,.269+.102*v+.028*q*q,-1.989+.047*q**4-.007*v]
 });
 for(const side of [-1,1]){
   box(steel,.468*side,.365,-1.982,.298,.011,.01,0,side*-.079);
   box(0x671a1c,.66*side,.412,1.95,.171,.021,.019,0,side*.121)
 }
 if(estate){
   box(paint,0,top+.014,tail+.036,1.385,.057,.192);
   box(seal,0,top-.019,tail+.073,1.355,.022,.127)
 }
 box(seal,0,.54,-1.927,.715,.132,.107);
 for(let k=0;k<4;k++)box(0x737577,0,.493+.032*k,-1.984,.693,.007,.009);
 box(steel,0,.54,-1.994,.065,.065,.011,0,0,.785);
 box(seal,0,.54,-2,.042,.042,.009,0,0,.785);
 box(steel,0,.772,1.941,.71,.019,.065);
 for(const s of [-1,1]){
   const y=s>0?.621:.35;
   box(seal,0,y,(s>0?1.935:1.972)*s,.464,.158,s>0?.078:.058);
   const pad=s>0?1.979:2.004;
   box(0xa89e8a,0,y,pad*s,.431,.133,.012);
   for(const q of [-.131,-.088,-.024,.025,.092,.126]){
     box(seal,q,y,(pad+.008)*s,.017,.074,.004);
     box(seal,q+.011,y+(q<0?.029:-.024),(pad+.008)*s,.029,.012,.004)
   }
 }
}

function optic(s,back){
 return (u,v,h=0)=>{
   const x=.343+.446*u-.012*(v-.4)**2;
   const y=(back?.704:.47)+.142*v+u*(back?.044:.039)-.013*u**6;
   return [x*s,y,(back?1:-1)*(1.973-.074*(x/.79)**4+.004*sin(v*PI)+h)]
 }
}

export function lenses(batch){
 const {patch}=batch;
 for(const s of [-1,1]){
   const tail=optic(s,true),head=optic(s,false);
   patch(0xd81d11,10,1,(u,v)=>tail(.034+.841*u,.256+.239*v,.007));
   patch(0xff3715,10,1,(u,v)=>tail(.033+.897*u,.679+.107*v,.007));
   patch(0xff862c,3,1,(u,v)=>tail(.895+.074*u,.18+.404*v,.006));
   patch(0xf1c9a1,3,1,(u,v)=>tail(.045+.209*u,.094+.087*v,.006));
   patch(0xffcc88,10,1,(u,v)=>head(.055+.807*u,.118+.117*v+.13*u**5,.006));
   patch(0xf0903c,2,1,(u,v)=>head(.902+.064*u,.271+.46*v,.006));
   for(const offset of [.297,.674]){
     for(const [inside,delta,tint] of [[.213,.078,0x928068],[0,.188,0xfff4da]]){
       patch(tint,12,1,(u,v)=>{
         const t=u*2*PI,r=inside+v*delta;
         return head(offset+cos(t)*r*.331,.57+sin(t)*r,.006)
       })
     }
   }
 }
}

export function alloyWheel(batch,sport){
 const w=batch(),{patch,box,disc}=w;
 const profile=[[0,-.349],[.79,-.349],[.958,-.321],[1,-.244],[1,.245],[.963,.327],[.809,.36],[.707,.364],[.68,.39],[.611,.39],[.592,.234],[0,.234]];
 const finish=[seal,0x242631,0x191b21,0x16171c,0x17171c,0x212228,0x15161c,0x43474d,0xa2a7ac,0x65676d,0x27282c];
 for(let i=1;i<profile.length;i++)patch(finish[i-1],sport?28:24,1,(u,v)=>{
   const [r,x]=profile[i-1+v],a=u*2*PI;
   return [x,r*cos(a),r*sin(a)]
 });
 // Interior brake rotor, bright lip and raised moulding on the tyre.
 for(const [tint,x,a,b] of [[0x615c58,.252,.233,.489],[0x2c2c2d,.364,.817,.838],[0xbcc0c5,.391,.664,.683]]){
   patch(tint,24,1,(u,v)=>[x,(a+(b-a)*v)*cos(2*PI*u),(a+(b-a)*v)*sin(2*PI*u)])
 }
 const spokes=sport?5:10;
 for(let k=0;k<spokes;k++){
   const a=2*PI*k/spokes;
   patch(sport?0xbeb9ab:0xa8adb2,3,3,(u,v)=>{
     const b=a+(u-.5)*(.487-v*.376)+v*(sport?.29:.191),r=.121+.515*v;
     return [.27+.083*sin(v*PI/2)+.047*sin(PI*u),r*cos(b),r*sin(b)]
   });
   if(sport){
     box(0x60656c,.32,.427*cos(a),.427*sin(a),.085,.493,.057,a+.065);
     box(seal,.396,.152*cos(a),.152*sin(a),.026,.044,.045,a)
   }
 }
 if(sport){
   disc(steel,.367,0,0,.184,.045);
   disc(seal,.4,0,0,.092,.031)
 }else{
   patch(0x969799,12,2,(u,v)=>{
     const a=2*PI*u,r=.175*v;
     return [.346+.044*(1.-v*v),r*cos(a),r*sin(a)]
   });
   patch(0x202025,10,1,(u,v)=>{
     const a=2*PI*u;return [.394,.064*v*cos(a),.064*v*sin(a)]
   });
   for(let k=0;k<5;k++){
     const a=k*PI*2/5;
     box(seal,.379,.119*cos(a),.119*sin(a),.031,.039,.04,a)
   }
   patch(0x25262b,19,1,(u,v)=>{
     const a=2*PI*u,r=.512+.065*v;return [.272,r*cos(a),r*sin(a)]
   })
 }
 return w.geometry()
}

// Acceleration loads the springs. Curvature comes from the distance the
// tyres actually covered along the route, including a detour around a car.
export function axleMotion(b,dt){
 const pace=b.speed??(b.kick||b.pace);
 if(b.lastYaw!=null&&!dt)return;
 if(b.lastYaw==null){
   b.steer=b.pitch=b.roll=b.dive=b.tilt=0
 }else{
   const yaw=b.yaw-b.lastYaw,arc=Math.atan2(sin(yaw),cos(yaw));
   const run=(b.travel-b.lastTravel)*b.direction;
   const curvature=abs(run)>.0001&&abs(arc)<.52?arc/run:0;
   const limit=(x,r)=>max(-r,Math.min(r,x));
   const acceleration=limit((pace-b.lastPace)/dt,5.5);
   const pitch=acceleration*.0073,roll=limit(-pace*pace*curvature*.006,.041);
   b.steer+=(limit(Math.atan(2.44*curvature),.54)-b.steer)*(1-Math.exp(-dt*12));
   const steps=Math.ceil(dt*60),h=dt/steps;
   for(let i=0;i<steps;i++){
     b.dive+=((pitch-b.pitch)*134-b.dive*15.2)*h;b.pitch+=b.dive*h;
     b.tilt+=((roll-b.roll)*117-b.tilt*14.6)*h;b.roll+=b.tilt*h
   }
 }
 b.lastYaw=b.yaw;b.lastTravel=b.travel;b.lastPace=pace
}

export function streetFleet(T,batch,finish,bulbs,count,hand=-1){
 const glow=batch();lenses(glow);
 // The brake signal must not tint the headlights at the other end.
 const lamps=bulbs.clone();
 lamps.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
     '#include <color_vertex>\nif(position.z<0.)vColor.xyz=color.rgb;')
 };
 const convoy=new T.Group(),beacons=new T.InstancedMesh(glow.geometry(),lamps,count);
 const colour=new T.Color(),hub=new T.Object3D(),chassis=new T.Object3D();
 const glass=finish.clone();
 glass.onBeforeCompile=shader=>{
   finish.onBeforeCompile(shader);
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
     'diffuseColor.a=mix(diffuseColor.a,1.,smoothstep(22.,32.,length(vViewPosition)));\n#include <opaque_fragment>')
 };
 glass.customProgramCacheKey=()=>finish.customProgramCacheKey()+'-windscreen';
 glass.side=T.FrontSide;glass.transparent=true;glass.depthWrite=false;glass.opacity=.344;
 const interior=cabins(T,batch,count,hand);
 convoy.add(interior.mesh);
 const palette=[0x354354,0xc99736,0x9a9da2,0x651f17,0x295951,0x44597c,0xccbdb0,0x333538,0x964835,0x555e61,0x257272,0xd2b378,0x9f251c,0x778994,0x214889,0xd4d7d6];
 const bodies=[false,true].map(estate=>{
   const skin=batch(),panes=batch();shell(skin,estate,panes);
   const mesh=new T.InstancedMesh(skin.geometry(),finish,count/2);
   const windows=new T.InstancedMesh(panes.geometry(),glass,count/2);
   windows.instanceMatrix=mesh.instanceMatrix;
   mesh.castShadow=mesh.receiveShadow=true;convoy.add(mesh,windows);return mesh
 });
 const wheels=new T.InstancedMesh(alloyWheel(batch,false),finish,count*4);
 convoy.add(wheels);
 const instances=[];
 for(let i=0;i<count;i++){
   const body=bodies[(i+(i>>1))%2],index=i>>1;
   body.setColorAt(index,colour.set(palette[i]));
   instances.push({body,index})
 }
 const meshes=[...convoy.children,beacons];
 for(const mesh of meshes)mesh.frustumCulled=false;
 function pose(i,root,b,braking,dt,p){
   const {body,index}=instances[i];
   axleMotion(b,dt);
   chassis.rotation.set(b.pitch,0,b.roll);
   chassis.position.set(.47*b.roll,0,-.47*b.pitch);
   chassis.updateMatrix();chassis.matrix.premultiply(root);
   body.setMatrixAt(index,chassis.matrix);beacons.setMatrixAt(i,chassis.matrix);
   if(i===0)interior.mesh.count=0;
   if((p.x-b.x)**2+(p.z-b.z)**2<36**2)interior.place(interior.mesh.count,chassis.matrix,i,b,dt,p);
   beacons.setColorAt(i,colour.setRGB(braking?2.55:.81,braking?1.71:1,1));
   let k=4*i;
   for(const s of [-1,1])for(const a of [-1,1]){
     hub.position.set(.826*s,.321,1.22*a);hub.scale.setScalar(.321);
     const turn=Math.tan(b.steer);
     hub.rotation.set(-b.travel*b.direction/.321,a<0?Math.atan(turn/(1+s*.826*turn/2.44)):0,0,'YXZ');
     if(s<0)hub.rotateY(PI);
     hub.updateMatrix();wheels.setMatrixAt(k++,hub.matrix.premultiply(root))
   }
   if(i===count-1){
     for(const m of meshes)m.instanceMatrix.needsUpdate=true;
     beacons.instanceColor.needsUpdate=interior.mesh.instanceColor.needsUpdate=true
   }
 }
 return {convoy,beacons,pose}
}

export function vehicleParts(T){
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,20),d=new T.Object3D(),c=new T.Color(),pt=new T.Vector3();
 function batch(){
   const positions=[],colours=[],surfaces=[];
   function vertex(x,y,z){positions.push(x,y,z);colours.push(c.r,c.g,c.b)}
   function part(shape,tint,x,y,z,w,h,l,pitch=0,yaw=0,roll=0){
     d.rotation.set(pitch,yaw,roll,'YXZ');d.position.set(x,y,z);d.scale.set(w,h,l);d.updateMatrix();
     c.set(tint);
     for(const i of shape.index.array){
       pt.fromBufferAttribute(shape.attributes.position,i).applyMatrix4(d.matrix);
       vertex(pt.x,pt.y,pt.z)
     }
   }
   function box(...args){part(cube,...args)}
   function disc(tint,x,y,z,r,h,back=false){part(round,tint,x,y,z,r,h,r,back?PI/2:0,0,back?0:PI/2)}
   function quad(tint,a,b,e,f){
     c.set(tint);
     for(const p of [a,b,e,a,e,f])vertex(...p)
   }
   // Each row describes the width and height of a section along the body.
   function loft(tint,rows,base){
     const segments=rows.map(([z,w,y,a=w])=>[
       [-a,base,z],[-w,y-.054,z],[-w+.065,y,z],[w-.065,y,z],[w,y-.054,z],[a,base,z]
     ]);
     for(let i=1;i<segments.length;i++){
       const prev=segments[i-1],next=segments[i];
       for(let j=0;j<6;j++)quad(tint,prev[j],next[j],next[(j+1)%6],prev[(j+1)%6])
     }
     for(const seg of [segments[0],segments.at(-1).slice().reverse()]){
       quad(tint,seg[0],seg[1],seg[4],seg[5]);quad(tint,seg[1],seg[2],seg[3],seg[4])
     }
   }
   // Keep the vertices shared within each curved surface, with a hard
   // normal split wherever two separate panels meet.
   function patch(tint,n,m,sample,tag=0){surfaces.push({tint,n,m,sample,tag})}
   function geometry(){
     const g=new T.BufferGeometry();
     if(surfaces.length){
       const indices=Array.from({length:positions.length/3},(_,i)=>i);
       const parts=surfaces.some(s=>s.tag)?new Uint8Array(surfaces.reduce((k,s)=>k+(s.n+1)*(s.m+1),positions.length/3)):null;
       for(const {tint,n,m,sample,tag} of surfaces){
         c.set(tint);
         if(tag)parts.fill(tag,positions.length/3,positions.length/3+(n+1)*(m+1));
         for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
           const k=positions.length/3;
           vertex(...sample(i/n,j/m));
           if(i&&j)indices.push(k-m-2,k-1,k,k,k-m-1,k-m-2)
         }
       }
       g.setIndex(indices);
       if(parts)g.setAttribute('part',new T.BufferAttribute(parts,1));
     }
     g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
     g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();
     return g
   }
   return {box,disc,loft,quad,patch,geometry}
 }
 return {batch,dispose(){cube.dispose();round.dispose()}}
}
