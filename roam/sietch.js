import {reliefMap,weather} from './relief.js';
import bluff from './surfaces/bluff.jpg';
import lime from './surfaces/lime.jpg';
import {villager} from './desertPeople.js';

const {sin,cos,min,max,abs,hypot,atan2,PI}=Math,tau=2*PI;
const steps={x:-98,z:-79,name:'Red Steps',icon:'house'};
const well={x:93,z:44,name:'Saltwell',icon:'house'};
const bottle={x:86.6,z:41.6,name:'Blue flask',icon:'stash'};

export function sietches(T,scene,api,area){
 const {ground,surfaceY=ground}=area;
 let seed=3537,near=null;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const V=(...v)=>new T.Vector3(...v),c=new T.Color(),v=V(),d=new T.Object3D();
 const cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(1,1,1,12),globe=new T.SphereGeometry(1,10,7);
 const arc=new T.TorusGeometry(1,.062,6,32),wire=new T.CylinderGeometry(1,1,1,6);
 const shades=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94});
 const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const soil=0x753b27,iron=0x282026,bronze=0x9c5931,sun=0xffc364,pale=0xf3c891,shade=0x241317;
 const limestone=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
 const strata=weather(limestone.clone(),reliefMap(T,scene,bluff),6.4,2.87,2.41);
 weather(limestone,reliefMap(T,scene,lime),4.53,1.48,1.38);
 const dark=0x251a1b;
 function group(parent,x=0,y=0,z=0){
   const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 // Merge static fittings and stonework separately, keeping draw count
 // independent of the number of seams, vents, lanterns and roof ribs.
 function batch(parent,mat=shades){
   const pos=[],rgb=[],idx=[];
   function add(geo,tint){
     const base=pos.length/3,p=geo.attributes.position;
     c.set(tint);
     for(let i=0;i<p.count;i++){
       v.fromBufferAttribute(p,i).applyMatrix4(d.matrix);
       pos.push(v.x,v.y,v.z);rgb.push(c.r,c.g,c.b)
     }
     for(const n of geo.index.array)idx.push(base+n)
   }
   function part(geo,tint,x,y,z,w,h,b,roll=0,pitch=0,yaw=0){
     d.position.set(x,y,z);d.rotation.set(pitch,yaw,roll,'YXZ');d.scale.set(w,h,b);d.updateMatrix();
     add(geo,tint)
   }
   const box=(...a)=>part(cube,...a),pot=(...a)=>part(tube,...a),orb=(...a)=>part(globe,...a);
   function line(tint,x,y,z,a,b,f,r){
     v.set(a-x,b-y,f-z);
     d.position.set((x+a)*.5,(y+b)*.5,(z+f)*.5);d.scale.set(r,v.length(),r);
     d.quaternion.setFromUnitVectors(d.up,v.normalize());d.updateMatrix();add(wire,tint)
   }
   function sheet(vertices,colour){
     const base=pos.length/3;c.set(colour);
     for(const p of vertices){pos.push(...p);rgb.push(c.r,c.g,c.b)}
     idx.push(base,base+1,base+2,base,base+2,base+3)
   }
   function finish(){
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
     g.setIndex(idx);g.computeVertexNormals();
     const mesh=new T.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=mat!==light;
     parent.add(mesh);return mesh
   }
   return {part,box,pot,orb,line,sheet,finish}
 }
 const bounds=[],people=[],turbines=[],banners=[];
 // A soft contact patch follows each person's actual triangle of sand,
 // including the parts of the courtyard that never see direct sunlight.
 const shadow=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
 function footprint(){
   const geometry=new T.CircleGeometry(.41,12).rotateX(-PI/2);
   const pos=geometry.attributes.position,rgba=new Float32Array(pos.count*4);
   rgba.set([.011,.003,.002,.64]);
   geometry.setAttribute('color',new T.BufferAttribute(rgba,4));
   const disc=new T.Mesh(geometry,shadow);scene.add(disc);
   return disc
 }
 let flask,tea,stream,handle,level,fill=0,serving=0;
 // Rafi completes the walk while the courtyard is out of sight.
 let visiting=api.has('water-run');
 function bottleGlass(parent,x,y,z,size){
   const stand=group(parent,x,y,z),blue=batch(stand);
   stand.scale.setScalar(size);
   blue.pot(0x12385b,0,.058,0,.251,.116,.251);
   blue.orb(0x185094,0,.477,0,.334,.501,.329);
   blue.pot(0x3289d7,0,.929,0,.132,.295,.132);
   blue.pot(bronze,0,1.086,0,.165,.067,.165);
   blue.pot(0x0c2736,0,1.12,0,.121,.007,.121);
   for(const v of [.352,.637])blue.pot(0x83d4da,0,v,0,.331,.049,.325);
   blue.part(arc,bronze,.279,.831,0,.208,.231,.183);
   blue.box(iron,0,.475,.317,.081,.526,.033);
   blue.finish();
   return stand
 }
 function refuge(origin,east){
   const {x,z}=origin,side=east?-1:1,base=ground(x,z);
   const root=group(scene,x,base,z);if(east)root.rotation.y=PI;
   const land=(u,w)=>surfaceY(x+u*side,z+w*side)-base;
   const block=(u,w,a,b)=>bounds.push([x+u*side,z+w*side,a+.23,b+.23]);
   const face=batch(root,strata),rock=batch(root,limestone),work=batch(root),lamps=batch(root,light);
   const {part,box,pot,orb,line,sheet}=work;
   const stone=east?0x766254:0x896955,plaster=east?0xbd9571:0xad8166;
   const cloth=east?0x266753:0xa92814,edge=east?0x94ae86:0xf6ab55;
   // Each crag has its own tilted cap and eroded vertical seams. The
   // sediment bands follow the same profile from the crest to the floor.
   function crag(u,w,a,b,high){
     const n=28,notch=Array.from({length:n},()=>.84+.24*rand()),phase=rand()*tau;
     let previous;
     for(const [level,size] of [[-13,1.18],[.42,1],[high*.24,.99],[high*.46,.92],[high*.49,.953],[high*.69,.866],[high*.87,.836],[high*.916,.861],[high,.689],[high+.033,.005]]){
       const row=notch.map((width,i)=>{
         const t=i/n*tau,r=width*size*(.932+.107*rand()-.185*(1-abs(sin(t*5+phase)))**4);
         return [u+a*r*sin(t)+.065*level,level+min(1,size*2)*(.33*sin(t*2+phase)+.8*sin(t+phase)+rand()*.32),w+b*r*cos(t)]
       });
       if(previous)for(let i=0;i<n;i++){
         const j=(i+1)%n;
         const k=(.59+.41*min(1,level/high)+.23*rand())*(.86+notch[i]*.16);
         const tint=c.set(stone).multiplyScalar(k).getHex();
         face.sheet([previous[i],previous[j],row[j],row[i]],tint)
       }
       previous=row
     }
     // Circular footprints keep a skiff from catching on an invisible corner.
     bounds.push([x+u*side,z+w*side,a+.2,b+.2,true])
   }
   for(const s of [-1,1]){
     crag(10.2*s,-9.6,7.2,5.7,east?(s<0?12:23):(s<0?21:13));
     crag(15.7*s,-5.1,3.91,4.42,10+rand()*7);
     crag(18.2*s,-.7,2.98,2.79,4+rand()*5);
     for(let i=0;i<4;i++)crag((13.2+i*1.23)*s,-1.55-i*1.34,.98,1.51,4+rand()*7)
   }
   crag(1,-12.3,11.9,6.9,east?11.4:18.4);
   crag(-4,-14,7.9,5.4,east?17.8:24.4);
   // The lower buttress is cut into the rubble fan at the market door.
   for(const s of [-1,1])for(let j=0;j<72;j++){
     const a=j*2.3989,u=s*(14.68+sin(a)*2.52+.029*j),w=cos(a)*1.68+j*.038;
     const size=(1-j/79)*(.14+.31*(.5+.5*cos(a*3)));
     face.part(globe,j%2?stone:0x69513f,u,land(u,w)-.046,w,size*1.27,size*.64,size*.89,.24*sin(a),.41,a)
   }
   // A vaulted passage flanked by inhabited terraces. The first bay is
   // walkable, with an open view through to a recessed sealed door.
   const lintel=east?6.8:9.84;
   box(shade,0,1,-6.1,8.1,11.7,1.32);block(0,-5.65,3.9,.65);
   // The airlock is set behind the shade. Show the rollers, the track,
   // and the lamplight slipping through the last few millimetres.
   const gateFloor=land(0,-4.72);
   for(let i=-1;i<2;i++){
     box(i?iron:bronze,i*1.286,1.03,-5.36,1.269,5.8,.16);
     for(let j=0;j<4;j++)box(dark,i*1.286,2.19-j*.58,-5.239,1.12,.096,.1)
   }
   for(const s of [-1,1]){
     const x=.84*s;
     box(iron,x,1.06,-5.12,1.639,5.58,.21);
     box(0x584331,x,1.06,-4.988,1.43,5.56,.066);
     for(let k=0;k<8;k++){
       const y=gateFloor+.31+k*.441;
       box(k%3?0x473933:0x514136,x,y,-4.945,1.306,.402,.05);
       box(iron,x,y+.167,-4.89,1.41,.028,.083);
       for(const j of [-1,1])pot(bronze,x+j*.563,y,-4.88,.034,.061,.034,0,PI/2)
     }
     for(const j of [1.751,2.085,2.351]){
       pot(j===2.085?bronze:iron,j*s,1.355,-5.014,.122,5.72,.122);
       for(let n=0;n<5;n++)pot(0x6b5240,j*s,n*.793,-5.014,.156,.092,.156)
     }
     box(0x704d37,1.74*s,1.8,-4.718,.519,.803,.342);
     for(let n=0;n<4;n++)lamps.box(n===2?0xffd697:0xaf592d,s*1.74,2.01-.109*n,-4.537,.234,.029,.021);
     const u=s*7.92;
     const roof=east?(s<0?6.8:9.97):(s<0?10.91:7.045);
     rock.box(plaster,u,(roof-8)*.5,-5.95,10.14,8+roof,6.11);
     block(u,-5.95,5.07,3.05);
     // Clay chimneys and exposed condenser pipes along the outer wall.
     for(const k of [-1,1]){
       const a=u+k*2.46;
       pot(stone,a,roof+.51,-4.58,.43,1.31,.43);
       pot(iron,a,roof+1.188,-4.58,.48,.095,.48);
       pot(bronze,a,roof+1.384,-4.58,.359,.324,.359);
       pot(dark,a,roof+1.551,-4.58,.268,.057,.268)
     }
     const pipe=11.92*s;
     for(const k of [-1,1]){
       const a=pipe+k*.217;
       pot(k<0?bronze:iron,a,roof*.5-1.2,-2.236,.147,roof+2.8,.147);
       for(let j=0;j<6;j++)pot(plaster,a,roof-.21-1.486*j,-2.236,.179,.123,.179)
     }
     for(let storey=0;storey<3;storey++){
       const y=roof-1.37-2.59*storey;
       if(y<1.13)break;
       const span=storey?8.25:7.36;
       box(dark,u,y,-2.838,span,1.28,.28);
       for(let k=-4;k<=4;k++){
         const a=u+k*span/9;
         box(soil,a,y,-2.57,.091,1.32,.53);
         if(rand()<.65)lamps.box(k%3?0xfca760:0xffda94,a+.313,y,-2.671,.495,.67,.084);
       }
       for(let k=0;k<4;k++)box(iron,u,y+.36-k*.156,-2.525,span,.052,.161);
       rock.box(stone,u,y+.78,-2.34,span+.74,.29,1.42);
       if(storey===1){
         rock.box(plaster,u,y-.89,-1.99,span+.7,.36,2.05);
         line(bronze,u-span*.5,y-.173,-1.14,u+span*.5,y-.173,-1.14,.047);
         for(let k=-4;k<=4;k++)box(iron,u+k*span*.12,y-.482,-1.14,.061,.72,.061)
       }
     }
     for(let i=0;i<3;i++){
       const j=s*(3.32+i*.72),h=lintel-.21*i;
       rock.box(i===1?stone:plaster,j,.5*(h-6),-2.18,1.12,6+h,3.968-.61*i,0,0,-s*.053)
     }
     block(3.9*s,-2,1.22,1.84);
     lamps.box(sun,2.656*s,1.96,-.149,.132,1.634,.116);
     box(iron,s*2.656,1.97,-.211,.257,2.206,.164);
     for(let j=0;j<8;j++)box(iron,s*2.656,1.276+j*.198,-.075,.231,.032,.158);
   }
   for(let i=0;i<3;i++){
     const y=3.77+i*.29,w=-.37-i*1.21;
     box(iron,0,y,w,5.88,.31,.26);
     for(const side of [-1,1])box(iron,side*2.66,y*.5-1.75,w,.264,y+3.5,.26);
     lamps.box(sun,0,y-.164,w,3.48,.041,.19)
   }
   lamps.box(0xffc077,0,1.076,-4.975,.022,5.29,.025);
   for(let i=0;i<9;i++){
     const x=(i-4)*.529;
     box(i%3?0x69503a:0x795c43,x,3.76,-2.596,.494,.09,4.214);
     for(const w of [-.76,-2.3,-3.86])pot(bronze,x,3.69,w,.047,.077,.047)
   }
   for(const s of [-1,1]){
     for(let k=0;k<14;k++){
       const y=.48+.242*k;
       box(k%3?0x614535:0x503d34,s*2.522,y,-2.79,.081,.211,4.545)
     }
     for(const w of [-.64,-1.82,-3.04,-4.27]){
       pot(iron,s*2.45,1.25,w,.072,5.08,.072);
       box(bronze,s*2.432,2.12,w,.227,.454,.266);
       lamps.box(sun,s*2.311,2.12,w,.031,.289,.158)
     }
   }
   rock.box(stone,0,4.88,-3.32,6.44,2,5.77);
   rock.box(plaster,0,lintel*.5+2.31,-3.9,7.8,lintel-4.53,5.21);
   // The two towns have different skyline silhouettes and a common sun seal.
   box(dark,0,lintel-.72,-1.19,5.45,.31,.33);
   for(let i=-4;i<=4;i++)lamps.box(sun,i*.546,lintel-.72,-.982,.28,.097,.103);
   part(arc,bronze,0,5.666,-.218,1.101,1.101,1.101);
   part(tube,iron,0,5.666,-.322,1.048,.19,1.048,0,PI*.5);
   for(let i=0;i<7;i++)lamps.box(sun,(i-3)*.157,5.666,-.198,.084,1.395-.119*abs(i-3),.088);
   // A double layer of stitched cloth, sagging between cables at the eaves.
   function awning(u,w,width,length,roof){
     const a=u-width*.5,b=u+width*.5;
     for(const x of [a,b]){
       pot(iron,x,roof*.5-2,w,.064,roof+4.42,.064);
       pot(trim,x,roof+.213,w,.091,.119,.091);
       line(iron,x,roof,w,x,roof+1.01,w-length,.037)
     }
     function sail(p,q){
       return [a+p*width,roof+q-.79*p*(1-p)-.34*sin(PI*q)+.054*cos(p*PI*16),w-q*length]
     }
     for(let i=0;i<24;i++)for(let j=0;j<5;j++){
       const p=i/24,q=j/5;
       sheet([sail(p,q),sail(p+1/24,q),sail(p+1/24,q+.2),sail(p,q+.2)],i===1||i===22?edge:cloth);
       if(!j){
         const r=sail(p,0),s=sail(p+1/24,0);
         sheet([r,s,[s[0],s[1]-.21,w],[r[0],r[1]-.21,w]],i%4?cloth:edge)
       }
     }
   }
   const trim=0xe6a358;
   if(!east)awning(.043,2.26,6.84,3.79,4.09);
   awning(east?-6.9:7.9,2.88,5.79,5.1,east?4.19:4.6);
   // Pottery fermenters, copper tap and a crowded counter under the awning.
   const stall=east?-6.69:7.986,floor=land(stall,1.02);
   box(soil,stall,floor-.12,1.02,3.81,2.1,1.18);block(stall,1.02,1.94,.61);
   for(let k=0;k<5;k++)box(k===1?bronze:iron,stall,floor+.97,.542+k*.226,3.956,.13,.218);
   for(let i=0;i<7;i++){
     const x=stall-1.58+i*.515,r=.121+.09*rand(),dy=.164+.24*rand();
     orb(i%2?soil:plaster,x,floor+1.018+dy,.99,r,dy,r);
     pot(iron,x,floor+1.018+1.9*dy,.99,r*.62,.071,r*.62)
   }
   // A cord of warm lights also leads the eye in from the dark side of the ridge.
   let end;
   for(let i=0;i<=29;i++){
     const f=i/29,x=-11.4+22.6*f,y=6.153-2.022*sin(f*PI),z=2.8*sin(f*PI)-.66;
     if(end)line(iron,...end,x,y,z,.016);end=[x,y,z];
     if(i%2){
       line(iron,x,y,z,x,y-.267,z,.017);lamps.orb(i%4===1?0xff9f46:0xffe4a2,x,y-.337,z,.084,.127,.084)
     }
   }
   function pennant(u,h,w,length=4.13){
     pot(iron,u,h-3.7,w,.069,7.62,.069);
     pot(trim,u,h+.13,w,.103,.223,.103);
     const g=new T.PlaneGeometry(length,1.17,19,6);
     g.translate(-length*.5,-.67,0);
     const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:cloth,side:T.DoubleSide,roughness:.91}));
     mesh.position.set(u,h,w);mesh.castShadow=true;root.add(mesh);
     banners.push({mesh,original:g.attributes.position.array.slice(),side,origin})
   }
   pennant(-3.35,lintel+3.05,-2.22);
   pennant(-5.04,lintel+2.21,-2.19,3.31);
   if(east){
     // The collector faces the trade wind. Its shaft and twelve vanes
     // turn together, separate from the frame and the fixed intake pipe.
     const u=6.4,w=2.4,y=land(u,w),hub=y+6.38;
     for(const s of [-1,1]){
       line(iron,u+1.12*s,y-1,w-.68,u,hub,w-.68,.118);
       line(bronze,u+1.12*s,y-1,w-1.53,u,hub,w-.68,.107)
     }
     for(let i=0;i<7;i++)box(iron,u,y+1.16+i*.558,w-.77,1.8-.181*i,.06,.16);
     pot(bronze,u,y-.268,w,.95,2.39,.95);
     for(const j of [-.02,.35,.91])pot(iron,u,y+j,w,.977,.107,.977);
     block(u,w-.45,1.1,1.34);
     const wheel=group(root,u,hub,w),sails=batch(wheel);
     sails.part(arc,bronze,0,0,0,2.38,2.38,1.42);
     sails.part(arc,iron,0,0,0,1.27,1.27,1.11);
     for(let i=0;i<12;i++){
       const a=tau*i/12;
       sails.line(iron,0,0,0,2.4*cos(a),2.4*sin(a),0,.04);
       sails.sheet([[.66*cos(a),.66*sin(a),.02],[2.32*cos(a),2.32*sin(a),.03],[2.28*cos(a+.33),2.28*sin(a+.33),.27],[.75*cos(a+.25),.75*sin(a+.25),.11]],i%2?pale:plaster);
     }
     sails.orb(iron,0,0,0,.483,.483,.391);sails.orb(sun,0,0,.26,.248,.248,.184);
     sails.finish();turbines.push(wheel);
     // The collector feeds a downpipe, tap and sight glass. The stream
     // starts at the spout and reaches the neck before the level rises.
     const sill=y+.94;
     pot(iron,u,sill-.02,w,.418,.073,.418);
     line(bronze,u-.52,sill-.16,w-.29,u-.52,hub-.53,w-.29,.067);
     line(bronze,u-.52,sill+1.83,w-.29,u,sill+1.83,w,.066);
     pot(bronze,u,sill+1.734,w,.075,.219,.075);
     for(const a of [1.64,1.82])pot(iron,u,sill+a,w,.086,.044,.086);
     handle=group(root,u-.21,sill+1.83,w-.12);
     const valve=batch(handle);
     valve.pot(bronze,0,.089,0,.046,.178,.046);
     valve.box(0xa52812,0,.193,0,.39,.064,.102);valve.finish();
     flask=bottleGlass(root,u,sill,w,1);
     const glass=batch(root,light);glass.pot(0x8ee5fc,0,.225,0,.027,.449,.021);
     level=glass.finish();level.position.set(u,sill+.258,w+.343);
     const pour=batch(root,light);
     pour.pot(0x7bd2df,0,-.268,0,.038,.54,.03);
     pour.pot(0xfff2cf,-.021,-.244,.018,.012,.488,.012);
     stream=pour.finish();stream.position.set(u,sill+1.62,w)
   }else{
     const u=2.188,w=1.84,y=land(u,w);
     pot(soil,u,y-.264,w,.559,1.742,.559);pot(iron,u,y+.576,w,.609,.084,.609);
     block(u,w,.608,.608);
     orb(bronze,u,y+.821,w,.258,.223,.258);
     pot(trim,u,y+1.027,w,.153,.04,.153);orb(iron,u,y+1.078,w,.038,.056,.038);
     line(bronze,u-.128,y+.731,w,u-.442,y+1.031,w,.048);
     part(arc,iron,u,y+1.039,w,.236,.293,.334);
     const cups=batch(root);
     for(const k of [-1,1]){
       cups.pot(pale,u+.202*k,y+.729,w+.336,.108,.195,.108);
       cups.pot(soil,u+.202*k,y+.822,w+.336,.096,.018,.096)
     }
     tea=group(root,u,y+.623,w);tea.userData.rest=tea.position.y;
     const tray=cups.finish();tea.add(tray);tray.position.set(-u,-y-.623,-w);
     // The returned flask sits beside the kettle and the two cups.
     bottleGlass(tea,.332,0,-.137,.48)
   }
   face.finish();rock.finish();work.finish();lamps.finish();
   function person(id,name,u,w,walk=0){
     const rig=villager(T,id),worldX=x+side*u,worldZ=z+side*w;
     scene.add(rig.root);
     people.push({...rig,name,id,side,worldX,worldZ,walk,clock:id*1.97,site:origin,shadow:footprint()})
   }
   if(east){
     person(2,'Rafi',1.32,.46);
     person(4,'Nim',-7.12,6.63,4.46)
   }else{
     person(0,'Ama',-.8,.91);
     person(1,'Solan',-3.99,1.231);
     person(3,'Tali',7.75,6.1,4.58)
   }
 }
 refuge(steps,false);refuge(well,true);
 for(const g of [cube,tube,globe,arc,wire])g.dispose();
 function blocked(x,z){
   if(abs(x-steps.x)>24&&abs(x-well.x)>24)return false;
   for(const [u,w,a,b,round] of bounds){
     const dx=abs(x-u),dz=abs(z-w);
     if(dx<a&&dz<b&&(!round||(dx/a)**2+(dz/b)**2<1))return true
   }
   return false
 }
 function update(dt,t,player,ride,carrier){
   near=null;
   const time=api.reduced?0:t,complete=api.has('water-run'),held=api.has('water-flask');
   if(complete&&hypot(player.x-steps.x,player.z-steps.z)>46&&hypot(player.x-well.x,player.z-well.z)>46)visiting=true;
   level.visible=!held;tea.visible=complete;
   flask.visible=!complete;
   if(held&&!complete&&flask.parent!==carrier){
     carrier.add(flask);flask.scale.setScalar(.37);
     if(ride)flask.position.set(.328,1.061,.963);
     else flask.position.set(.236,.823,.224);
     flask.rotation.z=-.156
   }
   if(serving>0){serving=max(0,serving-dt*2.3);tea.position.y=tea.userData.rest+.18*serving*serving}
   if(fill>0&&fill<1)fill=min(1,fill+dt/1.51);
   const flow=Math.min(1,fill*9,(1-fill)*7);
   handle.rotation.y=flow*PI*.49;
   level.scale.y=max(.001,(fill-.09)/.91);
   stream.visible=flow>0&&!held;
   if(stream.visible)stream.scale.set(.91+.13*sin(time*39),min(1,fill*13),flow);
   let limit=ride?4.9:3.49;
   if(!held&&hypot(player.x-bottle.x,player.z-bottle.z)<limit){near=bottle;limit=0}
   for(const fan of turbines)fan.rotation.z=-.48*time;
   for(const {mesh,original,side,origin} of banners){
     if((api.reduced&&mesh.userData.ready)||hypot(player.x-origin.x,player.z-origin.z)>128)continue;
     mesh.userData.ready=true;
     const pos=mesh.geometry.attributes.position;
     for(let i=0;i<pos.count;i++){
       const u=original[i*3],v=original[i*3+1],a=u*2.11+time*3.4+v*.57;
       pos.setXYZ(i,u*side,v+u*(.091+.048*sin(a)),u*(.128*sin(a+.5)+.041*sin(a*2.53)))
     }
     pos.needsUpdate=true;mesh.geometry.computeVertexNormals()
   }
   for(const n of people){
     if(visiting&&n.id===2&&n.site===well){
       n.worldX=steps.x+3.51;n.worldZ=steps.z+2.86;
       n.side=1;n.started=false;n.site=steps
     }
     const {root,worldX,worldZ,side,walk,id}=n,p=root.position;
     root.visible=n.shadow.visible=hypot(player.x-worldX,player.z-worldZ)<45;
     if(!root.visible)continue;
     const old=n.clock;
     if(!api.reduced&&walk&&(!n.started||hypot(player.x-p.x,player.z-p.z)>4.41))n.clock+=dt*.26;
     const u=n.clock,tx=worldX+walk*sin(u),tz=worldZ+walk*.33*sin(u*2);
     const speed=n.started&&dt&&old!==u?hypot(tx-p.x,tz-p.z)/dt:0;
     if(!n.started||speed){
       p.set(tx,surfaceY(tx,tz),tz);n.started=true;
       const pos=n.shadow.geometry.attributes.position;
       n.shadow.position.copy(p);
       for(let i=0;i<pos.count;i++)pos.setY(i,.024+surfaceY(tx+pos.getX(i),tz+pos.getZ(i))-p.y);
       pos.needsUpdate=true
     }
     const dx=tx-player.x,dz=tz-player.z,range=hypot(dx,dz);
     const home=walk?atan2(-cos(u),-.66*cos(2*u)):id===2&&visiting?-1.85:side>0?PI:0;
     const direction=range<6.46&&!speed?atan2(dx,dz):home;
     n.pose(dt,time+id,speed,direction,range<5?.67:0,api.mouth(n.name));
     if(range<limit){near=n;limit=range}
   }
   if(!near)return '';
   if(near===bottle)return !fill?'Fill the blue flask':fill<1?'':'Take the blue flask';
   if(near.id===0&&held&&!complete)return 'Give Ama her flask';
   return 'Talk to '+near.name
 }
 function use(){
   if(!near)return false;
   if(near===bottle){
     if(fill<1){
       if(!fill){fill=.001;api.foley('fillFlask')}
       return true
     }
     api.foley('stopper');
     api.discover('water-flask','You picked up Ama’s flask.');
     api.read({title:'A blue flask',kicker:'Saltwell',body:'Someone’s scratched a note into the lid. “If you’re reading this, Rafi, I still want my flask back. Ama, Red Steps.”',button:'Find Ama',run:()=>api.route(steps.name)});
     return true
   }
   const {id,name,site}=near,done=api.has('water-run'),held=api.has('water-flask');
   const say=(body,button,run)=>api.speak(name,body,button,run);
   if(!id&&held&&!done){
     say('He filled it up. I might forgive him after all. How do you take your tea?','Strong, thanks',()=>{
       serving=api.reduced?0:1;api.foley('tea');
       api.discover('water-run','Ama poured you a cup of mint tea. The kettle’s always on at Red Steps.')
     })
   }else if((id===0||id===2)&&!held){
     const line=id===0?'Rafi borrowed my blue flask for a ten-minute walk. That was last winter. Can you fetch it from the windmill at Saltwell?':'You know that blue flask under the windmill? I’ve been meaning to take it back to Ama. If she asks, I left yesterday.';
     say(line,'Mark the flask',()=>{
       if(!api.has('water-errand'))api.discover('water-errand','Look for the blue flask at Saltwell.');
       api.route(bottle.name)
     })
   }else if(id===2&&!done)say('Ten minutes, I said. In fairness, I didn’t say which ten.','Find Ama',()=>api.route(steps.name));
   else say([
     'There’s mint tea on the table. Pull up a seat.',
     'Stand here at dawn and you can hear the sand sing. I come in an hour early for it.',
     'She made you tea? I got a lecture.',
     'I carry the post to Saltwell. Rafi’s asked me to take one small parcel back for him every day since winter.',
     'One turn of that wheel gives us a drop of water. On a windy day we do the washing.'
   ][id]);
   return true
 }
 return {blocked,update,use,
   speaker:name=>people.find(n=>n.name===name)?.root.position,
   get focus(){return near===bottle?bottle:near?.root.position},
   get points(){
   return api.has('water-errand')&&!api.has('water-flask')?[steps,well,bottle]:[steps,well]
 }}
}
