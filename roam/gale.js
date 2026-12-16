// Gale, the Peregrine's exhausted night captain. Local dimensions are in metres.
// Bake each group into one vertex-painted mesh. Only the coat hem and cape
// need a changing surface. The other pieces follow the skeleton.
const {sin,cos,PI,sqrt,abs,pow,exp,max,min}=Math;
const sides=[-1,1],tau=2*PI;
const clamp=n=>min(1,max(0,n)),mix=(a,b,t)=>a+(b-a)*t;
const bell=(x,w)=>exp(-(x*x)/(w*w));
const coat=0x211e36,fold=0x362c4d,plum=0x621e39,leather=0x191b28;
const iron=0x504756,bronze=0xb67f50,edge=0xe3b66b,hair=0x28212a,grey=0x685963;
const skin=0xc77953,lip=0xa74b3c;

function tailoring(T){
 const batches=new Map(),colour=new T.Color(),v=new T.Vector3();
 // Fine material grain across the weave, hide and worn metal. The broad
 // shot uses its mip levels, the close portrait retains the surface detail.
 const cloth=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:19,specular:0x231d29});
 const grain=new Uint8Array(128*128*4);
 let seed=829;
 for(let i=0;i<grain.length;i+=4){
   const k=222+((seed=Math.imul(seed,1664525)+1013904223)>>>27);
   grain[i]=grain[i+1]=grain[i+2]=k;grain[i+3]=255
 }
 const map=new T.DataTexture(grain,128,128);map.generateMipmaps=true;map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true;
 cloth.map=map;cloth.bumpMap=map;cloth.bumpScale=.0021;
 const spark=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
 const sphere=new T.SphereGeometry(1,16,10),p=new T.Object3D();
 function joint(parent,x=0,y=0,z=0,material=cloth){
   const node=new T.Group();parent.add(node);node.position.set(x,y,z);
   batches.set(node,{pos:[],tint:[],idx:[],material});return node
 }
 function surface(node,nu,nv,f){
   const {pos,tint,idx}=batches.get(node),start=pos.length/3;
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
     const [x,y,z,c,k=1]=f(i/nu,j/nv,j,i);
     pos.push(x,y,z);colour.set(c).multiplyScalar(k).toArray(tint,tint.length);
     if(!i||!j)continue;
     const a=start+j*(nu+1)+i;
     idx.push(a-nu-2,a-nu-1,a,a-nu-2,a,a-1)
   }
 }
 function oval(node,c,x,y,z,w,h,d,rz=0,rx=0,ry=0){
   const {pos,tint,idx}=batches.get(node),start=pos.length/3;
   p.position.set(x,y,z);p.rotation.set(rx,ry,rz,'YXZ');p.scale.set(w,h,d);p.updateMatrix();
   colour.set(c);
   const a=sphere.attributes.position;
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix4(p.matrix).toArray(pos,pos.length);
     colour.toArray(tint,tint.length)
   }
   for(const i of sphere.index.array)idx.push(i+start)
 }
 function cut(node,c,rows,pleat=0,n=32){
   surface(node,n,rows.length-1,(u,t,j)=>{
     const [y,rx,rz,z=0,x=0,dye=c]=rows[j],a=u*tau;
     const r=1+pleat*(.6*sin(a*9+t*.86)+.38*sin(a*17-t*3.61));
     return [x+sin(a)*rx*r,y,z+cos(a)*rz*r,dye,1+2.8*(r-1)]
   })
 }
 function line(node,c,r,points,taper=0,n=6){
   const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
   const count=max(5,points.length*3),norm=path.computeFrenetFrames(count);
   const center=new T.Vector3();
   surface(node,n,count,(u,t,j,i)=>{
     if(!i)path.getPointAt(t,center);
     const k=r*(1-taper+taper*pow(sin(PI*t),.6)),a=u*tau;
     v.copy(center).addScaledVector(norm.normals[j],k*cos(a)).addScaledVector(norm.binormals[j],k*sin(a));
     return [v.x,v.y,v.z,c]
   })
 }
 function finish(){
   for(const [node,{pos,tint,idx,material}] of batches){
     if(!pos.length)continue;
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
     g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
     if(material===cloth){
       const uv=new Float32Array(pos.length/3*2);
       for(let i=0,j=0;i<pos.length;i+=3){
         uv[j++]=pos[i]*4.23-pos[i+2]*3.54;uv[j++]=pos[i+1]*5.97+pos[i+2]*1.741
       }
       g.setAttribute('uv',new T.BufferAttribute(uv,2))
     }
     g.setIndex(idx);g.computeVertexNormals();
     const mesh=new T.Mesh(g,material);mesh.castShadow=material!==spark;node.add(mesh)
   }
   batches.clear()
 }
 return {joint,cut,surface,line,oval,finish,spark}
}

