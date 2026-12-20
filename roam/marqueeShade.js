// Each pair of feet casts towards the kerb. Project the hips and head
// from the two nearest lights so the shadow can change direction without
// snapping from one socket to its neighbour. No extra scene render.
const projection=`
 attribute vec4 stance,heels,load;
 varying vec2 at;
 varying vec4 feet,body,weight;
 void main(){
   body=stance;feet=heels;weight=load;
   vec2 local=position.xy*vec2(5.6,5.)-vec2(0.,1.79);
   at=local;
   gl_Position=projectionMatrix*viewMatrix*vec4(stance.x+local.x,.003,stance.y+local.y,1.);
 }`;
const penumbra=`
 varying vec2 at;
 varying vec4 feet,body,weight;
 float shade(vec2 a,vec2 b,float radius,float blur){
   vec2 ab=b-a,ap=at-a;
   float f=clamp(dot(ab,ap)/max(.0001,dot(ab,ab)),0.,1.);
   float d=length(ap-f*ab);
   float edge=.051+blur*f;
   return 1.-smoothstep(max(0.,radius-.69*edge),radius+edge,d);
 }
 float shadow(vec2 ray){
   vec2 hip=ray*.538*weight.z;
   float a=shade(feet.xy,hip,.109,.29);
   float b=shade(feet.zw,hip,.109,.29);
   float coat=shade(hip,ray*1.13*weight.z,.329,.548);
   float head=shade(ray*1.14*weight.z,ray*1.421*weight.z,.219,.524);
   return max(.64*max(a,b),.57*max(coat,head));
 }
 void main(){
   float edge=1.-smoothstep(3.44,4.48,body.w-at.y);
   float t=fract(body.z/1.31);
   vec2 ray=vec2(t*1.31,.562-body.w);
   float cover=mix(shadow(ray),shadow(ray-vec2(1.31,0.)),t);
   vec2 a=(at-feet.xy)*vec2(7.4,6.12),b=(at-feet.zw)*vec2(7.4,6.12);
   float contact=max(weight.x*exp(-dot(a,a)),weight.y*exp(-dot(b,b)));
   float factor=.68*cover*edge+.74*contact;
   gl_FragColor=vec4(vec3(.005,.002,.012),min(.87,factor*weight.w));
 }`;
export function marqueeShade(T,scene,office,hero,people){
 const capacity=24;
 const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1));
 function attribute(name){
   const channel=new T.InstancedBufferAttribute(new Float32Array(4*capacity),4);
   channel.setUsage(T.DynamicDrawUsage);g.setAttribute(name,channel);return channel
 }
 const stance=attribute('stance'),heels=attribute('heels'),load=attribute('load');
 const pool=new T.Mesh(g,new T.ShaderMaterial({vertexShader:projection,fragmentShader:penumbra,
   depthWrite:false,transparent:true,side:T.DoubleSide}));
 pool.frustumCulled=false;pool.name='47th silhouettes';g.instanceCount=0;scene.add(pool);
 const origin=office.root.position,one=new T.Vector3(),two=new T.Vector3();
 const {min,max,abs}=Math;
 function place(x,z,h,ax,az,ay,bx,bz,by){
   const w=origin.z-z,u=x-origin.x;
   const fade=max(0,min(1,7.67-abs(u),4.46-w));
   if(!fade||w<0||g.instanceCount>=capacity)return;
   const i=g.instanceCount++;
   stance.setXYZW(i,x,z,u,w);
   heels.setXYZW(i,ax-x,az-z,bx-x,bz-z);
   load.setXYZW(i,max(0,min(1,(.172-ay)*10)),max(0,min(1,(.172-by)*10)),h,fade)
 }
 return p=>{
   g.instanceCount=0;
   if(p.z>origin.z+3||p.z<origin.z-30||abs(p.x-origin.x)>34)return;
   if(p.z<origin.z&&p.y>-.08){
     hero.feet[0].getWorldPosition(one);hero.feet[1].getWorldPosition(two);
     place(p.x,p.z,1,one.x,one.z,one.y,two.x,two.z,two.y)
   }
   for(const n of people){
     if(n.z>origin.z||n.z<origin.z-4.46||n.down||!n.leftFoot||abs(n.y)>.03)continue;
     const a=n.leftFoot,b=n.rightFoot;
     place(n.x,n.z,n.scale.y,a.contactX,a.contactZ,a.height,b.contactX,b.contactZ,b.height)
   }
   if(g.instanceCount)stance.needsUpdate=heels.needsUpdate=load.needsUpdate=true
 }
}
