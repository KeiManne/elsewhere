const {cos,sin,min,max,hypot,PI}=Math;

// Hit the loose stones that are actually under the boot. Move those same
// instances until they come to rest on the rendered surface.
export function gravel(T,ground,beds,gravity=1.62){
 const active=new Map(),m=new T.Matrix4(),spin=new T.Quaternion();
 function kick(x,z,power){
   const reach=.29+.24*power;
   for(const bed of beds){
     const data=bed.instanceMatrix.array;
     for(let i=0;i<bed.count;i++){
       const k=16*i,dx=data[k+12]-x,dz=data[k+14]-z,d2=dx*dx+dz*dz;
       if(d2>reach*reach)continue;
       const d=Math.sqrt(d2),id=bed.id*65536+i;
       if(data[k]===0&&data[k+1]===0&&data[k+2]===0)continue;
       if(active.has(id))continue;
       const pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
       m.fromArray(data,k).decompose(pos,rot,scale);
       if(scale.x>.21)continue;
       const speed=(1-d/reach)*(.98+.28*power)/(1+scale.z*15);
       if(speed<.08)continue;
       const u=d?dx/d:1,v=d?dz/d:0;
       active.set(id,{i,bed,pos,rot,scale,dx:u*speed,dz:v*speed,vy:min(1.36,.61*speed),
         axis:new T.Vector3(v,0,-u),rate:speed/max(.05,scale.z)})
     }
   }
 }
 function update(dt){
   for(const [id,a] of active){
     const {pos,rot,scale,bed}=a;
     pos.x+=a.dx*dt;pos.z+=a.dz*dt;pos.y+=dt*(a.vy-.5*gravity*dt);a.vy-=gravity*dt;
     rot.premultiply(spin.setFromAxisAngle(a.axis,a.rate*dt));
     const floor=ground(pos.x,pos.z)-scale.z*.14;
     if(pos.y<floor&&a.vy<0){
       pos.y=floor;
       a.vy*=-.28;a.dx*=.42;a.dz*=.42;a.rate*=.42;
       if(a.vy<.091)active.delete(id)
     }
     bed.setMatrixAt(a.i,m.compose(pos,rot,scale));
     const buffer=bed.instanceMatrix;
     if(buffer.updateRanges.length===48){
       buffer.clearUpdateRanges();buffer.addUpdateRange(0,buffer.array.length)
     }else if(buffer.updateRanges[0]?.count!==buffer.array.length)buffer.addUpdateRange(16*a.i,16);
     buffer.needsUpdate=true
   }
 }
 return {kick,update,recycle(bed,start,count){
   for(const [id,a] of active)if(a.bed===bed&&a.i>=start&&a.i<start+count)active.delete(id)
 }}
}