// Profile through the temples, eye sockets and cheekbones. The nose is
// sculpted into the face so its bridge and shadow survive a close angle.
function portrait(T,body,d){
 const {joint,cut,line,oval,surface,spark}=d;
 const head=joint(body,0,1.746,.029);
 const eyes=joint(head),lights=joint(eyes,0,0,0,spark);
 const profile=[
  [-.134,.003,.065,.079],[-.128,.038,.065,.095],[-.112,.063,.045,.105],
  [-.081,.085,.008,.102],[-.047,.096,-.012,.105],[-.022,.102,-.014,.109],
  [0,.102,-.015,.104],[.023,.101,-.014,.106],[.047,.104,-.013,.111],
  [.081,.105,-.013,.106],[.113,.091,-.015,.092],[.137,.059,-.022,.067],[.147,.001,-.023,.007]
 ];
 let seed=74;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 surface(head,116,119,(u,t)=>{
   const y=mix(-.134,.147,t),i=profile.findIndex(row=>row[0]>=y),a=profile[max(0,i-1)],b=profile[max(0,i)];
   const k=(y-a[0])/(b[0]-a[0]||1),angle=u*tau-PI;
   const x=sin(angle)*mix(a[1],b[1],k),q=abs(x),front=max(0,cos(angle));
   const n=mix(a[2],b[2],k),r=mix(a[3],b[3],k);
   let z=n+(r-n)*(front?pow(front,.77):cos(angle)*1.31);
   const socket=bell(q-.044,.032)*bell(y-.009,.019);
   const cheek=bell(q-.062,.033)*bell(y+.022,.023);
   const ridge=bell(x,.013)*bell(y+.007,.052);
   const nose=bell(x,.016)*bell(y+.029,.014);
   const wing=bell(q-.016,.01)*bell(y+.035,.009);
   z+=front*(.009*cheek-.013*socket+.028*ridge+.027*nose+.017*wing+
     .009*bell(q-.038,.035)*bell(y-.034-.17*q,.013)+.008*bell(x,.038)*bell(y+.067,.02));
   const beard=y<-.085+pow(q/.102,2.6)*.086+.008*(random()-.5)&&front;
   const greyAtJaw=beard&&random()<.13+q*1.55;
   const dye=beard?(greyAtJaw?0x56474e:0x37272c):skin;
   const shade=1-.51*socket-.13*bell(y+.045,.005)*bell(x,.027)-.11*bell(y-.082,.034)+.18*cheek+.055*random();
   return [x,y,z,dye,shade]
 });
 for(const s of sides){
   // Curved pinnae and narrow silver temple locks.
   oval(head,skin,s*.102,-.017,-.004,.016,.034,.019,-s*.17,-.11);
   oval(head,0x864331,s*.113,-.015,.004,.006,.021,.009,-s*.17);
   line(head,0xe29b78,.0031,[[s*.112,-.031,.013],[s*.118,-.002,.008],[s*.113,.008,-.004],[s*.106,-.002,-.016]],.33);
   oval(head,0x4e2a25,s*.013,-.038,.125,.0051,.0032,.0069,-s*.22);
   // A narrow almond of sclera with a separate upper and lower lid.
   const lid=(u,t)=>{
     const x=.018+u*.056,b=sin(PI*u)**.74;
     const y=.0055+.009*u+b*mix(-.0072,.0092,t);
     return [s*x,y,.1045-.018*u*u+.0035*b,0xffefda]
   };
   surface(eyes,18,4,lid);
   const rim=(t,r,c,z)=>line(eyes,c,r,Array.from({length:7},(_,i)=>{
     const [x,y,a]=lid(i/6,t);return [x,y,a+z]
   }),.78);
   rim(0,.0025,0x995446,.0003);rim(1,.0044,0x35202a,.0006);
   oval(eyes,0x38232a,s*.043,.0103,.1048,.0104,.01,.004);
   oval(lights,0x91e9ff,s*.043,.01,.1082,.0073,.007,.0019);
   oval(eyes,0x100d1b,s*.043,.0102,.1102,.0038,.0047,.0015);
   oval(lights,0xfaffff,s*.043-.002,.013,.1115,.0023,.0023,.0015);
   line(head,0x7c4037,.0014,[[s*.026,-.001,.102],[s*.046,-.007,.101],[s*.071,.002,.087],[s*.085,.005,.069]],.82);
   line(head,0x8b483b,.0011,[[s*.057,-.008,.101],[s*.074,-.004,.085],[s*.081,.002,.075]],.94);
   line(head,0xa25242,.002,[[s*.021,-.038,.114],[s*.036,-.054,.106],[s*.044,-.075,.102]],.9);
   const y=s<0?.005:0;
   line(head,hair,.0087,[[s*.007,.021,.121],[s*.028,.024+y,.114],[s*.059,.036+y,.102],[s*.079,.038+y,.083],[s*.091,.029,.064]],.79,9);
   line(head,grey,.0018,[[s*.024,.031+y,.12],[s*.052,.043+y,.106],[s*.081,.044+y,.08]],.85);
   // Broken, forked moustache and tapering ash-brown beard.
   line(head,0x3d2930,.0089,[[s*.001,-.048,.118],[s*.022,-.051,.116],[s*.036,-.059,.11],[s*.047,-.078,.101]],.68);
   for(let i=0;i<7;i++){
     const x=.003+i*.006;
     line(head,i%2?grey:hair,.0011,[[s*x,-.045-i*.0016,.118-i*.0001],[s*(x+.005),-.054-i*.0018,.121-i*.001],[s*(x+.009),-.059-.0036*i,.119-i*.002]],.87,4)
   }
   for(let i=0;i<10;i++){
     const x=.01+i*.0067,z=.116-.047*(i/10)**2.4;
     line(head,i%3?0x372931:0x574852,.0052,[[s*x,-.091+i*.002,z-.008],[s*(x-.002),-.109+i*.0016,z-.007],[s*x*.56,-.132+i*.0028,z-.024]],.91)
   }
 }
 line(head,lip,.0046,[[-.036,-.067,.106],[-.012,-.062,.115],[0,-.064,.116],[.012,-.062,.115],[.036,-.067,.106]],.93);
 line(head,0xd68a6e,.0052,[[-.033,-.069,.105],[0,-.071,.115],[.033,-.069,.105]],.68);
 line(head,0x401b21,.00185,[[-.037,-.068,.106],[-.016,-.067,.116],[.008,-.067,.117],[.036,-.068,.106]],.62);
 for(let j=0;j<2;j++)line(head,0x9e5843,.0012,[[-.071,.052+.012*j,.084],[-.021,.054+.012*j,.11],[.024,.055+.012*j,.11],[.062,.051+.012*j,.091]],.96);
 // The hairline rises sharply above the temples, sweeps over a raised
 // forelock and falls in heavy waves down the back of the head.
 cut(head,hair,[[-.074,.077,.054,-.077],[.002,.105,.088,-.05],[.078,.108,.112,-.025],[.123,.11,.128,-.027],[.157,.087,.088,-.023],[.176,.001,.001,-.039]],.015);
 for(let i=-8;i<=8;i++){
   const h=i/8,b=abs(h),x=h*.094;
   const row=[[x,.077+.018*sin(h*4)-.047*b*b,.095-.051*b*b],[x-.011,.118-.046*b,.101-.034*b],[x+.007,.159-.054*b*b,.061],[x*.94+.019,.17-.052*b,-.021],[x*.86+.029,.123-.031*b,-.11],[x*.54+.024,.03,-.141]];
   line(head,i%3?0x392e36:0x50414a,.021,row,.57,9);
   for(let j=0;j<3;j++){
     const dy=(random()-.25)*.005;
     line(head,i%3?0x62535e:0x73616a,.00128,row.map(([x,y,z],k)=>[x+(j-1)*.006,y+(k===2||k===3?.018+dy:.001),z+(k===1?.016:k===2?.01:k===4?-.017:.003)]),.84,5)
   }
 }
 for(const s of sides)for(let i=0;i<8;i++){
   const k=i*.007;
   line(head,i%3?0x75636a:0x50434b,.012,[[s*.085,.004+k,.057],[s*(.111+k*.09),.034+k,.01],[s*.106,.018+k,-.058],[s*.092,-.029+k,-.11],[s*.062,-.087+k,-.116]],.73)
 }
 return {head,eyes}
}

