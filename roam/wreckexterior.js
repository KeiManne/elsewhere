// The Peregrine broke a nacelle on landing. Its postal hatch still has power.
export function wreck(T,scene,h){
 const {sin,cos,PI,max}=Math,tau=2*PI;
 const steel=0x54505a,ink=0x241e2a,inner=0x15151e,red=0xb23a21,orange=0xef772e,ivory=0xd4c29c,edge=0x998675,tan=0xc89862;
 const amber=0xffab40,hot=0xffe3a3,cold=0x9fded6;
 let seed=23439;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const V=(...p)=>new T.Vector3(...p),d=new T.Object3D(),tint=new T.Color();
 // Bake the static armour and lit surfaces into single draws.
 function group(){return {points:[],colours:[]}}
 const hull=group(),lights=group(),blades=group(),pulse=group();
 function triangle(dst,a,b,c,paint,k=1){
   dst.points.push(...a,...b,...c);tint.set(paint).multiplyScalar(k);
   for(let i=0;i<3;i++)dst.colours.push(tint.r,tint.g,tint.b)
 }
 function quad(dst,a,b,c,e,paint,k=1){
   triangle(dst,a,b,c,paint,k);triangle(dst,c,e,a,paint,k)
 }
 function mesh(dst,material){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(dst.points,3));
   g.setAttribute('color',new T.Float32BufferAttribute(dst.colours,3));g.computeVertexNormals();
   const m=new T.Mesh(g,material);
   m.castShadow=m.receiveShadow=material.isMeshStandardMaterial;scene.add(m);return m
 }
 const cube=new T.BoxGeometry().toNonIndexed(),rod=new T.CylinderGeometry(1,1,1,8).toNonIndexed();
 function part(dst,geo,c,x,y,z,w,b,l,rot,frame){
   d.position.set(x,y,z);d.scale.set(w,b,l);
   if(rot?.isQuaternion)d.quaternion.copy(rot);else d.rotation.set(...(rot||[0,0,0]));
   d.updateMatrix();if(frame)d.matrix.premultiply(frame);
   const p=geo.attributes.position,v=V();tint.set(c);
   for(let j=0;j<p.count;j++){
     v.fromBufferAttribute(p,j).applyMatrix4(d.matrix);
     dst.points.push(v.x,v.y,v.z);dst.colours.push(tint.r,tint.g,tint.b)
   }
 }
 const box=(...a)=>part(hull,cube,...a),glow=(...a)=>part(lights,cube,...a);
 function tube(a,b,r,c){
   const v=V().subVectors(b,a),axis=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize());
   const p=a.clone().lerp(b,.5);part(hull,rod,c,p.x,p.y,p.z,r,v.length(),r,axis)
 }
 const colour=[0x65555a,0x3a333a,0x595357,0x8c7972,0xa99c8b,0xa3927c,0xb9a486,0x8d7761,0x423940,0x453c44];
 // Loft the folded pressure hull through unequal ribs. The highest point is the broken tail.
 const section=[[-.47,-1],[-.99,-.46],[-1,.37],[-.71,.8],[-.34,1],[.42,1],[.78,.74],[1,.28],[.95,-.45],[.52,-1]];
 function loft(slices,skin){
   const rings=slices.map(([x,y,z,w,b])=>section.map(([u,v])=>[x,y+v*b,z+u*w]));
   for(let i=0;i<rings.length-1;i++){
     const a=rings[i],b=rings[i+1];
     for(let j=0;j<a.length;j++){
       const k=(j+1)%a.length;
       quad(hull,a[j],a[k],b[k],b[j],skin[j]||skin[0],.72+random()*.33)
     }
   }
   for(const i of [0,rings.length-1]){
     const centre=slices[i].slice(0,3);
     for(let j=0;j<section.length;j++)triangle(hull,centre,rings[i][j],rings[i][(j+1)%section.length],steel)
   }
 }
 loft([[-19.9,-2.15,-21.44,.91,1.24],[-16.8,-1.48,-22.59,2.02,2.33],[-13,-.95,-22.95,1.81,2.91],
       [-8.52,-.97,-22.79,1.58,3.07],[-7.17,-.97,-21.54,3.68,3.07],[-5,-1.23,-21.45,3.59,3.17],[.29,-1.54,-21.63,3.63,2.59],[2.81,-1.93,-21.8,3.18,1.9],[3.69,-2.11,-21.82,1.7,1.13]],colour);
 // The fin was bent back on impact. Bare ribs show above the sheared edge.
 function fin(points,z,w,c){
   const front=points.map(([x,y])=>[x,y,z]),rear=points.map(([x,y])=>[x,y,z-w]);
   for(let i=1;i<points.length-1;i++){
     triangle(hull,front[0],front[i],front[i+1],c);triangle(hull,rear[0],rear[i],rear[i+1],c)
   }
   for(let i=0;i<points.length;i++){
     const k=(i+1)%points.length;quad(hull,front[i],front[k],rear[k],rear[i],edge)
   }
 }
 fin([[-15.1,-1.26],[-19.44,4.61],[-18.17,5.24],[-16.57,4.98],[-10.1,.96],[-10.1,-1.51]],-21.27,.59,ivory);
 fin([[-17.93,2.52],[-18.64,3.48],[-14.25,3.48],[-12.76,2.52]],-21.23,.02,red);
 fin([[-16.65,.84],[-17.72,2.26],[-14.08,2.26],[-11.94,.84]],-21.2,.03,0x584445);
 for(let i=0;i<6;i++)box(ink,-17.14+i*.48,1.59,-21.15,.072,1.07,.119,[0,0,.51]);
 for(let i=0;i<4;i++)box(steel,-17.82+i*.43,5.21,-21.54,.066,.27+random()*.79,.129,[0,0,.64]);
 box(red,-18.63,4.86,-21.6,.75,.24,.79,[0,0,.29]);
 part(pulse,cube,0xff451e,-18.83,5.08,-21.63,.287,.157,.287);
 // Glazed cockpit, inset bands and a long chine narrowing towards the buried nose.
 loft([[-7.76,1.17,-21.44,1.44,1.12],[-5.35,1.43,-21.29,2.2,1.57],[-1.53,1.19,-21.47,2.09,1.38],[1.38,.55,-21.79,1.46,.84]],[ink,steel,edge,ivory,ivory,edge,tan,ink,ink,steel]);
 for(let j=0;j<7;j++){
   const x=-6.53+j*.878,y=2.174-j*.083,z=-19.5+j*.031;
   box(ink,x,y,z,.899,.73,.42,[-.32,0,-.092]);
   box(0x274152,x,y+.11,z+.214,.772,.399,.055,[-.32,0,-.092]);
   glow(j%3?amber:hot,x,y-.131,z+.256,.74,.062,.061,[0,0,-.092]);
   box(edge,x,y+.437,z-.15,.873,.18,.57,[0,0,-.092])
 }
 for(let j=0;j<13;j++)box(j%4?ivory:red,-6.22+j*.61,1.085-j*.111,-19.06,.596,.166,.84,[0,0,-.166]);
 for(let j=0;j<6;j++){
   const x=-7.54+j*.508,y=2.63;
   box(steel,x,y,-21.72,.409,.49,1.18);box(ink,x,y+.15,-21.61,.255,.25,.93)
 }
 for(let j=0;j<3;j++){
   const x=-6.55+j*.63,y=3.39+random()*.92,z=-21.31;
   tube(V(x,2.47,z),V(x-.22,y,z),.044,steel);
   if(j===1)part(pulse,cube,amber,x-.22,y,z,.094,.127,.095)
 }
 // A sheared-off dorsal keel. The scorched end still has two ribs of a mail rack.
 fin([[-15.77,1.94],[-10.46,3.31],[-6.84,3.16],[-5.26,1.68],[-10.42,.21]],-21.55,1.7,steel);
 fin([[-15.63,1.94],[-10.93,3.13],[-10.38,2.74],[-14.92,1.79]],-21.52,.11,ivory);
 for(let i=0;i<11;i++){
   const x=-15.4+i*.703,y=1.93+Math.min(i,7)*.171;
   box(i%3===0?red:edge,x,y,-21.46,.52,.263,.52,[0,0,.18]);
   box(i%3===0?steel:ink,x,y-.49,-21.33,.42,.58,.24,[0,0,-.31])
 }
 // Broken plate edges peek out of the sand below the windscreen.
 for(let j=0;j<9;j++){
   const x=.38+j*.374,y=.28-j*.19;
   box(j%2?edge:ivory,x,y,-20.28,.344,.96,1.68,[-.31,.19,-.22]);
   box(ink,x+.07,y+.524,-20.12,.157,.049,.84,[.056,.166,.074]);
   if(j%3===0)glow(amber,x,y,-19.32,.245,.075,.149,[0,.09,-.37])
 }
 const line=V(-13.67,1.46,-20.28);
 for(let j=0;j<16;j++){
   const v=j/15,next=V(-13.67-4.13*v,1.46-1.68*sin(v*PI)+1.84*v,-20.28+sin(v*PI)*.79);
   if(j)tube(line,next,.045,ink);
   line.copy(next)
 }
 // Forward-facing fan. The concentric lips are chipped open at the lower left.
 const axis=new T.Object3D();axis.position.set(-10.87,.041,-18.95);
 axis.rotation.set(-.115,.347,.061,'YXZ');axis.updateMatrix();
 const local=(x,y,z)=>V(x,y,z).applyMatrix4(axis.matrix).toArray();
 const rim=(a,r,z)=>local(r*cos(a),r*sin(a),z);
 const bands=[[.05,-1.72],[3.26,-1.62],[3.64,-.25],[3.62,.54],[3.34,1.12],[3.11,1.27],[2.93,1.22],[2.85,1.06],[2.64,.38],[2.38,.24],[2.3,-.21],[.06,-.22]];
 const paints=[edge,steel,ivory,ivory,tan,steel,amber,ink,steel,inner,inner];
 const n=48;
 for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+.994)/n;
   for(let j=0;j<bands.length-1;j++){
     const [r,z]=bands[j],[u,q]=bands[j+1];
     const broken=i>25&&i<32;
     if(broken&&j>1&&j<6)continue;
     let c=paints[j];
     if(j===3&&i%12<3)c=red;
     if(j===4&&i%4===0)c=steel;
     const lit=j===6&&i%6<4&&!broken;
     quad(lit?lights:hull,rim(a,r,z),rim(a,u,q),rim(b,u,q),rim(b,r,z),lit?amber:j===6?ink:c,.71+.26*random())
   }
   if(i%2===0){
     part(hull,cube,ink,3.187*cos(a),3.187*sin(a),1.241,.114,.111,.062,[0,0,a],axis.matrix);
     part(hull,cube,i%4?steel:edge,2.664*cos(a),2.664*sin(a),.66,.084,.097,.39,[0,0,a],axis.matrix)
   }
 }
 const vane=(a,r,z)=>[r*cos(a),r*sin(a),z];
 for(let i=0;i<25;i++){
   const a=tau*i/25;
   const root=vane(a,.64,.14),tip=vane(a+.469,2.499,.22),lip=vane(a+.55,2.49,.36),hinge=vane(a+.17,.64,.38);
   quad(blades,root,tip,lip,hinge,i%3?0x605961:0x3c3842);
   quad(blades,hinge,lip,vane(a+.686,2.44,.036),vane(a+.25,.64,-.06),0x302936);
   const b=a+tau/25;
   quad(blades,vane(a,.778,.26),vane(a,.793,.57),vane(b,.793,.57),vane(b,.778,.26),steel);
   quad(blades,vane(a,.793,.57),vane(a,.679,.68),vane(b,.679,.68),vane(b,.793,.57),i%2?tan:ivory);
   triangle(blades,vane(a,.687,.678),vane(b,.687,.678),[0,0,1.14],ink);
   quad(lights,rim(a,.411,.91),rim(b,.411,.91),rim(b,.375,.948),rim(a,.375,.948),amber)
 }
 // The crushed landing skid is buried below the lowest fan blade.
 box(steel,-11.01,-4.35,-19.61,5.87,1.97,2.96,[0,.25,-.036]);
 for(let i=0;i<8;i++){
   const x=-13.4+i*.68;
   box(i%3?ink:edge,x,-3.87,-17.91,.33,1.84,.19,[0,.34,.43])
 }
 for(let i=0;i<4;i++){
   const x=.87+i*.39;
   box(steel,x,-.44-i*.143,-18.36,.291,.61,.178,[0,-.23,-.34]);
   box(ink,x,-.44-i*.143,-18.23,.18,.48,.054,[0,-.23,-.34])
 }
 // Braided hydraulic lines and the exposed lower truss.
 for(let j=0;j<4;j++){
   let previous=V(-8.22,-.49+j*.19,-17.54);
   for(let i=1;i<=13;i++){
     const u=i/13,v=V(-8.22+u*4.31,-.49+j*.19-sin(u*PI)*(.54+.68*j),-17.54+.53*sin(u*PI));
     tube(previous,v,.045+j*.009,j===2?orange:ink);previous=v
   }
 }
 for(let j=0;j<10;j++){
   const x=-8.54+.46*j;
   box(j%3?steel:ink,x,-2.06,-17.669,.32,2.57,.27,[0,0,-.28]);
   if(j%2)glow(amber,x,-2.41,-17.46,.214,.056,.13)
 }
 // A shadow box gives the passenger hatch a readable depth even without local lights.
 const x=-2,y=-1.759,z=-17.37;
 box(ink,x,y,z-.43,4.722,4.606,.94);
 box(inner,x,y,z+.051,3.42,3.59,.082);
 for(let j=0;j<4;j++){
   const a=1.07+j*.249,depth=z+.127+.174*j;
   box(j===3?ivory:steel,x,y+a,depth,2*a+.18,.195,.27);
   glow(j===3?hot:amber,x,y+a-.093,depth+.142,1.32+j*.39,.064,.059);
   for(const side of [-1,1]){
     box(j===3?edge:steel,x+side*a,y,depth,.191,a*2,.27);
     glow(amber,x+side*(a-.072),y,depth+.139,.036,a*1.59,.04)
   }
 }
 for(const side of [-1,1]){
   box(steel,x+side*2.221,y+.095,z+.19,.59,4.442,.769);
   box(red,x+side*2.214,y+.48,z+.637,.536,1.284,.126);
   for(let i=0;i<4;i++)glow(i%2?amber:cold,x+side*2.221,y+.119+.174*i,z+.717,.243,.052,.08);
   part(pulse,cube,amber,x+side*2.218,y+1.91,z+.62,.41,.204,.13)
 }
 const end=h(-2,-14.59)+.07;
 for(let j=0;j<=12;j++){
   const u=j/12,xx=-2,yy=-3.517+(end+3.517)*u,zz=-16.82+2.22*u;
   box(j%2?0x797078:steel,xx,yy,zz,3.08,.127,.18);
   for(const side of [-1,1]){
     box(ink,xx+side*1.536,yy+.064,zz,.18,.24,.209);
     if(j%3===0)glow(hot,xx+side*1.541,yy+.202,zz,.159,.063,.124)
   }
 }
 // Chipped paint stencil on the raised sill.
 box(red,x,.678,z-.36,5.961,.97,1.104,[0,0,-.044]);
 const c=document.createElement('canvas');c.width=640;c.height=96;
 const pen=c.getContext('2d');pen.fillStyle='#ffeac5';pen.textAlign='center';pen.font='bold 65px monospace';
 pen.fillText('P E R E G R I N E',320,73,581);
 for(let i=0;i<215;i++)pen.clearRect(random()*639,random()*95,1+random()*4,1+random()*5);
 const sign=new T.CanvasTexture(c);sign.colorSpace=T.SRGBColorSpace;sign.anisotropy=4;
 const name=new T.Mesh(new T.PlaneGeometry(5.43,.79),new T.MeshBasicMaterial({map:sign,transparent:true,alphaTest:.3}));
 name.position.set(x,.734,z+.204);name.rotation.z=-.044;scene.add(name);

 const metal=new T.MeshStandardMaterial({roughness:.83,metalness:.16,vertexColors:true,side:T.DoubleSide});
 const sand=scene.children.find(o=>o.material?.uniforms?.hero)?.material.uniforms.map.value;
 if(sand)metal.onBeforeCompile=shader=>{
   shader.uniforms.ageing={value:sand};
   shader.vertexShader='varying vec3 panel;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanel=position;');
   shader.fragmentShader='varying vec3 panel;uniform sampler2D ageing;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 uvAge=vec2(panel.x+panel.z*.657,panel.y+panel.z*.114);
     vec3 fleck=texture2D(ageing,uvAge*.235).rgb;
     float runs=texture2D(ageing,uvAge*vec2(.7,.036)).r;
     diffuseColor.rgb*=clamp(.31+.71*fleck.r+.35*fleck.b+.48*runs,.24,1.39);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.061,.028),.27*smoothstep(.64,.85,runs));
   `)
 };
 mesh(hull,metal);
 mesh(lights,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,side:T.DoubleSide}));
 const lamp=mesh(pulse,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}));
 const rotor=mesh(blades,metal);rotor.position.copy(axis.position);rotor.quaternion.copy(axis.quaternion);
 const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
 return function update(dt,t){
   if(reduced)return;
   rotor.rotateZ(dt*(.327+.17*sin(t*.74)));
   lamp.material.color.setScalar(.24+.76*max(0,sin(t*3.13))**6)
 }
}
