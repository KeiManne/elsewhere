// The floor texture and the volume above it are traced from the same
// fixtures and moving-light direction as the playable deck. Use the
// visibility channel for the bow windows, never for the interior lamps.
export function deckPaint(material,texture,room){
 material.bakedFloor=room.bakedFloor.value;
 material.bounceVolume=room.bounceVolume.value;
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,room,{fleck:{value:texture}});
   shader.vertexShader='varying vec3 positionOnDeck;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     positionOnDeck=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   shader.fragmentShader=`
     varying vec3 positionOnDeck;
     uniform sampler2D fleck,bakedFloor;
     uniform highp sampler3D bounceVolume;
     uniform vec3 roomOrigin,roomSize;
   `+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec3 p=positionOnDeck;
     vec2 uv=p.xz+vec2(p.y,-p.y*.63);
     vec3 grain=texture2D(fleck,uv*.088).rgb;
     vec3 smear=texture2D(fleck,uv*vec2(.034,1.19)).rgb;
     float film=clamp(.59+.95*(grain.x-.5)+.44*(smear.g-.5),.18,.92);
     roughnessFactor=mix(.74,.27,film);
     diffuseColor.rgb*=.54+.41*grain.r+.2*smear.g+.2*smear.b;
     // Panel coordinates are shared by the metal edge, the reflection
     // and the recessed D-ring near each corner of the flight deck.
     vec2 slope=vec2(0.);
     vec2 cell=mod(p.xz+vec2(2.,0.),vec2(4.,6.))-vec2(2.,3.);
     float width=max(.001,length(fwidth(p.xz)));
     if(abs(p.y)<.012&&p.z<30.&&p.z> -42.&&width<.133){
       vec2 edge=vec2(2.,3.)-abs(cell);
       float fade=1.-smoothstep(.024,.13,width);
       vec2 chamfer=1.-smoothstep(vec2(.018),vec2(.044+width),edge);
       float scrape=(1.-smoothstep(.027,.142,min(edge.x,edge.y)+.068*(grain.b-.5)))*fade;
       vec2 recess=edge-vec2(.298,.421);
       float d=length(recess);
       float lip=1.-smoothstep(.008,.015+width,abs(d-.118));
       float well=1.-smoothstep(.093,.112+width,d);
       float loop=1.-smoothstep(.008,.016+width,abs(d-.076));
       float stem=1.-smoothstep(.013,.024+width,abs(recess.y-.044));
       float ring=max(stem,loop*smoothstep(-.071,-.025,-recess.y))*well;
       float trim=(lip+ring)*fade;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.015,.021),well*fade);
       diffuseColor.rgb+=vec3(.053,.056,.059)*scrape+vec3(.115,.108,.089)*trim;
       roughnessFactor=mix(roughnessFactor,.255,clamp(.51*scrape+.82*trim,0.,1.));
       vec2 rim=recess/max(d,.01)*(.81*lip*clamp(66.*(d-.12),-1.,1.)+.55*loop*clamp(79.*(d-.076),-1.,1.));
       slope=sign(cell)*fade*(.44*chamfer-rim);
     }
   `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     if(dot(slope,slope)>0.)normal=normalize(normal+mat3(viewMatrix)*vec3(slope.x,0.,slope.y));
   `).replace('#include <opaque_fragment>',`
     vec3 face=inverseTransformDirection(normal,viewMatrix);
     vec3 rayDir=reflect(normalize(p-cameraPosition),face);
     vec3 uvw=(p-roomOrigin)/roomSize;
     float apron=(1.-smoothstep(.061,.29,abs(p.y-roomOrigin.y)))*smoothstep(.5,.99,face.y);
     vec4 nearWall=texture(bounceVolume,uvw+.24*face/roomSize);
     vec4 lightField=mix(nearWall,texture2D(bakedFloor,uvw.xz),apron);
     vec3 bounce=lightField.rgb*lightField.rgb;
     float incoming=lightField.a;
     float eye=pow(1.-min(1.,abs(dot(normalize(vViewPosition),normal))),3.);
     vec3 paint=diffuseColor.rgb;
     if(p.y<25.9&&p.z<29.8){
       // No unshadowed ceiling fill. Steel reflects the blue horizon at
       // grazing angles and the work lamps alongside the docking circles.
       outgoingLight*=mix(vec3(.203,.266,.34),vec3(1.18,1.06,.98),incoming);
       outgoingLight+=paint*bounce*3.26;
       float pool=exp(-abs(abs(p.x)-19.9)*.49-abs(p.y-4.1)*.57);
       float strobe=exp(-abs(fract((p.z-14.)/17.+.5)-.5)*8.);
       outgoingLight+=vec3(.61,.183,.048)*pool*strobe*(.25+paint);
       float approach=exp(-abs(abs(p.x)-6.21)*1.66);
       outgoingLight+=apron*vec3(.09,.032,.007)*approach*(.76+grain.r);
       float horizon=pow(max(0.,-rayDir.z),14.);
       outgoingLight+=apron*vec3(.091,.156,.257)*horizon*(.29+film)*(.27+.73*incoming);
       outgoingLight+=vec3(.036,.09,.193)*exp(-abs(p.y-7.89)*1.51)*smoothstep(17.,23.,abs(p.x));
       float tread=smoothstep(6.5,7.2,p.z)*(1.-smoothstep(23.6,24.5,p.z))*(1.-smoothstep(4.3,4.6,abs(p.x)));
       float bulbs=exp(-4.1*abs(fract((p.z-7.)/1.5+.5)-.5));
       outgoingLight+=tread*bulbs*vec3(.089,.35,.69)*exp(-abs(abs(p.x)-4.24)*1.8);
       outgoingLight+=vec3(.186,.113,.068)*incoming*max(0.,dot(face,normalize(vec3(-16.,22.,-62.))))*(.13+film);
     }else if(p.y>25.9&&p.z<0.){
       float radius=length(p.xz-vec2(0.,-15.));
       float charts=exp(-abs(radius-3.)*.51);
       outgoingLight*=mix(vec3(.19,.29,.41),vec3(1.,.91,.84),incoming);
       outgoingLight+=paint*bounce*3.13;
       outgoingLight+=apron*vec3(.022,.205,.345)*charts;
       outgoingLight+=vec3(.029,.13,.193)*exp(-abs(abs(p.x)-18.)*.66);
     }else if(p.z<62.){
       // The lamp at each brace runs along the cargo aisle. It doesn't
       // follow the viewer up the steps into the band room.
       float lampZ=min(abs(p.z-32.8),min(abs(p.z-38.4),min(abs(p.z-49.6),abs(p.z-55.2))));
       float lamp=exp(-.26*lampZ*lampZ-.62*abs(abs(p.x)-3.1));
       outgoingLight*=vec3(.28,.32,.41);
       outgoingLight+=paint*bounce*3.73;
       outgoingLight+=vec3(.58,.249,.083)*lamp*(.43+paint);
       outgoingLight+=vec3(.016,.149,.22)*exp(-abs(p.z-42.)*.74)*smoothstep(1.,8.,p.x)*(1.-smoothstep(18.,23.3,p.x));
       outgoingLight+=vec3(.015,.132,.21)*exp(-abs(p.z-56.96)*.91-abs(p.x)*.39);
       outgoingLight+=vec3(.182,.067,.012)*exp(-abs(abs(p.z-45.66)-4.67)*.79-abs(p.x+11.)*.47);
     }else{
       outgoingLight*=.45+.55*smoothstep(.29,.64,grain.r+.08*sin(p.z*2.21));
       outgoingLight+=vec3(.09,.041,.009)*exp(-abs(abs(p.x)-2.72)*1.9);
       if(p.y<6.5&&abs(p.x)<2.76){
         float fibre=texture2D(fleck,vec2(p.x*.036,p.z*.527)).r;
         outgoingLight*=.62+.56*fibre+.15*sin(126.*p.z+fibre*6.);
       }
     }
     outgoingLight+=vec3(.037,.061,.095)*eye*film;
     #include <opaque_fragment>`)
 }

}

