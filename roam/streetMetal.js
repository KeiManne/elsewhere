import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {coastalFinish} from './streetGloss.js';

// One indexed buffer for a complete fitting. Keep local coordinates and
// material identity through batching so the wear can move with the object.
export function forge(T){
 const pos=[],norm=[],paint=[],index=[],finish=[],dye=new T.Color();
 const rubber=0,steel=1,enamel=2,foil=3,body=4,lid=5;
 function part(g,c,kind){
   const start=finish.length,a=g.attributes.position,b=g.attributes.normal;
   dye.setHex(c);
   for(let i=0;i<a.count;i++){
     pos.push(a.getX(i),a.getY(i),a.getZ(i));
     norm.push(b.getX(i),b.getY(i),b.getZ(i));
     paint.push(dye.r,dye.g,dye.b);finish.push(kind)
   }
   if(g.index)for(const id of g.index.array)index.push(start+id);
   else for(let i=0;i<a.count;i++)index.push(start+i)
 }
 function box(x,y,z,w,h,d,c,k=enamel,lip=0){
   const g=lip?new RoundedBoxGeometry(w,h,d,1,lip):new T.BoxGeometry(w,h,d);
   part(g.translate(x,y,z),c,k)
 }
 function lathe(x,y,z,profile,c,k=steel,n=24,axis='y'){
   const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n);
   if(axis==='x')g.rotateZ(-Math.PI/2);
   if(axis==='z')g.rotateX(Math.PI/2);
   part(g.translate(x,y,z),c,k)
 }
 function rod(x,y,z,r,h,c,k=steel,axis='y',n=12){
   const g=new T.CylinderGeometry(r,r,h,n);
   if(axis==='x')g.rotateZ(-Math.PI/2);
   if(axis==='z')g.rotateX(Math.PI/2);
   part(g.translate(x,y,z),c,k)
 }
 function mesh(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('normal',new T.Int8BufferAttribute(norm.map(x=>Math.round(127*x)),3,true));
   g.setAttribute('color',new T.Uint8BufferAttribute(paint.map(x=>Math.round(255*x)),3,true));
   g.setAttribute('finishID',new T.Uint8BufferAttribute(finish,1));
   g.setIndex(index);
   return g
 }
 return {part,box,lathe,rod,mesh,rubber,steel,enamel,foil,body,lid}
}

