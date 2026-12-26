import {counterRoom,decals} from './counterRoom.js';
import {finish,varyings,vertexShader} from './clubParts.js';
import {streetPlate} from './streetPlate.js';
import lighting from './surfaces/checkout.webp';
import {origin} from './martFront.js';
import {shopDoor} from './footpath.js';

// Printed once per shop, including the bitmap for the vacuum fluorescent
// display. Switching the readout doesn't upload a new texture.
function stationery(T){
 const art=document.createElement('canvas');art.width=art.height=512;
 const c=art.getContext('2d');
 c.textBaseline='middle';c.textAlign='center';
 const label=(name,bg,fg,type,line,y=0)=>{
   const [x,t,w,h]=decals[name];
   c.fillStyle=bg;c.fillRect(x,t,w,h);c.fillStyle=fg;c.font=type;
   c.fillText(line,x+.5*w,t+.5*h+y,w*.943)
 };
 for(const [name,line] of [['cash','       8.00'],['open','   NO SALE'],['copy','       0.00']]){
   label(name,'#041911','#82fecd','bold 60px monospace',line,4);
   const [x,y,w,h]=decals[name];c.fillStyle='#7ce3af';c.font='bold 12px sans-serif';
   c.fillText(name==='open'?'OPEN':'TOTAL',x+33,y+19);
   c.fillStyle='#031d133b';
   for(let j=1;j<h;j+=3)c.fillRect(x,y+j,w,1)
 }
 label('name','#761511','#fff1bd','italic 900 64px Georgia','Afterglow');
 label('badge','#262023','#dfcfb7','bold 25px sans-serif','GTA 5.5    420');
 label('price','#fce994','#881c12','900 59px sans-serif','2 for $3',13);
 c.font='bold 19px sans-serif';c.fillText('PEPPERMINTS',378,377);
 label('tin','#2d584c','#ffe5a6','italic bold 45px Georgia','Mint',-6);
 label('cup','#25423d','#ffebae','italic bold 54px Georgia','Afterglow',-5);
 for(const name of ['tin','cup']){
   const [x,y,w,h]=decals[name];
   c.font='bold 15px sans-serif';c.fillText(name==='tin'?'EXTRA STRONG':'OCEAN DRIVE',x+w/2,y+h/2+28);
   for(const v of [.08,.12,.86,.9])c.fillRect(x,y+h*v,w,2)
 }
 label('code','#cab99f','#2c262a','bold 21px monospace','PROPERTY OF AG MART');
 const keys=[
   'C FEED PLU QTY NO TAX % OFF REF SET',
   'DEL 7 8 9 X 01 02 03 RM VOID',
   'SUB 4 5 6 + 04 05 06 CK RC',
   'TOT 1 2 3 - 07 08 09 DR CR',
   'CA 0 00 . = 10 11 12 MR M+'
 ];
 const [x,y,w,h]=decals.keys;
 for(let row=0;row<5;row++){
   const a=keys[row].split(' ');
   for(let i=0;i<10;i++){
     c.fillStyle=i===0||i>7?'#fff0c4':'#2e262a';
     c.font='bold 17px sans-serif';c.fillText(a[i],x+w*(i+.5)/10,y+h*(row+.5)/5,w*.079)
   }
 }
 const map=new T.CanvasTexture(art);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 return map
}

