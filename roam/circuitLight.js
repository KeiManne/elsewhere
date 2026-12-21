// The road's second texture coordinate measures distance on the spline.
// Use it for light spilling onto the banked surface, even around the tunnel bend.
// Mist reaches the paving near the pit quay, the high promenade and
// the low ferry causeway. The same bands feed the spray and the shader.
const bands=[[.025,.105],[.414,.519],[.555,.653]];
export function brine(u,noise,x,s){
 for(const [a,b] of bands)if(u>a&&u<b){
   const tide=Math.min(1,(u-a)*92,(b-u)*92);
   // Read the same patch of seepage the fragment under this axle sees.
   const {data,width,height}=noise.image;
   const i=Math.floor(x*.018*width)&(width-1),j=Math.floor(s*.007*height)&(height-1);
   const water=data[4*(j*width+i)]/255+.039*Math.sin(Math.abs(Math.abs(x)-3.15)*5.7);
   const h=Math.min(1,Math.max(0,(water-.27)/.31));
   return tide*h*h*(3-2*h)
 }
 return 0
}
export function circuitLight(T,material,start,end,length,sunlight,noise,volume){
 const gantry={value:new T.Color(0)};
 const tunnel={value:new T.Vector2(start,end)},kart={value:new T.Vector3()},power={value:new T.Vector3()};
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{tunnel,kart,power,gantry,bounce:{value:volume},seaMist:{value:noise},sunDirection:{value:sunlight},lapLength:{value:length}});
   shader.fragmentShader=`
     uniform vec2 tunnel;
     uniform vec3 sunDirection;
     uniform sampler2D seaMist,bounce;
     uniform float lapLength;
     float tide(float u,float a,float b){return clamp(92.*min(u-a,b-u),0.,1.);}
     uniform vec3 kart;
     uniform vec3 power,gantry;
     float pool(vec2 uv){
       return 1./(1.+dot(uv,uv));
     }
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 road=vec2((vMapUv.x-.5)*14.,vMapUv.y*32.);
     float shoulder=smoothstep(5.85,7.2,abs(road.x));
     float flecks=texture2D(map,vMapUv).r;
     float grazing=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
     float cover=smoothstep(-4.,4.,min(road.y-tunnel.x,tunnel.y-road.y));
     float u=road.y/lapLength;
     float water=${bands.map(([a,b])=>'tide(u,'+a+','+b+')').join('+')};
     outgoingLight*=1.-.29*shoulder;
     float wet=0.;
     if(water>.001){
       vec2 salts=texture2D(seaMist,road*vec2(.018,.007)).rg;
       float rut=abs(abs(road.x)-3.15);
       float track=smoothstep(.27,.58,salts.x+.039*sin(rut*5.7));
       vec2 film=texture2D(seaMist,road*vec2(.142,.038)).rg;
       wet=water*track*(.81+.19*smoothstep(.15,.64,film.y));
       vec3 reflected=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
       reflected=normalize(reflected+vec3(film.x-.5,film.y-.5,flecks-.56)*.126);
       float glint=max(0.,dot(reflected,sunDirection));
       float sparkle=.41+.51*flecks+.27*salts.y;
       // A rough wet shoulder scatters light. Only a skin of standing
       // water carries the clean sky reflection between the wheel tracks.
       vec3 sky=mix(vec3(.062,.15,.29),vec3(.59,.78,.91),pow(glint,5.));
       vec3 sheen=sky*(.12+.69*grazing)*sparkle;
       sheen+=vec3(1.,.72,.43)*(.27*pow(glint,32.)+2.9*pow(glint,224.))*sparkle;
       outgoingLight=mix(outgoingLight,outgoingLight*.42+sheen,wet);
     }
     outgoingLight+=vec3(.053,.081,.107)*grazing*(1.-cover)*flecks;
     float stripe=min(road.y,lapLength-road.y);
     if(stripe<15.){
       float lane=(abs(road.x)-7.08);
       float d=lapLength-road.y;
       float poolLight=pool(vec2(.61*lane,(stripe-1.05)*.49));
       float reflection=pool(vec2(1.75*lane,(d-4.08)*.35));
       outgoingLight+=gantry*(.31*poolLight+1.58*grazing*reflection)*flecks*(1.-smoothstep(9.,15.,stripe));
     }
     vec2 relative=road-kart.xy;
     if(cover>.0){
       // Cool daylight enters on the open side. The warmer ceiling strips
       // recur every three bays and leave a stretched reflection below them.
       float dz=mod(road.y-tunnel.x+5.115,10.23)-5.115;
       float dx=abs(road.x)-4.85;
       float lamps=pool(vec2(.48*dx,.53*dz));
       float halo=pool(vec2(.93*dx,.45*dz));
       float streak=pool(vec2(1.83*dx,.26*dz));
       float side=smoothstep(-2.,8.,road.x);
       vec2 cell=vec2((road.y-tunnel.x)/(tunnel.y-tunnel.x),clamp(.2+road.x*.025,.007,.393));
       vec4 salt=texture2D(bounce,cell);
       vec3 ground=reflectedLight.directDiffuse+reflectedLight.directSpecular;
       vec3 colour=ground+reflectedLight.indirectDiffuse*vec3(.26,.42,.61);
       colour+=(salt.rgb*salt.rgb)*diffuseColor.rgb*.83;
       colour+=vec3(.017,.041,.065)*side;
       wet=max(wet,cover*(.44+.35*salt.a)*smoothstep(.24,.85,flecks));
       colour+=vec3(.27,.23,.16)*salt.a*grazing*flecks;
       colour+=vec3(1.,.78,.445)*(.046*lamps+(.105*halo+.132*streak)*grazing)*flecks;
       float headlights=pool(vec2(.67*relative.x,(relative.y-5.)*.32));
       colour+=vec3(.179,.151,.083)*headlights*flecks;
       outgoingLight=mix(outgoingLight,colour,cover);
     }
     if(abs(relative.y)<12.){
       float x=abs(relative.x);
       float tail=pool(vec2((x-.51)*2.2,(relative.y+2.6)*.94));
       float brake=pool(vec2((x-.42)*2.9,(relative.y+1.59)*1.36));
       float smear=pool(vec2((x-.51)*3.,(relative.y+2.6)*.39));
       outgoingLight+=flecks*(power*(tail+water*.31*smear)+vec3(.61,.017,.006)*brake*kart.z);
     }
     #include <opaque_fragment>
     // The floating-point scene target is opaque. Tag the wet asphalt for
     // the resolve pass. Ordinary canvas rendering keeps its original alpha.
     #ifndef TONE_MAPPING
       gl_FragColor.a=1.+wet*(.13+.8*grazing)*(.58+.44*flecks);
     #endif
   `)
 };
 return (x,s,brake,heat,colour,signal)=>{
   gantry.value.copy(signal);
   kart.value.set(x,s,brake);
   power.value.set(colour.r,colour.g,colour.b).multiplyScalar(.59*heat)
 }
}

