import {applyGoldTrim} from '../roam/skiffTrim.js';

// Twin ducted lift engines and a saddle built around the rider's contact points.
// Forward is -Z. All suspension, wind and banking are local to the chassis.
export function makeSkiff(T,scene,makeHead,{parked=false,dust=true,gold=false}={}){
  const {sin,cos,PI,abs,exp,min,max}=Math, V=(...a)=>new T.Vector3(...a);
  const still=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function group(p,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);p.add(g);return g
  }
  const root=group(scene),body=group(root),pilot=group(body,0,1.105,.24);
  const ivory=0xf5dfb4, red=0xc84218, ochre=0xe5a04f, brass=0xc08447, boots=0x46261c,
        dark=0x211e23, gunmetal=0x413737, leather=0x783922, night=0x141117, silk=0xe4240a;
  const smooth=new T.MeshStandardMaterial({vertexColors:true,roughness:.54,metalness:.14});
  const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.94});
  fabric.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 yarn;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nyarn=position;');
    s.fragmentShader='varying vec3 yarn;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 w=yarn*vec3(305.,261.,347.);
      vec2 crossgrain=vec2(w.x+w.z+w.y*.8,w.x*.6-w.y);
      float weave=sin(crossgrain.x)*sin(crossgrain.y);
      float thread=1.-smoothstep(1.,3.2,length(fwidth(crossgrain)));
      float grazing=pow(max(0.,1.-abs(dot(normalize(vViewPosition),normal))),2.);
      vec3 upLight=inverseTransformDirection(normal,viewMatrix);
      vec3 dye=sqrt(max(diffuseColor.rgb,vec3(0.)));
      outgoingLight+=dye*(vec3(.079,.072,.069)+vec3(.08,.104,.14)*max(0.,upLight.y)+.14*grazing);
      outgoingLight*=1.+.19*thread*weave;
      #include <opaque_fragment>
    `)
  };
  // Fine abrasions and dusty matte vs scuffed enamel roughness contrast in local coordinates.
  smooth.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPoint=position;');
    s.fragmentShader='varying vec3 localPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 scaled=localPoint*vec3(310.,245.,62.);
      float footprint=length(fwidth(scaled));
      vec3 tile=fract(floor(scaled)*.1031);
      tile+=dot(tile,tile.yzx+33.33);
      float erosion=fract((tile.x+tile.y)*tile.z);
      float wearMask=1.-smoothstep(.61,2.4,footprint);
      diffuseColor.rgb*=mix(.983,.95+.09*erosion-.29*step(.971,erosion),wearMask);
    `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec3 rTile=fract(floor(localPoint*vec3(180.,140.,48.))*.1031);
      rTile+=dot(rTile,rTile.yzx+33.33);
      float rGrain=fract((rTile.x+rTile.y)*rTile.z);
      roughnessFactor=clamp(roughnessFactor+(rGrain-.46)*.28*(1.-smoothstep(.5,2.2,length(fwidth(localPoint*120.)))),.24,.86);
    `)
  };
  const goldTrim=applyGoldTrim(smooth,{gold});
  function setGold(on){
    const next=goldTrim.setGold(on);
    root.traverse(o=>{
      const m=o.material;
      if(m&&m!==smooth&&typeof m.setGold==='function')m.setGold(next)
    });
    return next
  }
  function mesh(p,g,m,shadows=false){
    const part=new T.Mesh(g,m);part.castShadow=shadows;part.receiveShadow=shadows;p.add(part);return part
  }
  // Copy the indexed parts to one vertex-coloured mesh per moving group and finish.
  const batches=new Map(),origin=new T.Object3D(),col=new T.Color(),v=V(),matrix=new T.Matrix3();
  function add(parent,mat,geo,c,x=0,y=0,z=0,w=1,h=1,d=1,angle){
    if(!batches.has(parent))batches.set(parent,new Map());
    const byMat=batches.get(parent);
    if(!byMat.has(mat))byMat.set(mat,{positions:[],normals:[],colors:[],indices:[]});
    const {positions,normals,colors,indices}=byMat.get(mat),off=positions.length/3;
    origin.position.set(x,y,z);origin.scale.set(w,h,d);
    if(angle?.isQuaternion)origin.quaternion.copy(angle);
    else origin.rotation.set(...(angle||[0,0,0]));
    origin.updateMatrix();matrix.getNormalMatrix(origin.matrix);col.set(c);
    const {position,normal}=geo.attributes;
    for(let i=0;i<position.count;i++){
      v.fromBufferAttribute(position,i).applyMatrix4(origin.matrix);positions.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(matrix);normals.push(v.x,v.y,v.z);
      colors.push(col.r,col.g,col.b)
    }
    for(const i of geo.index.array)indices.push(off+i)
  }
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,14,9),bar=new T.CylinderGeometry(1,1,1,9);
  const box=(...args)=>add(body,smooth,cube,...args),lamp=(...args)=>add(body,lit,cube,...args);
  function rod(p,m,c,a,b,w,d=w){
    const A=V(...a),B=V(...b),dir=B.clone().sub(A),len=dir.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize());
    A.lerp(B,.5);
    add(p,m,w===d?bar:new T.CylinderGeometry(d,w,1,10),c,A.x,A.y,A.z,w===d?w:1,len,w===d?w:1,q)
  }
  const tube=(...p)=>rod(body,smooth,...p);
  // Radius along the fuselage. The exponent rounds rectangular sections at the seams.
  function shell(x,y,c,rings,power=1,mat=smooth){
    const g=new T.BufferGeometry(),pts=[],ix=[],n=24;
    const sp=s=>Math.sign(s)*Math.pow(abs(s),power);
    for(let k=0;k<rings.length;k++){
      const [z,w,h=w,dy=0]=rings[k];
      for(let j=0;j<n;j++){
        const theta=j*PI*2/n;
        pts.push(x+w*sp(cos(theta)),y+h*sp(sin(theta))+dy,z);
        if(k){
          const a=(k-1)*n+j,b=(k-1)*n+(j+1)%n;
          ix.push(a,b,a+n,b,b+n,a+n)
        }
      }
    }
    g.setIndex(ix);g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.computeVertexNormals();add(body,mat,g,c)
  }
  shell(0,.709,dark,[[-1.93,.012,.014,.04],[-1.68,.165,.175],[-.55,.238,.286],[-.21,.162,.256],[.66,.216,.27],[1.215,.209,.16],[1.37,.011,.01]],.61);
  shell(0,.867,ivory,[[-2,.008,.008,-.09],[-1.91,.121,.108,-.081],[-1.28,.202,.163,-.032],[-.939,.24,.21,.008],[-.59,.232,.171,.026],[-.369,.16,.103,.006],[-.33,.004,.01]],.62);
  box(red,0,1.02,-1.372,.094,.016,.84,[-.145,0,0]);
  box(dark,0,1.103,-.908,.36,.067,.34);
  box(gunmetal,0,1.18,-.856,.32,.18,.064,[-.58,0,0]);
  lamp(0xffce70,0,1.201,-.815,.223,.062,.014,[-.58,0,0]);
  lamp(0xfff4c0,0,.811,-1.97,.163,.043,.052);
  shell(0,.966,boots,[[-.29,.142,.05,-.04],[-.115,.166,.084],[.39,.183,.084],[.55,.182,.126],[.662,.179,.087],[.7,.03,.016]],.55);
  shell(0,.86,ivory,[[.5,.152,.1],[.63,.244,.16],[1.07,.27,.198],[1.4,.213,.131,.09],[1.53,.193,.087,.14],[1.538,.009,.006,.14]],.5);
  box(night,0,1,1.521,.358,.13,.041);
  lamp(0xff4117,0,1.013,1.548,.304,.055,.009);
  box(gunmetal,0,.803,1.389,.288,.153,.048);
  box(ivory,0,.803,1.417,.247,.105,.006);
  // Condensed dot insignia on the tail plate.
  for(const [u,v] of [[0,0],[0,1],[0,2],[1,1],[2,0],[2,2],[2,3],[2,4],[3,3],[4,2],[4,3],[4,4]])
    box(red,(u-2)*.033,.803+(2-v)*.019,1.422,.012,.012,.005);
  // Leather field roll and twin buckled cinch straps behind the seat.
  tube(leather,[-.29,1.142,.831],[.29,1.142,.831],.137);
  const fans=[],nozzles=[];
  for(const s of [-1,1]){
    tube(brass,[s*.286,1.142,.831],[s*.302,1.142,.831],.099);
    tube(boots,[s*.148,1.142,.831],[s*.199,1.142,.831],.145);
    box(brass,s*.173,1.199,.964,.068,.045,.018);
    box(boots,s*.173,1.199,.978,.035,.022,.012);
    // Cinch stays, two buckle tongues and a rolled hem at either end.
    tube(dark,[s*.262,1.142,.831],[s*.276,1.142,.831],.14);
    tube(brass,[s*.156,1.2,.989],[s*.184,1.2,.989],.006);
    for(let j=0;j<5;j++)box(ochre,s*.175,1.165-j*.021,.978-(j-1)**2*.0019,.011,.003,.003);
    // Fairing supports, handlebars, leading canards, foot pegs.
    tube(gunmetal,[s*.095,1.027,-.706],[s*.24,1.258,-.391],.031);
    tube(dark,[s*.219,1.256,-.395],[s*.424,1.252,-.367],.042);
    tube(brass,[s*.395,1.252,-.371],[s*.407,1.252,-.37],.046);
    tube(dark,[s*.109,.515,.146],[s*.418,.515,.146],.043);
    box(gunmetal,s*.348,.508,.116,.157,.046,.283);
    box(ivory,s*.278,.717,-1.461,.334,.064,.73,[-.048,-s*.333,s*.24]);
    box(brass,s*.38,.754,-1.431,.038,.023,.456,[-.052,-s*.333,s*.24]);
    tube(gunmetal,[s*.144,.623,.483],[s*.66,.744,.876],.115);
    tube(brass,[s*.177,.527,.051],[s*.648,.505,-.233],.071);
    tube(dark,[s*.139,.844,-.664],[s*.593,.87,-.772],.072);
    // Turbine housings, layered rebuild seams, copper radiator vanes.
    const x=.684*s,y=.716;
    shell(x,y,night,[[-1.188,.007],[-1.17,.257],[-.9,.284],[.87,.289],[1.153,.274],[1.476,.23],[1.48,.008]]);
    shell(x,y,brass,[[-1.197,.225],[-1.183,.294],[-1.02,.32]]);
    shell(x,y,ivory,[[-1.068,.308],[-1.01,.329],[-.66,.35],[-.188,.342],[.328,.31],[.424,.278]],.86);
    const rotor=group(body,x,y,-1.19);
    fans.push(rotor);
    for(let i=0;i<11;i++){
      const a=i*PI*2/11;
      add(rotor,smooth,cube,i%2?0x75604e:0x645145,.129*sin(a),.129*cos(a),0,.05,.161,.01,[0,.48,-a,'ZXY'])
    }
    add(rotor,smooth,ball,gunmetal,0,0,-.011,.093,.093,.069);
    add(rotor,smooth,ball,brass,0,0,-.049,.044,.044,.043);
    box(dark,x+s*.329,.728,-.151,.023,.159,.485);
    for(let i=0;i<6;i++){
      box(i===0?brass:gunmetal,x+s*.348,.728,-.35+i*.075,.021,.164,.028,[.114,0,0])
    }
    tube(brass,[x+s*.244,.498,-.458],[x+s*.217,.5,.266],.021);
    tube(brass,[x+s*.229,.945,-.458],[x+s*.194,.955,.281],.017);
    box(ivory,x+s*.336,.697,.911,.024,.105,.235);
    for(let i=0;i<3;i++)box(red,x+s*.349,.697,.871+i*.047,.005,.083,.019,[-.34,0,0]);
    shell(x,y,red,[[-.825,.347],[-.67,.358],[-.61,.358]],.87);
    shell(x,y,red,[[-.575,.355],[-.546,.354]],.86);
    for(let i=0;i<6;i++)shell(x,y,i===0?brass:gunmetal,[[.34+i*.065,.27],[.355+i*.065,.326],[.377+i*.065,.327],[.389+i*.065,.281]],1);
    shell(x,y,ivory,[[.714,.28],[.773,.34],[1.066,.335],[1.185,.312],[1.194,.264]],.91);
    shell(x,y,red,[[1.04,.344],[1.14,.331]],.91);
    shell(x,y,brass,[[1.201,.278],[1.225,.315],[1.291,.284],[1.308,.266]]);
    shell(x,y,gunmetal,[[1.289,.276],[1.412,.306],[1.468,.308],[1.505,.291],[1.509,.237],[1.459,.213]]);
    // Paired thrust collars open independently under the rudder. Keep
    // the forward edge within the fixed cowl throughout the stroke.
    const collar=group(body,x,y,1.512);
    nozzles.push(collar);
    for(let i=0;i<12;i++){
      const a=i*PI/6,u=sin(a),v=cos(a);
      add(collar,smooth,cube,i%3?0x795c49:0xb39972,.226*u,.226*v,.042,.112,.039,.137,[.37,0,-a,'ZXY']);
      add(collar,smooth,cube,i%3?night:brass,.207*u,.207*v,.112,.102,.019,.026,[.37,0,-a,'ZXY']);
      box(i%3?dark:brass,x+u*.294,y+v*.294,1.426,.071,.048,.164,[0,0,-a]);
      box(0x8a4325,x+u*.245,y+v*.245,1.511,.021,.024,.012,[0,0,-a])
    }
    for(let i=0;i<2;i++){
      const lineX=x+s*(i?.199:.147);
      tube(i?brass:dark,[lineX,1.013,-.179],[lineX,1.003,.396],.014);
      tube(gunmetal,[lineX,1.003,.396],[lineX,.976,.749],.014);
      for(const z of [.015,.336,.632])tube(ochre,[lineX,1.012-.031*z,z],[lineX,1.011-.031*z,z+.027],.021)
    }
    for(let i=0;i<4;i++)box(dark,x,1.054-i*.005,-.312+i*.118,.146,.032,.066,[.14,0,0]);
    box(ivory,x+s*.156,1.04,.953,.081,.32,.26,[.37,0,-s*.39]);
    box(red,x+s*.199,1.166,1.012,.089,.045,.26,[.37,0,-s*.39]);
    lamp(0xff8f42,x+s*.191,1.142,1.137,.044,.054,.055);
    shell(x,y,0xff681f,[[1.494,.218],[1.497,.016]],1,lit);
    shell(x,y,0xffebaf,[[1.498,.17],[1.5,.002]],1,lit);
    shell(x,y,0x942719,[[1.501,.105],[1.55,.082],[1.565,.001]]);
  }
  function assemble(){
    for(const [p,map] of batches)for(const [material,b] of map){
      const geo=new T.BufferGeometry();
      for(const [name,buffer] of [['position',b.positions],['normal',b.normals],['color',b.colors]])
        geo.setAttribute(name,new T.Float32BufferAttribute(buffer,3));
      geo.setIndex(b.indices);
      mesh(p,geo,material,material!==lit)
    }
    batches.clear();
  }
  if(parked){assemble();return {root,fairing:smooth,setGold,get gold(){return goldTrim.isGold()}}}
  // Two bent legs and boots sit on the chassis. The body shifts against them on turns.
  for(const s of [-1,1]){
    const hip=[s*.107,1.12,.24],knee=[s*.253,.869,-.11],ankle=[s*.326,.611,.159];
    rod(body,fabric,dark,hip,knee,.122,.09);
    add(body,fabric,ball,gunmetal,...knee,.1,.102,.111);
    rod(body,fabric,dark,knee,ankle,.095,.066);
    rod(body,fabric,boots,[s*.291,.764,-.005],ankle,.089,.078);
    rod(body,fabric,brass,[s*.29,.747,.012],[s*.295,.724,.037],.093);
    add(body,fabric,ball,boots,s*.329,.601,.09,.078,.08,.148);
    add(body,fabric,cube,night,s*.329,.548,.084,.137,.039,.233);
  }
  add(pilot,fabric,ball,dark,0,.045,.008,.183,.141,.172);
  const soot=0x493a35,twill=0x675245,tape=0x9c7950;
  rod(pilot,fabric,soot,[0,.04,0],[0,.44,-.196],.149,.176);
  add(pilot,fabric,ball,twill,0,.414,-.181,.261,.139,.148);
  // Shoulders ride the saddle. The grips are bolted to the handlebars.
  const arms=[],bicep=.303,reach=.346;
  for(const s of [-1,1]){
    const shoulder=[s*.198,.422,-.175];
    const upper=group(pilot,...shoulder),lower=group(pilot);
    upper.name='sleeve';lower.name='bracer';
    const grip=V(s*.324,1.253,-.378);
    arms.push({s,upper,lower,grip});
    add(pilot,fabric,ball,twill,...shoulder,.092,.087,.109);
    rod(upper,fabric,soot,[0,0,0],[0,-bicep,0],.097,.076);
    add(upper,fabric,ball,twill,0,-.04,0,.094,.104,.1);
    for(const h of [.077,.112])rod(upper,fabric,h<.1?tape:boots,[0,-h,0],[0,-h-.017,0],.096);
    add(upper,fabric,ball,dark,0,-bicep,0,.083,.081,.088);
    rod(lower,fabric,soot,[0,0,0],[0,-reach,0],.078,.048);
    rod(lower,fabric,boots,[0,-.155,0],[0,-.314,0],.074,.056);
    for(const h of [.143,.192,.284])rod(lower,fabric,h<.16?tape:leather,[0,-h,0],[0,-h-.017,0],h<.2?.076:.064);
    add(body,fabric,ball,boots,...grip.toArray(),.07,.061,.069);
    for(let i=-1;i<=1;i++)add(body,fabric,ball,leather,grip.x+i*.036,1.246,-.429,.018,.039,.026);
    // Padded jacket yoke and the two seams along the spine.
    rod(pilot,fabric,boots,[s*.067,.065,.135],[s*.096,.437,-.042],.023);
    rod(pilot,fabric,tape,[s*.09,.351,-.002],[s*.218,.394,-.091],.01);
    for(let i=0;i<4;i++)rod(pilot,fabric,twill,[s*.086,.207+i*.034,.07-.016*i],[s*.14,.19+i*.034,.048-.016*i],.012)
  }
  const down=V(0,-1,0),inv=new T.Quaternion(),axis=V(),joint=V(),end=V(),bend=V();
  function steerArms(){
    inv.copy(pilot.quaternion).invert();
    for(const {s,upper,lower,grip} of arms){
      end.copy(grip).sub(pilot.position).applyQuaternion(inv);
      axis.subVectors(end,upper.position);
      const d=axis.length(),along=(d*d+bicep**2-reach**2)/(2*d);
      axis.normalize();
      bend.set(.43*s,-1,.61).projectOnPlane(axis).normalize();
      joint.copy(upper.position).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(max(0,bicep**2-along**2)));
      upper.quaternion.setFromUnitVectors(down,axis.subVectors(joint,upper.position).normalize());
      lower.position.copy(joint);
      lower.quaternion.setFromUnitVectors(down,axis.subVectors(end,joint).normalize())
    }
  }
  // Diagonal tool strap and canvas pouch.
  rod(pilot,fabric,leather,[-.179,.445,-.071],[.137,.12,.107],.029);
  add(pilot,fabric,cube,boots,.066,.193,.109,.202,.144,.075,[-.39,0,-.244]);
  add(pilot,fabric,cube,leather,.059,.22,.137,.21,.072,.042,[-.39,0,-.244]);
  add(pilot,fabric,cube,brass,.064,.203,.165,.036,.033,.021);
  // A close-fitting charcoal helmet with a bronze shield and a narrow ivory crown stripe.
  const head=group(pilot,0,.642,-.292);
  if(makeHead){
    const face=makeHead(T);face.position.set(0,.074,-.035);head.add(face)
  }else{
    add(head,smooth,ball,0x302a29,0,.011,.003,.145,.166,.17);
    add(head,smooth,ball,0x49211a,0,.018,-.09,.139,.112,.124);
    add(head,smooth,ball,ivory,0,.02,.009,.023,.161,.169);
    for(const s of [-1,1]){
      rod(head,smooth,dark,[s*.121,.014,0],[s*.15,.014,0],.069);
      rod(head,smooth,brass,[s*.15,.014,0],[s*.156,.014,0],.042)
    }
  }
  for(let i=0;i<2;i++)add(pilot,fabric,ball,silk,0,.528+i*.042,-.241,.199,.078,.202,[.08,0,i?.13:-.13]);

  assemble();
  const mobileShadow=!!(scene.userData?.touchAuto||scene.userData?.lowPower);
  const scarf=new T.MeshStandardMaterial({vertexColors:true,emissive:0x5f0a01,roughness:.95,side:T.DoubleSide});
  const tails=[0,1].map(i=>{
    const cloth=new T.PlaneGeometry(1,1,34,6),colors=[];
    for(let j=0;j<cloth.attributes.position.count;j++){
      const colIndex=j%35,row=Math.floor(j/35);
      col.setHex(i?0xc12e0d:0xf4340c);
      if(colIndex===32||colIndex===30)col.setHex(0xf79f5a);
      col.multiplyScalar((row===0||row===6?.51:1)*(.82+.16*sin(row*1.916+colIndex*.19)));
      colors.push(col.r,col.g,col.b)
    }
    cloth.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return mesh(pilot,cloth,scarf,!mobileShadow)
  });
  const glow=new T.ShaderMaterial({
    uniforms:{force:{value:0},clock:{value:0}},
    vertexShader:`varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;uniform float force,clock;
      void main(){
        float r=length(p);
        float a=atan(p.y,p.x+.00001);
        float vanes=.5+.5*cos(12.*a+2.*sin(r*4.-3.*clock));
        float halo=exp(-5.1*r*r);
        float burn=exp(-170.*pow(abs(r-.295),2.))*(.27+.73*vanes);
        vec3 heat=mix(vec3(1.,.26,.049),vec3(1.,.82,.4),exp(-12.*r*r));
        vec3 flux=heat*(.37+.43*force)*halo+vec3(1.,.49,.121)*burn*(.55+.42*force);
        gl_FragColor=vec4(flux,1.-smoothstep(.78,1.,r));
      }`,
    blending:T.AdditiveBlending,depthWrite:false,transparent:true
  });
  const flareGeom=new T.PlaneGeometry(1,1);
  const flares=[];
  for(const s of [-1,1]){
    const m=mesh(body,flareGeom,glow);m.position.set(s*.684,.716,1.52);flares.push(m)
  }

  const spray=dust?slipstream(T,body,still):null;
  let bank=0,pace=0,rotor=0,flutter=0;
  function update(dt,time,speed=0,steer=0,trim=0,travel=0,air=0){
    if(!root.visible)return;
    const t=still?0:time;
    const moving=min(1,abs(speed)/26);
    const loft=still?0:max(0,min(1,air));
    bank+=(max(-1,min(1,steer))*(.17+.83*moving)-bank)*(1-exp(-8*dt));
    pace+=(moving-pace)*(1-exp(-9*dt));
    body.position.y=.042*sin(2.2*t)+.009*sin(6.8*t)+pace*.053+.035*loft;
    body.rotation.set(-.034*pace+.011*sin(2.07*t),0,-bank*(still?.055:.193+.07*loft));
    pilot.rotation.z=-.11*bank;
    // The rider braces over the saddle and takes up the landing in his knees.
    pilot.rotation.x=still?0:.53*trim+.28*travel-.07*loft;
    pilot.position.y=1.105+(still?0:.28*min(0,travel)+.032*loft);
    steerArms();
    head.rotation.set(.052*pace-.042+.014*sin(t*2)-.64*pilot.rotation.x,-.32*bank+.061*sin(.76*t),.066*bank);
    glow.uniforms.clock.value=t;
    glow.uniforms.force.value=pace+max(0,trim*3-travel)+.38*loft+.043*sin(29*t);
    // Integrate angular velocity. Multiplying the clock by throttle made
    // the fans and scarf reverse when braking late in a long ride.
    if(!still){
      rotor=(rotor+dt*(1.5+pace*6.5+loft*1.8))%(2*PI);
      flutter=(flutter+dt*(4.2+pace*2.4+loft*1.9))%(2*PI)
    }
    fans[0].rotation.z=-rotor;fans[1].rotation.z=rotor;
    for(let i=0;i<2;i++){
      const side=i?1:-1,ring=nozzles[i],thrust=still?.5:max(0,min(1,pace+.22*bank*side+.25*loft));
      const radius=.9+.184*thrust;
      ring.scale.set(radius,radius,1.24-.33*thrust);
      ring.rotation.z=side*.139*thrust
    }
    for(const m of flares)m.scale.setScalar(.96+.29*pace+.22*loft+.024*sin(17*t));
    for(let i=0;i<2;i++){
      const g=tails[i].geometry,p=g.attributes.position;
      for(let j=0;j<p.count;j++){
        const v=(Math.floor(j/35)-3)/6,u=(j%35)/34*(1+.068*v),u2=u*u;
        const wave=sin(flutter-u*7.7+i*.86+v*.44);
        const x=-.094-u*(1-pace*.66)*(i?.9:1.34)-u2*(.35*bank+.21*wave+.056*sin(9*v));
        const y=.56+v*(i?.071:.117)+.103*u*wave-(i?.204:.054)*u2+.074*u*sin(2.9*t-u*5.3)+.14*loft*u;
        const z=-.17+u*((i?.85:1.08)+pace*.72+.28*loft)+.092*v*sin(7*u+t*3+2*v);
        p.setXYZ(j,x,y,z)
      }
      p.needsUpdate=true;g.computeVertexNormals()
    }
    spray?.(dt,pace,bank)
  }
  const rider=[pilot,body.children.find(o=>o.material===fabric)];
  update(0,0);return {root,fairing:smooth,update,rider,plumes:flares,setGold,get gold(){return goldTrim.isGold()}}
}

// The original Sun ride has no terrain emitter. Elsewhere leaves its
// plume on the ground in spindrift, so this never follows it into orbit.
function slipstream(T,body,still){
  const {sin}=Math;let phase=0;
  // Analytic slipstream. A particle always starts just behind a duct and drifts away on turns.
  const pCount=78;
  const dustGeo=new T.BufferGeometry();
  const particles=new T.BufferAttribute(new Float32Array(pCount*3),3).setUsage(T.DynamicDrawUsage);
  dustGeo.setAttribute('position',particles);
  const dustMat=new T.ShaderMaterial({
    vertexShader:`attribute float fade;varying float a;
      void main(){a=fade;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(42.,31./max(.2,-mv.z))*(.4+a*3.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying float a;void main(){vec2 c=gl_PointCoord*2.-1.;gl_FragColor=vec4(1.,.68,.34,a*(1.-smoothstep(.02,.92,dot(c,c))));}`,
    transparent:true,depthWrite:false
  });
  const fade=new T.BufferAttribute(new Float32Array(pCount),1).setUsage(T.DynamicDrawUsage);
  dustGeo.setAttribute('fade',fade);
  const dust=new T.Points(dustGeo,dustMat);dust.frustumCulled=false;body.add(dust);
  return (dt,pace,bank)=>{
    dust.visible=pace>.025&&!still;
    if(dust.visible){
      phase=(phase+dt*(1.4+pace*.7))%1;
      for(let i=0;i<pCount;i++){
        const a=(i*.618034+phase)%1,side=i%2?1:-1;
        const x=side*(.73+a*(.82+.69*sin(i*7.02)))-bank*2.4*a*a;
        const y=.29+.25*sin(i*39)+a*(.37+.49*sin(i*3.7));
        particles.setXYZ(i,x,y,1.06+a*(1.1+pace*5.4));
        fade.setX(i,.5*pace*(1-a)*(1-a))
      }
      particles.needsUpdate=fade.needsUpdate=true
    }
  }
}
