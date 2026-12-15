import {droidKit} from './linerDroids.js';

const brass=0xb88a4e,cream=0xe8dab6,ink=0x181d28,rubber=0x0b101b,steel=0x67707d;
const loads=[
 [1,0x963c23,'The Odd Nuts','SIDE A     •     LIVE AT CHIEFS','Ren’s copy. The band signed it on the wrong side.'],
 [3,0xbf6223,'Orbital Nursery','MANDARINS     •     12 COUNT','The label says twelve. I count eleven.'],
 [5,0x315958,'House blend','NIGHT SHIFT     •     DECAF','Decaf. Someone’s going to have to tell the night shift.'],
 [6,0x3c627d,'Moon Lunch','PROJECTION     •     REEL 01','They’re showing it in the crew quarters.']
];
const ease=v=>(v=Math.min(1,Math.max(0,v)),v*v*(3-2*v));

// Keep the cases on the aisle side, clear of both wings when the lid opens.
// The player can leave an inspection by walking or turning.
export function cargo(T,hangar,api,camera,tex){
 const {box,round,peg,cap,part,mount,strip,side}=droidKit(T,tex);
 const peel=new T.SphereGeometry(.5,24,16);
 const line=new T.TorusGeometry(1,.041,5,36);
 const dot=new T.CircleGeometry(.5,19);
 const liftLight={value:0};
 const reel=new T.CylinderGeometry(.5,.5,1,40),rim=new T.TorusGeometry(1,.011,5,50);
 const label=document.createElement('canvas');label.width=1024;label.height=1024;
 const ctx=label.getContext('2d');
 const cases=[];
 for(const [i,finish,title,mark,note] of loads){
   const x=(i<4?-1:1)*7.26,z=i===1?14.21:i===5?.56:-16.44;
   const stand=new T.Group();stand.position.set(x,0,z);hangar.add(stand);
   stand.rotation.y=i<4?Math.PI/2:-Math.PI/2;
   for(const s of [-1,1]){
     for(const t of [-1,1]){
       const px=s*.532,pz=t*.32;
       box(steel,px,.39,pz,.069,.55,.069);
       side(rubber,px,.105,pz,.209,.091);
       side(brass,px,.105,pz,.084,.108)
     }
     box(rubber,s*.531,.604,0,.14,.244,.896);
     box(steel,0,.233,s*.322,1.14,.073,.069);
     box(ink,s*.694,1.024,0,.056,.261,.952);
     box(steel,s*.692,1.126,0,.061,.052,.928);
     box(finish,s*.687,.902,0,.052,.268,.856);
     round(brass,s*.492,1.032,.452,.098,.218,.065)
   }
   round(ink,0,.686,0,1.526,.176,1.04);
   round(finish,0,.887,0,1.41,.311,.922);
   box(rubber,0,1.024,0,1.346,.017,.857);
   box(ink,0,1.032,.444,1.274,.177,.058);
   box(steel,0,1.118,.45,1.295,.019,.081);
   strip(0xffbc62,0,.89,.467,.251,.03,.019);
   if(i===1){
     for(let k=0;k<11;k++){
       const a=k-5;
       box([cream,0xb74129,ink,0x4b796e][k%4],-.409+.031*a,1.144,.014,.029,.432,.65,0,0,-.051);
       box(ink,-.41+a*.031,1.18,.347,.024,.114,.019)
     }
     box(cream,.207,1.069,.01,.679,.069,.719);
     part(reel,rubber,.207,1.116,.01,.634,.023,.634);
     for(const r of [.21,.241,.254,.29,.303])part(rim,0x424050,.207,1.128,.01,r,r,r,Math.PI/2);
     part(reel,0xb1351f,.207,1.132,.01,.224,.014,.224);
     peg(cream,.207,1.142,.01,.03,.014);
   }else if(i===3){
     for(let j=0;j<11;j++){
       const x=(j%4-1.5)*.307,z=(Math.floor(j/4)-1)*.263,y=1.177+.014*Math.cos(j*13);
       part(dot,0x100a04,x,1.038,z,.29,.208,.25,-Math.PI/2);
       part(peel,[0xd55907,0xe87c04,0xda6b03,0xe05b0c][j%4],x,y,z,.289,.251,.265);
       part(line,0xb15a12,x,y+.122,z,.045,.045,.045,Math.PI/2);
       peg(0x4f3b14,x,y+.133,z,.015,.045);
       part(cap,j%2?0x345130:0x63713a,x+.03,y+.13,z,.112,.021,.049,0,j*.52,.26)
     }
   }else if(i===5){
     for(const s of [-1,0,1]){
       round(s?0xab7141:0x946337,s*.369,1.19,0,.332,.364,.61);
       round(cream,s*.369,1.38,0,.335,.074,.61);
       box(ink,s*.369,1.413,0,.154,.018,.214);
       for(let j=0;j<4;j++)box(brass,s*.369,1.424,-.063+j*.037,.112,.005,.016)
     }
   }else{
     for(const s of [-1,1]){
       const x=s*.315;
       part(reel,ink,x,1.13,0,.56,.14,.56);
       part(reel,steel,x,1.203,0,.611,.022,.611);
       part(reel,ink,x,1.223,0,.109,.021,.109);
       for(let j=0;j<6;j++){
         const a=j*Math.PI/3;
         part(reel,rubber,x+.181*Math.cos(a),1.217,.181*Math.sin(a),.137,.01,.137);
       }
     }
   }
   const frame=mount(stand);
   const metal=frame.children[0].material;
   if(i===1){
     metal.onBeforeCompile=s=>{
       s.uniforms.latch=liftLight;
       s.vertexShader='varying vec3 atTray;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\natTray=position;');
       s.fragmentShader='uniform float latch; varying vec3 atTray;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         float key=smoothstep(.81,1.31,atTray.y);
         float grain=fract(52.982*fract(dot(floor(atTray.xz*344.+atTray.y*287.),vec2(.06711056,.00583715))));
         float seam=1.-smoothstep(.019,.167,min(.659-abs(atTray.x),.408-abs(atTray.z)));
         outgoingLight+=vec3(.86,.63,.38)*diffuseColor.rgb*key*(.14+.85*latch);
         outgoingLight+=vec3(.032,.041,.061)*key*latch;
         outgoingLight*=(.956+.083*grain)*(1.-.41*seam*(1.-smoothstep(1.031,1.25,atTray.y)));
         #include <opaque_fragment>`)
     }
   }
   frame.children[0].castShadow=true;
   round(finish,0,.13,.431,1.404,.17,.924);
   round(ink,0,.032,.443,1.302,.041,.82);
   for(const s of [-1,1]){
     box(steel,s*.487,.149,.438,.092,.197,.927);
     strip(0xffd996,s*.44,.01,.767,.283,.031,.026)
   }
   for(const s of [-1,1]){
     box(finish,s*.667,-.141,.426,.061,.367,.904);
     box(ink,s*.531,-.136,.87,.103,.292,.062)
   }
   box(finish,0,-.141,.891,1.392,.371,.062);
   const lid=mount(stand,0,1.452,-.445);
   lid.children[0].castShadow=true;
   ctx.save();ctx.translate(0,cases.length*256);
   ctx.fillStyle='#e8d7b4';ctx.fillRect(0,0,1024,256);
   ctx.fillStyle='#a1391e';ctx.fillRect(21,21,12,216);
   ctx.font='600 98px Georgia';ctx.fillStyle='#2c1f18';ctx.fillText(title,61,120,898);
   ctx.font='bold 46px monospace';ctx.fillText(mark,63,204,907);
   ctx.restore();
   cases.push({i,note,lid,stand})
 }
 const map=new T.CanvasTexture(label);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const tag=new T.MeshBasicMaterial({map,toneMapped:false});
 for(const [j,{lid}] of cases.entries()){
   const paper=new T.PlaneGeometry(.91,.2275);
   const uv=paper.attributes.uv;
   for(let k=0;k<uv.count;k++)uv.setY(k,1-(j+.994-uv.getY(k)*.988)/4);
   const ticket=new T.Mesh(paper,tag);lid.add(ticket);
   ticket.position.set(0,.007,.484);ticket.rotation.x=Math.PI/2
 }
 let current=null,age=0;
 const still=new T.PerspectiveCamera(),view=new T.Vector3(),target=new T.Vector3();
 function close(){
   current.lid.rotation.x=0;current=null;liftLight.value=0;api.note('')
 }
 function inspect(id){
   current=cases.find(o=>o.i===id);age=0;
   api.foley('liftSlide',.37);
   const message=id===3&&api.has('liner-twelve')?'Eleven here. One on the bar.':id===1&&api.has('liner-vinyl')?
     (api.has('ren-vinyl')?'A second copy. Ren asked for the side without the signatures.':'Ren’s still waiting for this one.'):current.note;
   if(id===1&&!api.has('liner-vinyl'))api.discover('liner-vinyl',message);
   else api.note(message,3.62)
 }
 function frame(dt,cancel){
   if(!current)return false;
   const last=age;age+=dt;
   if(cancel||age>=4.1){close();return false}
   const {lid,stand,i}=current;
   const k=api.reduced?1:ease(age/.58)*(1-ease((age-3.43)/.55));
   lid.rotation.x=-1.82*k;liftLight.value=k;
   if(age>=.52&&last<.52){
     if(i===3)api.remember('liner-fruit');
     api.foley(i===1?'needle':i===6?'windClock':i===5?'paper':'wood',.53)
   }
   if(last<3.89&&age>=3.89)api.foley('metal',.63);
   const slide=api.reduced?0:ease(age/3.8),narrow=camera.aspect<.87;
   view.set(narrow?.09:.51-.27*slide,narrow?2.84:2.53,narrow?1.91:1.764);
   target.set(0,1.49,.016);
   stand.localToWorld(view);stand.localToWorld(target);
   still.position.copy(view);still.lookAt(target);
   camera.position.copy(view);camera.quaternion.copy(still.quaternion);
   camera.fov=narrow?82:58;camera.updateProjectionMatrix();
   return true
 }
 return {inspect,frame,close(){close();api.foley('metal',.67)},at:id=>cases.find(o=>o.i===id)?.stand.position,get active(){return !!current}}
}

