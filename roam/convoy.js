import {plateHull} from './airframe.js';
// Escort formation and destroyer, in the same space as the shuttle and bay.
// The carrier uses one baked mesh. The escorts share their geometry and paint.
export function convoy(T,scene){
 const fleet=new T.Group();scene.add(fleet);fleet.visible=false;
 const hull=0x667284,light=0xe5edff,steel=0x374455,glass=0x0d121e;
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,12),drum=new T.CylinderGeometry(1,1,1,20);
 const matrix=new T.Object3D(),vec=new T.Vector3(),color=new T.Color();
 let pos=[],rgb=[],tris=[];
 function solid(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   const base=pos.length/3;matrix.position.set(x,y,z);matrix.scale.set(w,h,d);
   matrix.rotation.set(rx,ry,rz);matrix.updateMatrix();color.set(c);
   for(let i=0;i<g.attributes.position.count;i++){
     vec.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix.matrix);
     pos.push(vec.x,vec.y,vec.z);rgb.push(color.r,color.g,color.b)
   }
   for(const i of g.index.array)tris.push(i+base)
 }
 const box=(...a)=>solid(cube,...a);
 function vertex(a,b,c,tint){
   const i=pos.length/3;color.set(tint);
   for(const p of [a,b,c]){pos.push(...p);rgb.push(color.r,color.g,color.b)}
   tris.push(i,i+1,i+2)
 }
 function bake(){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   geo.setIndex(tris);geo.computeVertexNormals();pos=[];tris=[];rgb=[];
   return new T.Mesh(geo,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x516687,shininess:44,fog:false}))
 }
 const {PI,sin,cos}=Math;
 solid(ball,hull,0,0,0,.63,.63,.63);
 // The pressure seal sits below the window. Nothing pokes through the glass.
 solid(drum,steel,0,.606,0,.245,.066,.245);
 solid(drum,hull,0,.654,0,.208,.031,.208);
 solid(drum,hull,0,0,0,.207,3.04,.207,0,0,PI/2);
 for(const s of [-1,1]){
   solid(drum,steel,0,0,s*.452,.47,.2,.47,PI/2);
   solid(drum,steel,0,0,s*.57,.444,.136,.444,PI/2);
   solid(drum,hull,0,0,s*.64,.405,.038,.405,PI/2);
   solid(drum,glass,0,0,s*.665,.365,.026,.365,PI/2);
   for(let i=0;i<4;i++)box(hull,0,0,s*.684,.756,.021,.021,0,0,i*PI/4);
   solid(drum,steel,0,0,s*.692,.151,.032,.151,PI/2);
   solid(drum,0x172742,0,0,s*.715,.116,.02,.116,PI/2);
   for(let j=0;j<4;j++)solid(drum,j%2?steel:hull,s*(.61+j*.182),0,0,.266,.082,.266,0,0,PI/2);
   box(0x91281e,s*.34,-.24,.513,.108,.048,.073);
   box(light,s*.34,-.24,.551,.045,.024,.018);
   const x=1.4*s;
   solid(drum,hull,x,0,0,.38,.28,.38,0,0,PI/2);
   for(let i=0;i<6;i++){
     const a=PI*i/3,b=a+PI/3,dy=2*(cos(a)-cos(b)),dz=1.93*(sin(a)-sin(b));
     vertex([x,0,0],[x,cos(a)*2,sin(a)*1.93],[x,2*cos(b),sin(b)*1.93],i%2?glass:0x192233);
     for(let j=1;j<6;j++){
       const r=j/6;
       box(0x2b3547,x,(cos(a)*2-dy/2)*r,(sin(a)*1.93-dz/2)*r,.014,r*Math.hypot(dy,dz),.016,Math.atan2(dz,dy))
     }
     box(0x889aa8,x,cos(a)*2-dy/2,sin(a)*1.93-dz/2,.156,Math.hypot(dy,dz),.121,Math.atan2(dz,dy));
     box(hull,x,cos(a),sin(a)*.965,.118,1.987,.067,Math.atan2(sin(a)*1.93,cos(a)*2));
     box(steel,x+s*.079,cos(a)*1.92,sin(a)*1.85,.031,.19,.14,a)
   }
 }
 const fighter=bake();
 const escorts=Array.from({length:7},(_,i)=>{const o=i?fighter.clone():fighter;fleet.add(o);return o});
 const tip=[0,0,-110],left=[-50,0,48],right=[50,0,48];
 for(const s of [-1,1]){
   const spine=[0,s*11,44];
   vertex(tip,spine,left,hull);vertex(tip,spine,right,0x8492a9);vertex(spine,left,right,steel);
   for(let i=0;i<47;i++){
     const z=46-i*3.2,w=49-i*1.036;
     box(i%3?steel:hull,s*w,0,z,2.22,1.18+sin(i*2.8)*.57,3.35,0,.313*s);
     box(light,s*(w+1.1),.17,z,.18,.13,1.25,0,.313*s)
   }
   // Faceted armour follows the pitch of the wedge, with inset service trenches.
   for(let j=0;j<24;j++){
     const z=-87+j*5.54,w=(110+z)*.308;
     for(let k=0;k<3;k++){
       const x=w*(.12+.33*k),y=(110+z)*.071-x*.223;
       const tint=[0x657489,0x758499,0x8b9aaf,0x586778][(j*7+k*5)%4];
       box(tint,s*x,y,z,w*.266,.37,5.09,-.071,0,-s*.22);
       box(tint,s*x,-y,z,w*.31,.44,5.36,.071,0,s*.22);
       if((j+k)%3===0)box(steel,s*x,-y-.31,z,w*.18,.29,1.51,.071,0,s*.22)
     }
     box(steel,s*(w-.63),.66,z,1.54,.65,4.96,0,s*.31);
     box(j%4?steel:light,s*w,-.76,z,1.34,.35,j%4?3.87:1.32,0,s*.31)
   }
   for(let i=0;i<6;i++){
     const x=s*(22.5-i*2.5);
     for(let j=0;j<9;j++)box(j%4?hull:steel,x,6.67+i*.93,13+i*1.68+(j-4)*(5.6-i*.55),1.4,.5,3.58-i*.34)
   }
   box(hull,s*8,20,32,5,4,6);
   solid(ball,steel,s*8,23,32,2.25,2.25,2.25)
 }
 for(let i=0;i<6;i++)box(i%2?0x79869a:0x4f5c70,0,6+i*.93,13+i*1.68,45-i*5,2.23,54-i*5.27);
 box(steel,0,15,32,11,12,6);
 box(hull,0,20.1,32,27,4.3,7);box(glass,0,20.3,35.62,26,.56,.23);
 for(let i=0;i<19;i++)box(light,12-i*1.32,20.3,35.77,.9,.16,.14);
 // Keel service bays and recessed strips catch the planet's reflected light.
 for(let j=0;j<10;j++){
   const z=-67+j*10.75,y=-(110+z)*.071,w=(110+z)*.081;
   box(steel,0,y+.46,z,w,1.9,10.2,.071);
   box(glass,0,y-.54,z,w*.74,.18,8.5,.071);
   for(const s of [-1,1]){
     box(hull,s*w*.46,y-.5,z,.32,.55,9.97,.071);
     box(light,s*w*.39,y-.82,z,.15,.18,j%3?2.3:5.17,.071)
   }
 }
 const drives=[[0,0,8],[-16,0,5.6],[16,0,5.6],[-8,7,2.4],[8,7,2.4],[-8,-6,2.4],[8,-6,2.4]];
 for(const [x,y,r] of drives){
   solid(drum,steel,x,y,48,r,7,r,PI/2);
   solid(drum,hull,x,y,51.52,r*.94,.24,r*.94,PI/2);
   solid(drum,0x1e293c,x,y,51.7,r*.89,.25,r*.89,PI/2);
   for(let i=0;i<18;i++){
     const a=i*PI/9;
     box(0x556478,x+r*cos(a),y+r*sin(a),48.2,.085*r,.18*r,5.8,0,0,a)
   }
 }
 const ship=bake();fleet.add(ship);
 // Vary the plating in ship space so the reflected blue light follows the keel.
 ship.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 plate;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplate=position;');
   s.fragmentShader='varying vec3 plate;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 cell=vec2(plate.z+plate.y*.34,plate.x+plate.y*.66)*vec2(.39,.63);
     float width=length(fwidth(cell));cell.x+=floor(cell.y)*.519;
     vec2 seam=abs(fract(cell)-.5);
     float resolved=1.-smoothstep(.23,.88,width);
     float value=fract(dot(floor(cell),vec2(.3791,.7141)));
     float joins=smoothstep(.406,.483,max(seam.x,seam.y));
     float surface=mix(1.,.77+value*.46-.34*joins,resolved);
     float earth=1.-smoothstep(-3.,2.,plate.y);
     outgoingLight+=diffuseColor.rgb*vec3(.092,.131,.18)*earth;
     vec2 deck=vec2(plate.z+plate.x*.18,plate.x-plate.y*.94)*vec2(1.72,4.18);
     float fade=1.-smoothstep(.35,1.2,length(fwidth(deck)));
     deck.x+=.316*floor(deck.y);
     vec3 h=fract(floor(deck).xyx*vec3(.131,.293,.174));
     h+=dot(h,h.zxy+19.19);
     float tile=fract(h.y*(h.x+h.z));
     float grooved=step(.91,fract(deck.y));
     outgoingLight*=surface*(1.+fade*(.43*(tile-.5)-.28*grooved));
     if(vColor.r>.62)outgoingLight+=vec3(.27,.4,.52);
     #include <opaque_fragment>`)
 };
 plateHull(T,scene,ship.material);
 const glow=new T.MeshBasicMaterial({color:0xf3f8ff,toneMapped:false,fog:false});
 const edge=new T.SpriteMaterial({color:0x91baff,opacity:.54,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const c=canvas.getContext('2d'),a=c.createRadialGradient(64,64,0,64,64,64);
 a.addColorStop(0,'white');a.addColorStop(.29,'#ffffff94');a.addColorStop(1,'#ffffff00');
 c.fillStyle=a;c.fillRect(0,0,128,128);edge.map=new T.CanvasTexture(canvas);
 for(const [x,y,r] of drives){
   const core=new T.Mesh(drum,glow);core.position.set(x,y,51.92);core.rotation.x=PI/2;core.scale.set(r*.735,.34,r*.735);ship.add(core);
   const aura=new T.Sprite(edge);aura.position.set(x,y,53);aura.scale.setScalar(r*2.94);ship.add(aura)
 }
 cube.dispose();ball.dispose();
 function update(u,centre,x,y,z,narrow){
   fleet.visible=true;fleet.position.copy(centre);ship.scale.setScalar(narrow?.95:1.36);
   // A nearer formation moves against the distant hull. It clears the
   // docking lane before the shuttle pitches into the lock.
   const peel=T.MathUtils.smoothstep(u,.32,.86);
   ship.position.set(x+(narrow?15:102)+u*(narrow?46:92)+peel*495,y+(narrow?88:51)+u*68,z-374+u*320);
   ship.rotation.set(-.046,.396+u*.17-peel*1.48,-.132-peel*.12);
   for(const [i,o] of escorts.entries()){
     const s=i%2?-1:1;
     const lane=(i-3)*22;
     o.position.set(x+(narrow?0:46)+lane+s*(u*66+peel*475),y-17-(19*i%41)+22*u,z-148-i*20+u*270);
     o.rotation.set(-.03,-.26-s*peel*1.22,s*(.16+.55*sin(i+u*6)));o.scale.setScalar(1.53+.43*(i%3))
   }
 }
 // All traffic orbits inside the flight computer's clearance radius.
 // The shuttle tour takes over this same set of meshes when the pilot boards.
 update.orbit=(t,site,visible)=>{
   fleet.visible=visible;
   if(!visible)return;
   fleet.position.copy(site);
   const a=.16*sin(t*.072);
   ship.position.set(132*cos(a),38,132*sin(a));ship.scale.setScalar(.48);
   ship.rotation.set(-.09,.36-a,-.16);
   for(const [i,o] of escorts.entries()){
     const u=t*.16+i*.08+(i>3?PI:0),r=132+i*1.75;
     o.position.set(sin(u)*r,12*sin(i+u*2)-23,r*cos(u));
     o.rotation.set(.12,PI/2+u,.46+.17*sin(i+t));o.scale.setScalar(1.25)
   }
 };
 update.fighter=fighter;
 update.fleet=fleet;
 return update
}
