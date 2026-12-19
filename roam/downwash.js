// Two lift engines throw fans of grit across the terrain. On airless
// worlds they follow arcs all the way back to the ground. In an atmosphere
// the fine fraction slows to the local wind and settles behind the skiff.
const {min,max,sin,cos,abs,sqrt,exp}=Math;
const cap=144;
export function downwash(T,root,{ground,site,stones,soil},sun,foley){
 const air=site.air,g=site.gravity;
 const puffs=[],jets=[new T.Vector3(),new T.Vector3()];
 const cloud=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 const point=new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage);
 const size=new T.InstancedBufferAttribute(new Float32Array(cap*4),4).setUsage(T.DynamicDrawUsage);
 cloud.setAttribute('origin',point);cloud.setAttribute('shape',size);
 const colour=new T.Color(site.tint).multiplyScalar(1.68).lerp(new T.Color(site.haze),air*.32);
 const material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{tint:{value:colour},light:{value:sun}},
   vertexShader:`attribute vec4 origin,shape;
     varying vec3 uvw;varying float opacity,glint;
     uniform vec3 light;
     void main(){
       vec4 centre=modelViewMatrix*vec4(origin.xyz,1.);
       vec2 dir=normalize((mat3(viewMatrix)*vec3(shape.x,0.,shape.y)).xy+vec2(.00001));
       vec2 offset=position.xy*shape.zw;
       centre.xy+=dir*offset.x+vec2(-dir.y,dir.x)*offset.y;
       uvw=vec3(uv*2.-1.,shape.x*31.+shape.y*17.);
       opacity=origin.w*smoothstep(.81,2.28,-centre.z);
       glint=pow(max(0.,dot(normalize(origin.xyz-cameraPosition),light)),4.);
       gl_Position=projectionMatrix*centre;
     }`,
   fragmentShader:`uniform vec3 tint;
     varying vec3 uvw;varying float opacity,glint;
     void main(){
       vec2 uv=uvw.xy;
       float edge=1.-dot(uv,uv);
       if(edge<.0)discard;
       float fold=sin(uv.x*6.1+sin(uv.y*6.6)+uvw.z);
       float eddy=cos(uv.y*19.5-fold*1.5+uv.x*3.+uvw.z);
       float grit=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
       float density=clamp(.82+.27*fold+.22*eddy+.23*grit,0.,1.);
       gl_FragColor=vec4(tint*(.85+.31*fold+.64*glint),edge*edge*density*opacity);
       #include <colorspace_fragment>
     }`
 });
 const haze=new T.Mesh(cloud,material);
 haze.name='Jet wash';haze.frustumCulled=false;cloud.instanceCount=0;root.add(haze);
 let seed=site.seed,emit=0,side=0,kick=0,lifting=false;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function step(dt,rig,load,speed=0){
   const pos=rig.position;
   const h=load>0?max(0,pos.y-ground(pos.x,pos.z)+.11):12;
   const pressure=min(1,load)*max(0,1-h/12)**2;
   for(let i=0;i<2;i++){
     const p=jets[i];
     if(pressure){
       p.set(i?.684:-.684,-h,.57+min(h*.4,1.8)).applyQuaternion(rig.quaternion).add(pos);
       p.y=ground(p.x,p.z);
     }
     soil.jets[i].value.set(p.x,p.y,p.z,pressure)
   }
   kick-=dt;
   if(pressure<.04)lifting=false;
   if(pressure>.34&&kick<=0){
     if(!lifting)foley('skiffLand',.27+.45*air);
     lifting=true;
     for(const p of jets)stones.kick(p.x,p.z,4*pressure);
     kick=.155
   }
   emit+=dt*pressure*(152+min(80,abs(speed)*2));
   for(;emit>=1;emit--){
     if(puffs.length===cap)continue;
     side=1-side;
     const a=rand()*4.1-2.05+rig.rotation.y+(side?1:-1)*1.57;
     const ux=sin(a),uz=cos(a),r=.18+rand()*.38;
     const x=jets[side].x+ux*r,z=jets[side].z+uz*r;
     const drift=rand()*air,slow=drift>.21;
     const v=(5+rand()*9)*(1-.71*drift);
     const lift=(.17+rand()*.57+drift*1.48)*sqrt(g);
     const ttl=min(1.75,1.92*lift/g+.54*drift);
     puffs.push({x,z,y:ground(x,z)+.038,ux,uz,v,vy:lift,drift,ttl,
       age:0,scale:.63+rand()*.91,slow})
   }
   for(let i=puffs.length-1;i>=0;i--){
     const p=puffs[i],{ux,uz,drift,ttl}=p;
     p.age+=dt;
     p.v*=exp(-drift*7*dt);
     p.x+=dt*(ux*p.v-2.34*drift);p.z+=dt*uz*p.v;
     p.y+=dt*(p.vy-g*dt*.5);p.vy-=dt*g;
     if(p.age>=ttl||p.y<ground(p.x,p.z)){
       puffs[i]=puffs[puffs.length-1];puffs.pop()
     }
   }
   cloud.instanceCount=puffs.length;
   for(let i=0;i<puffs.length;i++){
     const p=puffs[i],life=p.age/p.ttl;
     const reach=p.scale*(.69+life*(p.slow?3.4:1.96));
     const opacity=(1-life*life)*min(1,life*9)*(p.slow?.38:.65);
     point.setXYZW(i,p.x,p.y,p.z,opacity);
     size.setXYZW(i,p.ux,p.uz,reach*(p.slow?1.49:1.13),reach*(p.slow?.86:.208))
   }
   if(puffs.length)point.needsUpdate=size.needsUpdate=true
 }
 return step
}
