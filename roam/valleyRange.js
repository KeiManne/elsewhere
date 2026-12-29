// Past the last editable column the river bends between two snow lines.
// The mountains share one static draw. No part is underneath the player.
export function range(T,scene,clock,level,map){
 const {sin,cos,abs,floor,max}=Math;
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),2400);
 const dummy=new T.Object3D(),tint=new T.Color();
 mesh.count=0;
 const rock=[0x374d6a,0x536278,0x425770],snow=[0xd3e4ef,0xffe7ca,0xf1edea];
 for(let face=0;face<3;face++){
   const north=face===0;
   for(let layer=0;layer<3;layer++){
     const width=layer===2?2:1.5;
     for(let u=-65;u<65;u+=width){
       const v=u+face*86+layer*15;
       const rough=2.4*sin(v*.43)+1.1*cos(v*.78)+.8*cos(1.26*v);
       const fold=abs(sin(v*.069)),ledge=1-abs(sin(v*.128));
       const hill=floor(7+layer*9+fold*10+ledge*(9+layer*3)+rough);
       const cut=abs(u-(face===2?6:4));
       const tall=max(5,floor(hill*(layer===2||north?1:Math.min(1,.16+cut*.045))));
       const depth=layer===0?4:12,r=42+layer*12+depth/2+floor(1.6*sin(v*.25));
       const cap=max(0,Math.min(8,floor(tall-24+rough*.67)));
       const colour=floor(abs(rough*2))%3;
       function step(y,h,c){
         if(h<=0)return;
         dummy.position.set(north?u:face===1?-r:r,y+h*.5,north?-r:u);
         dummy.scale.set(north?width:depth,h,north?depth:width);
         dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.set(c))
       }
       step(-6,6+tall-cap,layer===0&&tall<21?0x23454a:rock[colour]);
       step(tall-cap,cap,snow[colour]);
     }
   }
 }
 // The path leaves the last rice terrace, crosses low sand and
 // disappears between two ridges. Put the cliffs on the far side.
 function outcrop(x,z,h,w,d,c){
   dummy.position.set(x,(h-2)*.5,z);dummy.scale.set(w,h+2,d);
   dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,tint.set(c))
 }
 for(let row=0;row<9;row++){
   const z=42+row*4,width=row<4?2:3;
   for(let x=-61;x<=62;x+=width){
     const crest=sin(x*.137-row*.46)+.61*cos(x*.224+row*.529)+.36*cos(x*.09);
     const shoulder=Math.min(1,abs(x+4*sin(.41*row))*.086);
     const h=5.73+Math.round((.69+shoulder)*(crest+1.54)*row*.286*2)/2;
     outcrop(x,z,h,width,4,row<2?0xd69256:crest<0?0xc98251:0xe8a869)
   }
 }
 for(let x=-80;x<=80;x+=2){
   const v=abs(x+5),fold=2.09*sin(.41*x)+.89*sin(1.27*x);
   const scarp=max(0,Math.min(1,(v-9+fold)*.151)),height=9.5+scarp*(9+5*sin(.19*x)+fold);
   const line=82+4*cos(x*.115)+floor(fold);
   outcrop(x,line,height,2,12,0xb66b42);
   outcrop(x,line-6,6+.66*(height-7),2,6,0xd28b5b);
   const far=12+floor(7*abs(cos(.085*x))+(sin(.17*x)>.4?13:4)+fold);
   outcrop(x,105,far,2,17,0x965035)
 }
 headwaters(T,scene,clock,level,outcrop);
 // Carry the valley's slate and meadow tiles around the river bend. The
 // far peaks share this mesh, but keep their broad snow and rock colours.
 mesh.material.onBeforeCompile=s=>{
   s.uniforms.atlas={value:map};
   s.vertexShader='varying vec3 ledge,face;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     ledge=(instanceMatrix*vec4(position,1.)).xyz;face=normal;`);
   s.fragmentShader='varying vec3 ledge,face;uniform sampler2D atlas;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     if(ledge.x>=39.99&&ledge.x<61.){
       vec2 plane=abs(face.x)>.5?ledge.zy:abs(face.y)>.5?ledge.xz:ledge.xy;
       float tile=vColor.g>vColor.b*1.26?1.:8.;
       vec3 tex=texture2D(atlas,vec2((tile+fract(plane.x))/32.,fract(plane.y))).rgb;
       float grain=clamp(tex.g*(tile==1.?2.42:10.),.43,1.42);
       float moss=smoothstep(-.55,1.32,sin(floor(ledge.y*6.)*.17+1.75*sin(floor(plane.x*6.)*.23))+.47*face.y);
       float damp=1.-smoothstep(6.,11.,ledge.y);
       float vapour=exp(-.29*abs(ledge.z-8.53)-.37*abs(ledge.y-6.8));
       outgoingLight=(outgoingLight*vec3(.68,.67,.89)+vec3(.016,.03,.053))*
         mix(vec3(1.),vec3(.77,1.2,.57),moss)*(1.-.38*damp)*grain;
       outgoingLight+=vec3(.12,.23,.26)*vapour;
     }
     #include <opaque_fragment>`)
 };
 mesh.receiveShadow=true;scene.add(mesh)
}

