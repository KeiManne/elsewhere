import {streetView} from './streetView.js';
import {clubDoor,pivot,swing} from './clubDoor.js';
import {droidKit} from './linerDroids.js';
import {streetPlate} from './streetPlate.js';
import {glossGLSL} from './roomLight.js';
import streets from './portGlass.webp';

const {PI,cos,sin,max,min}=Math;
const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

// White on this mask exposes the brass through the enamel.
function engraving(T){
 const plate=document.createElement('canvas');plate.width=1152;plate.height=288;
 const g=plate.getContext('2d');
 g.fillStyle='#000';g.fillRect(0,0,1152,288);
 g.fillStyle=g.strokeStyle='#fff';
 g.textAlign='center';g.textBaseline='middle';
 g.font='bold 132px Georgia, "Times New Roman", serif';
 g.fillText('DOWNSTAIRS',576,156,949);
 for(const [inset,width] of [[19,4],[29,1.8]]){
   g.lineWidth=width;g.beginPath();
   for(const [x,y] of [[inset,63],[63,inset],[1152-63,inset],[1152-inset,63],
     [1152-inset,225],[1152-63,288-inset],[63,288-inset],[inset,225]])g.lineTo(x,y);
   g.closePath();g.stroke()
 }
 for(const y of [58,230]){
   g.fillRect(406,y-1,141,2);g.fillRect(605,y-1,141,2);
   g.save();g.translate(576,y);g.rotate(PI/4);g.fillRect(-7,-7,14,14);g.restore()
 }
 const mask=new T.CanvasTexture(plate);mask.anisotropy=4;
 return mask
}

