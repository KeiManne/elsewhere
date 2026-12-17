import {grasp} from './grasp.js';
import {reliefMap} from './relief.js';
import skin from './surfaces/palm.webp';
import {slot,tapeZ,top} from './counterRoom.js';

import {receiptKey} from './encounters.js';
const {max,min,sin,cos,PI}=Math;
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
const length=.224,width=.108;
export const slide=.409;

// The slip in the inventory and the paper under his hand are one print.
export function printCopy(copy){
 const paper=document.createElement('canvas');
 paper.width=384;paper.height=800;
 const c=paper.getContext('2d');
 c.fillStyle='#fff6da';c.fillRect(0,0,384,800);
 c.fillStyle='#34252a';c.textAlign='center';
 c.font='italic bold 55px Georgia';c.fillText('Afterglow',192,79);
 c.font='bold 16px monospace';c.fillText('M A R T    •    P O R T   N A M I',192,113);
 c.font='18px monospace';c.fillText('18 Ocean Drive',192,146);
 const line=y=>c.fillRect(23,y,338,2);
 function pair(x,y,pos){
   c.textAlign='left';c.fillText(x,25,pos);
   c.textAlign='right';c.fillText(y,359,pos)
 }
 line(174);
 c.font='bold 22px monospace';pair('TILL  02','COPY  0'+copy,210);
 line(233);
 c.textAlign='center';c.font='bold 32px monospace';c.fillText(copy===3?'TAX INVOICE':'DELIVERY',192,291);
 c.font='bold 22px monospace';pair('1  PINK COOLER','0.00',351);pair('   TO B. ORLOV','',387);
 c.font='bold 19px monospace';pair('   CONTENTS','DIDN’T LOOK',429);
 line(469);c.font='bold 26px monospace';pair('TOTAL','$0.00',513);line(540);
 if(copy===3){
   c.save();c.translate(190,607);c.rotate(-.062);
   c.textAlign='center';c.fillStyle='#323c87';c.font='italic bold 32px Georgia';
   c.fillText('You can’t claim',0,-2);c.fillText('the dent, Keith.',0,37);
   c.restore()
 }else{
   c.textAlign='center';c.font='bold 20px monospace';c.fillText('NO RETURNS',192,600);
   c.font='18px monospace';c.fillText('ESPECIALLY THIS ONE',192,636)
 }
 for(let i=0;i<97;i++)c.fillRect(48+3*i,689,i%7===0?4:1+Number(sin(i*4.153)>0),42);
 c.textAlign='center';c.font='15px monospace';c.fillText('0818  0000  000'+copy,192,757);
 return paper
}

