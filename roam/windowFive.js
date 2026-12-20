import {cityHero} from './cityHero.js';
import {grip} from './cityGags.js';
import {neon} from './timesLight.js';
import {resting,travel,advance} from './ticketPair.js';
import {bill} from './boxOffice.js';

const {PI,sin,cos,min,max,atan2,exp}=Math;
export const clerk='Vera';
const skin=0xd39275,hair=0x813c24,ink=0x171321,brass=0xd5ac62;
const phase=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
function rim(s,a,r=1){
 const x=.043+.033*r*cos(a);
 return [s*x,.113+.021*r*sin(a),-.14+.23*(x-.011)]
}

function uniform({body,head,box,oval,cord}){
 // Thin half-rims. She can look over them to check who wants the tickets.
 for(const s of [-1,1]){
   const hoop=[];
   for(let j=0;j<=18;j++)hoop.push(rim(s,j*PI/9));
   cord(head,0x532c1e,.0024,hoop);
   cord(head,brass,.00186,[[s*.076,.113,-.125],[s*.09,.119,-.102],[s*.107,.13,-.028],[s*.104,.114,.018]]);
   oval(head,brass,s*.076,.114,-.126,.006,.003,.004);
   oval(head,brass,s*.105,.07,-.005,.005,.006,.005);
   oval(head,0xf5d295,s*.105,.057,-.005,.007,.008,.007);
   cord(body,0x59171e,.008,[[s*.055,.605,-.084],[s*.046,.571,-.142],[s*.018,.525,-.158],[0,.514,-.171]])
 }
 cord(head,brass,.0021,[[-.011,.114,-.139],[0,.118,-.147],[.011,.114,-.139]]);
 oval(body,0x93232e,.003,.51,-.17,.026,.023,.018);
 for(const s of [-1,1]){
   cord(body,0xb73732,.011,[[0,.508,-.169],[.046*s,.477,-.188],[.051*s,.423,-.168]]);
   oval(body,0x842127,.048*s,.46,-.177,.019,.054,.01,-.42*s);
 }
 box(body,brass,.098,.42,-.163,.089,.033,.006,.04,-.046,.323);
 box(body,ink,.098,.42,-.167,.079,.025,.005,.04,-.046,.323);
}

