import {bill} from './boxOffice.js';
import {neon,apron} from './timesLight.js';
import {movingLight} from './crossLight.js';

const {abs,max,min,sin,cos,exp,hypot}=Math;
// Paper sticks after landing. A boot can unstick an edge, then the moving
// air behind a cab carries it. Do not give a resting slip perpetual drift.
export function handbill(x,z,angle){
 let vx=0,vy=0,vz=0,spin=0,lock=0;
 const a={x,z,angle,y:0,loose:0};
 function gust(u,v,power){
   if(lock>0||power<.11)return false;
   const wind=power/(hypot(u,v)||1);
   vx+=u*wind;vz+=v*wind;vy=max(vy,.28+.67*power);
   spin=3.36*sin(13.42*a.x+2*a.z)*power;
   lock=.86;
   return true
 }
 function step(dt,left,right,front,back){
   lock-=dt;
   if(a.y===0&&vy===0&&vx===0&&vz===0)return;
   const drag=exp(-dt*(a.y>0?1.53:8.79));
   vx*=drag;vz*=drag;spin*=drag;
   vy=max(-1.46,vy-6.64*dt);
   a.x+=vx*dt;a.z+=vz*dt;a.angle+=spin*dt;a.y+=vy*dt;
   if(a.y<0){a.y=0;vy=0}
   if(a.x<left||a.x>right){a.x=min(right,max(left,a.x));vx*=-.29}
   if(a.z<front||a.z>back){a.z=min(back,max(front,a.z));vz*=-.29}
   const speed=hypot(vx,vz);
   a.loose+=((min(1,speed+abs(vy)))-a.loose)*(1-exp(-9*dt));
   if(!a.y&&speed<.012&&a.loose<.012){vx=vz=spin=a.loose=0}
 }
 return {a,gust,step}
}

export function bills(T,scene,light,office,water,api,hero){
 const {x,z}=office.root.position;
 const stack=[handbill(x-1.628,z-3.113,-.417),handbill(x+2.15,z-1.224,.973),
   handbill(x-4.719,z-1.727,-1.355),handbill(x+6.517,z-3.741,.464)];
 const [sx,sy,w,h]=bill(1129,757,382,147),ankle=new T.Vector3();
 const g=new T.BufferGeometry(),uv=[],verts=[],indices=[];
 for(let copy=0;copy<2;copy++)for(let i=0;i<stack.length;i++){
   for(let j=0;j<=12;j++)for(const side of [0,1]){
     const k=verts.length/3;
     verts.push(0,0,0);
     uv.push(sx+w*j/12,sy+h*(1-side),copy);
     if(j&&side)indices.push(k-3,k-2,k-1,k-1,k-2,k)
   }
 }
 const data=new T.Float32BufferAttribute(verts,3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',data);g.setAttribute('cover',new T.Float32BufferAttribute(uv,3));g.setIndex(indices);
 const ink=new T.ShaderMaterial({
   transparent:true,side:T.DoubleSide,depthWrite:false,uniforms:{...light.shared,stock:office.uniforms.stock,printed:office.uniforms.printed},
   vertexShader:`
     attribute vec3 cover;
     varying vec3 at,st;
     void main(){
       st=cover;at=position;
       gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
     }`,
   fragmentShader:neon+apron+movingLight+`
     varying vec3 at,st;
     uniform sampler2D stock;
     uniform float printed;
     void main(){
       if(st.z<.5){gl_FragColor=vec4(.007,.005,.003,.46);return;}
       vec3 normal=normalize(cross(dFdx(at),dFdy(at)));
       vec3 tint=texture2D(stock,st.xy).rgb;
       vec3 paper=mix(vec3(.46,.42,.34),tint*tint,printed);
       vec3 l=splash(at,normal)+downlight(at,normal)+beams(at,normal);
       gl_FragColor=vec4(mist(at,paper*l*(.536+.293*noise(at.xz*43.))),.975);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const mesh=new T.Mesh(g,ink);mesh.frustumCulled=false;mesh.name='47th handbills';scene.add(mesh);
 return (dt,time,p,feet,people,cars)=>{
   mesh.visible=abs(p.x-x)<25&&abs(p.z-z)<19;
   if(!mesh.visible)return;
   for(const [i,sheet] of stack.entries()){
     const {a}=sheet;
     if(!api.reduced){
       if(feet.speed>.48&&hypot(a.x-p.x,a.z-p.z)<.78&&p.y<.25&&feet.alt<.18){
         for(const shoe of hero.feet){
           shoe.getWorldPosition(ankle);
           if(ankle.y>.2||hypot(a.x-ankle.x,a.z-ankle.z)>.246)continue;
           if(sheet.gust(feet.dx,feet.dz,min(1.94,feet.speed*.523))){
             water.tap(a.x,a.z,.422,true);
             api.foley('paper',.26)
           }
         }
       }
       for(const n of people){
         if(n.speed<.48||n.down||abs(n.x-a.x)>.71||abs(n.z-a.z)>.71)continue;
         for(const f of [n.leftFoot,n.rightFoot]){
           if(f&&f.height<.2&&hypot(f.contactX-a.x,f.contactZ-a.z)<.246)sheet.gust(-sin(n.yaw),-cos(n.yaw),.57)
         }
       }
       for(const c of cars){
         if(c.dx!==-1||c.speed<5||abs(c.z-a.z)>7||abs(c.x-a.x)>2.38)continue;
         sheet.gust(-.74,1,c.speed*.043)
       }
       sheet.step(dt,x-7.39,x+7.39,z-4.285,z-.688)
     }
     const s=sin(a.angle),c=cos(a.angle),loose=a.loose;
     const wind=api.reduced?0:time;
     const bend=.072+.027*sin(wind*.86+i)+.203*loose;
     for(let j=0;j<=12;j++){
       const u=j/6-1,t=u*(.111-.019*loose);
       const lift=.0014*(1+sin(11*u+i))+.046*bend*(u+.176)**4;
       for(let side=0;side<2;side++){
         const v=(side-.5)*.085;
         const px=a.x+t*c+v*s,pz=a.z+v*c-t*s;
         const py=.003+a.y+lift+loose*(.031+.029*sin(wind*12.+side+u*2.77));
         const k=(i*13+j)*2+side;
         data.setXYZ(k,px,.002,pz-.64*py);
         data.setXYZ(k+data.count/2,px,py,pz)
       }
     }
   }
   data.needsUpdate=true
 }
}