export function model(T,kind){
 const {part,box,lathe,rod,mesh,rubber,steel,enamel,foil,body,lid}=forge(T);
 const dark=0x20232b,edge=0x404552,zinc=0xafaca2,cream=0xfff5da;
 if(kind==='signal'){
   lathe(0,0,0,[[.157,0],[.157,.022],[.148,.039],[.128,.044],[.115,.368],
     [.113,.507],[.105,.54],[.079,.572],[.073,.615],[.065,5.992],[.018,6.041],[0,6.041]],0x38494b,enamel,16);
   for(const y of [.072,.382,.563,1.304,1.513,5.249,5.783]){
     const r=y<.5?.13:y<.7?.094:.082;
     lathe(0,y,0,[[r-.011,0],[r,.007],[r,.035],[r-.012,.042]],edge,steel,16)
   }
   for(let j=0;j<4;j++){
     const a=j*Math.PI/2+.785;
     rod(.132*Math.cos(a),.045,.132*Math.sin(a),.014,.022,zinc,steel,'y',6)
   }
   // Rubber guard, stamped surround and the button itself.
   box(0,1.41,.113,.178,.307,.163,0xdaa120,enamel,.026);
   rod(0,1.367,.204,.065,.033,dark,rubber,'z',20);
   rod(0,1.367,.22,.05,.018,zinc,steel,'z',20);
   rod(0,1.367,.233,.039,.018,0x393932,enamel,'z',16);
   box(0,1.49,.197,.109,.04,.017,dark,rubber,.006);
   rod(-.026,1.49,.208,.01,.012,0xffd145,foil,'z');
   for(const x of [-.054,.054])rod(x,1.288,.188,.007,.018,edge,steel,'z',6)
 }else if(kind==='pole'){
   // A tapered hardwood trunk with a steel shoe and porcelain insulators.
   lathe(0,0,0,[[.113,.031],[.098,1.15],[.075,8.3],[.07,8.32],[0,8.32]],0x71533e,6,16);
   lathe(0,0,0,[[.139,0],[.139,.034],[.122,.05],[.118,.421],[.109,.44],[.104,.44]],edge,steel,16);
   for(const y of [.081,.346,.984,1.198,2.6,7.856,8.18]){
     const r=y<.42?.124:y>7?.083:y>1.2?.102:.105;
     lathe(0,y,0,[[r-.007,0],[r,.005],[r,.025],[r-.007,.031]],zinc,steel,16)
   }
   for(const s of [-1,1]){
     rod(.108*s,.29,0,.022,.076,dark,rubber,'x',6);
     rod(.137*s,.29,0,.017,.039,zinc,steel,'x',6);
     for(let i=0;i<3;i++)rod(.52*s,8.023+i*.044,0,.084,.016,cream,enamel)
   }
   box(0,1.105,.099,.123,.146,.018,0x2e3234,steel,.006);
   box(0,1.105,.11,.098,.12,.006,0xffb22f,foil);
   for(let i=-1;i<=1;i++)box(0,1.107+i*.021,.116,.065-i*.009,.009,.004,dark,rubber)
 }else if(kind==='cone'){
   // Square recycled rubber foot, rolled hollow neck, flush retroreflective bands.
   box(0,.024,0,.47,.048,.47,dark,rubber,.016);
   box(0,.05,0,.445,.038,.445,0x353439,rubber,.015);
   const colour=0xf5560d;
   const shell=(pts,c=colour,k=enamel)=>lathe(0,0,0,pts,c,k);
   shell([[.191,.065],[.191,.077],[.185,.085],[.175,.09],[.17,.112],[.135,.31]]);
   shell([[.135,.31],[.134,.319],[.11,.453],[.109,.457]],cream,foil);
   shell([[.109,.457],[.092,.555]]);
   shell([[.092,.555],[.08,.624]],cream,foil);
   shell([[.08,.624],[.067,.695],[.067,.716],[.071,.719],[.071,.734],[.067,.741],[.049,.741],[.044,.736]]);
   shell([[.044,.736],[.045,.65],[0,.45]],0x762509,rubber);
   for(const x of [-1,1])for(const z of [-1,1]){
     rod(x*.171,.07,z*.171,.027,.005,dark,rubber);
     rod(x*.171,.072,z*.171,.015,.004,0x11151d,rubber)
   }
 }else if(kind==='post'){
   const cobalt=0x224250;
   lathe(0,0,0,[[.127,0],[.127,.031],[.125,.041],[.09,.049],[.083,.061],[.082,.115],[.073,.122]],0x333c48);
   for(let i=0;i<4;i++){
     const a=(i+.5)*Math.PI*.5,x=.103*Math.sin(a),z=.103*Math.cos(a);
     rod(x,.049,z,.014,.015,zinc,steel,'y',6);rod(x,.057,z,.007,.009,0x7b746f)
   }
   lathe(0,0,0,[[.072,.11],[.077,.124],[.077,.141],[.073,.15],[.073,.86]],cobalt,enamel);
   for(const h of [.616,.753])lathe(0,h,0,[[.073,0],[.074,.004],[.074,.059],[.073,.062]],h<.7?cream:0xffae2b,foil);
   for(const h of [.157,.61,.68,.825])rod(0,h,0,.074,.007,0x101a23,rubber);
   lathe(0,0,0,[[.075,.832],[.083,.837],[.083,.847],[.077,.856],[.072,.877],[.061,.887],[.043,.896],[0,.9]],0x56616c);
   rod(0,.836,0,.084,.012,zinc)
 }else{
   // The mould opens upward. The lip overhangs the tub and casts a
   // contact shadow into the handle, with a continuous axle behind.
   const tub=0x286263,ridge=0x326e6a;
   const shell=new RoundedBoxGeometry(.556,.849,.496,1,.04);
   const a=shell.attributes.position;
   for(let i=0;i<a.count;i++){
     const scale=.924+.16*a.getY(i);
     a.setXYZ(i,a.getX(i)*scale,a.getY(i)+.513,a.getZ(i)*scale)
   }
   part(shell,tub,body);
   box(0,.113,.122,.46,.2,.155,tub,body,.022);
   box(0,.021,.123,.449,.042,.145,dark,rubber,.012);
   box(0,.219,.215,.47,.024,.035,0x1b4141,body);
   box(0,.9,0,.583,.036,.516,ridge,body,.012);
   box(0,.939,0,.603,.049,.545,0x173739,body,.015);
   box(0,.965,.004,.6,.017,.534,dark,rubber);
   box(0,.997,.009,.634,.064,.575,0x346263,lid,.021);
   box(0,1.031,.014,.542,.027,.453,0x416a66,lid,.013);
   for(let j=-1;j<=1;j++)box(j*.159,1.045,-.015,.036,.017,.351,0x386d6e,lid,.007);
   box(0,.923,.279,.196,.048,.044,dark,rubber,.012);
   box(0,.955,.295,.211,.022,.042,ridge,body,.01);
   rod(0,.972,-.316,.021,.533,0x242e2c,rubber,'x');
   rod(0,.119,-.144,.026,.592,edge,steel,'x');
   for(const s of [-1,1]){
     box(s*.199,.976,-.288,.098,.085,.097,tub,body,.021);
     rod(s*.221,.974,-.316,.041,.117,ridge,body,'x');
     rod(s*.281,.974,-.316,.021,.006,zinc,steel,'x');
     box(s*.197,.609,.228,.019,.562,.028,ridge,body,.008);
     for(const x of [.153,.22])box(s*x,.875,.258,.017,.094,.039,0x18484a,body);
     // Deep tyre, recessed centre, pressed hub and galvanised cap.
     lathe(s*.253,.119,-.144,[[.049,-.034],[.109,-.034],[.119,-.024],[.119,.024],[.109,.034],[.049,.034]],dark,rubber,20,'x');
     rod(s*.254,.119,-.144,.065,.074,edge,rubber,'x',20);
     rod(s*.295,.119,-.144,.038,.012,tub,body,'x',16);
     rod(s*.301,.119,-.144,.018,.009,zinc,steel,'x',6)
   }
 }
 return mesh()
}