// The green shade is just above the left edge of the frame. Its underside
// crosses the reading glasses as Vera looks down from the window.
function glasses(T,head,entrance){
 const g=new T.BufferGeometry(),p=[],uv=[],ids=[];
 for(const s of [-1,1]){
   const k=p.length/3;
   p.push(...rim(s,0,0));uv.push(0,0);
   for(let j=0;j<=18;j++){
     const a=j*PI/9;
     p.push(...rim(s,a));uv.push(s*cos(a),sin(a));
     if(j)ids.push(k,k+j,k+j+1)
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);
 const mat=new T.ShaderMaterial({
   uniforms:{entrance},side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`
     varying vec3 v,n;
     varying vec2 at;
     void main(){
       v=(modelMatrix*vec4(position,1.)).xyz;
       n=mat3(modelMatrix)*vec3(.23*sign(position.x)+.28*uv.x,.17*uv.y,-1.);
       at=uv;
       gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
     }`,
   fragmentShader:`
     uniform vec2 entrance;
     varying vec3 v,n;
     varying vec2 at;
     void main(){
       vec3 ray=reflect(normalize(v-cameraPosition),normalize(n));
       vec3 source=vec3(entrance.x+.374,1.834,entrance.y+.524);
       float lamp=1.-smoothstep(.011,.058,1.-dot(ray,normalize(source-v)));
       float strip=(1.-smoothstep(.015,.063,abs(ray.y-.389)))*smoothstep(.05,.51,-ray.z);
       float edge=smoothstep(.72,1.,dot(at,at));
       vec3 c=mix(vec3(.12,.169,.211),vec3(1.62,.983,.398),lamp)+strip*.92;
       gl_FragColor=vec4(c,.058+.098*edge+.269*lamp+.167*strip);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 mat.forceSinglePass=true;
 const lenses=new T.Mesh(g,mat);lenses.renderOrder=-1;head.add(lenses)
}

// The brass lamp, monitor and light through the front pane. Use the same
// positions for the moving face and shirt without adding point lights to
// all of Times Square.
function underLamp(T,actor,uniforms){
 const seen=new Set();
 actor.root.traverse(mesh=>{
   if(!mesh.isMesh||mesh.material.isMeshBasicMaterial||seen.has(mesh.material))return;
   const m=mesh.material;seen.add(m);
   const previous=m.onBeforeCompile,base=m.customProgramCacheKey();
   m.defines={...m.defines,INTERIOR_PORTRAIT:1};
   m.customProgramCacheKey=()=>base+':theatre';
   m.onBeforeCompile=function(shader,renderer){
     previous.call(this,shader,renderer);
     Object.assign(shader.uniforms,uniforms);
     shader.vertexShader='varying vec3 officeAt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
       officeAt=(modelMatrix*vec4(transformed,1.)).xyz;
       #include <project_vertex>`);
     shader.fragmentShader=neon+'varying vec3 officeAt;uniform vec2 entrance;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
       vec3 delta=vec3(entrance.x,0.,entrance.y)-officeAt;
       vec3 lamp=delta+vec3(.374,1.834,.524);
       vec3 registerLight=delta+vec3(.322,1.298,.249);
       vec3 shadeN=inverseTransformDirection(normal,viewMatrix);
       vec3 viewRay=normalize(cameraPosition-officeAt);
       float bright=max(dot(shadeN,normalize(lamp)),0.)/(.102+dot(lamp,lamp));
       float blue=max(dot(shadeN,normalize(registerLight)),0.)/(.293+dot(registerLight,registerLight));
       float glint=pow(max(0.,dot(normalize(viewRay+normalize(lamp)),shadeN)),39.);
       float edge=pow(max(0.,1.-abs(dot(viewRay,shadeN))),3.);
       float lit=.68+.32*smoothstep(1.14,1.67,officeAt.y);
       vec3 summer=vec3(.49,.284,.144)*bright;
       vec3 spill=splash(officeAt,shadeN)*.48+vec3(.095,.152,.186)*blue;
       outgoingLight=(outgoingLight*.487+diffuseColor.rgb*(summer+spill))*lit;
       outgoingLight+=vec3(.175,.117,.055)*(glint+.72*edge*max(0.,shadeN.z))*.624;
       #include <opaque_fragment>
     `)
   }
 })
}

export function windowFive(T,office,cast,api){
 const actor=cityHero(T,api.reduced,{local:'usher',cast,face:3,hands:true,articulated:true,slim:true,skin,hair,
   style:'bun',iris:0x455a52,fit:'shirt',top:0x214848,jean:0x2e2827,trim:0x95423d,tailor:uniform});
 const {root,body,head}=actor;
 root.position.set(.026,0,-.767);root.rotation.y=PI;root.scale.set(.952,.963,.966);
 office.root.add(root);
 const tag=new T.PlaneGeometry(.081,.027);
 const [x,y,w,h]=bill(945,571,245,91),uv=tag.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,x+w*uv.getX(i),y+h*uv.getY(i));
 const pin=new T.Mesh(tag,new T.MeshBasicMaterial({map:office.uniforms.stock.value,color:0xa77c46}));
 pin.position.set(.096,.42,-.171);pin.rotation.set(-.046,.323+PI,-.04);body.add(pin);
 // The two-link wrist solver uses the rest lengths of the upper arm
 // and forearm. The crowd rig tapers their parent for a slim silhouette.
 for(const limb of actor.limbs)limb.arm.scale.setScalar(1);
 underLamp(T,actor,office.uniforms);
 glasses(T,head,office.uniforms.entrance);
 const hold=grip(T,actor);
 const palm=s=>new T.Quaternion().setFromEuler(new T.Euler(PI/2,0,s*PI/2,'ZXY'));
 const left=palm(-1),right=palm(1);
 let watch=0,turn=0,bend=0,breath=0;
 function pose(dt,time,p,print,sweep,duck,eye){
   const dx=p.x-office.root.position.x,dz=office.root.position.z-p.z;
   root.position.y=-.928*duck;
   root.visible=dz>-.67&&dz<24&&Math.abs(dx)<22&&p.y<3&&duck<1;
   if(!root.visible)return;
   const talk=api.spokenTime(clerk),speaking=api.speaker===clerk;
   const t=api.reduced?0:time;
   actor.update(dt,t,0,0,0);
   const attention=max(0,1-(dx*dx+dz*dz)/13);
   const printing=phase((print+.19)*4)*(1-phase((print-2.154)*2.7));
   const slide=phase((print-1.443)/.421)*(1-phase((print-2.342)/.39));
   const across=advance(sweep);
   const shift=1-exp(-dt*8.7);
   watch+=((speaking?1:attention)-watch)*shift;
   const visitor=eye||p;
   const face=-atan2(visitor.x-office.root.position.x+.026,max(1,office.root.position.z-visitor.z+.71));
   turn+=(min(.76,max(-.76,face))-turn)*(eye?1-exp(-dt*14):shift);
   bend+=(max(printing,slide)-bend)*shift;
   breath+=(api.mouth(clerk)-breath)*shift;
   const up=watch*(1-bend);
   const tap=.5+.5*sin(t*5.61);
   body.rotation.x-=.072+.108*(1-up)+.17*slide+.294*duck;
   body.rotation.y=.084*(1-up)-.13*bend+.178*turn*up;
   body.position.z-=.04*printing+.061*slide;
   head.rotation.x+=.069-.471*(1-up)+.028*sin(t*1.921)+.116*breath-.087*bend;
   head.rotation.y=.28*(1-up)+.82*turn*up-.811*bend*(1-across*slide)+.026*sin(t*2.1);
   head.rotation.z+=.065*(1-up)+.03*breath;
   head.express(dt,api.spokenLine,talk,api.mouth(clerk),.23+.43*up+.18*breath,.7*turn,.19+.26*up);
   const poke=printing*(1-phase((print-.21)/.37)+phase((print-1.06)/.28)*(1-phase((print-1.44)/.19)));
   const register=.225-.076*tap;
   hold(1,register,1.145+.004*tap-.012*poke,-.151-.037*poke,1,right);
   const reach=.147+.016*printing+(resting*(1-across)-.183)*slide;
   const middle=.061*sin(PI*phase((print-1.31)/.54));
   const forward=.241+(.368+travel(min(sweep,.441)))*slide;
   hold(-1,-reach,1.151+middle-.037*slide,-forward/.966,1,left);
   actor.limbs[0].fingers.rotation.z=.464-.149*slide;
   actor.limbs[1].fingers.rotation.z=-.445-.113*poke;
   office.uniforms.deskHand.value.set(.026+.952*reach,forward-.659,.094+middle-.063*slide,.026-.952*register)
 }
 return {pose,actor}
}
