import {B} from './seams.js';

// Fit the same tool to the first person fist and to the travelling rig.
export function equipment(T,kit,held,pack){
 const {add,joint,bind,hero}=kit;
 const grip=joint(held,0,-.03,-.188),brass=0xe79842,iron=0x666782,ash=0x8d4c29,ink=0x38232b,light=0xffefce;
 const tools=new Map(),springs=[];
 const overlay=new T.MeshBasicMaterial({transparent:true,toneMapped:false});
 // Draw in the near slice of the eye's depth buffer. This keeps the
 // nock inside the arrow and the grip behind the blade even against rock.
 overlay.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.z=.037*gl_Position.z-.963*gl_Position.w;');
   s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb *= .67 + .33 * max(0., dot(normalize(vTintNormal), normalize(vec3(-.2,1.,.6))));');
   s.fragmentShader='varying vec3 vTintNormal;\n'+s.fragmentShader;
   s.vertexShader='varying vec3 vTintNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvTintNormal = normalMatrix*mat3(instanceMatrix)*normal;')
 };
 function build(id,draw){
   const o=joint(grip,0,0,0);
   draw(o);bind(o);tools.set(id,o);
   o.visible=false
 }
 for(const id of [B.bat,B.fang,B.blade]){
   build(id,o=>{
     add(o,ink,0,.007,0,.049,.292,.052);
     add(o,brass,0,-.14,0,.065,.033,.078);
     for(let i=-2;i<=2;i++)add(o,ash,0,i*.047,0,.058,.021,.055);
     if(id===B.bat){
       add(o,ash,0,.251,0,.067,.24,.068);
       add(o,0xc97636,0,.5,0,.1,.41,.1);
       add(o,0xf3b65c,0,.497,.048,.032,.402,.01);
       for(let y of [.34,.37,.669])add(o,ink,0,y,0,.105,.018,.105)
     }else{
       const crystal=id===B.fang;
       add(o,iron,0,.135,0,.057,.058,.306);
       add(o,brass,0,.16,0,.067,.025,.284);
       add(o,ink,0,.151,0,.082,.088,.073);
       add(o,crystal?0x93fffa:brass,0,.151,0,.096,.049,.046);
       for(let i=0;i<4;i++){
         const y=[.45,.747,.789,.817][i],w=[.135,.1,.069,.036][i],h=[.56,.04,.04,.026][i];
         add(o,crystal?0x4adedf:0xa5afca,0,y,0,.044,h,w);
         add(o,crystal?0xdeffef:0xf8fcff,0,y,-w*.45,.047,h,w*.17)
       }
       add(o,crystal?0x268bb8:iron,0,.416,0,.049,.48,.024)
     }
   })
 }
 const arrow=new T.Group();
 build(B.bow,o=>{
   add(o,ink,0,0,0,.061,.322,.063);
   for(const sign of [-1,1]){
     add(o,brass,0,sign*.146,0,.08,.056,.083);
     for(let n=0;n<5;n++){
       const bend=.106*n;
       const seg=add(o,n===4?brass:ash,0,sign*(.203+n*.103),n*n*.007,.043,.127,.044);
       seg.rotation.x=sign*bend
     }
     const cord=joint(o,0,.661*sign,.124);
     add(cord,light,0,-.5*sign,0,.008,1,.008);bind(cord);
     springs.push({cord,sign})
   }
   o.add(arrow);
   add(arrow,ash,0,0,-.415,.017,.018,.838);
   add(arrow,0xa3ebf2,0,0,-.81,.038,.046,.097);
   add(arrow,light,0,0,-.081,.023,.076,.13);
   bind(arrow)
 });
 build(B.fruit,o=>{
   add(o,0xcc3323,0,.139,0,.179,.147,.184);
   add(o,0xf5502a,0,.14,0,.132,.181,.142);
   add(o,light,-.064,.175,.091,.034,.041,.009);
   add(o,ash,0,.25,0,.023,.064,.025);
   add(o,0x94b733,.04,.25,0,.085,.024,.052).rotation.z=.37
 });
 for(const b of [B.stew,B.meat,B.tonic])build(b,o=>{
   if(b===B.meat){
     add(o,light,0,.069,0,.06,.33,.063);
     add(o,0x913523,0,.154,0,.121,.157,.156);
     add(o,0xbc5333,0,.167,0,.13,.101,.16);
     add(o,light,0,.235,0,.079,.062,.08)
   }else if(b===B.tonic){
     add(o,0xd4dcd9,0,.052,0,.11,.178,.119);
     add(o,0xde2252,0,.043,0,.124,.117,.121);
     add(o,light,0,.161,0,.068,.069,.067);
     add(o,ash,0,.203,0,.058,.032,.053)
   }else{
     add(o,ash,0,.092,0,.222,.126,.222);
     add(o,ink,0,.144,0,.264,.048,.264);
     add(o,0xe29340,0,.168,0,.214,.013,.218);
     add(o,0x9bba5c,-.044,.179,.053,.042,.028,.07)
   }
 });
 const lamp=joint(hero.head,0,.109,-.236);
 add(lamp,ink,0,0,0,.499,.072,.091);
 add(lamp,brass,0,0,-.064,.148,.148,.097);
 add(lamp,0xfffcca,0,0,-.118,.108,.105,.018);
 const vest=joint(hero.root,0,1.045,0);
 add(vest,0x4b5c6c,0,0,0,.537,.532,.386);
 for(const s of [-1,1]){
   for(let n=0;n<3;n++)add(vest,0x778ca0,0,.15-.116*n,s*.192,.55,.086,.026);
   add(vest,0xc99e59,.182*s,.01,0,.053,.518,.442)
 }
 bind(lamp,vest);
 let rear=false;
 return {update(id,third,swing,draw,ratio){
   if(third!==rear){
     rear=third;
     if(third){
       hero.arms[1].add(grip);grip.position.set(0,-.561,-.124);grip.scale.setScalar(1.03)
     }else{
       held.add(grip);grip.position.set(0,-.03,-.188);grip.scale.setScalar(1)
     }
     if(!third)hero.arms[1].rotation.z=0
   }
   lamp.visible=pack.has(B.lamp);vest.visible=pack.has(B.coat);
   for(const [b,o] of tools)o.visible=b===id;
   const o=tools.get(id);
   if(!o){if(third)hero.arms[1].rotation.z=0;return}
   o.traverse(m=>{
     if(!m.isMesh)return;
     m.material=third?kit.material:overlay;m.layers.set(third?0:1);m.renderOrder=third?0:14;m.castShadow=third
   });
   const bow=id===B.bow;
   if(third){
     hero.arms[1].rotation.x=bow?1.04+draw*.47:.73+swing*.89;
     hero.arms[1].rotation.z=.14;
     grip.rotation.set(bow?-1.36:-1.94,0,bow?.12:-.21)
   }else grip.rotation.set(bow?.607:-.12-.47*swing,bow?-.479+.22*ratio:.71,bow?-.115:-.16+.23*ratio+.34*swing);
   if(bow){
     const pull=.032+draw*.35;
     arrow.visible=pack.has(B.arrow);
     arrow.position.set(-.04,.019,.124+pull);
     for(const {cord,sign} of springs){
       cord.scale.y=Math.hypot(.661,pull);cord.rotation.x=-sign*Math.atan2(pull,.661)
     }
   }
 },dispose(){overlay.dispose()}}
}