// Jacquard panels with worn gilt edging and a bias-cut brocade pattern.
// Stored as an in-game texture, never a remote dependency.
function mantle(T,body){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;
 const c=canvas.getContext('2d');
 c.fillStyle='#30233f';c.fillRect(0,0,512,768);
 for(let i=0;i<512;i+=3){
   c.fillStyle=i%2?'#ffe0c30d':'#08052228';c.fillRect(i,0,1,768)
 }
 for(let i=-1024;i<1024;i+=8){
   c.strokeStyle='#e1a6c008';c.beginPath();c.moveTo(i,0);c.lineTo(i+768,768);c.stroke()
 }
 for(const s of sides){
   c.save();if(s===1){c.translate(512,0);c.scale(-1,1)}
   c.fillStyle='#761933';c.fillRect(0,0,39,768);
   for(const x of [4,9,34,42]){c.fillStyle='#bd8450';c.fillRect(x,0,x===9?4:2,768)}
   c.beginPath();for(let i=0;i<780;i+=16)c.lineTo(i%32?29:16,i);
   c.strokeStyle='#d19558';c.lineWidth=2;c.stroke();c.restore()
 }
 for(const y of [694,727,733]){c.fillStyle='#a06d48';c.fillRect(0,y,512,3)}
 for(let i=-6;i<=6;i++){
   c.save();c.translate(256+i*34,710);c.rotate(PI/4);c.strokeStyle='#ac804b';c.strokeRect(-6,-6,12,12);c.restore()
 }
 let seed=699;const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<4600;i++){
   c.fillStyle=i%4?'#19112343':'#f6ce9333';c.fillRect(random()*512,random()*768,1.23,random()*5)
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const w=42,h=18,geo=new T.PlaneGeometry(1,1,w,h),p=geo.attributes.position;
 const mesh=new T.Mesh(geo,new T.MeshPhongMaterial({map,side:T.DoubleSide,shininess:12,specular:0x533f56}));
 mesh.castShadow=true;mesh.frustumCulled=false;body.add(mesh);
 return (t,wind)=>{
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
     const u=i/w,s=u*2-1,v=j/h,k=v**1.68;
     const billow=.034*sin(26*u+3*v+.3*sin(t*2))+.022*cos(38*u+v*4-t);
     const z=-.126-.11*v-k*(.28+wind*.33+.109*sin(t*2+3*u))+.13*s*s+billow*(.52+2.61*v);
     const x=s*(.24+.271*v)+.16*k+.18*k*sin(v*4+t*1.67)+wind*k*.29;
     const y=1.53-1.404*v+.04*cos(v*2+s*2)+k*(.066*sin(s*8+t*1.83)+.22*wind);
     p.setXYZ(j*(w+1)+i,x,y,z)
   }
   p.needsUpdate=true;geo.computeVertexNormals()
 }
}

