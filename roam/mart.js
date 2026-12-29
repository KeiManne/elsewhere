import {checkout} from './checkout.js';
import {guestHair} from './houseShift.js';
import {reliefMap} from './relief.js';
import counterPlate from './surfaces/steel.jpg';
import {human} from './cityPeople.js';
import {fittings,origin} from './martFront.js';
import {stock} from './shopGoods.js';
import {shopDoor} from './footpath.js';
import {scenery} from './boardwalk.js';
import {daydream} from './daydream.js';
import {roomLight,glossGLSL} from './roomLight.js';
const {PI,atan2,exp,abs,hypot,min,max,sin,cos}=Math;

// Afterglow Mart shares the street scene and uses the same walking controls.
export function* market(T,scene,camera,api,hero,parcel,faces,shopGlass){
 const room=new T.Group();scene.add(room);room.position.set(origin,0,shopDoor.z);room.rotation.y=-PI/2;
 room.visible=false;
 const enamel=reliefMap(T,scene,counterPlate);
 const sliding=fittings(T,room,api,shopGlass?.(enamel,origin-4.856,shopDoor.z));
 // Project the fluorescent fittings onto the glazed tile from the live eye.
 // The freezer spills light through its doorway as the shutter clears.
 sliding.ink.reliefMap=enamel.plate;
 const feet=Array.from({length:4},()=>new T.Vector3(50,50,50));
 const shutterLight={value:0},paint=sliding.ink.onBeforeCompile;
 sliding.ink.onBeforeCompile=shader=>{
   paint(shader);
   shader.uniforms.shutterLight=shutterLight;
   shader.uniforms.soles={value:feet};
   shader.uniforms.enamelPlate={value:enamel.plate};shader.uniforms.enamelReady=enamel.loaded;
   shader.fragmentShader=`
     uniform float shutterLight,enamelReady;
     uniform sampler2D enamelPlate;
     uniform vec3 soles[4];
     float underShoe(vec2 pt,vec3 shoe){
       return (1.-smoothstep(.044,.219,length(pt-shoe.xz)))*(1.-smoothstep(.125,.326,shoe.y));
     }
     float shadeAt(vec2 pt,vec3 a,vec3 b){
       vec2 v=pt-.5*(a.xz+b.xz);
       vec2 shadow=vec2(1.284,-2.713);
       float h=clamp(dot(v,shadow)/dot(shadow,shadow),0.,1.63);
       float w=.112+.126*smoothstep(.22,.91,h);
       float side=length(v-h*shadow);
       float body=(1.-smoothstep(w*.53,w+.11+h*.07,side))*smoothstep(.32,.93,h);
       float r=clamp(h,0.,.91);
       float leg=min(length(pt-a.xz-r*shadow),length(pt-b.xz-r*shadow));
       return max(body,1.-smoothstep(.027,.19+.064*h,leg));
     }
   `+shader.fragmentShader.replace('#include <alphamap_fragment>',`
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
     float ware=0.;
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
       // The front window below the horizon in the reflection. Only the
       // glazing catches the sky. Interrupt the streaks at each jamb.
       float atPane=(4.85-p.z)/max(.012,mirror.z);
       float gx=abs(p.x+atPane*mirror.x+scuffed.b*.073);
       float edge=min(abs(gx-1.45),abs(gx-3.88));
       float sky=smoothstep(.24,1.09,atPane)*(1.-smoothstep(2.44,3.11,atPane));
       sky*=smoothstep(.01,.29,edge)*(1.-smoothstep(5.18,6.316,gx));
       diffuseColor.rgb+=vec3(.54,.413,.245)*sky*sheen*(.62+scuffed.g);
       float body=max(shadeAt(p.xz,soles[0],soles[1]),shadeAt(p.xz,soles[2],soles[3]));
       float contactShadow=0.;
       for(int j=0;j<4;j++)contactShadow=max(contactShadow,underShoe(p.xz,soles[j]));
       diffuseColor.rgb*=1.-max(.77*contactShadow,body*(.1+.72*sun));
       float grazing=1.-clamp(1./length(mirror),0.,1.);
       ware=clamp((.139+.432*grazing+.089*rear)*(.89+scuffed.g),0.,.67);
     }
   `).replace('#include <opaque_fragment>',`
     #include <opaque_fragment>
     gl_FragColor.a=1.+ware;
   `)
 };
 // Keep the room hidden until the final pass has bound the baked lighting.
 yield;
 const print=stock(T,room);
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
   // The clerk's side has deeper cabinets. Leave the odd empty facing,
   // with the bottle behind it still visible in the recess.
   const oak=0x6a3d2b;
   for(let j=0;j<9;j++){
     const z=(j-4)*1.024;
     box(s*6.019,1.272,z,.612,2.48,1.018,j%2?0x463235:0x32282a);
     box(s*5.499,1.27,z-.502,.578,2.467,.047,oak);
     for(let r=0;r<6;r++){
       const y=.229+r*.372;
       box(s*5.461,y,z,.562,.036,1.014,oak);
       box(s*5.167,y,z,.036,.056,1.021,0x9f6740);
       const snacks=s>0&&j<7&&r>0&&r<5,n=snacks?4:8;
       for(let i=0;i<n;i++){
         const bay=59*j+11*r+i+(s+1)*29;
         const sku=(j+3*r+Math.floor(i/(snacks?2:3)))%8;
         const at=z+(i-(n-1)*.5)*(snacks?.228:.115);
         const yaw=-s*PI/2+.21*sin(bay);
         const depth=5.283+.029*cos(bay*4)+(bay%13===0?.183:0);
         if(bay%17===8)continue;
         if(snacks)print.packet(sku,s*depth,y+.019,at,yaw);
         else print.drink(sku,s*depth,y+.019,at,yaw,(r+j)%5!==0||i>4);
         if(i===0||i===n/2)print.price(sku,s*5.146,y-.025,at,-s*PI/2)
       }
     }
   }
   box(s*5.469,1.27,4.604,.576,2.467,.047,oak);
   box(s*5.77,2.507,0,1.24,.123,9.43,oak);
   box(s*5.166,2.56,0,.146,.054,9.46,0xc79663);
   yield
 }
 // The rail returns through the lip of the seal, clear of the glass.
 const chrome=new T.MeshStandardMaterial({metalness:.66,roughness:.227});
 chrome.userData.polish=true;
 const rail=scenery(T,room,chrome);
 // Fridge doors, frosted trim and rows of soft drinks.
 for(const [n,x] of [-4.14,-2.17,2.17,4.14].entries()){
   box(x,1.26,-4.47,1.956,2.54,.74,plum);
   box(x,1.28,-4.087,1.815,2.32,.08,0x22435d);
   box(x,2.288,-4.017,1.857,.051,.102,0x95faf5);
   for(let j=0;j<5;j++){
     const y=.287+j*.391;
     box(x,y,-3.947,1.79,.034,.268,0x758e91);
     for(let i=0;i<13;i++){
       const bay=i+13*(j+5*n),sku=(j+2*n+Math.floor(i/5))%8;
       if(bay%23===4)continue;
       print.drink(sku,x+(i-6)*.132,y+.018,-3.927+.029*sin(bay),.29*sin(bay*3.17),j>1&&(i>4||n%2));
       if(i%5===1)print.price(sku,x+(i-6)*.132,y-.022,-3.784,0)
     }
     box(x,y,-3.814,1.795,.041,.024,0x183442)
   }
   for(const edge of [-1,1]){
     box(x+edge*.886,1.244,-3.779,.025,2.217,.051,cream);
     box(x+edge*.83,1.24,-3.775,.022,2.238,.037,0x7ad0cd)
   }
   for(const y of [.19,2.35])box(x,y,-3.768,1.783,.06,.089,blue);
   for(let i=-11;i<=11;i++)box(x+i*.071,.129,-3.776,.04,.086,.03,0x78879b);
   const pull=x+(n%2?-.75:.75);
   box(x,2.433,-3.887,1.911,.137,.303,0x0c2633);
   for(let j=-13;j<=13;j++)box(x+j*.064,2.433,-3.73,.045,.077,.023,0x455c65);
   for(const edge of [-1,1]){
     const mount=1.215+.449*edge;
     box(x+edge*.914,1.243,-3.727,.034,2.24,.049,0x0c1725);
     rail.tube(x+edge*.874,.139,-3.71,x+edge*.874,2.347,-3.71,.026,0xa9cfcf);
     rail.tube(pull,mount,-3.785,pull,mount,-3.639,.061,0xdbd3bf);
     rail.tube(pull,mount,-3.746,pull,mount,-3.709,.084,0x8b9097);
     rail.tube(pull,mount+.04*edge,-3.639,pull,mount-.02*edge,-3.639,.056,0xe5c782);
     rail.box(x,mount+.659*edge,-3.704,1.833,.032,.037,0xb1bbbf)
   }
   rail.tube(pull,.761,-3.639,pull,1.666,-3.639,.049,0xdcd8cf);
   for(let j=-1;j<2;j++)box(x+(n%2?.9:-.9),1.24+.811*j,-3.68,.102,.155,.062,0x141d29)
 }
 rail.finish(true);
 // The shutters roll up to reveal a cold store behind the fridges.
 const thaw={value:0};
 const frost=new T.Mesh(new T.PlaneGeometry(3.88,2.08),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:{thaw},
   vertexShader:`varying vec3 pane;varying vec2 glass;
    void main(){glass=uv;vec4 v=modelViewMatrix*vec4(position,1.);pane=v.xyz;gl_Position=projectionMatrix*v;}`,
   fragmentShader:glossGLSL+`varying vec3 pane;varying vec2 glass;uniform float thaw;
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
      // Drops coalesce down the same narrow tracks. The wipe across
      // the middle of the pane clears both the droplets and their trails.
      vec2 dripUV=vec2(glass.x*32.,glass.y*4.);
      float seed=fract(462.13*fract(floor(dripUV.x)*.373));
      float beat=thaw*(.097+.093*seed)+seed*13.;
      dripUV.y+=floor(beat)+smoothstep(.31,.88,fract(beat));
      vec2 drop=fract(dripUV)-.5;
      drop.x+=.063*sin(9.*glass.y+seed);
      float w=max(.006,fwidth(dripUV.x));
      float wet=step(.61,seed)*smoothstep(.0,.065,min(glass.y,1.-glass.y));
      float trail=wet*(1.-smoothstep(.001,.018+w,abs(drop.x)))*smoothstep(-.016,.021,drop.y)*(1.-smoothstep(.05,.49,drop.y));
      drop.y*=3.93;
      float bead=wet*(1.-smoothstep(.027,.042+w,length(drop)));
      float haze=seal+.13*dew-.34*trail;
      vec3 coord=cameraPosition+(vec4(pane,0.)*viewMatrix).xyz;
      vec3 ray=(vec4(normalize(r+vec3(drop*bead*4.,0.)),0.)*viewMatrix).xyz;
      vec3 shop=roomReflection(coord,ray,.077+.32*seal);
      vec3 face=vec3(.125,.268,.368)+shop*.71+vec3(.338,.495,.51)*(haze+bead);
      gl_FragColor=vec4(face,clamp(.061+.26*edge+.076*band+.223*haze+(.11+.21*seal)*dew+.42*bead,.012,.65));
      #include <colorspace_fragment>
    }`
 }));
 // Split the glass to leave the cold room open.
 frost.material.userData.roomGlass=true;
 frost.position.set(3.19,1.24,-3.744);const other=frost.clone();other.position.x=-3.19;room.add(frost,other);
 yield;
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
   if(s>0)continue;
   box(1.718*s,1.33,-5.742,.109,2.668,2.379,green);
   for(let i=0;i<3;i++){
     box(1.37*s,.36+i*.667,-5.919,.64,.637,1.226,0x995958);
     box(1.37*s,.391+i*.667,-5.281,.282,.27,.028,0xffc791)
   }
 }
 // The right rack came out when the basement stairs opened.
 for(const s of [-1]){
   for(const z of [-5.08,-6.717])box(1.037*s,1.201,z,.059,2.349,.061,0x81979b);
   for(let i=0;i<3;i++){
     const y=.041+.667*i;
     box(1.37*s,y,-5.92,.762,.065,1.666,blue);
     box(1.247*s,y+.339,-5.287,.091,.623,.046,0xd29e68);
     box(1.527*s,y+.324,-5.267,.166,.114,.018,cream);
     for(let j=-3;j<=3;j++)box(1.527*s+j*.018,y+.324,-5.254,.009,.076,.014,plum)
   }
   box(1.451*s,2.341,-5.164,.61,.046,.102,cream);
 }
 for(let j=-6;j<=6;j++)box(j*.071,.055,-4.587,.038,.026,.33,0x1d2a3c);
 box(-.424,.009,-5.95,2.456,.043,2.452,blue);
 sign(-3.51,3.102,-4.234,5.014,.974,'AFTERGLOW MART','#842228','#ffda74');
 sign(4.99,3.102,-4.234,2.25,.974,'24 H','#472642','#6cfff5');
 sign(2.49,3.102,-4.234,2.25,.974,'ICE','#472642','#6cfff5');
 yield;
 for(const s of [-1,1]){
   const x=s*1.826;
   box(x,.059,.11,1.65,.04,3.39,0xb88d7e);
   box(x,.621,.057,.134,1.172,3.17,0x29212b);
   box(x,.124,.057,1.386,.168,3.17,0x352933);
   for(let j=0;j<4;j++){
     const y=.237+.358*j;
     box(x,y,.062,1.464,.047,3.25,j===3?0x8f3126:0xab977a);
     for(const side of [-1,1]){
       box(x+side*.732,y,.062,.027,.047,3.25,0x39242b);
       const cans=j===3||j===0&&side===-s,n=cans?21:13;
       for(let k=0;k<n;k++){
         const sample=239*s+37*j+k*13+side;
         const sku=(18+Math.floor(k/(cans?6:4))+j+3*s)%8;
         const z=.056+(k-(n-1)*.5)*(cans?.146:.238),yaw=side*PI/2+.18*sin(sample);
         const skip=(sample+359)%17===0;
         const edge=x+side*(.612+.027*sin(sample*2));
         if(!skip){
           if(cans)print.drink(sku,edge,y+.025,z,yaw,j===0||k>7&&k<16);
           else print.packet(sku,edge,y+.025,z,yaw)
         }
         if(!cans&&k%7!==3)print.packet(sku,edge-side*(.153+.039*sin(sample)),y+.025,z,yaw+.07);
         if((k+2)%4===0)print.price(sku,x+side*.752,y-.026,z,side*PI/2)
       }
     }
   }
   for(const d of [-1,1]){
     box(x,.819,.06+1.598*d,1.408,1.21,.058,0x783023);
     for(const t of [-1,1])box(x+t*.697,.82,.06+1.598*d,.036,1.21,.083,0x51302a);
     for(let i=0;i<8;i++)box(x-.61+.174*i,1.271,.06+1.633*d,.081,.093,.009,0xb24e28)
   }
   sign(x,.795,1.697,1.343,.483,s===1?'2 for 1':'99¢','#b63126','#ffdf93');
   yield
 }
 sign(-4.229,2.96,2.87,1.93,.426,'CHECKOUT','#842827','#ffeab1',PI/2);
 yield;
 const clerk=human(T,'clerk',api.reduced,faces,guestHair),guest=human(T,4,api.reduced,faces);
 room.add(clerk.root,guest.root);
 clerk.root.position.set(-2.997,.028,2.307);clerk.root.rotation.y=-2.314;
 guest.root.position.set(4.72,.028,4.035);guest.root.rotation.y=-PI*.54;
 box(0,.048,4.12,2.87,.024,1.41,0x562443);
 for(const s of [-1,1])rod(0,.087,4.594,s*.44,.087,4.134,.09,gold);
 rod(0,.085,4.58,0,.085,3.63,.094,gold);
 finish();
 print.finish();
 yield;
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
 const dripUV=new T.Mesh(new T.PlaneGeometry(1.54,1.18),new T.MeshBasicMaterial({transparent:true,map:new T.CanvasTexture(shade),depthWrite:false,toneMapped:false}));
 dripUV.rotation.x=-PI/2;
 const circle=dripUV.clone();room.add(circle);
 for(const actor of [clerk,guest]){
   const o=dripUV.clone();o.position.copy(actor.root.position);o.position.y=.051;room.add(o)
 }
 let bay,retry=false;
 const till=checkout(T,room,clerk,api,enamel);
 yield;
 const player=new T.Vector3(),position=new T.Vector3(),camPos=new T.Vector3(),camRot=new T.Quaternion();
 const entryDetail=new T.Vector3(),targetDetail=new T.Vector3();
 const lens=new T.PerspectiveCamera(),entryPos=new T.Vector3(),entryQ=new T.Quaternion();
 const turn=(from,to,k)=>from+atan2(sin(to-from),cos(to-from))*k;
 const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
 let holdDoor=false,chat=false,clue=false,shot=0,lean=0,lead=0,polisherTime=0;
 let knows=0,point=0,insert=0,opening=0,detail=null;
 const exchange=1.85;
 let inside=false,active=false,elapsed=0,stun=0,beat=0,angle=0,heading=0,pitch=-.124,boom=0;
 let guided=[],exiting=false,entry=0,entryFov=58;
 const robbery=()=>!active&&api.has('altima')&&!api.has('parcel');
 const stairs=()=>abs(player.x)<.91&&player.z< -3.36;
 function upstairs(lost){
   retry=lost;
   player.set(0,0,lost?-3.58:-3.75);angle=heading=lost?0:PI;pitch=-.114;boom=0;
   entryPos.copy(camera.position);entryQ.copy(camera.quaternion);entryFov=camera.fov;
   entry=api.reduced||lost?0:.38;hero.root.visible=true;
   if(lost)api.prompt('Retry downstairs')
 }
 function unpack(){
   if(!bay)bay=daydream(T,room,camera,api,hero,parcel,position,shutterLight,enamel,faces,upstairs);
   return bay
 }
 const nearTill=()=>player.x<.25&&player.z>1.51&&player.z<3.99;
 const returning=()=>!active&&api.has('boss')&&player.x<-.91&&nearTill();
 const atExit=()=>abs(player.x)<1.14&&player.z>3.98;
 const count=()=>cans.filter(c=>!c.node.visible).length;
 const open=()=>!active&&api.has('holdup');
 function home(){
   if(bay?.active)bay.reset();
   retry=false;player.set(0,0,2.49);heading=angle=0;pitch=-.124;
   till.reset();detail=null;stun=.55;knows=point=insert=opening=shot=lean=lead=beat=boom=entry=0;chat=clue=false;guided=[];exiting=false
 }
 function enter(pose){
   active=false;inside=true;holdDoor=false;home();till.prepare();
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
       guided=[[0,min(5.62,player.z-.4)],[0,2.87]];
       if(robbery()&&!open()||api.has('boss'))guided.push([-1.79,2.83]);
     }
   }
 }
 function leave(){till.reset();if(bay?.active)bay.reset();scene.userData.focusAmount=0;holdDoor=true;active=inside=exiting=chat=false;shot=0;guided=[];api.prompt('')}
 function exit(){
   if(bay?.active){bay.ascend();return}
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
     active=true;elapsed=polisherTime=0;home();cans.forEach(c=>c.node.visible=true);api.foley('countdown')
   }})
 }
 function use(){
   if(bay?.active){bay.command('use');return}
   if(beat>0||guided.length||exiting)return;
   if(atExit())return exit();
   if(open()&&stairs()&&!api.has('parcel')){unpack().begin();return}
   if(robbery()){
     if(!api.has('holdup')&&nearTill()){
       beat=exchange;chat=clue=true;
       api.discover('holdup','');
       api.speak('Clerk','Eight bucks. That’s all I’ve got. Oh, you’re with Boris? Pink cooler, out back.');
       api.foley('switch')
     }else api.note(open()?'The stairs are behind the fridges.':'Find the clerk at the red counter.',1.75);
     return
   }
   if(!active&&api.has('parcel')&&!api.has('boss'))return exit();
   if(returning()){
     if(api.speaker==='Clerk')return;
     chat=true;till.serve();return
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
   const close=smooth(shot);
   // Keep the counter in frame for the receipt, then move past the
   // customer's shoulder for the clerk's change of heart.
   const listen=close*lean;
   const a=heading;
   const inspect=open()?smooth((-player.z-2.24)/1.83):0;
   const range=(mobile?3.53:3.08)+.81*smooth((player.z-3.64)/1.94)-.48*inspect;
   const side=(mobile?.49:.711)+.44*smooth((-player.z-1.35)/1.9);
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
   // The space over Keith's right shoulder is clear of both the chip rack
   // and the edge of the register. Follow the clerk all the way to the till.
   scene.userData.focusAmount=close;
   if(close){
     const turn=mobile?lead:0;
     const x=-.744-(mobile?1.224:1.353)*listen+.591*turn;
     const z=2.135+.472*listen;
     lens.position.set(origin-z,1.57+.085*listen,shopDoor.z+x);
     lens.lookAt(origin-(2.436-.14*listen-.224*turn),1.352+.224*listen-.055*turn,shopDoor.z-3.091);
     const distance=hypot(x-clerk.root.position.x,z-clerk.root.position.z);
     if(insert&&detail){
       const {push:move,lift:rise}=detail;
       const end=-3.011+.392*move+.153*rise;
       const h=1.108+.231*rise;
       const gap=(mobile?.658:.543)-.082*rise;
       lens.position.lerp(entryDetail.set(origin-2.623,1.62+.071*rise,shopDoor.z+end+gap),insert);
       targetDetail.set(origin-(2.436-.14*listen),1.352+.224*listen,shopDoor.z-3.091);
       targetDetail.lerp(entryDetail.set(origin-2.734,h-.031+(mobile?.029:-.031)*rise,shopDoor.z+end),insert);
       lens.lookAt(targetDetail)
     }
     scene.userData.focusDepth=distance+insert*(lens.position.distanceTo(targetDetail)-distance);
     camPos.lerp(lens.position,close);camRot.slerp(lens.quaternion,close)
   }
   const blend=api.reduced?0:smooth(entry/.49);
   if(entry>0)entry=max(0,entry-dt);
   camera.position.copy(camPos).lerp(entryPos,blend);camera.quaternion.copy(camRot).slerp(entryQ,blend);
   const fov=(mobile?73:65)-(mobile?17:21)*close-4*inspect-insert*close*(mobile?7:8);
   const next=fov+(entryFov-fov)*blend;
   if(abs(camera.fov-next)>.02){camera.fov=next;camera.updateProjectionMatrix()}
 }
 function cast(dt,t){
   const {x,z}=clerk.root.position;
   const aim=atan2(x-player.x,z-player.z)-clerk.root.rotation.y;
   const watch=inside?max(-.86,min(.86,turn(0,aim,1))):.43;
   const age=api.spokenTime('Clerk');
   const word=(start,end)=>api.reduced?0:smooth(min((age-start)*3.6,(end-age)*3.3));
   const ease=1-exp(-dt*17);
   knows+=((api.has('boss')?word(.86,2.2):word(2.1,4.13))-knows)*ease;
   point+=((api.has('boss')?0:word(4.24,6.18))-point)*ease;
   clerk.update(dt,t,0,watch*(1-smooth(shot)*.34)+.52*point,0);
   clerk.head.rotation.z+=knows*.093;
   clerk.head.rotation.y+=knows*.074-.113*lean*smooth(shot);
   clerk.head.rotation.x+=.034-.083*point;
   clerk.body.rotation.y+=.31*point;
   clerk.body.rotation.x-=.05*point;
   for(const {s,arm,elbow} of clerk.limbs){
     arm.rotation.order='YXZ';
     if(s===-1){
       arm.rotation.y+=1.52*point;
       arm.rotation.x+=1.182*point;
       elbow.rotation.x+=.158*point
     }
   }
   till.work(dt,age,exchange-beat,opening,chat,knows,point,detail);
   // A customer at the coffee shelf turns to see who opened the till.
   guest.update(dt,t+1.45,0,.32*sin(t*.64)-1.124*point,0,.19*opening);guest.head.talk(0);
   guest.body.rotation.y-=point*.48;
   for(let i=0;i<4;i++){
     const target=feet[i],actor=i<2?hero:clerk;
     if(i<2&&!inside){target.set(50,50,50);continue}
     actor.limbs[i%2].shoe.getWorldPosition(target);
     target.set(target.z-shopDoor.z,target.y,origin-target.x)
   }
 }
 function street(dt,t,p,entering=false){
   const d=hypot(p.x-5.55,p.z-shopDoor.z);
   room.visible=d<86;
   if(!room.visible)return;
   if(d<29)till.light();
   if(d<21)cast(dt,t);
   thaw.value=api.reduced?0:t;
   shutterLight.value=0;
   if(d>4.7)holdDoor=false;
   sliding.slide(dt,holdDoor||d<2.34);
   shutters.scale.y=1;
   // Once the player takes the door, use the walk to the threshold.
   // Don't put the whole cellar, first guard and till in one frame.
   if(entering&&(robbery()||open())){
     if(!bay)unpack();
     else if(!bay.ready)bay.prepare(dt,t)
   }
   if(bay)bay.set.visible=false;
   for(const c of cans)c.node.visible=c.ring.visible=false;
   for(const o of polishers)o.visible=false;
   circle.visible=false
 }
 function update(dt,t,input){
   room.visible=true;
   thaw.value=api.reduced?0:t;
   if(bay?.active){bay.set.visible=true;bay.prepare(dt,t);bay.update(dt,t,input);return}
   const prior=beat;
   beat=max(0,beat-dt);
   if(api.speaker!=='Clerk'||exiting||input.x||input.z||input.lookX||input.lookY){
     if(chat&&till.copy&&api.speaker==='Clerk')api.stopVoice();
     chat=false
   }
   // The drawer opens on contact. Let the clerk explain the delivery
   // before showing the hint, unless the customer has already moved on.
   if(clue&&!chat){
     clue=false;
     if(!exiting&&robbery()&&!stairs())api.note('The pink cooler is downstairs behind the fridges.',4)
   }
   const fixed=api.reduced||api.motion?.amount===0;
   shot=fixed?Number(chat):chat?min(1,shot+dt*2.24):max(0,shot-dt*3.18);
   if(fixed){
     lean=chat?1:0;lead=chat&&!api.has('boss')?.62:0
   }else if(chat){
     const time=api.spokenTime('Clerk');
     lean=smooth((time-.83)/.91);
     lead=api.has('boss')?0:smooth((time-3.56)/1.08)
   }else if(!shot)lean=lead=0;
   if(chat&&till.copy){
     detail=till.motion(api.spokenTime('Clerk'));
     insert=fixed?0:detail.inspect
   }else insert=fixed?0:max(0,insert-dt*4.54);
   const job=robbery(),age=exchange-beat;
   if(beat&&prior>exchange-.25&&age>=.25)api.foley?.('stamp');
   if(beat&&prior>exchange-.48&&age>=.48)api.foley('receipt');
   if(beat&&prior>exchange-.94&&age>=.94)api.foley?.('metal',.92);
   // The customer is still walking up the aisle. Link the cellar while
   // the shutter covers it. A visit for a soda never needs these actors.
   if((job||open())&&!bay)unpack();
   const opened=open()&&(bay.ready||!guided.length)?(api.reduced?1:smooth((age-.78)/.79)):0;
   shutters.scale.y=1-.975*opened;
   shutterLight.value=opened;
   opening=api.reduced?0:smooth(min((age-.23)*5.4,beat*2.26));
   if(bay){
     bay.set.visible=opened>.001;
     if(!bay.ready||bay.set.visible)bay.prepare(dt,t)
   }
   const wasX=player.x,wasZ=player.z;
   if(guided.length){
     const [x,z]=guided[0],a=x-player.x,b=z-player.z;
     const range=hypot(a,b),step=min(1,dt*(exiting?5.36:4.94)/max(.001,range));
     const goal=exiting?PI:guided.length===1&&x< -1.5?1.36:0;
     heading=turn(heading,goal,1-exp(-dt*8));pitch+=(-.136-pitch)*(1-exp(-dt*8));
     player.x+=a*step;player.z+=b*step;
     if(step===1||range<.006)guided.shift()
   // Make the turn as the shutter rises. Hand control back as soon as
   // Keith is clear of the counter, even if the last line is still playing.
   }else if(beat>0&&beat<.62&&(beat>.245||abs(player.x)>.23)){
     if(player.x<0)player.x=min(0,player.x+dt*5.7);
     heading=turn(heading,0,1-exp(-dt*17))
   }else if(beat<.245){
     heading-=(input.lookX||0)*.0049;
     pitch=max(-.482,min(.206,pitch-.003*(input.lookY||0)));
     const run=(input.boost?6.48:4.95)/max(1,hypot(input.x,input.z));
     const dx=run*(input.x*cos(heading)-input.z*sin(heading))*dt;
     const dz=run*(-input.x*sin(heading)-input.z*cos(heading))*dt;
     if(clear(player.x+dx,player.z))player.x+=dx;
     if(clear(player.x,player.z+dz))player.z+=dz;
     if(atExit()&&player.z>4.519&&dz>.005)exit()
   }
   if(open())player.z=max(player.z,-4.49);
   const dx=player.x-wasX,dz=player.z-wasZ,speed=hypot(dx,dz)/max(.001,dt);
   if(beat>.492||chat)angle=turn(angle,1.31,1-exp(-dt*15));
   else if(speed>.01)angle=turn(angle,atan2(-dx,-dz),1-exp(-dt*21));
   else if(!guided.length&&nearTill()&&player.x<-.91)angle=turn(angle,1.277,1-exp(-dt*9));
   else if(!guided.length&&job&&open())angle=turn(angle,heading,1-exp(-dt*8));
   const floor=.029+.025*smooth((player.z-3.371)*4)*smooth((1.52-abs(player.x))*4);
   position.set(origin-player.z,floor,shopDoor.z+player.x);
   hero.root.visible=shot<.22;hero.root.position.copy(position);hero.root.rotation.y=angle-PI/2;hero.update(dt,t,speed);
   parcel.box.visible=api.has('parcel')&&!api.has('boss');
   if(parcel.box.visible)parcel.hold();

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
       c.node.visible=false;api.foley('can',.62+.09*count())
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
   if(open()&&!beat&&player.z< -4.44&&dz<0&&!guided.length){circle.visible=false;unpack().begin();return}
   const action=job?open()?(stairs()?retry?'Retry downstairs':'Go downstairs':''):(nearTill()?'Hold up the shop':''):active?'':api.has('parcel')&&!api.has('boss')?'Leave with the cooler':returning()?'Talk to the clerk':'Play The Soda Job';
   const walkingIn=atExit()&&dz<-.001;
   api.prompt(walkingIn||beat||guided.length||returning()&&api.speaker==='Clerk'?'':atExit()?active&&count()===3?'Run to the wheel':'Leave shop':action);
 }
 room.visible=true;
 const release=roomLight(T,room,'mart');
 return {room,dispose(){bay?.dispose();release()},get lost(){return !!bay?.lost},get inside(){return inside},get playing(){return active},get remaining(){return 35-elapsed},
   get depth(){return bay?.depth||0},get below(){return bay?.active},prime:(renderer,light)=>bay?.prime(renderer,light),command:name=>bay?.command(name),
   get exitPoint(){return {x:4.67,z:shopDoor.z,yaw:PI/2}},position,clerk:clerk.root.getWorldPosition(new T.Vector3()),street,exit,enter,leave,update,home,start,use,count}
}
