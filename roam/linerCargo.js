import {rattle} from './deckMotion.js';
import {mandarin,packet,spool,waybill,seals} from './linerParcels.js';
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
export function cargo(T,hangar,api,camera,tex,fleck){
 const {box,round,peg,cap,part,mount,strip,side}=droidKit(T,tex);
 const peel=mandarin(T,28),bag=packet(T);
 const line=new T.TorusGeometry(1,.041,5,36);
 const dot=new T.CircleGeometry(.5,19);
 const liftLight={value:0},bay={value:0};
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
   box(finish,0,1.234,-.438,1.374,.41,.071);
   box(rubber,0,1.255,-.393,1.286,.348,.019);
   strip(0xffbc62,0,.89,.467,.251,.03,.019);
   // The handle stands clear of the catches at both ends of the rail.
   for(const s of [-1,1]){
     box(steel,s*.642,1.136,0,.045,.024,.85);
     box(ink,s*.649,1.155,0,.032,.017,.85);
     box(rubber,s*.494,1.046,.492,.074,.085,.018);
     for(const end of [-1,1])peg(brass,s*.642,1.17,end*.35,.023,.023);
     side(brass,s*.443,1.45,-.445,.079,.19);
     box(steel,s*.443,1.366,-.377,.184,.153,.023);
     for(const d of [-1,1])part(reel,ink,s*.443+d*.056,1.331,-.363,.029,.016,.029,Math.PI/2);
     for(const d of [-1,1])side(steel,s*.443+d*.114,1.45,-.445,.085,.03)
   }
   box(steel,0,.966,.518,.413,.053,.063);
   for(const s of [-1,1])round(steel,.181*s,.965,.484,.061,.079,.098);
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
     const cradle=new T.LatheGeometry([[.062,0],[.109,.008],[.133,.051],[.141,.061],[.138,.065],[.126,.057],[.101,.018],[.061,.006]].map(([x,y])=>new T.Vector2(x,y)),22);
     for(let k=-1;k<=1;k++)box(0x765236,k*.307,1.077,0,.014,.113,.79);
     for(const k of [-1,1])box(0x966947,0,1.072,k*.1315,1.229,.103,.012);
     for(let j=0;j<11;j++){
       const x=(j%4-1.5)*.307,z=(Math.floor(j/4)-1)*.263,y=1.163+.006*Math.cos(j*13);
       part(dot,0x100a04,x,1.045,z,.29,.25,.25,-Math.PI/2);
       part(cradle,0xa97842,x,1.046,z,1,1,.91);
       part(peel,[0xd55907,0xe87c04,0xda6b03,0xe05b0c][j%4],x,y,z,.289,.251,.265);
       part(line,0xb15a12,x,y+.115,z,.031,.031,.031,Math.PI/2);
       peg(0x4f3b14,x,y+.122,z,.014,.035);
       part(cap,j%2?0x345130:0x63713a,x+.036*Math.cos(j*.52),y+.13,z-.036*Math.sin(j*.52),.121,.017,.053,0,j*.52,.26)
     }
   }else if(i===5){
     for(const s of [-1,0,1]){
       const x=.389*s;
       part(bag,[0x974029,0x1d544b,0xa26b33][s+1],x,1.219,0,1,1,1);
       for(const end of [-1,1]){
         box(cream,x,1.137,.343*end,.35,.022,.037);
         for(let k=-4;k<=4;k++)box(brass,x+.036*k,1.149,.343*end,.015,.003,.031)
       }
       for(const k of [-1,1])box(brass,x,1.371,k*.183,.243,.008,.012);
     }
   }else{
     const flange=spool(T);
     for(const s of [-1,1]){
       const x=s*.315;
       part(reel,steel,x,1.067,0,.609,.019,.609);
       part(reel,0x231618,x,1.126,0,.553,.093,.553);
       part(flange,0xa0abb3,x,1.196,0,1,1,1);
       part(reel,ink,x,1.223,0,.191,.021,.191);
       for(const r of [.101,.256,.283,.298])part(rim,brass,x,1.214,0,r,r,r,Math.PI/2);
       for(let j=0;j<32;j++){
         const a=j*Math.PI/16;
         box(j%4?0xc9c2b1:ink,x+.271*Math.cos(a),1.218,.271*Math.sin(a),.016,.005,.007,0,-a)
       }
       for(const r of [.132,.169,.204,.235])part(rim,0x69463a,x,1.173,0,r,r,r,Math.PI/2)
     }
   }
   const frame=mount(stand);
   const metal=frame.children[0].material;
   if(i===1){
     metal.onBeforeCompile=s=>{
       s.uniforms.latch=liftLight;s.uniforms.bay=bay;s.uniforms.stock={value:fleck};
       s.vertexShader='varying vec3 atTray;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\natTray=position;');
       s.fragmentShader='uniform sampler2D stock; uniform float latch,bay; varying vec3 atTray;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
         float key=smoothstep(.98,1.245,atTray.y);
         vec2 uv=atTray.xz+atTray.y*vec2(.48,-.67);
         vec3 grain=texture2D(stock,uv*.57).rgb;
         vec3 pulp=texture2D(stock,uv*2.39).rgb;
         float seam=1.-smoothstep(.019,.167,min(.659-abs(atTray.x),.408-abs(atTray.z)));
         vec3 eye=normalize(vViewPosition);
         float rim=pow(1.-saturate(dot(eye,normal)),3.);
         float lamp=saturate(dot(normal,normalize(vec3(-.7,.82,.53))));
         float glint=pow(saturate(dot(normal,normalize(vec3(-.38,.41,1.)))),24.);
         outgoingLight*=.66+.29*lamp;
         outgoingLight+=diffuseColor.rgb*(.059+.68*lamp*key*latch)*vec3(1.,.786,.56);
         outgoingLight+=vec3(.076,.105,.169)*(.42+.76*latch)*(rim+.15*key);
         if(atTray.y>1.035&&latch>.0&&abs(atTray.z)<.385){
           if(bay==3.){
             float d=length(fract(atTray.xz/vec2(.307,.263)+vec2(0.,.5))-.5);
             float peel=smoothstep(.35,.49,diffuseColor.r)*step(diffuseColor.g,.54);
             outgoingLight*=1.+peel*(grain.b-.5)*.36+peel*(pulp.g-.5)*.22;
             outgoingLight*=1.-.44*smoothstep(.37,.51,d)*(1.-smoothstep(1.13,1.265,atTray.y));
             outgoingLight+=vec3(.43,.28,.087)*peel*glint*grain.b;
           }else if(bay==5.){
             float fold=abs(fract(atTray.x/.389+.5)-.5);
             outgoingLight*=(.77+.18*grain.b+.23*grain.r)*(1.-.64*smoothstep(.32,.5,fold));
             outgoingLight+=vec3(.36,.31,.24)*glint*(.09+.62*pulp.g*pulp.g);
           }else{
             vec2 q=atTray.xz-vec2(bay==1.?.207:.315*sign(atTray.x),bay==1.?.01:0.);
             float grooves=sin(length(q)*671.);
             float sweep=pow(abs(dot(normalize(q+.00001),vec2(.82,.572))),12.);
             float edge=1.-smoothstep(.29,.333,length(q));
             outgoingLight+=edge*vec3(.16,.149,.142)*sweep*(.62+.19*grooves);
             outgoingLight+=edge*vec3(.18,.164,.147)*glint;
           }
         }
         outgoingLight*=(.942+.108*grain.b)*(1.-.41*seam*(1.-smoothstep(1.031,1.25,atTray.y)));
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
   waybill(ctx,cases.length,title,mark);
   cases.push({i,note,lid,stand})
 }
 const map=new T.CanvasTexture(label);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 const tag=new T.MeshBasicMaterial({map,toneMapped:false});
 for(const [j,c] of cases.entries()){
   const {lid,stand}=c;
   c.seals=seals(T,j,stand,tag);
   const paper=new T.PlaneGeometry(.91,.2275);
   const uv=paper.attributes.uv;
   for(let k=0;k<uv.count;k++)uv.setY(k,1-(j+.994-uv.getY(k)*.988)/4);
   const ticket=new T.Mesh(paper,tag);lid.add(ticket);
   ticket.position.set(0,.007,.484);ticket.rotation.x=Math.PI/2
 }
 let current=null,age=0;
 const still=new T.PerspectiveCamera(),view=new T.Vector3(),target=new T.Vector3();
 function close(){
   current.lid.rotation.x=0;current.seals.visible=false;current=null;liftLight.value=0;api.note('')
 }
 function inspect(id){
   current=cases.find(o=>o.i===id);age=0;bay.value=id;
   api.foley('liftSlide',.37);
   const message=id===3&&api.has('liner-twelve')?'Eleven here. One on the bar.':id===1&&api.has('liner-vinyl')?
     (api.has('ren-vinyl')?'A second copy. Ren asked for the side without the signatures.':'Ren’s still waiting for this one.'):current.note;
   if(id===1&&!api.has('liner-vinyl'))api.discover('liner-vinyl',message);
   else api.note(message,3.62)
 }
 function frame(dt,cancel,impact){
   for(const c of cases){
     const p=c.stand.position;
     c.stand.rotation.z=api.reduced?0:.019*rattle(impact,p.x,p.z)
   }
   if(!current)return false;
   const last=age;age+=dt;
   if(cancel||age>=4.1){close();return false}
   const {lid,stand,i}=current;
   const k=api.reduced?1:ease(age/.58)*(1-ease((age-3.43)/.55));
   const hit=Math.max(0,age-.52);
   const bounce=api.reduced?0:.073*Math.sin(hit*23)*Math.exp(-hit*9.3);
   lid.rotation.x=-1.82*k-bounce;liftLight.value=k;
   current.seals.visible=k>.059;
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
 const routes=['CHIEFS','NURSERY','NIGHT SHIFT','MOON LUNCH','ALBA','RED STEPS','FASTLANE','SALTWELL'];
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
