import {appendPart,surfaceNormals} from './surfaceNormals.js';
import {wash,flutter} from './skiffWake.js';
import {buildNow} from './construct.js';
import {plateHull} from './airframe.js';
import {reliefMap,weather} from './relief.js';
import lime from './surfaces/lime.jpg';
import plate from './surfaces/steel.jpg';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {villager} from './desertPeople.js';

const {PI,sin,cos,atan2,hypot,abs,min,max}=Math,half=PI/2,tau=PI*2;
const ivory=0xffefd2,chalk=0xead5b2,clay=0xbb8364,umber=0x683523,shade=0x301d21;
const red=0xb63b1b,blue=0x206378,iron=0x443941,steel=0x8c8380,brass=0xc18752,black=0x1c1920;
const amber=0xffb153,ice=0x8de6ef,sides=[-1,1];

export function sunport(...args){return buildNow(buildSunport(...args))}
export function* buildSunport(T,scene,h,api,sx,sz,court,cast){
 const ground=(x,z)=>h(x+sx,z+sz);
 const port=new T.Group();port.position.set(sx,0,sz);scene.add(port);
 const mobile=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const base=ground(0,0);
 let seed=11941,near=null,sample=null;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const walls=[],dishes=[],crew=[],shades=[];
 const yard=shipyard(T);
 const {batch,v,d,drum,local,lit,enamel}=yard;
 const taper=new T.CylinderGeometry(.716,1,1,16);
 const bowl=new T.SphereGeometry(1,22,8,0,tau,0,half),ball=new T.SphereGeometry(1,10,7);
 const linenFinish=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.81});
 linenFinish.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 thread;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nthread=position;');
   s.fragmentShader='varying vec3 thread;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=fract(floor(thread*322.)*.1031);
     q+=dot(q,q.yzx+33.33);
     float grain=fract((q.x+q.y)*q.z);
     float reveal=1.-smoothstep(.002,.009,max(length(dFdx(thread)),length(dFdy(thread))));
     float mottling=cos(thread.y*117.+2.*sin(thread.z*36.))*sin(94.*thread.x+thread.z*67.);
     diffuseColor.rgb*=.97+reveal*(.31*(grain-.5)+.095*mottling)+.062*cos(thread.x*29.+sin(27.*thread.y));
   `).replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     float bounce=max(0.,dot(n,vec3(.56,.71,-.41)));
     float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=diffuseColor.rgb*(vec3(.082,.111,.179)+vec3(.71,.55,.382)*bounce);
     outgoingLight+=vec3(.088,.056,.028)*rim*(.24+.76*bounce);
     #include <opaque_fragment>
   `)
 };
 const plaster=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96});
 // Dust collects in the pores of the plaster and darkens the wall at street level.
 plaster.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 adobe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nadobe=position;');
   s.fragmentShader='varying vec3 adobe;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 q=fract(floor(adobe*78.)*.1031);
     q+=dot(q,q.yzx+33.33);
     float sand=fract((q.x+q.y)*q.z);
     float textureMark=sin(5.3*adobe.x+8.6*adobe.y+cos(9.1*adobe.z))*cos(3.2*adobe.z+5.9*adobe.y+sin(adobe.x*5.1));
     float dust=1.-smoothstep(-.45,1.67,adobe.y+.22*textureMark+.13*sin(adobe.z*3.2+adobe.x*2.1));
     diffuseColor.rgb*=(.907+.155*sand+.044*textureMark-.119*step(.976,sand))*mix(vec3(1.),vec3(.6,.43,.29),dust);
   `)
 };
 weather(plaster,reliefMap(T,scene,lime),4.18,1.37,1.66);
 function frame(x=0,y=0,z=0,turn=0){
   local.position.set(x,y,z);local.rotation.y=turn;local.updateMatrix()
 }
 function block(x,z,w,l){
   v.set(x,0,z).applyMatrix4(local.matrix);
   if(abs(sin(local.rotation.y))>.5)[w,l]=[l,w];
   walls.push([v.x,v.z,w*.5+.25,l*.5+.25])
 }
 const stone=batch(),metal=batch(),light=batch(),wares=batch();
 const {part,box,pad,pot,line,sheet}=metal;
 function antenna(x,y,z,r){
   pot(steel,x,y+.6*r,z,.19*r,1.42*r,.19*r);
   for(let j=0;j<3;j++)pot(iron,x,y+(.31+j*.383)*r,z,.27*r,.091*r,.27*r);
   line(iron,x,y,z,x,y+3.68*r,z,.044*r);
   box(steel,x,y+2.37*r,z,1.61*r,.049,.047);
   for(let k=-2;k<=2;k++)box(iron,x+k*.36*r,y+2.37*r,z,.03,.032,(.57-.065*k)*r);
   light.box(amber,x,y+3.66*r,z,.091,.123,.091)
 }
 function dish(x,y,z,size){
   const g=new T.Group();port.add(g);
   g.position.set(x,y,z).applyMatrix4(local.matrix);g.scale.setScalar(size);
   dishes.push(g);
   const pan=batch();
   pan.part(bowl,steel,0,.06,0,1.19,.34,1.19,2.31);
   pan.part(drum,ivory,0,.09,-.03,1.21,.054,1.21,-.831);
   for(const s of sides)pan.line(iron,s*1.17,.08,-.04,0,.698,-.72,.027);
   pan.box(black,0,.694,-.716,.21,.192,.177);
   const mounted=pan.mount(g,enamel);
   if(mobile&&mounted)mounted.castShadow=false
 }
 // Deep barrel reveals, closed timber shutters and rounded limewashed surrounds.
 function arch(x,y,r,height,depth,tint,entry){
   const z=.018,top=y+height;
   const pt=(a,r,w)=>[x+r*cos(a),top+r*sin(a),w];
   const thickness=entry?.195:.119;
   for(let j=0;j<12;j++){
     const a=j*PI/12,b=(j+1)*PI/12;
     stone.sheet(shade,pt(a,r,z),pt(b,r,z),[x,top,z],[x,top,z]);
     stone.sheet(clay,pt(a,r,depth),pt(b,r,depth),pt(b,r,z),pt(a,r,z));
     stone.sheet(tint,pt(a,r+thickness,depth-.041),pt(b,r+thickness,depth-.041),pt(b,r,depth),pt(a,r,depth));
     stone.sheet(tint,pt(a,r+thickness,z-.03),pt(b,r+thickness,z-.03),pt(b,r+thickness,depth-.041),pt(a,r+thickness,depth-.041))
   }
   for(const s of sides)stone.pad(tint,x+s*(r+thickness*.5),y+height*.5,depth*.46,thickness+.033,height+.061,depth*1.087);
   box(shade,x,y+height*.5,z,r*2,height,.025);
   if(entry){
     for(let j=-3;j<=3;j++){
       const dx=j*r*.283,k=height+Math.sqrt(r*r-dx*dx);
       box(j%2?0x553027:0x4a2623,x+dx,y+k*.5,.045,r*.27,k-.05,.033)
     }
     for(let j=0;j<2;j++)box(iron,x,y+.55+j*1.084,.082,r*1.93,.091,.081);
     pot(brass,x+.32,y+1.09,.154,.055,.1,.055,half);
     stone.pad(tint,x,y-.096,depth*.54,2*r+.47,.234,depth+.52);
     box(iron,x-r-.411,y+1.86,.281,.25,.413,.226);
     light.box(amber,x-r-.411,y+1.86,.41,.166,.303,.041)
   }else{
     stone.pad(tint,x,y-.062,.254,r*2+.41,.152,.61);
     if(rand()>.45)for(let j=-1;j<=1;j++)box(iron,x+j*r*.52,y+height*.56,.087,.032,1.128*height,.041)
   }
 }
 function house(x,z,turn,w,depth,floors,dome,steps=false){
   const y=ground(x,z),paint=[ivory,0xf5dfc0,0xe2c198,0xffefd7][Math.floor(rand()*4)],top=3.48*floors;
   frame(x,y,z,turn);block(0,-depth*.5,w,depth);
   stone.pad(paint,0,(top-5)*.5,-depth*.5,w,top+5,depth);
   stone.pad(paint,0,top-.84,-depth*.5,w+.055,1.64,depth+.05);
   stone.pad(paint,0,top-.08,-depth*.5,w+.205,.302,depth+.233);
   // Walls are banked into the dunes on the outer faces.
   for(const s of sides){
     for(let j=0;j<floors;j++){
       const yy=j*3.48+1.54;
       box(shade,s*(w*.5+.003),yy,-depth*.45,.062,1.17,1.28);
       stone.box(paint,s*(w*.5+.086),yy+.605,-depth*.45,.346,.161,1.66);
       for(let k=0;k<4;k++)box(umber,s*(w*.5+.035),yy-.363+k*.24,-depth*.45,.08,.078,1.311)
     }
   }
   const frontX=steps?w*.205:0;
   arch(frontX,-.1,.787,1.968,.449,paint,true);
   if(!steps)for(const s of sides)arch(s*w*.326,1.14,.342,.934,.207,paint,false);
   for(let j=1;j<floors;j++){
     if(j===1&&steps)arch(-w*.236,3.46,.642,1.89,.348,paint,true);
     else arch(-w*.236,j*3.48+1.06,.435,.986,.244,paint,false);
     arch(w*.267,j*3.48+1.06,.42,1.07,.255,paint,false);
     stone.pad(paint,0,j*3.48-.135,.081,w,.23,.37)
   }
   if(steps){
     const a=-w*.235;
     stone.pad(paint,a,-.36,.842,1.821,7.72,1.979);
     for(let j=0;j<15;j++){
       const rise=(15-j)*.232,w=1.954+j*.296;
       stone.pad(j%3?paint:chalk,a,rise*.5-.71,w,1.71,rise+1.42,.356)
     }
     block(a,3.11,1.72,6.24);
     line(umber,a-.82,4.243,1.62,a-.82,.732,6.28,.046);
     for(let j=0;j<4;j++)box(umber,a-.82,3.75-j*1.15,1.63+j*1.536,.073,1.06,.073)
   }
   if(dome){
     const r=min(w,depth)*.398;
     stone.pot(chalk,0,top+.213,-depth*.49,r+.14,.442,r+.14);
     stone.part(bowl,paint,0,top+.4,-depth*.49,r,r*.86,r);
     pot(steel,0,top+.51+r*.86,-depth*.49,.182,.284,.182)
   }else{
     stone.pad(paint,.57,top+.47,-2.58,2.412,.934,1.91);
     for(let k=0;k<4;k++)box(iron,.57,top+.188+.179*k,-1.602,1.514,.078,.093);
     dish(.57,top+1.61,-2.58,.861+rand()*.613)
   }
   antenna(w*.36,top,-1.1,.68+rand()*.83);
   // Evaporators, drainpipes and dark intake slots break up the blank corners.
   const e=w*.37;
   line(iron,e,-.16,.146,e,top-.49,.146,.072);
   line(steel,e-.21,.07,.186,e-.21,2.554,.186,.051);
   box(clay,e-.119,2.723,.151,.469,.447,.274);
   for(let j=0;j<3;j++)box(shade,e-.126,2.602+.111*j,.311,.326,.052,.069);
   for(let j=0;j<4;j++)pot(steel,e,.373+.684*j,.146,.113,.106,.113);
   if(floors>1){
     stone.pad(paint,w*.248,4.441,.274,1.875,.241,.926);
     for(const a of sides)line(umber,w*.248+a*.699,3.897,.036,w*.248+a*.699,4.384,.69,.066);
     pot(umber,w*.248-.598,4.747,.453,.18,.379,.18);
     pot(clay,w*.248-.598,4.947,.453,.201,.062,.201)
   }
   const u=-w*.44;
   line(steel,u,-.55,.018,u,top+.57,.018,.104);
   for(let j=0;j<5;j++)pot(clay,u,top*j/4,.018,.159,.14,.154);
   for(let j=-1;j<=1;j++)box(umber,u+.684+j*.23,top-.424,.164,.124,.138,.621)
 }
 // A staggered pair of streets, with gaps to enter from the east or west.
 for(const s of sides){
   house(s*10.14,18.46+s*1.74,0,7.97,6.28,s<0?2:1,true,s<0);
   house(s*10.76,6.44,-s*half,7.71,7.3,s>0?2:1,s<0,s>0);
   house(s*15.96,-5.923,-s*half,10,7.89,2,true);
   house(s*14.357,-16.43,-s*half,10.135,6.487,s>0?3:1,s>0);
   house(s*25.57,14.52,0,10.968,8.13,2,s>0,s>0);
   house(s*26.554,2.202,0,7.6,7.34,1,true);
   house(s*23.659,-12.44,0,8.81,7.462,2,true);
   house(s*9.61,-23.63,0,9.215,7.815,s<0?2:1,true);
   yield;
 }
 // Tiered wind towers rise behind the narrow alleys.
 for(const [x,z,r,tall] of [[-16.24,12.3,1.942,10.53],[18.172,9.13,2.188,8.21],[-25.53,-19.82,2.34,13.042],[24.314,-24.817,2.979,11.63],[-5.647,-29.55,1.781,8.57],[15.586,-25.691,1.877,12.41]]){
   frame(x,ground(x,z),z);block(0,0,1.874*r,1.874*r);
   stone.part(taper,chalk,0,(tall-2)*.5,0,r,2+tall,r);
   stone.pot(ivory,0,tall-.504,0,.742*r,1.147,r*.742);
   for(let i=0;i<12;i++){
     const a=i*PI/6;
     box(shade,.753*r*sin(a),tall-1.329,.753*r*cos(a),.186,.796,.104,0,a);
     box(clay,.761*r*sin(a),tall-1.729,.761*r*cos(a),.297,.096,.261,0,a)
   }
   stone.part(bowl,ivory,0,tall+.028,0,.661*r,.627*r,.661*r)
 }
 // Dyed canvas over the citrus stalls. The fabric sags in two directions.
 function market(x,z,turn,cloth){
   frame(x,ground(x,z),z,turn);
   const halfWidth=2.341;
   for(const s of sides){
     const a=s*halfWidth;
     line(iron,a,-.2,2.61,a,3.3,2.61,.054);
     line(brass,a,3.19,2.61,a,3.72,-.617,.042);
     block(a,2.61,.1,.1)
   }
   const at=(u,v)=>[(u*2-1)*halfWidth,3.12+v*.6-.44*sin(v*PI)-.28*sin(u*PI)+.049*sin(u*17*PI),2.61-3.21*v];
   for(let j=0;j<24;j++){
     const a=j/24,b=(j+1)/24,c=j===1||j===22?ivory:cloth;
     for(let i=0;i<6;i++)sheet(c,at(a,i/6),at(b,i/6),at(b,(i+1)/6),at(a,(i+1)/6));
     const [l,k,w]=at(a,0),[r,t]=at(b,0);
     sheet(j%4?cloth:chalk,[l,k,w],[r,t,w],[r,t-.17,w],[l,k-.24,w])
   }
   box(umber,0,.413,1.312,3.64,1.109,1.149);block(0,1.312,3.64,1.149);
   for(let i=-3;i<4;i++)box(i%2?clay:brass,0,.965,1.312+i*.176,3.82,.148,.167);
   // A back-lit run of bulbs along the stall and a brass task lamp
   // on either side tie the counter to the warm pools in the light bake.
   line(iron,-1.85,2.44,1.98,1.85,2.44,1.98,.023);
   for(const s of sides){
     const x=s*1.14;
     line(iron,x,2.93,1.98,x,2.36,1.98,.024);
     part(bowl,0x654028,x,2.267,1.98,.22,.158,.22);
     light.pot(0xffd69b,x,2.255,1.98,.173,.023,.173);
     light.part(ball,ivory,x,2.233,1.98,.061,.078,.061)
   }
   // Braced planks, counter lip, iron straps and the hanging scale.
   for(let k=0;k<15;k++){
     const a=(k-7)*.237;
     box(k%4===0?0x76523b:k%3?0x543e32:0x48342c,a,.436,1.906,.223,1.048,.059)
   }
   for(const y of [.19,.816])box(brass,0,y,1.956,3.7,.064,.078);
   for(const a of [-1.77,-.59,.59,1.77]){
     box(iron,a,.5,1.986,.061,.967,.075);
     for(const y of [.19,.816])part(ball,brass,a,y,2.032,.025,.025,.013)
   }
   for(let i=-1;i<=1;i++){
     const a=i*1.203;
     box(iron,a,1.078,1.879,.426,.182,.059);
     box(chalk,a,1.078,1.914,.374,.129,.023);
     for(let k=0;k<4;k++)box(umber,a-.113+k*.053,1.078,1.932,.021,k===1?.092:.05,.016)
   }
   const panX=1.644;
   line(iron,panX,3.23,2.39,panX,2.353,2.39,.014);
   for(const i of [-1,1])line(brass,panX,2.353,2.39,panX+i*.271,1.806,2.39,.01);
   pot(brass,panX,1.792,2.39,.303,.054,.303);
   pot(iron,panX,1.758,2.39,.247,.033,.247);
   for(let j=-1;j<2;j++){
     const a=1.192*j;
     if(x>0){
       // Bound charts, unrolled maps and a route marked in red ink.
       if(j>0){
         box(chalk,a,1.069,1.286,1.067,.038,.868);
         for(let i=0;i<9;i++)box(red,a-.411+.092*i,1.094,1.319+.181*sin(.791*i),.061,.014,.03)
       }else for(let k=-2;k<=2;k++){
         const l=.798+rand()*.246;
         pot(k%2?ivory:chalk,a+.218*k,1.146,1.289,.103,l,.103,half);
         pot(umber,a+.218*k,1.146,1.289,.108,.084,.108,half);
         pot(clay,a+.218*k,1.146,1.294+l*.5,.059,.023,.059,half)
       }
       continue
     }
     pot(iron,a,1.102,1.311,.526,.198,.526);
     for(let i=0;i<23;i++){
       const r=.418*Math.sqrt(i/23),k=.095+.029*rand();
       const u=a+r*sin(i*2.4),v=1.368-.381*r,w=1.3+r*cos(i*2.4);
       const fruit=new T.Color([0xc94513,0xf49d18,0x9c5189][j+1]).multiplyScalar(.8+.2*sin(i*7.3));
       wares.part(ball,fruit,u,v,w,k,k*.935,k);
       if(i%2){
         wares.part(ball,0x48522a,u+.016,v+k*.93,w,.053,.011,.031,0,i*.6,.148);
         wares.line(umber,u,v+k*.88,w,u+.012,v+k+.027,w,.008)
       }
     }
   }
 }
 market(-10.64,6.37,half,red);
 market(10.14,20.56,0,blue);
 market(-25.57,14.88,0,blue);
 yield;
 frame();
 // A strand of paper shades hung between the roofs. Each lantern swings in the
 // breeze and kicks visibly when a skiff blasts down the market street.
 function cord(x,z,a,b,level){
   let p;
   for(let i=0;i<=32;i++){
     const f=i/32,u=x+(a-x)*f,w=z+(b-z)*f,y=level-1.026*sin(PI*f);
     if(p)line(iron,...p,u,y,w,.012);
     p=[u,y,w];
     if(i%3===1)shades.push({x:u,y,z:w,tint:i%2?0xff9457:0xffdc93,phase:i*.91+x*.1,lift:0,speed:0})
   }
 }
 cord(-9.34,14.749,9.47,16.36,6.427);
 line(steel,9.47,2.99,16.36,9.47,6.52,16.36,.051);
 cord(-11.738,6.48,-17.501,-6.08,4.572);
 // Articulated hanging paper shades across both Sunport cords in one instanced draw.
 const shadeGeo=(()=>{
   const pos=[],col=[],idx=[],colTmp=new T.Color(),m=new T.Object3D();
   const add=(g,tint,y,sx,sy,sz)=>{
     m.position.set(0,y,0);m.rotation.set(0,0,0);m.scale.set(sx,sy,sz);m.updateMatrix();
     appendPart(pos,col,idx,g,m.matrix,colTmp.set(tint))
   };
   const wireStem=new T.CylinderGeometry(1,1,1,6);
   add(wireStem,iron,-.109,.018,.217,.018);
   add(drum,umber,-.219,.133,.054,.133);
   add(drum,0xffffff,-.369,.115,.266,.115);
   add(drum,iron,-.529,.101,.055,.101);
   wireStem.dispose();
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));
   g.setIndex(idx);g.computeBoundingSphere();
   return g
 })();
 const shadeMesh=new T.InstancedMesh(shadeGeo,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),shades.length);
 shadeMesh.castShadow=false;shadeMesh.receiveShadow=false;
 const shadeCol=new T.Color();
 for(let i=0;i<shades.length;i++){
   const s=shades[i];
   d.position.set(s.x,s.y,s.z);d.rotation.set(0,0,0);d.scale.set(1,1,1);d.updateMatrix();
   shadeMesh.setMatrixAt(i,d.matrix);shadeMesh.setColorAt(i,shadeCol.set(s.tint))
 }
 shadeMesh.instanceMatrix.needsUpdate=true;
 if(shadeMesh.instanceColor)shadeMesh.instanceColor.needsUpdate=true;
 port.add(shadeMesh);
 // The radio pylons double as a pair of runway lights. No cables over the pad.
 function tower(x,z,k){
   const y=ground(x,z);
   frame(x,y,z);block(0,0,1.74,1.74);
   for(let j=0;j<4;j++){
     pot(j===2?red:ivory,0,.864+j*1.44*k,0,.803-.094*j,1.52*k,.803-.094*j);
     pot(iron,0,.207+j*1.44*k,0,.862-.094*j,.146,.862-.094*j)
   }
   for(let j=0;j<6;j++){
     const a=j*PI/3;
     line(steel,.93*sin(a),-.134,.93*cos(a),.594*sin(a),5.6*k,.594*cos(a),.083);
     box(chalk,.819*sin(a),1.602,.819*cos(a),.176,2.47,.237,0,a)
   }
   for(let j=0;j<5;j++)pot(j%2?black:chalk,0,(5.97+.16*j)*k,0,.613,.153,.613);
   antenna(0,6.52*k,0,k);
   light.pot(amber,0,6.122*k,0,.633,.083,.633)
 }
 tower(5.479,14.107,1.22);tower(-10.38,13.93,.89);
 // A pair of long-legged cargo handlers parked between jobs.
 function loader(x,z,turn){
   frame(x,ground(x,z),z,turn);block(0,0,2.48,2.117);
   pad(iron,0,2.51,0,1.956,1.24,1.516);
   pad(0xcc6325,0,3.014,0,1.94,.943,1.564);
   pad(black,0,3.131,.671,1.649,.524,.493);
   box(steel,0,3.131,.926,.064,.554,.081);
   pot(iron,0,3.55,0,.47,.178,.47);
   line(steel,-.653,3.36,0,-.719,4.411,0,.043);
   for(const s of sides){
     const a=.779*s;
     line(iron,a,2.42,.171,a,1.193,-.632,.232);line(steel,a,1.329,-.614,a,.37,.277,.197);
     line(brass,a-.14,2.051,.186,a-.14,.279,.292,.083);
     pad(iron,a,.218,.186,.76,.429,1.43);
     part(drum,0xd49039,a,1.216,-.61,.319,.513,.319,0,0,half);
     pad(chalk,a,1.786,-.168,.605,.932,.49,.539);
     pot(steel,a,2.608,1.252,.103,1.961,.103);
     box(iron,a,1.414,1.248,.141,2.161,.22);
     box(brass,a,.358,1.891,.212,.123,1.503);
     light.box(amber,a,2.38,.829,.267,.181,.107)
   }
 }
 loader(-10.558,-1.12,.493);loader(24.715,17.713,-.69);
 frame();
 // A scorched metal pad with a broken outer ring, inset approach lights and a clear centre lane.
 const padY=base+.029;
 metal.part(new T.CylinderGeometry(11.38,11.382,.101,64),0x6b5950,0,padY-.054,-10,1,1,1);
 for(let j=0;j<72;j++){
   const a=j*PI/36;
   for(const r of [8.891,10.996]){
     box(j%3?(r>10?chalk:steel):iron,r*sin(a),padY,-10+r*cos(a),r*.082,.018,.177,0,a)
   }
   if(j%4===0){
     box(iron,10.563*sin(a),padY,-10+10.563*cos(a),.698,.05,.334,0,a);
     light.box(amber,10.563*sin(a),padY+.03,-10+10.563*cos(a),.526,.021,.137,0,a)
   }
 }
 for(const s of sides){
   for(let j=0;j<6;j++){
     const z=1.798+j*3.281,x=s*3.47;
     pot(iron,x,ground(x,z)+.034,z,.261,.135,.261);
     light.pot(j%2?ice:amber,x,ground(x,z)+.131,z,.165,.061,.165)
   }
   // A row of freight cases outside the customs office.
   for(let j=0;j<5;j++){
     if(j===3&&s>0)continue;
     const x=s*(6.727+1.19*(j%3)),z=1.462,y=.555+1.003*Math.floor(j/3);
     pad(j%2?umber:steel,x,y,z,1.14,.967,.97);
     for(const a of sides)box(iron,x+a*.426,y,z,.1,.985,1);
     box(j%2?ivory:amber,x,y+.088,z+.49,.375,.197,.024);
     for(const a of sides){
       box(iron,x,y+a*.441,z+.49,1.127,.072,.063);
       box(black,x+a*.429,y+.229,z+.509,.125,.22,.042);
       box(brass,x+a*.429,y+.219,z+.532,.087,.114,.025);
       for(const b of sides)box(steel,x+a*.459,y+b*.383,z+.528,.155,.021,.029)
     }
     for(let k=0;k<10;k++)box(umber,x-.129+.029*k,y+.086,z+.505,.008+.009*Math.abs(sin(k*7)),k===3?.114:.083,.009)
     if(j<3)block(x,z,1.14,.97)
   }
 }
 block(0,-10.18,8.94,12.61);
 for(const s of sides)block(s*7.201,-9.77,4.64,9.43);
 yield;
 const waresMesh=wares.mount(port,linenFinish);
 if(mobile&&waresMesh)waresMesh.castShadow=false;
 const freight=weather(enamel.clone(),reliefMap(T,scene,plate),2.66,1.88,1.27);
 stone.mount(port,plaster);metal.mount(port,freight);light.mount(port,lit);
 yield;
 const {shuttle,ramp,fans}=mailShuttle(T,scene,yard);
 port.add(shuttle);shuttle.position.set(0,base,-10);
 // The ridge reveals the port long before its people come into view.
 // Compile that first view without reparenting the ship or warming faces.
 const skyline=new T.Group();
 skyline.children=port.children.slice();
 const cornea=new T.SphereGeometry(1,20,12),tusk=new T.CylinderGeometry(.006,.021,.073,11);
 // Visitors from the shoals. Each silhouette has its own fabric, face and gesture.
 function alien(id,name,text,x,z,heading){
   const seller=id===0,mapper=id===1;
   const [skin,cheek,robe,scarf]=[
     [0x915569,0xb67c70,0xe7c09d,0x8d3824],
     [0x4b6653,0x8a9162,0xc1a77d,0x31414b],
     [0x895436,0xb67349,0x695447,0x4b2f2a]
   ][id];
   function joint(parent,a=0,b=0,w=0){
     const g=new T.Group();parent.add(g);g.position.set(a,b,w);return g
   }
   const root=joint(port,x,ground(x,z),z),chest=joint(root,0,.793),head=joint(chest,0,.768,.028);
   root.scale.setScalar([.992,1.133,.799][id]);root.rotation.y=heading;
   const eyeGroup=joint(head,0,.119,.177);
   const oval=(tint,x,y,z,a,b,r,roll=0)=>part(ball,tint,x,y,z,a,b,r,0,0,roll);
   // Vertical pleats widen at the hem and gather under a leather belt.
   function linen(tint,rows){
     let last;
     for(const [y,w,f] of rows){
       const ring=Array.from({length:36},(_,j)=>{
         const a=tau*j/36,r=w+.014*sin(13*a+y*2);
         return [sin(a)*r,y+.014*cos(a*3),cos(a)*r*f]
       });
       if(last)for(let j=0;j<36;j++)sheet(tint,last[j],ring[j],ring[(j+1)%36],last[(j+1)%36]);
       last=ring
     }
   }
   for(const s of sides){
     oval(umber,.128*s,.082,.035,.115,.09,.185);
     pot(iron,s*.131,.248,0,.098,.322,.098)
   }
   linen(robe,[[.951,.226,.82],[.664,.302,.85],[.228,.377,.88]]);
   linen(scarf,[[.283,.38,.88],[.224,.388,.887]]);
   metal.mount(root,linenFinish);
   linen(robe,[[.634,.187,.86],[.528,.314,.724],[.373,.289,.852],[.188,.217,.828],[-.025,.27,.878]]);
   oval(scarf,0,.61,-.055,.357,.155,.282);
   for(let j=0;j<3;j++)oval(scarf,0,.534+j*.046,.108,.331-j*.017,.078,.181,j%2?.195:-.11);
   pot(umber,0,.108,0,.274,.121,.249);box(brass,0,.109,.25,.123,.079,.016);
   for(const s of sides){
     line(brass,s*.215,.513,.216,0,.296,.277,.009);
     pad(umber,s*.19,.049,.188,.105,.163,.084);
     box(brass,s*.193,.076,.234,.077,.016,.017)
   }
   oval(mapper?ice:brass,0,.297,.284,.041,.058,.017);
   if(!seller&&!mapper){
     pad(umber,0,.291,-.273,.568,.627,.298);
     pot(brass,.247,.562,-.252,.092,.646,.092);
     box(iron,.247,.897,-.252,.131,.198,.109)
   }
   metal.mount(chest,linenFinish);
   const arms=sides.map(s=>{
     const arm=joint(chest,.254*s,.502,.039);
     oval(robe,s*.07,-.157,.02,.132,.27,.157,.194*s);
     oval(robe,s*.068,-.292,.143,.123,.137,.196);
     pot(scarf,s*.066,-.279,.265,.124,.089,.139,half);
     oval(skin,s*.067,-.283,.36,.083,.069,.102);
     for(let j=-1;j<2;j++)oval(cheek,.063*s+j*.039,-.285,.429,.024,.031,.061);
     metal.mount(arm,linenFinish);return arm
   });
   part(cornea,skin,0,.093,-.01,mapper?.299:.322,mapper?.37:.303,.273);
   part(cornea,cheek,0,-.022,.149,.237,.173,.166);
   // A projecting muzzle, two short nostrils and a crease below each cheekbone.
   part(cornea,cheek,0,.006,.291,.084,.044,.038);
   for(const j of sides){
     oval(cheek,j*.092,-.062,.268,.052,.021,.024,-.43*j);
     oval(skin,j*.035,.004,.318,.03,.021,.012,.36*j);
     for(let k=0;k<5;k++){
       const h=.003+.002*cos(k*2.64);
       oval(skin,j*(.074+.013*k),.009-.021*(k%2),.306-.006*k,h,h,.004)
     }
   }
   const lip=joint(head,0,-.072,.299);
   const voice=batch();
   voice.part(cornea,0x240f12,0,0,.002,.091,.009,.014);
   voice.part(cornea,skin,0,-.013,-.003,.088,.007,.017);
   voice.part(cornea,0x703428,0,-.005,.012,.053,.002,.004);
   voice.mount(lip,linenFinish);
   for(const s of sides){
     oval(cheek,s*.16,.009,.19,.117,.068,.093);
     oval(shade,s*.037,.006,.329,.014,.007,.006,.43*s);
     if(seller){
       line(skin,s*.172,.286,0,s*.341,.522,-.044,.024);
       oval(cheek,s*.344,.523,-.044,.066,.072,.063);
       oval(scarf,s*.299,.078,.006,.06,.103,.088);
       pot(brass,s*.329,-.037,.011,.028,.148,.028);
       for(let j=0;j<9;j++){
         const a=.084+j*.015;
         oval(j%4?0x9f68a3:0xe5b9af,s*a,-.018+.013*sin(3*j),.311-.078*j/8,.012,.008,.006)
       }
     }else if(mapper){
       for(let j=0;j<4;j++){
         const a=s*(.417-.033*j),y=.317-.108*j;
         oval(j%2?0x333a39:0x605938,s*.286,y-.063,0,.077,.253-j*.028,.069,-s*(.689+j*.375));
         line(cheek,s*.21,y-.085,.054,a,y+.019,.04,.014)
       }
       for(let j=-1;j<=1;j++)oval(cheek,j*.077,.387-.022*abs(j),.052,.051,.119,.066);
     }else{
       oval(skin,s*.302,.166,-.011,.116,.198,.098,-s*.773);
       oval(umber,s*.349,.19,.045,.056,.091,.034,-s*.773);
       part(tusk,0xcdbb94,s*.072,-.102,.309,.866,1,.742,PI-.17,0,-s*.15);
       oval(scarf,s*.249,.268,-.11,.169,.187,.222);
       line(shade,s*.31,.161,.112,s*.121,.163,.298,.034)
     }
   }
   if(!seller&&!mapper){
     oval(scarf,0,.403,-.057,.367,.172,.318);
     oval(iron,0,.341,.128,.31,.079,.164);
     for(const s of sides){
       for(let j=0;j<6;j++){
         const a=.28+j*.195;
         line(scarf,s*.363*sin(a),.373,.314*cos(a)-.043,s*.363*sin(a+.215),.373,.314*cos(a+.215)-.043,.01);
         oval(brass,s*.271*sin(a),.306,.294-.103*(1-cos(a)),.003,.006,.003)
       }
       part(cornea,0xad8250,s*.268,.113,.182,.032,.039,.016);
       line(iron,s*.078,.317,.261,s*.223,.264,.197,.018)
     }
     for(let j=0;j<3;j++)box(brass,j*.041-.037,.351,.292,.019,.062,.014,0,0,-.304)
   }
   const eyes=seller?[-1,0,1]:sides;
   for(const j of eyes){
     const a=j*(seller?.14:.126),y=.119+(j?0:.137);
     oval(skin,a,y+.022,.17,.119,.118,.126);
     part(cornea,shade,a,y,.223,.104,.085,.076);
     part(cornea,cheek,a,y-.053,.243,.099,.046,.061,0,0,-.18*j);
     part(cornea,skin,a,y+.069,.241,.119,.048,.077,0,0,.17*j);
     part(cornea,cheek,a,y+.09,.243,.101,.023,.054,0,0,.13*j);
     for(let k=0;k<3;k++){
       const w=.124+k*.019;
       oval(k===2?skin:cheek,a+j*w*.74,y+.045-k*.028,.23-.024*k,.024,.014,.032,.27*j)
     }
   }
   metal.mount(head,linenFinish);
   // Use the same curved patch and UVs for every eye in a single draw.
   const gaze=new T.Vector3(1,0,0),surface=cornea.attributes.position,coords=[];
   for(const j of eyes){
     part(cornea,skin,j*(seller?.14:.126),j?0:.137,.087,.089,.078,.062);
     for(let i=0;i<surface.count;i++)coords.push(.5+.5*surface.getX(i),.5+.5*surface.getY(i))
   }
   const shell=metal.mount(eyeGroup,quayEyes(T,gaze,seller?0x977342:mapper?0x9f7934:0xa56827));
   shell.geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2));
   if(seller){
     sample=joint(arms[1],.067,-.167,.409);
     sample.visible=!api.storage?.getItem('km.vell.fruit');
     oval(0x943876,0,0,0,.098,.097,.098);
     line(umber,0,.083,0,.016,.131,.006,.009);
     oval(0x585e25,.04,.103,.008,.052,.011,.029,.17);
     oval(0x697832,-.031,.097,-.009,.046,.009,.025,-.24);
     metal.mount(sample,linenFinish)
   }
   // Taro folds the route in thirds. The pin by the red ring is
   // west of the port and further south, on the Singing Flats.
   let chart;
   if(mapper){
     chart=joint(arms[1],.056,-.253,.422);
     const point=(u,v,r=0)=>[.013-.462*u,.028+.281*(v-.5),.012+.064*abs(u*3-Math.round(u*3))+r];
     const stroke=(t,a,b,w)=>line(t,...point(...a,.003),...point(...b,.003),w);
     for(let j=0;j<6;j++){
       const u=j/6,r=u+1/6;
       sheet(j%2?0xbe955f:0xe0bd81,point(u,0),point(r,0),point(r,1),point(u,1));
       for(const y of [.047,.953])stroke(umber,[u,y],[r,y],.0018);
       for(let h=0;h<2;h++){
         const x=u+.046+.079*h,y=.58+.155*sin(j*3+h*4);
         stroke(0x9c7441,[x-.043,y],[x,y+.06],.003);
         stroke(0x9c7441,[x,y+.06],[x+.042,y],.003)
       }
     }
     for(let j=0;j<17;j++){
       const u=j/16;
       const [a,b,z]=point(.249+.548*u,.796-.569*u+.076*sin(2*PI*u),.004);
       oval(0x673d29,a,b,z,.005,.005,.002)
     }
     const ring=i=>[.796+.065*cos(i*PI/8),.228+.108*sin(i*PI/8)];
     for(let j=0;j<16;j++)stroke(red,ring(j),ring(j+1),.005);
     for(let j=0;j<3;j++)box(umber,-.102+.023*j,.117,.041,.013,.04-.008*j,.007);
     metal.mount(chart,linenFinish)
   }
   let present=0,syllable=0,glance=0,offer=0,peek=0,shield=0;
   function pose(dt,t,speed,turn,attention,speech=0,dust=0){
     shield+=(dust-shield)*(1-Math.exp(-dt*(dust>shield?12:3.8)));
     const brace=min(1,shield*1.25);
     const diff=turn+PI-root.rotation.y;
     syllable+=(speech-syllable)*(1-Math.exp(-dt*21));
     lip.scale.y=1+2.1*syllable;
     lip.position.y=-.071-.012*syllable;
     lip.scale.x=1-.32*syllable;
     root.rotation.y+=atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*(dust>.15?7.5:4)));
     const age=api.spokenTime(name);
     const aside=age>0&&(mapper?age>2.24&&age<3.87:!seller&&age>1.35&&age<2.36);
     glance+=((aside&&!api.reduced?1:0)-glance)*(1-Math.exp(-dt*6));
     offer+=((seller&&sample.visible&&age>.2&&age<2.38&&!api.reduced?1:0)-offer)*(1-Math.exp(-dt*6));
     // Rook listens over the shoulder nearest the slats. Pick a side
     // once per glance so walking behind him can't snap his neck around.
     if(id===2&&glance<.12){
       const yaw=atan2(cargo.position.x-x,cargo.position.z+.51-z)-root.rotation.y;
       peek=max(-1.14,min(1.14,atan2(sin(yaw),cos(yaw))))
     }
     const idle=1-.73*attention,look=(mapper?.75:peek)*glance;
     head.rotation.set(.057*sin(t*1.78+id)-attention*.056+.037*syllable-(mapper?.3:.198)*glance+.159*offer+.22*brace,.136*idle*sin(t*1.316)+look*.71-.24*brace,.046*cos(t*1.1)-.1*offer+.12*brace);
     chest.rotation.set(.16*brace,look*.29,-.07*brace);
     chest.position.y=.793+.013*sin(t*2.05)-.048*brace;
     const blink=api.reduced?0:max(0,min(1,(sin(t*1.635+id)-.989)*117));
     const squint=max(blink,.58*brace);
     gaze.set(1-squint,.207*look+.047*sin(3.1*t+id),-.17*offer+.067*glance+.024*sin(2.4*t));
     arms[0].rotation.x=-.104-.079*sin(t*2)-attention*.346-.45*glance-1.15*brace;
     arms[0].rotation.z=-.047-attention*.205-.24*brace;
     if(seller)present+=((sample.visible?attention:0)-present)*(1-Math.exp(-dt*4));
     arms[1].rotation.x=-.187-.107*sin(t*1.369)-.049*syllable-(seller?.287*present+.265*offer:0)-.28*brace;
     arms[1].rotation.y=seller?-.124*present:0;
     if(seller)sample.rotation.x=-arms[1].rotation.x;
     if(chart){
       const old=present;
       present+=(attention-present)*(1-Math.exp(-dt*5));
       if(old<.38&&present>=.38)api.foley('paper');
       const gust=api.reduced?0:.072*sin(t*4.3)+.14*glance*sin(t*10.47)+.34*brace*sin(t*19.4);
       arms[1].rotation.x-=.257*present;
       chart.rotation.set(-arms[1].rotation.x-.18+.85*(1-present)+gust,-.14-.18*glance+.22*brace,.074-.102*glance+gust*.31);
       head.rotation.x+=.147*present*(1-glance)
     }
   }
   crew.push({name,text,root,pose,x,z,home:heading-PI,alien:true})
 }
 yield;
 alien(0,'Vell','The purple ones let you see tomorrow. They’re half price on Thursdays.',-7.112,6.439,half);
 alien(1,'Taro','I can sell you a map of the dunes. It’s accurate until the wind picks up.',8.869,23.31,-.517);
 alien(2,'Rook','If customs asks, that crate’s full of socks. Don’t let it hear you say that.',6.467,2.851,-.723);
 function resident(id,name,text,x,z){
   const rig=villager(T,id,id===4,id===0,cast);port.add(rig.root);rig.root.position.set(x,ground(x,z),z);
   crew.push({...rig,name,text,x,z})
 }
 yield;
 resident(0,'Nila','The ramp’s open. If they ask, you’re delivering ice.',-4.03,2.445);
 yield;
 resident(4,'Oren','I bought a window seat. They gave me a window.',5.477,9.753);
 yield;
 // A small stowaway rocks the top crate whenever visitors approach Rook.
 const cargo=new T.Group();port.add(cargo);cargo.position.set(6.727,1.067,1.462);
 pad(0xb5653f,0,.494,0,1.141,.968,.971);
 for(const a of sides){
   box(iron,a*.426,.49,0,.1,.983,1);
   box(steel,0,.49+a*.431,.49,1.126,.075,.064);
   box(brass,a*.426,.692,.503,.152,.231,.046);
   box(shade,a*.426,.699,.526,.082,.133,.018);
   pad(steel,a*.426,.674,.546,.094,.124,.039);
   line(black,a*.49,.684,.565,a*.361,.684,.565,.011);
   for(const y of [.624,.714])line(brass,a*.467,y,.57,a*.385,y,.57,.005);
   for(const x of [.37,.482])line(steel,a*x,.654,.557,a*x,.72,.557,.009);
   for(const y of [.059,.249,.818,.919]){
     pot(black,a*.425,y,.54,.012,.008,.012,half);
     box(brass,a*.425,y,.544,.017,.003,.003,0,0,a*2.86*y)
   }
   for(const y of [.059,.249,.818,.919])pot(iron,a*.425,y,.523,.019,.031,.019,half);
   for(const y of [.123,.858])box(0xf0cea0,0,y,.486,.744,.015,.012);
 }
 // Scuffed vent frame, proud brass lips and a baggage ticket marked
 // with a single striped sock. Rook swears that's the full manifest.
 pad(0x3b3332,0,.534,.493,.713,.421,.033);
 for(let j=0;j<3;j++){
   const y=.4+.133*j;
   box(0x0f0d10,0,y,.512,.624,.089,.022);
   if(j!==2)box(0xba8758,0,y+.052,.536,.64,.018,.087,-.171);
   box(steel,0,y-.049,.53,.63,.011,.052);
   for(const s of sides){
     pot(black,.333*s,y,.523,.017,.014,.017,half);
     pot(brass,.333*s,y,.531,.01,.011,.01,half);
     box(shade,.333*s,y,.538,.012,.003,.001,0,0,y*8*s)
   }
 }
 box(0xf3d497,.032,.228,.5,.357,.128,.021,0,0,-.041);
 for(let k=0;k<33;k++)box(shade,-.008+.006*k,.192-k*.00025,.514,.002+.003*abs(sin(k*7)),k%3?.033:.042,.005);
 for(const a of sides)pot(iron,.032+a*.16,.263-a*.006,.512,.006,.007,.006,half);
 box(red,-.085,.243,.515,.046,.078,.006);
 pad(red,-.107,.209,.515,.086,.041,.007);
 for(const y of [.252,.264])box(ivory,-.085,y,.52,.048,.006,.006);
 for(let k=0;k<17;k++)box(clay,.26*sin(6.32*k+1.47),k%2?.78+.028*cos(k):.205+.078*cos(k),.486,.013+.045*abs(cos(k)),.003,.004,0,0,.322*cos(7*k));
 metal.mount(cargo,freight);
 // The stowaway pushes the lip open and knocks a sock loose.
 const visor=new T.Group(),tag=new T.Group();cargo.add(visor,tag);
 visor.position.set(0,.718,.497);tag.position.set(.438,.68,.593);
 pad(0xc49458,0,0,.042,.64,.02,.089);
 line(brass,-.316,.002,.087,.316,.002,.087,.005);
 for(const x of [-.25,-.21,.21,.25])line(iron,x-.012,0,0,x+.012,0,0,.014);
 const visorMesh=metal.mount(visor,freight);
 if(mobile&&visorMesh)visorMesh.castShadow=false;
 line(0x9a6643,0,0,0,.001,-.145,0,.004);
 for(const s of sides)line(0x9a6643,.001,-.145,0,.039*s,-.18,0,.004);
 pad(red,0,-.193,0,.098,.037,.009);pad(red,0,-.234,0,.039,.106,.009);
 pad(red,-.019,-.279,0,.076,.033,.01);pad(0xe8c6a3,-.056,-.279,0,.018,.033,.009);
 for(const y of [-.212,-.23])box(ivory,0,y,.005,.039,.008,.002);
 const tagMesh=metal.mount(tag,freight);
 if(mobile&&tagMesh)tagMesh.castShadow=false;
 const label=document.createElement('canvas');label.width=256;label.height=64;
 const ink=label.getContext('2d');
 ink.fillStyle='#ceae80';ink.fillRect(0,0,256,64);ink.fillStyle='#401e13';ink.font='bold 23px monospace';
 ink.fillText('SUNPORT   08',5,21);ink.font='bold 31px monospace';ink.fillText('SOCKS',5,53);
 ink.strokeStyle=ink.fillStyle='#982e11';ink.lineWidth=3;ink.strokeRect(122,24,130,34);ink.font='bold 22px monospace';ink.fillText('12 PAIRS',134,49);
 const stamp=new T.CanvasTexture(label);stamp.colorSpace=T.SRGBColorSpace;stamp.anisotropy=4;
 const slip=new T.Mesh(new T.PlaneGeometry(.21,.056),new T.MeshBasicMaterial({map:stamp}));
 slip.position.set(.09,.25,.513);slip.rotation.z=-.041;cargo.add(slip);
 // Two eyes peer through the louvres when the passenger hears a knock.
 const hatch=new T.Group();cargo.add(hatch);hatch.position.set(0,.665,.512);
 for(const s of sides){
   light.part(ball,0x74341c,s*.096,0,.002,.055,.039,.021);
   light.part(ball,amber,s*.096,0,.007,.051,.036,.022);
   light.part(ball,0xf38b33,s*.096,0,.019,.036,.035,.013);
   light.part(ball,black,s*.096,0,.029,.018,.033,.009);
   light.part(ball,ivory,s*.096-.009,.014,.037,.007,.007,.003);
   light.part(ball,0xf8d589,s*.096+.015,-.009,.036,.003,.003)
 }
 light.mount(hatch,lit);
 let curious=0;
 const tap=at=>at<0?0:sin(at*35)*Math.exp(-at*11);
 yield;
 const walkers=[villager(T,3,true),villager(T,2,true)];
 walkers[0].route='Saltwell';walkers[1].route='Red Steps';
 for(const walker of walkers)port.add(walker.root);
 // Ground shadows soften near the boots. Keep them in one draw while traders pass.
 const people=[...crew,...walkers],patch=new T.CircleGeometry(1,16).rotateX(-half);
 const tint=new Float32Array(patch.attributes.position.count*4);
 tint.set([.036,.011,.005,.75]);
 patch.setAttribute('color',new T.BufferAttribute(tint,4));
 const feet=new T.InstancedMesh(patch,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),people.length*2);
 feet.frustumCulled=false;port.add(feet);
 skyline.children.push(cargo,feet);
 function contacts(){
   let count=0;
   for(const {root} of people){
     if(!root.visible)continue;
     const {x,y,z}=root.position;
     d.rotation.set(0,root.rotation.y,0);d.position.set(x,y+.021,z);d.scale.set(.456,1,.333);
     d.updateMatrix();feet.setMatrixAt(count++,d.matrix);
     d.rotation.set(0,.523,0);d.position.set(x+.279,y+.019,z+.465);d.scale.set(.309,1,1.093);
     d.updateMatrix();feet.setMatrixAt(count++,d.matrix)
   }
   feet.count=count;feet.instanceMatrix.needsUpdate=true
 }
 function blocked(x,z,physical=true){
   const u=x-sx,w=z-sz;
   if(abs(u)>34||abs(w)>34)return false;
   for(const [a,b,r,t] of walls)if(abs(u-a)<r&&abs(w-b)<t)return true;
   return physical&&crew.some(person=>(person.x-u)**2+(person.z-w)**2<.223)
 }
 function shoulder(x,z){
   let level=-Infinity;
   const u=x-sx,w=z-sz;
   if(abs(u)>34||abs(w)>34)return level;
   for(const {root} of people){
     if(!root.visible)continue;
     const p=root.position,d=(u-p.x)**2+(w-p.z)**2;
     if(d<4)level=max(level,p.y+2.06-.31*d)
   }
   return level
 }
 const cargoWakeState={lift:0,speed:0};
 let shadeClock=-1;
 function update(dt,t,player,ride,vx=0,vz=0){
   const x=player.x-sx,z=player.z-sz,distance=hypot(x,z);
   near=null;port.visible=distance<210;
   if(!port.visible){curious=0;return}
   let limit=ride?3.91:2.83;
   const skiffSpeed=hypot(vx,vz);
   const old=curious;curious=max(0,curious-dt);
   if(old>2.62&&curious<=2.62)api.foley('crateReply');
   // The passenger blinks behind the slats, then ducks back into the dark.
   hatch.visible=curious>0&&curious<2.66&&(api.reduced||abs(curious-1.21)>.059);
   if(hatch.visible)hatch.scale.y=api.reduced?1:min(1,curious*6,(2.66-curious)*8);
   hatch.position.x=api.reduced?0:.05*Math.tanh((curious-1.27)*6);
   const since=3.1-curious;
   const cargoGust=api.reduced?0:flutter(cargoWakeState,dt,wash(cargo.position.x-x,cargo.position.z-z,vx,vz));
   cargo.rotation.z=api.reduced?0:(curious?.052*(tap(since)-tap(since-.179)-tap(since-.48)+tap(since-.56)-tap(since-.764)):.024*sin(t*23)*max(0,cos(t*1.88))**6)+.038*cargoGust*sin(t*19);
   cargo.position.y=1.067+.49*abs(cargo.rotation.z);
   const open=min(1,max(0,(since-.412)*6.2),curious*5);
   visor.rotation.x=-.171-.89*(api.reduced?+hatch.visible:open*(1+.25*tap(since-.556)));
   const swing=u=>u<0?0:sin(u*6.72)*Math.exp(-u*1.91);
   tag.rotation.z=api.reduced?.062:.062-cargo.rotation.z+.08*sin(t*2.71)+.32*cargoGust
     +(curious?.49*(swing(since)+swing(since-.179)-swing(since-.48)-swing(since-.564)-swing(since-.764)):0);
   // Swing the overhead paper shades in the breeze and skiff wake.
   const moveShades=shadeClock<0||!mobile||t-shadeClock>=1/30;
   if(!api.reduced&&moveShades&&distance<56){
     const sDt=shadeClock<0?dt:mobile?min(.1,max(dt,t-shadeClock)):dt;
     shadeClock=t;
     for(let i=0;i<shades.length;i++){
       const s=shades[i];
       const lift=flutter(s,sDt,wash(s.x-x,s.z-z,vx,vz));
       d.position.set(s.x,s.y,s.z);
       d.rotation.set(.04*cos(t*2.1+s.phase)+.34*lift,0,.06*sin(t*2.4+s.phase)+.56*lift,'YXZ');
       d.scale.set(1,1,1);
       d.updateMatrix();
       shadeMesh.setMatrixAt(i,d.matrix)
     }
     shadeMesh.instanceMatrix.needsUpdate=true
   }
   for(let j=0;j<walkers.length;j++){
     const walker=walkers[j];
     walker.root.visible=distance<44;
     if(!walker.root.visible)continue;
     const time=api.reduced?0:t,lane=j?-15.354:12.581;
     const w=j?21.568:-10.016;
     walker.phase??=j*PI*.82;
     const stop=hypot(x-walker.root.position.x,z-w)<4.3;
     if(!api.reduced&&!stop)walker.phase+=dt*.229;
     const phase=walker.phase,u=lane+(j?4.53:2.384)*sin(phase);
     walker.root.position.set(u,ground(u,w),w);
     const gaze=stop||skiffSpeed>8&&hypot(u-x,w-z)<14?atan2(u-x,w-z):cos(phase)<0?half:-half;
     walker.pose(dt,time+j,api.reduced||stop?0:abs(cos(phase))*(j?1.04:.55),gaze,stop?1:0,0,wash(u-x,w-z,vx,vz,true));
     const dist=hypot(u-x,w-z);
     if(dist<limit){near=walker;limit=dist}
   }
   for(let j=0;j<dishes.length;j++)dishes[j].rotation.y=j*2.49+(api.reduced?0:.87*sin(t*.367+j));
   const crewTrack=skiffSpeed>8?14:6;
   for(let i=0;i<crew.length;i++){
     const p=crew[i];
     const dx=p.x-x,dz=p.z-z,dist=hypot(dx,dz);
     p.root.visible=dist<48;
     if(p.root.visible){
       const voice=api.mouth(p.name);
       p.pose(dt,api.reduced?0:t+p.x,0,dist<crewTrack?atan2(dx,dz):(p.home??PI+.64*Math.sign(p.x)),dist<(skiffSpeed>8?10:5.3)?1:0,voice,wash(dx,dz,vx,vz,true));
       if(dist<13)p.perform?.(dt,api.spokenTime(p.name),api.spokenLine,voice,0,api.reduced)
     }
     if(dist<limit){limit=dist;near=p}
   }
   contacts()
 }
 function use(){
   if(!near)return false;
   if(api.speaking||curious&&near.name==='Rook')return true;
   const {name,text,route}=near;
   if(route){api.route(route);api.foley('stamp');return true}
   const offer=(button,run)=>api.speak(name,text,button,run,false,'',.19);
   if(name==='Taro')offer('Mark the flats',()=>{
     api.storage.setItem('km.taro.map','1');
     api.route('The Singing Flats')
   });
   else if(name==='Rook')offer('Knock twice',()=>{
     api.storage.setItem('km.rook.crate','1');
     api.stopVoice();api.note('');curious=3.1;api.foley('knock')
   });
   else if(name==='Vell'&&!api.storage.getItem('km.vell.fruit')){
     offer('Try a purple one',()=>{
       api.storage.setItem('km.vell.fruit','1');sample.visible=false;api.foley('fruit');
       api.note('Tastes like an orange. You remember paying for it tomorrow.',3.8)
     })
   }else api.speak(name,text);
   return true
 }
 court?.light(port,true);
 const world=p=>p&&{x:p.root.position.x+sx,y:p.root.position.y,z:p.root.position.z+sz,name:p.name,height:1.68*p.root.scale.y,alien:p.alien};
 const figure=new T.Group();
 figure.children=[crew.find(p=>!p.alien)?.root,crew.find(p=>p.alien)?.root,crew.find(p=>!p.alien&&p.name==='Oren')?.root,walkers[0]?.root].filter(Boolean);
 return {shuttle,ramp,fans,update,blocked,shoulder,use,skyline,
   figure,
   leave(){curious=0;near=null},
   speaker:name=>world(crew.find(p=>p.name===name)),
   get focus(){return world(near)},
   get knocking(){return curious>0&&near?.name==='Rook'},
   get crate(){return cargo.position},
   get prompt(){return !near||api.speaking?'':near.route?'Ask for directions':'Talk to '+near.name}
 }
}

// The same transport boards at Sunport, crosses the freight lock and parks
// in Bay 01. Both scenes own their materials and can be discarded independently.
// Keep the eye socket fixed. The two lids meet over the cornea and
// the reflection follows the viewing angle during a glance.
function quayEyes(T,gaze,iris){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.85});
 material.onBeforeCompile=s=>{
   s.uniforms.gaze={value:gaze};s.uniforms.iris={value:new T.Color(iris)};
   s.vertexShader='varying vec2 socket;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     socket=uv*2.-1.;
   `);
   s.fragmentShader='varying vec2 socket;uniform vec3 gaze,iris;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 pupil=(socket-gaze.yz)*vec2(1.,.86);
     float radius=length(pupil),angle=atan(pupil.y,pupil.x+.00001);
     float fibres=sin(angle*46.+.7*sin(radius*27.+12.*angle))*.13+cos(angle*21.)*.09;
     vec3 glass=mix(iris*(1.+fibres-.42*radius),vec3(.087,.059,.038),smoothstep(.51,.59,radius));
     glass=mix(vec3(.004,.002,.003),glass,smoothstep(.29,.341,radius));
     float arch=sqrt(max(0.,1.-socket.x*socket.x));
     float slit=socket.y+.089-.061*socket.x;
     float rim=min(.64*arch*gaze.x-slit,.476*arch*gaze.x+slit);
     float openEye=smoothstep(.024,.066,rim);
     vec3 lid=diffuseColor.rgb*(.64+.29*arch+.086*cos(rim*19.+sin(socket.x*5.)));
     diffuseColor.rgb=mix(lid,glass,openEye)*(.33+.67*smoothstep(.01,.174,abs(rim)));
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=mix(.81,.21,openEye);
   `).replace('#include <opaque_fragment>',`
     vec3 sky=reflect(-normalize(vViewPosition),normal);
     float glint=pow(max(0.,dot(sky,normalize(vec3(-.52,.56,.77)))),112.);
     outgoingLight+=vec3(.62,.78,.97)*openEye*(.044*max(0.,sky.y)+.98*glint);
     outgoingLight+=diffuseColor.rgb*vec3(.26,.194,.156);
     #include <opaque_fragment>
   `)
 };
 return material
}

function shipyard(T){
 const cube=new T.BoxGeometry(),soft=new RoundedBoxGeometry(1,1,1,1,.12);
 const drum=new T.CylinderGeometry(1,1,1,16),wire=new T.CylinderGeometry(1,1,1,6);
 const v=new T.Vector3(),d=new T.Object3D(),c=new T.Color(),local=new T.Object3D();
 const enamel=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.56,metalness:.18});
 const lit=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide});
 // Bake all static parts per material. Rotating antennae and the ramp have their own pivots.
 function batch(){
   const pos=[],col=[],index=[];
   function add(g,tint){
     d.matrix.premultiply(local.matrix);
     appendPart(pos,col,index,g,d.matrix,c.set(tint))
   }
   function part(g,tint,x,y,z,w,b,l,rx=0,ry=0,rz=0){
     d.position.set(x,y,z);d.scale.set(w,b,l);d.rotation.set(rx,ry,rz,'YXZ');d.updateMatrix();add(g,tint)
   }
   const box=(...a)=>part(cube,...a),pad=(...a)=>part(soft,...a),pot=(...a)=>part(drum,...a);
   function line(tint,x,y,z,u,k,w,r){
     v.set(u-x,k-y,w-z);d.scale.set(r,v.length(),r);d.position.set((u+x)*.5,(y+k)*.5,(z+w)*.5);
     d.quaternion.setFromUnitVectors(d.up,v.normalize());d.updateMatrix();add(wire,tint)
   }
   function sheet(tint,a,b,e,f){
     const start=pos.length/3;c.set(tint);
     for(const p of [a,b,e,f]){
       v.set(...p).applyMatrix4(local.matrix);
       pos.push(v.x,v.y,v.z);col.push(c.r,c.g,c.b)
     }
     index.push(start,start+1,start+2,start+2,start+3,start)
   }
   function mount(parent,material){
     if(!pos.length)return;
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));
     g.setIndex(index);surfaceNormals(T,g);g.computeBoundingSphere();
     const m=new T.Mesh(g,material);m.castShadow=m.receiveShadow=material!==lit;parent.add(m);
     pos.length=col.length=index.length=0;return m
   }
   return {part,box,pad,pot,line,sheet,mount}
 }
 return {batch,v,d,drum,local,lit,enamel}
}

export function mailShuttle(T,scene,yard=shipyard(T)){
 const {batch,lit,enamel}=yard;
 const metal=batch(),light=batch();
 const {box,pad,pot,line,sheet}=metal;
 const shuttle=new T.Group(),ramp=new T.Group(),fans=[];
 shuttle.add(ramp);
 ramp.position.set(0,1.406,6.1);ramp.rotation.x=.34;
 // Transport. Sections from nose to tail create a folded belly and a broad cargo hold.
 function hull(x,y,colour,rows,p=.74,n=20){
   let prev;
   const f=a=>Math.sign(a)*abs(a)**p;
   for(const [z,w,r,dy=0] of rows){
     const row=Array.from({length:n},(_,j)=>[x+w*f(cos(j*tau/n)),y+dy+r*f(sin(j*tau/n)),z]);
     if(prev)for(let j=0;j<n;j++)sheet(colour,prev[j],prev[(j+1)%n],row[(j+1)%n],row[j]);
     prev=row
   }
 }
 hull(0,3.44,iron,[[-8.29,.008,.008,-.53],[-7.51,2.641,1.042,-.45],[-4.32,3.936,1.949],[-1.4,4.226,2.201],[4.18,4.36,2.243],[5.62,3.512,2.053],[5.638,.002,.002]],.501);
 hull(0,4.328,chalk,[[-7.411,1.54,.427,-.847],[-4.174,3.706,1.273],[-2.117,4.281,1.573],[3.868,4.381,1.418],[5.077,3.824,1.231],[5.108,.01,.01]],.55);
 // The glass sits above a ceramic bow. A separate brow meets the pressure shell.
 hull(0,3.607,chalk,[[-8.333,.143,.128,-.57],[-7.673,2.584,.913,-.365],[-6.189,3.546,1.173,.251],[-4.07,4.039,1.119,.41],[-3.3,4.13,1.09,.363],[-2.009,4.135,.931,.351]],.54);
 hull(0,5.219,0x21465a,[[-6.189,.11,.14,-.789],[-4.893,1.627,1.375],[-3.274,1.894,1.769],[-.828,1.907,1.653],[.344,1.57,1.38],[.599,.01,.01]],.67);
 hull(0,5.33,ivory,[[-2.748,1.883,1.709],[-.757,2.04,1.734],[1.282,2.092,1.388],[3.62,1.55,.772],[3.625,.001,.001]],.68);
 for(let j=0;j<7;j++)box(steel,0,5.789,3.866+j*.217,1.61,.238,.095,.419);
 // Recessed backlit vestibule at the top of the loading ramp.
 box(black,0,2.983,5.694,3.183,3.357,.216);
 box(0x4d2921,0,2.913,5.823,2.661,2.872,.075);
 box(black,0,2.977,5.866,2.077,2.609,.081);
 for(let k=0;k<3;k++){
   const x=1.194-.213*k,z=5.921-k*.032;
   for(const s of sides){
     box(iron,x*s,3.112,z,.086,2.733-.312*k,.104);
     light.box(k===2?amber:0xffdb86,x*s,3.329,z+.055,.031,.79-.198*k,.015)
   }
   box(steel,0,4.497-.157*k,z,2*x,.085,.094);
   light.box(amber,0,4.426-.164*k,z,.826-k*.127,.039,.092)
 }
 for(let j=0;j<6;j++)box(iron,0,1.594+j*.138,5.956-j*.017,2.658-j*.123,.094,.077);
 for(const s of sides){
   box(iron,s*.366,3.164,5.939,.689,1.811,.029);
   box(0x2f2628,s*.366,3.156,5.956,.59,1.666,.012);
   light.box(amber,s*.562,3.15,5.966,.019,.593,.016);
   light.box(0xffdfa1,s*.157,3.828,5.966,.113,.045,.025);
   box(steel,s*1.669,2.988,5.804,.384,3.61,.581);
   box(ivory,s*1.794,2.966,6.046,.216,3.662,.29);
   light.box(amber,s*1.413,3.022,5.849,.075,2.946,.08);
   for(let k=0;k<5;k++)box(brass,s*1.643,1.571+k*.635,6.117,.197,.358,.193);
 }
 pad(steel,0,4.928,5.725,4.017,.513,1.01);
 light.box(0xffd598,0,4.645,5.962,2.76,.105,.336);
 for(const s of sides){
   for(let i=0;i<6;i++){
     box(steel,s*(2.261+i*.257),1.98,5.497,.107,.342,.236);
     box(iron,1.92*s,4.14-i*.288,5.953,.068,.126,.118);
     box(brass,s*(2.289+i*.178),5.582,4.516,.083,.238,.433,.403)
   }
   const post=(x,y,z,u,k,w,r=.064)=>line(iron,s*x,y,z,s*u,k,w,r);
   post(.128,4.374,-6.279,.354,6.59,-4.926);
   post(.354,6.59,-4.926,.393,6.997,-3.302);
   post(1.39,4.677,-5.312,1.398,6.275,-4.934);
   post(1.398,6.275,-4.934,1.371,6.728,-3.292);
   post(1.38,6.71,-3.292,1.441,6.826,-2.726);
   post(1.368,4.71,-5.288,1.941,5.141,-3.294,.1);
   post(.272,3.015,-8.308,2.688,3.125,-7.624,.131);
   post(2.677,3.147,-7.644,3.526,3.556,-6.186,.124);
   post(3.546,3.531,-6.171,4.16,3.733,-3.419,.107);
   box(iron,s*2.234,3.595,-7.687,.592,.291,.294,0,-s*.196);
   light.box(0xffedcc,s*2.234,3.595,-7.836,.413,.168,.03,0,-s*.196);
   // Ribbed port and starboard window bands remain legible above the pylons.
   for(let j=0;j<3;j++){
     const z=-3.329+j*.971,x=3.773+.065*j;
     box(iron,s*x,5.334,z,.624,.62,.945,0,0,s*.46);
     box(0x21465a,s*(x+.26),5.421,z,.148,.447,.709,0,0,s*.46);
     box(steel,s*(x+.014),5.669,z,.27,.081,.926,0,0,s*.46)
   }
   // The turbine pylons are tapered, with a ceramic skin and two dark expansion gaps.
   const x=7.271*s;
   pad(iron,s*4.849,3.825,-.162,4.924,1.121,5.972,0,0,s*.214);
   pad(ivory,s*5.403,4.291,-.172,3.127,.616,5.604,0,0,s*.209);
   pad(red,s*5.264,4.656,-.145,.39,.159,5.348,0,0,s*.19);
   hull(x,4.258,iron,[[-5.492,.013,.013],[-5.472,1.17,1.193],[-3.659,1.7,1.7],[3.92,1.691,1.691],[4.219,1.43,1.43],[4.233,.001,.001]],1,28);
   for(const [z,l,tint,r] of [[-4.27,.773,steel,1.415],[-3.37,.647,red,1.673],[-2.068,1.871,chalk,1.749],[.741,3.406,ivory,1.802],[2.851,.626,red,1.784],[3.265,.163,ivory,1.758]]){
     const collar=new T.CylinderGeometry(r,r,l,48);
     metal.part(collar,tint,x,4.258,z,1,1,1,half)
   }
   // Rolled intake lips surround recessed, swept fan blades. Preserve the
   // clearance above the apron. The fans coast for a moment after landing.
   hull(x,4.258,steel,[[-4.61,1.401,1.401],[-5.376,1.36,1.36],[-5.78,1.249,1.249],[-5.818,1.066,1.066]],1,48);
   hull(x,4.258,iron,[[-5.812,1.068,1.068],[-5.495,.959,.959]],1,48);
   pot(black,x,4.258,-5.498,1.031,.028,1.031,half);
   pot(black,x,4.258,-5.577,.346,.211,.346,half);
   pot(brass,x,4.258,-5.684,.237,.039,.237,half);
   const fan=batch(),hub=new T.Group();
   const point=(a,r,z)=>[r*sin(a),r*cos(a),z];
   const polar=(a,r,z)=>[x+r*sin(a),4.258+r*cos(a),z];
   for(let j=0;j<24;j++){
     const a=j*PI/12;
     fan.sheet(j%3?steel:iron,point(a,.31,-.113),point(a+.153,.31,-.137),point(a+.54,.977,-.059),point(a+.412,.977,-.081));
     const run=j%2?4.622:4.703;
     sheet(j%3?iron:steel,polar(a,1.532,3.85),polar(a+.241,1.532,3.85),polar(a+.232,1.43,run),polar(a+.017,1.43,run));
     sheet(black,polar(a+.017,1.43,run),polar(a+.232,1.43,run),polar(a+.226,1.301,run),polar(a+.023,1.301,run));
     sheet(steel,polar(a+.023,1.301,run),polar(a+.226,1.301,run),polar(a+.241,1.217,4.328),polar(a,1.217,4.328));
     if(j%4===0)box(steel,x+1.8*sin(a),4.258+1.8*cos(a),1.962,.192,.108,2.928,0,0,-a);
     box(steel,x+1.64*sin(a),4.258+1.64*cos(a),3.711,.235,.139,.692,0,0,-a);
     box(black,x+1.44*sin(a),4.258+1.44*cos(a),4.036,.11,.233,.433,0,0,-a);
     box(steel,x+.948*sin(a),4.258+.948*cos(a),4.396,.122,.34,.147,0,0,-a+.312)
   }
   fan.mount(hub,enamel);hub.position.set(x,4.258,-5.48);
   fans.push(hub);shuttle.add(hub);
   // Exposed service trunks on the outboard half of each nacelle.
   for(const side of [-1,1]){
     const rail=x+s*1.695;
     box(iron,rail,4.258+side*.32,.527,.263,.195,4.641,0,0,-s*side*.18);
     for(const k of [-1,1])line(k===1?brass:steel,rail+s*.14,4.258+side*.32+.052*k,-1.84,rail+s*.14,4.258+side*.32+.052*k,2.75,.043);
     for(let j=0;j<7;j++)box(steel,rail+s*.146,4.258+side*.32,-1.67+j*.703,.09,.293,.066,0,0,-s*side*.18);
   }
   pad(chalk,x+s*1.789,4.258,1.54,.209,.577,1.636);
   box(black,x+s*1.906,4.258,1.748,.037,.329,.951);
   for(let j=0;j<9;j++)box(steel,x+s*1.939,4.243,1.351+j*.097,.053,.296,.042,0,.364*s);
   box(red,x+s*1.905,4.258,1.035,.023,.324,.255);
   for(let k=0;k<4;k++){
     const a=s*(1.01+.362*k),r=1.4;
     box(iron,x+r*sin(a),4.258+r*cos(a),-5.19,.221,.046,.633,0,0,-a);
     box(steel,x+(r+.029)*sin(a),4.258+(r+.029)*cos(a),-5.09,.134,.044,.334,0,0,-a)
   }
   pot(steel,x,4.258,4.239,1.374,.17,1.374,half);
   light.pot(ice,x,4.258,4.331,1.236,.028,1.236,half);
   pot(black,x,4.258,4.351,1.149,.041,1.149,half);
   pot(iron,x,4.258,4.414,.793,.222,.793,half);
   pot(black,x,4.258,4.541,.694,.115,.694,half);
   light.pot(0x348fb6,x,4.258,4.608,.612,.039,.612,half);
   light.pot(ice,x,4.258,4.637,.449,.025,.449,half);
   light.pot(0xfefff5,x,4.258,4.655,.287,.021,.287,half);
   // Forked tailplanes. The root carries the same stripe as the nacelles.
   const fin=(u,y,f)=>[s*(3.351+u),y,f];
   for(const [a,b,paint] of [[0,.15,steel],[.15,.718,chalk],[.718,.825,red],[.825,.924,ivory],[.924,1,iron]]){
     const front=t=>fin(t*1.698,5.011+t*4.257,3.661+t*1.672);
     const rear=t=>fin(t*1.698,5.011+t*4.257,-1.236+t*4.803);
     const outside=([x,y,z])=>[x+(.651-.049*(y-5))*s,y,z];
     const A=front(a),B=front(b),C=rear(b),D=rear(a);
     sheet(paint,A,B,C,D);sheet(paint,outside(D),outside(C),outside(B),outside(A));
     sheet(paint,outside(A),outside(B),B,A);sheet(paint,D,C,outside(C),outside(D));
     if(b===1)sheet(paint,B,outside(B),outside(C),C)
   }
   light.box(s<0?0xff4631:0x5af4b9,5.217*s,9.301,5.056,.291,.17,.53);
   // Weighted hinges, rear service access and narrow pressure seals.
   box(black,2.777*s,3.61,5.26,1.826,2.682,1.01,0,.135*s);
   for(const y of [2.48,4.707]){
     box(steel,2.607*s,y,5.924,.741,.114,.058,0,.135*s);
     for(const i of [-1,1])box(iron,(2.607+i*.233)*s,y,5.971-.032*i,.066,.064,.041)
   }
   pad(chalk,2.773*s,3.614,5.319,1.677,2.536,1.076,0,.135*s);
   box(red,2.702*s,3.518,5.887,1.274,.422,.086,0,.135*s);
   for(let j=0;j<5;j++)box(iron,2.657*s,4.063+j*.122,5.917,.828,.066,.123,0,.135*s);
   pad(black,2.717*s,2.897,5.916,.938,.541,.166,0,.135*s);
   for(let j=0;j<3;j++)light.box(j===0?amber:ice,s*(2.456+j*.218),2.876,6.021-j*.027,.161,.176,.073);
   for(const j of [-1,1]){
     const a=s*3.574,z=j*3.492;
     pad(iron,a,.215,z,1.363,.394,1.997);
     line(steel,a,.403,z,s*2.75,1.947,z,.263);
     line(black,a,.497,z+.602,s*3.38,2.116,z+.039,.164);
     line(brass,a,.382,z-.456,s*2.606,1.708,z-.679,.127);
     box(steel,a,.461,z,.982,.291,1.204)
   }
   for(let j=-2;j<=2;j++){
     const z=j*1.338;
     box(iron,s*4.221,3.264,z,.258,.714,1.264);
     box(steel,s*4.37,3.133,z,.106,.115,.994)
   }
 }
 // Airframe-local finish. Sand gathers low on the hull and along joints,
 // and the cockpit reflects the horizon as the transport pitches up.
 const finish=enamel.clone();
 finish.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 shell;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshell=position;');
   shader.fragmentShader='varying vec3 shell;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 panel=vec2(shell.z*.82+shell.y*.13,abs(shell.x)*.63+shell.y*.74);
     vec2 fw=fwidth(panel),seam=abs(fract(panel+.5)-.5);
     vec2 groove=1.-smoothstep(vec2(.003),fw+vec2(.013),seam);
     float edge=max(groove.x,groove.y)*(1.-smoothstep(.009,.082,max(fw.x,fw.y)));
     vec3 n=fract(floor(shell*vec3(57.,87.,15.))*.1031);
     n+=dot(n,n.yzx+33.33);
     float grain=fract((n.x+n.y)*n.z);
     float dust=1.-smoothstep(.59,3.4,shell.y+.11*sin(shell.z*4.7)+.117*grain);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.82,.59,.4),dust)*(.951+.089*grain-.36*edge);
   `).replace('#include <opaque_fragment>',`
     if(vColor.b>.079&&vColor.b>vColor.r*3.){
       vec3 reflected=reflect(-normalize(vViewPosition),normal);
       outgoingLight+=vec3(.05,.14,.21)*smoothstep(-.42,.76,reflected.y)
                    +vec3(.14,.088,.06)*(1.-smoothstep(.012,.094,abs(reflected.y-.04)));
     }else outgoingLight+=diffuseColor.rgb*vec3(.077,.093,.117)*smoothstep(.16,3.7,shell.y);
     #include <opaque_fragment>`)
 };
 plateHull(T,scene,finish,true);
 metal.mount(shuttle,finish);light.mount(shuttle,lit);
 box(iron,0,-.091,2.067,3.62,.18,4.132);
 // The underside becomes the pressure hatch when the boarding ramp rotates shut.
 for(const s of sides){
   pad(steel,.808*s,-.186,2.089,1.536,.101,3.883);
   box(chalk,s*1.44,-.245,2.089,.138,.034,3.632);
   box(red,s*.824,-.248,1.734,1.349,.039,.387);
   for(let j=0;j<5;j++)box(black,s*.774,-.249,2.62+j*.176,.969,.046,.081);
   for(const z of [.644,3.542]){
     box(iron,s*1.511,-.23,z,.492,.213,.319);
     light.box(amber,s*1.511,-.349,z,.241,.039,.081)
   }
 }
 pot(black,0,-.261,1.724,.726,.157,.726);
 pot(brass,0,-.343,1.724,.592,.083,.592);
 pot(iron,0,-.401,1.724,.537,.079,.537);
 for(let j=-2;j<=2;j++)light.box(ice,j*.154,-.449,1.724,.077,.022,.821-.131*abs(j));
 for(let i=0;i<16;i++)box(steel,0,.001,.159+i*.251,3.247,.041,.144);
 for(const s of sides){
   box(chalk,s*1.727,.037,2.051,.177,.207,4.141);
   for(let j=0;j<6;j++)light.box(amber,s*1.727,.148,.271+j*.698,.103,.017,.333)
 }
 metal.mount(ramp,finish);light.mount(ramp,lit);
 return {shuttle,ramp,fans}
}
