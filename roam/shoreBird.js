const {sin,cos,PI}=Math;

// A bird faces along +X. Dimensions are for a silver gull. The shorter
// pigeon has a deeper chest, a shorter bill and two bars on each wing.
function plumage(T,pigeon){
 const white=pigeon?0x9295a3:0xfff8ea,back=pigeon?0x777b8b:0xb5c2d0;
 const neck=pigeon?0x455660:0xfff8ed,beak=pigeon?0x413942:0xe04b26;
 const ash=0x222431;
 const c=new T.Color(),parts=[];
 function piece(draw){
   const points=[],colour=[],index=[];
   function point(x,y,z,hex,shade=1){
     points.push(x,y,z);
     c.setHex(hex).multiplyScalar(shade);colour.push(c.r,c.g,c.b);
     return points.length/3-1
   }
   function loft(rows,tint,n=12){
     const start=points.length/3;
     for(const [i,[x,y,ry,rz,hex=tint,z=0]] of rows.entries()){
       for(let j=0;j<n;j++){
         const a=2*PI*j/n;
         const k=point(x,y+ry*sin(a),z+rz*cos(a),hex,.89+.11*sin(a));
         if(!i)continue;
         const next=(j+1)%n+start+i*n;
         index.push(k-n,k,next,k-n,next,next-n)
       }
     }
   }
   function spot(x,y,z,rad,hex){
     loft([[-.99,.12],[-.59,.81],[0,1],[.59,.81],[.99,.12]].map(([a,r])=>
       [x+rad*a,y,rad*r,rad*r,hex,z]),hex,8)
   }
   function vane(a,b,width,hex,tip=hex){
     const q=point(...a,hex,.67);
     let prev;
     for(const [f,r] of [[.34,.95],[.75,1],[.956,.5],[1,.09]]){
       const x=a[0]+f*(b[0]-a[0]),y=a[1]+f*(b[1]-a[1]),z=a[2]+f*(b[2]-a[2]);
       const left=point(x-width[0]*r,y,z-width[1]*r,f>.91?tip:hex,.89);
       point(x,y+.003,z,f>.91?tip:hex);
       point(x+width[0]*r,y,z+width[1]*r,f>.91?tip:hex,.78);
       if(prev){
         for(let k=0;k<2;k++)index.push(prev+k,left+k,left+k+1,prev+k,left+k+1,prev+k+1)
       }else index.push(q,left,left+1,q,left+1,left+2);
       prev=left
     }
   }
   function strip(rows){
     let prev;
     for(const [x,y,z,w,tint] of rows){
       const j=point(x-w,y,z,tint,.69);
       point(x,y+.01,z,tint);point(x+w,y-.004,z,tint,.81);
       if(prev!=null)for(let k=0;k<2;k++)index.push(prev+k,j+k,j+k+1,prev+k,j+k+1,prev+k+1);
       prev=j
     }
   }
   draw(loft,spot,vane,strip);
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   geo.setAttribute('color',new T.Uint8BufferAttribute(colour.map(v=>Math.min(255,Math.round(v*255))),3,true));
   geo.setIndex(index);geo.computeVertexNormals();parts.push(geo)
 }
 piece((loft,spot,vane)=>{
   loft([[-.195,.029,.007,.023,back],[-.129,.014,.039,.046,back],[-.06,.003,.069,.065],
     [.024,0,.083,.077],[.078,.011,.079,.067],[.116,.047,.062,.05,neck],[.134,.072,.046,.039,neck],
     [.15,.087,.018,.024,neck]],white,16);
   for(let i=-5;i<=5;i++){
     const x=i/5;
     vane([-.086,.02,.023*x],[-.24+.018*x*x,.056,.057*x],[0,.012],pigeon?0x515063:back,pigeon?ash:white)
   }
 });
 piece((loft,spot)=>{
   loft([[-.053,0,.016,.024],[-.033,.021,.047,.041],[.002,.023,.052,.046],[.034,.019,.042,.039],
     [.055,.008,.02,.022],[.061,.006,.014,.018]],neck,16);
   const l=pigeon?.081:.119;
   loft([[.043,.008,.012,.018],[.061,.01,.013,.012],[l-.012,.006,.009,.007],[l,-.003,.005,.003],
     [l+.003,-.009,.002,.001]],beak,8);
   for(const s of [-1,1]){
     spot(.022,.031,.041*s,.0092,pigeon?0xeab05e:0xdf7352);
     spot(.023,.032,.044*s,.0074,ash);
     spot(.025,.035,.05*s,.0017,0xffffff)
   }
 });
 for(const s of [-1,1]){
   piece((loft,spot,vane,strip)=>{
     strip([[-.034,.001,0,.111,back],[.006,.031,s*.107,.085,back],
       [.048,.04,s*.2,.057,back],[.036,.035,s*.229,.053,back]]);
     for(let j=0;j<10;j++){
       const t=j/9;
       vane([.039,.023+.016*t,s*(.02+t*.157)],[-.164+.076*t,.003+.021*t,s*(.031+t*.197)],
         [.004,.02],pigeon&&j>6?0x515464:back,white)
     }
   });
   piece((loft,spot,vane,strip)=>{
     strip([[0,0,0,.053,back],[-.009,-.004,.042*s,.055,back],[-.07,-.025,s*.16,.037,pigeon?ash:back],[-.11,-.039,.219*s,.014,ash]]);
     for(let j=0;j<10;j++){
       const t=j/9;
       vane([.031-.055*t,-.012*t,.087*s*t],[-.148+.061*t,-.038-.034*t,s*(.029+.258*t)],
         [.02,.011*s],pigeon||j>4?ash:back,pigeon?0x424456:j===8||j===7?white:ash)
     }
   });
   piece((loft,spot,vane)=>{
     const toe=pigeon?0xbb655d:0xeb602c;
     loft([[-.019,-.049,.011,.006],[-.014,-.046,.024,.006],[0,-.032,.032,.006],[.005,-.01,.008,.005]],toe,6);
     loft([[-.017,-.064,.004,.005],[-.008,-.057,.016,.006],[.003,-.076,.019,.005],[.008,-.088,.005,.003]],toe,6);
     for(let j=-1;j<=1;j++)vane([.004,-.091,0],[.043,-.094,j*.018],[0,pigeon?.0025:.009],toe,0x603733)
   })
 }
 return parts
}

