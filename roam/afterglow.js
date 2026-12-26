import {grasp} from './grasp.js';
import {reliefMap} from './relief.js';
import skin from './surfaces/palm.webp';
import {slot,tapeZ,top} from './counterRoom.js';

import {receiptKey} from './encounters.js';
const {max,min,sin,cos,PI}=Math;
const smooth=x=>(x=max(0,min(1,x)),x*x*(3-2*x));
const length=.224,width=.108;
export const slide=.409;

// The clerk writes in a broad, upright blue pen. Leave the line about
// the dent clear of the thumb when Keith turns the slip around.
function annotation(c){
 c.save();c.translate(39,565);c.rotate(-.041);
 c.lineJoin=c.lineCap='round';
 function stroke(d,width=4.6){
   const path=new Path2D(d);
   c.strokeStyle='#49579556';c.lineWidth=width+1.9;c.stroke(path);
   c.strokeStyle='#233880';c.lineWidth=width;c.stroke(path)
 }
 // You can't claim
 stroke('M0 4 Q7 24 13 25 L28 2 M13 25 L11 43 M36 21 C20 17 19 47 32 43 C45 40 42 19 34 20 M48 21 C45 54 60 46 65 21 Q62 44 68 42');
 stroke('M99 24 C80 9 74 54 99 39 M121 22 C109 11 94 47 111 43 Q119 40 122 21 Q119 46 126 42 M133 21 L132 42 C144 5 150 26 149 42 M160 7 L157 16 M177 11 C171 35 171 52 186 39 M166 25 L187 22');
 stroke('M218 26 C198 9 194 53 217 41 M228 8 Q223 44 230 43 M253 24 C235 10 230 53 246 41 Q252 37 254 20 Q252 47 258 43 M265 23 Q263 39 266 43 M267 12 l1 -2 M274 23 L274 43 Q288 4 288 42 Q303 6 302 43');
 // the dent, Keith.
 stroke('M9 62 Q-1 108 16 93 M1 76 L19 74 M26 57 L22 96 Q41 54 39 96 M48 86 C70 79 56 65 48 81 Q41 104 64 92');
 stroke('M94 77 C81 64 69 100 84 97 Q94 94 98 57 Q92 93 99 96 M106 87 C128 78 113 68 107 81 Q98 105 124 93 M132 76 L131 96 C143 55 149 82 148 96 M163 65 Q154 106 173 94 M153 79 L175 76 M183 94 L178 106');
 stroke('M206 61 L202 99 M229 61 L204 83 Q217 84 232 98 M234 87 C258 79 240 65 235 81 Q226 105 252 94 M260 77 L258 96 M261 65 l.8 -1 M277 65 Q267 105 284 95 M266 79 L287 76 M294 62 L291 98 Q307 59 307 96 M317 96 l1 -1');
 stroke('M76 107 Q118 101 165 106',2.6);
 c.restore()
}

// The slip in the inventory and the paper under his hand are one print.
export function printCopy(copy){
 const paper=document.createElement('canvas');
 paper.width=384;paper.height=800;
 const c=paper.getContext('2d');
 c.fillStyle='#fff6da';c.fillRect(0,0,384,800);
 c.fillStyle='#34252a';c.textAlign='center';
 c.font='italic bold 55px Georgia';c.fillText('Afterglow',192,79);
 c.font='bold 16px monospace';c.fillText('M A R T    •    G T A   5 . 5',192,113);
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
 if(copy===3)annotation(c);
 else{
   c.textAlign='center';c.font='bold 20px monospace';c.fillText('NO RETURNS',192,600);
   c.font='18px monospace';c.fillText('ESPECIALLY THIS ONE',192,636)
 }
 for(let i=0;i<97;i++)c.fillRect(48+3*i,689,i%7===0?4:1+Number(sin(i*4.153)>0),42);
 c.textAlign='center';c.font='15px monospace';c.fillText('0818  0000  000'+copy,192,757);
 return paper
}

export function complexion(T,map,clerk){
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
export function paperHand(T,room,fanned=false){
 const hand=new T.Group();
 const map=reliefMap(T,room,skin);
 const g=grasp(T,[80,-25,-68],2.14,.063,[
   [[-27,fanned?9:11,-25],[-.89,-.401,.21],[-8,73,-72]],
   [[-48,fanned?-5.7:-7,-24],[-.95,.27,.21],[-21,-52,-43]],
   [[-43,-14,-2],[-.94,.266,.16],[-13,-69,-32]],
   [[-21,-20,13],[-.851,.33,.27],[12,-79,-9]],
   [[1,-27,21],[-.72,.5,.35],[36,-80,7]]
 ]);
 const mat=complexion(T,map,false);
 hand.add(new T.Mesh(g,mat));
 const cuff=new T.Mesh(new T.LatheGeometry([[.001,.001],[.029,.001],[.035,-.005],[.039,-.004],[.041,0],[.042,.007],[.042,.012],[.039,.014],
  [.041,.039],[.048,.043],[.05,.049],[.046,.056],[.063,.168],[.074,.31],[.081,fanned?1.16:.54]].map(v=>new T.Vector2(...v)),32),new T.MeshStandardMaterial({color:0x232029,roughness:.81}));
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
 const paper=new T.Group(),hand=paperHand(T,room);room.add(paper);
 paper.add(hand);
 const g=new T.PlaneGeometry(width,length,10,30);
 const {position:p,uv}=g.attributes;
 const shadow=new T.Vector3(40,40,0),thumb={value:0};
 const ink=new T.CanvasTexture(printCopy(2));ink.anisotropy=4;ink.colorSpace=T.SRGBColorSpace;ink.userData.keepCanvas=true;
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
   if(copy!==previous){
     const old=ink.image;ink.image=printCopy(copy);ink.needsUpdate=true;previous=copy;
     if(old?.tagName==='CANVAS')old.width=old.height=0
   }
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
