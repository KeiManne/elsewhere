// The sedans and estate cars share an axle spacing, headlamp height and
// bumper line. All dimensions are inside the same collision hull.
const {sin,cos,sqrt,PI,abs,max}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const paint=0xffffff,seal=0x15161c,steel=0x8b9196,glass=0x1c3043;

export function shell(body,estate){
 const {patch,box}=body;
 const radius=z=>.91+.028*sin(PI*z/2.44)**2-.136*max(0,(abs(z)-1.57)/.32)**2;
 const sill=z=>.246+sqrt(max(0,.417**2-(abs(z)-1.22)**2));
 const belt=z=>.831+.051*z-.097*max(0,(-z-1.36)/.56)**1.4;
 const flank=(y,z)=>radius(z)-.5*(y-.59)**2;
 const x=z=>flank(belt(z),z);
 const deck=(q,z)=>belt(z)+.064*(1-q**6);
 const edge=(s,q)=>s*(1.932-.061*q**4);
 const top=estate?1.432:1.338,tail=estate?1.204:.61,end=estate?1.671:1.388;
 box(seal,0,.309,0,1.50,.184,3.65);
 for(const s of [-1,1]){
   // Continuous shoulder, wheel openings and front/rear valances.
   patch(paint,38,5,(u,v)=>{
     const z=(2*u-1)*1.871,y=mix(sill(z),belt(z),v);
     return [s*flank(y,z),y,z]
   });
   for(const axle of [-1,1])patch(seal,12,1,(u,v)=>{
     const z=1.22*axle+.417*cos(PI*u),y=sill(z);
     return [s*mix(.722,flank(y,z),v),y,z]
   });
   const from=s>0?end:-1.058;
   patch(paint,12,4,(u,v)=>{
     const q=u*2-1,z=mix(from,s*1.871,v);
     return [q*x(z),deck(q,z),mix(from,edge(s,q),v)]
   });
   patch(paint,12,6,(u,v)=>{
     const q=u*2-1,z=s*1.871,y=mix(.246,deck(q,z),v);
     return [q*flank(y,z),y,edge(s,q)+s*.024*sin(PI*v)]
   });
   patch(paint,2,12,(u,v)=>{
     const z=mix(-1.058,end,v);
     return [s*mix(.831,x(z),u),deck(mix(.831/x(z),1,u),z),z]
   });
   const pane=(u,v,lift=0)=>{
     const z=mix(mix(-1.058,-.437,v),mix(end,tail,v),u);
     return [s*(.832+lift-.146*v+.019*sin(PI*v)),mix(deck(.831/x(z),z),top,v),z]
   };
   patch(glass,8,4,pane);
   for(const [a,b,tint] of [[0,.043,paint],[.043,.062,seal],[.486,.523,seal],[.815,.842,seal],[.923,.937,seal],[.937,1,paint]]){
     patch(tint,1,4,(u,v)=>pane(mix(a,b,u),v,.014))
   }
   for(const [a,b,tint] of [[0,.058,seal],[.056,.078,steel],[.913,.962,seal],[.96,1,paint]]){
     patch(tint,8,1,(u,v)=>pane(u,mix(a,b,v),.012))
   }
   // Windscreens roll into the roof and taper towards both pillars.
   const screen=(u,v,rise=0)=>{
     const q=u*2-1,z=mix(from,s>0?tail:-.437,v);
     return [q*mix(.831,.686,v),mix(deck(.831*q/x(from),from),top+.037*(1-q**4),v),z+s*(.04*(1-q*q)*sin(v*PI)+rise)]
   };
   patch(glass,12,4,screen);
   for(const edge of [0,.947])patch(paint,2,4,(u,v)=>screen(edge+.053*u,v,.011));
   for(const edge of [.052,.933])patch(seal,1,4,(u,v)=>screen(edge+.015*u,v,.012));
   for(const edge of [0,.92])patch(seal,12,1,(u,v)=>screen(u,edge+.08*v,.009));
   if(s>0){
     for(let r=0;r<6;r++)patch(0x373338,6,1,(u,v)=>screen(.067+.866*u,.177+.115*r+.013*v,.009));
     patch(0x972319,4,1,(u,v)=>screen(.367+.266*u,.935+.036*v,.026))
   }else{
     for(const side of [-1,1])patch(seal,4,1,(u,v)=>screen(.315+side*.21+.32*u,.062+.081*u+.025*v,.022))
   }
   for(const z of [-.055,.773])box(steel,s*(flank(.768,z)+.003),belt(z)-.085,z,.026,.024,.166);
   for(const z of [-.792,.168,.911])patch(seal,1,4,(u,v)=>{
     const y=mix(sill(z),belt(z),v);return [s*(flank(y,z)+.003),y,z+u*.012]
   });
   box(seal,s*.892,.279,0,.081,.085,1.593);
   box(paint,s*.887,.924,-.743,.159,.081,.142);
   box(steel,s*.895,.926,-.67,.121,.055,.017);
   if(estate)box(seal,s*.541,top+.035,.453,.039,.046,1.686);
   box(0x38111b,s*.566,.764,1.909,.466,.142,.105);
   box(0x52141a,s*.663,.767,1.88,.278,.118,.086,0,s*.38);
   box(seal,s*.584,.561,-1.906,.462,.123,.118);

   box(seal,s*.556,.293,1.924,.172,.065,.073);
   box(steel,s*.748,.478,1.911,.107,.016,.09);
   box(0x50171c,s*.724,.423,1.914,.126,.034,.091);
   box(steel,s*.556,.286,1.966,.16,.019,.018)
 }
 patch(paint,10,5,(u,v)=>[(2*u-1)*.686,top+.037*(1-(2*u-1)**4)+.025*sin(v*PI),mix(-.437,tail,v)]);
 patch(seal,12,2,(u,v)=>{
   const q=2*u-1;return [.748*q,.233+.136*v+.048*q*q,1.972-.061*q**4]
 });
 patch(paint,12,3,(u,v)=>{
   const q=2*u-1;return [.786*q,.384+.093*v+.017*q*q,1.974-.063*q**4+.027*sin(PI*v)]
 });
 patch(seal,12,2,(u,v)=>{
   const q=2*u-1;return [.788*q,.241+.117*v+.024*q*q,-1.964+.068*q**4-.021*sin(PI*v)]
 });
 if(estate){
   box(paint,0,top+.014,tail+.036,1.385,.057,.192);
   box(seal,0,top-.019,tail+.073,1.355,.022,.127)
 }
 box(seal,0,.329,-1.942,1.41,.141,.053);
 box(seal,0,.536,-1.955,.691,.127,.046);
 for(let k=0;k<3;k++)box(steel,0,.497+.039*k,-1.981,.63,.009,.008);
 box(seal,0,.314,1.963,1.072,.091,.028);
 box(steel,0,.773,1.961,.712,.018,.016);
 for(const s of [-1,1]){
   const y=s>0?.621:.35;
   box(seal,0,y,1.961*s,.466,.172,.025);
   box(0xa89e8a,0,y,1.977*s,.431,.133,.015);
   for(const q of [-.131,-.088,-.024,.025,.092,.126]){
     box(seal,q,y,1.987*s,.017,.074,.004);
     box(seal,q+.011,y+(q<0?.029:-.024),1.987*s,.029,.012,.004)
   }
 }
}

