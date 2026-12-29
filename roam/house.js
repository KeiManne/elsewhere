import {homePrint} from './prints.js';
import {streetPlate} from './streetPlate.js';
import {sentInk} from './pressDrive.js';
import nightMail from './surfaces/night-mail.webp';
import {reliefMap,weather} from './relief.js';
import cedar from './surfaces/joinery.jpg';
import clay from './surfaces/clay.jpg';
import {home} from './terrain.js';
import {vista} from './porch.js';
import {garden} from './sunflower.js';
import valePrint from './valePrint.jpg';
import {planetarium} from './planetarium.js';
import {pages} from './reading.js';
import {finish} from './stock.js';
import {roomLight} from './roomLight.js';
import {walking} from './walking.js';
import {terminal} from './computer.js';
import {doorway} from './doorway.js';
import {decal} from './placements.js';
import {reflection} from './reflections.js';
import {firmament} from './sky.js';
import {noiseMap} from '../src/sand.js';
import {readingSeat,kilim,lantern,drapes,houseplant} from './upholstery.js';

export function* buildHouse(T,scene,camera,api){
 const {PI,sin,cos,min,max,hypot,abs,exp}=Math,V=(...a)=>new T.Vector3(...a);
 let seed=7185;
 const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const clamp=(n,a,b)=>min(b,max(a,n));
 const ink=0x241a1b,wood=0x8c5333,walnut=0x643824,paper=0xffe0a6,red=0xbc3114,green=0x567244,gold=0xc89047;
 const walls=[],objects=[];
 function solid(x,z,w,d){walls.push([x,z,w*.5+.19,d*.5+.19])}
 function use(x,z,label,run,radius=1.75){objects.push({x,z,label,run,radius})}
 function texture(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;
   draw(c.getContext('2d'),w,h);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   return tex
 }
 const grain=texture(768,128,(ctx,w,h)=>{
   ctx.fillStyle='#ffecd4';ctx.fillRect(0,0,w,h);
   for(let j=0;j<560;j++){
     ctx.strokeStyle=rng()>.5?'#5d2b191f':'#c77c4717';ctx.lineWidth=.2+rng()*2;
     const start=rng()*1200-450,y=rng()*h;ctx.beginPath();
     for(let k=0;k<43;k++)ctx.lineTo(start+k*12,y+1.4*sin(k*.27+j)+1.8*sin(k*.093+j*1.4));
     ctx.stroke()
   }
 });
 const base=new T.MeshStandardMaterial({roughness:.72}),timber=new T.MeshStandardMaterial({map:grain,roughness:.58});
 weather(timber,reliefMap(T,scene,cedar),1.81,1.15,.76);
 const plaster=weather(new T.MeshStandardMaterial({roughness:.92}),reliefMap(T,scene,clay),1.93,1.43,.83);
 const metal=finish(T,scene,new T.MeshStandardMaterial({metalness:.497,roughness:.327}),'steel');
 metal.userData.polish=true;
 const glow=new T.MeshBasicMaterial({toneMapped:false}),cube=new T.BoxGeometry();
 const ball=new T.SphereGeometry(1,16,12),tube=new T.CylinderGeometry(1,1,1,20),pot=new T.CylinderGeometry(1,.73,1,18);
 const batches=new Map(),d=new T.Object3D(),colour=new T.Color();
 function part(geo,c,x,y,z,w,h,l,a=0,b=0,r=0,mat=base,parent=scene){
   d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(a,b,r,'YXZ');d.updateMatrix();
   const id=geo.uuid+mat.uuid+parent.id;
   if(!batches.has(id))batches.set(id,{geo,mat,parent,parts:[]});
   batches.get(id).parts.push([d.matrix.clone(),colour.set(c).clone()])
 }
 const box=(...a)=>part(cube,...a),orb=(...a)=>part(ball,...a),rod=(...a)=>part(tube,...a);
 function board(c,x,y,z,w,h,l,angle=0){box(c,x,y,z,w,h,l,0,angle,0,timber)}
 function image(tex,x,y,z,w,h,ry,rx=0){
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}));
   m.position.set(x,y,z);m.rotation.set(rx,ry,0,'YXZ');scene.add(m);return m
 }
 function light(x,y,z,power,tint=0xffad59,reach=5){
   const l=new T.PointLight(tint,power,reach,2);l.position.set(x,y,z);scene.add(l);return l
 }
 yield;
 const {sky,wind}=firmament(T,scene,noiseMap(T,rng));
 scene.fog=new T.FogExp2(0xedc596,.0045);
 const dusk=sky.material.uniforms.twilight,night=new T.Color(0x332b44);
 dusk.value=api.has('coordinates')?1:0;
 const sun=new T.DirectionalLight(0xffc881,5.4);
 const mobileShadow=scene.userData.touchAuto||scene.userData.lowPower;
 sun.position.set(-8,5,-16);sky.material.uniforms.lightAxis.value.copy(sun.position).normalize();sun.castShadow=true;sun.shadow.mapSize.set(mobileShadow?1024:1536,mobileShadow?1024:1536);
 if(mobileShadow){sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true}
 Object.assign(sun.shadow.camera,{left:-13.25,right:9,top:8,bottom:-8,near:.3,far:34});
 sun.shadow.bias=-.00025;sun.shadow.normalBias=.018;
 const fill=new T.HemisphereLight(0xbcdaf8,0xffb179,.82);
 scene.add(sun,sun.target,fill);
 vista(T,scene,part,sky,api.arrivedRiding);
 // Preserve the room's existing stagger of boards, stools and leaves.
 for(let i=0;i<63*5;i++)rng();
 yield;
 // Broad plank ceiling and a low sill opening onto the salt basin.
 for(let i=0;i<38;i++){
   const z=-4.75+i*.255;
   board(i%4?0xb47853:0xa56842,0,-.054,z,11.8,.102,.252);
   board(i%4?wood:walnut,0,4.27,z,11.8,.14,.253)
 }
 for(let i=0;i<8;i++)board(walnut,0,4.08,4.6-i*1.3,11.7,.24,.15);
 box(0xd6ac80,-5.68,2.09,0,.19,4.3,9.7,0,0,0,plaster);
 // The side door cuts right through the plaster to the east landing.
 for(const [from,to] of [[-4.85,1.34],[2.52,4.85]])box(0xe3c493,5.68,2.09,(from+to)*.5,.19,4.3,to-from,0,0,0,plaster);
 box(0xe3c493,5.68,3.33,1.93,.19,1.82,1.18,0,0,0,plaster);
 board(walnut,0,2.09,4.78,11.6,4.3,.16);
 for(let x of [-5.52,-3.03,2.95,5.52]){
   box(ink,x,2,-4.69,.103,4.12,.16);board(wood,x+.065,2,-4.7,.054,4.12,.14)
 }
 // The last strip of direct sun falls between the slats and crosses the mail.
 for(let j=0;j<5;j++){
   board(walnut,0,4.04-j*.117,-4.87,11.14,.043,.165);
 }
 for(const x of [-4.94,-1.91,1.91,4.94])rod(ink,x,3.86,-4.93,.006,.7,.006);
 board(walnut,0,.11,-4.68,11.55,.22,.23);
 for(let j=0;j<5;j++)board(wood,0,.02,-4.92-j*.34,11.56,.095,.33);
 rod(gold,0,4.079,-4.346,.023,11.09,.023,0,0,PI/2);
 drapes(T,part,texture);
 // A small blind on each side window puts its shadow across the floor.
 for(const side of [-1,1]){
   const x=4.245*side;
   for(let j=0;j<19;j++)board(j%4===1?wood:walnut,x,3.445-j*.117,-4.8,2.398,.031,.146);
   for(const d of [-.969,.969])rod(gold,x+d,2.46,-4.88,.005,2.264,.005)
 }
 reflection(T,scene,new T.PlaneGeometry(11,3.9),'glass').position.set(0,2.18,-4.68);
 // Prints hang at eye level above a run of low cabinets.
 const latest=homePrint(T,api,scene);
 const places=['Nagano','Melbourne','Mazatlán','Tokyo','Mexico City'],countries=['Japan','Australia','Mexico','Japan','Mexico'];
 for(let i=0;i<5;i++){
   const z=-3.17+1.59*i,ratio=[.8,.5625,.8,.75,.8][i];
   box(ink,-5.53,2.04,z,.107,1.86,1.38);
   box(0xf5e4c6,-5.469,2.04,z,.013,1.795,1.31);
   const tex=streetPlate(T,api.photos[i]);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
   image(tex,-5.457,2.06,z,1.45*ratio,1.45,PI/2);
   box(gold,-5.41,3.11,z,.36,.036,.073);
   box(walnut,-5.573,3.11,z,.056,.137,.18);
   box(gold,-5.505,3.11,z,.131,.069,.076);
   box(gold,-5.24,3.1,z,.063,.055,.72);
   box(0xffd998,-5.24,3.063,z,.063,.028,.66,0,0,0,glow);
   use(-5.25,z,()=>'See '+places[i],()=>api.read({title:places[i],body:countries[i],image:i,link:'gallery',linkText:'Open gallery',
     button:i===1&&latest?.ready?'See your print':null,run:latest?.open}),2.18)
 }
 board(walnut,-5.24,.4,0,.66,.71,8.32);board(wood,-5.21,.787,0,.72,.079,8.42);
 solid(-5.24,0,.66,8.42);
 for(let i=0;i<15;i++){
   board(i%2?wood:walnut,-4.886,.42,-3.85+i*.55,.055,.625,.54);
   box(gold,-4.85,.57,-3.85+i*.55,.038,.034,.23)
 }
 for(let z of [-2.26,.65,2.77])for(let k=0;k<4;k++)box([ink,0xffe2bb,red,green][k],-5.2,.853+k*.05,z,.34,.05,.56,0,rng()*.24);
 light(-4.1,2.6,-1.78,6);light(-4.06,2.48,1.91,6);
 const shade=lantern(T,part,texture);
 function lamp(x,z,start,h,size){
   rod(ink,x,start+.03,z,.18*size,.06,.18*size);
   rod(gold,x,start+h*.5,z,.019*size,h,.019*size,0,0,0,metal);
   for(const v of [.058,.079,.104])rod(gold,x,start+v*size,z,(.14-v*.76)*size,.016*size,(.14-v*.76)*size,0,0,0,metal);
   shade(x,start+h,z,size);
   for(const side of [-1,1])rod(ink,x,start+h+.313*size*side,z,.102*size,.024*size,.102*size);
   rod(gold,x,start+h+.348*size,z,.041*size,.048*size,.041*size,0,0,0,metal);
   light(x,start+h,z,5*size)
 }
 lamp(-3.5,-2.55,0,1.8,1.25);solid(-3.5,-2.55,.42,.42);
 yield;
 const rug=texture(1024,768,kilim);
 for(let i=0;i<105;i++)for(const sign of [-1,1]){
   const x=-.64+sign*2.403,z=-1.96+i*.034;
   box(i%3?0xf3d098:0xdfb476,x,.009,z,.092+sin(i)*.021,.013,.017,0,.143*sin(i*.79))
 }
 const carpet=new T.Mesh(new T.PlaneGeometry(4.74,3.62),new T.MeshStandardMaterial({map:rug,roughness:.99}));
 carpet.name='Kilim';
 carpet.position.set(-.64,.012,-.18);carpet.rotation.x=-PI/2;carpet.receiveShadow=true;scene.add(carpet);
 // Walnut daybed and a coffee table with a badly neglected cup.
 solid(-2.63,.09,1.23,3.54);board(walnut,-2.63,.22,.09,1.23,.13,3.54);
 for(const z of [-1.46,1.6]){
   for(let x of [-3.11,-2.18])rod(ink,x,.098,z,.055,.18,.055);
 }
 readingSeat(T,part,texture);
 solid(-.63,-.03,1.38,1.59);
 const top=new T.LatheGeometry([[0,-.05],[.942,-.049],[.986,-.034],[1,.007],[.998,.025],[.979,.044],[0,.044]].map(a=>new T.Vector2(...a)),70);
 part(top,walnut,-.63,.438,-.03,.687,1,.829,0,0,0,timber);
 rod(ink,-.63,.219,-.03,.39,.43,.46);
 rod(0x855033,-.63,.051,-.03,.405,.029,.483);
 board(0x162a33,-.79,.491,-.16,.53,.017,.41,-.27);
 box(0xf3dca3,-.796,.533,-.16,.486,.067,.383,0,-.27);
 board(0x21413f,-.79,.575,-.16,.53,.017,.41,-.27);
 box(0x132e32,-1.032,.531,-.227,.036,.089,.41,0,-.27);
 box(red,-.735,.532,.045,.033,.003,.132,0,-.27);
 const album=texture(512,384,(g,w,h)=>{
   g.fillStyle='#193032';g.fillRect(0,0,w,h);g.strokeStyle='#d6ab66';g.lineWidth=3;
   g.strokeRect(8,8,w-16,h-16);g.strokeRect(16,16,w-32,h-32);
   g.fillStyle='#ffd690';g.textAlign='center';g.font='italic 73px Georgia';g.fillText('Elsewhere',256,193);
   g.font='19px monospace';g.fillText('K E I T H   M E N E Z E S',256,249);
   for(let i=0;i<8;i++){g.beginPath();g.arc(256,109,4+i*3,.18*PI,.82*PI);g.stroke()}
 });
 image(album,-.79,.5845,-.16,.465,.342,-.27,-PI/2);
 const porcelain=new T.MeshStandardMaterial({roughness:.23});
 const vessel=new T.LatheGeometry([[0,0],[.061,0],[.076,.015],[.087,.042],[.094,.151],[.092,.168],[.089,.17],[.083,.167],[.081,.137],[.068,.029],[0,.024]].map(p=>new T.Vector2(...p)),36);
 part(vessel,0xffedd4,-.374,.499,.213,1,1,1,0,0,0,porcelain);
 rod(0x6c3119,-.374,.631,.213,.082,.009,.082,0,0,0,porcelain);
 rod(0x39150a,-.374,.636,.213,.077,.003,.077,0,0,0,porcelain);
 rod(0xf4c48e,-.374,.49,.213,.144,.017,.144);
 const handle=new T.Mesh(new T.TorusGeometry(.052,.013,8,20),base.clone());
 handle.material.color.set(0xfde9bc);handle.position.set(-.281,.586,.213);scene.add(handle);
 const warm=!api.has('answer');
 if(warm&&!api.reduced){
   const steam=new T.BufferGeometry();
   steam.setAttribute('position',new T.BufferAttribute(new Float32Array(24*3),3));
   const vapour=new T.Points(steam,new T.ShaderMaterial({
     transparent:true,depthWrite:false,vertexShader:`
       varying float fade;
       uniform float time;
       void main(){
         float seed=float(gl_VertexID)*.618;
         float f=fract(time*.46+seed);
         vec3 p=vec3(.025*cos(seed*47.+f*5.)+f*f*.08,.31*f,.037*sin(seed*20.+f*4.));
         vec4 pos=modelViewMatrix*vec4(p,1.);
         gl_Position=projectionMatrix*pos;gl_PointSize=clamp((21.+36.*f)/max(.1,-pos.z),2.,68.);
         fade=.18*sin(3.14*f)*(1.-f);
       }`,fragmentShader:`
       varying float fade;
       void main(){
         vec2 p=gl_PointCoord-.5;
         gl_FragColor=vec4(1.,.86,.62,(1.-smoothstep(.002,.24,dot(p,p)))*fade);
         #include <colorspace_fragment>
       }`,uniforms:{time:wind}
   }));
   vapour.position.set(-.374,.668,.213);vapour.frustumCulled=false;scene.add(vapour)
 }
 use(-.52,.26,()=>'Check the coffee',()=>{api.foley('glass',.43);api.discover('coffee',warm?'Still warm. He can’t have gone far.':'Stone cold. How long were we up there?')},1.54);

 decal(T,scene,'book',.45,.35,-.79,.585,-.16,-.27,-PI/2);
 // An open manuscript beside the reading light.
 board(wood,4.66,.854,-1.25,1.37,.127,3.48);solid(4.66,-1.25,1.37,3.48);
 for(let x of [4.13,5.2])for(let z of [-2.86,.32])rod(ink,x,.42,z,.049,.85,.049);
 lamp(4.87,-2.72,.93,.727,.79);
 yield;
 const pc=terminal(T,scene,api,4.66,.918,-2.09);
 use(4.38,-2.09,()=>'Use Keith’s computer',()=>api.browse('resume'),2.28);
 for(let k=0;k<3;k++){
   for(const side of [-1,1])box(k%2?ink:green,4.76,.968+k*.101+.044*side,-.115,.539,.011,.774,0,k*.08);
   box(k%2?ink:green,4.76+.258*cos(k*.08),.968+k*.101,-.115-.258*sin(k*.08),.021,.098,.774,0,k*.08)
 }
 const page=texture(576,744,(g,w,h)=>{
   g.fillStyle='#fff5df';g.fillRect(0,0,w,h);g.fillStyle='#a8381e';g.font='italic 83px Georgia';g.fillText('Timespan',49,121);
   g.font='15px Georgia';g.fillText('KEITH MENEZES',53,43);g.fillText('2 March 2024',416,43);
   g.fillRect(51,55,465,1.5);
   g.fillStyle='#211415';g.font='25px Georgia';
   ['How do you decide on a pathway','as an individual when you’re not sure','what you really want?'].forEach((str,j)=>g.fillText(str,51,188+j*33));
   // Draw from the same copy that opens in the reader.
   const body=(pages['essay-timespan']||'').split('</blockquote>')[1]||'';
   g.font='18px Georgia';let y=313;
   print:for(const [,raw] of body.slice(0,1800).matchAll(/<p>(.*?)<\/p>/g)){
     let line='';
     for(const s of raw.replace(/<[^>]+>/g,'').split(/\s+/)){
       if(g.measureText(line+s).width>461){
         g.fillText(line,52,y);y+=24;line='';
         if(y>652)break print
       }
       line+=s+' '
     }
     g.fillText(line,52,y);y+=42;
     if(y>652)break
   }
   g.fillRect(52,678,464,1);g.fillText('1',284,707)
 });
 for(let i=0;i<23;i++)rng();
 for(let j=0;j<4;j++){
   const a=.12*rng();
   box(j%2?0xffebc5:0xdfbf8e,4.52,.9215+j*.008,-1.29,.785,.008,.599,0,j===3?0:a)
 }
 const manuscript=new T.PlaneGeometry(.598,.782,22,24);
 const sheet=manuscript.attributes.position;
 for(let i=0;i<sheet.count;i++){
   const x=sheet.getX(i),y=sheet.getY(i);
   sheet.setZ(i,.0011+.058*max(0,x-y-.453)**1.38+.184*max(0,y-.311)**1.4)
 }
 manuscript.computeVertexNormals();
 const copy=new T.Mesh(manuscript,new T.MeshStandardMaterial({map:page,roughness:.84,side:T.DoubleSide}));
 copy.position.set(4.52,.95,-1.29);copy.rotation.set(-PI/2,-PI/2,0,'YXZ');
 copy.receiveShadow=copy.castShadow=true;scene.add(copy);
 // A pen tucked against the edge of the manuscript.
 const pen=new T.LatheGeometry([[0,-.156],[.009,-.156],[.012,-.149],[.013,-.132],[.013,-.042],[.011,-.041],[.011,.09],[.009,.135],[.006,.144],[0,.146]].map(v=>new T.Vector2(...v)),24);
 part(pen,0x312222,4.419,.931,-.818,1,1,1,0,.24,-PI/2,metal);
 for(const v of [-.141,-.065,-.053,-.049,.113])rod(gold,4.419+v*cos(.24),.931,-.818-v*sin(.24),v<0?.0138:.011,v===-.053?.005:.002,v<0?.0138:.011,0,.24,PI/2,metal);
 box(gold,4.33,.946,-.795,.09,.003,.006,0,.24,0,metal);
 orb(gold,4.372,.944,-.805,.005,.004,.004,0,0,0,metal);
 for(let i=0;i<3;i++){
   box(0xe4cca2,4.755,.968+i*.101,-.115,.514,.077,.742,0,i*.08);
   for(let j=0;j<7;j++)box(j%2?0xd8ac72:0xffeac0,4.754,.938+i*.101+j*.0098,-.115,.515,.0019,.74,0,i*.08);
   box([red,green,gold][i],4.474,.958+i*.101,-.266+i*.157,.149,.003,.051,0,i*.08)
 }
 use(4.48,-1.25,()=>'Read Timespan',()=>api.browse('essay'),2.05);
 // A brass orrery hangs over the writer's desk.
 const centre=V(5.481,2.36,-.02);
 const drive=planetarium(T,scene,centre,metal,{box,rod,orb,part,texture});
 let orbitSpeed=1;
 use(5.36,.448,()=>orbitSpeed===1?'Wind the planets':'Slow the planets',()=>{
   orbitSpeed=orbitSpeed===1?28:1;api.foley(orbitSpeed===1?'windClock':'switch');
   if(orbitSpeed>1)api.discover('orrery','A year goes by in a second here.')
 },1.95);
 const clock=objects.at(-1);
 // A wall of books, with the tiny volumes batched by material.
 const palette=[0xbc3921,0x39312b,0xe3c490,0x3c6257,0x885444,0x613422,0x3c4453];
 for(let i=0;i<6;i++){
   const x=-4.77+i*1.89;
   board(wood,x-.92,1.88,4.426,.069,3.76,.51);
   for(let j=0;j<6;j++){
     const y=.09+j*.58;
     board(wood,x,y,4.42,1.86,.084,.55);
     for(let k=0;k<18;k++){
       if(k>13&&(j+i)%4===0)break;
       const h=.245+rng()*.23,z=4.39+rng()*.07,xp=x-.817+k*.095;
       box(palette[Math.floor(rng()*palette.length)],xp,y+.042+h*.5,z,.089,h,.323);
       box(k%3?gold:ink,xp,y+.115,z-.165,.074,.011,.017);
     }
   }
 }

 light(1,2.5,2.71,6);solid(0,4.46,11.4,.56);
 const leaf=houseplant(T,part);
 function foliage(x,z,scale,prune=false){
   part(pot,0xb75532,x,.31*scale,z,.348*scale,.62*scale,.348*scale);
   rod(0x301d17,x,.61*scale,z,.32*scale,.04,.32*scale);
   rod(0xce653a,x,.55*scale,z,.361*scale,.082*scale,.361*scale);
   rod(0x8f4229,x,.038*scale,z,.292*scale,.056*scale,.292*scale);
   for(let j=0;j<21;j++){
     const a=j*2.4,p=.05+(j%5)*.225,h=.86+rng()*.64-p*.65;
     // Leave the pour and the paper label clear of the near leaves.
     const size=prune?(cos(a)>0?.49:.79):1;
     leaf(j%2?0x476042:0x799343,x+.066*scale*sin(a),.607*scale,z+.066*scale*cos(a),h*scale*size,p,a)
   }
   solid(x,z,.7*scale,.7*scale)
 }
 foliage(-4.35,-3.86,1.48);foliage(4.95,3.65,1.09);foliage(1.26,-3.79,.82,true);
 yield;
 const plant=garden(T,scene,api,texture,image);
 use(1.26,-3.79,plant.label,plant.use,1.98);
 solid(2.036,-3.467,.276,.29);
 light(-1.58,2.31,2.4,5);
 box(paper,-3.97,1.505,4.181,.307,.185,.022,0,0,.095);
 box(red,-4.06,1.553,4.163,.061,.062,.012,0,0,.095);
 for(let i=0;i<3;i++)box(walnut,-3.923,1.483-.019*i,4.161,.124,.006,.011,0,0,.095);
 use(-3.85,3.95,()=>'Check the bookshelf',()=>api.read({title:'A letter tucked inside a book',body:'The envelope is open. There’s a little red stamp in the corner.',link:'letters',linkText:'Read Keith’s letters'}),1.95);
 const bookshelf=objects.at(-1);
 let express=null;
 if(api.has('liner-sent')){
   const print=streetPlate(T,nightMail);print.colorSpace=T.SRGBColorSpace;print.anisotropy=4;
   box(paper,-3.219,1.524,4.126,.564,.359,.019,0,0,-.067);
   const card=image(print,-3.219,1.536,4.114,.519,.292,PI);card.rotation.z=.067;
   const mailed=sentInk(T);mailed.position.set(-3.438,1.557,4.112);
   mailed.rotation.set(0,PI,.32);mailed.scale.setScalar(.132);scene.add(mailed);
   box(red,-3.19,1.696,4.096,.041,.047,.023);
   use(-2.997,3.921,()=>'Turn over the postcard',()=>{
     api.foley('paper',.57);
     api.read({title:'It beat you home',image:nightMail,kicker:'Vesper  /  Night mail',body:'“Bet I get home before this does.”'})
   },1.85);
   express=objects.at(-1)
 }
 // A print from the actual walk across the brook, waiting to go up.
 if(api.has('valley-block')||api.has('valley-letter')){
   const print=streetPlate(T,valePrint);print.colorSpace=T.SRGBColorSpace;print.anisotropy=4;
   box(ink,3.18,.468,-4.47,1.205,.93,.058,-.236,-.09);
   box(0xffedd3,3.178,.475,-4.431,1.158,.878,.015,-.236,-.09);
   image(print,3.175,.505,-4.425,1.044,.767,-.09,-.236);
   use(3.18,-4.23,()=>'Pick up the print',()=>{
     api.foley('paper',.65);api.read({title:'Minecraft',image:valePrint,kicker:'On the back of the print',body:'I went back for the flowers. He was still waiting on the bridge.'})
   },1.67)
 }
 // The stand stays put between visits. The four postmarks are the ones
 // in the player's book. Reading the notice leaves a chart in its place.
 const mx=1.18,mz=.65,facing=.47,stamps=api.post.stamps;
 function postmark(c,w,h){
   c.fillStyle='#fff0c7';c.fillRect(0,0,w,h);
   c.strokeStyle='#a97c50';c.lineWidth=2;c.strokeRect(13,13,w-26,h-26);
   c.textAlign='center';c.fillStyle='#462724';
   c.font='bold 23px monospace';c.fillText('A R R A K I S   P O S T',w/2,58);
   if(api.has('coordinates')){
     c.fillStyle='#203743';c.fillRect(21,80,w-42,161);
     c.strokeStyle='#f0c579';c.lineWidth=3;c.setLineDash([8,9]);
     c.beginPath();c.moveTo(69,211);c.quadraticCurveTo(144,66,420,139);c.stroke();c.setLineDash([]);
     for(const [x,y,r,tint] of [[73,211,21,'#e08145'],[430,150,56,'#fce4ae'],[503,199,15,'#bd986e']]){
       c.fillStyle=tint;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
     }
     c.fillStyle='#fff0c7';c.font='italic 64px Georgia';c.fillText('Alba',241,205)
   }else{
     c.font='italic 78px Georgia';c.fillText(api.post.ready?'For you':'Your stamps',w/2,206);
     if(api.post.ready){
       c.beginPath();c.moveTo(14,14);c.lineTo(280,138);c.lineTo(546,14);c.stroke();
       c.fillStyle='#ac2d18';c.beginPath();c.arc(280,126,26,0,2*PI);c.fill()
     }
   }
   const marks=[['liner','blade','#194f66'],['valley','blocks','#526348'],['circuit','race','#a03d25'],['city','key','#80415e']];
   marks.sort(([a],[b])=>(stamps.includes(a)?stamps.indexOf(a):4)-(stamps.includes(b)?stamps.indexOf(b):4));
   marks.forEach(([place,art,tint],i)=>{
     c.save();c.translate(121+106*i,292);c.rotate([-.074,.047,-.07,.1][i]);
     const ink=stamps.includes(place)?tint:'#c8b598';
     c.strokeStyle=ink;c.lineWidth=5;c.beginPath();c.arc(0,0,37,0,PI*2);c.stroke();
     c.translate(-27,-27);c.scale(2.25,2.25);c.stroke(new Path2D(api.icons[art].match(/ d="([^"]+)"/)?.[1]||''));c.restore()
   })
 }
 const mail=texture(560,354,postmark);mail.userData.keepCanvas=true;
 board(walnut,mx,.81,mz,.79,.074,.49,facing);rod(wood,mx,.391,mz,.084,.788,.084);
 rod(walnut,mx,.045,mz,.293,.09,.293);rod(gold,mx,.126,mz,.101,.043,.101);
 box(gold,mx,.957,mz,.12,.231,.049,0,facing,0,metal);
 for(const s of [-1,1]){
   const x=mx+s*.342*cos(facing),z=mz-s*.342*sin(facing);
   box(gold,x+.027*sin(facing),1.16,z+.027*cos(facing),.009,.455,.007,-.24,facing,0,metal);
   for(const v of [-1,1]){
     const d=.032-.053*v;
     orb(gold,x+d*sin(facing),1.16+.218*v,z+d*cos(facing),.008,.008,.008,0,0,0,metal)
   }
 }
 box(walnut,mx,1.166,mz,.72,.477,.049,-.24,facing);
 image(mail,mx+.033*sin(facing),1.173,mz+.033*cos(facing),.676,.427,facing,-.24);
 solid(mx,mz,.69,.46);light(mx,1.68,mz,.7,0xffdd99,1.65);
 use(mx,mz,()=>!api.post.ready?'Check your stamps':api.has('coordinates')?'Check the route to Alba':'Read the forwarding notice',()=>{
   if(!api.post.ready){api.post.open();return}
   api.post.delivery();postmark(mail.image.getContext('2d'),560,354);mail.needsUpdate=true
 },2.91);
 const stand=objects.at(-1);
 const door=doorway(T,scene,camera,api,false,{box,rod,base,timber,glow,light});
 for(const {geo,mat,parent,parts} of batches.values()){
   const mesh=new T.InstancedMesh(geo,mat,parts.length);
   parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
   mesh.castShadow=!mat.isMeshBasicMaterial;mesh.receiveShadow=true;parent.add(mesh)
 }
 use(door.position.x,door.position.z,()=>'Step outside',door.leave,1.67);
 const position=V(2.44,1.58,3.11);
 let yaw=.274,pitch=-.105,dx=0,dz=0,near=null,lastShadow=-1;
 const gait=walking((surface,level)=>{
   const onRug=abs(position.x-carpet.position.x)<2.37&&abs(position.z-carpet.position.z)<1.81;
   api.foley(surface,level*(onRug?.26:.72))
 });
 function clear(x,z){return x>-5.31&&x<5.27&&z>-4.26&&z<4.36&&!walls.some(([a,b,w,d])=>abs(x-a)<w&&abs(z-b)<d)}
 function update(dt,t,input){
   wind.value=api.reduced?0:t;
   if(api.has('coordinates')){
     dusk.value=api.reduced?1:min(1,dusk.value+dt*.28);
     sun.intensity=5.4-4.47*dusk.value;
     fill.intensity=.82-.51*dusk.value;
     sun.position.y=5-dusk.value*4.6;
     sky.material.uniforms.lightAxis.value.copy(sun.position).normalize();
     scene.fog.color.set(0xedc596).lerp(night,dusk.value)
   }
   if(door.moving){door.walk(dt);return}
   yaw-=input.lookX*.0046;pitch=clamp(pitch-input.lookY*.0038,-1.26,1.24);
   const speed=(input.boost?3.27:2.29)/max(1,hypot(input.x,input.z));
   const follow=1-exp(-dt*17);
   dx+=(speed*(cos(yaw)*input.x-sin(yaw)*input.z)-dx)*follow;
   dz+=(speed*(-sin(yaw)*input.x-cos(yaw)*input.z)-dz)*follow;
   const x=position.x,z=position.z;
   if(clear(x+dx*dt,z))position.x+=dx*dt;else dx=0;
   if(clear(position.x,z+dz*dt))position.z+=dz*dt;else dz=0;
   plant.update(dt,t,input);
   if(plant.focus){
     // Turn in place. A drag or a step immediately gives the player the view.
     const x=position.x-1.26,z=position.z+3.704,angle=Math.atan2(x,z)-yaw;
     const k=api.reduced?1:1-exp(-dt*6.4);
     yaw+=Math.atan2(sin(angle),cos(angle))*k;
     pitch+=(-Math.atan2(.25,hypot(x,z))-pitch)*k
   }
   camera.position.copy(position);camera.rotation.set(pitch,yaw,0,'YXZ');
   gait.step(dt,hypot(position.x-x,position.z-z),camera,input.aim?0:api.motion.amount*.59);
   if(sun.shadow.autoUpdate===false&&(lastShadow<0||t-lastShadow>=(scene.userData.lowPower?1/10:1/15)||t<lastShadow)){
     sun.shadow.needsUpdate=true;lastShadow=t
   }
   if(drive(dt,orbitSpeed>1,api.reduced)){
     const u=centre.x-position.x,v=centre.z-position.z,r=hypot(u,v);
     if(r<4.2)api.foley('escapement',(orbitSpeed===1?.88:.61)*(1-r/4.2)**2,(cos(yaw)*u-sin(yaw)*v)/max(1,r))
   }
   let best=Infinity;near=null;
   for(const o of objects){
     const u=o.x-position.x,v=o.z-position.z,r=hypot(u,v);
     const dot=(-sin(yaw)*u-cos(yaw)*v)/max(.01,r);
     const score=r-.72*dot;
     if(r<o.radius&&dot>(o===stand?.65:-.32)&&score<best){near=o;best=score}
   }
   api.prompt(near?near.label():'')
 }
 function action(name){if(!door.moving&&(name==='use'||name==='primary'))near?.run()}
 function chart(){return {x:position.x,z:position.z,yaw,walls,points:objects.map(o=>({x:o.x,z:o.z,name:o.label(),icon:o===stand?'mail':undefined}))}}
 function items(){
   return [
     ...latest?.ready?[{id:'latest',name:'Your photo',icon:'sun',action:'See your print',description:'Your last photograph is on the cabinet below Melbourne.'}]:[],
     ...express?[{id:'press',name:'Night mail',icon:'mail',action:'Turn it over',description:'The postcard you sent from the sorting room.'}]:[],
     {id:'letter',name:'Letter',icon:'ticket',action:'Read',description:'You found this one inside a book. It’s got a red stamp.'},
     {id:'clock',name:'Brass key',icon:'key',action:orbitSpeed===1?'Wind':'Slow',description:'Wind the little planets on Keith’s wall.'},
     {id:'computer',name:'Keith’s computer',icon:'computer',description:'It’s on the desk next to Timespan.',action:'Browse the site'},
     {id:'photo',name:'Prints',icon:'sun',action:'Look closer',description:'Pull a photograph from the stack on the desk.'}
   ]
 }
 let print=0;
 function equip(id){if(id==='latest'){latest?.open();return}if(id==='computer'){api.browse('resume');return}(id==='press'&&express?express:id==='letter'?bookshelf:id==='clock'?clock:objects[print++%5]).run()}
 yield;
 const freeLight=roomLight(T,scene,'house',dusk);
 // Let the incoming wind and the last piano notes overlap. The same
 // wind bed keeps playing under the skiff when control returns outside.
 const air={lee:1,rotor:0,pan:0};
 return {dispose:freeLight,refresh:pc.refresh,get entering(){return door.moving},update,action,chart,items,equip,
   get soundArea(){return door.open>.24?'dunes':'house'},
   get ambience(){air.lee=1-(1-home.lee)*T.MathUtils.smoothstep(door.open,.28,.94);return air}
 }
}
