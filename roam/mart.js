import {reliefMap} from './relief.js';
import counterPlate from './surfaces/steel.jpg';
import {human} from './cityPeople.js';
import {fittings,origin,labels as wrappers} from './martFront.js';
import {scenery,shopDoor} from './boardwalk.js';
import {cooler} from './garage.js';
import {roomLight} from './roomLight.js';
const {PI,atan2,exp,abs,hypot,min,max,sin,cos}=Math;

// Afterglow Mart shares the street scene and uses the same walking controls.
export function market(T,scene,camera,api,hero,parcel){
 const room=new T.Group();scene.add(room);room.position.set(origin,0,shopDoor.z);room.rotation.y=-PI/2;
 const sliding=fittings(T,room,api),print=wrappers(T,room);
 // Project the fluorescent fittings onto the glazed tile from the live eye.
 // The freezer spills light through its doorway as the shutter clears.
 const enamel=reliefMap(T,scene,counterPlate);
 sliding.ink.reliefMap=enamel.plate;
 const shutterLight={value:0},paint=sliding.ink.onBeforeCompile;
 sliding.ink.onBeforeCompile=shader=>{
   paint(shader);
   shader.uniforms.shutterLight=shutterLight;
   shader.uniforms.enamelPlate={value:enamel.plate};shader.uniforms.enamelReady=enamel.loaded;
   shader.fragmentShader='uniform float shutterLight,enamelReady;uniform sampler2D enamelPlate;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>',`
     #include <alphamap_fragment>
     vec2 surfaceUV=abs(side.y)>.65?p.xz:(abs(side.x)>.65?p.zy:p.xy);
     vec3 scuffed=(texture2D(enamelPlate,surfaceUV*.48).rgb-.5)*enamelReady;
     float rear=1.-smoothstep(-4.4,-1.6,p.z);
     vec3 chilled=vec3(.48,.94,1.25);
     float spill=rear*(1.-smoothstep(.7,1.54,abs(p.x)))*shutterLight;
     diffuseColor.rgb*=clamp(1.+scuffed.r*(.84+.45*rear),.44,1.53);
     diffuseColor.rgb*=mix(vec3(.96,.92,.91),chilled,rear);
     diffuseColor.rgb+=vec3(.016,.084,.127)*spill;
     diffuseColor.rgb*=1.-.41*rear*smoothstep(-.3,.58,abs(p.x))*(1.-smoothstep(.68,1.38,abs(p.x)));
     diffuseColor.rgb*=1.-.42*(1.-smoothstep(.0,.58,7.128+p.z))*smoothstep(.4,2.4,p.y);
     if(p.y<.048 && side.y>.96){
       vec3 eye=vec3(cameraPosition.z-(${shopDoor.z}),cameraPosition.y,${origin}-cameraPosition.x);
       vec3 mirror=(p-eye)/max(.18,eye.y);
       vec2 lightHit=p.xz+3.5*mirror.xz+scuffed.gb*.091;
       vec2 bars=abs(mod(lightHit+vec2(1.69,1.219),vec2(3.38,2.438))-vec2(1.69,1.219));
       float trace=1.-smoothstep(.01,.28,abs(bars.y-.11));
       trace*=(1.-smoothstep(.81,1.21,bars.x))*step(abs(lightHit.x),4.64)*step(abs(lightHit.y),3.03);
       float sheen=smoothstep(0.,5.,length(p.xz-eye.xz));
       float grain=fract(181.73*fract(dot(floor(p.xz*61.),vec2(.416,.297))));
       // Warm falloff under the counter, cool light under the fridge doors.
       float register=length(max(vec2(p.x+2.639,abs(p.z-3.206)-.52),vec2(0.)));
       diffuseColor.rgb*=mix(vec3(.29,.18,.19),vec3(.95),smoothstep(.0,.7,register))+.073*grain;
       diffuseColor.rgb*=.53+.47*smoothstep(.0,.56,max(abs(p.z+3.81),1.29-abs(p.x)));
       float streak=abs(fract((p.x+.21*p.z)*.44)-.5);
       diffuseColor.rgb+=vec3(.161,.088,.029)*sun*sheen*(1.-smoothstep(.0,.11,streak));
       diffuseColor.rgb+=vec3(.94,.96,1.)*trace*(.09+.24*sheen);
       diffuseColor.rgb+=vec3(.05,.16,.18)*rear*(.32+.68*shutterLight);
     }
   `)
 };
 const {box,rod,sign,finish}=scenery(T,room,sliding.ink);
 const plum=0x351b36,blue=0x3a4b60,gold=0xffdb8c,cream=0xffefbf,red=0xdb5137,green=0x4ab6ad;
 const labels=[0xe65546,0x40bbbb,0x8e4574,0xff9d40,0x2b5177,0x87b66f];

 box(0,-.28,0,13.02,.554,10.12,plum);
 for(let i=0;i<16;i++)for(let j=0;j<12;j++){
   box((i-7.5)*.784,0,(j-5.5)*.8,.772,.048,.79,(i+j)%2?0xebc794:0xd3ae8f)
 }
 for(const s of [-1,1])box(s*3.842,1.81,-4.925,5.328,3.65,.241,0x5c2930);
 for(const s of [-1,1]){
   box(s*6.433,1.35,0,.174,2.71,9.94,0x4f2d43);
   box(s*6.433,2.75,0,.205,.073,9.94,green);
   box(s*3.93,.155,4.86,4.96,.31,.22,red);
   box(s*3.93,.354,4.86,5.04,.086,.223,gold);
   for(let j=0;j<9;j++){
     box(s*5.84,1.12,(j-4)*1.024,.94,2.24,1.018,blue);
     for(let r=0;r<4;r++){
       box(s*5.34,.34+r*.476,(j-4)*1.024,.265,.056,1.01,gold);
       for(let i=0;i<3;i++){
         const c=labels[(i+2*r+j)%6];
         box(s*5.38,.566+r*.476,(j-4)*1.024+(i-1)*.29,.208,.332,.234,c);
         print.label((i+2*r+j)%6,s*5.274,.566+r*.476,(j-4)*1.024+(i-1)*.29,.218,.31,-s*PI/2)
       }
     }
   }
   box(s*5.77,2.331,0,1.24,.17,9.43,red);
   box(s*5.16,2.31,0,.079,.086,9.46,cream)
 }
 // Fridge doors, frosted trim and rows of soft drinks.
 for(const [n,x] of [-4.14,-2.17,2.17,4.14].entries()){
   box(x,1.26,-4.47,1.956,2.54,.74,plum);
   box(x,1.28,-4.087,1.815,2.32,.08,0x22435d);
   box(x,2.288,-4.017,1.857,.051,.102,0x95faf5);
   for(let j=0;j<4;j++){
     box(x,.34+j*.46,-3.947,1.79,.058,.268,green);
     for(let i=0;i<7;i++){
       const bay=i+7*(j+4*n),sku=(j+2*n+(i>3?1:0))%6;
       if(bay%19===6||bay%23===4)continue;
       print.drink(sku,x+(i-3)*.234,.371+j*.46,-3.927+.027*sin(bay),.31*sin(bay*3.17),sku%3===1)
     }
     box(x,.33+j*.46,-3.814,1.795,.041,.024,0x183442);
     for(const edge of [-1,1]){
       const tag=x+.416*edge;
       box(tag,.339+j*.46,-3.79,.176,.062,.008,cream);
       box(tag-.062,.34+j*.46,-3.783,.05,.057,.009,red);
       for(let k=0;k<3;k++)box(tag+k*.023,.339+j*.46,-3.782,.011,.032,.008,plum)
     }
   }
   for(const edge of [-1,1]){
     box(x+edge*.886,1.244,-3.779,.025,2.217,.051,cream);
     box(x+edge*.83,1.24,-3.775,.022,2.238,.037,0x7ad0cd)
   }
   for(const y of [.19,2.35])box(x,y,-3.768,1.783,.06,.089,blue);
   for(let i=-11;i<=11;i++)box(x+i*.071,.129,-3.776,.04,.086,.03,0x78879b);
   box(x+.79,1.21,-3.662,.045,.94,.061,cream)
 }
 // The shutters roll up to reveal a cold store behind the fridges.
 const frost=new T.Mesh(new T.PlaneGeometry(3.88,2.08),new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   vertexShader:`varying vec3 pane;varying vec2 glass;
    void main(){glass=uv;vec4 v=modelViewMatrix*vec4(position,1.);pane=v.xyz;gl_Position=projectionMatrix*v;}`,
   fragmentShader:`varying vec3 pane;varying vec2 glass;
    void main(){
      vec3 n=normalize(cross(dFdx(pane),dFdy(pane)));
      vec3 r=reflect(normalize(pane),n);
      float edge=1.-abs(dot(n,normalize(pane)));
      float band=1.-smoothstep(.05,.14,abs(fract(r.x*.81+r.y*.28)-.52));
      // Condensation gathers along the rubber seal. The highlights move
      // with the viewer while droplets stay on the cold side of the door.
      vec2 frame=abs(fract(glass*vec2(2.,1.))-.5);
      float seal=smoothstep(.34,.50,max(frame.x,frame.y));
      vec2 film=glass*vec2(154.,74.);
      float sampleId=fract(462.13*fract(dot(floor(film),vec2(.373,.731))));
      vec2 q=fract(film)-.5;
      q.y*=.65+.35*sampleId;
      float dew=step(.733,sampleId)*(1.-smoothstep(.05,.18,length(q)));
      gl_FragColor=vec4(.51,.814,.92,.026+.22*edge+.108*band+.193*seal+(.14+.21*seal)*dew);
      #include <colorspace_fragment>
    }`
 }));
 // Split the glass to leave the cold room open.
 frost.position.set(3.19,1.24,-3.744);const other=frost.clone();other.position.x=-3.19;room.add(frost,other);
 const shutters=new T.Group();room.add(shutters);
 const gate=scenery(T,shutters);
 for(let j=0;j<16;j++){
   gate.box(0,-.106-.197*j,0,2.393,.193,.161,blue);
   gate.box(0,-.173-.197*j,0,2.391,.026,.183,green)
 }
 gate.sign(0,-1.45,.11,1.78,.43,'STAFF ONLY','#612537','#ffc48c');
 gate.finish();shutters.position.set(0,3.168,-4.01);
 for(const s of [-1,1]){
   box(3.836*s,3.063,-4.605,5.386,.968,.713,plum);
   box(1.18*s,1.35,-4.027,.078,2.7,.204,0xa3f4df);
   box(1.718*s,1.33,-5.742,.109,2.668,2.379,green);
   for(let i=0;i<3;i++){
     box(1.37*s,.36+i*.667,-5.919,.64,.637,1.226,0x995958);
     box(1.37*s,.391+i*.667,-5.281,.282,.27,.028,0xffc791)
   }
 }
 // Steel crate racks, strapping and the roller bed beneath the consignment.
 for(const s of [-1,1]){
   for(const z of [-5.08,-6.717])box(1.037*s,1.201,z,.059,2.349,.061,0x81979b);
   for(let i=0;i<3;i++){
     const y=.041+.667*i;
     box(1.37*s,y,-5.92,.762,.065,1.666,blue);
     box(1.247*s,y+.339,-5.287,.091,.623,.046,0xd29e68);
     box(1.527*s,y+.324,-5.267,.166,.114,.018,cream);
     for(let j=-3;j<=3;j++)box(1.527*s+j*.018,y+.324,-5.254,.009,.076,.014,plum)
   }
   box(1.451*s,2.341,-5.164,.61,.046,.102,cream);
   box(.484*s,.138,-5.35,.063,.212,1.38,blue)
 }
 for(let i=-7;i<=7;i++){
   box(0,.258,-5.35+i*.092,1.042,.061,.076,0x8c9898);
   box(0,.29,-5.35+i*.092,1.021,.009,.018,0xd3eff4)
 }
 for(let j=-6;j<=6;j++)box(j*.071,.055,-4.587,.038,.026,.33,0x1d2a3c);
 box(0,.009,-5.89,3.37,.043,2.373,blue);
 box(0,1.569,-7.131,3.559,3.189,.124,plum);
 for(let k=-2;k<=2;k++)box(.42*k,1.33,-7.04,.035,2.86,.041,blue);
 sign(0,2.37,-7.043,2.756,.705,'COLD STORAGE','#32182d','#84ece6');
 sign(-3.51,3.102,-4.234,5.014,.974,'AFTERGLOW MART','#842228','#ffda74');
 sign(4.99,3.102,-4.234,2.25,.974,'24 H','#472642','#6cfff5');
 sign(2.49,3.102,-4.234,2.25,.974,'ICE','#472642','#6cfff5');
 for(const s of [-1,1]){
   const x=s*1.826;
   box(x,.059,.11,1.65,.04,3.39,0xb88d7e);
   box(x,.549,.057,1.356,1.08,3.17,plum);
   for(let j=0;j<3;j++){
     box(x,.237+.42*j,.062,1.464,.081,3.25,j===2?red:gold);
     for(let k=0;k<9;k++)for(const side of [-1,1]){
       const shade=labels[(j+Math.floor(k/3)+3+s)%6];
       if(j===2&&(k+s)%4!==0){
         print.drink((j+Math.floor(k/3)+3+s)%6,x+.564*side,1.12,(k-4)*.339,side*PI/2+.19*sin(k),k<3||k>6);
         continue
       }
       box(x+.564*side,.45+.42*j,(k-4)*.339,.243,.303,.261,shade);
       box(x+.564*side,.611+.42*j,(k-4)*.339,.148,.029,.147,cream);
       const brand=(j+Math.floor(k/3)+3+s)%6;
       print.label(brand,x+.687*side,.45+.42*j,(k-4)*.339,.219,.278,side*PI/2);
       if(k===0||k===8)print.label(brand,x+.564*side,.45+.42*j,(k-4)*.339+Math.sign(k-4)*.132,.218,.281,k===0?PI:0)
     }
   }
   box(x,1.256,.085,.211,.41,3.14,blue);
   for(let j=0;j<3;j++){
     const y=.237+j*.42;
     for(const side of [-1,1]){
       box(x+side*.732,y,.062,.027,.039,3.25,blue);
       for(const z of [-1.22,-.18,.85])box(x+side*.75,y,z,.022,.074,.172,cream)
     }
   }
   sign(x,.795,1.697,1.343,.483,s===1?'2 for 1':'99¢','#b63126','#ffdf93')
 }
 // The cashier's booth and old till.
 box(-4.286,.593,3.206,3.28,1.18,1.04,red);
 for(const y of [.31,.51])box(-4.286,y,3.732,3.28,.086,.049,cream);
 box(-4.286,1.18,3.206,3.36,.155,1.26,plum);box(-3.691,1.46,3.25,.721,.45,.59,cream);
 box(-3.691,1.603,3.552,.647,.113,.032,green);
 sign(-3.279,2.027,3.102,.642,.272,'$8.00','#122d35','#91ffee',PI/2);
 sign(-4.229,2.96,2.87,1.93,.426,'CHECKOUT','#842827','#ffeab1',PI/2);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++)box(-3.317,1.375+i*.088,3.155+j*.055,.031,.06,.04,j===3?red:plum);
 box(-3.484,1.69,3.234,.105,.019,.253,blue);
 box(-3.39,1.808,3.102,.066,.37,.066,blue);
 box(-3.322,2.027,3.102,.084,.334,.698,plum);
 // Brass kick strip, worn steel edging and the bars across the counter face.
 for(const y of [.094,.185,1.09])box(-2.64,y,3.206,.024,.037,1.04,gold);
 for(let i=-4;i<=4;i++)box(-2.639,.628,3.206+.103*i,.012,.797,.038,0x9e2725);
 for(const y of [1.13,1.222])box(-2.595,y,3.206,.021,.023,1.258,0xa18d75);
 // A row of sweets and the clerk's last coffee.
 for(let j=0;j<5;j++){
   const x=-2.84-j*.087;
   box(x,1.332,2.883,.078,.146,.169,labels[j]);
   box(x,1.417,2.883,.058,.031,.147,cream)
 }
 box(-4.532,1.394,2.824,.151,.244,.151,green);
 box(-4.532,1.531,2.824,.162,.031,.162,cream);
 box(-4.532,1.564,2.824,.114,.031,.114,blue);
 const clerk=human(T,'clerk',api.reduced),guest=human(T,4,api.reduced);
 room.add(clerk.root,guest.root);
 clerk.root.position.set(-4.097,.045,2.071);clerk.root.rotation.y=PI+1.32;
 guest.root.position.set(4.72,.04,4.035);guest.root.rotation.y=-PI*.54;
 box(0,.048,4.12,2.87,.024,1.41,0x562443);
 for(const s of [-1,1])rod(0,.087,4.594,s*.44,.087,4.134,.09,gold);
 rod(0,.085,4.58,0,.085,3.63,.094,gold);
 finish();
 print.finish();
 const pointer=new T.ConeGeometry(.16,.25,5);
 pointer.rotateX(PI);const beacon=new T.MeshBasicMaterial({color:0xffde61,toneMapped:false});
 // One spun aluminium profile shared by the three prize cans.
 const profile=[[0,-.4],[.216,-.4],[.236,-.37],[.268,-.309],[.268,.283],[.226,.36],[.238,.37],[.238,.395],[.218,.395],[.213,.379],[0,.379]];
 const tin=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),24);
 const shades=[],color=new T.Color();
 for(let i=0;i<=24;i++)for(let j=0;j<profile.length;j++){
   const a=i*PI/12,gleam=.92+.22*cos(a)+.84*cos(a+.59)**22;
   color.set(j===3||j===4?0xffa70a:j===5?0xca7108:0xffebbd).multiplyScalar(gleam);
   shades.push(color.r,color.g,color.b)
 }
 tin.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 const foil=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const cans=[[-4.151,-2.752],[4,-2.752],[4,2.831]].map(([x,z])=>{
   const node=new T.Group();room.add(node);node.position.set(x,.763,z);
   const m=scenery(T,node);
   const marker=new T.Mesh(pointer,beacon);marker.position.y=1.29;node.add(marker);
   node.add(new T.Mesh(tin,foil));
   m.box(0,.394,-.022,.09,.013,.184,plum);
   m.box(0,.402,-.05,.061,.014,.092,cream);
   for(const a of [-1,1]){
     m.box(0,0,.242*a,.221,.221,.063,cream,PI/4);
     m.box(.242*a,0,0,.063,.221,.221,cream,0,0,PI/4)
   }
   m.finish();
   const ring=new T.Mesh(new T.TorusGeometry(.655,.061,6,23),new T.MeshBasicMaterial({color:0xfff380,toneMapped:false}));
   ring.rotation.x=PI/2;ring.position.set(x,.113,z);room.add(ring);return {node,ring}
 });
 const polishers=[0,1].map(i=>{
   const node=new T.Group();room.add(node);
   const m=scenery(T,node);
   m.box(0,.24,0,.821,.383,.736,plum);m.box(0,.517,0,.911,.254,.791,red);
   m.box(0,.688,0,.713,.136,.607,cream);m.dot(0,.846,0,.171,red);
   for(const s of [-1,1]){m.dot(s*.251,.485,.4,.091,cream);m.dot(s*.215,.485,.471,.061,plum)}
   m.finish();return node
 });
 const shade=document.createElement('canvas');shade.width=shade.height=64;
 const c=shade.getContext('2d'),shadow=c.createRadialGradient(32,32,0,32,32,32);
 shadow.addColorStop(0,'#1a1023a9');shadow.addColorStop(.58,'#25152b52');shadow.addColorStop(1,'#25152b00');
 c.fillStyle=shadow;c.fillRect(0,0,64,64);
 const patch=new T.Mesh(new T.PlaneGeometry(1.54,1.18),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shade),depthWrite:false,toneMapped:false}));
 patch.rotation.x=-PI/2;
 const circle=patch.clone();room.add(circle);
 for(const actor of [clerk,guest]){
   const o=patch.clone();o.position.copy(actor.root.position);o.position.y=.051;room.add(o)
 }
 const packageBox=cooler(T,room);packageBox.position.set(.179,.293,-4.981);
 const under=patch.clone();under.scale.set(.58,.59,1);room.add(under);
 const ring=new T.Mesh(new T.TorusGeometry(.607,.014,6,32),new T.MeshBasicMaterial({color:0xffdf78,toneMapped:false}));
 ring.rotation.x=Math.PI/2;ring.position.set(0,.092,-5.29);room.add(ring);
 // Paper feeds through the top slot. Keep the receipt for a return visit.
 const slip=new T.Group();room.add(slip);
 const receipt=scenery(T,slip);
 receipt.box(0,.18,0,.011,.36,.213,cream);
 for(let i=0;i<10;i++)receipt.box(.009,.031+i*.032,.009,.007,.012,i===8?.184:.128,blue);
 receipt.finish();slip.position.set(-3.48,1.693,3.245);slip.rotation.z=-.165;
 const display=new T.Group();room.add(display);
 scenery(T,display).sign(-3.271,2.027,3.102,.654,.289,'NO SALE','#442330','#ffc169',PI/2);
 const drawer=new T.Group();room.add(drawer);
 const till=scenery(T,drawer);
 till.box(0,0,0,.58,.136,.344,plum);
 for(let j=-1;j<2;j++)till.box(j*.187,.077,0,.15,.035,.272,0x6cba7b);
 for(let j=-2;j<3;j++)till.box(j*.12,.112,-.051,.036,.015,.164,gold);
 till.finish();drawer.rotation.y=PI/2;
 const player=new T.Vector3(),position=new T.Vector3(),camPos=new T.Vector3(),camRot=new T.Quaternion();
 const lens=new T.PerspectiveCamera(),entryPos=new T.Vector3(),entryQ=new T.Quaternion();
 const turn=(from,to,k)=>from+atan2(sin(to-from),cos(to-from))*k;
 const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
 let holdDoor=false,chat=0,lift=0,polisherTime=0;
 const pickup=.53;
 let inside=false,active=false,elapsed=0,stun=0,beat=0,angle=0,heading=0,pitch=-.124,boom=0;
 let guided=[],exiting=false,entry=0,entryFov=58;
 const robbery=()=>!active&&api.has('altima')&&!api.has('parcel');
 const nearBox=()=>hypot(player.x,player.z+4.981)<1.183;
 const nearTill=()=>player.x<.25&&player.z>1.51&&player.z<3.99;
 const returning=()=>!active&&api.has('boss')&&player.x<-.91&&nearTill();
 const atExit=()=>abs(player.x)<1.14&&player.z>3.98;
 const count=()=>cans.filter(c=>!c.node.visible).length;
 const open=()=>!active&&api.has('holdup');
 function home(){
   player.set(0,0,2.49);heading=angle=0;pitch=-.124;
   stun=.55;lift=chat=beat=boom=entry=0;guided=[];exiting=false
 }
 function enter(pose){
   active=false;inside=true;holdDoor=false;home();
   api.vehicle('','WASD walk  ·  Drag to look  ·  E interact');
   api.note('');api.prompt('');
   if(pose){
     const {p,kind}=pose;
     player.set(p.z-shopDoor.z,0,origin-p.x);angle=pose.yaw+PI/2;
     entryPos.copy(camera.position);entryQ.copy(camera.quaternion);entryFov=camera.fov;
     if(kind==='walk'){
       player.x=max(-1.118,min(1.118,player.x));heading=pose.heading+PI/2;entry=.12
     }else{
       entry=.49;
       guided=[[0,max(5.62,player.z-.4)],[0,2.87]];
       if(robbery()&&!open()||api.has('boss'))guided.push([-1.79,2.83]);
     }
   }
 }
 function leave(){holdDoor=true;active=inside=exiting=false;chat=lift=0;guided=[];api.prompt('')}
 function exit(){
   if(exiting||guided.length||beat)return;
   const {x,z}=player;
   // Head around a rack before walking down the centre aisle.
   if(abs(x)>2.73&&z<2.12){
     guided.push([x,-2.74],[0,-2.74])
   }else if(abs(x)>.02)guided.push([0,z]);
   guided.push([0,5.74]);exiting=true;api.prompt('')
 }
 function start(){
   api.read({title:'The Soda Job',kicker:'Afterglow Mart  /  Arcade',body:'You’ve got 35 seconds to grab three gold cans and reach the Pacific Wheel across the street. Each time a floor polisher hits you, you lose two seconds.',button:'Start the clock',run:()=>{
     active=true;elapsed=polisherTime=0;home();cans.forEach(c=>c.node.visible=true);api.beep(466,.143)
   }})
 }
 function use(){
   if(beat>0||guided.length||exiting)return;
   if(atExit())return exit();
   if(robbery()){
     if(!api.has('holdup')&&nearTill()){
       beat=1.42;
       api.discover('holdup','Collect the pink cooler by the fridges.');api.speak('Clerk','There’s eight dollars in the till. Your drugs are in the pink cooler by the fridges.');
       api.foley('switch')
     }else if(api.has('holdup')&&nearBox()){
       lift=api.reduced?0:pickup;
       if(!lift)api.foley('cooler',.76,.25);
       api.discover('parcel','Take the cooler to Boris at the Volga.');
     }else api.note(api.has('holdup')?'Head to the pink cooler by the fridges.':'Find the clerk at the red counter.',1.75);
     return
   }
   if(!active&&api.has('parcel')&&!api.has('boss'))return exit();
   if(returning()){
     if(chat)return;
     chat=1.82;api.foley('receipt');
     api.speak('Clerk','You can keep the receipt. I’ve got a copy.');return
   }
   if(!active)start();
   else api.note(count()===3?'Follow the floor arrow outside.':'Walk up to each gold can to collect it.',1.7)
 }
 function clear(x,z){
   if(open()&&abs(x)<.778&&z>-6.54&&z<=-3.362)return true;
   if(z>4.48)return abs(x)<1.16;
   return abs(x)<4.894&&z>-3.362&&!(x< -2.31&&z>1.448)&&!(x>4.12&&z>3.49)
     &&!(abs(abs(x)-1.826)<1.025&&abs(z-.061)<1.948)
 }
 function cameraWall(x,y,z){
   if(z>4.48&&z<5.22&&(abs(x)>1.26||y>2.53))return true;
   if(z>5.22)return false;
   if(z< -3.53)return !open()||abs(x)>.881||z< -6.83||y>2.74;
   return abs(x)>4.98||x< -2.51&&z>1.51&&z<3.987&&y<2.1||
     y<1.63&&abs(abs(x)-1.826)<.91&&abs(z-.061)<1.83
 }
 // A swept camera arm. The lens can cross an open door but never a jamb,
 // fridge, underside of the canopy or checkout. Back up slowly after a turn.
 function follow(dt){
   const mobile=camera.aspect<.9;
   const close=api.reduced?0:max(smooth(min((1.42-beat)*3.2,beat*2.47)),smooth(min((1.82-chat)*3.7,chat*2)));
   const a=turn(heading,1.594,close);
   const inspect=open()?smooth((-player.z-2.24)/1.83):0;
   const range=(mobile?3.53:3.08)+.81*smooth((player.z-3.64)/1.94)-.48*inspect;
   const side=(mobile?.49:.711)+.231*close+.44*smooth((-player.z-1.35)/1.9);
   let behindX=sin(a)+cos(a)*side/range,behindZ=cos(a)-sin(a)*side/range;
   const lensX=player.x+behindX*range;
   if(player.z+behindZ*range>4.5&&abs(lensX)<1.875&&abs(player.x)<2.25)
     behindX=(max(-.709,min(.709,lensX))-player.x)/range;
   let free=range;
   const cold=smooth((-player.z-1.35)/1.9);
   const base=1.37+.61*cold-.19*smooth((player.z-3.63)/1.94),slope=-sin(pitch);
   for(let d=.094;d<range;d+=.094){
     if(cameraWall(player.x+behindX*d,base+d*slope,player.z+behindZ*d)){free=max(.05,d-.108);break}
   }
   if(!boom||free<boom)boom=free;
   else boom+=(free-boom)*(1-exp(-dt*7));
   const tight=smooth((1.91-boom)/1.4);
   const rise=api.reduced?.64:.73;
   const y=min(player.z>1.63?2.466:2.992,max(.73,base+slope*boom+rise*tight));
   camPos.set(origin-player.z-behindZ*boom,y,shopDoor.z+player.x+behindX*boom);
   const counter=smooth((-player.x-.66)/1.04)*smooth((player.z-1.46)/1.17)*smooth((a-.76)/.56);
   lens.rotation.set(pitch-.246*cold-.269*tight,a-PI/2+(mobile?.128:.069)*cold-.068*counter,0,'YXZ');camRot.copy(lens.quaternion);
   const blend=api.reduced?0:smooth(entry/.49);
   if(entry>0)entry=max(0,entry-dt);
   camera.position.copy(camPos).lerp(entryPos,blend);camera.quaternion.copy(camRot).slerp(entryQ,blend);
   const fov=(mobile?73:65)-5*close-4*inspect;
   const next=fov+(entryFov-fov)*blend;
   if(abs(camera.fov-next)>.02){camera.fov=next;camera.updateProjectionMatrix()}
 }
 function cast(dt,t){
   const target=atan2(player.x+4.097,player.z-2.23)-1.32;
   const look=max(-.76,min(.76,target));
   const reach=api.reduced?0:smooth(min((1.42-beat)*5,beat*2.4));
   clerk.update(dt,t,0,look,0);
   clerk.head.talk(api.mouth?.('Clerk')||0);
   const arm=clerk.limbs.find(l=>l.s===1);
   if(reach){
     arm.arm.rotation.x+=1.39*reach;arm.elbow.rotation.x+=.21*reach;
     clerk.body.rotation.x+=.073*reach
   }else if(chat&&!api.reduced){
     arm.arm.rotation.x+=.7*sin(PI*chat/1.82);
     arm.elbow.rotation.x+=.98*sin(PI*chat/1.82)
   }
   // A customer browsing by the coffee machine stays clear of all three lanes.
   guest.update(dt,t,0,beat?.64:.32*sin(t*.64),0,reach*.58)
 }
 function street(dt,t,p){
   const d=hypot(p.x-5.55,p.z-shopDoor.z);
   room.visible=d<86;
   if(!room.visible)return;
   if(d<21)cast(dt,t);
   drawer.visible=false;
   slip.visible=display.visible=api.has('holdup');slip.scale.y=1;
   shutterLight.value=+open();
   if(d>4.7)holdDoor=false;
   sliding.slide(dt,holdDoor||d<2.34);
   shutters.scale.y=open()?.025:1;
   under.visible=packageBox.visible=ring.visible=robbery()&&open();
   packageBox.open(0);
   for(const c of cans)c.node.visible=c.ring.visible=false;
   for(const o of polishers)o.visible=false;
   circle.visible=false
 }
 function update(dt,t,input){
   room.visible=true;
   const prior=beat,lastLift=lift;
   beat=max(0,beat-dt);chat=max(0,chat-dt);lift=max(0,lift-dt);
   const job=robbery(),age=1.42-beat;
   if(beat&&prior>1.17&&beat<=1.17)api.foley?.('stamp');
   if(beat&&prior>.94&&beat<=.94)api.foley('receipt');
   if(beat&&prior>.48&&beat<=.48)api.foley?.('metal',.92);
   const opened=open()?(api.reduced?1:smooth((age-.46)/.79)):0;
   shutters.scale.y=1-.975*opened;
   shutterLight.value=opened;
   const tillOpen=api.reduced?0:smooth(min((age-.23)*5.4,beat*2.26));
   drawer.visible=tillOpen>.005;
   drawer.position.set(-3.482+.386*tillOpen,1.329,3.257);
   display.visible=slip.visible=api.has('holdup')&&(api.reduced||age>.25);
   slip.scale.y=api.reduced?1:max(.001,smooth((age-.25)*1.68));
   // The shutter releases the rollers. Transfer the same size box to the
   // wrist only after the hand reaches the handle, even on a queued exit.
   const reach=lift?smooth(min((pickup-lift)/.235,lift/.295)):0;
   const grasp=.295;
   if(lastLift>.419&&lift<=.419)api.foley('switch');
   if(lastLift>grasp&&lift<=grasp)api.foley('cooler',.84,.27);
   packageBox.position.z=-5.687+.706*(api.reduced?1:smooth((age-.81)/.6));
   ring.visible=job&&open();
   packageBox.visible=ring.visible||lift>grasp;
   packageBox.open(smooth((-player.z-1.82)/1.91)*(lift?1-reach:1));
   under.visible=packageBox.visible;under.position.set(.179,.307,packageBox.position.z);
   const wasX=player.x,wasZ=player.z;
   if(lift){
     const pull=min(1,dt/max(.001,dt,lastLift-grasp));
     player.x+=(-.205-player.x)*pull;player.z+=(-4.49-player.z)*pull;
     angle=turn(angle,0,pull)
   }else if(guided.length){
     const [x,z]=guided[0],a=x-player.x,b=z-player.z;
     const range=hypot(a,b),step=min(1,dt*(exiting?5.36:4.94)/max(.001,range));
     const goal=exiting?PI:guided.length===1&&x< -1.5?1.36:0;
     heading=turn(heading,goal,1-exp(-dt*8));pitch+=(-.136-pitch)*(1-exp(-dt*8));
     player.x+=a*step;player.z+=b*step;
     if(step===1||range<.006)guided.shift()
   }else if(beat>0&&beat<.492){
     if(player.x<0)player.x=min(0,player.x+dt*5.7);
     heading=turn(heading,0,1-exp(-dt*17))
   }else if(!beat){
     heading-=(input.lookX||0)*.0049;
     pitch=max(-.482,min(.206,pitch-.003*(input.lookY||0)));
     const run=(input.boost?6.48:4.95)/max(1,hypot(input.x,input.z));
     const dx=run*(input.x*cos(heading)-input.z*sin(heading))*dt;
     const dz=run*(-input.x*sin(heading)-input.z*cos(heading))*dt;
     if(clear(player.x+dx,player.z))player.x+=dx;
     if(clear(player.x,player.z+dz))player.z+=dz;
     if(atExit()&&player.z>4.519&&dz>.005)exit()
   }
   if(open())player.z=max(player.z,job?-4.49:-6.37);
   const dx=player.x-wasX,dz=player.z-wasZ,speed=hypot(dx,dz)/max(.001,dt);
   if(lift||beat>.492||chat)angle=turn(angle,lift?0:1.31,1-exp(-dt*15));
   else if(speed>.01)angle=turn(angle,atan2(-dx,-dz),1-exp(-dt*21));
   else if(!guided.length&&nearTill()&&player.x<-.91)angle=turn(angle,1.277,1-exp(-dt*9));
   else if(!guided.length&&job&&open())angle=turn(angle,heading,1-exp(-dt*8));
   const floor=.055*smooth((5.54-player.z)*1.56);
   position.set(origin-player.z,floor,shopDoor.z+player.x);
   hero.root.visible=true;hero.root.position.copy(position);hero.root.rotation.y=angle-PI/2;hero.update(dt,t,speed,0,0,0,0,reach);
   parcel.box.visible=api.has('parcel')&&!api.has('boss')&&lift<=grasp;
   if(parcel.box.visible||lift)parcel.hold(reach);

   if(hero.root.userData.footfall)api.foley(player.z<-3.3?'metal':'stone',.58);
   circle.visible=player.z<4.73;circle.position.set(player.x,.081,player.z);
   stun=max(0,stun-dt);
   cast(dt,t);sliding.slide(dt,player.z>1.711&&abs(player.x)<2.49||guided.length>0&&player.z>4.1);
   // A penalty runs down the clock without teleporting the polishers.
   if(active){elapsed+=dt;polisherTime+=dt}
   for(const [i,c] of cans.entries()){
     if(!active)c.node.visible=false;
     const a=c.node.position;
     a.y=.862+(api.reduced?0:.162*sin(t*3+i));
     c.node.rotation.y=api.reduced?.74:t*1.8;
     if(active&&c.node.visible&&hypot(a.x-player.x,a.z-player.z)<.913){
       c.node.visible=false;api.beep(540+count()*134,.112)
     }
     c.ring.visible=c.node.visible
   }
   polishers.forEach((o,i)=>{
     o.visible=active;
     o.position.set(i===0?-3.716:3.716,0,sin(polisherTime*1.91+i*2.472)*1.86);
     if(active&&!stun&&hypot(o.position.x-player.x,o.position.z-player.z)<.748){
       elapsed+=2;stun=1.17;api.foley('plastic',.96);api.note('That bump cost you two seconds.',1.17)
     }
   });
   follow(dt);
   if(active&&elapsed>=35)return 'retry';
   if(exiting&&!guided.length)return active&&count()===3?'escape':'leave';
   const action=job?open()?(nearBox()?'Take Daydream':''):(nearTill()?'Hold up the shop':''):active?'':api.has('parcel')&&!api.has('boss')?'Leave with the cooler':returning()?'Talk to the clerk':'Play The Soda Job';
   api.prompt(beat||guided.length?'':atExit()?active&&count()===3?'Run to the wheel':'Leave shop':action);
 }
 return {dispose:roomLight(T,room,'mart'),get inside(){return inside},get playing(){return active},get remaining(){return 35-elapsed},
   get exitPoint(){return {x:4.67,z:shopDoor.z,yaw:PI/2}},position,clerk:clerk.root.getWorldPosition(new T.Vector3()),street,exit,enter,leave,update,home,start,use,count}
}