export function lenses(batch){
 const {box}=batch;
 for(const s of [-1,1]){
   box(0xcb1710,s*.577,.787,1.969,.397,.069,.012);
   box(0xff5a35,s*.594,.811,1.978,.38,.019,.006);
   box(0xff8b39,s*.76,.76,1.978,.047,.067,.01);
   box(0xffca86,s*.581,.553,-1.975,.384,.048,.01);
   box(0xfff2d8,s*.629,.577,-1.98,.22,.043,.012);
   box(0xfff5e6,s*.522,.577,-1.98,.034,.082,.011)
 }
}

export function alloyWheel(batch,sport){
 const w=batch(),{patch,box,disc}=w;
 const profile=[[0,-.349],[.79,-.349],[.958,-.321],[1,-.244],[1,.245],[.963,.327],[.809,.36],[.707,.364],[.68,.39],[.611,.39],[.592,.234],[0,.234]];
 const finish=[seal,0x242631,0x191b21,0x16171c,0x17171c,0x212228,0x15161c,0x43474d,0xa2a7ac,0x65676d,0x27282c];
 for(let i=1;i<profile.length;i++)patch(finish[i-1],sport?28:14,1,(u,v)=>{
   const [r,x]=profile[i-1+v],a=u*2*PI;
   return [x,r*cos(a),r*sin(a)]
 });
 const spokes=sport?5:7;
 for(let k=0;k<spokes;k++){
   const a=2*PI*k/spokes;
   patch(sport?0xbeb9ab:steel,2,sport?3:1,(u,v)=>{
     const b=a+(u-.5)*(.61-v*.449)+v*.29,r=.121+.515*v;
     return [.309+.052*sin(v*PI/2)+.018*sin(PI*u),r*cos(b),r*sin(b)]
   });
   if(sport){
     box(0x60656c,.32,.427*cos(a),.427*sin(a),.085,.493,.057,a+.065);
     box(seal,.396,.152*cos(a),.152*sin(a),.026,.044,.045,a)
   }
 }
 if(sport){
   disc(steel,.367,0,0,.184,.045);
   disc(seal,.4,0,0,.092,.031)
 }else box(steel,.283,0,0,.084,.224,.222);
 return w.geometry()
}

