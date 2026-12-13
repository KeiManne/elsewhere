// The customs station and its ferry are built on the first interception only.
// They share a frame fixed to the camera at the moment contact is lost.
export function patrol(T,scene,camera,api,skiff){
 const {PI,sin,cos,pow,max,min}=Math;
 const stage=new T.Group(),station=new T.Group(),ferry=new T.Group();
 stage.add(station,ferry);scene.add(stage);
 const cube=new T.BoxGeometry(),spar=new T.Object3D(),pigment=new T.Color();
 const shell=new T.MeshStandardMaterial({roughness:.66,metalness:.28});
 const lit=new T.MeshBasicMaterial({toneMapped:false});
 function mesh(root,geo,color,x,y,z,glow=false){
   const m=(glow?lit:shell).clone();m.color.setHex(color);
   const o=new T.Mesh(geo,m);o.position.set(x,y,z);root.add(o);return o
 }
 const tau=PI*2;
 let seed=130;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function batch(root,count,m,draw){
   const o=new T.InstancedMesh(cube,m,count);
   for(let j=0;j<count;j++){
     const [x,y,z,w,h,d,angle,c]=draw(j);
     spar.position.set(x,y,z);spar.rotation.set(0,0,angle);spar.scale.set(w,h,d);spar.updateMatrix();
     o.setMatrixAt(j,spar.matrix);o.setColorAt(j,pigment.setHex(c))
   }
   root.add(o)
 }
 // Two massive rotating dry docks leave a slice of stars visible in the centre.
 for(const [r,w,c] of [[62,6,0x282833],[57,1.1,0xa97956],[48,3,0x403d48],[34,3.7,0x2e2934],[31,.36,0xf4894c],[72,.4,0x856757]]){
   mesh(station,new T.TorusGeometry(r,w,10,120),c,0,0,0,r===31)
 }
 const dock=new T.Group();station.add(dock);
 batch(dock,640,shell,j=>{
   const a=j*tau/640,r=61.6+rand()*4;
   return [cos(a)*r,sin(a)*r,rand()*8,7+rand()*9,.7,4+rand()*8,a,[0x554951,0x302932,0x9a8171,0x75645c][j%4]]
 });
 batch(station,18,shell,j=>{
   const a=tau*j/18;return [cos(a)*46,sin(a)*46,-2,31,j%3?1.2:6,4,a,0x494451]
 });
 batch(dock,390,lit,j=>{
   const a=tau*j/390,r=j%6?59:68;
   return [cos(a)*r,sin(a)*r,14,.4,j%6?.56:3,.4,a,j%6?0xffdeb4:0xff4615]
 });
 // Twin freight booms, orange radiator fins and a long band of cabin windows.
 const chunks=[];
 for(const side of [-1,1]){
   for(let j=0;j<24;j++){
     const f=j/24,w=1.1+sin(f*PI)*2.65;
     chunks.push([j-11,side*(2.12+f*.83),0,1.05,w*.79,w,0,j%6===2?0xc98552:j%5?0x827970:0x473f44]);
     if(j>6&&j<18)chunks.push([j-11,side*(2.3+f),w*.42,.64,w*.56,.76,0,0x48414a])
   }
   for(let j=0;j<6;j++)chunks.push([6+j*.64,4.2*side,0,.35,1.8,2.9,.22*side,0xbc552a])
 }
 chunks.push([2,0,0,15,3.6,3.3,0,0x343340],[4,.6,1.1,7,3.1,2.86,0,0x998976],[5,0,-.75,1,14,.82,.29,0x64514a]);
 batch(ferry,chunks.length,shell,i=>chunks[i]);
 batch(ferry,56,lit,i=>[i%28*.57-6,i<28?2.67:-2.67,2.43,.36,.126,.1,0,i%5?0xffdc9f:0xff6250]);
 const beacon=mesh(ferry,new T.SphereGeometry(.43,14,8),0xf35429,-5,0,1.82,true);
 const white=mesh(stage,cube,0xfff3dd,0,0,0,true),rim=mesh(stage,cube,0xff3912,0,0,0,true);
 rim.material.transparent=true;rim.material.opacity=.35;rim.material.blending=T.AdditiveBlending;
 // The stage faces the camera. Keep a brief, soft flare behind the flying metal.
 const core=new T.Mesh(new T.PlaneGeometry(10,7),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{heat:{value:0}},
   vertexShader:`varying vec2 p;
     void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 p;uniform float heat;
     void main(){
       float r=length(p),a=atan(p.y,p.x+.0001);
       float k=r*(1.+.09*sin(7.*a)+.07*sin(13.*a+4.*r));
       float streak=exp(-abs(p.y)*19.-p.x*p.x*.22);
       vec3 c=vec3(1.,.29,.065)*exp(-k*k*.53)+vec3(1.,.88,.58)*(exp(-3.*k*k)+streak);
       gl_FragColor=vec4(c,heat);
     }`
 }));
 stage.add(core);
 const shards=new T.InstancedMesh(cube,lit,180);stage.add(shards);shards.frustumCulled=false;
 const pieces=Array.from({length:180},(_,i)=>{
   const metal=i%4===0,a=rand()*tau,s=rand()*5+1.3;
   shards.setColorAt(i,pigment.setHex(metal?[0xc33e26,0xffead3,0x482c27][i%3]:[0xff5c1e,0xffcf82,0xffefb4][i%3]));
   return {a,x:cos(a)*s,y:sin(a)*s,z:rand()*5-3,r:.02+rand()*.042,metal}
 });
 const start=new T.Vector3(),end=new T.Vector3(),origin=new T.Vector3();
 const unit=new T.Vector3(0,0,1);
 const light=new T.DirectionalLight(0xffe5cc,2.9);
 light.position.set(-80,80,50);stage.add(light,light.target);
 let age=0,escort=null;
 return {
   start(squadron){
     escort=squadron;
     ferry.visible=station.visible=!escort;
     age=0;stage.visible=true;stage.position.copy(camera.position);stage.quaternion.copy(camera.quaternion);
     stage.updateMatrixWorld();origin.copy(stage.worldToLocal(skiff.root.position.clone()));
     station.rotation.set(.12,-.48,.44);api.beep(54,1.35);api.beep(86,1.09)
   },
   stop(){stage.visible=false;escort=null},
   frame(dt){
     const prev=age;age+=dt;
     const narrow=min(1,camera.aspect*.96),f=min(1,age/1.52),ease=1-pow(1-f,3);
     station.position.set(-45*narrow,65+(api.reduced?0:(1-ease)*138),-174);
     station.rotation.y=-.46-.19*f;dock.rotation.z=age*.078;
     ferry.position.set(10*narrow+(api.reduced?0:(1-ease)*60),7.6,-31+f*4);
     ferry.rotation.set(-.22,-.39,.21-f*.12);ferry.scale.setScalar(min(1,.54+narrow*.56));
     skiff.root.position.copy(stage.localToWorld(end.copy(origin).addScaledVector(unit,-age*1.8)));
     const impact=age-1.99;
     skiff.root.visible=impact<0;
     if(prev<1.58&&age>=1.58)api.beep(274,.27);
     if(prev<1.99&&age>=1.99){api.beep(57,.51);api.beep(34,.85)}
     const charge=min(1,max(0,(age-.96)*1.67));
     beacon.scale.setScalar(.4+charge*1.94);
     if(escort){
       escort.approach(skiff.root.position,5+age);
       stage.worldToLocal(start.copy(escort.lead.position))
     }else start.copy(beacon.position).applyMatrix4(ferry.matrix);
     end.copy(origin);end.z-=age*1.8;
     for(const b of [rim,white]){
       b.visible=age>1.58&&age<2.1;
       if(!b.visible)continue;
       const width=b===white?.07:.36,gap=start.distanceTo(end)*min(1,(age-1.58)/.41);
       b.position.subVectors(end,start).normalize();b.quaternion.setFromUnitVectors(unit,b.position);
       b.position.multiplyScalar(gap/2).add(start);b.scale.set(width,width,gap)
     }
     core.visible=impact>=0&&impact<.14;shards.visible=impact>=0;
     if(impact>=0){
       core.position.copy(end);core.material.uniforms.heat.value=max(0,1-impact/.14)*(api.reduced?.16:1);
       // The clock drops to 14% on impact. Break apart immediately, then coast.
       const rush=Math.exp(-impact*11),travel=(.14+1.16*(1-rush)+impact*.72)*(api.reduced?.32:1);
       pieces.forEach(({a,x,y,z,r,metal},i)=>{
         const d=travel*(metal?.68:1);
         spar.position.set(x*d+end.x,y*d+end.y,z*d+end.z);
         if(metal){
           spar.rotation.set(i+impact*9,i*.44,7*impact);spar.scale.set(r*3,r*1.3,r*6)
         }else{
           spar.rotation.set(0,0,a);spar.scale.set(r*(3+13*rush),r,r).multiplyScalar(max(0,1-impact*2.25))
         }
         spar.updateMatrix();shards.setMatrixAt(i,spar.matrix)
       });
       shards.instanceMatrix.needsUpdate=true
     }
     return age
   }
 }
}