// Each print conforms to the terrain under its heel, instep and toe.
// Multiply the light already there, including the shadow of the traveller.
function impressions(T,scene,ground,sun,ice){
 const g=new T.BufferGeometry(),stamps=128,cols=3,rows=5,N=cols*rows;
 const xyz=new T.BufferAttribute(new Float32Array(stamps*N*3),3).setUsage(T.DynamicDrawUsage);
 const rowsUV=new T.BufferAttribute(new Float32Array(stamps*N*4),4).setUsage(T.DynamicDrawUsage);
 const index=[];
 for(let j=0;j<stamps;j++)for(let r=0;r<rows-1;r++)for(let c=0;c<cols-1;c++){
   const a=j*N+r*cols+c;
   index.push(a,a+1,a+cols,a+1,a+cols+1,a+cols)
 }
 g.setIndex(index);g.setAttribute('position',xyz);g.setAttribute('sole',rowsUV);g.setDrawRange(0,0);
 const m=new T.ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.SrcAlphaFactor,
   blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{ice:{value:+ice}},
   vertexShader:`attribute vec4 sole;varying vec4 mark;
     void main(){mark=sole;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec4 mark;uniform float ice;
     void main(){
       vec2 p=mark.xy;vec2 light=mark.zw;
       float grit=fract(52.982*fract(dot(floor(p*vec2(20.,47.)),vec2(.06711,.00584))))-.5;
       float waist=.16*exp(-24.*(p.y+.22)*(p.y+.22));
       vec2 q=vec2(p.x*(1.+waist),p.y*1.95);
       vec2 corner=vec2(q.x,q.y-clamp(q.y,-.94,.91));
       float d=length(corner)+.095*grit;
       float trough=1.-smoothstep(.64,.83,d);
       float lip=smoothstep(.66,.82,d)*(1.-smoothstep(.82,.98,d));
       float ray=dot(corner,light);
       float rib=p.y*29.+abs(p.x)*2.5;
       float focus=1.-smoothstep(.04,.14,fwidth(p.y));
       float grooves=(.127*cos(rib)+.19*light.y*sin(rib))*focus;
       float shade=.56+grooves+grit*.12-ray*.19+.16*ice;
       float gain=mix(1.,shade,trough)+lip*(.16+.79*ray);
       gl_FragColor=vec4(gain*mix(vec3(1.),vec3(.73,.9,.99),ice*trough),1.);
       #include <colorspace_fragment>
       float extra=max(0.,gl_FragColor.b-1.);
       gl_FragColor=vec4(gl_FragColor.rgb-extra,extra);
     }`
 });
 const tread=new T.Mesh(g,m);
 tread.frustumCulled=false;scene.add(tread);
 let step=0;
 const light=hypot(sun.x,sun.z)||1;
 return ({x,z,ux,uz,side})=>{
   const angle=Math.atan2(ux,uz)-side*.084,u=sin(angle),v=cos(angle);
   const start=(step++%stamps)*N;
   for(let j=0;j<N;j++){
     const a=j%cols-1,b=Math.floor(j/cols)*.5-1;
     const px=x+.19*b*u-.095*a*v,pz=z+.19*b*v+.095*a*u;
     xyz.setXYZ(start+j,px,ground(px,pz)+.003,pz);
     rowsUV.setXYZW(start+j,a,b,(sun.z*u-sun.x*v)/light,(sun.x*u+sun.z*v)/light)
   }
   xyz.needsUpdate=rowsUV.needsUpdate=true;g.setDrawRange(0,min(stamps,step)*(cols-1)*(rows-1)*6)
 }
}

export function tracks(T,scene,ground,rand,sun,ice=false,stones,gravity=ice?3.7:1.62,tint=ice?0xdaf4ff:0xbab7ae){
 const stamp=impressions(T,scene,ground,sun,ice);
 const grains=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
   new T.MeshLambertMaterial({color:tint}),480);
 grains.receiveShadow=true;grains.count=0;grains.frustumCulled=false;
 grains.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(grains);
 const m=new T.Matrix4(),dust=[];
 function kick(x,z,power,ux=0,uz=0){
   stones?.kick(x,z,power);
   const y=ground(x,z)+.035;
   for(let i=0;i<power*17&&dust.length<480;i++){
     const a=rand()*2*PI;
     const speed=(.11+rand()**2*.66)*(power>2?3:1);
     const r=(ice?.003:.0025)+rand()**3*(ice?.015:.009);
     dust.push({x,y,z,r,dx:(cos(a)-ux*.54)*speed,dz:(sin(a)-uz*.54)*speed,dy:.2+rand()*(power>2?1:.6)})
   }
 }
 function print(foot,reduced){
   stamp(foot);
   if(!reduced)kick(foot.x,foot.z,1,foot.ux,foot.uz)
 }
 function update(dt){
   stones?.update(dt);
   if(!dust.length)return;
   for(let i=dust.length-1;i>=0;i--){
     const a=dust[i];a.x+=dt*a.dx;a.z+=dt*a.dz;if(ice)a.dx+=(2.2-a.dx)*dt*1.6;
     a.y+=dt*(a.dy-gravity*dt*.5);a.dy-=dt*gravity;
     if(a.dy<0&&a.y<ground(a.x,a.z)){dust[i]=dust[dust.length-1];dust.pop()}
   }
   grains.count=dust.length;
   for(let i=0;i<dust.length;i++){
     const a=dust[i];
     grains.setMatrixAt(i,m.makeScale(a.r,a.r*.63,a.r).setPosition(a.x,a.y,a.z))
   }
   grains.instanceMatrix.needsUpdate=true
 }
 return {kick,print,update}
}

