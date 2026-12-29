import {pedestrians,respond,fallenJoints} from './streetCrowd.js';
import {littleBourke,streetLevel} from './tramStreets.js';
import faces from './surfaces/nami.webp';
import {castMap,hairline,headShape,helix} from './portFaces.js';
import {south,north,floor,quay} from './riverWalk.js';
import {masonry} from './civic.js';
import {sunlight} from './yarraLight.js';
import {makeRoom,notice} from './sidestep.js';
import {boarding,stepHeight} from './boarding.js';
import {stepAt} from './streetWalk.js';
import {hold,takeaway,handset,drink,streetArms,relaxed} from './streetHands.js';
import {garment,seams} from './wardrobe.js';

const {PI,sin,cos,hypot,abs,min,max,atan2}=Math;
const tau=PI*2;
const hash=i=>{const a=sin(i*542.22+159.373)*8383.271;return a-Math.floor(a)};
const coats=[0x438580,0x61252c,0x364361,0x1c222b,0xccbea1,0x646351,0x35527f,0xac683a,0x333333,0xd4ab49,0x675c62,0x263140,0x28372e,0xeeeadc];
const styles=['bob','wave','crop','bob','bun','curl','crop','bob','wave','crop','tucked','wave'];
// Average both cheeks from the packed head landmarks. Ears, the nape
// and fingers should not change pigment at the edge of the photo.
const complexions=[0xbb856b,0xb8846f,0x6c4a3c,0xc58f78,0xab7257,0x815645,0xb67b65,0x97664d,0xa97460,0xaf7a66,0xac775d,0xa3755f];
const jeans=[0x392e2e,0x343843,0x222127,0x24354a,0x1a1e22,0x595356,0x756858];
const hair=[0x271b16,0x140f0e,0x613820,0x362526,0xb28046,0x171615,0x6e4933];

export function pedestrian(id){
 const style=id%styles.length;
 return {style,skin:complexions[style],hairCut:hair[style%hair.length],long:styles[style]==='bob'}
}

// One static head per cast member, reused by walkers at conversation
// distance. Hair, neck and ears share the face draw and its shadow.
function streetHead(T,cast,id){
 const shade=complexions[id],style=styles[id];
 const geo=headShape(T,{cast,face:id,skin:shade,style,hair:hair[id%hair.length],articulated:true});
 const {position,color,uv,surface}=geo.attributes;
 const form={p:[...position.array],c:[...color.array],index:[...geo.index.array]};
 hairline(T,form,hair[id%hair.length],style,true);
 for(const s of [-1,1])helix(form,s,new T.Color(shade),.099,.034,id);
 const n=form.p.length/3,layer=new Float32Array(n*3),coords=new Float32Array(n*2),gesture=new Float32Array(n*4),eyes=new Float32Array(n*4);
 const {muscle,lid}=geo.attributes;
 const sx=(uv.getX(234)-uv.getX(454))/.206,sy=(uv.getY(10)-uv.getY(152))/.211;
 for(let i=0;i<surface.count;i++){
   layer[3*i]=surface.getX(i);layer[3*i+1]=Math.max(0,surface.getZ(i));layer[3*i+2]=surface.getY(i);
   if(surface.getZ(i)>=0){
     gesture[4*i]=lid.getZ(i);gesture[4*i+1]=muscle.getY(i);
     gesture[4*i+2]=lid.getW(i);gesture[4*i+3]=muscle.getX(i)
   }
   if(layer[3*i+1]){
     eyes[4*i]=lid.getX(i);eyes[4*i+1]=lid.getY(i);eyes[4*i+2]=sx;eyes[4*i+3]=sy
   }
 }
 coords.set(uv.array);
 geo.deleteAttribute('normal');geo.deleteAttribute('surface');geo.deleteAttribute('lid');geo.deleteAttribute('muscle');
 geo.setAttribute('uv',new T.BufferAttribute(coords,2));
 geo.setAttribute('layer',new T.BufferAttribute(layer,3));
 geo.setAttribute('eye',new T.BufferAttribute(eyes,4));
 geo.setAttribute('gesture',new T.BufferAttribute(gesture,4));
 geo.setAttribute('position',new T.Float32BufferAttribute(form.p,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(form.c,3));
 geo.setIndex(form.index);geo.computeVertexNormals();
 return geo
}

// A shared set of joints for the people beyond talking distance. A
// passing group costs the same draw count as one walker.
function daylight(T,uniforms,saloons){
 const ink=new T.MeshLambertMaterial({vertexColors:true});
 ink.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.uniforms.saloons=saloons;
   shader.vertexShader='varying vec3 street;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     street=(instanceMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   shader.fragmentShader=sunlight+'uniform vec2 saloons;varying vec3 street;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 v=street-cameraPosition;
     float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
     outgoingLight=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*clears(street);
     outgoingLight+=vec3(.086,.064,.042)*rim;
     float along=street.z-(street.x<0.?saloons.x:saloons.y);
     float side=abs(street.x)-1.654;
     if(abs(along)<7.41&&abs(side)<1.49){
       vec3 N=inverseTransformDirection(normal,viewMatrix);
       float cabin=(1.-smoothstep(1.08,1.49,abs(side)))*(1.-smoothstep(7.,7.41,abs(along)));
       vec3 bulb=vec3(-side*sign(street.x),13.24-street.y,.523-mod(along,1.046));
       float lamp=max(0.,dot(normalize(bulb),N));
       float fill=.47+.38*abs(N.x)+.14*N.y;
       vec3 warm=vec3(1.,.692,.415)*(.236+.607*lamp)/(.49+dot(bulb,bulb));
       vec3 cool=fill*vec3(.289,.315,.422);
       float ground=.36+.64*smoothstep(11.21,11.81,street.y);
       vec3 lit=(diffuseColor.rgb*(warm+cool)+rim*(.018+.055*warm))*ground;
       outgoingLight=mix(outgoingLight,lit+outgoingLight*.28,cabin);
     }
     if(street.z< -817.&&street.x>115.&&street.z> -837.){
       vec3 light=vec3(119.63,13.016,-827.33)-street;
       vec3 strip=vec3(125.67,13.31,-822.35)-street;
       vec3 N=inverseTransformDirection(normal,viewMatrix);
       float lit=dot(N,normalize(light)),cool=dot(N,normalize(strip));
       outgoingLight+=diffuseColor.rgb*(vec3(1.,.57,.28)*(.16+max(0.,lit))*6.87/(.9+dot(light,light))
         +vec3(.53,.69,.88)*(.26+max(0.,cool))*7.37/(1.2+dot(strip,strip)));
       outgoingLight*=.34+.66*smoothstep(.015,.55,street.y-10.481);
     }
     outgoingLight=mist(outgoingLight,v);
     #include <opaque_fragment>`)
 };
 return ink
}