// The two colours have different, synthetic timbres. Keep the hum alive only while frames run.
function resonance(api){
 let ctx,hum,gain,was=false;
 function sweep(low,high,length,level,air){
   const src=ctx.createOscillator(),vol=ctx.createGain(),at=ctx.currentTime;
   src.type='triangle';src.frequency.setValueAtTime(low,at);src.frequency.exponentialRampToValueAtTime(high,at+length);
   src.connect(vol);vol.connect(api.output);
   if(air){
     const n=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
     n.buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate);
     const vals=n.buffer.getChannelData(0);
     for(let i=0;i<vals.length;i++)vals[i]=(Math.random()-.5)*2;
     filter.type='bandpass';filter.frequency.setValueAtTime(low*4,at);
     filter.frequency.exponentialRampToValueAtTime(high*4,at+length);
     n.connect(filter);filter.connect(vol);n.start()
   }
   vol.gain.setValueAtTime(0,at);vol.gain.linearRampToValueAtTime(level,at+length*.21);
   vol.gain.exponentialRampToValueAtTime(.0001,at+length);src.start();src.stop(at+length)
 }
 return {
   swipe(chain){
     if(!was)return;
     const power=chain===3,up=chain===2;
     sweep(up?102:power?384:268,up?378:power?56:84,power?.39:.24,power?.073:.056,true)
   },
   update(on,enabled,amber,motion){
     if(!ctx){
       if(!enabled||!on||!api.output)return;
       ctx=api.output.context;hum=ctx.createOscillator();gain=ctx.createGain();gain.gain.value=0;
       hum.type='triangle';hum.connect(gain);gain.connect(api.output);hum.start()
     }
     if(enabled&&was!==on){
       if(on)sweep(72,amber?468:617,.32,.096,true);
       else sweep(404,49,.24,.089,true)
     }
     was=on&&enabled;
     const at=ctx.currentTime;
     hum.frequency.setTargetAtTime((amber?74:98)+motion*30+2*Math.sin(at*9),at,.035);
     gain.gain.cancelScheduledValues(at);gain.gain.setTargetAtTime(was?.033:0,at,.023);
     gain.gain.setTargetAtTime(0,at+.106,.044)
   },
   dispose(){hum?.stop();gain?.disconnect()}
 }
}
export function prism(T,scene,camera,texture,dockX,dockZ,api){
 const audio=resonance(api);
 const cylinder=new T.CylinderGeometry(1,1,1,16),cube=new T.BoxGeometry(),plane=new T.PlaneGeometry();
 const paint=c=>new T.MeshPhongMaterial({color:c,shininess:70,specular:0x777579});
 const ink=paint(0x201827),brass=paint(0xe58d30),silver=paint(0xd1d2c9),glove=paint(0x713124);
 const white=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const glow=c=>new T.MeshBasicMaterial({color:c,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,blending:T.AdditiveBlending});
 const tip=new T.SphereGeometry(1,12,6);
 function mesh(group,geo,mat,x,y,z,w,h,d,rz=0){
   const m=new T.Mesh(geo,mat);group.add(m);m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=rz;return m
 }
 function saber(view=false){
   const holder=new T.Group(),rod=new T.Group(),colour=new T.MeshBasicMaterial({toneMapped:false});
   holder.add(rod);scene.add(holder);
   const band=(y,r,h,mat)=>mesh(holder,cylinder,mat,0,y,0,r,h,r);
   band(0,.032,.28,ink);
   for(let i=0;i<9;i++)band(-.106+i*.019,.034,.009,i%4?ink:brass);
   band(-.142,.04,.038,silver);band(-.156,.041,.009,brass);
   band(.079,.037,.04,silver);band(.101,.038,.01,colour);
   band(.114,.048,.02,ink);band(.142,.043,.036,silver);
   band(.155,.046,.011,brass);band(.168,.035,.011,colour);
   mesh(holder,cube,brass,0,.051,.035,.038,.039,.012);
   mesh(holder,cube,colour,0,.057,.042,.022,.017,.006);
   if(view){
     mesh(holder,cube,ink,.039,-.02,0,.068,.116,.084,-.21);
     mesh(holder,cube,glove,.074,-.096,.015,.086,.14,.091,-.61);
     mesh(holder,cube,ink,.115,-.161,.025,.11,.133,.124,-.62);
     mesh(holder,cube,silver,.116,-.137,.025,.112,.025,.126,-.62);
     for(let i=0;i<4;i++)mesh(holder,cube,i<2?glove:ink,0,-.069+i*.025,.038,.089,.023,.056,.07);
     mesh(holder,cube,glove,.034,.024,.046,.038,.072,.037,.74);
     mesh(holder,cube,ink,.012,.048,.051,.03,.025,.035,.7)
   }
   rod.position.y=.167;
   const outline=new T.MeshBasicMaterial({toneMapped:false,side:T.BackSide});
   for(const [mat,r] of [[white,.014],[outline,.02]]){
     mesh(rod,cylinder,mat,0,.307,0,r,.614,r);
     mesh(rod,tip,mat,0,.614,0,r,r,r)
   }
   const auras=[];
   for(const [w,h,o] of [[.123,.94,1],[.275,1.01,.63],[.49,1.1,.24],[.74,1.1,.11]]){
     const m=glow(0xffffff);m.map=texture;m.opacity=o;auras.push(m);
     const sheet=mesh(rod,plane,m,0,.307,0,w,h,1);
     if(!view){const cross=sheet.clone();cross.rotation.y=Math.PI/2;rod.add(cross)}
   }
   const light=glow(0xffffff);light.map=texture;light.opacity=.86;auras.push(light);
   mesh(rod,plane,light,0,.023,.019,.25,.25,1);
   // Separate the foreground camera's depth range from the environment.
   if(view){
     const copies=new Map();
     holder.traverse(node=>{
       if(!node.isMesh)return;
       if([ink,silver,brass,glove,white].includes(node.material)){
         if(!copies.has(node.material))copies.set(node.material,node.material.clone());
         node.material=copies.get(node.material)
       }
       node.material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z=gl_Position.z*.06-gl_Position.w*.87;')}
     })
   }
   return {holder,rod,tint(warm){
     for(const m of [outline,colour,...auras])m.color.set(warm?0xff7d18:0x09c9ff)
   }}
 }
 const stand=saber(),carried=saber(),hand=saber(true);
 stand.tint(false);stand.holder.position.set(dockX,5.27,dockZ);stand.holder.rotation.z=.275;stand.holder.scale.setScalar(1.74);
 const spill=new T.PointLight(0x21dfff,0,8,1.61);scene.add(spill);
 const pos=new T.Vector3(),q=new T.Quaternion(),rot=new T.Euler();
 // Sample the moving light in world space. Only the last tenth of a second
 // of a sweep is visible, regardless of display refresh rate.
 const history=Array.from({length:18},()=>({near:new T.Vector3(),far:new T.Vector3(),age:1}));
 const trailGeometry=new T.PlaneGeometry(1,1,1,history.length-1);
 const trailPosition=trailGeometry.attributes.position;
 const trailColor=new T.Float32BufferAttribute(new Float32Array(trailPosition.count*3),3);
 trailGeometry.setAttribute('color',trailColor);
 const trail=new T.Mesh(trailGeometry,glow(0xffffff));
 trail.material.vertexColors=true;trail.frustumCulled=trail.visible=false;scene.add(trail);
 function sweepRibbon(dt,h,arc){
   const sample=history.pop();history.unshift(sample);
   sample.age=0;
   sample.near.set(0,.223,0).multiply(h.scale).applyQuaternion(h.quaternion).add(h.position);
   sample.far.set(0,.781,0).multiply(h.scale).applyQuaternion(h.quaternion).add(h.position);
   let n=0;
   for(const p of history){
     if(p!==sample)p.age+=dt;
     if(p.age>.136)break;
     const l=.56*arc*(1-p.age/.136);
     trailPosition.setXYZ(n*2,p.near.x,p.near.y,p.near.z);
     trailPosition.setXYZ(n*2+1,p.far.x,p.far.y,p.far.z);
     trailColor.setXYZ(n*2,0,0,0);trailColor.setXYZ(n*2+1,l,l,l);n++
   }
   trailPosition.needsUpdate=trailColor.needsUpdate=true;
   trailGeometry.setDrawRange(0,(n-1)*6);
   trail.material.color.copy(spill.color);trail.visible=true
 }
 let u=0,swipe=0,warm,move=1;
 return {
   pulse(chain=1){move=chain;swipe=1;audio.swipe(chain);return true},
   get arc(){return Math.sin(swipe*Math.PI)},
   get twirl(){return move===3?swipe*swipe*(3-2*swipe):0},
   update(dt,t,inBag,on,walk,elapsed,look,reduced,amber,socket,first,align){
     // The rising ramp puts the chase camera just above the stand as
     // Moss starts talking. Retract the display before it fills the lens.
     stand.holder.position.y=5.26+.05*Math.sin(t*2);
     const display=inBag?0:T.MathUtils.smoothstep(camera.position.distanceTo(stand.holder.position),1.72,3.51);
     stand.holder.visible=!inBag;
     stand.rod.visible=display>0;stand.rod.scale.y=display;
     if(warm!==amber){
       warm=amber;carried.tint(amber);hand.tint(amber);
       spill.color.set(amber?0xff8e17:0x21dfff)
     }
     u=reduced?Number(on):Math.max(0,Math.min(1,u+(on?1:-1)*dt*5.5));
     const arc=Math.sin(swipe*Math.PI)*(reduced?.42:1);
     const tracing=on&&!first&&u>.94&&swipe>0&&!reduced;
     if(!tracing&&trail.visible){trail.visible=false;for(const p of history)p.age=1}
     const cut=move===2?-arc:move===3?.29*arc:arc;
     swipe=Math.max(0,swipe-dt*(move===3?2.54:3.96));
     audio.update(on,!!api.audible,amber,arc+walk*.12);
     hand.holder.visible=first&&u>0;carried.holder.visible=!first&&u>0;
     if(u===0){
       spill.position.copy(stand.holder.position);spill.position.y+=.55;spill.intensity=display*7;
       return
     }
     const h=first?hand:carried;
     h.rod.scale.y=u;
     if(first){
       const height=Math.tan(camera.fov*Math.PI/360)*.59,width=height*camera.aspect;
       const ratio=Math.min(1,camera.aspect/.92);
       const bob=reduced?0:.005*Math.sin(2.4*t)+.017*walk*Math.sin(elapsed*2.63+.53);
       h.holder.position.set(width*(.579-.82*cut)+bob*.48,-height*(.7+.64*(1-u))+bob+.07*arc,-.59-.06*arc);
       h.holder.position.applyQuaternion(camera.quaternion).add(camera.position);
       h.holder.quaternion.copy(camera.quaternion).multiply(q.setFromEuler(rot.set(-.42-.36*arc,.06,.18*ratio+.91*cut)));
       h.holder.scale.setScalar(.94*Math.min(1.12,height/.43));
       spill.position.copy(pos.set(.4-arc,-.07,-.94).applyQuaternion(camera.quaternion)).add(camera.position)
     }else{
       socket.getWorldPosition(h.holder.position);socket.getWorldQuaternion(h.holder.quaternion);
       h.holder.quaternion.multiply(q.setFromEuler(rot.set(-1.23-.47*arc,0,-.69+1.94*cut)));
       h.holder.scale.setScalar(align?1.83:2.27);
       if(align)align(h.holder);else if(tracing)sweepRibbon(dt,h.holder,arc);
       spill.position.copy(pos.set(0,(align?.116:.42)*u,0).multiplyScalar(2.65).applyQuaternion(h.holder.quaternion)).add(h.holder.position)
     }
     spill.intensity=u*(align?18:10+arc*17)
   },
   dispose:()=>audio.dispose()
 }
}
