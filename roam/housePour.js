// Ren’s bottle, the paper neck seal and a stream in free fall.
// The lip drives both the bottle shape and the start of the pour.
const {sin,cos,PI,min,max}=Math;
const turn=2*PI;
const smooth=t=>(t=min(1,max(0,t)),t*t*(3-2*t));

function houseLabel(T){
 const page=document.createElement('canvas');
 page.width=1024;page.height=352;
 const c=page.getContext('2d'),oxblood='#832820',ink='#2d2119',gold='#a97834',ivory='#ecd6a9';
 c.fillStyle=ivory;c.fillRect(0,0,1024,352);
 // Warm flecks in the rag stock. Never advance the game's random number stream.
 let seed=267;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 c.fillStyle='#6e3e1820';
 for(let j=0;j<11500;j++)c.fillRect(1024*random(),352*random(),.5+2.9*random(),.43+random());
 c.fillStyle=ink;c.textAlign='center';
 function text(what,x,y,font,color=ink,width=990){
   c.font=font;c.fillStyle=color;c.fillText(what,x,y,width)
 }
 function ring(x,y,r,w,color){
   c.beginPath();c.arc(x,y,r,0,turn);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 for(const side of [-1,1]){
   c.fillStyle=ink;c.fillRect(0,176+side*166,1024,3);
   c.fillStyle=gold;c.fillRect(0,176+side*155,1024,6);
   c.fillStyle=ink;c.fillRect(0,176+side*148,1024,1);
   const x=512+side*192;
   c.strokeStyle=gold;c.lineWidth=2;
   c.strokeRect(x-9,43,18,265);
   for(let j=49;j<310;j+=13)ring(x,j,3,1.7,gold);
   text(side<0?'K O B E':'G T A  5.5',512+side*102,95,'bold 17px Georgia',ink,87);
   c.fillStyle=gold;c.fillRect(512+side*105-40,75,80,1.5);c.fillRect(512+side*105-40,102,80,1.5)
 }
 ring(512,83,44,3,gold);ring(512,83,39,1.5,ink);
 c.fillStyle=oxblood;c.beginPath();c.arc(512,83,34,0,turn);c.fill();
 for(let r=12;r<31;r+=5)ring(512,83,r,1,'#eab77f');
 ring(512,83,4.6,5,ivory);
 text('Chiefs',512,207,'italic bold 100px Georgia',ink,318);
 text('HOUSE  RESERVE',512,241,'bold 22px Georgia',oxblood,245);
 text('S I N G L E   M A L T',512,270,'bold 15px Georgia',ink);
 text('B O T T L E D    F O R    T H E    C L U B',512,302,'bold 11px Georgia',ink,280);
 for(let j=0;j<2;j++){
   const x=j?870:154;
   text(j?'AFTER HOURS':'THE FIRST SET',x,102,'bold 23px Georgia',ink);
   text(j?'NO.  047':'1963',x,209,'italic 58px Georgia',oxblood);
   text(j?'CASK  3   /   BOTTLE  7':'GTA 5.5',x,276,'bold 14px Georgia');
   c.fillStyle=gold;for(const y of [135,239])c.fillRect(x-108,y,216,1.5)
 }
 const map=new T.CanvasTexture(page);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}

export function housePour(T,bottle,scene){
 const turnShape=(section,material,segments=48)=>{
   const profile=section.map(([x,y])=>new T.Vector2(x,y));
   const object=new T.Mesh(new T.LatheGeometry(profile,segments),material);
   bottle.add(object);return object
 };
 const brown=new T.MeshPhongMaterial({color:0x431908,emissive:0x200901,specular:0xb78245,shininess:116,vertexColors:true});
 brown.userData.finish='glass';
 const body=turnShape([[0,-.147],[.046,-.147],[.053,-.152],[.062,-.152],[.066,-.149],[.068,-.142],
   [.068,-.137],[.0679,-.135],[.0676,-.132],[.0676,.011],[.0678,.015],[.0676,.019],
   [.066,.025],[.062,.031],[.055,.038],[.036,.052],[.029,.06],[.025,.068],[.023,.081],
   [.021,.155],[.0208,.188],[.024,.191],[.024,.199],[.022,.203],[.017,.203],[.015,.2],[.015,.17],[0,.162]],brown);
 body.castShadow=true;
 const colors=[],p=body.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
   const y=p.getY(i),glow=1+max(0,min(2.34,(-.128-y)*99))+max(0,.95-Math.abs(y-.042)*49);
   colors.push(glow,glow*.88,glow*.65)
 }
 body.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const foil=new T.MeshStandardMaterial({color:0xb28340,metalness:.42,roughness:.29});
 foil.userData.finish='brass';
 const wine=new T.MeshStandardMaterial({color:0x6c1814,roughness:.52});
 turnShape([[.0219,.115],[.0224,.116],[.0222,.168],[.0228,.172],[.0225,.178],[.0206,.179]],wine);
 for(const y of [.116,.121,.166,.172,.193])turnShape([[.023,y],[.0244,y+.0006],[.0244,y+.0022],[.023,y+.0028]],foil);
 const band=new T.Mesh(new T.CylinderGeometry(.0682,.0682,.144,64,1,true),
   new T.MeshStandardMaterial({map:houseLabel(T),roughness:.89,side:T.DoubleSide}));
 band.position.y=-.063;band.rotation.y=PI+.127;bottle.add(band);

 // The neck follows the wrist. Sample its position at the instant each
 // part of the ribbon left the bottle, so the tail detaches cleanly.
 function liftAt(t){return smooth((t-.366)/.61)*(1-smooth((t-2.041)/.395))}
 function tiltAt(t){return 2.094*smooth((t-.634)/.418)*(1-smooth((t-1.922)/.232))}
 const nx=t=>-3.551+.402*liftAt(t);
 const ny=t=>1.2304+.354*liftAt(t);
 const nz=t=>-1.239+.037*liftAt(t);
 const sides=10,n=32,tubes=new T.BufferGeometry(),idx=[];
 const vertices=new T.BufferAttribute(new Float32Array((n+1)*sides*3),3);
 const norm=new T.BufferAttribute(new Float32Array(vertices.array.length),3);
 for(let j=0;j<=n;j++)for(let i=0;i<sides;i++){
   const k=j*sides+i,l=j*sides+(i+1)%sides;
   norm.setXYZ(k,cos(turn*i/sides),0,sin(turn*i/sides));
   if(j)idx.push(k-sides,l-sides,k,l-sides,l,k)
 }
 tubes.setAttribute('position',vertices);tubes.setAttribute('normal',norm);tubes.setIndex(idx);
 const liquor=new T.MeshPhongMaterial({color:0xbc4f0c,emissive:0x391100,specular:0xf5c668,shininess:42,transparent:true,opacity:.81,depthWrite:false});
 liquor.userData.finish='glass';
 const pour=new T.Mesh(tubes,liquor);
 pour.frustumCulled=false;scene.add(pour);
 return (age,height)=>{
   const angle=tiltAt(age);
   bottle.rotation.z=-angle;
   bottle.position.set(nx(age)-.203*sin(angle),ny(age),nz(age));
   pour.visible=age>.928&&age<2.308;
   if(!pour.visible)return;
   let flowing=false;
   for(let j=0;j<=n;j++){
     const flight=.32*j/n,t=age-flight,a=tiltAt(t),v=.191*sin(a);
     const x=nx(t)+v*flight+.00054*sin(61*t);
     const y=ny(t)+.201*cos(a)+flight*(.19*cos(a)-4.905*flight);
     const z=nz(t)+.0011*sin(38*t);
     const drop=smooth((t-.928)/.04)*(1-smooth((t-1.913)/.035));
     const tail=max(0,1-((t-1.972)/.012)**2)+max(0,1-((t-2.01)/.009)**2);
     const r=(.0084*drop+.0059*tail)*smooth((y-height+.007)/.012)/Math.sqrt(1+flight*14.9);
     if(r>0)flowing=true;
     for(let i=0;i<sides;i++){
       const a=turn*i/sides;
       vertices.setXYZ(j*sides+i,x+cos(a)*r,y,z+sin(a)*r)
     }
   }
   pour.visible=flowing;
   vertices.needsUpdate=true
 }
}