export function* joints(T,scene,ink,count,operators=0,ground){
 const space=new T.Group(),parts=[];
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const colour=new T.Color(),matrix=new T.Matrix4();
 function part(build,capacity=count,name='',cast=false){
   const geo=masonry(T,space,ink);
   build(geo);
   const form=geo.finish().geometry,attr=form.getAttribute('dye');
   const rgb=new T.Uint8BufferAttribute(new Uint8Array(attr.count*3),3,true);
   for(let i=0;i<attr.count;i++)rgb.setXYZ(i,attr.getX(i),attr.getY(i),attr.getZ(i));
   form.name=name;
   form.deleteAttribute('dye');
   form.setAttribute('color',rgb);
   return mount(form,ink,capacity,cast)
 }
 function mount(form,material,capacity,cast=false){
   const mesh=new T.InstancedMesh(form,material,capacity);
   // Compile the same shader before the first person enters the near field.
   if(form.hasAttribute('gesture'))mesh.setColorAt(0,colour.setRGB(0,0,1));
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.castShadow=!compact||cast;mesh.receiveShadow=true;mesh.frustumCulled=false;scene.add(mesh);
   mesh.count=0;parts.push(mesh);
   return (root,c,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{
     // Collars, jackets and bags already have their final transform.
     let transform=root;
     if(x||y||z||sx!==1||sy!==1||sz!==1){
       matrix.makeScale(sx,sy,sz);matrix.setPosition(x,y,z);matrix.premultiply(root);
       transform=matrix
     }
     const slot=mesh.count++;
     mesh.setMatrixAt(slot,transform);mesh.setColorAt(slot,colour.set(c));
     return slot
   }
 }
 const cast=castMap(T,faces),heads=[],lips=[],mouth=new T.Vector3();
 const facesInk=new T.MeshLambertMaterial({map:cast.map,vertexColors:true,side:T.DoubleSide});
 const light=ink.onBeforeCompile;
 seams(ink);
 facesInk.onBeforeCompile=shader=>{
   light(shader);
   shader.uniforms.resolved=cast.ready;
   // The three per-instance channels control lids, speech and a sideways
   // glance. Keep the pupil in the socket as the two eyelids close.
   shader.vertexShader='attribute vec3 layer;attribute vec4 gesture,eye;varying vec3 mask;varying vec2 iris;\n'+shader.vertexShader.replace('#include <color_vertex>',`
     vColor.rgb=color.rgb;
   `).replace('#include <begin_vertex>',`
     mask=layer;
     #include <begin_vertex>
     transformed+=gesture.xyz*instanceColor.x;
     transformed.y+=gesture.w*instanceColor.y;
     iris=eye.xy;
     if(layer.y>0.){
       vec2 aim=gesture.xy*instanceColor.x-vec2(.0047*instanceColor.z,0.);
       vMapUv+=aim*eye.zw*smoothstep(.04,.63,layer.y);
       iris+=aim*48.;
       mask.y*=1.-instanceColor.x;
     }`);
   shader.fragmentShader='varying vec3 mask;varying vec2 iris;uniform float resolved;\n'+shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`
     #include <color_fragment>
     diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(map,vMapUv).rgb,mask.x*resolved);
     if(mask.z>.0&&mask.z<1.02)diffuseColor.rgb=mix(vec3(.042,.008,.006),vec3(.54,.489,.433),1.-smoothstep(.19,.32,mask.z));`)
     .replace('#include <opaque_fragment>',`
       if(mask.y>0.){
         vec2 point=iris-vec2(-.133,.135);
         float glow=1.-smoothstep(.015,.114+min(.13,fwidth(point.x))*.59,length(point));
         outgoingLight+=vec3(.564,.633,.716)*glow*mask.y;
       }
       #include <opaque_fragment>`)
 };
 for(let i=0;i<styles.length;i++){
   const head=streetHead(T,cast,i),p=head.attributes.position;
   lips.push(new T.Vector3((p.getX(13)+p.getX(14))*.475,(p.getY(13)+p.getY(14))*.485-.059,(p.getZ(13)+p.getZ(14))*.473-.005));
   heads.push(mount(head,facesInk,Math.ceil(count/styles.length)+operators,true));
   if(i%3===2)yield
 }
 function outerwear(name){
   const shell=garment(T,name),drape=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
   drape.setUsage(T.DynamicDrawUsage);shell.setAttribute('drape',drape);
   return {draw:mount(shell,ink,count,true),drape}
 }
 const shirt=outerwear('jacket'),raincoat=outerwear('raincoat');
 const neck=mount(garment(T,'neck'),ink,count);
 const face=part(({turn,box})=>{
   turn(0,0,0,[[-.176,.064],[-.062,.064],[-.045,.079],[.022,.092],[.103,.091],[.163,.062],[.178,0]],0xffffff,9,1.236);
   box(0,.039,-.109,.029,.056,.041,0xe9cdac);
   for(const s of [-1,1]){
     box(.042*s,.067,-.097,.027,.012,.022,0x392d28);
     box(.089*s,.053,.004,.023,.047,.031,0xf5dec9)
   }
   box(0,-.003,-.104,.051,.01,.018,0x804133)
 },count,'',true);
 const cut=part(({turn})=>{
   turn(0,.064,.012,[[.018,.084],[.056,.109],[.109,.09],[.132,.049],[.137,0]],0xffffff,9,1.223);
   turn(0,0,.064,[[-.039,.067],[.053,.093],[.112,.091],[.161,.043]],0xffffff,8,.839)
 },2*count,'',true);
 // Detailed limbs always come in upper and lower pairs. Store the
 // distinction on the instance so it follows the pose in reflections.
 function pair(name){
   const shape=garment(T,name),halves=new Float32Array(4*count);
   for(let i=0;i<halves.length;i+=2)halves[i]=1;
   shape.setAttribute('drape',new T.InstancedBufferAttribute(halves,1));
   return mount(shape,ink,4*count,true)
 }
 const sleeves=pair('sleeve'),trousers=pair('leg');
 const trainers=mount(garment(T,'shoe'),ink,2*count);
 const distantArm=mount(garment(T,'sleeve',true),ink,count*6);
 const distantLeg=mount(garment(T,'leg',true),ink,4*count);
 const distantShoe=mount(garment(T,'shoe',true),ink,2*count);
 const glove=part(({turn,bar})=>{
   turn(0,-.086,0,[[-.016,.018],[-.002,.026],[.059,.028],[.096,.022]],0xffffff,7,1.36);
   for(let j=0;j<4;j++){
     const z=.019*j-.029;
     bar(0,-.071,z,-.004,-.145+.007*(j-1)**2,z-.005,.012,0xefe2d6,5,.0085)
   }
   bar(0,-.013,-.019,.007,-.086,-.055,.016,0xffffff,6,.011)
 },2*count);
 const bag=part(({turn,face,box})=>{
   turn(0,0,.192,[[.068,0],[.079,.132],[.123,.158],[.389,.15],[.503,.122],
     [.506,.122,0x766864],[.549,.087],[.564,0]],0xffffff,10,.64);
   turn(0,0,.259,[[.12,0],[.127,.111],[.241,.113],[.247,.108,0x534844],[.272,.08],[.279,0]],0xd2cac2,8,.457);
   box(0,.403,.289,.074,.041,.012,0xffc372);
   for(const s of [-1,1]){
     let l,r;
     for(const [x,y,z] of [[.108,.46,.16],[.129,.528,.077],[.142,.541,.012],[.138,.521,-.073],
        [.134,.453,-.124],[.146,.307,-.123],[.179,.169,-.049],[.174,.139,.034],[.102,.129,.168]]){
       const a=[s*x-.023,y,z],b=[s*x+.023,y,z];
       if(l)face(a,l,r,b,0x766861);
       l=a;r=b
     }
     box(s*.142,.322,-.123,.057,.041,.022,0xaca59e)
   }
 });
 // Overcast patches below the feet persist in the shade of the station.
 const contact=new T.InstancedMesh(new T.PlaneGeometry(1.636,1.13).rotateX(-PI/2),new T.ShaderMaterial({
   vertexShader:`varying vec2 point;
    void main(){
      point=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`varying vec2 point;
    void main(){
      float d=dot(point,point);
      gl_FragColor=vec4(.012,.008,.006,.59*exp(-d*23.));
    }`,
   depthWrite:false,transparent:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }),count*2+6);
 contact.frustumCulled=false;contact.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(contact);
 const cup=part(takeaway,count,'Takeaway cup'),phone=part(handset);
 const arms=streetArms(T),grips={};
 for(const kind of ['coffee','handset','brolly']){
   if(kind==='brolly'&&operators)continue;
   grips[kind]=mount(hold(T,kind),ink,count);
   yield
 }
 if(operators)grips.strap=mount(hold(T,'strap'),ink,operators);
 const leftHand=mount(relaxed(T,-1),ink,count),rightHand=mount(relaxed(T,1),ink,count);
 const local=new T.Matrix4(),knee=new T.Vector3();
 const cap=operators&&part(({turn,box})=>{
   turn(0,0,0,[[.095,0],[.095,.112],[.126,.113],[.134,.115,0xd6a858],[.141,.126],[.177,.137],[.201,.092],[.213,0]],0x18312f,16,1.13);
   turn(0,.096,-.099,[[0,0],[.004,.103],[.014,.102],[.024,0]],0x171b1a,14,.945);
   box(0,.159,-.151,.048,.034,.012,0xf8c569)
 },operators);
 const uniform=operators&&part(({box,bar,face})=>{
   for(const s of [-1,1]){
     const edge=[s*.073,.546,-.093],lapel=[s*.141,.512,-.122];
     face(edge,lapel,[0,.316,-.156],null,0x2e574c);
     face([0,.577,-.081],edge,[0,.399,-.161],null,0xf2e4cd);
     box(.194*s,.536,.003,.079,.023,.085,0x141d1f);
     box(.178*s,.548,.002,.013,.006,.082,0xd3a25d);
     box(.104*s,.386,-.134,.088,.017,.012,0x31574c,-s*.31)
   }
   bar(0,.524,-.151,0,.367,-.17,.016,0x132128,6,.024);
   for(let i=0;i<3;i++)bar(0,.309-.07*i,-.143,0,.309-.07*i,-.153,.01,0xffcf72,8);
   box(-.105,.429,-.144,.083,.029,.011,0xd7ac6e,.25)
 },operators);
 const palmUp=operators&&part(({turn,bar})=>{
   turn(0,0,0,[[-.387,.039],[-.358,.046],[-.329,.033],[-.3,.028]],0xffffff,9,.49);
   for(let i=0;i<4;i++){
     const x=(i-1.5)*.021;
     bar(x,-.378,0,x*1.38,-[.441,.454,.45,.434][i],-.01,.012,0xffffff,6,.009)
   }
   bar(-.024,-.344,0,-.073,-.383,-.014,.017,0xffffff,6,.012)
 },operators);
 const bendArm=new T.Matrix4();
 const trunk=new T.Matrix4(),upper=new T.Matrix4(),lower=new T.Matrix4(),pivot=new T.Matrix4(),toe=new T.Matrix4();
 const pose=fallenJoints(T);
 function fallen(n,near){
   const arm=near?sleeves:distantArm,leg=near?trousers:distantLeg,shoe=near?trainers:distantShoe;
   const rig=pose(n);
   trunk.makeRotationY(n.yaw).scale(n.scale).setPosition(n.x,n.y,n.z);
   shade(n.x,n.y,n.z,n.scale.x*1.23,n.scale.z*(1+Math.min(1,n.down.fall*2)),n.yaw);
   pivot.multiplyMatrices(trunk,rig.body.matrix);
   const top=n.jacket?raincoat:shirt;
   top.drape.setXY(top.draw(pivot,n.body),0,0);
   neck(pivot,n.skin);
   if(n.pack)bag(pivot,n.pack);
   upper.multiplyMatrices(pivot,rig.head.matrix);
   if(near)heads[n.style](upper,colour.setRGB(1,0,1),0,-.059,-.005,.95,.97,.946);
   else{face(upper,n.skin);cut(upper,n.hairCut)}
   for(const limb of rig.limbs){
     upper.multiplyMatrices(pivot,limb.arm.matrix);arm(upper,n.body,0,-.31,0);
     lower.multiplyMatrices(upper,limb.elbow.matrix);arm(lower,n.body,0,-.31,0,.809,.947,.883);
     glove(lower,n.skin,0,-.291,0);
     upper.multiplyMatrices(trunk,limb.hip.matrix);leg(upper,n.pants,0,-.457,0,1,.961,1);
     lower.multiplyMatrices(upper,limb.knee.matrix);leg(lower,n.pants,0,-.436,0,.857,.93,.864);
     toe.multiplyMatrices(lower,limb.shoe.matrix);shoe(toe,n.shoes)
   }
 }
 function stance(n){
   return n.guest||n.platform||n.transfer?(1-n.pace)*(1-(n.grip||0)):0
 }
 function plant(n,width=.096+stance(n)*.023){
   const floor=n.transfer?stepHeight:ground;
   for(let s=-1;s<=1;s+=2)stepAt(n,s,s*width,n.sideStep||0,n.stride??1,floor)
 }
 const detailRange=compact?14*14:18*18;
 function add(n,time,near,distance=0,planted=false){
   if(n.down)return fallen(n,near);

   const detailed=near&&distance<detailRange;
   const arm=detailed?sleeves:distantArm,leg=detailed?trousers:distantLeg,shoe=detailed?trainers:distantShoe;
   const {pace,phase,body,skin,pants,hairCut,yaw}=n;
   const focus=n.attention||0,brace=n.brace||0,watch=focus*(n.glance||0);
   const swing=cos(phase)*pace;
   const grip=n.grip||0;
   const idle=stance(n),listen=n.listening||0;
   const idlePhase=time*.736+n.key*2.176;
   const picture=(n.picture||0)*(1-brace*.89)*(1-focus*.62);
   const scroll=n.phone?(.81+.135*sin(1.432*idlePhase))*(1-focus*.93)*(1-listen)*(1-pace*.44):0;
   const reachCup=n.cup&&!n.canopy?drink(n,time):0;
   const sip=reachCup*reachCup*(3-2*reachCup)*(1-brace)*(1-listen)*(1-(n.talking||0));
   const wait=idle*(sin(idlePhase)*.033+.025*cos(n.key*2.351));
   const chat=(n.talking||0)*(1-focus);
   const reply=(n.peer?.talking||0)*(1-focus);
   const point=chat*(.58+.42*sin(time*5.037+n.key));
   const step=n.transfer?.144*max(0,1-abs(abs(n.x)-3.108)/.54):0;
   const seated=(n.seat||n.car)&&!n.driver;
   const load=n.car?(n.car.swayZ||0)*-n.car.s*sin(yaw):n.sway||0;
   const sway=-.027*pace*sin(phase)+wait+load*(n.car?.164:.43);
   const height=(n.seat||(n.car?.548:1.017))-pace*(.036+.026*cos(2*phase-.29))+.004*sin(time*2.176+n.key)-.039*brace-step;
   const deck=n.car?(n.car.heave||0)+n.car.s*n.originZ*(n.car.trim||0):n.deck||0;
   trunk.makeRotationY(yaw).scale(n.scale).setPosition(n.x,n.y+deck,n.z);
   if(n.step&&n.seat){
     // The seat is one riser above the shoes. Keep each contact on
     // the right glass panel rather than projecting onto the riser.
     matrix.makeScale(.61,1,.32).setPosition(n.x,n.y+n.step+.006,n.z-.047)
   }else{matrix.copy(trunk);matrix.elements[13]+=.011}
   if(!n.step||n.seat)contact.setMatrixAt(contact.count++,matrix);
   pivot.makeRotationY(.11*swing+.083*scroll+.079*chat+watch*(.29+.24*brace)+.28*listen*n.look+(n.twist||0)*(1-focus));
   if(brace) pivot.multiply(bendArm.makeRotationX(.129*brace)).multiply(bendArm.makeRotationZ(-.106*watch*brace));
   if(n.driver){
     if(n.car.lean)pivot.multiply(bendArm.makeRotationX(-.13*n.car.lean)).multiply(bendArm.makeRotationZ(.12*n.car.lean))
   }else{
     pivot.multiply(bendArm.makeRotationX(-.039*reply-.066*pace-.043*scroll-(n.seat?.167:n.car?.063:0)+.034*sip+.017*sin(time*1.81+n.key)));
     pivot.multiply(bendArm.makeRotationZ(.042*sin(phase-.24)*pace-.025*scroll+.024*chat-load*(n.car?.64:.91)));
   }
   pivot.setPosition(sway,height,.012*idle+.026*brace);
   if(seated)local.copy(pivot).invert();
   pivot.premultiply(trunk);
   const top=n.jacket?raincoat:shirt,torso=top.draw(pivot,body);
   neck(pivot,skin);
   if(n.driver)uniform(pivot,0xffffff);
   if(n.pack)bag(pivot,n.pack);
   const read=max(scroll,picture);
   const look=n.look*(1-focus)*(1-.92*read)*(1-.86*sip)*(n.peer?.54:1)+watch*(.71-.24*brace)+.17*scroll+.063*picture;
   const scan=n.gaze||0;
   const phonePitch=n.seat?-.499:n.car?-.527:-.648;
   const nod=(n.seat?.146:.052*pace)*(1-focus)+(n.tilt||0)*focus+scan*(1-focus)*(1-read)+phonePitch*scroll+(.96*picture-.723)*picture
     +idle*.037*sin(time*3.34+n.key)-.24*brace+.15*sip**6-.092*sin(sip*PI)+.082*reply*sin(8.59*time+.4)+.046*point;
   upper.makeRotationY(look).multiply(bendArm.makeRotationX(nod)).setPosition(0,.677,-.021-.014*scroll);
   if(n.cup)mouth.copy(lips[n.style]).applyMatrix4(upper);
   upper.premultiply(pivot);
   if(near){
     const t=(time*(1+.1*sin(n.key*2))+n.key*2.59)%3.617;
     const blink=max(0,min(1,(t-1.28)*16,(1.5-t)*8));
     const jaw=chat*(.38+.17*cos(19*time+n.key)+.14*sin(time*31));
     heads[n.style](upper,colour.setRGB(blink,jaw,min(1,max(-1,watch*.72+.13*scroll+.224*sin(idlePhase*2)+.17*sin(idlePhase*5.21)))),0,-.059,-.005,.95,.97,.946)
   }
   else{
     face(upper,skin);cut(upper,hairCut,0,0,0,1,n.long?1.096:1,n.long?1.13:1);
     if(n.long)cut(upper,hairCut,0,-.087,.092,.96,1.227,.772)
   }
   if(n.driver)cap(upper,0xffffff);
   const width=.096+idle*.023;
   if(!planted)plant(n,width);
   for(let s=-1;s<=1;s+=2){
     // Keep the pelvis above the loaded foot. Knees still bend in
     // the direction of travel as the shoulders swing across it.
     const f=s>0?n.rightFoot:n.leftFoot;
     if(n.step){
       matrix.makeScale(.226,1,.5).premultiply(bendArm.makeRotationY(yaw+f.yaw));
       matrix.setPosition(f.contactX-.038*sin(yaw),n.y+.005,f.contactZ-.038*cos(yaw));
       contact.setMatrixAt(contact.count++,matrix)
     }
     // A wider stance moves the feet, not the tops of the thighs.
     const hipX=s*(seated?.074:.084)+sway*.77,hipY=height+.012*s*sin(phase)*pace,hipZ=s*.019*swing;
     const dx=f.localX-hipX,dy=hipY-f.height,dz=f.localZ-hipZ;
     const length=hypot(dy,dx);
     const angle=atan2(-dz,length),k=Math.acos(min(1,hypot(length,dz)/.95));
     upper.makeRotationX(angle+k);
     if(dx)upper.premultiply(bendArm.makeRotationZ(atan2(dx,dy)));
     upper.setPosition(hipX,hipY,hipZ);
     if(seated)knee.set(0,-.475,0).applyMatrix4(upper).applyMatrix4(local);
     // The red steps and the tram seats are different heights. Measure
     // the lap in the leaning torso's frame, as we do for the hands.
     top.drape.setComponent(torso,s>0?1:0,seated?atan2(-knee.z,-knee.y):angle+k);
     upper.premultiply(trunk);
     leg(upper,pants,0,-.474,0);
     lower.makeRotationX(-2*k).setPosition(0,-.475,0).premultiply(upper);
     leg(lower,pants,0,-.449,0,.857,.966,.864);
     toe.makeRotationY(f.yaw).multiply(bendArm.makeRotationX(f.pitch)).setPosition(f.localX,f.height,f.localZ).premultiply(trunk);
     shoe(toe,n.shoes);

     const carry=s<0?n.phone||n.picture?'handset':null:n.canopy?'brolly':n.cup?'coffee':null;
     const overhead=s>0&&grip&&n.rail;
     if(carry||overhead){
       if(overhead)arms.hang(n.rail,pivot,grip);
       else arms.carry(carry,n,time,.453-.012*idle,mouth,look,sip,scroll,picture);
       upper.multiplyMatrices(pivot,arms.upper);lower.multiplyMatrices(pivot,arms.lower);
       arm(upper,body,0,-.309,0);
       arm(lower,body,0,-.31,0,.809,.947,.883);
       toe.multiplyMatrices(pivot,arms.item);
       if(near&&distance<10*10)grips[overhead?'strap':carry](toe,skin);
       else glove(toe,skin,s*.034,.04,.016,1.3,.68,1.45);
       if(carry==='handset')phone(toe,0xffffff);
       else if(carry==='coffee')cup(toe,0xffffff);
       else if(carry==='brolly')n.canopy(n,toe)
     }else if(seated){
       arms.restOn(s,knee);
       upper.multiplyMatrices(pivot,arms.upper);lower.multiplyMatrices(pivot,arms.lower);
       arm(upper,body,0,-.309,0);
       arm(lower,body,0,-.31,0,.809,.947,.883);
       toe.makeRotationY(.33*s).multiply(bendArm.makeRotationX(.76)).multiply(lower.makeRotationZ(-s*.93)).setPosition(arms.to).premultiply(pivot);
       if(near&&distance<7*7)(s>0?rightHand:leftHand)(toe,skin);
       else glove(toe,skin)
     }else{
       const lead=s===(n.key%2?1:-1)||n.cup||n.canopy;
       const speak=lead?.227*chat+.264*point:.089*chat;
       const fold=idle*(.293+.192*sin(n.key*6.564+idlePhase*.457));
       const t=.339*s*cos(phase-.193)*pace;
       const bend=.126+pace*.293*max(0,-s*cos(phase));
       const guard=brace*max(.19,min(1,.59-.91*s*watch));
       const shoulder=-.175+t+.28*bend+speak+.48*guard;
       upper.makeRotationX(shoulder).multiply(bendArm.makeRotationZ(s*(.077+idle*(.061+.023*sin(idlePhase))+.137*guard+.248*speak)-load*.68));
       const palm=n.driver&&s>0?n.car.palm:0;
       if(n.driver)upper.makeRotationX(.154+.46*palm).multiply(bendArm.makeRotationZ((.362+.129*sin(6*n.car.wave))*palm));
       upper.setPosition(s*.202,.453-.012*idle,0).premultiply(pivot);
       arm(upper,body,0,-.309,0);
       const elbow=.312+.137*s*cos(phase-.77)*pace+fold+1.68*speak;
       lower.makeRotationY(s*(.183+.26*idle+.59*guard)).multiply(bendArm.makeRotationX(elbow+guard*1.403));
       if(speak)lower.multiply(bendArm.makeRotationY(s*1.13*speak));
       if(n.driver)lower.makeRotationX(1.563+.548*palm);
       lower.setPosition(0,-.31,0).premultiply(upper);
       arm(lower,body,0,-.31,0,.809,.947,.883);
       if(n.driver&&s>0)palmUp(lower,skin);
       else if(detailed&&distance<7*7){
         toe.makeRotationY(-s*(.19+.5*point)).multiply(bendArm.makeRotationZ(-s*1.8*speak)).setPosition(0,-.31,0).premultiply(lower);
         (s>0?rightHand:leftHand)(toe,skin)
       }
       else if(near)glove(lower,skin,0,-.291,0,1,1,1);
       else arm(lower,skin,0,-.406,0,.703,.345,.716)
     }
   }
 }
 function begin(){contact.count=0;for(const m of parts)m.count=0}
 function finish(){
   shirt.drape.needsUpdate=raincoat.drape.needsUpdate=true;
   contact.instanceMatrix.needsUpdate=true;
   for(const m of parts){
     m.visible=m.count>0;
     if(!m.visible)continue;
     m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true
   }
 }
 function shade(x,y,z,width,length,yaw){
   matrix.makeScale(width,1,length).premultiply(pivot.makeRotationY(yaw)).setPosition(x,y+.013,z);
   contact.setMatrixAt(contact.count++,matrix)
 }
 return {add,plant,begin,finish,cast,shade,parts}
}

export function* commuters(T,scene,shared,trams,guests,street){
 const group=[];
 function journey(n,x,y,z,dx=0,dz=0,length=0,wait=2){
   const id=group.length,d=hypot(dx,dz)||1,pace=length?1.172+.629*hash(id):0;
   const height=.894+.162*hash(id+271),width=.819+.291*hash(id+179);
   const style=id%styles.length;
   group.push({key:id,style,body:coats[(id*3+n)%coats.length],skin:complexions[style],hairCut:hair[style%7],
     pants:jeans[(id*2+n)%7],shoes:id%3?0x241e19:0xdddacf,pack:id%4?0:0x60371c,long:styles[style]==='bob',
     scale:new T.Vector3(width,height,height),originX:x,originZ:z,y,dx:dx/d,dz:dz/d,
     length,wait,cup:id%4===3,spaceX:0,spaceZ:0,cruise:pace,progress:hash(id+342)*2*(length+wait),speed:0,
     yaw:atan2(-dx,-dz),look:0,phase:hash(id+419)*tau,pace:0})
 }
 for(let i=0;i<11;i++){
   const x=-227+11.579*i;
   journey(2,x,quay,south(x)+2.04+i%2,1,.184,61+hash(i)*16)
 }
 for(let i=0;i<13;i++){
   const x=-202+i*13.287;
   journey(0,x,2.7,north(x)-1.43-i%3,1,.19,27)
 }
 for(let i=0;i<11;i++){
   const side=i%2===0?1:-1;
   journey(1,(11.516+.84*(i%4))*side,floor,30.67-4*i,0,-1,99+i%4*9,1+i%3)
 }
 for(let i=0;i<6;i++)journey(2,11.33+.519*(i%5),floor,-62-60*hash(i),0,-1,60);
 for(let i=0;i<11;i++){
   const x=-74.8+i*4.802;
   journey(4,x,quay,south(x)+3.142+.806*(i%3-1),1,.211,21)
 }
 for(let i=0;i<16;i++){
   const side=i%2?1:-1;
   // Leave both sides of the door free before people trade places.
   journey(1,side*(3.786+hash(i)*.927),10.71,i===3?-88.64:-81-i*4.311,-side,-.14+i%3*.251);
   const n=group.at(-1);
   n.platform=trams.find(t=>t.s===side);n.listening=n.bearing=0;
   n.phone=!n.cup&&(i%3!==1||i===13)
 }
 for(let i=0;i<14;i++)journey(1,-154+i*6.593,floor,-197.229-i%3*.788,1,0,28+hash(i)*12);
 for(let i=0;i<10;i++)journey(0,17.5+i*2.92,floor,-226.17+(i%3)*1.5,1,0,37);
 for(let i=0;i<12;i++)journey(4,19.417+i*3.841,floor,-174.07+i%5*3.216,.91,.16,17.261);
 for(let i=0;i<17;i++)journey(0,-9.369-(i%4)*1.024,floor,-245-i*5.66,0,-1,71);
 for(let i=0;i<9;i++)journey(0,-11.432-(i%2)*2.275,floor,50.271-22*i,0,-1,38.461);
 for(let i=0;i<6;i++)journey(1,-14.267,floor,21.36-i*13.46,-1,-.353+hash(i+87));
 for(let i=0;i<12;i++)journey(1,-11.553-1.098*(i%3),floor,-102-i*6.7,0,-1,35.17);
 for(let i=0;i<7;i++)journey(1,-44.182+i*4.484,floor,-196.834-i%2*.91,1,.007,10.452);
 for(const [x,z,dx,dz] of [[-19.13,-196.43,-1,1],[-21.24,-195.42,1,-1],[-33.18,-196.73,1,.12],[-31.89,-196.28,-1,-.28],[-27.88,-185.393,-1,-.23],[-29.066,-185.341,1,-.12]])
   journey(1,x,floor,z,dx,dz);
 // The passengers share the footpath cast and its draw calls. Run the
 // knee solver with feet below the lip of the seat rather than a stride.
 for(const car of trams)for(const [side,z] of [[1,3.103],[-1,4.093],[-1,-5.224],[1,-3.261],[1,-4.525]]){
   journey(3,side*.856,11.525,z,-side,.19);
   const n=group.at(-1);
   n.car=car;n.pack=0;n.cup=z>4;
   n.scale.y=.964+.068*hash(n.key)
 }
 for(const side of [-1,1])for(let k=0;k<8;k++){
   const z=-247-k*69.7;
   for(let i=0;i<6;i++){
     const a=i===0?0:(.627*i+hash(i)*.24);
     const lane=[11.237,6.524,9.462,7.09,9.907,6.174][i];
     journey(3,lane*side,floor,z-44*hash(k*6+i+side),0,-1,28.74+6.383*a,1.43);
     group.at(-1).street=true
   }
 }
 for(const s of [-1,1]){
   // Along Little Bourke the lamp standards leave one clear strip beside
   // the kerb. Use the quieter street side when two people pass.
   for(let j=0;j<5;j++){
     const mid=25.378+j*27.511;
     for(let k=0;k<3;k++){
       journey(2,mid,10.50,littleBourke+s*2.465,1,0,25.302,1.492);
       const n=group.at(-1);
       n.shop=s;
       n.cruise=1.068+hash(j*41+s)*.637;
       n.progress=(25.302+1.492)*2*((hash(j*17+s)+k/3)%1)
     }
   }
   for(const x of [27.311,64.72,92.349,133.63]){
     journey(2,x,10.505,littleBourke+s*3.674,1,s*.478);
     journey(2,x+1.173,10.505,littleBourke+s*3.491,-1,-s*.376)
   }
 }
 for(const [i,guest] of guests.entries()){
   journey(1,guest.x,10.481,guest.z,1,0);
   const n=group.at(-1);
   n.guest=guest;n.yaw=guest.turn;
   n.cup=i===1||i===7;n.phone=i===3||i===9;
   n.pack=i===2||i===5?0x593529:0;
   n.body=coats[(i*5+4)%coats.length]
 }
 // Add the operators last so the regulars keep their faces and routes.
 for(const car of trams){
   journey(0,0,11.492,6.62*car.s,0,car.s);
   const n=group.at(-1),style=car.s<0?11:5;
   n.driver=true;n.car=car;n.scale.set(1,1,1);
   n.style=style;n.skin=complexions[style];n.hairCut=hair[style%hair.length];
   n.body=0x1e443d;n.pants=0x2c332f;n.long=false;n.cup=false;n.pack=0
 }
 const board=trams.map(car=>{
   function passenger(){
     journey(1,0,10.706,0);
     const n=group.at(-1);
     n.scale.set(.854+.163*hash(n.key),1,1);n.cup=false;
     return n
   }
   return boarding(car,passenger(),[passenger(),passenger(),passenger()])
 });
 const saloons={value:new T.Vector2()};
 const bones=yield* joints(T,scene,daylight(T,shared,saloons),group.length,trams.length,street.ground);
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const maxRange=compact?145*145:210*210,nearRange=compact?26*26:35*35;
 const nearby=[],frustum=new T.Frustum(),proj=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),2.4);
 let placed=false;
 function update(dt,time,p,feet,camera){
   bones.begin();
   saloons.value.set(trams[0].z,trams[1].z);
   for(const exchange of board)exchange(dt);
   nearby.length=0;
   if(placed)for(const n of group){
     if(abs(n.z-p.z)<40&&abs(n.x-p.x)<40)nearby.push(n)
   }
   if(camera){
     proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
     frustum.setFromProjectionMatrix(proj)
   }
   const offRiver=p.z< -129||p.z>120;
   for(const n of group){
     if(respond(n,dt,street)){
       const d=(n.x-p.x)**2+(n.z-p.z)**2;
       if(d<maxRange)bones.add(n,time,d<nearRange,d);
       continue
     }
     const span=n.length+n.wait;
     if(n.length){
       const side=n.progress<span?1:-1;
       const d=n.progress%span;
       const v=n.cruise*Math.min(1,Math.max(0,(n.length-d)*2.1),.16+d*2.2);
       n.progress=(n.progress+(v>.191?v:n.cruise)*dt)%(2*span);
       const step=side>0?min(n.length,d):max(0,n.length-d);
       const yaw=atan2(-side*n.dx,-side*n.dz)+(d>n.length?PI*(d-n.length)/n.wait:0);
       n.yaw+=atan2(sin(yaw-n.yaw),cos(yaw-n.yaw))*(1-Math.exp(-8*dt));
       n.speed=v;
       n.pace=min(1,v*.78);
       n.x=n.originX+n.dx*step;n.z=n.originZ+n.dz*step;
       if(n.shop)n.z+=n.shop*(.406*sin(n.yaw)-.229)
     }else if(!n.transfer){n.x=n.originX;n.z=n.originZ}
     if(n.platform){
       const car=n.platform,along=car.s*(car.z-n.z);
       const listen=max(0,min(1,(42+along)/19,(22-along)/11));
       n.listening+=(listen-n.listening)*(1-Math.exp(-dt*(3+n.key%4)));
       const turn=max(-1.04,min(1.04,atan2(along+5,3)));
       n.bearing+=(turn-n.bearing)*(1-Math.exp(-dt*4.5))
     }
     if(n.guest){
       const q=n.guest;
       if(q.hide)continue;
       n.x=q.x;n.z=q.z;
       n.y=10.481+.17*min(1,max(0,(q.x-119.289)*2.312))*(q.place===0);
       n.pace=q.tail?1:q.speed*.587;
       n.phase=(n.phase+dt*n.pace*6.384)%tau;
       const pair=q.place===1||q.place===5||q.place===8;
       const addressed=q.place===2||q.place===6||q.place===9;
       const listen=max(0,min(1,.8+1.67*sin(.438*time+.107*q.place)));
       n.talking=pair&&!n.phone?listen*(1-n.pace):0;
       const turn=q.turn+(1-n.pace)*(.268*sin(.676*time+n.key*2.3)+.327*cos(3.48*q.place)
         +(pair?-1.872:addressed?.417:0)*listen);
       n.yaw+=atan2(sin(turn-n.yaw),cos(turn-n.yaw))*(1-Math.exp(-8.73*dt))
     }
     if(n.car){n.x+=n.car.x;n.z+=n.car.z}
     const x=n.x-p.x,z=n.z-p.z;
     const r=x*x+z*z;
     if(r>maxRange)continue;
     if(!n.car&&!n.guest){
       const near=feet&&(!n.transfer||abs(n.x)>3.53)&&abs(p.y-n.y)<1.6;
       let pace=n.speed;
       if(near&&(r<(n.length?1024:96)||n.spaceX||n.spaceZ))pace=makeRoom(n,p,feet,dt,street,placed&&r<1024?nearby:group);
       else{n.sideStep=n.spaceX=n.spaceZ=0;n.stride=1}
       n.pace=min(1,pace*.78);
       n.phase=(n.phase+pace*dt*tau/(1.311*n.scale.y*max(.41,n.pace)))%tau
     }
     if(n.driver){
       const holding=n.car.hold>0&&r<18*18;
       const ahead=-n.car.s*z,near=(ahead>.3&&r<9*9)||holding;
       const rawLook=holding?atan2(-n.car.s*x,max(.4,ahead)):atan2(-n.car.s*x,ahead);
       const look=near?max(-1.12,min(1.12,rawLook)):.134*sin(.95*time+n.key);
       n.look+=(look-n.look)*(1-Math.exp(-dt*6.6));
       n.gaze=(n.gaze||0)+((near?-.174:-.047)-(n.gaze||0))*(1-Math.exp(-dt*4.2));
       bones.add(n,time,r<65*65,r);continue
     }
     // Skip distant off-screen commuters outside both the shadow box and Yarra mirror.
     if(camera&&r>38*38&&(offRiver||n.z< -130||n.z>120)){
       sphere.center.set(n.x,n.y+1.1,n.z);
       if(!frustum.intersectsSphere(sphere))continue
     }
     n.look=.303*sin(.827*time+42.281*n.key)+(n.passing||0);
     if(n.platform)n.look+=(n.bearing-n.look)*n.listening;
     if(feet&&(!n.transfer||abs(n.x)>3.53)&&abs(p.y-n.y)<1.6&&(r<64||n.attention))notice(n,p,feet,dt);
     else n.attention=n.brace=n.surprise=0;
     if(n.guest){
       n.look-=.491*n.talking;
       if(n.phone)n.look=.153;
       else if(r<3.79)n.look-=.28
     }
     if(n.shop){
       n.z=littleBourke+n.shop*min(2.644,abs(n.z-littleBourke));
       n.y=streetLevel(n.x,n.z)
     }
     if(n.street)n.y=streetLevel(n.x,n.z);
     bones.add(n,time,r<nearRange,r)
   }
   placed=true;
   bones.finish()
 }
 update.people=pedestrians(group);
 update.cast=bones.cast;
 update.shade=bones.shade;
 return update
}