function costume(d,body){
 const {oval,line,cut,surface}=d;
 cut(body,coat,[[.714,.174,.13],[.906,.143,.11],[1.045,.156,.123],[1.189,.155,.119],[1.324,.207,.142],[1.433,.234,.132],[1.498,.213,.102],[1.546,.102,.085]],.022);
 cut(body,skin,[[1.48,.1,.081],[1.54,.082,.076],[1.657,.064,.068,.02],[1.703,.061,.064,.015]]);
 cut(body,leather,[[1.46,.166,.107],[1.528,.123,.099],[1.594,.106,.081,.001],[1.603,.102,.078,.001,0,bronze]],.018);
 for(const s of sides){
   // Diagonal lapels and an upturned collar with a bare chin between them.
   surface(body,18,5,(u,t)=>{
     const a=.78+u*1.93;
     return [s*(.14+.04*t)*sin(a),1.461+t*(.144-.057*cos(a)),.16*cos(a)-.033, t===1?bronze:plum]
   });
   const hem=[[s*.102,1.545,.084],[s*.098,1.453,.127],[s*.056,1.356,.15],[-s*.014,1.238,.136],[-s*.111,1.081,.086]];
   line(body,fold,.039,hem,.26,12);
   for(const k of [-1,1])line(body,k===1?bronze:iron,.0044,hem.map(([x,y,z])=>[x+s*k*.026,y,z+.029]),.12);
   for(let j=0;j<4;j++){
     const x=s*(.103+j*.022);
     line(body,j%2?fold:iron,.0041,[[x,1.46,.113-j*.011],[x*.92,1.36,.132-j*.01],[x*.92,1.28,.119-j*.01]],.76)
   }
   // Split coat skirts, with inset panels that follow the leg stance.
   surface(body,48,38,(u,v)=>{
     const a=.21+u*2.82,k=1-v,r=.188+k*.126;
     const creases=.014*sin(u*29+v*2)+.008*sin(u*16);
     const x=s*(r+creases)*sin(a)+s*k*.088;
     const z=(.137+.12*k+creases)*cos(a)-k*.079;
     return [x,1.102-k*(.692+.112*u+.05*sin(u*6)),z,u<.02||v<.022?bronze:u<.09?plum:coat,1+creases*12]
   });
   for(let i=0;i<3;i++)line(body,leather,.008,[[s*.143,1.112+i*.025,.06],[s*.117,1.096+i*.025,.095],[s*.066,1.083+i*.025,.12]],.21)
 }
 cut(body,leather,[[.957,.17,.123],[.967,.183,.14,0,0,bronze],[.98,.182,.139],[1.059,.174,.144],[1.074,.174,.141,0,0,bronze],[1.078,.171,.139]]);
 for(let j=-3;j<=3;j++)oval(body,bronze,j*.046,1.017,.14-.0046*j*j,.009,.009,.005);
 for(const [c,r,z] of [[bronze,.056,.151],[leather,.043,.159],[edge,.029,.164],[plum,.021,.169]])oval(body,c,0,1.017,z,r,r,.009);
 for(const s of sides){
   const a=s*.115;
   oval(body,bronze,a,1.47,.151,.035,.039,.016);
   oval(body,plum,a,1.47,.166,.024,.027,.008)
 }
 for(let i=0;i<13;i++){
   const u=i/12;
   oval(body,i%2?bronze:edge,.224*(u-.5),1.467-.047*sin(PI*u),.169,.012,.008,.006)
 }
}
function leg(d,root,s){
 const {joint,cut,line}=d,b=joint(root,s*.117,0,s*.091);
 b.rotation.y=s*.32;
 cut(b,coat,[[.361,.082,.071],[.475,.089,.081,.017],[.518,.084,.091,.039],[.648,.103,.098],[.772,.113,.111],[.89,.098,.101,0,-s*.04]],.034);
 cut(b,leather,[[.045,.079,.144,.064],[.067,.084,.142,.061],[.106,.074,.132,.059],[.161,.064,.078],[.218,.064,.07],[.342,.079,.08],[.417,.09,.085],[.463,.085,.09],[.468,.083,.087]],.016);
 cut(b,0x100f19,[[.004,.001,.001,.066],[.006,.081,.148,.066],[.038,.082,.15,.066],[.045,.081,.146,.066,0,iron]]);
 for(const y of [.165,.39,.451])cut(b,iron,[[y,.088,.089],[y+.017,.089,.09],[y+.022,.088,.088,0,0,bronze]]);
 for(const k of sides)line(b,iron,.005,[[k*.057,.431,.07],[k*.043,.288,.067],[k*.03,.191,.064]],.17)
}
function arm(d,body,s){
 const {joint,cut,oval,line}=d;
 const upper=joint(body,s*.226,1.447,0),fore=joint(upper,0,-.296,0),hand=joint(fore,0,-.273,0);
 cut(upper,fold,[[-.324,.059,.056],[-.269,.071,.069],[-.222,.065,.064],[-.184,.074,.072],[-.123,.079,.082],[-.041,.089,.087],[.022,.077,.081],[.058,.023,.017]],.053,24);
 cut(upper,leather,[[-.093,.102,.104],[-.082,.109,.109,0,0,bronze],[-.031,.107,.118],[.023,.093,.11],[.061,.071,.073],[.077,.027,.039],[.079,.01,.01]],.013);
 for(let j=0;j<3;j++)line(upper,j===2?edge:iron,.006,[[s*.077,-.065+j*.028,.073],[s*.111,-.061+j*.022,.018],[s*.093,-.05+j*.021,-.067]],.21);
 cut(fore,leather,[[-.294,.04,.044],[-.239,.044,.048],[-.201,.049,.059],[-.076,.067,.067],[-.031,.071,.077],[.029,.059,.05],[.039,.011,.01]],.024,24);
 for(const y of [-.249,-.117,-.093,-.062]){
   const r=.083+.142*y;
   cut(fore,y===-.249?bronze:iron,[[y,r,r],[y+.013,r+.008,r+.009],[y+.019,r+.004,r+.005]])
 }
 line(fore,bronze,.007,[[s*.056,-.058,.039],[s*.052,-.13,.038],[s*.035,-.235,.035]],.25);
 oval(hand,leather,0,-.043,-.009,.042,.076,.052);
 for(let i=0;i<4;i++){
   const y=-.018-.023*i,k=i-1.5;
   if(s>0){
     line(hand,leather,.014,[[.02,y,.009],[.035,y,.04],[.016,y,.072],[-.009,y,.062]],.13);
     oval(hand,iron,.031,y,.045,.011,.011,.012)
   }else{
     const z=.025*k,l=[.161,.177,.159,.145][i];
     line(hand,leather,.011,[[0,-.052,z],[-.009,-.095,z*.95],[.007,-l+.022,z*1.64],[.025,-l,z*1.84]],.27);
     oval(hand,iron,-.015,-.091,z,.009,.016,.01)
   }
 }
 line(hand,leather,.017,[[.013*s,-.016,-.021],[-.027*s,-.025,.012],[-.038*s,-.053,.054],[-.019*s,-.06,.067]],.31);
 return {upper,fore,hand}
}

