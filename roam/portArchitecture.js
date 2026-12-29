import {passageFrame,passage,wayfinding} from './passage.js';
import {palmsFront} from './palmsFront.js';
import {annex} from './palms.js';
import {clubDoor,pivot,swing} from './clubDoor.js';
// Ocean Drive. Each of the four corners of a city block has its own address.
// Local u runs along the shopfront, +v is out towards the pavement.
import {coastalFinish} from './streetGloss.js';
import {kiln,firedClay} from './kiln.js';
import {glazing} from './portGlazing.js';
import {gymWindow,gymDoor,slidingFrame} from './gymWindow.js';
import {gymMark} from './gymMark.js';
export {gymDoor};
const {PI,sin,cos,abs,min,max,exp,hypot,atan2}=Math;
const ink=0x202431,bronze=0xa86e36,cream=0xffecbc,porcelain=0xfff3d0,terra=0xac4130,oak=0x975136;
const teal=0x135362,blue=0x22566f,mint=0x92c0aa,brick=0x9b533e,shade=0x372737;
const sun=0xffcd75,tube=0xffe8ac,wine=0x73252c,leaf=0x466637,pink=0xff6152;
const colors=[0xe4a669,0x638578,0xac4333,0x1c635e,0x6b4b68,0x905142];
const windows=[0x27434e,0x324856,0xa98763,0x517077,0x253849,0x2b333c];

// A shared, tileable noise source. Hardware mipmaps stop the smallest chips
// from shimmering when the player drives past at speed.
let patinaBytes;
function patina(T){
 if(!patinaBytes){
   const data=new Uint8Array(256*256);
   let seed=734;
   for(let i=0;i<data.length;i++){
     seed=(Math.imul(1664525,seed)+1013904223)>>>0;
     data[i]=seed>>>24
   }
   patinaBytes=data
 }
 const map=new T.DataTexture(patinaBytes,256,256,T.RedFormat);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
 return map
}

function plaster(T,masonry,wear,paving){
 const mat=new T.MeshLambertMaterial();
 mat.weather=wear;
 if(masonry)mat.bricks=kiln(T);
 mat.customProgramCacheKey=()=>masonry?'nami-brick':'nami-lime';
 mat.onBeforeCompile=shader=>{
   const coords='varying vec3 wallPt;varying vec3 faceNormal;varying float relief;flat varying float finish;flat varying vec3 edgeAxis;varying vec4 mill;\n';
   shader.vertexShader=coords+'attribute float facing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     finish=mod(facing,8.);
     wallPt=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     faceNormal=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
     // Keep window trim, rails and rounded poles smooth. The two wider
     // dimensions distinguish a plaster panel from a long narrow strip.
     vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     // Orthogonal coordinates in metres across just this face. Round
     // exposed corners analytically, leaving rods and boards alone.
     vec3 u=abs(normal.x)>.9?vec3(0.,1.,0.):vec3(1.,0.,0.);
     vec3 v=cross(normal,u);
     vec3 a=mat3(modelMatrix)*mat3(instanceMatrix)*u;
     edgeAxis=normalize(a);
     vec2 extent=vec2(length(a),length(mat3(instanceMatrix)*v));
     mill=vec4(vec2(dot(position,u),dot(position,v))*extent,.5*extent+step(7.,facing)*3.);
     relief=smoothstep(.09,.36,max(min(span.x,span.y),min(max(span.x,span.y),span.z)));
   `);
   shader.uniforms.wear={value:wear};
   if(masonry)shader.uniforms.brickwork={value:mat.bricks};
   shader.uniforms.grit=paving.concrete;
   shader.uniforms.finishMap=paving.concreteR;
   for(const k of ['streetLights','streetEyes','streetHeight','streetReady'])shader.uniforms[k]=paving[k];
   shader.fragmentShader=coastalFinish+(masonry?firedClay:'')+'uniform sampler2D wear,grit,finishMap;\n'+coords+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 at=abs(faceNormal.y)>.72?wallPt.xz:vec2(abs(faceNormal.x)>.72?wallPt.z:wallPt.x,wallPt.y);
     float grain=texture2D(wear,at*.48).r;
     float surface=texture2D(wear,at*.072).r;
     float wallWear=texture2D(wear,at*.0039).r;
     float water=texture2D(wear,at*vec2(.052,.0018)).r;
     float stain=smoothstep(.14,.65,wallWear*.72+surface*.17+water*.11);
     float salt=1.-smoothstep(.04,.39+.2*water,wallPt.y-.082*(surface-.5));
     float coarse=.84+.096*surface+.092*grain+.083*stain;
     diffuseColor.rgb*=coarse*(.965+.035*water);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.083,.069),.39*salt);
     diffuseColor.rgb*=.71+.29*smoothstep(.02,.88,wallPt.y);
     // Grime below sills and terraces. The arcade canopy keeps a dry shadow.
     float band=mod(wallPt.y-.85,3.05);
     float streak=exp(-max(0.,3.05-band)*5.)*smoothstep(.18,.61,water+.22*surface);
     diffuseColor.rgb*=1.-.3*streak*smoothstep(3.25,4.55,wallPt.y);
     if(wallPt.x<8. && wallPt.z>0. && wallPt.z<13.2 && wallPt.y<3.27){
       float gleam=exp(-1.32*abs(wallPt.y-2.65))*exp(-1.13*abs(wallPt.x-5.65));
       diffuseColor.rgb+=vec3(.156,.067,.017)*gleam;
     }
     vec2 slope;
     #ifdef MASONRY
       vec3 fired=brickFace(at,diffuseColor.rgb,slope);
       // Retain the damp and salt darkening in recessed joints.
       diffuseColor.rgb=fired*(.88+.12*stain)*(1.-.14*salt);
     #else
     // The promenade's aggregate scan has a second life in the render.
     // Red is mineral colour, green/blue are the two slopes, not albedo.
     vec2 gritUV=at*.82+wallPt.y*.021;
     vec3 chip=texture2D(grit,gritUV).rgb;
     float porous=texture2D(finishMap,gritUV).r;
     float body=relief*step(.01,dot(chip,chip))*(1.-smoothstep(12.,33.,length(vViewPosition)));
     // The fine water streaks follow the facade, the glaze follows the tile.
     if(finish>0.){
       body*=.136;
       if(finish==2.){
         vec2 q=at/vec2(.264,.132);
         q.x+=.5*mod(floor(q.y),2.);
         vec2 g=fract(q)-.5;
         vec2 aa=max(fwidth(q),vec2(.001));
         vec2 m=1.-smoothstep(.465-aa*.55,.484+aa*.55,abs(g));
         float grout=1.-m.x*m.y;
         float vis=1.-smoothstep(.36,1.35,max(aa.x,aa.y));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.212,.177,.131),grout*vis*.64);
         diffuseColor.rgb*=.965+.086*texture2D(wear,(floor(q)+.5)/256.).r;
         slope=sign(g)*smoothstep(.39,.485,abs(g))*vis*m.x*m.y*.23;
       }else slope=vec2(0.);
       if(finish==4.){
         float thread=1.-smoothstep(.002,.012,fwidth(at.x));
         diffuseColor.rgb*=.939+.061*grain+.043*thread*sin(568.*at.x);
       }
       if(finish==5.){
         vec2 ring=at*vec2(.38,.039)+.012*surface;
         float cut=texture2D(wear,ring).r;
         diffuseColor.rgb*=.83+cut*.29+.031*water;
       }
     }else slope=vec2(0.);
     slope+=(chip.gb-.5)*body*1.82;
     float speck=.54*(chip.r-.5)+.38*(porous-.78);
     diffuseColor.rgb*=1.+body*speck;
     #endif
   `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     vec3 localSlope=abs(faceNormal.y)>.72?vec3(slope.x,0.,slope.y):
       (abs(faceNormal.x)>.72?vec3(0.,slope.y,slope.x):vec3(slope,0.));
     vec2 edge=mill.zw-abs(mill.xy);
     vec2 pixel=max(fwidth(mill.xy),vec2(.00031));
     float bevel=finish==1.?.0058:finish==3.?.0038:finish==5.?.006:.0125;
     vec2 roll=(1.-smoothstep(vec2(0.),bevel+.46*pixel,edge))*min(vec2(1.),bevel*1.62/pixel);
     roll*=sign(mill.xy)*(1.-smoothstep(9.,29.,length(vViewPosition)));
     vec3 lip=edgeAxis*roll.x+cross(faceNormal,edgeAxis)*roll.y;
     normal=normalize(normal+mat3(viewMatrix)*(localSlope-faceNormal*dot(localSlope,faceNormal)+lip*.886));
     diffuseColor.rgb*=1.+.084*length(roll)*grain;
   `).replace('#include <opaque_fragment>',`
     float close=1.-smoothstep(16.,38.,length(vViewPosition));
     if(close>.001){
       vec3 n=inverseTransformDirection(normal,viewMatrix);
       float alloy=finish==1.?.73:finish==3.?.176:0.;
       float rough=finish==1.?.274:finish==2.?.311:finish==3.?.427:finish==5.?.55:.854;
       rough=clamp(rough+.134*(grain-.45)+.11*salt,.14,.98);
       vec3 lobe=coastLobe(wallPt,n,diffuseColor.rgb,reflectedLight.directDiffuse,rough,alloy);
       float openness=mix(.29,1.,smoothstep(.08,1.27,wallPt.y));
       outgoingLight*=1.-close*alloy*.265;
       outgoingLight+=lobe*close*openness*(finish==4.?.24:finish==0.?.69:1.);
     }
     #include <opaque_fragment>`)
 };
 if(masonry)mat.defines={MASONRY:1};
 return mat
}