// In landing coordinates the +Z side of the hinge faces the band.
function finish(T,{plate,loaded},open){
 return new T.ShaderMaterial({
   vertexColors:true,uniforms:{grain:{value:plate},ready:loaded,open,letters:{value:engraving(T)}},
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
   fragmentShader:glossGLSL+`
     varying vec3 p,n,albedo,cut;
     varying float alloy;
     uniform sampler2D grain,letters;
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
       base=albedo*(1.+grainValue*mix(1.18,.26,alloy));
       // The enamel face of the plaque is the only blue piece.
       bool enamel=albedo.b>albedo.r*3.;
       if(enamel){
         vec2 uv=(cut.xy+vec2(.575,-1.708))/vec2(.703,.17575)+.5;
         float reveal=texture2D(letters,uv).r;
         base=mix(vec3(.009,.038,.036),vec3(1.,.76,.388),reveal)*(.93+.15*grainValue);
       }
       float gloss=mix(29.,130.,alloy);
       float flight=clamp((-p.z-1.09)*.582,0.,1.42);
       float high=max(0.,p.y+flight);
       float porch=1.-smoothstep(-.2,.08,p.z);
       float lightwell=porch+(1.-porch)*open;
       float side=abs(p.x);
       float jamb=smoothstep(.0,.12,abs(.575-side)+abs(p.z)*.45);
       float corner=smoothstep(.0,.15,min(abs(1.365-side),high));
       vec3 c=base*(vec3(.145,.079,.058)+vec3(.091,.118,.187)*porch)*(.59+.41*corner);
       // The warm room reaches through the hinge.
       c+=lamp(vec3(-.87,2.31,2.10),vec3(2.9,1.58,.83),gloss)*mix(1.,open,porch);
       c+=lamp(vec3(.39,2.62,-.55),vec3(2.28,1.21,.47),gloss)*lightwell;
       float glass=pow(1.-max(0.,dot(V,N)),4.);
       vec3 spill=vec3(.49,.69,.94)*(base*(.3+.7*max(0.,dot(N,vec3(.33,.49,-.8))))+.11*alloy*glass);
       c+=spill*(.25+smoothstep(.0,3.9,-p.z))*lightwell;
       c+=lamp(vec3(sign(p.x)*1.11,1.02,-3.37),vec3(1.39,.58,.24),gloss)*lightwell;
       float beam=smoothstep(.2,.31,p.x+.41*p.z+1.39)*smoothstep(-.5,.17,high-p.z*.41);
       c+=vec3(.94,.63,.39)*base*beam*lightwell*max(0.,dot(N,vec3(-.27,.57,-.81)));
       c*=.62+.38*jamb;
       if(alloy>.5){
         vec3 R=reflect(-V,N);
         vec3 world=vec3(-4.014-p.x,p.y,3.71-p.z);
         vec3 ray=vec3(-R.x,R.y,-R.z);
         // The face around the keyhole is still brushed. Years of fingers
         // have polished the neck and the two ends of the lever.
         float grip=1.-smoothstep(.02,.041,length(cut.yz));
         vec2 scuff=vec2(cut.y*1.2,cut.x+cut.z);
         float fine=(texture2D(grain,scuff*vec2(16.,2.1)).r-.5)*ready;
         float patina=clamp(.49+.86*grainValue+.58*fine-.44*grip,.0,1.);
         vec3 reflected=roomReflection(world,ray,.26+.27*patina);
         // Three warm paper lanterns face the curved brass, with a narrow
         // band of cold sky reflected from the pane behind the handle.
         vec3 delta=vec3(-.84,2.59,3.)-p;
         float glint=pow(max(0.,dot(R,normalize(delta))),86.)
                    +pow(max(0.,dot(R,normalize(delta+vec3(1.2,.2,1.6)))),148.)
                    +pow(max(0.,dot(R,normalize(vec3(.39,2.49,-.55)-p))),81.)*lightwell;
         float sill=exp(-abs(R.y-.19)*5.)*(.2+.8*max(0.,-R.z));
         vec3 brass=mix(base,vec3(1.,.711,.32),.39+.34*glass);
         float exposure=smoothstep(-.01,.08,p.z)*(1.-open);
         if(enamel)brass=mix(vec3(.015,.035,.034),base,.82);
         c=c*(.36+.31*patina)+brass*(.041+glint*(enamel?.41:3.9))
              +mix(base,vec3(1.),.4)*sill*vec3(.16,.265,.402)
              +brass*reflected*(enamel?.41:2.35-1.46*patina)*exposure;
         float boss=length(cut.xy+vec2(1.008,-1.125));
         float rim=length(cut.xy+vec2(1.008,-1.012));
         float hollow=exp(-abs(boss-.042)*106.)+.87*exp(-abs(rim-.024)*117.);
         c*=1.-.543*hollow*(1.-smoothstep(.074,.094,abs(cut.z)));
       }else if(p.z>-.16&&cut.z<0.){
         vec2 delta=abs(cut.xy+vec2(.575,-1.701))-vec2(.372,.099);
         vec2 knob=abs(cut.xy+vec2(1.008,-1.072))-vec2(.061,.166);
         c*=.42+.58*smoothstep(0.,.017,min(length(max(delta,0.)),length(max(knob,0.))));
       }
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

// Reproject the panorama from the kerb outside Chiefs. The pavement is
// close enough that translating the eye must move it faster than the pier.
function seafront(T,frame,fromStreet){
 const outside=fromStreet?.((renderer,city)=>streetView(T,renderer,city,9.19,1.31));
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
 material.userData.finish='listeningRoom';
 const {box,round,disc,peg,part,mount}=droidKit(T,null,material);
 const brass=0xf3ab45,bronze=0xad6836,oak=0x672e23,edge=0x361a1a,wine=0x85202d;
 const pair=[];
 for(const s of [-1,1]){
   const centre=clubDoor(s,(x,y,z,w,h,d,c)=>box(c,x,y-1.42,-z,w,h,d),bronze,wine);
   const panel=mount(frame,s*pivot,-.005,-3.662);
   const pane=new T.Mesh(new T.PlaneGeometry(.96,1.718),new T.MeshBasicMaterial({color:0x75a4be,transparent:true,side:T.DoubleSide,opacity:.12,depthWrite:false}));
   pane.position.set(centre,.246,-.038);panel.add(pane);
   pair.push({panel,s})
 }
 // Deep raised panels, a sprung lever and the strike plate catch the
 // amber light at different points in the swing.
 box(oak,-.577,1.203,0,1.15,2.406,.057);
 for(const y of [.54,1.703]){
   box(edge,-.575,y,.035,.913,.861,.021);
   box(0x894230,-.575,y,.051,.879,.832,.017);
   box(edge,-.575,y,.06,.832,.789,.018);
   box(0x733c29,-.575,y,.068,.796,.747,.012)
 }
 function screw(x,y,z,angle){
   disc(edge,x,y,z,.018,.004);
   disc(brass,x,y,z+.002,.014,.004);
   box(0x1d1513,x,y,z+.0045,.012,.0027,.0018,0,0,angle)
 }
 round(bronze,-.575,1.708,.08,.741,.207,.022);
 round(brass,-.575,1.708,.09,.722,.188,.012);
 box(0x0a3043,-.575,1.708,.097,.703,.17575,.005);
 for(const s of [-1,1])for(const t of [-1,1])screw(-.575+s*.334,1.708+t*.071,.1,.71*s-.21*t);
 round(bronze,-1.008,1.075,.042,.126,.335,.035);
 round(brass,-1.008,1.075,.059,.104,.309,.014);
 round(bronze,-1.008,1.075,.066,.085,.287,.006);
 for(const y of [.953,1.198])screw(-1.008,y,.069,y===.953?.71:-.36);
 for(const y of [.178,1.17,2.186]){
   peg(bronze,0,y,0,.042,.169);
   for(const shift of [-.055,0,.055])peg(brass,0,y+shift,0,.048,.049);
   peg(brass,0,y+.092,0,.035,.016)
 }
 // Mortise, bolt and escutcheon. The lever alone rotates.
 box(bronze,-1.154,1.071,0,.007,.251,.043);
 round(brass,-1.164,1.125,0,.025,.033,.029);
 disc(brass,-1.008,1.012,.071,.049,.011);
 disc(0x251819,-1.008,1.021,.078,.013,.005);
 box(0x251819,-1.008,1.008,.078,.008,.026,.005);
 for(const [z,d,h] of [[.074,.083,.012],[.085,.071,.013],[.095,.054,.008],[.112,.04,.027],[.127,.05,.009]])
   disc(brass,-1.008,1.125,z,d,h);
 mount(leaf);
 round(brass,.012,0,0,.056,.043,.046);
 function turned(col,profile){
   const rim=new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),36);
   part(rim,col,0,0,0,1,1,1,0,0,-PI/2)
 }
 turned(brass,[[.03,.014],[.043,.017],[.048,.022],[.051,.022],[.052,.018],[.055,.018],
   [.057,.022],[.06,.022],[.062,.019],[.063,.014]]);
 turned(0x422220,[[.059,.017],[.067,.019],[.075,.019],[.09,.018],[.142,.017],[.169,.019],[.188,.019]]);
 turned(brass,[[.18,.019],[.182,.022],[.186,.022],[.188,.018],[.19,.018],[.192,.022],
   [.196,.022],[.199,.019],[.203,.017],[.208,.015],[.211,.009],[.212,0]]);
 return {pair,lever:mount(leaf,-1.008,1.125,.148)}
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
