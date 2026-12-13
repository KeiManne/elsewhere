const {cos,sin,min,max,PI}=Math;

// A ring of sole impressions. Ejected dust follows ballistic arcs in low gravity.
export function tracks(T,scene,ground,rand,ice=false){
 const c=document.createElement('canvas');c.width=64;c.height=128;
 const brush=c.getContext('2d');brush.fillStyle=ice?'#224969':'#171720';brush.beginPath();
 brush.roundRect(8,7,48,114,19);brush.fill();brush.fillStyle=ice?'#8fc5dd':'#53525b';
 for(let i=0;i<9;i++)brush.fillRect(12,16+i*11,40,5);
 const printMap=new T.CanvasTexture(c);printMap.colorSpace=T.SRGBColorSpace;
 const tread=new T.InstancedMesh(new T.PlaneGeometry(.177,.343).rotateX(-PI/2),
   new T.MeshBasicMaterial({map:printMap,transparent:true,depthWrite:false,opacity:ice?.46:.61,polygonOffset:true,polygonOffsetFactor:-1}),128);
 tread.count=0;tread.frustumCulled=false;
 const geo=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(480*3),3);
 geo.setAttribute('position',p);
 const motes=new T.Points(geo,new T.PointsMaterial({color:ice?0xdaf4ff:0xfff4db,size:ice?.029:.012,opacity:.54,transparent:true,depthWrite:false}));
 motes.frustumCulled=false;geo.setDrawRange(0,0);scene.add(tread,motes);
 const dummy=new T.Object3D(),normal=new T.Vector3(),dust=[];let step=0;
 function kick(x,z,power){
   for(let i=0;i<power*17&&dust.length<480;i++){
     const a=rand()*6.28;
     const speed=(.11+rand()**2*.66)*(power>2?3:1);
     dust.push({x,y:ground(x,z)+.06,z,dx:cos(a)*speed,dz:sin(a)*speed,dy:.3+rand()*.96})
   }
 }
 function print({x,z,ux,uz,side},reduced){
   const dx=(ground(x+.058,z)-ground(x-.058,z))/.116;
   const dz=(ground(x,z+.092)-ground(x,z-.092))/.184;
   dummy.position.set(x,ground(x,z)+.009,z);
   dummy.quaternion.setFromUnitVectors(dummy.up,normal.set(-dx,1,-dz).normalize());
   dummy.rotateY(Math.atan2(-ux,-uz)-side*.08);dummy.updateMatrix();
   tread.setMatrixAt(step++%128,dummy.matrix);tread.count=min(128,step);tread.instanceMatrix.needsUpdate=true;
   if(!reduced)kick(x,z,1)
 }
 function update(dt){
   if(!dust.length)return;
   for(let i=dust.length-1;i>=0;i--){
     const a=dust[i];a.x+=dt*a.dx;a.z+=dt*a.dz;if(ice)a.dx+=(2.2-a.dx)*dt*1.6;
     a.dy-=dt*(ice?3.7:1.62);a.y+=a.dy*dt;
     if(a.dy<0&&a.y<ground(a.x,a.z))dust.splice(i,1)
   }
   for(let i=0;i<dust.length;i++){const a=dust[i];p.setXYZ(i,a.x,a.y,a.z)}
   p.needsUpdate=true;geo.setDrawRange(0,dust.length)
 }
 return {kick,print,update}
}

// Each spring reaches the rendered triangle under its shoe. These four
// contact points also seed the first grains to leave the landing site.
export function landingGear(T,scene,ground,feet){
 const pads=new T.InstancedMesh(new T.CylinderGeometry(.132,.167,.049,12),new T.MeshStandardMaterial({color:0x353039,roughness:.57}),4);
 const legs=new T.InstancedMesh(new T.CylinderGeometry(.035,.048,1,9),new T.MeshStandardMaterial({color:0xb68b57,metalness:.5,roughness:.32}),4);
 for(const part of [pads,legs]){
   part.frustumCulled=false;part.castShadow=part.receiveShadow=true;scene.add(part)
 }
 const d=new T.Object3D();
 return (root,extension,touch)=>{
   pads.visible=legs.visible=extension>.002;
   if(!pads.visible)return;
   for(let i=0;i<4;i++){
     d.position.set(i%2?.684:-.684,.51,i<2?.878:-.88).applyQuaternion(root.quaternion).add(root.position);
     const {x,y,z}=d.position;
     const bed=ground(x,z)+.018;
     const length=max(.03,min(.56*extension,y-bed));
     d.position.y=y-length;d.scale.set(extension,extension,extension);
     d.updateMatrix();pads.setMatrixAt(i,d.matrix);
     d.position.y=y-length*.5;d.scale.set(1,length,1);
     d.updateMatrix();legs.setMatrixAt(i,d.matrix);
     if(touch)feet.kick(x,z,5)
   }
   pads.instanceMatrix.needsUpdate=legs.instanceMatrix.needsUpdate=true
 }
}
