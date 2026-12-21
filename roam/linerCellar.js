import {tapState} from './tap.js';
import {droidKit} from './linerDroids.js';
import {glossGLSL} from './roomLight.js';

const nickel=0xbac3bc,iron=0x444a53,seal=0x161822,copper=0xad7043,cream=0xf1d698;
const {PI,sin,cos}=Math;

// Reclaimed vapour stills over the bar. Straight stripes turn with the
// curved steel. A pinprick in the upper gallery can be seen in every pot.
function silver(T,uniforms){
 return new T.ShaderMaterial({
   uniforms,vertexColors:true,
   vertexShader:`
     varying vec3 p,n,c;
     void main(){
       p=(modelMatrix*vec4(position,1.)).xyz;
       n=mat3(modelMatrix)*normal;
       c=color;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying vec3 p,n,c;
     uniform vec3 roomSize,roomOrigin;
     uniform highp sampler3D bounceVolume;
     uniform sampler2D grain;
     ${glossGLSL}
     void main(){
       vec3 v=normalize(cameraPosition-p);
       vec2 uv=p.xy+.751*vec2(p.z,p.z*.43);
       vec3 d=texture2D(grain,uv*vec2(.224,2.41)).rgb;
       float dull=texture2D(grain,uv*.153).g;
       vec3 N=normalize(n+(d-.5)*vec3(.051,.085,.052));
       vec3 R=reflect(-v,N);
       float roll=1.-clamp(dot(N,v),.0,1.);
       float metal=smoothstep(.012,.109,c.r+c.g);
       vec3 bounce=texture(bounceVolume,(p+.264*N-roomOrigin)/roomSize).rgb;
       vec3 shade=roomReflection(p,R,.153+.399*dull+.07*d.r);
       vec3 lip=vec3(-10.246,10.08,38.67)-p;
       float glint=pow(max(0.,dot(reflect(-v,normalize(n)),normalize(lip))),69.);
       vec3 image=vec3(1.,.748,.46)*min(5.,4.7*glint);
       vec3 view=p+R*((53.71-p.z)/max(.01,R.z));
       float slots=1.-smoothstep(.26,.42,abs(fract(view.x*.654)-.5));
       float window=smoothstep(.29,.46,R.z)*(1.-smoothstep(1.,1.43,abs(view.y-11.42)));
       image+=vec3(.98,.654,.37)*slots*window*2.78;
       float vertical=max(.0,1.-abs(R.z-.513));
       image+=vec3(.424,.616,.83)*pow(vertical,48.)*smoothstep(-.3,.32,R.x);
       float frost=pow(max(0.,1.-abs(R.y+.4)),29.);
       image+=vec3(.182,.254,.31)*frost;
       vec3 patina=mix(vec3(.032),c*vec3(.913,.89,.871),metal);
       vec3 colour=patina*(.063+.165*smoothstep(-.34,.95,R.y)+bounce*bounce+shade*1.45);
       colour+=(image+.144*roll*roll*vec3(.27,.47,.58))*mix(patina,vec3(.947),.056+roll*roll*.34)*(.43+.92*d.r)*(1.19-.89*dull);
       gl_FragColor=vec4(colour,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}
function hose(T,part,c,r,points){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 part(new T.TubeGeometry(path,points.length*4,r,9),c,0,0,0,1,1,1)
}

export function cellar(T,club,uniforms){
 const {box,round,part,strip,disc,mount,cap}=droidKit(T);
 const tube=new T.CylinderGeometry(.5,.5,1,24);
 function pipe(c,x,y,z,r,h,rx=0,rz=0){part(tube,c,x,y,z,2*r,h,2*r,rx,0,rz)}
 function collar(x,y,z,r,h){
   pipe(seal,x,y,z,r,h);
   for(const s of [-1,1])pipe(copper,x,y+s*h*.53,z,r+.015,.041)
 }
 const jar=new T.LatheGeometry([[.034,0],[.163,.05],[.187,.194],[.198,.302],[.289,.37],[.673,.638],
   [.783,.797],[.803,1.46],[.767,1.54],[.569,1.72],[.524,2],[.253,2.289],[.217,2.417],[.22,2.706]]
   .map(([r,y])=>new T.Vector2(r,y)),36);
 for(const s of [-1,1]){
   const x=-10.241+s*1.655,z=37.409,y=s===1?2.587:3.643;
   part(jar,nickel,x,y,z,1,1,1);
   pipe(iron,x,(y+9.9)/2,z,.189,7.45-y);
   for(const [h,r] of [[.301,.24],[.86,.824],[1.423,.831],[2.382,.299]])collar(x,y+h,z,r,.089);
   for(let j=0;j<7;j++){
     const a=(j-3)*.454;
     disc(j===3?cream:iron,x+.809*sin(a),y+1.41,z+.809*cos(a),.071,.062)
   }
   for(const dir of [-1,1]){
     const dx=x+dir*.942;
     // The outer feed clears Roz's head before it joins the condenser.
     const low=s===-1&&dir===-1?3.39:2.24;
     pipe(copper,dx,(7.08+low)/2,z,.047,7.08-low+.08);
     for(let j=0;j<4;j++)if(3.22+.842*j>low)pipe(nickel,dx,3.22+.842*j,z,.074,.152);
     pipe(iron,dx-dir*.468,low,z,.044,.958,0,PI/2);
     pipe(iron,dx-dir*.132,5.626,z,.038,.344,0,PI/2)
   }
   pipe(nickel,x,(y+2.215)*.5,z,.101,y-2.125);
   collar(x,2.32,z,.131,.114);
   // Each outlet sweeps in to the pump behind the tap.
   hose(T,part,copper,.065,[[x,2.29,z],[x,2.042,z],[x-.31*s,1.937,z-.08],[-10.24+.283*s,1.938,37.322],[-10.08,2.138,37.631],[-10.08,2.243,37.752]]);
   const sx=-10.548+s*3.811;
   for(const h of [1.471,1.523,2.224,2.267])pipe(iron,sx,h,38.222,.213,.036);
   part(cap,0xffefc7,sx,1.899,38.222,.393,.796,.393,0,0,0,true);
   pipe(copper,sx,2.013,37.211,.143,1.43);
   pipe(iron,sx,2.744,37.211,.247,.191);
   collar(sx,2.441,37.211,.173,.062);
   for(let j=0;j<6;j++)pipe(j%2?iron:copper,sx,5.29+j*.088,37.114,.219,.087);
   pipe(seal,sx,4.737,37.114,.168,4.357);
 }
 // An insulated rail carries water from the two condensers to the tap.
 for(let j=0;j<3;j++){
   const z=36.87+.231*j;
   pipe(j===1?nickel:copper,-10.52,5.831,z,.073,8.034,0,PI/2);
   for(const x of [-13.7,-11.99,-9.62,-7.05])pipe(iron,x,5.831,z,.103,.093,0,PI/2)
 }
 round(iron,-10.08,1.564,38.164,1.281,.052,1.139);
 strip(0xadf4ff,-10.081,2.713,38.168,.154,.041,.161);
 for(let i=0;i<13;i++)box(nickel,-10.618+i*.089,1.606,38.161,.037,.031,1.04);
 pipe(copper,-10.08,2.161,37.79,.127,1.138);
 pipe(iron,-10.08,2.682,38.077,.116,.631,PI/2);
 pipe(nickel,-10.08,2.601,38.363,.081,.216);
 for(const y of [1.674,1.739,2.131,2.365,2.589])collar(-10.08,y,37.79,.133,.028);
 collar(-10.08,2.521,38.363,.082,.023);
 disc(iron,-10.08,2.702,38.374,.255,.104);
 disc(copper,-10.08,2.702,38.414,.199,.076);
 for(const s of [-1,1]){
   for(let k=0;k<(s<0?4:2);k++){
     const x=-10.08+s*(1.17+k*.5),z=38.18+.11*sin(x*3.8);
     const h=.213+.097*((s+k+2)%3);
     pipe(k%2?iron:copper,x,1.464+h*.5,z,.126,h);
     pipe(nickel,x,1.464+h,z,.132,.017);
     pipe(seal,x,1.475+h,z,.119,.007);
     pipe(nickel,x,1.486,z,.124,.028)
   }
   // Overhead feed and an enamel skirting board in the back alcoves.
   const x=-10.562+2.363*s;
   for(let i=0;i<6;i++){
     const u=x-.852+i*.325;
     pipe(i%2?iron:nickel,u,2.496,36.234,.105,3.739);
     collar(u,2.038+.337*(i%3),36.234,.126,.117)
   }
   pipe(copper,x,1.686,36.61,.049,2.38,0,PI/2)
 }
 // A milled retaining edge and padded apron. Leave space for the feet.
 box(iron,-10.5,1.384,38.793,7.69,.093,.065);
 for(let j=0;j<37;j++){
   const x=-14.209+j*.205;
   box(j%3?iron:copper,x,.782,38.682,.064,.572,.081);
   if(j%3===0)disc(nickel,x,1.386,38.832,.056,.022)
 }
 for(let j=0;j<2;j++){
   const x=-8.22-4.8*j;
   round(seal,x+.947,.647,51.89,.357,1.18,.324);
   pipe(iron,x+.947,1.231,51.89,.246,.076);
   part(cap,0xffedba,x+.947,1.47,51.89,.324,.503,.325,0,0,0,true);
   pipe(copper,x+.947,1.693,51.89,.174,.06)
 }
 const shelf=mount(club,0,6.45,0);
 shelf.children[0].material=silver(T,uniforms)
}

// The loose label is only on the working handle. The actual pour stays
// visible to somebody walking by, after they leave the close shot.
export function water(T,club,light){
 const tray=new T.Group();tray.position.set(-10.08,8.074,38.363);club.add(tray);
 const {part,cap,round,peg,mount,disc,box}=droidKit(T);
 const silvered=silver(T,light);
 const label=document.createElement('canvas');label.width=390;label.height=232;
 const c=label.getContext('2d');
 c.fillStyle='#e3cda5';c.fillRect(0,0,390,232);
 c.fillStyle='#371e16';c.textAlign='center';
 c.font='bold 31px monospace';c.fillText('S P A R K L I N G',195,53,282);
 c.fillStyle='#8f2a12';c.translate(190,108);c.rotate(-.067);
 c.font='italic 53px Georgia';c.fillText('Please stop',0,10);c.fillText('asking for oil.',0,73,284);
 for(const s of [-1,1]){
   c.fillStyle='#d5ae72';c.fillRect(s>0?161:-208,-151,46,296);
   c.fillStyle='#e6bf88';c.fillRect(s>0?165:-174,-151,12,296)
 }
 const lettering=new T.CanvasTexture(label);lettering.colorSpace=T.SRGBColorSpace;lettering.anisotropy=4;
 const sign=new T.Mesh(new T.PlaneGeometry(.676,.403),new T.MeshBasicMaterial({map:lettering}));
 sign.position.set(.636,.641,-.527);sign.rotation.set(-.181,-.193,.056);tray.add(sign);
 round(iron,.636,.641,-.57,.71,.426,.034,-.181,-.193,.056);
 peg(copper,.637,.33,-.653,.062,.754);
 peg(iron,.637,.024,-.653,.166,.112);
 const lip=new T.TorusGeometry(.182,.009,8,36);
 part(lip,nickel,0,.632,0,1,1,1,PI/2);
 for(const y of [.011,.066])part(lip,nickel,0,y,0,.87,.87,.87,PI/2);
 // A pigtailed brass pressure line comes off the main valve.
 const gx=-.391,gy=.788,gz=-.31;
 hose(T,part,copper,.025,[[0,.394,-.573],[gx,.39,-.534],[gx-.087,.461,-.44],[gx,.501,gz],[gx,.671,gz]]);
 for(const y of [.553,.602,.625])peg(y===.602?iron:nickel,gx,y,gz,.09,.022);
 disc(iron,gx,gy,gz-.016,.353,.121);
 const ring=new T.TorusGeometry(.157,.019,8,36);
 part(ring,0xc38648,gx,gy,gz+.053,1,1,1);
 part(ring,nickel,gx,gy,gz+.066,.94,.94,.534);
 for(let j=0;j<5;j++){
   const a=j*2*PI/5;
   disc(nickel,.072*sin(a),1.078+.072*cos(a),.092,.018,.016)
 }
 for(const y of [.869,.893,.942])peg(y===.893?seal:nickel,0,y,0,.167,.017);
 const shelf=mount(tray);shelf.children[0].material=silvered;
 // The red sector is the relief setting. A counterweight settles on
 // the short side of the hand as the cartridge runs out of pressure.
 const clock=document.createElement('canvas');clock.width=clock.height=256;
 const meter=clock.getContext('2d');
 meter.translate(128,128);meter.fillStyle='#ffedbd';meter.fillRect(-128,-128,256,256);
 meter.fillStyle='#302523';meter.font='bold 24px Georgia';meter.textAlign='center';
 meter.fillText('CO₂',0,-26);meter.font='bold 15px monospace';meter.fillText('BAR',0,44);
 for(let i=0;i<=36;i++){
   const a=i/36*4.77-2.385;
   meter.save();meter.rotate(a);
   meter.fillStyle=i>=30?'#ac2612':'#292422';
   meter.fillRect(-1.75,-115,i%6?3:5,i%6?13:26);meter.restore();
   if(!(i%6))meter.fillText(i/6,74*sin(a),-74*cos(a)+6)
 }
 const atlas=new T.CanvasTexture(clock);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;
 const face=new T.Mesh(new T.CircleGeometry(.151,40),new T.MeshBasicMaterial({map:atlas}));
 face.position.set(gx,gy,gz+.057);tray.add(face);
 box(0xcc1d09,0,.034,0,.009,.177,.008);
 disc(iron,0,-.033,0,.021,.011);disc(copper,0,0,.004,.032,.014);
 const needle=mount(tray,gx,gy,gz+.068);
 peg(nickel,0,.104,0,.04,.208);
 part(cap,0xb94423,0,.223,0,.14,.141,.138);
 peg(copper,0,.159,0,.083,.022);
 const pull=mount(tray,0,1.114,.069);pull.children[0].material=silvered;
 const fill=new T.Group();fill.position.y=.051;tray.add(fill);
 const crystal=new T.Mesh(new T.CylinderGeometry(.183,.155,.616,48,1,true),new T.ShaderMaterial({
   uniforms:light,transparent:true,depthWrite:false,
   vertexShader:`
     varying vec3 wall,N;
     void main(){
       wall=(modelMatrix*vec4(position,1.)).xyz;
       N=mat3(modelMatrix)*normal;
       gl_Position=projectionMatrix*viewMatrix*vec4(wall,1.);
     }`,
   fragmentShader:`
     varying vec3 wall,N;
     uniform sampler2D grain;
     ${glossGLSL}
     void main(){
       vec3 eye=normalize(wall-cameraPosition);
       vec3 face=normalize(N);
       vec3 r=reflect(eye,face);
       float f=1.-clamp(dot(-eye,face),0.,1.);
       float lamp=pow(max(0.,1.-abs(r.z+.187)),42.);
       float lit=pow(max(0.,1.-abs(r.x-.197)),40.);
       float water=texture2D(grain,(wall.xy+wall.zy*.574)*1.22).r;
       float transmission=clamp(.083+.64*f*f+.29*lamp+.17*lit+smoothstep(.81,.942,water)*.33,0.,1.);
       vec3 gloss=roomReflection(wall,r,.113);
       vec3 light=vec3(.346,.556,.518)+vec3(1.,.713,.326)*lamp*3.32+vec3(.622,.89,1.06)*lit+gloss;
       gl_FragColor=vec4(light,transmission);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 crystal.renderOrder=6;crystal.position.y=.321;tray.add(crystal);
 const fluid=new T.Mesh(new T.CylinderGeometry(.177,.154,.513,36,1,true),new T.MeshPhongMaterial({
   color:0x4ca9b1,transparent:true,emissive:0x124d51,specular:0xe9e5c3,shininess:69,opacity:.59,depthWrite:false
 }));
 fluid.renderOrder=4;fluid.position.y=.2565;fill.add(fluid);
 const rim=fluid.geometry.attributes.position,full=rim.array.slice(0,37*3);
 const surface=new T.Mesh(new T.CircleGeometry(.164,44),new T.ShaderMaterial({
   uniforms:{...light,phase:{value:0},force:{value:0}},transparent:true,depthWrite:false,
   vertexShader:`
     varying vec2 st;
     varying vec3 p;
     void main(){
       st=position.xy;
       p=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     ${glossGLSL}
     varying vec2 st;
     varying vec3 p;
     uniform float phase,force;
     void main(){
       float d=length(st);
       float crest=cos(d*152.-41.*phase);
       float edge=smoothstep(.145,.164,d);
       float slope=(crest*.18-.2*exp(-d*47.))*force+.35*edge;
       vec2 r=st/max(.003,d);
       vec3 n=normalize(vec3(r.x*slope,1.,-r.y*slope));
       vec3 v=normalize(p-cameraPosition);
       vec3 b=reflect(v,n);
       vec3 gloss=roomReflection(p,b,.082+.17*force);
       float wick=pow(max(0.,1.-abs(b.z+.23)),28.);
       vec3 colour=vec3(.068,.213,.255)+.18*edge+gloss*.89+wick*vec3(.93,.72,.46);
       colour+=force*vec3(.7,.99,1.)*(.135*crest+1.36*exp(-d*30.));
       gl_FragColor=vec4(colour,.69+.23*edge);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 }));
 surface.rotation.x=-PI/2;surface.renderOrder=5;tray.add(surface);
 const stream=new T.Mesh(new T.CylinderGeometry(.021,.013,1,12),new T.MeshBasicMaterial({color:0xb8f7fa,transparent:true,opacity:.78}));
 stream.renderOrder=5;tray.add(stream);
 const fizz=new T.InstancedMesh(cap,new T.MeshBasicMaterial({color:0xe3fff5}),96);
 fizz.frustumCulled=false;fill.add(fizz);
 const pose=new T.Object3D();
 let last=-1,paused=false;
 return (time,amount,reduced,near)=>{
   const freeze=reduced||!near,changed=last!==amount;
   if(!changed&&(amount===0||freeze&&paused))return;
   paused=freeze;last=amount;
   const t=freeze?0:time;
   const jet=tapState(amount,reduced,1/.91);
   const active=amount>0&&amount<1;
   const level=jet.level,y=.051+level*.513;
   fill.visible=surface.visible=level>0;
   stream.visible=active&&jet.head>jet.tail;
   pull.rotation.x=stream.visible?.595*jet.valve:0;
   needle.rotation.z=2.385-3.298*(reduced?jet.valve:active?jet.needle:0);
   if(stream.visible){
     const length=.871-y;
     stream.position.y=.871-.5*(jet.head+jet.tail)*length;
     stream.scale.set(1+.092*cos(t*49),length*(jet.head-jet.tail),1+.084*sin(t*49))
   }
   if(!fill.visible)return;
   fill.scale.y=level;
   // The inside of the tumbler flares by 23 mm from foot to rim.
   const radius=.154+.023*level;
   if(changed){
     for(let i=0;i<37;i++)rim.setXYZ(i,full[i*3]*radius/.177,full[i*3+1],full[i*3+2]*radius/.177);
     rim.needsUpdate=true
   }
   surface.scale.setScalar(radius/.164);surface.position.y=y;
   surface.material.uniforms.phase.value=t;
   surface.material.uniforms.force.value=!freeze&&active?Math.min(1,level*22,(1-jet.tail)*4):0;
   for(let i=0;i<fizz.count;i++){
     const u=i<64?(.25*t*(1+(i%5)*.47)+i*.671)%1:1;
     const a=i*2.4+.13*sin(t+i);
     const r=(.136+.016*u)*((i*.643)%1)**.41;
     const size=(.006+.005*sin(19*i))*(.599+.74*u);
     pose.position.set(r*cos(a),.513*u+.004*sin(t*16+i),r*sin(a));
     pose.scale.setScalar(size);pose.updateMatrix();fizz.setMatrixAt(i,pose.matrix)
   }
   fizz.instanceMatrix.needsUpdate=true
 }
}
