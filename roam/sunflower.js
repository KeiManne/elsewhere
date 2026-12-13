const {sin,cos,PI,min,max}=Math;
const smooth=(a,b,x)=>{const u=min(1,max(0,(x-a)/(b-a)));return u*u*(3-2*u)};

// Two ranks of cupped rays and a seed head laid out on a golden spiral.
// The petal's centre ridge catches the low sun even when seen edge on.
function sunflower(T){
 const flower=new T.Group(),dummy=new T.Object3D(),tint=new T.Color();
 const geo=new T.PlaneGeometry(1,1,8,13),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
   const u=p.getX(i)*2,v=p.getY(i)+.5;
   const edge=(.14+.86*Math.sin(PI*v)**.67)*(1-.23*v);
   p.setXYZ(i,u*edge*.047+.009*v*v,.065+.276*v,
     .021*sin(PI*v)+.019*u*u*edge+.007*cos(u*PI*3)*edge-.029*v*v*v)
 }
 geo.computeVertexNormals();
 const petals=new T.InstancedMesh(geo,new T.MeshStandardMaterial({
   side:T.DoubleSide,roughness:.77,emissive:0x893101
 }),39);
 for(let i=0;i<petals.count;i++){
   const a=i*2.399963,back=i<19;
   dummy.rotation.set((back?-.16:.075)+.159*sin(6.1*a),.22*cos(4.7*a),-a,'ZXY');
   dummy.position.z=back?-.022:0;
   dummy.scale.set(1+.17*cos(5*a),(back?1:.87)+.12*sin(i*87.353),1);
   dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix);
   petals.setColorAt(i,tint.setHex([0xffbb11,0xffdd46,0xff9504,0xffc60a][i%4]))
 }
 petals.castShadow=true;flower.add(petals);
 const heart=new T.Mesh(new T.SphereGeometry(1,22,12),new T.MeshStandardMaterial({color:0x552607,roughness:.92}));
 heart.scale.set(.132,.132,.061);heart.position.z=.033;flower.add(heart);
 const seeds=new T.InstancedMesh(new T.SphereGeometry(1,5,3),new T.MeshLambertMaterial(),387);
 for(let i=0;i<seeds.count;i++){
   const a=i*2.39996323,r=Math.sqrt((i+.5)/seeds.count);
   dummy.position.set(.13*r*sin(a),.13*r*cos(a),.034+.061*Math.sqrt(1-r*r));
   dummy.scale.set(.006,.006,.01);dummy.rotation.set(.9*r,0,-a,'ZXY');
   dummy.updateMatrix();seeds.setMatrixAt(i,dummy.matrix);
   seeds.setColorAt(i,tint.setHex(r>.87?(i%3?0xffb424:0xc86c10):[0x783519,0xae6316,0x4a2311][i%3]))
 }
 flower.add(seeds);
 return flower
}

function wateringCan(T,scene){
 const can=new T.Group();scene.add(can);
 const copper=new T.MeshStandardMaterial({color:0xc46c3b,roughness:.41,metalness:.32});
 const ring=new T.MeshStandardMaterial({color:0xf8bf75,roughness:.36,metalness:.21});
 function fit(shape,m,x,y,z){
   const part=new T.Mesh(shape,m);part.position.set(x,y,z);part.castShadow=true;can.add(part);return part
 }
 fit(new T.CylinderGeometry(.127,.141,.25,23),copper,0,.129,0);
 fit(new T.CylinderGeometry(.115,.115,.006,23),new T.MeshLambertMaterial({color:0x512f22}),0,.254,0);
 for(const y of [.026,.226,.256])fit(new T.TorusGeometry(.14-.055*y,.007,6,29),ring,0,y,0).rotation.x=PI/2;
 fit(new T.TorusGeometry(.116,.012,6,21,-PI),copper,.113,.144,0).rotation.z=PI*.48;
 const tip=new T.Vector3(-.422,.379,0),base=new T.Vector3(-.092,.063,0);
 const spout=fit(new T.CylinderGeometry(.016,.052,base.distanceTo(tip),12),copper,0,0,0);
 spout.position.lerpVectors(base,tip,.5);
 spout.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tip.clone().sub(base).normalize());
 const drops=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshPhongMaterial({color:0xb6dcef,specular:0xffffff,transparent:true,opacity:.84}),27);
 drops.frustumCulled=false;scene.add(drops);
 const dot=new T.Object3D(),nozzle=new T.Vector3();
 return progress=>{
   const rise=smooth(0,.27,progress)*(1-smooth(.68,.967,progress));
   const tilt=smooth(.147,.336,progress)*(1-smooth(.647,.815,progress));
   can.position.set(2.036-.033*rise,.016+1.342*rise,-3.467-.109*rise);can.rotation.z=1.13*tilt;
   drops.visible=progress>.272&&progress<.851;
   if(!drops.visible)return;
   nozzle.copy(tip).applyQuaternion(can.quaternion).add(can.position);
   for(let i=0;i<drops.count;i++){
     const t=(progress*4.97+i/27)%1;
     const f=progress-.219*t;
     const size=f>.269&&f<.632?.008+.003*sin(i*357):0;
     dot.position.set(nozzle.x-.172*t+.034*sin(7*i)*t,nozzle.y-.648*t*t,nozzle.z-.183*t+.067*t*cos(i*.8));
     dot.scale.set(size,size*(1.6+2.4*t),size);dot.updateMatrix();drops.setMatrixAt(i,dot.matrix)
   }
   drops.instanceMatrix.needsUpdate=true
 }
}