function crimson(T,d,hand,tex){
 const grip=d.joint(hand,0,-.045,.045);
 d.cut(grip,iron,[[-.143,.018,.018],[-.129,.025,.025,0,0,bronze],[-.104,.023,.023],[-.064,.019,.019],[.049,.02,.02],[.075,.025,.025],[.097,.028,.028,0,0,edge],[.113,.025,.025]]);
 // A single camera-independent, round core and a soft red spill.
 const core=new T.ShaderMaterial({
   vertexShader:`varying vec3 n;varying vec3 eye;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       eye=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`varying vec3 n;varying vec3 eye;
     void main(){
       float facing=abs(dot(normalize(eye),normalize(n)));
       gl_FragColor=vec4(mix(vec3(1.,.017,.038),vec3(1.,.8,.79),smoothstep(.63,.93,facing)),1.);
       #include <colorspace_fragment>
     }`
 });
 const beam=new T.Mesh(new T.CapsuleGeometry(.026,.985,4,16),core);
 beam.position.y=.609;grip.add(beam);
 const bloom=new T.MeshBasicMaterial({map:tex,color:0xff0325,transparent:true,blending:T.AdditiveBlending,opacity:.78,depthWrite:false,side:T.DoubleSide});
 const plane=new T.PlaneGeometry(.46,1.96);
 for(let j=0;j<3;j++){
   const haze=new T.Mesh(plane,bloom);haze.position.y=.618;
   haze.rotation.y=j*PI/3;grip.add(haze)
 }
 return grip
}

export function* gale(T,root,tex,api,light,glow){
 const d=tailoring(T),full=d.joint(root),rig=d.joint(full),body=d.joint(rig);
 full.name='Gale';rig.scale.setScalar(1.93);
 const {head,eyes}=portrait(T,body,d);
 const mouth=d.joint(head,0,-.068,.117);
 d.oval(mouth,0x47161a,0,-.003,0,.026,.011,.003);mouth.visible=false;
 yield;
 costume(d,body);for(const s of sides)leg(d,rig,s);
 const cast=arm(d,body,-1),guard=arm(d,body,1);
 const grip=crimson(T,d,guard.hand,tex),world=new T.Vector3(),normal=new T.Vector3(0,1,0),parentQ=new T.Quaternion();
 const cloth=mantle(T,body);d.finish();
 // The captain borrows two slots while neither the chart nor the grow
 // lights can be seen. A change in the light count would compile a new
 // material variant for every surface at the start of his entrance.
 const chart=light.clone(),grow=glow.clone();
 let lit=false;
 function illuminate(on){
   if(on===lit)return;
   lit=on;
   if(!on){light.copy(chart);glow.copy(grow);return}
   light.color.setHex(0x95c1ff);light.distance=4.3;light.decay=1.47;
   glow.color.setHex(0xff1d2d);glow.distance=2.1;glow.decay=1.9
 }
 const palm=new T.Vector3();
 const pool=new T.Mesh(new T.PlaneGeometry(3.3,2.31),new T.MeshBasicMaterial({color:0x080715,map:tex,transparent:true,opacity:.9,depthWrite:false}));
 pool.rotation.x=-PI/2;pool.position.y=.064;full.add(pool);
 function pose(x,z,yaw,t,pace,charge,impact,flinch,lift,appear,bind,pressure=0,land=0){
   full.position.set(x,0,z);full.rotation.y=yaw;
   rig.scale.setScalar(1.245);grip.quaternion.identity();
   rig.position.y=lift;
   pool.material.opacity=.91/(1+lift);
   body.rotation.x=bind?.082-.146*pressure+.013*sin(t*4.3):.011-.088*flinch-.114*charge+.152*impact+.242*land;
   body.rotation.y=.09+.089*charge-.29*impact;
   body.position.z=-body.rotation.x*.92;
   body.position.y=.005*sin(t*2.1)+.012*charge-.083*land;
   head.rotation.set(.219+.075*impact+.03*sin(t*1.92)-.084*charge,-.01-.054*charge+.047*sin(t*1.17),-.051-.047*flinch);
   mouth.scale.y=api.mouth('Gale');mouth.visible=mouth.scale.y>.06;
   eyes.scale.y=1-.88*bell((t+.26)%4.28-.17,.055);
   const pitch=-.22-.21*charge-.51*impact;
   guard.upper.rotation.set(pitch,0,.198+.35*charge+.074*flinch);
   guard.fore.rotation.x=-.965+.28*flinch+.21*impact;
   guard.hand.rotation.set(-pitch-guard.fore.rotation.x+.14-.73*impact,.04,-.238-.28*charge);
   cast.upper.rotation.set(-.11-1.17*charge-.676*impact,.19,-.247-.37*charge);
   cast.fore.rotation.x=-.42-.57*charge-.49*impact;
   cast.hand.rotation.set(-.68-.93*sin(charge*PI*.86),.54+.89*clamp(charge*4),-.21);

   if(bind){
     head.rotation.x+=.09*pressure;
     eyes.scale.y*=.87-.18*pressure;
     cast.fore.rotation.x-=.29+.21*pressure;
     guard.upper.rotation.set(-.64+.16*pressure,.11,.01);
     guard.fore.rotation.x=-1.18;guard.hand.rotation.set(1.58,0,-.16);
     guard.hand.getWorldQuaternion(parentQ);grip.getWorldPosition(world);
     grip.quaternion.setFromUnitVectors(normal,world.subVectors(bind,world).normalize()).premultiply(parentQ.invert());
   }
   cast.hand.localToWorld(palm.set(0,-.147,.012));
   if(lit){
     glow.intensity=bind?8.8+pressure*3.2:2.38;
     grip.localToWorld(glow.position.set(.03,bind?.184:.413,0));
     body.localToWorld(light.position.set(-.421,2.021,.764));
     light.position.lerp(palm,.72*charge);
     light.intensity=3.46+charge*5.71+impact*2.44
   }
   cloth(t,charge+.59*impact+min(.58,lift*.29)+.48*land)
 }
 return {full,pose,palm,illuminate}
}
