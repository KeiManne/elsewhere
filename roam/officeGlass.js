// The wind reaches the leaves first, then the hem of the linen.
const {PI,sin,cos,pow}=Math;
export function seaBreeze(T,room,lobby){
 const time={value:0};
 const p=[],colour=[],weight=[],tri=[],tint=new T.Color();
 function frond(x,y,z,a,size,bend,tone,splay){
   const width=.069*size*splay,first=p.length/3,skew=sin(a*116);
   tint.setHex(tone);
   for(let i=0;i<=10;i++){
     const t=i*.1,k=size*t,r=k*(.234+t*bend);
     const reach=y+k*(1.22-bend*t*t);
     const w=width*pow(Math.max(0,sin(t*PI)),.57)*(1.3-.4*t);
     for(let j=-2;j<=2;j++){
       const u=.5*j,d=u*w;
       const shine=(.33+.69*t)*(1+.22*u*skew+.13*sin(i*3+j))*(j?1:1.34);
       p.push(x+cos(a)*r-d*sin(a),reach+w*(.39*u*u+.411*u*skew),z+sin(a)*r+d*cos(a));
       colour.push(tint.r*shine,tint.g*shine,tint.b*shine);
       weight.push(k*t);
       if(i&&j>-2){
         const l=first+i*5+j+2;
         tri.push(l,l-1,l-6,l,l-6,l-5)
       }
     }
   }
 }
 const green=[0x59703b,0x718628,0x6b7a31,0x356442,0x4a6a35,0x365a31];
 function spray(x,y,z,height,count){
   for(let j=0;j<count;j++){
     const a=j*2.4+x,mix=.5+.5*sin(j*12.812+z*21+2);
     const bent=.65+.22*cos(j*7.7)-.41*mix;
     frond(x+.061*cos(a),y,z+.068*sin(a),a,height*(.652+mix*.37),bent,green[j%6],mix+.58)
   }
 }
 if(!lobby)for(const bay of [-5.16,0,5.16]){
   for(let j=-2;j<=2;j++)spray(bay+j*.233-.08,.328,-.693,.635+.174*sin(j+bay),10)
 }
 // Potted birds of paradise flank the projection wall.
 const pot=(x,z,h,w,leaf)=>{
   const mat=new T.MeshStandardMaterial({color:0xbf6941,roughness:.92});
   const clay=new T.Mesh(new T.CylinderGeometry(w,w*.712,h,24),mat);
   clay.position.set(x,h/2,z);room.add(clay);
   const soil=new T.Mesh(new T.CircleGeometry(w*.921,24),new T.MeshBasicMaterial({color:0x301f1a}));
   soil.rotation.x=-PI/2;soil.position.set(x,h+.002,z);room.add(soil)
   spray(x,h,z,leaf,22)
 };
 if(lobby){
   for(const [x,h,z,r] of lobby)spray(x,h,z,r,17)
 }else{
   pot(5.75,-1.547,.474,.242,1.69);
   pot(5.84,-6.786,.512,.297,1.844);
   pot(-6.001,-2.179,.985,.189,1.151)
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colour,3));
 geo.setAttribute('wind',new T.Float32BufferAttribute(weight,1));
 geo.setIndex(tri);geo.computeVertexNormals();
 const leaves=new T.Mesh(geo,new T.ShaderMaterial({
   side:T.DoubleSide,vertexColors:true,uniforms:{time},
   vertexShader:`
     uniform float time;
     attribute float wind;
     varying vec3 tone;
     void main(){
       vec3 v=position;
       float gust=sin(time*1.83+v.x+v.y)+.4*sin(3.21*time+v.x*17.);
       v.z+=gust*wind*.039;v.x+=.023*wind*sin(time+v.x*14.);
       float sun=dot(normal,vec3(-.4,.4,.8));
       tone=color*(.59+abs(sun)*vec3(2.41,1.677,.974));
       gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
     }`,
   fragmentShader:`
     varying vec3 tone;
     void main(){
       gl_FragColor=vec4(tone,1.);
       #include <colorspace_fragment>
     }`
 }));
 room.add(leaves);
 if(lobby)return;
 const g=new T.PlaneGeometry(1,1,21,15);
 const cloth=new T.InstancedMesh(g,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time},
   vertexShader:`
     uniform float time;
     varying vec2 thread;
     varying float fold;
     void main(){
       vec3 pos=(instanceMatrix*vec4(position,1.)).xyz;
       float wind=sin(.85*time+.98*pos.x+pos.y*.67)+.57*cos(time*1.72+pos.x*.834-pos.y*1.1);
       float a=uv.x*32.+wind*(1.-uv.y)*.54;
       float loose=(1.-uv.y)*(1.-uv.y);
       pos.z+=.051*cos(a)-loose*(.144+.065*wind);
       pos.x+=loose*.085*wind+.022*sin(a*.162);
       pos.y+=loose*(.012*cos(a)+.014*wind);
       thread=uv;fold=cos(a-.52);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
     }`,
   fragmentShader:`
     varying vec2 thread;
     varying float fold;
     void main(){
       float edge=step(.469,abs(thread.x-.5))+step(thread.y,.026);
       float alpha=.31+.23*abs(fold)+.19*edge;
       vec3 c=vec3(1.32,1.206,1.01)*(.953+.19*fold-.112*edge);
       gl_FragColor=vec4(c,alpha);
       #include <colorspace_fragment>
     }`
 }),6);
 const m=new T.Matrix4();
 for(const [i,x] of [-6.071,-1.681,-.91,1.679,3.489,6.053].entries()){
   m.makeScale(i===3?.513:.324,4.418,1);m.setPosition(x,2.285,-1.318);
   cloth.setMatrixAt(i,m)
 }
 room.add(cloth);
 return t=>{time.value=t}
}
