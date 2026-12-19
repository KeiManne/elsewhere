import {plumes,danceStep} from './revue.js';
import {tempo} from './music/volga.js';
import {cityHero} from './cityHero.js';
import {scenery} from './boardwalk.js';

const {PI,cos,sin,abs,min,max,pow}=Math,turn=PI*2;
const dark=0x190f20,oak=0x53212a,gold=0xd69d51,cream=0xffe5ad,
 scarlet=0xc91f35,velvet=0x681629,felt=0x166056,pine=0x102e30;
const clamp=x=>min(1,max(0,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const pockets=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];

export const wheelPeriod=8.2;
export const croupier={x:-6.083,z:.451};
const pocket=game=>(game*11+7)%pockets.length;
export function spinResult(round,call,again=false){
 const n=pockets[pocket(round)];
 const colour=!n?'green':red.has(n)?'red':'black';
 const won=colour===call;
 const reply=!n?'Zero. Boris likes to come out for this one.':
   !won?'Keep the napkin. It’s the only thing here on the house.':
   again?'How many people are you having over?':
   colour==='red'?'Red. One cocktail napkin for you.':'Black. One cocktail napkin for you.';
 return {number:n,colour,won,reply}
}

// Bottle shoulders follow the amber strip above each bay. A single
// instanced draw carries all six shelves, including foil, corks and labels.
function cellar(T,room){
 const outline=[[0,0],[.793,.005],[.884,.009],[.994,.052],[1,.087],[1,.344],[.964,.49],[.914,.569],[.776,.624],[.482,.676],[.342,.726],[.331,.901],[.383,.914],[.382,.978],[.318,1],[0,1]];
 const shell=new T.LatheGeometry(outline.map(([x,y])=>new T.Vector2(x,y)),14);
 const finish=new T.ShaderMaterial({
   vertexShader:`
     varying vec3 tint,normalV,eye;
     varying float level;
     void main(){
       vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
       normalV=normalize(normalMatrix*(mat3(instanceMatrix)*vec3(normal.x,normal.y*.024,normal.z)));
       tint=instanceColor;
       eye=-v.xyz;level=position.y;
       gl_Position=projectionMatrix*v;
     }`,
   fragmentShader:`
     varying vec3 tint,normalV,eye;
     varying float level;
     void main(){
       vec3 n=normalize(normalV),v=normalize(eye);
       float top=smoothstep(.69,.785,level),shine=abs(dot(v,n));
       float label=smoothstep(.135,.154,level)-smoothstep(.39,.414,level);
       float ink=step(.51,fract(level*70.))*step(.228,level)*step(level,.315);
       vec3 stock=mix(tint,vec3(.953,.527,.171),top*.69);
       stock=mix(stock,vec3(.884,.621,.367)*(.73-.49*ink),label);
       vec3 colour=stock*(.17+shine*.26+.53*max(n.y,0.));
       float narrow=abs(reflect(-v,n).x-.226);
       float rim=1.-smoothstep(.011,.033+min(.62,fwidth(narrow)),narrow);
       colour+=vec3(1.51,.862,.412)*(.27*rim+.089*pow(1.-min(1.,shine),3.))*(1.-label);
       colour+=tint*.83*pow(1.-level,6.);
       gl_FragColor=vec4(colour,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const rack=new T.InstancedMesh(shell,finish,156),m=new T.Matrix4(),dye=new T.Color();
 let n=0;
 for(const s of [-1,1])for(let j=0;j<3;j++){
   for(let k=0;k<26;k++){
     if((k+7*j+9*s)%13===0)continue;
     const z=-2.485+k*.232+.037*sin(3*k+j);
     const h=.349+.067*cos(k*(j+.48)+4),r=.057+.014*cos(k+2.95*j);
     m.makeScale(r,h,r).setPosition(s*(6.624+.124*sin(k*1.56+j)),1.763+.647*j,z);
     rack.setMatrixAt(n,m);
     rack.setColorAt(n++,dye.setHex([0x194538,0xa44c15,0x6a2524,0x86542e,0x102528][(k+2*j)%5]))
   }
 }
 rack.count=n;room.add(rack)
}
export function* salon(T,room,reduced,shadeAt,cast){
 const wood=new T.MeshStandardMaterial({roughness:.58}),light=new T.MeshBasicMaterial({toneMapped:false});
 const staticProps=scenery(T,room,wood),warm=scenery(T,room,light);
 const {box,rod,dot}=staticProps;
 const matte=new T.MeshStandardMaterial({roughness:.48,metalness:.17});
 const sphere=new T.SphereGeometry(1,16,10),cylinder=new T.CylinderGeometry(1,1,1,40);
 const metal=new T.TorusGeometry(1,.028,6,48),clusters=new Map();
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 // One batch per repeated shape for the curved trim and upholstery.
 const d=new T.Object3D(),color=new T.Color();
 function instance(shape,x,y,z,w,h,l,c,rx=0,ry=0,rz=0){
   d.position.set(x,y,z);d.rotation.set(rx,ry,rz,'YXZ');d.scale.set(w,h,l);d.updateMatrix();
   if(!clusters.has(shape))clusters.set(shape,[]);
   clusters.get(shape).push([d.matrix.clone(),c])
 }
 function round(x,y,z,r,h,c){instance(cylinder,x,y,z,r,h,r,c)}
 function hoop(x,y,z,r,c){instance(metal,x,y,z,r,r,r,c,PI/2)}
 function oval(x,y,z,a,b,e,c,rz=0){instance(sphere,x,y,z,a,b,e,c,0,0,rz)}
 function point(x,y,z,tone,power,r){
   const p=new T.PointLight(tone,power,r);p.position.set(x,y,z);room.add(p);return p
 }
 function glass(x,y,z){
   round(x,y+.013,z,.061,.015,gold);
   round(x,y+.072,z,.055,.102,0x933910);
   hoop(x,y+.132,z,.061,cream);
   box(x-.017,y+.124,z+.018,.031,.037,.036,0xffb657,.24,.46);
   box(x+.015,y+.11,z-.02,.034,.041,.033,0xfce7c3,-.22,.68)
 }
 function bundle(x,y,z,a=0,flat=false){
   const h=flat?.005:.047;
   box(x,y+h*.5,z,.198,h,.094,0x9daa7a,0,a);
   box(x,y+h+.0005,z,.183,.002,.079,0x466048,0,a);
   box(x,y+h+.001,z,.146,.002,.068,0x83996f,0,a);
   if(!flat){
     box(x,y+h*.5+.002,z,.047,h+.007,.096,0xe5cd9a,0,a);
     box(x,y+h+.007,z,.019,.003,.095,0xb76736,0,a)
   }
   for(const s of [-1,1])box(x+s*.073*cos(a),y+h+.003,z-s*.073*sin(a),.016,.003,.021,cream,0,a)
 }
 function notes(x,y,z,width,depth,tiers){
   for(let i=0;i<width;i++)for(let j=0;j<depth;j++){
     const n=tiers-(i*3+j*7)%min(4,tiers);
     for(let k=0;k<n;k++)bundle(x+(i-width*.5)*.209+.009*sin(4*k+i),y+k*.055,z+j*.11,.064*sin(i+j+12*k))
   }
 }
 function bag(x,y,z,scale){
   oval(x,y+.194*scale,z,.527*scale,.252*scale,.277*scale,0x2c2529);
   for(const s of [-1,1]){
     oval(x+.25*s*scale,y+.273*scale,z,.046*scale,.237*scale,.266*scale,0x5b3a2f);
     for(let i=0;i<8;i++){
       const a=i*PI/8,b=a+PI/8;
       rod(x+.272*scale*cos(a),y+(.366+.264*sin(a))*scale,z+.168*s*scale,x+.272*scale*cos(b),y+(.366+.264*sin(b))*scale,z+.168*s*scale,.039*scale,0x724635)
     }
   }
   oval(x,y+.395*scale,z,.43*scale,.052*scale,.172*scale,dark);
   notes(x+.088,y+.401*scale,z-.044,3,2,3)
 }
 // A carry case on a low stand. Cash, paper bands, receipts and loose change.
 function cashDesk(x,z){
   for(const s of [-1,1])for(const u of [-1,1])box(x+.543*s,.242,z+.281*u,.063,.484,.062,gold);
   box(x,.512,z,1.439,.124,.841,oak);
   box(x,.58,z,1.362,.047,.765,gold);
   box(x,.642,z,1.351,.11,.746,dark);
   box(x,.706,z,1.256,.04,.679,velvet);
   box(x,1.023,z-.427,1.363,.752,.104,dark,0,0,-.221);
   box(x,1.031,z-.366,1.266,.653,.044,velvet,0,0,-.221);
   for(const s of [-1,1])box(x+.46*s,.657,z+.378,.136,.092,.029,gold);
   notes(x+.087,.733,z-.272,5,5,4);
   bag(x+.714,.015,z+.719,1.1);bag(x-.388,.01,z+.913,.95);
   shadeAt(x+.027,z+.323,2.811,2.138)
 }
 cashDesk(-3.553,2.535);
 bag(2.971,.007,-2.279,1.04);
 bag(-2.861,.018,-2.061,1.061);
 notes(-.912,1.145,-3.069,4,3,4);
 notes(1.475,1.147,-3.208,3,3,3);
 notes(-1.985,1.151,-2.444,2,2,4);
 for(let j=0;j<6;j++)bundle(-.733+j*.074,1.173+.003*j,-2.463+.09*cos(5*j),.52*j,true);
 glass(.125,1.17,-2.981);glass(2.157,1.147,-2.291);
 // Dark stone tray and a small scattering of chalk-white dust on the blotter.
 box(-.007,1.177,-2.412,.488,.033,.291,0x2c1d28,0,-.076);
 oval(-.064,1.198,-2.429,.118,.033,.065,0xfffcf1);
 for(let k=1;k<53;k++){
   const r=.142*pow(k/53,.58),a=k*9.71;
   dot(-.028+r*cos(a),1.194+.021*(1-r/.152),-2.422+r*.656*sin(a),.004+.01*(1-r/.16),0xfffcf2)
 }
 // Padded rail, brass cup holders and real stacks of chips on the baize.
 const tx=-4.171,tz=.224,wx=tx-.673;
 box(tx,.132,tz,2.687,.201,1.453,dark);
 box(tx,.474,tz,2.373,.641,1.326,oak);
 box(tx,.757,tz,3.233,.229,1.743,gold);
 box(tx,.875,tz,3.284,.168,1.797,dark);
 box(tx,.954,tz,3.053,.061,1.577,felt);
 for(const s of [-1,1]){
   box(tx,.994,tz+s*.841,3.324,.133,.143,oak);
   box(tx+1.58*s,.994,tz,.148,.133,1.765,oak);
   for(const u of [-1,1])round(tx+s*1.271,1.061,tz+.844*u,.074,.022,gold)
 }
 const top=.986;
 for(let i=0;i<12;i++)for(let j=0;j<3;j++){
   const c=red.has(3*i+j+1)?scarlet:dark;
   const x=tx+.076+i*.119,z=tz-.167+j*.167;
   box(x,top,z,.112,.011,.159,c)
 }
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=270;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#fff0bc';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 41px Georgia';
 for(let i=0;i<12;i++)for(let j=0;j<3;j++)ctx.fillText(3*i+j+1,32+64*i,47+90*j);
 const numbers=new T.CanvasTexture(canvas);numbers.colorSpace=T.SRGBColorSpace;numbers.anisotropy=4;
 const grid=new T.Mesh(new T.PlaneGeometry(.119*12,.167*3),new T.MeshBasicMaterial({map:numbers,alphaTest:.36,toneMapped:false}));
 grid.rotation.x=-PI/2;grid.position.set(tx+.7305,top+.007,tz);room.add(grid);
 for(const sign of [-1,1])for(const n of [1,2])box(tx+.738,top,tz+.295*n*sign,1.51,.007,.013,cream);
 function chips(x,y,z,n,c){
   for(let j=0;j<n;j++){
     round(x,y+.013+j*.021,z,.051,.018,c);
     for(const s of [-1,1])box(x,y+.013+j*.021,z+.05*s,.019,.013,.007,cream)
   }
   round(x,y+n*.021+.007,z,.031,.007,cream)
 }
 for(let j=0;j<11;j++)chips(tx+.006+j*.085,top+.005,tz+.56+.069*sin(j*4.3),3+j%7,[scarlet,pine,0xffdc75,0x3768c1][j%4]);
 for(let j=0;j<6;j++)chips(tx+.381+j*.159,top+.01,tz-.497,6-j%4,j%2?gold:cream);
 for(const s of [-1,1]){
   box(tx+1.221,top+.004,tz+s*.443,.252,.011,.248,cream,0,PI/4);
   box(tx+1.221,top+.012,tz+s*.443,.235,.01,.231,s===1?dark:scarlet,0,PI/4)
 }
 glass(tx+.111,1.001,tz-.475);glass(tx-.991,1.017,tz+.618);
 round(wx,1.046,tz,.677,.137,oak);round(wx,1.119,tz,.626,.038,dark);
 hoop(wx,1.147,tz,.643,gold);hoop(wx,1.126,tz,.606,gold);
 const spin=group(room,wx,1.153,tz),wheel=scenery(T,spin,wood);
 for(let j=0;j<37;j++){
   const a=j*turn/37,r=.448;
   wheel.box(r*sin(a),0,r*cos(a),.075,.061,.169,!j?felt:red.has(pockets[j])?scarlet:dark,0,a);
   wheel.box(.523*sin(a+.085),.036,.523*cos(a+.085),.009,.043,.14,gold,0,a+.085);
   wheel.box(.487*sin(a),.036,.487*cos(a),.028,.006,.018,cream,0,a)
 }
 for(const a of [0,PI/2])wheel.box(0,.217,0,.406,.037,.036,gold,0,a);
 wheel.finish();
 round(wx,1.159,tz,.351,.089,oak);hoop(wx,1.204,tz,.329,gold);
 round(wx,1.286,tz,.063,.232,gold);oval(wx,1.398,tz,.069,.083,.069,cream);
 const ball=group(room),ivory=scenery(T,ball,light);ivory.dot(0,0,0,.033,cream);ivory.finish();
 // The croupier writes the last result on a bar napkin. It stays on the
 // rail after the ball is swept up, including the next time Keith visits.
 const paper=document.createElement('canvas');paper.width=384;paper.height=288;
 const stamp=paper.getContext('2d'),linen=new T.CanvasTexture(paper);
 linen.colorSpace=T.SRGBColorSpace;linen.anisotropy=4;
 const napkin=new T.Mesh(new T.PlaneGeometry(.446,.335),new T.MeshBasicMaterial({map:linen,toneMapped:false}));
 napkin.rotation.set(-PI*.5,0,.169);room.add(napkin);
 let written='',slide=1,greet=0,at=0;
 const bets=group(room),stack=scenery(T,bets,wood);
 for(let j=0;j<4;j++)stack.box(0,.012+j*.02,0,.076,.018,.076,j%2?gold:cream,0,j*1.97);
 stack.finish();shadeAt(tx,tz,4.213,3.061);
 cellar(T,room);
 for(const s of [-1,1]){
   const x=s*6.743;
   for(let j=0;j<3;j++){
     const y=1.72+.647*j;
     box(x,y,.49,.89,.084,6.514,oak);
     warm.box(x-s*.415,y-.04,.49,.056,.026,6.522,0xffbb65);
     box(x-s*.441,y-.005,.49,.034,.037,6.531,gold);
     for(let k=-2;k<3;k++)rod(x-s*.314,y+.078,.49+k*1.45,x-s*.314,y+.211,.49+k*1.45,.014,gold);
     rod(x-s*.314,y+.194,-2.72,x-s*.314,y+.194,3.68,.012,gold)
   }
 }
 // A raised stage with a ribbed, peacock-shaped shell over the dancers.
 const sx=4.588,sz=-.151,r=1.827;
 round(sx,.139,sz,r,.278,dark);round(sx,.284,sz,r+.017,.061,gold);
 round(sx,.332,sz,r-.032,.056,velvet);hoop(sx,.361,sz,r-.099,cream);
 shadeAt(sx,sz,4.813,4.481);
 for(let j=0;j<58;j++){
   const a=j*turn/58;
   warm.dot(sx+r*sin(a),.183,sz+r*cos(a),.042,0xffc85c)
 }
 for(let j=-16;j<=16;j++){
   const a=j*.071-.614,x=sx+r*sin(a+PI),z=sz+r*cos(a+PI);
   const h=2.081+1.757*cos(j*.075)**2+.121*cos(j*1.63);
   box(x,.3+h/2,z,.141,h,.148,j%2?0x79132c:0x541328,0,a);
   box(x+.068*sin(a),.33+h/2,z+.068*cos(a),.028,h,.031,gold,0,a);
   warm.dot(x,h+.332,z,.041,cream)
 }
 const performers=[],guests=[];
 const cloth=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,metalness:.27,roughness:.31});
 function actor(x,y,z,yaw,skin,hair,top,trim,style,stage=false){
   const deals=style==='bun'&&!stage;
   const face=guests.length+performers.length;
   const a=cityHero(T,reduced,{cast,face,local:stage?'dancer':'floor',skin,hair,top,jean:stage?0x45202d:0x242036,trim,style,fit:stage?'tank':deals?'shirt':'suit',slim:stage||deals,shades:!stage&&z<0});
   a.root.scale.set(stage||deals?.92:1.05,stage?1.018:1,1);
   a.root.rotation.y=yaw;a.root.position.set(x,y,z);room.add(a.root);
   return a
 }
 function boss(x,z,yaw,skin,hair,top,style,seated=false){
   const a=actor(x,seated?.121:.014,z,yaw,skin,hair,top,gold,style);
   const belt=scenery(T,a.body,wood);
   // A sealed leather holster, fixed to the belt as part of the costume.
   belt.box(-.204,.01,-.008,.086,.088,.244,0x3d221e);
   belt.box(-.227,-.044,-.098,.097,.243,.146,0x211b24,.17,0,-.17);
   belt.box(-.243,.037,-.101,.089,.072,.16,0x5a3326,.16);
   belt.dot(-.295,.027,-.113,.016,gold);
   belt.box(-.214,.115,-.08,.077,.109,.07,0x17121e,.13,0,-.37);
   belt.finish();
   if(seated){
     const chair=group(room,x,0,z);chair.rotation.y=yaw;
     const seat=scenery(T,chair,wood);
     seat.box(0,.471,0,.629,.181,.625,velvet);
     seat.box(0,.763,.32,.643,.812,.165,velvet);
     for(const s of [-1,1])for(const u of [-1,1])seat.box(.238*s,.236,.232*u,.055,.472,.056,gold);
     seat.finish()
   }
   guests.push({a,seated});shadeAt(x,z,1.173,.899);
   return a
 }
 yield;
 boss(-3.445,-1.036,PI-.232,0xa25538,0x21171d,0xdfcdb3,'wave',true);
 boss(-4.776,-1.144,PI+.173,0xd99466,0x715442,0x402937,'crop',true);
 boss(croupier.x,croupier.z,-PI*.5,0x9c6243,0x211719,0xf0d8b0,'bun');
 yield;
 boss(-3.739,1.532,.057,0xb86648,0x241526,0x21514f,'wave',true);
 boss(2.606,-3.255,PI*.85,0xad583d,0x191522,0x242236,'wave');
 boss(-3.046,-3.408,PI*1.18,0xd59460,0x80808a,0x332233,'crop');
 // Feathered headdresses and gold pleats are attached to the same
 // articulated skeleton as the people on the street.
 for(const s of [-1,1]){
   yield;
   const x=sx+s*.712,z=sz+s*.298,base=PI-.472;
   const tint=s<0?0x891b36:0x075b59;
   const a=actor(x,.366,z,base,s<0?0xd88d65:0x8c452d,s<0?0x311121:0x1b1020,tint,gold,s<0?'bun':'bob',true);
   const fanSide=a.limbs.find(l=>l.s===-s);
   const fan=group(fanSide.elbow,0,-.364,-.027);
   plumes(T,fan,cloth,s>0?0x25afac:0xe44153,gold,true);
   const feathers=plumes(T,a.head,cloth,s>0?0x36bfc5:0xea5267,gold,false);
   const crest=scenery(T,a.head,wood),dress=scenery(T,a.body,wood);
   for(let j=-4;j<=4;j++){
     const q=j*.19;
     crest.dot(.117*sin(q),.218+.038*cos(q),-.129+.055*q*q,.012,cream)
   }
   crest.finish();
   for(let i=0;i<24;i++){
     const q=i*turn/24;
     dress.dot(.176*sin(q),.073,.149*cos(q),.029,gold);
     dress.dot(.34*sin(q),-.305,.313*cos(q),.013,gold)
   }
   const pleats=new T.LatheGeometry([[.333,-.307],[.342,-.293],[.266,-.091],[.185,.044],[.174,.067]].map(([x,y])=>new T.Vector2(x,y)),96);
   const position=pleats.attributes.position,colors=[],silk=new T.Color(tint);
   for(let i=0;i<position.count;i++){
     const q=i%5,h=Math.floor(i/5)*PI*.5,f=sin(h+q*.13),scale=1+(.08-.012*q)*f;
     position.setXYZ(i,position.getX(i)*scale,position.getY(i)+.009*f,position.getZ(i)*scale*.92);
     const dye=q?silk:color.setHex(gold);
     const fade=.79+.24*f;
     colors.push(dye.r*fade,dye.g*fade,dye.b*fade)
   }
   pleats.computeVertexNormals();pleats.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const skirt=new T.Mesh(pleats,cloth);a.body.add(skirt);
   for(let i=-3;i<=3;i++)dress.dot(.046*i,.406+.013*i*i,-.173+.008*i*i,.015,cream);
   dress.finish();
   const marks=a.feet.map(()=>shadeAt(x,z,.721,.574));
   performers.push({s,a,x,z,fan,marks,skirt,feathers})
 }
 yield;
 // Pools of light and suspended dust make the coloured beams visible.
 const beamGeo=new T.CylinderGeometry(.083,1.112,4.28,24,1,true);
 const beams=[];
 for(const s of [-1,1]){
   const mat=new T.ShaderMaterial({
     uniforms:{hue:{value:new T.Color(s<0?0xff9f69:0xabbcff)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
     vertexShader:'varying vec2 coords; void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:'varying vec2 coords;uniform vec3 hue; void main(){float h=clamp(coords.y,0.,1.);float k=.028*sqrt(h)+.079*h*h*h*h;gl_FragColor=vec4(hue,k);}'
   });
   const beam=new T.Mesh(beamGeo,mat);
   beam.position.set(sx+s*.844,2.529,sz+.139);room.add(beam);beams.push(beam);
   round(sx+s*.844,4.873,sz+.139,.21,.457,dark);
   warm.dot(sx+s*.844,4.634,sz+.139,.139,cream)
 }
 point(sx-.941,3.13,sz+.81,0xffb47b,9.2,5.11);
 point(sx+.755,3.07,sz+.87,0x91c2ff,7.15,4.739);
 point(tx,2.53,tz,0xfbb950,7.473,4.45);
 point(-1.83,1.531,-2.64,0x47ffad,1.193,1.816);
 // The brass chandelier leaves the view of Boris clear from the lift.
 for(const [x,z,y,r] of [[-4.537,-.184,3.418,.914],[0,-.776,4.393,1.587]]){
   for(const s of [-1,1])rod(x+s*.516,5.27,z,x+s*.516,y,z,.035,gold);
   round(x,y,z,r,.157,oak);hoop(x,y-.066,z,r,gold);
   for(let i=0;i<36;i++){
     const a=turn*i/36,h=.087+.161*abs(cos(5*a));
     box(x+r*sin(a),y-.069,z+r*cos(a),.078,h,.05,gold,0,a);
     warm.dot(x+r*sin(a),y-.079-h*.5,z+r*cos(a),.042,cream)
   }
 }
 const motes=new Float32Array(3*162);
 for(let i=0;i<motes.length;i+=3){motes[i]=sx+sin(8.793*i)*1.631;motes[i+1]=2.473+1.875*cos(i*.934);motes[i+2]=sz+1.437*sin(11*i)}
 const dustGeo=new T.BufferGeometry();dustGeo.setAttribute('position',new T.BufferAttribute(motes,3));
 const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.009,color:cream,transparent:true,opacity:.65,depthWrite:false}));room.add(dust);
 for(const [shape,items] of clusters){
   const mesh=new T.InstancedMesh(shape,matte,items.length);
   items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c))});room.add(mesh)
 }
 staticProps.finish();warm.finish();
 return (dt,t,wheelTime,voice,spoken,encore,repeat,last,call,show,reaction,line)=>{
   if(reduced)t=0;
   if(last&&last!==written){
     stamp.fillStyle='#ffeec4';stamp.fillRect(0,0,384,288);
     stamp.strokeStyle='#b77757';stamp.lineWidth=4;stamp.strokeRect(11,11,362,266);
     stamp.fillStyle='#5a2033';stamp.textAlign='center';stamp.font='italic bold 64px Georgia';
     stamp.fillText('The Volga',192,96);
     stamp.font='bold 57px monospace';stamp.fillText(last,192,210);
     slide=!written&&!dt||reduced?1:0;
     linen.needsUpdate=true;written=last
   }
   napkin.visible=!!written;
   if(written){
     slide=min(1,slide+dt*1.68);
     napkin.position.set(tx+.346+smooth(slide)*1.178,1.073+.154*sin(slide*PI),tz-.346);
   }
   const round=wheelTime/wheelPeriod,game=Math.floor(round),phase=round-game;
   // The wheel coasts to the next pocket. The ball slows independently
   // before falling in, and the croupier reaches to clear the table.
   const roll=clamp(phase/.798),fall=smooth((roll-.762)/.238);
   spin.rotation.y=-turn*(1-(1-roll)**2);
   const angle=turn*(3*(1-(1-roll)**2)+pocket(game)/pockets.length);
   const radius=.566-.121*fall;
   ball.visible=phase>.039&&phase<.976;
   ball.position.set(wx+radius*sin(angle),1.214+.054*(1-fall),tz+radius*cos(angle));
   const move=smooth((phase-.133)/.159)-smooth((phase-.874)/.117);
   bets.visible=show;
   bets.position.set(tx+1.221,top+.023,tz+(call==='black'?.443:-.443));
   for(const [j,{a,seated}] of guests.entries()){
     const check=sin(t*1.217+1.411*j),react=sin(clamp((phase-.733)/.266)*PI);
     a.update(dt,t+j,0,0,0,j===2?-.081:.221*check);
     if(j!==2)a.head.talk(0);
     if(seated){
       a.seat(1,.257*check);
       for(const {s,arm,hip,knee,shoe,elbow} of a.limbs){
         hip.rotation.x=1.583;knee.rotation.x=-1.632;shoe.rotation.x=.05;
         arm.rotation.x=.455+(s===1?.523*move:.22*react);
         elbow.rotation.x=1.067+.427*react
       }
       a.head.rotation.set(.152-.291*react,.337*check,.048*react);
       a.body.rotation.x=-.13+.181*react
     }else{
       a.limbs[0].arm.rotation.z=-.231;
       a.limbs[1].elbow.rotation.x=.547+.142*check;
       if(j===2){
         if(spoken>=0)at=spoken;
         greet+=((reduced?0:smooth((spoken-.17)/.58))-greet)*(1-Math.exp(-dt*13));
         const nod=greet*(1-smooth((at-1.05)/.41));
         // Zero draws her eyes to Boris. On a loss she indicates the
         // napkin, but a returning winner earns a raised eyebrow.
         const aside=greet*smooth((at-1.07)/.36)*(1-smooth((at-1.95)/.39));
         const glance=aside*(reaction==='zero'?-1.54:reaction==='again'?0:1);
         const ask=reaction==='again'?aside:0,down=reaction==='loss'?aside:0;
         a.head.express(dt,line,spoken,voice,nod+.88*ask,.54*nod-.76*glance,.39*ask);
         a.head.rotation.y+=.21*greet-.314*glance;
         a.body.rotation.y+=.071*greet;
         a.head.rotation.x-=.204*(1-greet)+.052*nod+.038*voice+.156*down-.066*ask;
         a.head.rotation.z+=.071*nod-.112*ask;
         a.limbs[0].arm.rotation.x=.48;
         a.limbs[0].elbow.rotation.x=1.19;
         a.limbs[1].arm.rotation.x=.51+.622*react+.136*nod+.228*down;
         a.limbs[1].elbow.rotation.x=.928-.646*react+.32*nod
       }
     }
   }
   const beat=max(0,t-.047)*tempo*PI/60;
   // Finish the phrase facing the audience, then return to the same count.
   const bow=smooth((encore-.12)/.28)*(1-smooth((encore-.62)/.38));
   const flourish=repeat?sin(PI*encore):0;
   for(const {a,s,x,z,fan,marks,skirt,feathers} of performers){
     a.update(dt,t+s*.397,0);a.head.talk(0);
     const {beat:count,spin}=danceStep(a,s,beat,x,z,bow,marks);
     skirt.scale.x=1+.124*spin;skirt.rotation.y=.092*cos(count-.25)+spin*.48*s;
     feathers.rotation.set(-.107*cos(count*2-.26),-.107*s*spin,.133*sin(count-.448));
     fan.rotation.set(.19+flourish*.43,.39*cos(count*.5),s*(.41*sin(count*.5)+bow*.682))
   }
   dust.position.y=.162*sin(t*.633);
   for(const [j,b] of beams.entries()){
     b.rotation.z=.169*sin(t*1.365+j*PI);
     b.position.x=sx+(j-.5)*1.688+2.14*sin(b.rotation.z)
   }
 }
}
