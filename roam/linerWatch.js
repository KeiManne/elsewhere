const {PI,sin,cos,atan2,hypot,min,max,abs,pow}=Math;
const shell=0xfff8e5,edge=0xc6c6bf,cloth=0x191c24,seal=0x303039,steel=0x58606a,brass=0xbd8051;
const stripe=0xffffff,glass=0x071224,signal=0x94f7ff;

// Weathered pearl ceramic, elastic seals, and the hangar lights in the smoked glass.
// One material for each crew member, with their own colour and charge indicator.
export function finish(T,colour,apron){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.09});
 const charge={value:0};
 material.customProgramCacheKey=()=>apron?'watch-apron':'watch-seated';
 material.onBeforeCompile=shader=>{
   if(apron)Object.assign(shader.uniforms,apron);
   Object.assign(shader.uniforms,{unitColour:{value:new T.Color(colour)},charge});
   const attrs='varying vec3 localP; varying float surface;';
   shader.vertexShader=attrs+'attribute float finish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;surface=finish;');
   shader.fragmentShader=attrs+(apron?'uniform highp sampler3D bounceVolume;uniform vec3 roomOrigin,roomSize;':'')+`
   uniform vec3 unitColour;
   uniform float charge;
   float grain(vec3 p) {
     p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);
   }
   `+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   if(surface>1.5&&surface<2.5)diffuseColor.rgb=unitColour;
   if(surface<2.5&&vViewPosition.z<8.){
     float grit=grain(floor(localP*640.));
     if(surface<.5) {
       diffuseColor.rgb*=.97+.067*grit;
       vec3 q=vec3(localP.x+localP.y*.32,localP.y,localP.z);
       float scuff=grain(floor(q*vec3(129.,950.,250.)));
       float chips=grain(floor(q*80.));
       float wear=smoothstep(.97,1.,chips)*smoothstep(.44,.9,grit);
       wear+=smoothstep(.982,1.,scuff)*smoothstep(.54,.89,chips);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.167,.135,.116),min(wear*.69,1.)*(1.-smoothstep(3.,8.,vViewPosition.z)));
     }else if(surface<1.5){
       diffuseColor.rgb*=.87+.23*grit+.16*cos(localP.y*790.);
     }
   }
   `).replace('#include <opaque_fragment>',`
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float rim=pow(1.-min(1.,abs(dot(normal,normalize(vViewPosition)))),3.);
   ${apron?`
   // The blue ramp, amber work bays and dark overhead trusses are in
   // world space. A gaze across the deck changes the visor reflection.
   vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   vec3 face=inverseTransformDirection(normal,viewMatrix);
   vec4 lightField=texture(bounceVolume,(p+.48*face-roomOrigin)/roomSize);
   vec3 bounce=lightField.rgb*lightField.rgb;
   outgoingLight*=mix(vec3(.34,.39,.46),vec3(.95,.92,.89),lightField.a);
   outgoingLight+=diffuseColor.rgb*bounce*(1.48+face.y*.54);
   vec3 aperture=p+r*(p.z+42.)/max(.1,-r.z);
   float bow=smoothstep(0.,.08,-r.z)*(1.-smoothstep(.89,1.06,max(abs(aperture.x/22.),abs((aperture.y-12.)/12.))));
   vec3 wall=p+r*(22.-sign(r.x)*p.x)/max(abs(r.x),.1);
   float aisle=smoothstep(0.,.08,abs(r.x))*(1.-smoothstep(.14,.97,abs(wall.y-9.45)*.28))*(1.-smoothstep(.04,.16,abs(fract((wall.z+36.)*.1+.5)-.5)));
   vec3 gloss=vec3(.36,.69,1.63)*bow+vec3(1.55,.72,.26)*aisle;
   outgoingLight+=gloss*(.16+.44*rim)+vec3(.042,.092,.171)*rim;
   `:'outgoingLight+=diffuseColor.rgb*.24;'}

   if(surface>2.5&&surface<3.5) {
     float line=smoothstep(.935,.994,cos(24.*r.x+1.73*r.z));
     float light=smoothstep(-.43,.49,r.y);
     outgoingLight=vec3(.003,.006,.014)+light*vec3(.032,.066,.114);
     outgoingLight+=line*light*vec3(.07,.11,.19);
     outgoingLight+=smoothstep(.96,.98,cos(15.*r.y))*light*vec3(.13,.15,.18);
     outgoingLight+=rim*vec3(.29,.23,.19);
     ${apron?'outgoingLight+=gloss*(.22+.4*rim);':''}
   }
   if(surface>3.5)outgoingLight=mix(vec3(.25,1.3,1.8),vec3(3.,.4,.04),charge);
   #include <opaque_fragment>
   `)
 };
 return {material,charge}
}

// Bake every plate and gasket attached to a joint into a single indexed mesh.
// The four skeletons share these meshes. Coordinates here are in metres.
export function armour(T,hands=false){
 const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(1,10,8),disc=new T.CylinderGeometry(1,1,1,14);
 const q=new T.Object3D(),v=new T.Vector3(),c=new T.Color();
 let xyz=[],rgb=[],surfaces=[],indices=[];
 function point(x,y,z,colour){
   c.setHex(colour);xyz.push(x,y,z);rgb.push(c.r,c.g,c.b);
   surfaces.push(colour===signal?4:colour===glass?3:colour===stripe?2:colour===cloth?1:0)
 }
 function bake(){
   const g=new T.BufferGeometry();
   for(const [name,values,n] of [['position',xyz,3],['color',rgb,3],['finish',surfaces,1]])g.setAttribute(name,new T.Float32BufferAttribute(values,n));
   g.setIndex(indices);g.computeVertexNormals();
   xyz=[];rgb=[];surfaces=[];indices=[];
   return g
 }
 function solid(shape,colour,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   q.position.set(x,y,z);q.scale.set(w,h,d);q.rotation.set(rx,ry,rz);q.updateMatrix();
   const offset=xyz.length/3;
   for(let j=0;j<shape.attributes.position.count;j++){
     v.fromBufferAttribute(shape.attributes.position,j).applyMatrix4(q.matrix);
     point(v.x,v.y,v.z,colour)
   }
   for(const i of shape.index.array)indices.push(offset+i)
 }
 const box=(...args)=>solid(cube,...args),round=(...args)=>solid(orb,...args);
 const boss=(colour,x,y,z,r,d)=>solid(disc,colour,x,y,z,r,d,r,0,0,PI/2);
 function stitch(start,n){
   for(let j=0;j<n;j++){
     const a=start+j,b=start+(j+1)%n;
     indices.push(a,a+n,b,b,a+n,b+n)
   }
 }
 // Successive cross sections run from crown to sole. Lower power squares the profile.
 function loft(colour,rows,power=.8,n=16){
   const f=x=>Math.sign(x)*pow(abs(x),power);
   let start=xyz.length/3;
   for(const [y,rx,rz,z=0,x=0] of rows){
     const offset=xyz.length/3;
     for(let k=0;k<n;k++){
       const a=k*2*PI/n;
       point(x+rx*f(sin(a)),y,z+rz*f(cos(a)),colour)
     }
     if(offset>start)stitch(offset-n,n)
   }
   const end=xyz.length/3-n;
   for(let j=1;j<n-1;j++)indices.push(start,start+j,start+j+1,end,end+j+1,end+j)
 }
 // Front plate with a sloping rim, centreline and optionally swept-back sides.
 function plate(colour,s,outline,z,depth=.015,rim=.12,sweep=0){
   const n=outline.length;
   let area=0,x0=0,y0=0;
   for(let j=0;j<n;j++){
     const [x,y]=outline[j],[u,w]=outline[(j+1)%n];
     area+=s*(x*w-u*y);x0+=x/n;y0+=y/n
   }
   const start=xyz.length/3;
   for(const [inset,back] of [[1,-depth],[1,-depth*.36],[1-rim,0]]){
     for(let j=0;j<n;j++){
       const [u,w]=outline[area<0?n-j-1:j],x=x0+(u-x0)*inset;
       point(s*x,y0+(w-y0)*inset,z+back-sweep*abs(x),colour)
     }
   }
   for(let j=0;j<n;j++){
     const a=start+j,b=start+(j+1)%n;
     for(const k of [0,n])indices.push(a+k,b+k,a+k+n,b+k,b+k+n,a+k+n)
     if(j>0&&j<n-1)indices.push(start+2*n,a+2*n,b+2*n)
   }
 }
 const sides=[-1,1];
 // Pelvis and pressure belt.
 loft(cloth,[[.126,.165,.109],[.025,.202,.132],[-.073,.185,.123],[-.114,.136,.085]]);
 loft(seal,[[.104,.187,.137],[.086,.208,.145],[.022,.21,.146],[.014,.198,.135]],.69);
 plate(edge,1,[[-.087,.038],[.087,.038],[.077,-.042],[.045,-.086],[-.045,-.086],[-.077,-.042]],.147,.04);
 box(steel,0,.06,.153,.13,.07,.026);
 box(edge,0,.06,.169,.104,.05,.012);
 box(cloth,0,.06,.178,.056,.012,.007);
 for(const s of sides){
   for(let j=0;j<2;j++){
     const x=s*(.094+j*.056),z=.143-.025*j;
     box(edge,x,.059,z,.048,.069,.032,0,s*(.13+j*.36));
     box(steel,x,.07,z+.017,.032,.009,.005,0,s*(.13+j*.36))
   }
   box(seal,s*.205,.038,0,.057,.144,.126,0,0,-s*.1);
   box(edge,s*.228,.068,0,.026,.069,.113,0,0,-s*.1)
 }
 const pelvis=bake();
 // Ribbed pressure suit and an overlapping breastplate, with the air pack behind.
 loft(cloth,[[.554,.141,.117],[.488,.235,.15],[.365,.231,.139],[.192,.168,.115],[.022,.164,.109]]);
 for(let j=0;j<3;j++){
   const y=.162+j*.054;
   loft(j===2?edge:seal,[[y,.159+j*.011,.106],[y-.012,.18+j*.009,.132],[y-.04,.18+j*.007,.135],[y-.052,.165+j*.008,.123]],.83);
   plate(j===2?shell:edge,1,[[-.104,y],[.104,y],[.079,y-.041],[0,y-.057],[-.079,y-.041]],.145,.022)
 }
 loft(edge,[[.523,.17,.129],[.469,.246,.16],[.369,.246,.159],[.308,.219,.144],[.281,.188,.138]],.78);
 loft(shell,[[.53,.181,.138],[.486,.243,.169],[.421,.251,.171],[.365,.244,.166],[.326,.212,.158],[.314,.197,.141]],.75);
 loft(steel,[[.561,.134,.135],[.545,.153,.153],[.519,.162,.15],[.51,.14,.142]]);
 loft(cloth,[[.626,.11,.11],[.578,.117,.104],[.54,.13,.127]]);
 box(steel,0,.369,-.159,.296,.356,.134);
 box(edge,0,.382,-.201,.273,.312,.088);
 for(let j=0;j<5;j++)box(seal,0,.321+j*.021,-.248,.178,.012,.012);
 for(const s of sides){
   plate(shell,s,[[.006,.476],[.119,.511],[.209,.49],[.243,.426],[.218,.354],[.124,.34],[.015,.376]],.201,.048,.124,.125);
   plate(edge,s,[[.006,.366],[.121,.329],[.211,.342],[.17,.298],[.035,.28],[.007,.305]],.183,.033,.13,.141);
   box(steel,s*.182,.484,.115,.054,.095,.086,.33,s*.32,-s*.34);
   box(shell,s*.18,.505,.121,.046,.075,.086,.33,s*.32,-s*.34);
   box(brass,s*.182,.472,.169,.035,.013,.009,0,s*.28,-s*.32);
   box(steel,s*.142,.404,-.191,.055,.319,.1);
   box(stripe,s*.142,.49,-.194,.057,.062,.104)
 }
 box(seal,-.101,.424,.191,.105,.042,.012,0,-.14);
 for(let j=0;j<3;j++)box(j===2?signal:edge,-.134+.031*j,.424,.195+j*.0044,.02,.012,.007,0,-.14);
 for(let j=0;j<3;j++)box(stripe,.123+j*.016,.434,.188-j*.002,.01,.043-j*.007,.007,0,.14,-.3);
 box(seal,0,.192,.121,.158,.177,.037);
 const chest=bake();
 // The helmet has a high swept brow, a continuous inset lens and a low chin seal.
 loft(cloth,[[.25,.141,.145,-.009],[.12,.141,.144,-.011],[.052,.127,.125],[.017,.101,.103]]);
 loft(edge,[[.273,.131,.136,-.009],[.22,.153,.157,-.017],[.106,.148,.157,-.022],[.055,.133,.137,-.012],[.036,.105,.108,-.019]],.9,24);
 loft(seal,[[.252,.154,.152,.007],[.225,.163,.182,.008],[.164,.154,.18,.011],[.144,.139,.158,.018]],.83,24);
 loft(glass,[[.233,.153,.178,.016],[.217,.157,.185,.018],[.17,.149,.179,.019],[.145,.119,.153,.038]],.84,32);
 loft(shell,[[.357,.034,.05,-.028],[.35,.075,.094,-.028],[.329,.112,.136,-.019],[.299,.138,.164,-.015],[.262,.155,.181,-.01],[.247,.163,.197,.004],[.235,.163,.201,.005],[.229,.154,.194,.003]],.89,28);
 loft(shell,[[.148,.128,.153,.028],[.127,.139,.158,.031],[.084,.119,.156,.033],[.042,.088,.123,.067],[.026,.07,.109,.067]],.79,24);
 plate(seal,1,[[-.062,.128],[0,.15],[.062,.128],[.045,.063],[.028,.049],[-.028,.049],[-.045,.063]],.2,.024,.11);
 plate(shell,1,[[-.055,.126],[0,.141],[.055,.126],[.04,.083],[0,.067],[-.04,.083]],.207,.015,.16);
 for(let j=0;j<3;j++)box(steel,0,.09+j*.012,.208,.051+j*.008,.005,.003);
 box(steel,0,.265,.179,.065,.018,.011,-.44);
 box(edge,0,.266,.184,.041,.01,.006,-.44);
 for(const s of sides){
   plate(edge,s,[[.125,.179],[.155,.162],[.134,.086],[.076,.048],[.046,.069],[.075,.13]],.208,.033,.17,.54);
   box(steel,s*.098,.127,.158,.036,.009,.008,0,s*.45,s*.36);
   box(stripe,s*.098,.11,.158,.035,.008,.008,0,s*.45,s*.36);
   boss(seal,s*.144,.164,-.01,.076,.037);
   boss(shell,s*.166,.164,-.01,.067,.023);
   boss(steel,s*.179,.164,-.01,.045,.008);
   boss(stripe,s*.183,.164,-.01,.033,.008);
   box(brass,s*.18,.167,-.069,.018,.05,.014);
   box(seal,s*.151,.217,.054,.035,.042,.068,0,s*.2);
   box(signal,s*.152,.218,.09,.016,.012,.005,0,s*.2)
 }
 const helmet=bake();
 const limbs=sides.map(s=>{
   // Floating shoulder cups overlap the underlayer at the armpits.
   round(cloth,0,-.055,0,.091,.14,.106);
   loft(cloth,[[-.083,.082,.083],[-.198,.073,.079],[-.315,.06,.059]]);
   loft(shell,[[.096,.03,.054],[.084,.068,.088],[.045,.101,.113],[.002,.116,.13],[-.068,.112,.123],[-.084,.098,.119]],.82);
   loft(stripe,[[-.042,.113,.129],[-.076,.114,.127],[-.093,.102,.117]],.79);
   loft(edge,[[-.089,.102,.123],[-.099,.104,.12],[-.111,.095,.11]]);
   boss(steel,s*.111,.011,0,.031,.014);boss(edge,s*.12,.011,0,.022,.008);
   box(stripe,s*.125,.011,0,.006,.009,.03);
   loft(edge,[[-.123,.076,.083],[-.14,.085,.09],[-.215,.077,.077],[-.227,.069,.072]]);
   for(let k=0;k<3;k++)box(steel,s*.078,-.154-k*.021,0,.016,.009,.054);
   const arm=bake();
   round(cloth,0,0,0,.069,.07,.072);
   loft(cloth,[[-.036,.064,.071],[-.105,.079,.067],[-.285,.05,.046]]);
   loft(shell,[[-.059,.068,.067],[-.08,.09,.084],[-.159,.077,.079],[-.232,.063,.062],[-.247,.054,.054]],.75);
   loft(stripe,[[-.185,.073,.075],[-.206,.071,.068]],.78);
   box(seal,s*.081,-.126,.007,.018,.086,.064,0,0,-s*.123);
   box(signal,s*.092,-.126,.007,.006,.048,.013,0,0,-s*.123);
   box(steel,0,-.123,.081,.066,.061,.012,.068);
   for(let k=-1;k<=1;k++)box(signal,.017*k,-.121,.089,.009,.039,.005,.068);
   loft(seal,[[-.245,.061,.057],[-.274,.06,.056],[-.288,.049,.049]]);
   // A wave needs a working wrist and knuckles. Only the bridge uses them.
   let fore,palm,fingers;
   if(hands){
     fore=bake();
     round(cloth,0,-.046,.004,.047,.062,.063);
     box(edge,s*.042,-.04,.006,.021,.063,.087);
     round(seal,-s*.03,-.048,.055,.026,.049,.025,-s*.46);
     palm=bake();
     for(let k=0;k<4;k++){
       const h=[.069,.079,.073,.056][k],z=.045-k*.03;
       round(cloth,0,-h*.5,z,.016,h*.61,.014,0,.048-.035*k);
       round(seal,-s*.007,-h,z,.015,.025,.014,-s*.32);
       box(steel,s*.014,-.019,z,.006,.025,.019)
     }
     fingers=bake()
   }else{
     round(cloth,0,-.322,.004,.055,.069,.063);
     box(edge,s*.045,-.316,.006,.021,.063,.087);
     for(let k=0;k<4;k++)round(cloth,-s*.008,-.36,.047-k*.03,.05,.034,.017);
     round(seal,-s*.028,-.323,.055,.029,.04,.025,.27);
     fore=bake()
   }
   loft(cloth,[[.011,.094,.105],[-.097,.105,.105],[-.294,.082,.081],[-.443,.069,.074]]);
   loft(shell,[[-.085,.094,.106],[-.123,.106,.117],[-.236,.103,.115],[-.331,.082,.089],[-.348,.073,.081]],.82);
   plate(shell,1,[[-.075,-.144],[.059,-.131],[.081,-.208],[.044,-.302],[-.043,-.306],[-.077,-.198]],.127,.044,.15);
   box(steel,s*.097,-.216,-.008,.018,.157,.049);
   box(edge,s*.107,-.214,-.008,.015,.104,.046);
   box(stripe,s*.117,-.179,-.008,.009,.016,.034);
   for(let k=0;k<2;k++)box(steel,0,-.254-k*.018,.127,.074-k*.014,.007,.005);
   const thigh=bake();
   round(cloth,0,0,0,.08,.086,.082);
   loft(cloth,[[0,.069,.074],[-.167,.081,.08],[-.45,.061,.063]]);
   loft(edge,[[-.086,.088,.089],[-.111,.096,.098],[-.227,.091,.104,-.017],[-.352,.07,.081],[-.374,.064,.074]],.8);
   plate(shell,1,[[-.083,-.103],[.083,-.103],[.049,-.363],[0,-.398],[-.049,-.363]],.115,.055,.22,.16);
   boss(seal,s*.078,0,0,.046,.009);boss(steel,s*.085,0,0,.033,.01);
   plate(seal,1,[[-.088,.053],[0,.089],[.088,.053],[.076,-.062],[0,-.113],[-.076,-.062]],.114,.067);
   plate(shell,1,[[-.082,.05],[0,.079],[.082,.05],[.068,-.055],[0,-.101],[-.068,-.055]],.129,.04,.28);
   box(steel,0,-.033,.129,.055,.008,.004);
   const shin=bake();
   loft(cloth,[[.045,.066,.078],[-.023,.078,.136,.046],[-.066,.082,.145,.051],[-.097,.08,.144,.049]],.63);
   loft(edge,[[.04,.07,.079],[.015,.077,.094,.009],[-.037,.086,.15,.056],[-.056,.084,.151,.056]],.67);
   loft(shell,[[.013,.048,.055,.124],[-.025,.075,.077,.132],[-.057,.079,.078,.131]],.63);
   box(seal,0,-.076,.194,.105,.024,.014);
   boss(steel,s*.076,.008,-.01,.026,.008);
   const boot=bake();
   return {s,arm,fore,palm,fingers,thigh,shin,boot}
 });
 return {pelvis,chest,helmet,limbs}
}

// The same flight-deck armour, now sitting down. Keep the shins under the
// knees, then aim the forearms over the table instead of using a walk cycle.
export function seatedCrew(T,room,stations,hands=false){
 const kit=armour(T,hands);
 return stations.map(([x,y,z,yaw,colour],i)=>{
   const {material:coat,charge}=finish(T,colour);
   function joint(parent,shape,x=0,y=0,z=0){
     const m=shape?new T.Mesh(shape,coat):new T.Group();
     m.position.set(x,y,z);parent.add(m);return m
   }
   const root=joint(room,null,x,y,z);
   root.rotation.y=yaw;root.scale.setScalar(1.28);
   const seat=joint(root,kit.pelvis,0,.584),chest=joint(seat,kit.chest),helmet=joint(chest,kit.helmet,0,.575,.032);
   const arms=kit.limbs.map(({s,arm,fore,palm,fingers,thigh,shin,boot})=>{
     const knee=joint(seat,thigh,s*.118),lower=joint(knee,shin,0,-.445);
     knee.rotation.set(-1.46,s*.22,.02*s);lower.rotation.x=1.45;
     joint(lower,boot,0,-.445).rotation.y=s*.1;
     const elbow=joint(chest,arm,s*.296,.45),hand=joint(elbow,fore,0,-.298);
     const wrist=hands&&joint(hand,palm,0,-.276),tips=hands&&joint(wrist,fingers,0,-.082);
     return {elbow,hand,s,wrist,tips}
   });
   return (t,move,dismay,look,landing,voice,act)=>{
     const sigh=sin(t*1.77+i*4);
     chest.rotation.x=.132+.025*sigh+.24*move-.23*dismay;
     helmet.rotation.set(.23-.56*dismay+.05*sigh,.15*sin(t*1.52)+look,.071*cos(t*1.11)+.136*dismay);
     charge.value=voice*.88;
     if(act){
       chest.rotation.y=look*.33;
       chest.rotation.z=act.ear*.091-act.wave*.074;
       helmet.rotation.y=look*.67+.046*sin(t*1.53);
       helmet.rotation.x-=.133*act.wave-.089*act.tap;
       helmet.rotation.z+=.086*act.ear
     }
     helmet.rotation.x+=.096*voice;
     if(landing){
       helmet.updateWorldMatrix(true,false);
       landing.set(0,.421,-.022).applyMatrix4(helmet.matrixWorld);landing.y-=room.position.y
     }
     for(const {elbow,hand,s,wrist,tips} of arms){
       const reach=s===1?move:0;
       elbow.rotation.set(-.213-reach*1.13-dismay*1.2,-s*(.198+.26*dismay),s*(.176+.57*dismay));
       hand.rotation.set(-1.2+.879*reach-.68*dismay,.08*s,-.28*s);
       if(!act)continue;
       const wave=s>0?act.wave:0,ear=s>0?act.ear:0,up=wave+ear;
       const tap=s<0?act.tap:0,rock=wave*sin(12*act.time);
       // The left hand lifts clear of the visor. The right keeps time on the desk.
       elbow.rotation.x+=(-1.48-elbow.rotation.x)*up+.235*wave-.086*ear+.089*tap;
       elbow.rotation.y+=(s*.28-elbow.rotation.y)*up-.28*wave;
       elbow.rotation.z+=(s*.39-elbow.rotation.z)*up+.322*wave;
       hand.rotation.x+=(-1.74-hand.rotation.x)*wave+(-2.396-hand.rotation.x)*ear+.083*tap;
       hand.rotation.z+=.402*wave-.213*ear;
       wrist.rotation.set(-.075+.23*ear+.15*rock,s*(-.31+1.47*wave+.38*ear),.41*rock+.21*ear);
       tips.rotation.z=-s*(.76-.67*up-.3*tap)

     }
   }
 })
}

export function watchModels(T,scene,tex,apron){
 const root=new T.Group(),kit=armour(T);
 scene.add(root);
 function suit(i){
   const {material,charge:lamp}=finish(T,[0x296a62,0xb64822,0x326091,0xc88728][i],apron);
   function joint(parent,geometry,x=0,y=0,z=0){
     const node=geometry?new T.Mesh(geometry,material):new T.Group();
     node.castShadow=node.receiveShadow=!!geometry;
     node.position.set(x,y,z);parent.add(node);return node
   }
   const full=joint(root),scale=joint(full),pelvis=joint(scale,kit.pelvis);
   const chest=joint(pelvis,kit.chest),helmet=joint(chest,kit.helmet,0,.575,.032);
   const limbs=kit.limbs.map(k=>{
     const arm=joint(chest,k.arm,k.s*.296,.45);
     const fore=joint(arm,k.fore,0,-.298);
     const thigh=joint(pelvis,k.thigh,k.s*.118);
     const shin=joint(thigh,k.shin,0,-.445);
     const boot=joint(shin,k.boot,0,-.445);
     return {s:k.s,arm,fore,thigh,shin,boot}
   });
   const shadow=new T.Mesh(new T.PlaneGeometry(2.04,1.46),new T.MeshBasicMaterial({map:tex,color:0,transparent:true,opacity:.89,depthWrite:false}));
   shadow.rotation.x=-PI*.5;shadow.position.y=.067;full.add(shadow);
   let phase=i*1.71,last=0,move=0;
   function pose(x,z,yaw,t,pace,charge,impact,flinch,lift,appear){
     const dx=x-full.position.x,dz=z-full.position.z,dt=min(.07,max(0,t-last));
     last=t;
     if(pace)phase+=min(.64,hypot(dx,dz)*4.78)*Math.sign(dx*sin(yaw)+dz*cos(yaw));
     move+=(pace-move)*(1-Math.exp(-dt*16));
     const swing=sin(phase)*move,breath=sin(t*2.33+i*3),wind=charge*(2-charge);
     const lean=.119*move-.167*wind+.398*impact-.304*flinch;
     const height=.953-.054*move-.028*abs(swing)-.121*wind-.051*impact-.075*flinch+.004*breath;
     full.position.set(x,0,z);full.rotation.y=yaw;
     scale.scale.setScalar(max(.001,appear*[1.237,1.207,1.25,1.214][i]));
     pelvis.position.set(.018*cos(phase)*move,height,lift*.16);scale.position.y=lift;
     chest.rotation.set(lean,.173*swing+.21*(impact-wind),.049*move*cos(phase)+.084*flinch);
     chest.position.y=breath*.006;
     helmet.rotation.set(.075-.74*lean+.093*wind-.31*flinch,.123*sin(t*1.281+i)-chest.rotation.y,.022*breath);
     lamp.value=max(wind,impact,charge>.62?1.25:0);
     for(const {s,arm,fore,thigh,shin,boot} of limbs){
       // Two equal leg links. Keep the supporting sole planted through the windup.
       const reach=s*(.07*(1-move)+.264*swing+.055*wind);
       const bounce=max(0,s*cos(phase))*move;
       const down=height-.098-.134*bounce;
       const bend=Math.acos(min(1,hypot(down,reach)/.89));
       thigh.rotation.set(-atan2(reach,down)-bend,0,s*(.057+.127*wind));
       shin.rotation.x=2*bend;
       boot.rotation.set(.214*bounce-thigh.rotation.x-shin.rotation.x,s*.128,-thigh.rotation.z);
       arm.rotation.set(.094+s*.514*swing-.019*breath-.69*wind-1.88*impact+.34*flinch,-s*(.13+.33*wind),s*(.112+.59*wind+.287*flinch));
       fore.rotation.set(-.383-.166*move-1.38*wind+.255*impact-.3*flinch,0,-s*.056)
     }
     shadow.rotation.x=-PI*.5;shadow.material.opacity=.89/(1+lift)
   }
   let glance=0;
   function greet(x,z,px,pz,t,dt,reduced){
     const incline=-Math.atan(.38);
     pose(x,z,0,reduced?0:t,0,0,0,0,0,1);
     full.position.y=(z-6.55)*.38+.029;
     for(const limb of limbs)limb.boot.rotation.x+=incline;
     shadow.rotation.x+=incline;
     const watch=pz>z-1&&hypot(px-x,pz-z)<10?atan2(px-x,max(.2,pz-z)):0;
     glance+=(max(-1.1,min(1.1,watch))-glance)*(reduced?1:1-Math.exp(-dt*6.8));
     helmet.rotation.y+=glance;helmet.rotation.x+=incline*.74
   }
   // The radio light follows speech, including the gaps between words.
   // Clove counts the clouds. Moss checks the sky before answering.
   let signal=0,gesture=0,listen=0;
   function voice(dt,seconds,volume,partner,reduced){
     const ease=1-Math.exp(-dt*9.6);
     signal+=(volume-signal)*ease;
     lamp.value=min(1,signal*1.42);
     if(reduced)return;
     const aside=seconds>.38&&seconds<(i===1?1.65:1.27);
     gesture+=((aside?1:0)-gesture)*ease;
     listen+=((partner?1:0)-listen)*ease;
     helmet.rotation.y+=(i?1:-1)*(.74*listen+.21*gesture);
     helmet.rotation.x+=.062*signal-.236*gesture;
     helmet.rotation.z+=.075*listen-.083*gesture;
     if(i===1||i===2){
       const {arm,fore}=limbs[i===1?1:0];
       arm.rotation.x-=gesture*1.23;
       arm.rotation.z+=(i===1?.37:-.36)*gesture;
       fore.rotation.x-=gesture*1.348
     }
   }
   return {full,pose,greet,voice}
 }
 return {root,suits:Array.from({length:4},(_,i)=>suit(i))}
}