// Store only the ink coverage for each design. Colours travel with the
// shopfront's four corners, so a new paint colour reuses the same letters.
function lettering(T,scene){
 const uv=[],point=[],paper=[],ink=[],styles=new Map(),corner=new T.Vector3();
 const colA=new T.Color(),colB=new T.Color();
 function write(matrix,x,y,z,width,height,words,background,color,yaw=0,face='normal'){
   const key=[words,face].join('/');
   if(!styles.has(key)){
     const i=styles.size;
     styles.set(key,{words,face,u:(i%4)*512,v:Math.floor(i/4)*128})
   }
   const {u,v}=styles.get(key);
   const a=colA.set(background).convertLinearToSRGB(),b=colB.set(color).convertLinearToSRGB();
   for(const [r,t] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
     corner.set(x+r*.5*width*cos(yaw),y+t*.5*height,z-r*.5*width*sin(yaw)).applyMatrix4(matrix);
     point.push(corner.x,corner.y,corner.z);paper.push(a.r,a.g,a.b);ink.push(b.r,b.g,b.b);
     uv.push((u+256+(face==='blade'?-t:r)*254)/2048,v+64-(face==='blade'?r:t)*62)
   }
 }
 function finish(){
   const scale=scene.userData.touchAuto||scene.userData.lowPower?.5:1;
   const logicalH=128*Math.ceil(styles.size/4);
   const sheet=document.createElement('canvas');sheet.width=2048*scale;sheet.height=logicalH*scale;
   const pen=sheet.getContext('2d');
   pen.scale(scale,scale);
   pen.fillStyle='#000';pen.fillRect(0,0,2048,logicalH);
   pen.fillStyle=pen.strokeStyle='#fff';pen.textAlign='center';pen.textBaseline='middle';
   for(const {u,v,face,words} of styles.values()){
     pen.save();pen.translate(u,v);
     if(face==='gym'){
       pen.scale(1,1.29);gymMark(pen,19,20,362,'#fff');
       pen.font='900 42px Arial';pen.fillText('MMA',452,50,97)
     }else if(face==='blade'){
       pen.translate(256,64);pen.rotate(-PI/2);const h=470/words.length;
       pen.font='bold '+min(114,h*.96)+'px sans-serif';
       [...words].forEach((l,j)=>pen.fillText(l,0,h*(j-(words.length-1)*.5),103));
     }else{
       pen.lineWidth=2;pen.strokeRect(7,7,498,114);
       pen.font=face==='script'?'italic bold 103px Georgia':face==='film'?'bold 67px monospace':'bold 85px sans-serif';
       pen.fillText(words,256,68,470)
     }
     pen.restore()
   }
   for(let i=1;i<uv.length;i+=2)uv[i]=1-uv[i]/logicalH;
   const tex=new T.CanvasTexture(sheet);tex.format=T.RedFormat;tex.anisotropy=4;
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(point,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('paper',new T.Float32BufferAttribute(paper,3));
   geo.setAttribute('ink',new T.Float32BufferAttribute(ink,3));
   geo.computeBoundingSphere();
   const paint=new T.MeshBasicMaterial({map:tex,toneMapped:false});
   paint.customProgramCacheKey=()=>'port-lettering';
   paint.onBeforeCompile=s=>{
     const vary='varying vec3 vPaper, vInk;\n';
     s.vertexShader=vary+'attribute vec3 paper, ink;\n'+s.vertexShader.replace('#include <uv_vertex>',
       '#include <uv_vertex>\n vPaper=paper;vInk=ink;');
     s.fragmentShader=vary+s.fragmentShader.replace('#include <map_fragment>',
       'diffuseColor=sRGBTransferEOTF(vec4(mix(vPaper,vInk,texture2D(map,vMapUv).r),1.));')
   };
   scene.add(new T.Mesh(geo,paint))
 }
 return {write,finish}
}

export function waterfront(T,scene,foley,paving){
 const wear=patina(T),lamp=new T.MeshBasicMaterial({toneMapped:false}),stone=plaster(T,false,wear,paving),masonry=plaster(T,true,wear,paving);
 const windows=glazing(T),{clear:glass,room}=windows;
 const surfboard=new T.SphereGeometry(.5,12,12);
 // A soft rail, fuller nose and pinched tail on the boards in the surf shop.
 const shell=surfboard.attributes.position;
 for(let i=0;i<shell.count;i++){
   const y=shell.getY(i);
   shell.setXYZ(i,shell.getX(i)*(1+.31*y),y,shell.getZ(i)+y*y*.62)
 }
 surfboard.computeVertexNormals();
 const parts={surfboard,wall:new T.BoxGeometry(),brick:new T.BoxGeometry(),bulb:new T.BoxGeometry(),room:new T.PlaneGeometry(),pane:new T.PlaneGeometry(),pole:new T.CylinderGeometry(.5,.5,1,10),round:new T.SphereGeometry(.5,10,6)};
 for(const g of Object.values(parts))g.computeBoundingSphere();
 const mats={surfboard:stone,wall:stone,brick:masonry,bulb:lamp,room,pane:glass,pole:stone,round:lamp};
 const signs=lettering(T,scene),dummy=new T.Object3D(),tint=new T.Color(),hinges=[];
 const compact=!!(scene.userData?.touchAuto||scene.userData?.lowPower);
 const set=new Map(),stagedBlock=new Map(),blocks=[];
 let frame=new T.Matrix4(),inBlock=false;
 function aim(x,z,a){frame.makeRotationY(a);frame.setPosition(x,0,z)}
 function add(kind,x,y,z,w,h,d,color,yaw=0,roll=0,pitch=0,canvas=false){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(pitch,yaw,roll,'YXZ');dummy.updateMatrix();
   if(!set.has(kind))set.set(kind,[]);
   const finish=kind==='brick'?0:canvas?4:color===bronze?1:color===oak||color===wine?5:
     kind==='pole'||kind==='surfboard'?3:color===teal&&y<3.8&&h>.134&&w>.16?2:
     (color===ink||color===teal||color===blue||min(w,h)<.098)?3:0;
   set.get(kind).push([dummy.matrix.clone().premultiply(frame),color,finish])
 }
 function mergeInto(target){
   for(const [kind,items] of set){
     let list=target.get(kind);
     if(!list){list=[];target.set(kind,list)}
     for(let i=0;i<items.length;i++)list.push(items[i])
   }
   set.clear()
 }
 function emit(source,parent,record){
   for(const [kind,items] of source){
     const shape=parts[kind],coat=mats[kind]===stone||mats[kind]===masonry;
     const geo=coat&&shape.hasAttribute('facing')?shape.clone():shape;
     const n=items.length;
     const facing=coat?new Uint8Array(n):null,bias=kind==='pole'||kind==='surfboard'?8:0;
     const o=new T.InstancedMesh(geo,mats[kind],n);
     for(let i=0;i<n;i++){
       const [m,c,f]=items[i];
       o.setMatrixAt(i,m);o.setColorAt(i,tint.setHex(c));
       if(facing)facing[i]=f+bias
     }
     if(facing)geo.setAttribute('facing',new T.InstancedBufferAttribute(facing,1));
     o.computeBoundingSphere?.();
     o.castShadow=coat&&(!compact||kind==='wall'||kind==='brick');
     o.receiveShadow=coat;
     parent.add(o);
     if(record){
       record.all.push(o);
       if(kind==='surfboard'||kind==='pole'||kind==='round'||kind==='pane'||(record.inland&&kind==='bulb'))record.detail.push(o)
     }
   }
   source.clear()
 }
 function flush(parent=scene){
   if(parent===scene&&inBlock){mergeInto(stagedBlock);return}
   emit(set,parent,null)
 }
 function flushBlock(cx,cz,inland){
   mergeInto(stagedBlock);
   const record={cx,cz,inland,all:[],detail:[],allVis:true,detailVis:true};
   emit(stagedBlock,scene,record);
   blocks.push(record)
 }
 function box(...p){add('wall',...p)}
 function light(...p){add('bulb',...p)}
 function pane(x,y,z,w,h,yaw=0,coat=0xffffff){add('pane',x,y,z,w,h,1,coat,yaw)}
 function globe(x,y,z,d,c=tube){add('round',x,y,z,d,d,d,c)}
 function post(x,y,z,d,h,c){add('pole',x,y,z,d,h,d,c)}
 function label(...p){signs.write(frame,...p)}
 function rail(x,y,z,u,v,w,r,c){
   const a=u-x,b=v-y,e=w-z;
   add('wall',x+a*.5,y+b*.5,z+e*.5,r,r,hypot(a,b,e),c,atan2(a,e),0,-atan2(b,hypot(a,e)))
 }
 function arch(x,y,z,r,d,w,c){
   for(let j=0;j<14;j++){
     const a=(j+.5)*PI/14;
     box(x+r*cos(a),y+r*sin(a),z,d,.229*r,w,c,0,a)
   }
 }
 function tub(x,y,z,w){
   box(x,y+.158,z,w,.318,.428,terra);
   box(x,y+.29,z,w+.08,.1,.486,oak);
   for(let j=-2;j<=2;j++){
     const h=.297+.12*sin(j*13+x);
     box(x+j*w*.18,y+.41,z+.04*cos(j*5),w*.286,h,.415,j%2?leaf:0x798330,j*.59,j*.063);
     if(!j)box(x,y+.558,z+.147,.23,.17,.13,0xb93057,0,.28)
   }
 }
 function door(x,z,c){
   box(x,1.255,z,1.185,2.51,.124,c);
   box(x,1.43,z+.073,.951,1.774,.046,0x183645);
   for(const s of [-1,1])box(x+s*.629,1.314,z+.068,.103,2.632,.151,cream);
   for(const h of [.551,1.714,2.32])box(x,h,z+.115,1.041,.063,.044,c);
   box(x+.354,1.12,z+.176,.049,.558,.067,bronze);
   box(x,2.573,z+.08,1.398,.14,.153,cream);pane(x,1.447,z+.147,.94,1.741)
 }
 function shutter(x,y,z,w,h,tone,louver=false){
   box(x,y,z,w+.18,h+.167,.156,ink);
   add('room',x,y,z+.082,w,h,1,tone);
   for(const side of [-1,1])box(x+side*(w*.5+.026),y,z+.125,.053,h+.073,.153,0x6a665d);
   box(x,y,z+.14,.048,h,.081,cream);
   box(x,y+h*.242,z+.13,w,.039,.061,cream);
   box(x,y-h*.5-.112,z+.064,w+.378,.126,.39,cream);
   if(louver)for(const side of [-1,1]){
     box(x+side*(w*.5+.276),y,z+.07,.342,h,.098,teal);
     for(let j=-2;j<=2;j++)box(x+side*(w*.5+.276),y+j*h*.147,z+.126,.328,.06,.088,0x417477,0,0,.498)
   }
 }
 function awning(x,y,z,w,n,c){
   for(let i=0;i<n;i++){
     const a=x+((i+.5)/n-.5)*w;
     box(a,y,z,w/n+.003,.085,1.49,i%2?c:cream,0,0,.326,true);
     box(a,y-.356,z+.698,w/n+.003,.222,.085,i%2?c:cream,0,0,0,true)
   }
 }
 // Each shop window has a real 1.7 metre display case behind its glass.
 function display(x,z,w,type,seed){
   const surf=type==='surf',records=type==='records',coffee=type==='cafe';
   box(x,1.563,z-1.78,w,3.147,.12,coffee?0x54302b:0x27323d);
   box(x,.281,z-.851,w,.562,1.864,oak);box(x,.606,z-.851,w,.096,1.864,0xffd388);
   box(x,2.93,z-.85,w,.16,1.844,shadeWood);
   light(x,2.834,z-.434,w*.861,.06,.092,tube);
   for(const s of [-1,1])box(x+s*w*.494,1.478,z-.842,.117,2.903,1.841,0x3d302d);
   if(surf){
     for(let i=-1;i<=1;i++){
       const a=x+i*w*.27;
       const paint=colors[(i+seed+6)%6];
       const depth=z-.683+i*.14;
       add('surfboard',a,1.608,depth,.548,1.863,.103,paint,0,-.083);
       add('surfboard',a,1.608,depth+.009,.041,1.847,.104,cream,0,-.083);
       for(const y of [.977,1.051])box(a-.049,y,depth+.044,.361,.039,.012,cream,0,-.064)

     }
     box(x,.736,z-.691,w*.84,.095,.493,shadeWood);
     for(const direction of [-1,1])box(x+direction*w*.398,.938,z-.683,.054,.527,.451,bronze)
   }else if(records){
     for(let row=0;row<2;row++){
       box(x,.836+row*.85,z-.877,w*.94,.09,1.038,bronze);
       for(let i=-2;i<=2;i++){
         const a=x+i*w*.178;
         box(a,1.125+row*.85,z-.59,w*.168,.553,.084,colors[(i+row+seed+6)%6],0,0,-.205);
         add('round',a,1.16+row*.85,z-.527,.371,.371,.046,ink);
         globe(a,1.17+row*.85,z-.493,.102,tube)
       }
     }
   }else{
     for(const s of [-1,1]){
       box(x+s*w*.34,.846,z-.925,.593,.308,.925,wine);
       box(x+s*w*.396,1.243,z-.925,.175,.734,1.035,terra,0,s*.142)
     }
     post(x,.977,z-.901,.078,.798,ink);
     post(x,1.348,z-.904,w*.498,.081,bronze);
     post(x,1.389,z-.904,w*.508,.057,cream);
     for(const s of [-1,1]){
       const u=x+s*w*.129,v=z-.79+s*.077;
       post(u,1.438,v,.224,.024,porcelain);
       post(u,1.49,v,.149,.102,porcelain);
       post(u,1.541,v,.133,.012,shadeWood);
       post(u+s*.091,1.49,v,.048,.069,cream);
       box(x+s*w*.426,1.549,z-.918,.071,.056,1.015,cream);
       for(let j=-2;j<=2;j++)box(x+s*w*.348,1.27,z-.924+j*.181,.064,.481,.157,wine)
     }
     post(x,2.556,z-.888,.028,.619,ink);
     post(x,2.337,z-.888,.368,.145,shadeWood);
     post(x,2.259,z-.888,.422,.044,bronze);
     globe(x,2.228,z-.888,.235,sun);
     for(let j=-2;j<=2;j++){
       const u=x+j*.192,h=.25+.206*(j%2);
       post(u,1.79+h*.5,z-1.533,.113,h,j%2?teal:wine)
     }
     box(x,1.754,z-1.577,w*.71,.057,.252,oak)

   }
   for(const s of [-1,1])box(x+s*w*.49,1.694,z,.084,2.355,.15,ink);
   box(x,2.437,z,w,.072,.125,ink);pane(x,1.733,z+.018,w-.09,2.243);
   box(x,.569,z,w+.112,.096,.33,cream)
 }
 const shadeWood=0x67473a;

 // A curved south-west corner. Each segment follows the same radius from
 // tiled plinth to the upper sun deck, with glass recessed behind the fins.
 function stream(y,h,reach,c,kind='wall'){
   const r=2.19+reach,x=4.28,z=-2.19;
   if(y>2)add(kind,-1.088,y,reach,10.746,h,.184,c);
   add(kind,6.47+reach,y,-5.79,.184,h,7.21,c);
   for(let j=0;j<13;j++){
     const a=(j+.5)*PI/26;
     add(kind,x+r*sin(a),y,z+r*cos(a),.122*r+.01,h,.183,c,a)
   }
 }
 function cabinet(x,z,c,glow){
   box(x,.564,z-.367,1.06,1.118,.714,ink);
   box(x,1.558,z-.44,1.012,.956,.479,c);
   for(const s of [-1,1]){
     box(x+s*.522,1.103,z-.32,.086,2.18,.74,c);
     light(x+s*.522,1.171,z+.067,.038,1.978,.034,glow)
   }
   box(x,1.03,z-.009,1.116,.153,.43,ink);
   box(x,1.524,z-.166,.982,.818,.123,0x100f22);
   box(x,2.095,z-.259,1.114,.243,.729,ink);
   light(x,2.095,z+.118,.894,.117,.025,glow);
   box(x,1.55,z-.085,.706,.587,.069,0x0f1d31);
   for(let j=-4;j<=4;j++)light(x+j*.074,1.45+.181*sin(j),z-.036,.032,.031,.026,j%2?glow:tube);
   for(let j=-1;j<=1;j++)light(x+.17*j,1.619,z-.036,.085,.091,.026,glow);
   post(x-.222,1.149,z+.091,.025,.111,cream);globe(x-.222,1.213,z+.091,.097,pink);
   for(let j=0;j<3;j++)globe(x+.071+j*.126,1.117,z+.083,.066,j?sun:glow);
   box(x,.598,z,.374,.198,.065,c);light(x,.608,z+.041,.149,.027,.018,glow)
 }
 function jazz(){
   const x=5.599,z=6.45;
   aim(x,z,-PI/2);
   box(-.274,1.88,-5.327,12.22,3.76,5.54,shade);
   box(-3.33,1.782,-1.65,6.168,3.574,2.54,teal);
   for(const u of [-6.24,-4.18,-.32,1.06,4.26])box(u,1.876,-.473,.27,3.752,1.084,teal);
   // Real illuminated stairs behind the paired pivot doors.
   for(let j=0;j<10;j++){
     const y=(j+1)*.142;
     box(2.74,y*.5,-.46-.244*j,3.02,y,.261,0x63252d);
     light(2.74,y,-.332-.244*j,2.61,.026,.026,0xe8ae69)
   }
   for(const s of [-1,1]){
     const u=2.74+s*1.433;
     box(u,1.88,-1.434,.293,3.642,2.971,shadeWood);
     rail(u-s*.231,1,-.292,u-s*.231,2.302,-2.581,.058,bronze);
     for(let j=0;j<5;j++)box(u+s*.063+(j-2)*.104,1.782,.061,.061,3.56,.217,j===2?bronze:teal);
     globe(2.74+s*1.573,2.32,.257,.311);
     box(2.74+s*1.573,2.098,.153,.092,.298,.18,bronze);
   }
   box(2.74,2.37,-2.715,3.264,1.97,.063,0x2a1421);
   for(let i=-8;i<=8;i++)box(2.74+i*.154,2.32,-2.617,.152,1.69,.187,i%2?0x6c1c2b:0x9f2e33,i%2?.29:-.29);
   box(2.74,2.91,-.72,2.937,.31,1.722,bronze);
   arch(2.74,2.17,.015,1.232,.168,.19,bronze);
   box(2.74,3.476,.891,3.622,.938,.213,bronze);
   label(2.74,3.476,1.007,3.492,.847,'Chiefs','#421621','#ffd796',0,'script');
   for(const offset of [-1.479,1.479]){
     const u=2.74+offset;
     rail(u,3.729,.128,u,3.907,.915,.052,bronze);
     box(u,3.829,.886,.057,.216,.072,ink)
   }
   // Two arcade bays and a line of orange glass globes.
   display(-5.187,-.262,1.819,'records',2);
   box(-2.431,1.472,-.292,3.667,2.95,.19,ink);
   for(let j=-4;j<=4;j++)box(-2.437+j*.39,1.901,-.151,.214,2.04,.118,j%2?teal:0x18323f);
   cabinet(-2.451,.029,0xa32b29,sun);
   label(-2.451,2.37,.046,1.963,.319,'SUNJACK','#1c1a32','#ffca73');
   // A folded canopy, two narrow ticket windows and a brass kick rail.
   box(-1.087,3.169,.291,10.632,.091,1.084,shadeWood);
   for(let i=0;i<7;i++)box(-1.083,3.113,.054+.124*i,10.665,.037,.032,bronze);
   for(const x of [-3.573,-1.308]){
     box(x,1.443,.036,.678,1.75,.126,teal);
     box(x,1.621,.115,.59,.971,.06,ink);
     for(const h of [.59,1.114,2.093])box(x,h,.147,.73,.049,.109,bronze);
     for(const side of [-1,1])box(x+.315*side,1.621,.157,.029,.981,.051,bronze);
     for(let k=0;k<4;k++)light(x+.044*k,1.325+.156*k,.149,.39-.045*k,.024,.009,0xffcb8e)
   }
   for(const u of [-5.31,-3.91,-2.61,-1.27,.091]){
     post(u,3.065,.471,.131,.058,bronze);
     post(u,2.789,.471,.102,.094,bronze)
   }
   for(const u of [-5.31,-3.91,-2.61,-1.27,.091,4.328]){
     post(u,2.944,.471,.024,.61,ink);globe(u,2.616,.471,.324,0xff9927);
     for(const h of [2.462,2.758])post(u,h,.471,.194,.035,ink)
   }
   for(const [h,d,offset,col] of [[3.411,.412,.71,teal],[3.641,.128,.787,cream],[3.791,.215,.642,teal]]){
     stream(h,d,offset,col)
   }
   for(const y of [3.316,3.478])stream(y,.04,.812,sun,'bulb');
   // A dark curved lounge window, with a lit banquette beyond the glass.
   stream(1.37,2.74,-.868,0x281d29);
   for(let j=0;j<8;j++){
     const a=(j+.5)*PI/16,u=sin(a),v=cos(a);
     const segment=(r,y,w,h,d,c)=>box(4.28+r*u,y,-2.19+r*v,w,h,d,c,a);
     segment(2.13,.354,.43,.708,.242,teal);
     segment(2.13,2.778,.43,.63,.242,teal);
     segment(1.622,.878,.346,.338,.512,wine);
     segment(2.11,1.572,.042,1.87,.085,bronze);
     pane(4.28+2.106*u,1.579,-2.19+2.106*v,.421,1.841,a);
     if(j%3===1)globe(4.28+1.673*u,2.014,-2.19+1.673*v,.19)
   }
   stream(.137,.257,.041,ink);
   stream(.32,.046,.063,bronze);
   for(let j=0;j<2;j++){
     const floor=3.88+2.954*j;
     box(-.547,floor+1.426,-4.95,11.73,2.924,8.79,0x1e4348);
     stream(floor+1.412,2.922,-.269,0x173041);
     stream(floor+.362,.645,.216,porcelain);
     stream(floor+2.65,.548,.306,porcelain);
     stream(floor+2.889,.124,.593,0x92b79e);
     stream(floor+2.967,.109,.639,cream);
     for(let k=0;k<9;k++){
       const u=-5.797+k*1.21;
       add('room',u,floor+1.51,-.124,1.119,1.951,1,windows[(j*3+k)%6]);
       box(u+.601,floor+1.48,-.026,.075,1.892,.332,teal);
       if(k%4===1)box(u,floor+2.264,-.067,1.093,.22,.047,0x5f4634)
     }
     for(let k=0;k<7;k++){
       const a=PI*k/12;box(4.28+2.041*sin(a),floor+1.53,-2.19+2.041*cos(a),.058,1.883,.128,cream,a);
       const b=a+PI/24;
       if(k<6)add('room',4.28+2.027*sin(b),floor+1.53,-2.19+2.027*cos(b),.494,1.91,1,windows[(j+k+3)%6],b)
     }
     for(let k=0;k<6;k++){
       box(6.333,floor+1.522,-2.88-k*1.178,.197,1.935,.089,teal);
       add('room',6.332,floor+1.529,-3.457-k*1.178,1.122,1.92,1,windows[(j+k+2)%6],PI/2)
     }
   }
   // A ribbed beacon and slender neon letters, visible from the main avenue.
   const bx=5.433,bz=.294,ang=.709;
   for(const d of [-1,0,1]){
     const h=d?10.16:11.13;
     box(bx+d*.693*cos(ang),h*.5+1.45,bz-d*.693*sin(ang)-.55,d?.673:.782,h-2.87,.581,d?cream:teal,ang)
   }
   box(bx,6.46,bz+.164,1.238,5.694,.428,bronze,ang);
   box(bx,6.46,bz+.234,1.155,5.565,.421,wine,ang);
   label(bx+.306,6.536,bz+.525,1.097,5.21,'JAZZ','#802421','#ffe29e',ang,'blade');
   for(const d of [-1,1])light(bx+d*.612*cos(ang)+.184,6.566,bz-d*.612*sin(ang)+.32,.041,5.53,.062,sun,ang);
   for(const y of [9.73,10.093,10.456])box(5.294,y,.137,1.71,.147,.59,bronze,ang);
   post(5.181,11.31,-.322,.069,2.86,bronze);globe(5.181,12.76,-.322,.183,pink);
   box(-.427,9.79,-4.85,12, .24,8.995,cream);
   box(.18,10.374,-4.242,7.416,1.047,3.17,teal);
   for(let i=0;i<4;i++)tub(-5.49+i*2.393,9.86,-.23,1.554);
   for(const x of [4.21,1.278]){
     post(x,.519,.14,.124,.72,bronze);
     post(x,.204,.141,.274,.336,shadeWood);
     post(x,.94,.14,.172,.088,bronze)
   }
   // Only open on the centred approach, leaving the pavement clear for passers-by.
   flush();
   for(const s of [-1,1]){
     const hinge=new T.Group();
     hinge.position.set(x+.132,0,z+2.74+s*pivot);scene.add(hinge);hinges.push({hinge,s});
     aim(0,0,0);
     const centre=clubDoor(s,box,bronze,wine);
     pane(centre,1.666,.038,.96,1.718);
     hinge.rotation.y=-PI/2;flush(hinge)
   }
   aim(x,z,-PI/2)
 }

 // Spanish Revival guesthouse. Deep loggias and solid clay roof ridges.
 function loggia(h,w=12.9){
   box(0,h+1.624,-5.321,w,3.24,7.92,0xe2ab72);
   for(let j=0;j<5;j++){
     const x=(j-2)*w/5;
     shutter(x,h+1.437,-1.325,1.033,1.869,windows[(j+2)%6],j%2===1);
     arch(x,h+1.91,-.223,1.168,.28,.412,cream);
     box(x,h+.361,-.233,2.6,.737,.416,0xeac195);
     box(x,h+.746,-.238,2.612,.086,.541,terra);
     if(j%2===0)tub(x,h+.777,-.194,1.24)
   }
   for(let i=0;i<6;i++){
     const x=-w*.5+i*w/5;
     box(x,h+1.171,-.242,.319,2.339,.463,cream);
     box(x,h+1.964,-.242,.47,.138,.543,0xfad59c)
   }
   box(0,h+3.22,-.692,w+.32,.444,2.19,cream);
   box(0,h+3.579,-4.276,w+.303,.28,10.43,terra);
   for(let j=0;j<43;j++)box((j-21)*.307,h+3.594,-.731,.193,.158,3.16,j%3?0xc35429:0x973b24,0,0,.187);
   box(0,h+3.891,-1.977,w+.41,.181,.222,terra)
 }
 function escape(u,y,n){
   for(let j=0;j<n;j++){
     const base=y+j*3.05;
     box(u,base,.758,4.33,.111,1.506,ink);
     for(const h of [.486,.986])box(u,base+h,1.459,4.28,.055,.066,ink);
     for(let k=-6;k<=6;k++)box(u+.342*k,base+.493,1.461,.028,1.036,.03,ink);
     for(const s of [-1,1]){
       rail(u+s*1.995,base-.831,0,u+s*1.995,base,1.46,.085,ink);
       rail(u+s*2.07,base+1.006,0,u+s*2.07,base+1.006,1.46,.055,ink)
     }
     if(j>0){
       for(let k=0;k<10;k++)box(u-1.71+k*.347,base-3.02+k*.302,.719,.382,.064,.755,ink);
       for(const h of [.02,.89])rail(u-1.71,base-3.02+h,1.091,u+1.71,base+h,1.091,.058,ink)
     }
   }
 }
 function ducts(x,y,z){
   box(x,y+.409,z,2.465,.841,1.71,0x799097);
   box(x,y+.866,z,2.566,.118,1.82,0xa2b3b9);
   for(let j=-3;j<=3;j++)box(x+.281*j,y+.462,z+.878,.161,.478,.092,ink);
   for(const s of [-1,1]){
     post(x+.585*s,y+1.053,z,.921,.268,slate);
     post(x+.585*s,y+1.204,z,.691,.036,ink)
   }
 }
 const slate=0x3a454c;
 function flats(style,floors,seed){
   const y=3.9;
   if(style==='mission'){loggia(y);return 7.49}
   const tall=style==='loft',sea=style==='motel',ice=style==='ocean';
   const color=tall?brick:sea?0xe4c58c:ice?mint:0xe3c5a8;
   for(let j=0;j<floors;j++){
     const h=y+3.05*j;
     // Alto shares its rear wall with Fastlane, across the block.
     const inset=seed===11?annex:0;
     add(tall?'brick':'wall',0,h+1.52,-4.713+inset/2,12.929,3.063,9.388-inset,color);
     box(0,h+.041,.011,13.017,.141,.39,tall?0x503f3b:porcelain);
     if(sea||ice){
       box(0,h,.354,12.954,.214,1.643,cream);
       for(const v of [.463,.996])box(0,h+v,1.001,12.96,.051,.067,ice?porcelain:teal);
       for(let k=-7;k<=7;k++)box(k*.91,h+.49,1.003,.059,1.026,.061,teal);
       for(let k=-3;k<=3;k++){
         const a=k*1.875;
         add('room',a,h+1.393,.034,1.728,2.423,1,windows[(k+4+j+seed)%6]);
         box(a+.41,h+1.388,.131,.068,2.466,.106,cream);
         if(sea&&k%2)box(a-.063,h+1.307,.148,1.022,2.38,.063,j%2?teal:terra);
         if(k%3===1||k===-2)tub(a,h+.098,.733,1.142)
       }
     }else{
       for(let k=-2;k<=2;k++){
         const a=k*2.511;
         shutter(a,h+1.479,.031,1.555,1.863,windows[(2+k+seed+j)%6]);
         if(tall)box(a,h+2.612,.094,1.976,.215,.233,cream);
         if(j===0&&k%2)box(a-.21,h+.622,.311,.994,.446,.599,slate)
       }
     }
   }
   const roof=y+3.05*floors;
   if(tall)escape(1.189,y,floors);
   box(0,roof,-4.43,13.22,.236,10.133,cream);
   box(0,roof+.285,-.029,12.99,.452,.306,shade);
   if(sea){
     for(const s of [-1,1])box(s*3.37,roof+.56,-4.076,6.948,.315,10.691,0x236463,0,s*.195);
     for(let k=-3;k<=3;k++)box(k*1.916,roof-.064,1.009,.116,.21+abs(k)*.62,.11,teal)
   }
   ducts(2.91,roof+.133,-4.821);
   box(-3.019,roof+.843,-5.867,3.31,1.632,3.986,color);
   post(-3.431,roof+2.271,-5.1,.067,4.435,ink);
   for(let j=-1;j<=1;j++)box(-3.431,roof+4.036+j*.221,-5.1,1.662,.034,.034,slate);
   return roof
 }
 function gallery(type,style,seed,name){
   const brickwork=style==='loft',c=brickwork?0x9e644a:style==='mission'?cream:style==='motel'?mint:0xe4ae76;
   // Daybreak shares a wall with the walk-in cooler at Afterglow Mart.
   const depth=seed===6?4.34:7.48;
   add(brickwork?'brick':'wall',0,1.972,-1.95-depth/2,12.92,3.951,depth,c);
   for(const x of [-6.231,-3.678,-.948,.948,3.678,6.231]){
     add(brickwork?'brick':'wall',x,1.816,-.91,.399,3.672,2.202,c);
     box(x,.23,-.01,.467,.488,.554,ink)
   }
   box(0,1.507,-1.116,2.128,3.048,.42,shadeWood);
   door(0,-.796,style==='mission'?teal:wine)
   for(const s of [-1,1]){
     display(s*2.309,-.036,2.423,type,seed+1);
     display(s*4.966,-.036,2.285,type,seed);
     if(style==='mission'||style==='loft')awning(s*3.607,2.928,.59,5.217,13,brickwork?teal:terra);
     else box(s*3.511,2.982,.569,5.422,.106,1.662,teal)
   }
   box(0,3.48,-.892,12.903,1.11,2.36,c);
   if(name){
     box(0,3.498,.322,6.62,.89,.204,ink);
     for(const u of [-2.51,0,2.51]){
       rail(u,4.08,.24,u,4.086,.735,.049,ink);
       post(u,4.054,.73,.186,.123,bronze);
       light(u,3.988,.73,.147,.019,.145,tube)
     }
     label(0,3.508,.433,6.411,.793,name,brickwork?'#172331':'#193e41','#ffdda1',0,type==='cafe'?'script':'normal')
   }
 }
 // The Volga sits across two lots, leaving a narrow plot for Café Leo.
 function cafe(){
   add('brick',0,6.537,-5.642,6.13,13.074,7.697,brick);
   add('brick',0,8.482,-1.046,6.13,9.152,2.074,brick);
   for(const s of [-1,1]){
     display(s*1.844,-.039,1.964,'cafe',1);
     for(const x of [.769,2.948])add('brick',x*s,1.568,-.89,.249,3.139,2.013,brick);
     for(let j=0;j<3;j++)shutter(s*1.372,5.425+j*3.05,.054,1.793,1.808,windows[(j+2+s)%6]);
   }
   box(0,1.49,-1.042,1.542,3.02,.739,shadeWood);door(0,-.624,wine);
   box(0,3.46,-.819,6.128,1.01,2.234,brick);
   for(const side of [-1,1]){
     box(side*2.914,1.569,.233,.052,3.066,.069,bronze);
     for(const y of [.572,2.638])box(side*1.856,y,.163,2.165,.067,.153,ink)
   }
   label(0,3.528,.314,4.521,.834,'Café Leo','#172331','#ffdda1',0,'script');
   awning(0,2.923,.596,5.888,15,teal);
   box(0,13.123,-4.606,6.255,.233,9.777,cream);
   ducts(-1.02,13.233,-5.52);
   escape(.08,3.9,3);
   return 13.12
 }
 // High Tide's old workshop, looking out over South Beach.
 const sliders=[];
 function gymFront(){
   const rubber=0x171b22,navy=0x144779;
   box(0,1.96,-6.74,12.91,3.92,5.39,rubber);
   box(-4.61,1.61,-2.39,3.73,3.22,3.34,teal);
   display(-5.04,-.027,2.268,'surf',8);door(-3.22,-.023,oak);
   box(-4.58,3.38,-.19,3.89,1.14,.86,cream);
   label(-4.58,3.38,.262,3.66,.81,'High Tide','#153e42','#fff2c9',0,'script');
   awning(-4.57,2.84,.51,3.81,9,terra);
   box(1.91,1.45,-4.03,9.08,2.97,.29,navy);
   box(1.91,.021,-1.99,9.08,.052,4.1,0x202226);
   gymWindow(T,scene);
   box(1.91,3.43,-1.83,9.22,1.054,4.27,rubber);
   for(const u of [-2.57,-1.08,.72,3.08,4.88,6.32]){
     box(u,1.47,-.019,.151,2.95,.196,rubber);
     if(u===-2.57||u===6.32)box(u,1.44,-2.03,.295,2.94,4.08,navy)
   }
   for(const s of [-1,1]){
     const u=1.9+s*2.82;
     pane(u,1.452,0,3.107,2.836);
     box(u,.193,.028,3.33,.38,.15,rubber);
     for(const h of [.56,.66,2.51])box(u,h,.021,3.32,.049,.032,navy);
     for(const v of [-.8,-2.5])light(u,2.87,v,2.15,.044,.177,0xdceaff)
   }
   box(1.9,.049,-.017,9.08,.021,.129,0x80898d);
   box(1.93,3.43,.305,8.956,1.02,.343,navy);
   label(1.91,3.432,.49,4.941,.948,'Integr8 MMA','#175899','#fffdf7',0,'gym');
   for(const h of [2.934,3.92])light(1.93,h,.494,8.916,.023,.037,0xd6edff);
   box(1.9,.055,-.16,1.92,.04,.81,navy);
   flush();
   for(const s of [-1,1]){
     const leaf=new T.Group();
     aim(0,0,0);
     pane(0,1.45,0,1.16,2.896);
     slidingFrame(s,box);
     flush(leaf);leaf.rotation.y=-PI/2;
     scene.add(leaf);sliders.push({leaf,s})
   }
   aim(5.61,33.55,-PI/2)
 }
 function cinema(){
   box(0,1.91,-5.551,12.89,3.91,7.63,slate);
   for(const x of [-4.968,-2.64,-.256])display(x,.061,2.208,'records',4);
   for(const x of [1.86,4.92])door(x,-.474,blue);
   box(3.44,1.46,-.711,1.949,2.98,.198,ink);
   cabinet(3.445,-.153,teal,0x7eefff);
   for(const y of [.561,2.317])light(3.467,y,-.556,1.574,.063,.09,0xf97a51);
   box(0,3.453,.854,12.938,1.157,2.248,shade);
   label(0,3.491,1.995,10.399,.729,'LOW ORBIT     •     OPEN LATE','#ffe7ad','#311820',0,'film');
   for(const h of [2.971,3.992])light(0,h,1.998,12.941,.073,.072,0x77f3e1);
   for(let j=-19;j<=19;j++)globe(j*.319,2.904,1.798,.081,sun);
   for(let j=0;j<5;j++){
     const x=-5.491+j*.974;
     box(x,.42,.089,.853,.207,.15,bronze);
     box(x,.477,.189,.633,.046,.061,0x967951)
   }
   box(0,7.493,-4.478,12.89,7.111,9.62,0x213c54);
   for(const s of [-1,1])for(let i=0;i<6;i++){
     const x=s*(2.673+i*.647),h=7.7-i*.524;
     box(x,4+h*.5,.52,.506,h,.41,teal);
     light(x,4+h*.5,.741,.084,h-.438,.057,0x5bdfdf)
   }
   box(0,8.533,.374,4.837,9.011,.941,ink);
   label(0,6.27,.89,4.442,1.182,'ORBIT','#142837','#a2eee4');
   add('round',0,9.528,.776,3.416,3.416,1.742,0xff9960);
   for(let i=0;i<28;i++){
     const a=PI*2*i/28;
     light(2.691*cos(a),9.528+.776*cos(a)+.481*sin(a),.978+1.146*sin(a),.58,.113,.122,0xffdf92,atan2(-1.146*cos(a),-2.691*sin(a)),.18)
   }
   return 11.08
 }
 // Cross streets have windows, doors and services, even on the return walls.
 function side(x,z,yaw,h,c,style){
   aim(x,z,yaw);
   const tall=style==='loft';
   add(tall?'brick':'wall',0,1.954,-.209,9.321,3.908,.421,tall?brick:c);
   if(tall){
     box(.917,1.336,.05,4.385,2.719,.153,slate);
     for(let j=0;j<13;j++)box(.917,.185+.19*j,.158,4.381,.043,.056,0x63707b);
     box(.917,2.936,.25,4.905,.36,.399,ink);
     light(.917,2.75,.435,2.01,.056,.126,tube)
   }else{
     for(const u of [.146,2.856])shutter(u,1.677,.11,2.074,1.865,windows[1]);
     awning(1.438,2.901,.632,5.812,12,style==='mission'?terra:teal)
   }
   door(-2.856,.135,teal);
   for(let y=5.317;y<h-.53;y+=3.05){
     for(let k=-1;k<=1;k++)shutter(k*2.737,y,.121,1.39,1.808,windows[(k+3)%6]);
     box(0,y+1.59,.094,9.481,.16,.341,cream)
   }
   post(-4.141,h*.504,.213,.113,h,slate);
   box(-3.94,1.067,.205,.638,1.284,.448,0x74737a);
   for(const y of [1.17,1.495])add('round',-3.92,y,.422,.211,.211,.061,ink)
 }
 const plans=[
   ['cafe','loft',3,'Cafe Leo'], ['records','mission',1,'VINYL'], ['surf','motel',2,'South Beach'], ['cafe','ocean',4,'Lido'],
   ['surf','mission',1,''], ['records','jazz',2,''], ['cafe','loft',2,'Daybreak'], ['surf','ocean',3,'CANAL'],
   ['surf','motel',2,'High Tide'], ['studio','arcade',1,'Fastlane'], ['records','loft',2,'SIDE B'], ['cafe','ocean',2,'Alto'],
   ['cafe','ocean',4,'Ocean Club'], ['records','orbit',2,''], ['surf','motel',2,'Reef'], ['cafe','loft',2,'Sunset'],
   ['records','loft',3,'TAPE CLUB'], ['cafe','mission',1,'La Isla'], ['surf','ocean',3,'WAVES'], ['cafe','motel',2,'Sunny Side'],
   ['surf','mission',1,'Laguna'], ['cafe','loft',2,'Bellini'], ['cafe','motel',2,'Grove'], ['records','ocean',3,'STEREO']
 ];
 let id=0,office;
 for(const middle of [15,45])for(const row of [-40,0,40]){
   inBlock=true;
   for(const direction of [-1,1])for(const end of [-1,1]){
     const [use,style,levels,name]=plans[id];
     const x=middle+direction*9.39,z=row+end*6.45,angle=direction*PI/2;
     aim(x,z+(id===0?-3.412:id===1?.916:0),angle);
     if(id===1)frame.scale(new T.Vector3(.856,1,1));
     const store=id===4;
     let h;
     if(!id)h=cafe();
     else if(style==='jazz'){jazz();h=9.73}
     else if(style==='orbit')h=cinema();
     else if(use==='studio'){
       office=palmsFront(T,scene,{aim,flush,add,box,light,arch,rail,pane,post})
     }else{
       if(id===8)gymFront();else if(!store)gallery(use,style,id,name);
       h=flats(style,levels,id)
     }
     if(style!=='jazz'&&use!=='studio'){
       side(middle+4.7*direction,row+end*13.013,end<0?PI:0,h,style==='mission'?cream:style==='motel'?mint:0xdda97f,style)
     }else if(style==='jazz'){
       // Return face of the lounge, behind the rounded corner.
       aim(11.678,13.031,0);
       box(0,1.935,-.347,6.737,3.848,.791,teal);
       for(const u of [-2.231,0,2.231])shutter(u,1.708,.026,1.662,1.743,0x423038);
     }
     if(id===1){
       aim(5.53,-42.5,-PI/2);
       for(let j=0;j<3;j++){
         const w=8.86-j*1.648;
         for(let k=-2;k<=2;k++)box(k*w*.191,38.593+j,-.764-j*.848,.258,1.953,.227,bronze);
         light(0,38.516+j,-.756-j*.847,w,.054,.102,sun)
       }
       for(const side of [-1,1])for(let k=0;k<3;k++)box(side*(4.109-k*.176),20.587,-.322-k*.079,.112,32.432-k*.857,.222,k?bronze:cream);
       for(let j=0;j<5;j++)box(0,40.932+j*.47,-5.52,3.21-.587*j,.518,3.21-.587*j,j%2?bronze:ink);
       globe(0,45,-5.52,.312,pink);
     }
     id++
   }
   flushBlock(middle,row,middle>30);
   inBlock=false
 }
 wayfinding({aim,box,post,label});
 aim(passage.x,passage.z,-PI/2);
 passageFrame({box,light,label},passage.name);
 flush();
 signs.finish();
 // The lobby stair lights remain visible through the door as the leaves open.
 let slide=0,sensor=false;
 function update(dt,visitor,chiefs=0){
   const opening=visitor&&hypot(visitor.x-5.58,visitor.z-gymDoor.z)<3.41;
   if(dt&&opening!==sensor&&(opening?slide<.1:slide>.9))foley?.('runner',opening?.57:.37);
   sensor=opening;
   slide+=((opening?1:0)-slide)*(1-exp(-dt*10));
   if(opening&&visitor.x>5.3)slide=1;
   for(const {leaf,s} of sliders)leaf.position.set(5.729,0,gymDoor.z+s*(.581+slide*1.135));
   // A passer-by can brush the front without opening a leaf into a shoulder.
   for(const {hinge,s} of hinges)hinge.rotation.y=-PI/2+s*swing*chiefs;
   if(visitor&&(scene.userData.touchAuto||scene.userData.lowPower)){
     const vx=visitor.x,vz=visitor.z;
     for(let i=0;i<blocks.length;i++){
       const b=blocks[i],dx=vx-b.cx,dz=vz-b.cz,d2=dx*dx+dz*dz;
       const showAll=!(b.inland&&vx<11&&d2>92*92);
       const showDetail=showAll&&(b.inland?(vx>=11?d2<68*68:(abs(dz)<26&&d2<48*48)):d2<70*70);
       if(b.allVis!==showAll){
         b.allVis=showAll;
         for(let j=0;j<b.all.length;j++)b.all[j].visible=showAll
       }
       if(showAll&&b.detailVis!==showDetail){
         b.detailVis=showDetail;
         for(let j=0;j<b.detail.length;j++)b.detail[j].visible=showDetail
       }else if(!showAll){
         b.detailVis=false
       }
     }
   }
 }
 return {update,windows,office}
}
