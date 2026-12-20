import {paperHand} from './afterglow.js';
import {stock,issue,sillTop} from './boxOffice.js';

const {PI,max,min,sin,cos,tan}=Math;
const smooth=t=>(t=max(0,min(1,t)),t*t*(3-2*t));
const width=.176,length=.067;
const slot=.468;
const fell=.194;
export const resting=issue.x-.118;
export const advance=sweep=>smooth(sweep*4.2);
export const travel=sweep=>issue.z+(slot-issue.z)*sweep;

// Each sheet travels its own length past the blade. Once cut, both
// edges follow the same falling arc, with the leading edge still bent.
function ticket(T,uniforms,night){
 const g=new T.PlaneGeometry(width,length,21,12);
 const {position:p,uv}=g.attributes;
 const [x,y,w,h]=stock(night);
 const dye=new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{stock:uniforms.stock,printed:uniforms.printed,
     ink:{value:new T.Vector4(x,y,w,h)},grip:{value:0},under:{value:0}},
   vertexShader:`
     varying vec2 t;
     void main(){
       t=uv;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
   fragmentShader:`
     uniform sampler2D stock;
     uniform vec4 ink;
     uniform float printed,grip,under;
     varying vec2 t;
     void main(){
       // Perforations and die-cut corners travel with the paper.
       vec2 side=min(t,1.-t)*vec2(.176,.067);
       if(length(max(vec2(.003)-side,0.))>.003)discard;
       float slit=abs(t.x-.7656);
       if(slit<.00149&&fract(t.y*37.)<.52)discard;
       vec3 card=mix(vec3(.85,.797,.645),texture2D(stock,t*ink.zw+ink.xy).rgb,printed);
       float fleck=fract(52.982*fract(dot(t*vec2(1601.,563.),vec2(.06711,.00584))));
       vec2 offset=(t-vec2(.854,.565))*vec2(7.,4.4);
       float touch=exp(-dot(offset,offset));
       float shade=1.-.43*grip*touch-under*.31*smoothstep(.747,.91,t.x);
       float edge=smoothstep(0.,.0016,side.y)*smoothstep(0.,.0016,side.x);
       float shine=.89+.07*cos(t.x*9.-t.y*3.)+.12*t.y+.11*(fleck-.5);
       vec3 color=mix(vec3(.614,.513,.396),card*card,gl_FrontFacing?1.:.09);
       gl_FragColor=vec4(color*vec3(1.17,1.022,.927)*shade*shine*(.85+.15*edge),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const card=new T.Mesh(g,dye);
 card.frustumCulled=false;card.visible=false;
 let was='';
 function print(age,fan,grip){
   card.visible=age>0;
   if(!card.visible)return;
   const feed=smooth(age/.26),flight=min(1,max(0,(age-.26)/fell));
   const curve=feed*(1-flight);
   const skip=(1-smooth((age-.47)/.12))*smooth((age-.454)/.028);
   const key=curve||skip||fan>0&&fan<1||grip>0&&grip<1?'':fan===1?'held':'flat';
   dye.uniforms.grip.value=grip;
   dye.uniforms.under.value=night?0:fan;
   if(key&&key===was)return;
   was=key;
   for(let i=0;i<p.count;i++){
     const u=uv.getX(i),v=uv.getY(i),span=(u-.5)*width;
     const z=(.5-v)*length;
     const bend=(.0037*sin(PI*u)+.0058*(.5-u)*v)*grip;
     const lip=.00147*(.5+.5*cos(2*PI*v))*(1-grip);
     const arc=(.006*.92-.022*(1-v)**2)*curve;
     // Curl just enough for the fingers to slip under the stubs.
     p.setXYZ(i,span,bend+lip+arc+.005*skip,z)
   }
   p.needsUpdate=true
 }
 return {card,print}
}

export function ticketPair(T,scene,office){
 const {root,uniforms}=office;
 const bundle=new T.Group(),hand=paperHand(T,scene,true);
 root.add(bundle);
 const cards=[ticket(T,uniforms,0),ticket(T,uniforms,1)];
 for(const {card} of cards)bundle.add(card);
 hand.rotation.y=-1.047;bundle.add(hand);
 const read=new T.Vector3(),facing=new T.Quaternion(),ground=new T.Quaternion();
 const world=new T.Quaternion().copy(root.quaternion).invert();
 const paper=uniforms.paperAt.value;
 function hide(){
   bundle.visible=false;paper.set(2,0,0,0)
 }
 hide();
 function show(camera,first,second,sweep,reach,lift,fan,pocket,t){
   bundle.visible=true;
   const front=travel(sweep),across=resting*(1-advance(sweep));
   bundle.position.set(across,sillTop+.002,front);
   bundle.quaternion.copy(ground);
   if(lift>0){
     // Keep physical size fixed. The elbow moves further away in a
     // narrow viewport so both dates remain visible in portrait.
     const height=tan(camera.fov*PI/360);
     const depth=max(.186,.158/height,.129/(height*camera.aspect));
     const breath=t*.013;
     const y=(camera.aspect<1?-.112:-.073)*height*depth;
     read.set(-.01+.002*sin(breath)+pocket*.103,y+.003*sin(1.64*breath)-pocket*.46,-depth-.036*pocket);
     read.applyQuaternion(camera.quaternion).add(camera.position).sub(root.position).applyQuaternion(world);
     facing.setFromEuler(new T.Euler(PI/2-.178-.528*pocket,.054+.015*sin(breath),.037+.02*cos(2.1*breath),'YXZ'));
     facing.premultiply(camera.quaternion).premultiply(world);
     bundle.position.lerp(read,lift);bundle.position.y+=.096*sin(lift*PI);
     bundle.quaternion.slerp(facing,lift)
   }
   const pinch=smooth((reach-.6)/.4);
   hand.visible=reach>0;
   hand.position.set(.062+.145*(1-reach),.00033*(1-lift)-.113*(1-reach),.054+.391*(1-reach)-.022*lift);
   const rotation=PI/2*(1-advance(sweep));
   uniforms.ticketAxis.value.set(cos(rotation),sin(rotation));
   for(let j=0;j<2;j++){
     const {card,print}=cards[j];
     const age=j?second:first;
     print(age,fan,pinch);
     if(!card.visible)continue;
     const fall=min(1,max(0,(age-.26)/fell));
     const angle=fan*(j?.118:-.246)+(.026-.073*j)*fall*(1-fan);
     const raw=(1-fall)*(issue.x-resting-length*.5)+(1-smooth(age/.26))*length;
     card.rotation.y=angle-rotation;
     card.position.set(.062*(1-cos(angle))-.012*sin(angle)+.0024*j+raw-.008*(1-j)*fan,
       (issue.y-sillTop)*(1-fall*fall)+.0016*j,
       .012*(1-cos(angle))+.062*sin(angle)+.002*j-.045*(1-j)*fan);
   }
   paper.set(across,front,smooth((first-.22)/.215)*(1-smooth(lift/.43)),reach*(1-lift))
 }
 return {hide,show}
}