// Follow the freight from the opened cases in the hangar up to the hold.
// The long face carries a lifting frame. A single route card clips to the
// end that faces the aisle. Reuse each stencil across its own consignment.
export function freightFrames(T,hold,paint,box,neon){
 const routes=['CHIEFS','NURSERY','NIGHT SHIFT','MOON LUNCH','ALBA','RED STEPS','THE PALMS','SALTWELL'];
 const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=512;
 const pen=sheet.getContext('2d'),labels=[],pose=new T.Object3D();
 for(const [i,name] of routes.entries()){
   pen.save();pen.translate(i%2*512,(i>>1)*128);
   pen.fillStyle=i%3===1?'#e1ac51':'#e6d6b1';pen.fillRect(0,0,512,128);
   pen.fillStyle=['#90321e','#153b41','#153244','#b43120'][i%4];pen.fillRect(0,0,112,128);
   pen.font='bold 71px monospace';pen.fillStyle='#f0e4c8';pen.fillText('0'+(i+1),13,85);
   pen.fillStyle='#161c20';pen.font='bold 45px monospace';pen.fillText(name,130,62,332);
   pen.fillRect(128,76,352,3);
   for(let x=131;x<292;x+=9)pen.fillRect(x,85,2+((i*3+x)%7),24);
   pen.font='bold 23px monospace';pen.fillText('SKY POST',343,107);
   pen.restore()
 }
 function stack(x,y,z,s,k,i,j,shade){
   const id=(j*5+k*3+i+(s<0?1:0))%routes.length;
   const chilled=id<2||id===3;
   const band=[0xc09054,0xd6b980,0x204351,0x754730,0xb96e2d,0x9bada3,0xba4327,0x6b8183][id];
   const casing=shade===0x556478?[0x3b575f,0x48556a,0x6a7376][id%3]:[0x943f29,0x775142,0x8e3924][id%3];
   const frame=0x30343b,foot=0x161d24;
   box(x,y,z,3.52,1.67,2.68,casing);
   for(const v of [-1,1]){
     // Two clamping collars run right round the case, clear of the skids.
     box(x+v*1.317,y,z,.217,1.775,2.774,frame);
     box(x+v*1.317,y,z,.069,1.798,2.793,band);
     box(x,y+.818*v,z,3.56,.115,2.716,frame);
     for(const b of [-1,1])box(x+v*1.325,y-.844,z+b*1.275,.411,.153,.252,foot);
     // Wide faces along the route to the bunks.
     const face=z+v*1.342;
     for(let n=-1;n<=1;n++){
       const at=x+.742*n;
       box(at,y,face,.615,1.248,.064,frame);
       box(at,y,face+v*.026,.545,1.17,.047,casing);
       if(chilled&&n){
         box(at,y+.14,face+v*.055,.421,.634,.038,foot);
         for(let r=0;r<5;r++)box(at,y-.108+.123*r,face+v*.089,.407,.064,.081,steel,0,.27*v)
       }else if(id%2||n)for(const edge of [-1,1])box(at+edge*.151,y,face+v*.058,.045,.897,.052,shade)
     }
     box(x,y-.202,face+v*.056,.475,.216,.027,foot);
     box(x,y-.178,face+v*.089,.378,.052,.042,steel);
     neon(x+.759*v,y+.409,face+v*.06,.151,.037,.029,i?0xffb653:0xbcf2ff)
   }
   if(k!==0&&j!==1&&j!==3)return;
   // The near stacks have corner castings, struts and a spring clip.
   const end=x-1.77*s;
   if(k===0)for(const edge of [-1,1]){
     box(end,y,z+edge*1.217,.084,1.69,.152,frame);
     box(end,y+.689*edge,z,.09,.092,2.373,shade);
     box(end,y+.706*edge,z+.84,.107,.139,.348,band);
     if(chilled){
       box(end,y-.154,z+edge*.457,.108,.502,.706,foot);
       for(let r=0;r<4;r++)box(end-s*.052,y-.327+r*.112,z+edge*.457,.067,.059,.662,steel,0,0,.3*s)
     }else{
       box(end,y-.148,z+edge*.563,.096,.924,.102,frame,0,edge*.91);
       box(end,y-.148,z+edge*.563,.111,.924,.04,shade,0,edge*.91)
     }
   }
   const axial=k===0,dir=axial?-s:j===1?1:-1;
   const dx=axial?end-.088*s:x,dz=axial?z:z+dir*1.461;
   const ry=axial?dir*Math.PI/2:dir<0?Math.PI:0;
   const cy=y+.256+(id%3)*.054;
   box(dx,cy,dz,1.116,.389,.039,foot,ry);
   box(dx,cy+.188,dz,1.166,.054,.101,steel,ry);
   pose.position.set(dx+(axial?dir*.022:0),cy,dz+(axial?0:dir*.022));
   pose.rotation.set(0,ry,0);pose.updateMatrix();
   labels.push([pose.matrix.clone(),id])
 }
 function finish(){
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const geo=new T.PlaneGeometry(1.03,.263),offsets=[];
   const mat=new T.MeshStandardMaterial({map,roughness:.82}),compile=paint.onBeforeCompile;
   mat.onBeforeCompile=function(shader,renderer){
     compile.call(this,shader,renderer);
     shader.vertexShader='attribute vec2 ticket;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
       #include <uv_vertex>
       vMapUv=ticket+(vMapUv*.98+.01)*vec2(.5,.25);`)
   };
   const manifest=new T.InstancedMesh(geo,mat,labels.length);
   labels.forEach(([matrix,id],n)=>{
     manifest.setMatrixAt(n,matrix);offsets.push(id%2*.5,.75-(id>>1)*.25)
   });
   geo.setAttribute('ticket',new T.InstancedBufferAttribute(new Float32Array(offsets),2));
   manifest.receiveShadow=true;hold.add(manifest)
 }
 return {stack,finish}
}