// A single transparent pass for every floating parcel and harbour buoy.
export function markerLight(T,scene,road,prizes,rings){
 const pools=new T.InstancedMesh(new T.PlaneGeometry(),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     varying vec2 q;varying vec3 colour;
     void main(){
       colour=instanceColor;q=position.xy*2.;
       gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     varying vec2 q;varying vec3 colour;
     void main(){
       float r=length(q),light=1.-smoothstep(.0,1.,r);
       float ripple=1.-smoothstep(.01,.035,abs(r-.43));
       gl_FragColor=vec4(colour,.32*light*light+.34*ripple);
     }`
 }),prizes.length+rings.length);
 const tile=new T.Object3D(),dim=new T.Color(0);
 const lamps=[...prizes,...rings].map((p,i)=>{
   const ring=!!p.group;
   const {v,rot}=road(p.s,p.x,.054);
   tile.position.copy(v);tile.quaternion.copy(rot);tile.rotateX(-Math.PI/2);
   tile.scale.set(ring?7:3.47,ring?6:3.15,1);
   tile.updateMatrix();pools.setMatrixAt(i,tile.matrix);
   const colour=ring?new T.Color(0x3ffad5):p.box.material.color;
   pools.setColorAt(i,colour);
   return {p,colour,visible:true}
 });
 scene.add(pools);
 return ()=>{
   for(let i=0;i<lamps.length;i++){
     const lamp=lamps[i],v=lamp.p.g?.visible??true;
     if(v===lamp.visible)continue;
     lamp.visible=v;pools.setColorAt(i,v?lamp.colour:dim);pools.instanceColor.needsUpdate=true
   }
 }
}

// One draw for the entire pack. A sample at the rear wheel leaves a wet
// tread, a sheet of spray and a few drops that break away from the sheet.
export function saltSpray(T,scene,sunlight,noise){
 // Six drivers, two tyres, six quads per sample for half a second at 60 Hz.
 const count=2160,g=new T.InstancedBufferGeometry(),now={value:0};
 g.instanceCount=count;
 g.setIndex([0,1,2,2,1,3]);
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3));
 const add=(name,size)=>{
   const a=new T.InstancedBufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage);
   g.setAttribute(name,a);return a
 };
 const base=add('heel',3),path=add('path',3),fan=add('fan',3),drop=add('drop',4);
 const spray=new T.Mesh(g,new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{now,sun:{value:sunlight},mist:{value:noise}},
   vertexShader:`
    uniform float now;
    uniform vec3 sun;
    attribute vec3 heel,path,fan;
    attribute vec4 drop;
    varying vec3 film;
    varying vec2 st;
    varying vec3 colour;
    void main(){
      float t=now-drop.x,kind=drop.y;
      if(t<0.||t>.5||drop.z<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
      st=position.xy;
      vec3 w=heel+path*st.y;
      float glow=pow(max(0.,dot(normalize(w-cameraPosition),sun)),6.);
      colour=mix(vec3(.62,.79,.93),vec3(1.98,1.51,.96),glow);
      float time=t+(1.-st.y)/60.;
      float alpha=drop.z*(1.-smoothstep(.09,.48,time));
      if(kind==0.){
        w+=fan*st.x*(1.+1.31*time);
      }else if(kind==1.){
        float v=st.x*.5+.5;
        w+=fan*(.023+time)*v;
        w.y-=4.9*time*time*v;
      }else{
        vec3 q=heel+fan*t;
        q.y-=4.9*t*t;
        alpha*=1.-smoothstep(.26,.5,t);
        vec4 eye=modelViewMatrix*vec4(q,1.);
        vec2 motion=normalize((mat3(viewMatrix)*(fan-path*60.-vec3(0.,9.8*t,0.))).xy+vec2(.001));
        eye.xy+=drop.w*(motion*(st.y-.5)*4.2+vec2(motion.y,-motion.x)*st.x);
        film=vec3(kind,alpha*smoothstep(1.65,4.,-eye.z),0.);
        gl_Position=projectionMatrix*eye;
        return;
      }
      st.y=(drop.x+st.y/60.)*8.;
      vec4 p=modelViewMatrix*vec4(w,1.);
      film=vec3(kind,alpha*smoothstep(1.45,3.4,-p.z),drop.w);
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    uniform sampler2D mist;
    varying vec3 film,colour;
    varying vec2 st;
    void main(){
      float alpha=film.y;
      vec3 light=colour;
      if(film.x<1.5){
        vec2 bits=texture2D(mist,vec2(st.x*.11+film.z,st.y*.26)).rg;
        if(film.x<.5){
          float d=abs(st.x)+.59*(bits.g-.5);
          light=vec3(.038,.047,.055);
          alpha*=(.18+.34*bits.x)*(1.-smoothstep(.32,1.,d));
        }else{
          float v=st.x*.5+.5;
          alpha*=smoothstep(.0,.2,v)*(1.-smoothstep(.22,1.,v+.71*(bits.g-.5)));
          alpha*=.115+.64*bits.x*bits.x;
        }
      }else{
        vec2 q=vec2(st.x,st.y*2.-1.);
        alpha*=1.-smoothstep(.04,1.,dot(q,q));
        light*=2.3;
      }
      gl_FragColor=vec4(light,alpha);
    }`
 }));
 spray.frustumCulled=false;spray.visible=false;scene.add(spray);
 const rows=new Map(),across=new T.Vector3(),way=new T.Vector3(),v=new T.Vector3();
 let index=0,last=-1;
 function emit(p,t,kind,strength,w){
   base.setXYZ(index,p.x,p.y,p.z);path.setXYZ(index,way.x,way.y,way.z);
   fan.setXYZ(index,v.x,v.y,v.z);drop.setXYZW(index,t,kind,strength,w);
   index=(index+1)%count
 }
 function wake(r,p,left,right,t){
   if(!rows.has(r))rows.set(r,{t:-1,feet:[new T.Vector3(),new T.Vector3()]});
   const prev=rows.get(r);
   for(let j=0;j<2;j++){
     const foot=r.tyres[j],a=prev.feet[j],sign=j?1:-1;
     const strength=(j?right:left)*Math.min(1,r.speed/32);
     way.subVectors(foot,a);
     if(strength>.004&&t-prev.t<.029&&way.lengthSq()<9&&way.lengthSq()>.0001){
       across.crossVectors(way,p.up).normalize();
       if(!r.bike||!j){
         v.copy(across).multiplyScalar(r.bike?.187:.285);
         emit(a,t,0,strength,sign*.31)
       }
       const shift=.24*r.vx,spread=sign*(r.bike?3.4:4.9);
       v.copy(across).multiplyScalar(spread+shift).addScaledVector(p.up,4.07).addScaledVector(r.direction,1.33);
       emit(a,t,1,strength,sign*.36);
       for(let k=0;k<4;k++){
         const b=Math.sin(index*13.53),d=Math.cos(index*1.38);
         v.copy(across).multiplyScalar(shift+spread*(.63+.55*b))
           .addScaledVector(p.up,2.41+1.72*d).addScaledVector(r.direction,1.28+2.43*b);
         emit(foot,t,2,strength,.012+.008*d)
       }
       last=t
     }
     a.copy(foot)
   }
   prev.t=t
 }
 function update(t,active){
   now.value=t;spray.visible=active&&t-last<.51;
   if(last===t&&active)base.needsUpdate=path.needsUpdate=fan.needsUpdate=drop.needsUpdate=true
 }
 function reset(){last=-1;drop.array.fill(0);index=0;rows.clear()}
 return {wake,update,reset}
}