const fragmentShader=varyings+`
 uniform sampler2D detail,lettering;
 uniform float ready,readout;
 uniform vec2 corner;
 uniform vec3 palm,tape;
 float contact(vec3 other,vec2 scale){
   vec2 diff=(p.xz-other.xz)/scale;
   return exp(-dot(diff,diff)-max(0.,other.y-p.y)*12.);
 }
 void main(){
   vec3 light=bounce.x<0.?irradiance(chart):bounce;
   vec3 N=normalize(n);
   if(lit<.5)light=vec3(.53,.51,.49)+vec3(.724,.58,.49)*max(0.,dot(N,vec3(-.31,.85,.45)));
   vec3 eye=vec3(cameraPosition.z-corner.y,cameraPosition.y,corner.x-cameraPosition.x);
   vec3 V=normalize(eye-p);
   vec2 st=abs(N.y)>.62?p.xz:vec2(abs(N.x)>.62?p.z:p.x,p.y);
   vec3 brushed=(texture2D(detail,st*vec2(1.74,2.29)).rgb-.5)*ready;
   vec3 grain=(texture2D(detail,st*7.84).rgb-.5)*ready;
   bool metal=mat==`+finish.steel+`.||mat==`+finish.brass+`.;
   bool hard=mat==`+finish.bar+`.;
   bool decal=mat==`+finish.print+`.;
   bool led=mat==`+finish.screen+`.;
   vec4 label=texture2D(lettering,paper-vec2(0.,led?readout*76./512.:0.));
   // Ink sits directly on the keycaps, preserving the gaps and shadows.
   if(decal&&label.a<.34)discard;
   vec3 base=decal?label.rgb:pigment;
   float wear=hard?.66:metal?.41:.21;
   vec3 scratch=(brushed+.45*grain)*wear;
   N=normalize(N+vec3(scratch.g,scratch.b,scratch.b-scratch.g)*.31);
   vec3 R=reflect(-V,N);
   float fres=pow(1.-clamp(dot(N,V),0.,1.),4.);
   // Wide shopfront split by two stiles, the high bar and the valance.
   vec2 glass=p.xy+R.xy*(4.86-p.z)/max(.015,R.z);
   float pane=smoothstep(.01,.24,R.z)*smoothstep(.28,.68,glass.y)*(1.-smoothstep(2.,2.38,glass.y));
   pane*=smoothstep(.008,.14,abs(glass.y-1.536))*smoothstep(.028,.176,abs(abs(glass.x)-3.88));
   vec3 env=mix(vec3(.45,.319,.16),vec3(1.2,1.59,1.83),smoothstep(1.19,1.69,glass.y))*pane;
   vec2 ceiling=p.xz+R.xz*(3.34-p.y)/max(.03,R.y);
   float tube=(1.-smoothstep(.046,.188,abs(ceiling.x+3.17)))*smoothstep(.09,.34,R.y);
   env+=vec3(1.24,1.26,1.19)*tube;
   float cover=0.;
   if(hard||metal||mat==`+finish.paint+`.){
     cover=.67*contact(palm,vec2(.127,.077));
     if(hard)cover+=.43*contact(tape,vec2(.146,.048));
   }
   vec3 colour=base*max(light,vec3(.058))*(1.+scratch.r);
   colour+=env*(metal?.29+.17*fres:(hard?.047:.016)+.208*fres)*(metal?sqrt(base):vec3(1.));
   colour*=1.-min(.89,cover);
   if(led)colour=label.rgb*vec3(1.68,2.67,2.37)+env*.036;
   gl_FragColor=vec4(colour,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;

export function register(T,room,enamel){
 const lit={value:0},atlas=new T.Texture();
 atlas.generateMipmaps=false;atlas.minFilter=atlas.magFilter=T.LinearFilter;
 const readout={value:0},palm=new T.Vector3(40,40,40),tape=palm.clone();
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{
   lit,atlas:{value:atlas},detail:{value:enamel.plate},ready:enamel.loaded,
   lettering:{value:stationery(T)},readout,palm:{value:palm},tape:{value:tape},
   corner:{value:new T.Vector2(origin,shopDoor.z)}
 }});
 const [{g}]=counterRoom(T).pieces;
 const base=new T.Mesh(g,material);base.name='Afterglow checkout';room.add(base);
 let requested=false;
 function light(){
   if(!requested){
     requested=true;atlas.userData.exact=true;streetPlate(T,lighting,atlas,()=>{lit.value=1})
   }
 }
 return {light,readout,palm,tape}
}
