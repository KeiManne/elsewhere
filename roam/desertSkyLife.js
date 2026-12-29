// High-altitude desert life: soaring thermal hawks over the ridges and distant
// spice-freighter contrails drifting silently across the upper sky.
const {sin,cos,min,max,hypot,atan2,PI}=Math,tau=2*PI;

// Build a clean swept-wing raptor silhouette with vertex colours and wing-span UVs
// so the vertex shader can flap and bank each bird in a single instanced draw.
function hawkGeometry(T){
 const pos=[],col=[],idx=[],span=[];
 const c=new T.Color();
 function tri(a,b,e,hex,sa,sb,se){
   const k=pos.length/3;c.setHex(hex);
   pos.push(...a,...b,...e);
   span.push(sa,sb,se);
   for(let j=0;j<3;j++)col.push(c.r,c.g,c.b);
   idx.push(k,k+1,k+2)
 }
 const bodyDark=0x3a261f,wingMid=0x6b462e,wingTip=0x2a1b17,tailRust=0x8d5230;
 // Fuselage diamond (forward is -Z)
 tri([0,.06,-.65],[-.11,0,.05],[.11,0,.05],bodyDark,0,0,0);
 tri([0,.06,-.65],[.11,0,.05],[0,-.04,.05],bodyDark,0,0,0);
 tri([0,.06,-.65],[0,-.04,.05],[-.11,0,.05],bodyDark,0,0,0);
 // Broad forked tail
 tri([-.08,.01,.05],[.08,.01,.05],[0,.03,.68],tailRust,0,0,0);
 tri([-.08,.01,.05],[0,.03,.68],[-.22,.02,.74],bodyDark,0,0,0);
 tri([.08,.01,.05],[.22,.02,.74],[0,.03,.68],bodyDark,0,0,0);
 // Swept raptor wings (inner + outer primary feathers)
 for(const s of [-1,1]){
   const inner=[s*.72,.04,-.12],mid=[s*.72,.02,.24],tip=[s*1.58,.08,.18],rear=[s*1.32,.04,.34];
   const rootF=[s*.09,.03,-.34],rootB=[s*.09,.01,.16];
   if(s>0){
     tri(rootF,inner,rootB,wingMid,0,.45,0);
     tri(inner,mid,rootB,wingMid,.45,.45,0);
     tri(inner,tip,mid,wingTip,.45,1,.45);
     tri(tip,rear,mid,wingTip,1,.85,.45)
   }else{
     tri(rootF,rootB,inner,wingMid,0,0,.45);
     tri(inner,rootB,mid,wingMid,.45,0,.45);
     tri(inner,mid,tip,wingTip,.45,.45,1);
     tri(tip,mid,rear,wingTip,1,.45,.85)
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 g.setAttribute('wingSpan',new T.Float32BufferAttribute(span,1));
 g.setIndex(idx);g.computeVertexNormals();
 return g
}

export function buildDesertSkyLife(T,scene,api,area){
 const mobile=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const root=new T.Group();root.name='DesertSkyLife';scene.add(root);

 // 1. Soaring thermal desert hawks (single InstancedMesh, shader wingbeat).
 const hawkSpecs=[
   {cx:-52,cz:-38,r:28,alt:34,speed:.23,dir:1,phase:0,scale:1.15},
   {cx:-42,cz:-24,r:34,alt:41,speed:.19,dir:1,phase:2.2,scale:1.05},
   {cx:54,cz:16,r:31,alt:37,speed:.21,dir:-1,phase:1.1,scale:1.18},
   {cx:-10,cz:112,r:38,alt:48,speed:.17,dir:1,phase:4.1,scale:1.25},
   {cx:18,cz:128,r:32,alt:54,speed:.2,dir:-1,phase:5.2,scale:1.08},
   {cx:-68,cz:46,r:36,alt:44,speed:.18,dir:1,phase:3.3,scale:1.12}
 ].slice(0,mobile?4:6);

 const hawkTime={value:0};
 const hawkGeo=hawkGeometry(T);
 const hawkPhases=new Float32Array(hawkSpecs.length);
 for(let i=0;i<hawkSpecs.length;i++)hawkPhases[i]=hawkSpecs[i].phase;
 hawkGeo.setAttribute('birdPhase',new T.InstancedBufferAttribute(hawkPhases,1));

 const hawkMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,side:T.DoubleSide});
 hawkMat.onBeforeCompile=s=>{
   s.uniforms.hawkTime=hawkTime;
   s.vertexShader='attribute float wingSpan,birdPhase; uniform float hawkTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float cycle=fract(hawkTime*.11+birdPhase*.159);
     // Glide most of each thermal orbit, punctuated by two deep wingbeats.
     float flapEnv=smoothstep(.0,.05,cycle)*(1.-smoothstep(.16,.24,cycle));
     float beat=sin(hawkTime*6.2+birdPhase*3.1)*flapEnv;
     transformed.y+=wingSpan*(beat*.44+.08*wingSpan);
     transformed.x*=1.-abs(beat)*wingSpan*.11;
   `)
 };

 const hawks=new T.InstancedMesh(hawkGeo,hawkMat,hawkSpecs.length);
 hawks.castShadow=false;hawks.receiveShadow=false;hawks.frustumCulled=false;
 root.add(hawks);

 // 2. High-altitude distant spice-freighter contrails (2 cruisers in 1 ribbon mesh + 2 glinting specks).
 const cruisers=[
   {x0:-310,z0:-210,dx:.78,dz:.625,alt:136,speed:4.8,len:148,phase:0},
   {x0:290,z0:180,dx:-.86,dz:-.51,alt:168,speed:3.9,len:172,phase:.54}
 ];
 const trailUniforms={
   fade:{value:1},
   twilight:area.sky?.material?.uniforms?.twilight||{value:0}
 };
 const trailGeo=new T.PlaneGeometry(1,1,16,1);
 // X runs from 0 (nose) to -1 (fading tail) in local ship space, Z across width.
 trailGeo.translate(-.5,0,0);
 trailGeo.rotateX(-PI/2);
 const trailMat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:trailUniforms,
   vertexShader:`
     varying vec2 vUv;
     void main(){
       vUv=uv;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform float fade,twilight;
     varying vec2 vUv;
     void main(){
       // vUv.x = 1 at the ship nose, 0 at the faded tail.
       float along=vUv.x;
       float spread=mix(.46,.14,along);
       // Twin engine vapour cores that merge and soften downwind.
       float edgeA=abs(vUv.y-.33)/spread;
       float edgeB=abs(vUv.y-.67)/spread;
       float core=exp(-edgeA*edgeA*2.2)+exp(-edgeB*edgeB*2.2);
       float body=smoothstep(0.,.72,along)*(1.-smoothstep(.94,1.,along));
       float alpha=clamp(core*.55,0.,1.)*body*fade*(1.-.78*twilight)*.44;
       if(alpha<.004)discard;
       vec3 col=mix(vec3(.96,.84,.71),vec3(.78,.58,.46),twilight);
       gl_FragColor=sRGBTransferEOTF(vec4(col,alpha));
       #include <colorspace_fragment>
     }`
 });
 const contrails=new T.InstancedMesh(trailGeo,trailMat,cruisers.length);
 contrails.castShadow=false;contrails.receiveShadow=false;contrails.frustumCulled=false;
 contrails.renderOrder=-10;
 root.add(contrails);

 const hullGeo=new T.BoxGeometry(2.6,.65,.95);
 const hullMat=new T.MeshBasicMaterial({color:0xffecd0,toneMapped:false});
 const hulls=new T.InstancedMesh(hullGeo,hullMat,cruisers.length);
 hulls.castShadow=false;hulls.receiveShadow=false;hulls.frustumCulled=false;
 root.add(hulls);

 const d=new T.Object3D();
 const hawkBoost=new Float32Array(hawkSpecs.length);

 function update(dt,t,player,space=0){
   const visible=space<.55;
   root.visible=visible;
   if(!visible)return;
   const time=api.reduced?0:t;
   hawkTime.value=time;
   const atmosFade=max(0,1-space*2.2);
   trailUniforms.fade.value=atmosFade;

   for(let i=0;i<hawkSpecs.length;i++){
     const h=hawkSpecs[i];
     const angle=h.phase+time*h.speed*h.dir;
     const bx=h.cx+cos(angle)*h.r,bz=h.cz+sin(angle)*h.r;
     const prox=player?max(0,1-hypot(bx-player.x,bz-player.z)/68):0;
     if(dt>0&&!api.reduced)hawkBoost[i]+=(prox-hawkBoost[i])*(1-Math.exp(-dt*1.8));
     const lift=hawkBoost[i]*7.5;
     const radius=h.r+hawkBoost[i]*9;
     const x=h.cx+cos(angle)*radius,z=h.cz+sin(angle)*radius;
     const y=area.ground(h.cx,h.cz)+h.alt+lift+3.4*sin(angle*.7+i);
     // Tangent direction along the thermal circle (model forward is -Z).
     const tx=-sin(angle)*h.dir,tz=cos(angle)*h.dir;
     const yaw=atan2(-tx,-tz);
     const bank=-h.dir*(.26+.14*hawkBoost[i]+.06*sin(time*.8+i));
     const pitch=.05*cos(angle*.7+i)+hawkBoost[i]*.08;
     d.position.set(x,y,z);
     d.rotation.set(pitch,yaw,bank,'YXZ');
     d.scale.setScalar(h.scale);
     d.updateMatrix();
     hawks.setMatrixAt(i,d.matrix)
   }
   hawks.instanceMatrix.needsUpdate=true;

   for(let i=0;i<cruisers.length;i++){
     const c=cruisers[i];
     const span=680;
     const u=((c.phase+time*c.speed/span)%1+1)%1;
     const travel=u*span;
     const x=c.x0+c.dx*travel,z=c.z0+c.dz*travel;
     const yaw=atan2(-c.dz,c.dx);
     // Contrail plane extends along -X in local space, rotated by yaw so +X aligns with (dx, dz).
     d.position.set(x,c.alt,z);
     d.rotation.set(0,yaw,0);
     d.scale.set(c.len,1,5.2);
     d.updateMatrix();
     contrails.setMatrixAt(i,d.matrix);

     d.position.set(x,c.alt+.1,z);
     d.rotation.set(0,yaw,0);
     d.scale.setScalar(atmosFade>.05?1:.0001);
     d.updateMatrix();
     hulls.setMatrixAt(i,d.matrix)
   }
   contrails.instanceMatrix.needsUpdate=true;
   hulls.instanceMatrix.needsUpdate=true
 }

 update(0,0,null,0);

 return {root,hawks,contrails,update}
}