// Each spill leaves the ledge at the same speed. Time along that arc also
// drives the streaks, so they stretch as they fall and wrap into the pool.
function headwaters(T,scene,clock,level,outcrop){
 const points=[],flow=[],indices=[],mist=[],speed=[];
 function strip(x,y,z,w,t,pool,first=false){
   const i=points.length/3;
   if(!first)indices.push(i-2,i,i+1,i-2,i+1,i-1);
   for(const s of [-1,1]){points.push(x,y,z+s*w/2);flow.push(t,pool)}
 }
 const stone=[0x384d5b,0x375950,0x354151,0x485952];
 // The spring and both rock banks are beyond x=40, outside the edit grid.
 for(let x=40;x<61;x++){
   const bank=8.5+Math.sin((x-40)*.62)*.82;
   const step=x<45?0:x<50?4:x<55?11:18;
   for(const s of [-1,1])for(let j=0;j<3;j++){
     const grain=Math.sin(x*4.71+j*2.63+s);
     const gap=3.6+Math.round(grain);
     const top=level+step+1.2+Math.round(j*3+grain*(1.9+j)+1.3*Math.cos(x*2+s));
     const z=bank+s*(gap+2*j+.98);
     outcrop(x+.5,z,top,1,2.2,stone[(x+j+s)%4]);
     if(j===1&&grain>.25)outcrop(x+.5,z,top+.27,1.04,2.24,top>22?0xdde4f1:0x74884a)
   }
 }
 for(const [lip,top,base,centre,width] of [[55,18,11,8.55,3.25],[50,11,4,8.38,4.47],[45,4,0,8.3,4.88]]){
   const fall=Math.sqrt((top-base)*2/9.81),run=2.17*fall;
   outcrop(lip+2.5,centre,level+top-.19,5,8,0x2c4c54);
   strip(lip+5,level+top,centre,7,-2.18,-1,true);
   strip(lip,level+top,centre,width,0,-1);
   // Rock shelves split the lip into several currents. Leave a little
   // space either side of each stream for the cliff to show through.
   for(let i=0;i<7;i++){
     const channel=width/7,z=centre+channel*(i-3);
     const reach=run*(.72+.32*(.5+.5*Math.sin(7.42*i+lip)));
     if(i===(lip===50?4:1)){
       outcrop(lip-.26,z,level+top-.36,.63,channel*.72,0x514345);
       outcrop(lip-.71,z,level+base+(top-base)*.56,1.12,channel*1.47,0x32424b);
       continue
     }
     for(let j=0;j<=12;j++){
       const f=j/12;
       strip(lip-reach*f,level+top-(top-base)*f*f,z+.072*Math.sin(i)*f,channel*(1.002+.16*f),fall*f,-1,j===0)
     }
   }
   // Break up the cliff below each lip, leaving a few wet ledges beside
   // the main flow. These rocks stop before the last playable column.
   for(const side of [-1,1])for(let k=0;k<5;k++){
     const inset=.46*Math.sin(lip+side*k*2.36);
     const x=lip-k*.94-.45,z=centre+side*(width*.5+.36+inset);
     const h=level+base+.21+Math.floor((top-base)*(5-k)*.14+inset*2.)*.7;
     outcrop(x,z,h,1.08,1.72,stone[(lip+k)%4]);
     if(k%3!==1)outcrop(x,z,h+.22,1.1,1.76,0x6f963e);
   }
   for(let k=0;k<4;k++){
     const x=lip-1.37-k*.81,z=centre+(k%2?.5:-.87)+Math.sin(lip+k*1.8)*.67;
     outcrop(x,z,level+base+.35+k%2*.41,.79+k*.11,1+k*.08,0x424467);
   }
   // Short ballistic spray. Reuse the fall clock so reduced motion holds
   // the whole current still, including the cold mist above the first pool.
   for(let k=0;k<124;k++){
     const u=(k+.5)/124,x=lip-run+.47*Math.sin(761*k),z=centre+(u-.5)*width;
     mist.push(x,level+base+.014,z);
     speed.push(-.96+.89*Math.sin(k*147.),3.9+1.65*Math.sin(k*3.737),1.8*Math.cos(k*722.3),k*.131)
   }
   strip(lip-run+1.08,level+base+.046,centre,width+.8,fall,0,true);
   strip(lip-run-.3,level+base+.036,centre,width+1.06,fall+.32,.9);
   strip(lip-run-1.65,level+base+.012,centre,width+.43,fall+.95,2.2)
 }
 strip(45,level,8.5,8,0,4,true);strip(40,level,9,6,2,4);
 strip(-40,level,2.5,5,0,4,true);strip(-59,level,2.5,8,9,4);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(flow,2));geo.setIndex(indices);
 const surface=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false});
 surface.onBeforeCompile=s=>{
   s.uniforms.clock=clock;
   s.vertexShader='varying vec4 track;varying float basin;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     track=vec4(position,uv.x);basin=uv.y;`);
   s.fragmentShader='varying vec4 track;varying float basin;uniform float clock;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 pos=track.xyz;
     vec2 grid=floor(pos.zy*16.)/16.;
     float v=grid.x;
     float travel=track.w;
     float t=travel-clock;
     float weight=smoothstep(.0,1.,travel);
     float twist=sin(3.*v+t*4.+sin(t*7.+v*5.));
     vec2 cell=floor(vec2(v*16.,t*28.+.54*twist));
     float fleck=fract(sin(dot(mod(cell,74.),vec2(77.,23.)))*277.2);
     float strand=sin(7.*v+.88*twist+t*3.)+.62*sin(v*25.+.85*cos(3.*v+t*8.));
     float lace=sin(t*29.+v*21.+strand*5.);
     float light=smoothstep(-.42,1.35,strand+.5*lace+.9*fleck);
     vec3 white=vec3(.78,1.,.97),pool=vec3(.009,.132,.157);
     float side=smoothstep(5.77,11.,v);
     vec3 deep=mix(vec3(.024,.143,.235),vec3(.036,.348,.396),side);
     float froth=.32*weight*weight+light*(weight*.38+.29);
     outgoingLight=mix(deep,white,clamp(.025+froth,0.,1.));
     if(basin>=0.){
       float foam=(1.-smoothstep(.67,2.17,basin-.5*strand-.35*lace))*(.38+.52*light);
       if(foam<.105&&basin<3.)discard;
       outgoingLight=mix(pool*(.72+.56*light),white,foam);
     }
     float shade=.37+.62*smoothstep(3.,7.,.52*pos.y+side*3.6+twist*.39);
     outgoingLight*=mix(vec3(.68,.85,1.1),vec3(1.18,1.05,.92),shade)*shade;
     outgoingLight+=vec3(.076,.15,.18)*exp(-1.35*abs(pos.y-5.96));
     #include <opaque_fragment>`)
 };
 scene.add(new T.Mesh(geo,surface));
 const dust=new T.BufferGeometry();
 dust.setAttribute('position',new T.Float32BufferAttribute(mist,3));
 dust.setAttribute('spout',new T.Float32BufferAttribute(speed,4));
 dust.computeBoundingSphere();dust.boundingSphere.radius+=3;
 const spray=new T.PointsMaterial({color:0xdeffff,size:.065,toneMapped:false,transparent:true,opacity:.67,depthWrite:false});
 spray.onBeforeCompile=s=>{
   s.uniforms.clock=clock;
   s.vertexShader='uniform float clock;attribute vec4 spout;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float age=mod(clock+spout.w,2.*spout.y/9.81);
     transformed+=age*spout.xyz;
     transformed.y-=4.905*age*age;`)
 };
 const drops=new T.Points(dust,spray);drops.renderOrder=2;
 const totalMist=mist.length/3;
 drops.onBeforeRender=()=>{
   const ps=scene.userData.perf?.particleScale??1;
   dust.setDrawRange(0,Math.max(24,Math.round(totalMist*ps)))
 };
 scene.add(drops)
}