function stickers(T){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=256;
 const ctx=canvas.getContext('2d');
 ctx.textAlign='center';
 for(let k=0;k<2;k++){
   ctx.fillStyle=k?'#fcbb31':'#eaddbf';ctx.fillRect(0,0,384,128);
   ctx.fillStyle='#1c353a';ctx.fillRect(7,7,370,114);
   ctx.fillStyle=k?'#fcbb31':'#f4eace';
   ctx.font='bold 29px Helvetica,Arial';ctx.fillText('O C E A N   D R I V E',192,42);
   ctx.font='900 61px Helvetica,Arial';ctx.fillText(k?'RECYCLING':'WASTE',192,104);
   ctx.translate(0,128)
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 tex.anisotropy=4;return tex
}

export function streetEnamel(T,lamps){
 const paint=new T.MeshLambertMaterial({vertexColors:true});
 if(!lamps)return paint;
 lamps.labels??={value:stickers(T)};
 paint.labels=lamps.labels.value;
 paint.onBeforeCompile=s=>{
   Object.assign(s.uniforms,lamps);
   const both='varying vec3 objectPt,streetPt; flat varying float kind,variant;\n';
   s.vertexShader=both+'attribute float finishID;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     objectPt=position;streetPt=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     kind=finishID;variant=mod(float(gl_InstanceID),2.);
   `);
   s.fragmentShader=coastalFinish+both+'uniform sampler2D labels;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 q=objectPt.xy+objectPt.z*vec2(.54,-.34);
     vec2 h=floor(q*463.);
     float dust=fract(52.982*fract(dot(h,vec2(.06711,.00584))));
     float grit=fract(31.721*fract(dot(floor(q*vec2(93.,599.)),vec2(.1453,.73917))));
     float sharp=1.-smoothstep(.001,.006,max(fwidth(q.x),fwidth(q.y)));
     float foot=1.-smoothstep(.034,.169+.063*grit,objectPt.y);
     float worn=sharp*smoothstep(.73,.95,grit)*(.071+.467*(1.-smoothstep(.01,.126,abs(objectPt.y-.45))));
     if(kind==6.){
       float x=atan(objectPt.x,objectPt.z)*64.;
       float r=sin(x*3.+2.*sin(x*.37)+objectPt.y*4.3)+sin(x*.8+sin(x*2.+objectPt.y));
       diffuseColor.rgb*=.95+.102*r*(1.-smoothstep(.005,.03,fwidth(q.x)))+.06*grit;
     }
     if(kind>=4.&&kind<5.5){
       if(variant>.5)diffuseColor.rgb*=vec3(.71,.69,1.08);
       if(kind>4.5&&variant>.5)diffuseColor.rgb=vec3(.92,.453,.031);
       vec2 uv=(objectPt.xy-vec2(0.,.683))/vec2(.326,.109)+.5;
       if(objectPt.z>.216&&all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.))))
         diffuseColor.rgb=texture2D(labels,vec2(uv.x,.5*(1.-variant+uv.y))).rgb;
       diffuseColor.rgb*=1.-.334*exp(-max(0.,.89-objectPt.y)*16.)*step(objectPt.y,.895);
     }
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.169,.108,.076),.24*foot);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.238,.203,.149),worn);
     diffuseColor.rgb*=.74+.26*smoothstep(.0,.17,objectPt.y);
     diffuseColor.rgb*=1.+sharp*(dust-.5)*.17;
   `).replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     float metal=kind==1.?.77:kind==3.?.3:.071;
     float rough=kind==0.?.79:kind==1.?.29:kind==2.?.361:kind==3.?.31:.445;
     vec3 shine=coastLobe(streetPt,n,diffuseColor.rgb,reflectedLight.directDiffuse,rough+.093*foot,metal);
     outgoingLight+=shine+max(0.,n.y)*diffuseColor.rgb*.05;
     if(kind==3.)outgoingLight+=diffuseColor.rgb*vec3(.39,.34,.28);
     #include <opaque_fragment>`);
 };
 return paint
}

// Dither nearby masts out of the shoulder camera without touching their shadows.
export function poleFinish(T,gloss,cutaway){
 const paint=streetEnamel(T,gloss),coat=paint.onBeforeCompile;
 paint.customProgramCacheKey=()=>'timber-clearance';
 paint.onBeforeCompile=shader=>{
   coat(shader);cutaway(shader);
   const both='flat varying float reveal;\n';
   shader.vertexShader=both+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     float nearPole=distance(cameraPosition.xz,instanceMatrix[3].xz);
     reveal=walker.y>0.&&(viewMatrix*vec4(walker,1.)).z<-.8?smoothstep(1.65,2.19,nearPole):1.;
   `);
   shader.fragmentShader=both+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     if(reveal<1.&&reveal<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
   `)
 };
 return paint
}