// The dust shoe pivots on a ball. The silver rod slides through the
// orange sleeve as the weight comes on. Four of each use one draw.
export function landingGear(T,scene,ground,feet){
 const paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.43});
 const bronze=0xcf8847,rubber=0x2e2928,red=0xa33d23,alloy=0xd3cfc5;
 function lathe(profile,n){
   const points=profile.map(([r,y])=>new T.Vector2(r,y));
   const geo=new T.LatheGeometry(points,n).toNonIndexed(),tint=new T.Color();
   const values=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3);
   for(let i=0;i<values.count;i++){
     tint.set(profile[Math.floor(i/6)%(profile.length-1)][2]);
     values.setXYZ(i,tint.r,tint.g,tint.b)
   }
   geo.setAttribute('color',values);
   const bank=new T.InstancedMesh(geo,paint,4);
   bank.frustumCulled=false;bank.castShadow=bank.receiveShadow=true;scene.add(bank);
   return bank
 }
 const pads=lathe([[0,-.024,rubber],[.154,-.024,rubber],[.17,-.019,rubber],[.17,.002,bronze],
   [.167,.012,bronze],[.151,.015,rubber],[.124,.018,red],[.079,.05,bronze],
   [.064,.05,rubber],[.064,.061,alloy],[.045,.073,rubber],[0,.073]],16);
 const rods=lathe([[0,0,alloy],[.039,0,alloy],[.033,.031,rubber],[.033,.052,bronze],
   [.048,.057,bronze],[.048,.069,rubber],[.034,.074,alloy],[.034,.307,alloy],[0,.307]],10);
 const sleeves=lathe([[0,-.301,rubber],[.058,-.301,bronze],[.063,-.295,bronze],
   [.063,-.267,rubber],[.058,-.267,rubber],[.058,-.255,red],[.061,-.191,alloy],
   [.061,-.18,red],[.061,-.15,alloy],[.061,-.14,rubber],[.064,-.073,bronze],
   [.084,-.059,bronze],[.084,-.02,rubber],[.104,0,rubber],[.104,.056,rubber],[0,.056]],12);
 const d=new T.Object3D(),a=new T.Vector3(),up=new T.Vector3(0,1,0),normal=new T.Vector3();
 const last=new T.Vector3(),facing=new T.Quaternion();
 let prev=-1;
 function place(mesh,i){
   d.updateMatrix();mesh.setMatrixAt(i,d.matrix)
 }
 return (root,extension,touch)=>{
   if(prev===extension&&last.equals(root.position)&&facing.equals(root.quaternion)&&!touch)return;
   last.copy(root.position);facing.copy(root.quaternion);prev=extension;
   pads.visible=rods.visible=sleeves.visible=extension>.002;
   if(!pads.visible)return;
   const size=min(1,extension*2.5),full=.56*extension;
   for(let i=0;i<4;i++){
     a.set(i%2?.684:-.684,.51,i<2?.878:-.88).applyQuaternion(facing).add(last);
     const {x,y,z}=a,bed=ground(x,z)+.024;
     const length=max(.001,min(full,y-bed)),radius=.149;
     const contact=min(1,max(0,1-(y-full-bed)/.08));
     if(contact){
       const slope=contact/(radius*2);
       normal.set((ground(x-radius,z)-ground(x+radius,z))*slope,1,(ground(x,z-radius)-ground(x,z+radius))*slope).normalize();
       d.quaternion.setFromUnitVectors(up,normal)
     }else d.quaternion.identity();
     d.scale.setScalar(size);d.position.set(x,y-length,z);place(pads,i);
     d.quaternion.identity();d.position.y+=.053*size;
     place(rods,i);
     d.position.y=y;d.scale.set(size,min(size,length/.42),size);place(sleeves,i);
     if(touch&&contact)feet.kick(x,z,5)
   }
   pads.instanceMatrix.needsUpdate=rods.instanceMatrix.needsUpdate=sleeves.instanceMatrix.needsUpdate=true
 }
}
