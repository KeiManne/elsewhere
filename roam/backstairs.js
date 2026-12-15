import {clubDoor,pivot,swing} from './clubDoor.js';
import {droidKit} from './linerDroids.js';
import {streetPlate} from './streetPlate.js';
import streets from './portGlass.webp';

const {PI,cos,sin,max,min}=Math;
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

// In landing coordinates the +Z side of the hinge faces the band.
// The rail, the tread lights and the door globes match portArchitecture.jazz.
function finish(T,{plate,loaded},open){
 return new T.ShaderMaterial({
   vertexColors:true,uniforms:{grain:{value:plate},ready:loaded,open},
   vertexShader:`
     attribute vec4 machining;
     varying vec3 p,n,albedo,cut;
     varying float alloy;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       p=vec3(-4.014-w.x,w.y,3.71-w.z);
       n=normalize(mat3(modelMatrix)*normal)*vec3(-1.,1.,-1.);
       albedo=color;cut=vec3(position.xy,-position.z);
       alloy=machining.w;
       gl_Position=projectionMatrix*viewMatrix*w;
     }`,
   fragmentShader:`
     varying vec3 p,n,albedo,cut;
     varying float alloy;
     uniform sampler2D grain;
     uniform float ready,open;
     vec3 N,V,base;
     vec3 lamp(vec3 pos,vec3 power,float gloss){
       vec3 ray=pos-p;
       float r=dot(ray,ray);
       vec3 l=ray*inversesqrt(max(r,.0001));
       vec3 h=normalize(l+V);
       float nh=max(dot(N,h),0.);
       float spec=pow(nh,gloss)*(.11+alloy*1.1);
       return (base*max(0.,dot(N,l))+mix(vec3(1.),base,alloy*.7)*spec)*power/(r+.16);
     }
     void main(){
       V=normalize((cameraPosition-vec3(-4.014,0.,3.71))*vec3(-1.,1.,-1.)-p);
       N=normalize(n);
       vec2 uv=vec2(cut.x+cut.z*.47,cut.y+cut.z*.16);
       if(abs(N.y)>.69)uv=vec2(cut.z,cut.x)*vec2(1.7,.54);
       vec3 relief=texture2D(grain,uv*vec2(1.7,.83)).rgb;
       float grainValue=(relief.r-.5)*ready;
       vec3 dent=vec3(relief.gb-.5,0.)*(.36-alloy*.31)*ready;
       if(abs(N.z)<.69)dent=abs(N.x)>.69?dent.zyx:dent.xzy;
       N=normalize(N+dent);
       base=albedo*(1.+grainValue*1.14);
       float gloss=mix(29.,130.,alloy);
       float flight=clamp((-p.z-1.09)*.582,0.,1.42);
       float high=max(0.,p.y+flight);
       float porch=1.-smoothstep(-.2,.08,p.z);
       float lightwell=porch+(1.-porch)*open;
       float side=abs(p.x);
       float jamb=smoothstep(.0,.12,abs(.575-side)+abs(p.z)*.45);
       float corner=smoothstep(.0,.15,min(abs(1.365-side),high));
       vec3 c=base*(vec3(.145,.079,.058)+vec3(.091,.118,.187)*porch)*(.59+.41*corner);
       // The warm room reaches through the hinge. Leave deep shadows under
       // the cap rail and in the slot between each tread and its brass lip.
       c+=lamp(vec3(-.87,2.31,2.10),vec3(2.9,1.58,.83),gloss)*mix(1.,open,porch);
       c+=lamp(vec3(.39,2.62,-.55),vec3(2.28,1.21,.47),gloss)*lightwell;
       float glass=pow(1.-max(0.,dot(V,N)),4.);
       vec3 spill=vec3(.49,.69,.94)*(base*(.3+.7*max(0.,dot(N,vec3(.33,.49,-.8))))+.11*alloy*glass);
       c+=spill*(.25+smoothstep(.0,3.9,-p.z))*lightwell;
       c+=lamp(vec3(sign(p.x)*1.11,1.02,-3.37),vec3(1.39,.58,.24),gloss)*lightwell;
       float slab=abs(fract((-p.z-1.09)/.244+.5)-.5);
       c+=vec3(1.,.46,.11)*base*exp(-high*7.)*(.31+.73*exp(-slab*7.))*porch;
       float tread=1.-smoothstep(.024,.18,high);
       float runner=1.-smoothstep(.67,1.227,side);
       float beam=smoothstep(.2,.31,p.x+.41*p.z+1.39)*smoothstep(-.5,.17,high-p.z*.41);
       c+=vec3(.94,.63,.39)*base*beam*lightwell*max(0.,dot(N,vec3(-.27,.57,-.81)));
       c*=1.-.61*smoothstep(.17,.97,-p.z)*tread*(1.-runner);
       c*=.62+.38*jamb;
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

// The city will be released before the player can see down the stairs.
// Borrow the outgoing scene once and keep only this view of the parked cars.
function streetView(T,renderer,city){
 const target=renderer.getRenderTarget(),hook=city.onBeforeRender,shadows=renderer.shadowMap.autoUpdate;
 // Clip the swing of the real leaves. The matching live meshes upstairs
 // occupy this space again as the player descends.
 const width=city.userData.lowPower?608:960;
 const outside=new T.WebGLRenderTarget(width,width/2);
 const eye=new T.PerspectiveCamera(70,2,1.31,418);
 eye.position.set(5.29,2.02,9.19);eye.rotation.set(-.24,PI/2,0,'YXZ');
 try{
   // Keep the last road reflection and sun map. Redrawing the mirror
   // here would resize its buffers and launch a second exterior pass.
   city.onBeforeRender=()=>{};renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(outside);
   if(renderer.getContext().isContextLost()){outside.dispose();return}
   renderer.render(city,eye);
   return outside
 }catch(e){
   outside.dispose();console.warn('Chiefs street view unavailable',e)
 }finally{
   renderer.setRenderTarget(target);city.onBeforeRender=hook;renderer.shadowMap.autoUpdate=shadows
 }
}

// Reproject the panorama from the kerb outside Chiefs. The pavement is
// close enough that translating the eye must move it faster than the pier.
function seafront(T,frame,fromStreet){
 const outside=fromStreet?.((renderer,city)=>streetView(T,renderer,city));
 const sky={value:outside?2:0},street=outside?.texture||streetPlate(T,streets,new T.Texture(),()=>sky.value=1);
 if(!outside)street.colorSpace=T.SRGBColorSpace;
 const view=new T.ShaderMaterial({
   uniforms:{street:{value:street},ready:sky},
   vertexShader:`
     varying vec3 at;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       at=w.xyz;
       gl_Position=projectionMatrix*viewMatrix*w;
     }`,
   fragmentShader:`
     varying vec3 at;
     #include <common>
     uniform sampler2D street;
     uniform float ready;
     void main(){
       vec3 ray=normalize(at-cameraPosition);
       float farEdge=20./max(.1,ray.z);
       float reach=ray.y<-.001?min(farEdge,(at.y+1.42)/-ray.y):farEdge;
       vec3 hit=at+ray*max(0.,reach)-vec3(-.824,.94,8.87);
       vec2 uv=vec2(.5-atan(hit.x,max(.08,hit.z))/PI,.5-atan(hit.y,length(hit.xz))*2./PI);
       vec3 coast=texture2D(street,vec2(0.,1.)+vec2(.5,-.25)*clamp(uv,.016,.984)).rgb;
       if(ready>1.5){
         // Correct parallax close to the ground, clamping to the kerb.
         float plane=ray.y<-.001?min(13./ray.z,(at.y+1.42)/-ray.y):13./ray.z;
         vec3 delta=at+ray*max(0.,plane)-vec3(-4.014,.6,7.814);
         vec2 projected=mat2(.971338,-.237703,.237703,.971338)*delta.yz;
         uv=.5+vec2(-delta.x,projected.x)/(max(.034,projected.y)*vec2(2.80083,1.400415));
         coast=texture2D(street,clamp(uv,.002,.998)).rgb;
       }
       vec3 haze=mix(vec3(.09,.11,.12),vec3(.75,.52,.34),smoothstep(-.37,.08,ray.y));
       gl_FragColor=vec4(mix(haze,coast*vec3(1.25,1.18,1.07)+.038,min(ready,1.)),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 if(outside)view.addEventListener('dispose',()=>outside.dispose());
 const viewPlane=new T.Mesh(new T.PlaneGeometry(9,7),view);
 viewPlane.position.set(0,.28,-6.15);frame.add(viewPlane)
}

function stairs(T,frame,leaf,material){
 const {box,round,part,tube,cap,disc,peg,side,strip,mount}=droidKit(T,null,material);
 const brass=0xf3ab45,bronze=0xad6836,oak=0x672e23,edge=0x361a1a,blue=0x1a4a50,wine=0x85202d;
 const rail=(x,y,z,len,tilt,r=.053)=>part(tube,brass,x,y,z,r,len,r,PI/2-tilt);
 const globe=(x,y,z,r)=>part(cap,0xffdea0,x,y,z,r,r,r,0,0,0,true);
 for(const s of [-1,1]){
   box(edge,.638*s,1.209,0,.106,2.418,.465);
   box(oak,.657*s,1.212,.083,.152,2.424,.064);
   box(bronze,.589*s,1.194,.119,.008,2.388,.008);
   if(s>0)for(const y of [.21,1.13,2.19])peg(brass,.577*s,y,-.034,.036,.144);
   // The folded velvet on each side lies just outside the swing.
   for(let i=0;i<7;i++){
     const x=(.79+i*.084)*s;
     box(i%2?0x9f2e33:0x611724,x,1.21,-.285,.117,2.461,.126,0,(i%2?1:-1)*.53)
   }
   box(blue,s*1.439,.58,-2.01,.15,4.134,3.85);
   const slope=Math.atan2(.142,.244);
   for(let j=0;j<2;j++){
     const dip=j?.61:0,angle=j?slope:0,len=j?2.827:1.037,run=j?-2.31:-.573;
     box(edge,s*1.331,.479-dip,run,.067,1.099,len, -angle);
     for(const y of [.074,.798,.933])box(y<.9?oak:brass,s*1.285,y-(j?.708:0),run,.045,.037,len,-angle);
     rail(s*1.197,1.02-(j?.708:0),run,len,angle)
   }
   peg(brass,s*1.197,.502,-1.091,.064,1.03);
   part(cap,brass,s*1.197,1.015,-1.091,.112,.112,.112);
   peg(0x321f20,s*1.197,.035,-1.091,.16,.07);
   for(let i=1;i<10;i+=2){
     peg(bronze,s*1.197,.449-i*.142,-1.103-i*.244,.033,1.09);
     peg(brass,s*1.197,.056-i*.142,-1.103-i*.244,.076,.106)
   }
   box(edge,s*1.267,.13,-3.615,.21,3.1,.277);
   for(let i=0;i<4;i++)box(i===2?brass:blue,s*(1.143+.067*i),.004,-3.438,.04,2.85,.135);
   globe(s*1.104,1.007,-3.391,.255);
   peg(bronze,s*1.104,.847,-3.391,.17,.104);
   for(const y of [.941,1.068])peg(0x321f20,s*1.104,y,-3.391,.239,.009);
   // The paired hollow leaves swing out towards the street. Their
   // thresholds and panes use the measurements of the street entrance.
   box(blue,s*1.209,.824,-3.61,.18,1.58,.19);
 }
 const pair=[];
 // Keep the static rail separate from the two moving leaves.
 mount(frame);
 for(const s of [-1,1]){
   const centre=clubDoor(s,(x,y,z,w,h,d,c)=>box(c,x,y-1.42,-z,w,h,d),bronze,wine);
   const panel=mount(frame,s*pivot,-.005,-3.662);
   const pane=new T.Mesh(new T.PlaneGeometry(.96,1.718),new T.MeshBasicMaterial({color:0x75a4be,transparent:true,side:T.DoubleSide,opacity:.12,depthWrite:false}));
   pane.position.set(centre,.246,-.038);panel.add(pane);
   pair.push({panel,s})
 }
 box(edge,0,2.457,0,1.464,.117,.445);
 box(bronze,0,.008,-.03,1.174,.016,.286);
 for(let k=0;k<6;k++)box(edge,0,.018,-.146+k*.036,1.156,.005,.009);
 box(0x49332a,0,-.067,-.619,2.731,.121,.941);
 for(let i=-5;i<=5;i++)box(0x673934,i*.241,-.012,-.62,.237,.024,.939);
 box(wine,0,.005,-.63,1.57,.012,.917);
 for(let j=0;j<10;j++){
   const y=-(j+1)*.142,z=-1.212-j*.244;
   box(edge,0,y-.078,z,2.721,.156,.246);
   box(0x68312a,0,y-.014,z+.009,2.697,.034,.254);
   box(wine,0,y+.01,z,1.57,.022,.245);
   for(const s of [-1,1]){
     box(0xd18844,s*.741,y+.022,z,.015,.006,.242);
     box(bronze,s*.705,y+.022,z,.005,.006,.242)
   }
   box(bronze,0,y+.016,z-.119,2.534,.034,.028);
   strip(0xffbf70,0,y+.024,z-.126,2.29,.017,.008);
   for(let i=0;i<3;i++)box(edge,0,y+.023,z-.092+i*.013,1.516,.003,.006)
 }
 box(edge,0,-1.49,-3.686,2.78,.136,.322);
 box(0x827673,0,-1.53,-5.05,8,.171,2.47);
 for(let i=-4;i<=4;i++)box(0x2b292c,i*.785,-1.444,-5.05,.007,.004,2.36);
 box(blue,0,2.616,-2.02,2.94,.216,4.08);
 box(edge,0,2.06,-3.786,2.868,1.3,.272);
 for(let j=0;j<4;j++)box(edge,0,2.583-.29*j,-1.022-j*.85,2.83,.122,.165);
 box(edge,0,1.462,-3.674,2.882,.213,.358);
 box(0x462224,0,1.319,-3.568,2.549,.082,.174);
 box(bronze,0,1.285,-3.477,2.472,.03,.026);
 for(let i=-16;i<=16;i++){
   const a=i*PI/34;
   box(bronze,1.238*sin(a),.725+.607*cos(a),-3.442,.135,.048,.071,0,0,-Math.atan2(.607*sin(a),1.238*cos(a)))
 }
 // Pendant lamp and cage. The sconce above the window draws an arc
 // across the rail as the player steps under the arch.
 peg(edge,.39,2.595,-.55,.17,.058);
 globe(.39,2.483,-.55,.228);
 for(let i=0;i<6;i++)peg(bronze,.39+.117*sin(i*PI/3),2.486,-.55+.117*cos(i*PI/3),.008,.217);
 peg(edge,.39,2.391,-.55,.197,.019);
 mount(frame);

 // Deep raised panels, a sprung lever and the strike plate catch the
 // amber light at different points in the swing.
 box(oak,-.577,1.203,0,1.15,2.406,.057);
 for(const y of [.54,1.703]){
   box(edge,-.575,y,.035,.913,.861,.021);
   box(0x894230,-.575,y,.051,.879,.832,.017);
   box(edge,-.575,y,.06,.832,.789,.018);
   box(0x733c29,-.575,y,.068,.796,.747,.012)
 }
 for(const y of [1.558,1.846])box(brass,-.575,y,.078,.908,.011,.009);
 box(bronze,-1.008,1.083,.049,.119,.303,.024);
 for(const y of [.963,1.202])disc(edge,-1.008,y,.064,.014,.008);
 for(const y of [.178,1.17,2.186])peg(brass,0,y,0,.048,.169);
 disc(brass,-1.008,1.125,.083,.067,.092);
 mount(leaf);
 side(brass,.095,0,0,.038,.21);
 round(bronze,.21,0,-.014,.04,.043,.061);
 return {pair,lever:mount(leaf,-1.008,1.125,.13)}
}

export function backstairs(T,frame,leaf,grain,fromStreet){
 const open={value:0},{lever,pair}=stairs(T,frame,leaf,finish(T,grain,open));
 seafront(T,frame,fromStreet);
 const facing=new T.Quaternion(),aim=new T.Euler(0,PI,0,'YXZ'),point=new T.Vector3();
 let previous=0;
 function walk(phase,eye,toward,camera,api){
   open.value=ease((phase-.04)/.37);
   lever.rotation.z=-.31*(ease(phase/.1)-ease((phase-.13)/.13));
   leaf.rotation.y=-1.51*open.value;
   for(const {panel,s} of pair)panel.rotation.y=-s*swing*ease((phase-.38)/.39);
   const advance=max(0,phase-.23)/.77;
   // First clear the handles, then take three steps down towards the street.
   const distance=advance*advance*(2.48-1.48*advance)*2.861;
   const lift=ease((phase-.12)/.39),stride=max(0,(distance-1.09)/.244);
   const dip=ease(stride/5.48);
   const align=ease(phase/.39);
   point.set(.085*lift,1.601-stride*.142+.018*sin(PI*stride)*api.motion.amount,-distance);
   point.applyMatrix4(frame.matrixWorld);
   camera.position.lerpVectors(eye,point,align);
   aim.x=-.06-.391*ease((phase-.035)/.537)+.291*dip;
   aim.y=PI+.028*lift;
   camera.quaternion.slerpQuaternions(toward,facing.setFromEuler(aim),ease(phase/.43));
   for(const mark of [.473,.67,.818,.956])if(phase>=mark&&previous<mark)api.foley('wood',.73,mark===.67||mark===.956?.16:-.16);
   if(previous<.42&&phase>=.42)api.foley('passing',.62,.18);
   previous=phase
 }
 return {walk}
}