export function garden(T,scene,api,texture,image){
 const bloom=new T.Group(),flower=sunflower(T);
 bloom.position.set(1.26,.545,-3.79);scene.add(bloom);
 const stem=new T.Mesh(new T.CylinderGeometry(.013,.023,1.048,11),new T.MeshLambertMaterial({color:0x607131}));
 stem.position.y=.51;bloom.add(stem);bloom.add(flower);flower.position.y=1.046;
 const tag=texture(640,340,(c,w,h)=>{
   c.fillStyle='#ffedc9';c.fillRect(0,0,w,h);
   for(let i=0;i<5400;i++){c.fillStyle=i%3?'#a4743726':'#fffeed87';c.fillRect(i*29.262%w,i*71.017%h,2,2)}
   c.fillStyle='#40241c';c.font='italic 84px Georgia';c.textAlign='center';
   c.translate(319,119);c.rotate(-.034);c.fillText('Building a',1,0);c.fillText('beautiful garden.',0,98,578);
   c.fillStyle='#b8351b';
   for(const path of document.querySelectorAll('.km path')){
     c.save();c.translate(202,138);c.scale(.091,.091);c.fill(new Path2D(path.getAttribute('d')));c.restore()
   }
   c.fillStyle='#a47533';c.beginPath();c.arc(3,-93,13,0,2*PI);c.fill()
 });
 const marker=image(tag,1.26,.945,-3.308,.44,.234,-.07,-.395);
 const stake=new T.Mesh(new T.BoxGeometry(.021,.615,.024),new T.MeshLambertMaterial({color:0xc89557}));
 stake.position.set(1.263,.68,-3.522);stake.rotation.x=.569;scene.add(stake);
 const pour=wateringCan(T,scene);
 let grown=api.has('sunflower'),progress=grown?1:0,focus=false;
 return {
   label:()=>grown?'Look at the sunflower':'Water the plant',
   use(){
     if(!grown){
       grown=true;api.foley('pour',.85);api.discover('sunflower','The sunflower’s open. Have a look outside.')
     }else{api.foley('paper',.56);api.note('“Building a beautiful garden.”')}
     focus=true
   },
   get focus(){return focus},
   update(dt,t,input){
     if(input.x||input.z||input.lookX||input.lookY)focus=false;
     if(grown)progress=api.reduced?1:min(1,progress+dt*.63);
     pour(progress);
     marker.visible=stake.visible=progress>.57;
     marker.position.y=.792+.177*smooth(.57,.96,progress);
     stake.position.y=marker.position.y-.232;
     marker.rotation.z=-.038+(api.reduced?0:.016*sin(t*1.74));
     bloom.visible=grown;
     if(grown){
       const opening=smooth(.337,.974,progress);
       bloom.scale.y=max(.001,opening);
       flower.scale.setScalar(max(.001,smooth(.416,.98,progress)));
       flower.rotation.set(-.155+.918*(1-opening),api.reduced?0:.162*sin(t*.91),.092)
     }
   }
 }
}