export function streetFleet(T,batch,finish,bulbs,count){
 const glow=batch();lenses(glow);
 // The brake signal must not tint the headlights at the other end.
 const lamps=bulbs.clone();
 lamps.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
     '#include <color_vertex>\nif(position.z<0.)vColor.xyz=color.rgb;')
 };
 const convoy=new T.Group(),beacons=new T.InstancedMesh(glow.geometry(),lamps,count);
 const colour=new T.Color(),hub=new T.Object3D();
 const palette=[0x354354,0xc99736,0x9a9da2,0x651f17,0x295951,0x44597c,0xccbdb0,0x333538,0x964835,0x555e61,0x257272,0xd2b378,0x9f251c,0x778994,0x214889,0xd4d7d6];
 const bodies=[false,true].map(estate=>{
   const skin=batch();shell(skin,estate);
   const mesh=new T.InstancedMesh(skin.geometry(),finish,count/2);
   mesh.castShadow=mesh.receiveShadow=true;convoy.add(mesh);return mesh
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
 function pose(i,root,b,braking){
   const {body,index}=instances[i];
   body.setMatrixAt(index,root);beacons.setMatrixAt(i,root);
   beacons.setColorAt(i,colour.setRGB(braking?2.55:.81,braking?1.71:1,1));
   let k=4*i;
   for(const s of [-1,1])for(const a of [-1,1]){
     hub.position.set(.826*s,.321,1.22*a);hub.scale.setScalar(.321);
     hub.rotation.set(-b.travel*b.direction/.321,s<0?PI:0,0,'XYZ');
     hub.updateMatrix();wheels.setMatrixAt(k++,hub.matrix.premultiply(root))
   }
   if(i===count-1){
     for(const m of meshes)m.instanceMatrix.needsUpdate=true;
     beacons.instanceColor.needsUpdate=true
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
   function patch(tint,n,m,sample){surfaces.push({tint,n,m,sample})}
   function geometry(){
     const g=new T.BufferGeometry();
     if(surfaces.length){
       const indices=Array.from({length:positions.length/3},(_,i)=>i);
       for(const {tint,n,m,sample} of surfaces){
         c.set(tint);
         for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
           const k=positions.length/3;
           vertex(...sample(i/n,j/m));
           if(i&&j)indices.push(k-m-2,k-1,k,k,k-m-1,k-m-2)
         }
       }
       g.setIndex(indices)
     }
     g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
     g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.computeVertexNormals();
     return g
   }
   return {box,disc,loft,quad,patch,geometry}
 }
 return {batch,dispose(){cube.dispose();round.dispose()}}
}