export function birds(T,parent,count=1,pigeon=false){
 const feather=new T.MeshStandardMaterial({vertexColors:true,roughness:.816,side:T.DoubleSide});
 const shapes=plumage(T,pigeon).map(geo=>{
   const mesh=new T.InstancedMesh(geo,feather,count);
   mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(mesh);
   return mesh
 });
 const root=new T.Object3D(),joint=new T.Object3D(),end=new T.Object3D();
 const mat=new T.Matrix4(),hand=new T.Matrix4();
 function pose(index,x,y,z,yaw,pitch,bank,size,spread,beat,look,peck,step,effort=1,ground){
   root.rotation.set(bank,yaw,pitch,'YZX');
   root.scale.set(size*(pigeon?.83:1),size,size*(pigeon?.84:1));
   root.position.set(x,y,z);root.updateMatrix();
   shapes[0].setMatrixAt(index,root.matrix);
   joint.position.set(.126+.049*peck,.099-(pigeon?.13:.089)*peck,0);
   joint.rotation.set(0,look,-1.27*peck,'YZX');joint.scale.setScalar(1);joint.updateMatrix();
   shapes[1].setMatrixAt(index,mat.multiplyMatrices(root.matrix,joint.matrix));
   let j=2;
   for(let s=-1;s<=1;s+=2){
     const stroke=sin(beat)*effort;
     joint.position.set(.017,.043,.054*s);
     joint.rotation.set(s*(.91*(1-spread)-(.823*stroke+.192)*spread),-s*1.236*(1-spread),-.074,'YXZ');
     joint.scale.set(.71+.29*spread,1,.553+.447*spread);joint.updateMatrix();
     hand.multiplyMatrices(root.matrix,joint.matrix);
     shapes[j++].setMatrixAt(index,hand);
     end.position.set(.036,.035,s*.229);
     end.rotation.set(s*(.362*sin(beat-1.46)*effort-.174)*spread,-s*(.234+.23*cos(beat)*spread),.12*(1-spread));
     end.updateMatrix();
     shapes[j++].setMatrixAt(index,mat.multiplyMatrices(hand,end.matrix));
     const lift=Math.max(0,s*step),reach=-1.39*spread+s*.37*step;
     joint.position.set(-.019,-.057+.029*lift,.025*s);
     joint.rotation.set(0,0,reach);
     if(ground!=null&&spread<.92){
       // Fold the ankles under a crouch. The planted toe is a fixed
       // distance from the ground even as the chest pitches to peck.
       const toe=.043*cos(reach)+.094*sin(reach),tip=.043*sin(reach)-.094*cos(reach);
       const floor=(ground-y)/size;
       const low=(floor-sin(pitch)*(pigeon?.83:1)*(toe-.019))/cos(pitch)-tip;
       joint.position.y=Math.max(joint.position.y,low+.009*lift)
     }
     joint.scale.setScalar(1);joint.updateMatrix();
     shapes[j++].setMatrixAt(index,mat.multiplyMatrices(root.matrix,joint.matrix))
   }
 }
 function finish(total){
   for(const m of shapes){
     m.count=total;m.visible=total>0;
     if(total)m.instanceMatrix.needsUpdate=true
   }
 }
 finish(0);
 return {pose,finish}
}