function complexion(T,map,clerk){
 return new T.ShaderMaterial({uniforms:{skin:{value:map.plate},loaded:map.loaded,clerk:{value:Number(clerk)}},
   vertexShader:`
     attribute vec3 finish;
     varying vec2 st;varying vec3 N,V;
     void main(){
       st=finish.xy;
       N=normalize(normalMatrix*normal);
       vec4 p=modelViewMatrix*vec4(position,1.);
       V=-p.xyz;
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`
     varying vec2 st;varying vec3 N,V;
     uniform sampler2D skin;uniform float loaded,clerk;
     void main(){
       vec4 s=texture2D(skin,st);
       float tone=(s.r-.49)*loaded;
       float nail=smoothstep(.815,.831,st.y)*smoothstep(.45,.5,st.x);
       vec3 n=normalize(N+vec3(s.gb-.502,0.)*loaded*.156);
       vec3 bulb=normalize(vec3(-.441,.772,.45));
       float up=dot(n,bulb);
       float glint=pow(max(0.,dot(n,normalize(normalize(V)+bulb))),42.);
       vec3 tint=mix(mix(vec3(.286,.124,.077),vec3(.323,.126,.06),clerk),vec3(.462,.195,.147),nail)*(.924+.96*tone);
       vec3 light=vec3(.48,.455,.52)+vec3(1.052,.823,.566)*max(0.,up);
       gl_FragColor=vec4((tint*light+glint*(.067+nail*.112))*mix(1.,s.a,loaded*.739),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`});
}

// The open wrist lives beyond the near edge. The thumb sits on the
// top sheet, with the first two fingers supporting it from underneath.
function collect(T,room){
 const hand=new T.Group();
 const map=reliefMap(T,room,skin);
 const g=grasp(T,[80,-25,-68],2.14,.063,[
   [[-27,11,-25],[-.89,-.401,.21],[-8,73,-72]],
   [[-48,-7,-24],[-.95,.27,.21],[-21,-52,-43]],
   [[-43,-14,-2],[-.94,.266,.16],[-13,-69,-32]],
   [[-21,-20,13],[-.851,.33,.27],[12,-79,-9]],
   [[1,-27,21],[-.72,.5,.35],[36,-80,7]]
 ]);
 const mat=complexion(T,map,false);
 hand.add(new T.Mesh(g,mat));
 const cuff=new T.Mesh(new T.LatheGeometry([[.001,.001],[.029,.001],[.035,-.005],[.039,-.004],[.041,0],[.042,.007],[.042,.012],[.039,.014],
  [.041,.039],[.048,.043],[.05,.049],[.046,.056],[.063,.168],[.074,.31],[.081,.54]].map(v=>new T.Vector2(...v)),32),new T.MeshStandardMaterial({color:0x232029,roughness:.81}));
 cuff.position.set(.089,-.028,-.074);
 cuff.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(1,-.44,-.38).normalize());
 hand.add(cuff);
 return hand
}

// Use the voice clock so a slow fetch can't finish the action in silence.
// The third time he lets go a little late on "third receipt".
export function paperBeat(time,copy){
 const delay=copy===3?.52:0;
 const feed=smooth((time-.18)/.526);
 const push=smooth((time-.865-delay)/.612);
 const take=time-delay-1.634;
 const lift=smooth(take/.437);
 const pocket=smooth((take-(copy===3?1.588:.526))/.418);
 const inspect=smooth((time-delay-.258)/.6)*(1-smooth((time-(copy===3?3.524:2.125))/.52));
 return {delay,feed,push,lift,pocket,take,inspect}
}

export function receipt(T,room,api,till){
 const paper=new T.Group(),hand=collect(T,room);room.add(paper);
 paper.add(hand);
 const g=new T.PlaneGeometry(width,length,10,30);
 const {position:p,uv}=g.attributes;
 const shadow=new T.Vector3(40,40,0),thumb={value:0};
 const ink=new T.CanvasTexture(printCopy(2));ink.anisotropy=4;ink.colorSpace=T.SRGBColorSpace;
 const print=new T.MeshBasicMaterial({map:ink,side:T.DoubleSide});
 print.onBeforeCompile=shader=>{
   shader.uniforms.finger={value:shadow};shader.uniforms.thumb=thumb;
   shader.fragmentShader='uniform vec3 finger;uniform float thumb;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 pt=(vMapUv-finger.xy)*vec2(.108,.224);
     vec2 hand=pt*vec2(17.,14.);
     float shade=.48*exp(-dot(hand,hand));
     // Project the four pads along the reach. The centre pair take
     // the load and leave the darkest shadows at the curl of the paper.
     for(int i=0;i<4;i++){
       float j=float(i)-1.5;
       vec2 a=pt-vec2(.025*j,-.017-.007*j+.008*j*j);
       vec2 b=vec2(.013,.037);
       a=(a-b*clamp(dot(a,b)/dot(b,b),0.,1.))/.014;
       shade=max(shade,exp(-dot(a,a)));
     }
     vec2 grip=(vMapUv-vec2(.789,.032))*vec2(6.2,10.3);
     shade=max(shade*finger.z,thumb*exp(-dot(grip,grip)));
     float curl=.69+.24*smoothstep(.0,.36,vMapUv.y)+.12*sin(vMapUv.y*8.);
     diffuseColor.rgb*=curl*(1.-shade*.67);
   `)
 };
 const slip=new T.Mesh(g,print);slip.frustumCulled=false;paper.add(slip);
 paper.visible=false;
 let previous=2,saved=false,printing=false;
 function clear(){
   paper.visible=false;till.tape.set(40,40,40);printing=saved=false
 }
 function show({feed,push,lift,pocket,take},copy){
   if(copy!==previous){ink.image=printCopy(copy);ink.needsUpdate=true;previous=copy}
   if(feed>0&&!printing){printing=true;api.foley('receipt')}
   // Commit at the pinch, never on a request or on a camera cut.
   if(take>=0&&!saved){
     api.storage.setItem(receiptKey,String(copy));saved=true;api.foley('receipt',.52)
   }
   const fixed=api.reduced||api.motion?.amount===0;
   const pick=fixed?0:lift;
   if(api.reduced){feed=1;push=1;pocket=take>=0?1:0}
   const reach=fixed?0:smooth((take+.46)/.445);
   hand.visible=reach>.001;
   hand.position.set(.414*(1-reach),-.16*(1-reach),-.061*(1-reach));
   const tip=slot+length*feed+slide*push;
   paper.visible=feed>.002&&pocket<1;
   paper.position.set(tip+.119*pick+.206*pocket,top+.003+.168*pick-.386*pocket,tapeZ-.054*pick);
   paper.rotation.set(.041*pick,.083*pick,-.804*pick+.534*pocket,'YXZ');
   for(let i=0;i<p.count;i++){
     const u=uv.getX(i)-.5,v=Math.floor(i/11)/30;
     const q=(1-v)*feed;
     const torn=v===0||v===1?.0013*(i%2):0;
     const roll=.015*Math.exp(-96*(slide*push+length*(feed-q)));
     const flex=pick*smooth((q-.16)/.58)*(.012*q*q+.018*sin(q*PI)*sin(take*6.1));
     p.setXYZ(i,-length*q+torn,roll+flex+u*u*.003,-width*u);
     uv.setY(i,q)
   }
   uv.needsUpdate=p.needsUpdate=true;
   till.tape.set(tip-.5*length,top+.003+pick,tapeZ);
   shadow.set(.5-(till.palm.z-tapeZ)/width,(tip-till.palm.x)/length,
     (1-smooth((till.palm.y-top-.009)/.079))*(1-lift));
   thumb.value=reach;
 }
 return {clear,show}
}

// With the forearm resting across the bench the weight is on the two
// long finger pads. The ring finger and little finger trail behind.
export function palmOnCounter(T,room,wrist){
 const map=reliefMap(T,room,skin,true);
 const clerkPalm=grasp(T,[0,0,0],0,0,[
   [[-17,79,-84],[-.49,.325,-.81],[11,101,-47]],
   [[-24,39,-162],[-.289,-.023,-.96],[53,44,-101]],
   [[-24,12,-174],[-.294,-.021,-.95],[54,15,-105]],
   [[-22,-18,-157],[-.29,.047,-.96],[38,-23,-111]],
   [[-15,-44,-135],[-.31,.23,-.93],[26,-50,-90]]
 ]);
 const palm=new T.Mesh(clerkPalm.rotateX(-PI/2),complexion(T,map,true));
 for(const part of wrist.children)part.visible=false;
 wrist.add(palm);
 return map.load
}
