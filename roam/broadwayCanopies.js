import {panels} from './timesStreet.js';
import {neon} from './timesLight.js';

const palettes=[
 [0x741c1d,0xd29e58,'#651718','#ffefc4',[3.87,1.76,.537]],
 [0x1b4349,0xb9c5bd,'#07242c','#baffeb',[1.31,2.98,2.85]],
 [0x202130,0xe1ad64,'#141121','#ffde9b',[3.16,2.06,.934]]
];
// Sharper falloff under the closest sign complements the coarse light
// field over the avenue. Ease it out before a different sign takes over.
export function streetLamp(shared,roof,p){
 if(!roof){shared.roofSize.value.set(0,0);return}
 const {x,z,nx,nz,half,depth,style}=roof;
 shared.eave.value.set(x,z,nx,nz);
 shared.roofSize.value.set(half,depth);
 const u=Math.max(0,Math.abs((p.x-x)*nz-(p.z-z)*nx)-half);
 const v=(p.x-x)*nx+(p.z-z)*nz-depth;
 const gain=Math.min(1,Math.max(0,(140-u*u-v*v)/92));
 shared.marqueeGlow.value.fromArray(palettes[style][4]).multiplyScalar(gain*.59)
}

// The grids on the valance and soffit are measured in metres. Integrate
// the individual glass lamps into a dim ribbon when smaller than a pixel.
const lamps=neon+`
 varying vec3 p,n;
 varying vec2 xy;
 varying vec4 info;
 void main(){
   vec3 v=normalize(cameraPosition-p);
   vec3 colour=info.rgb;
   vec2 st=xy;
   vec2 pitch=info.w>.5?vec2(.226,.31):vec2(.196,.165);
   vec2 lengthPerPixel=fwidth(st);
   float aa=max(.0008,.49*max(lengthPerPixel.x,lengthPerPixel.y));
   vec2 cell=floor(st/pitch),delta=(fract(st/pitch)-.5)*pitch;
   float radius=length(delta);
   float mask=1.-smoothstep(.036-aa,.042+aa,radius);
   float gain=.85+.32*grain(cell+floor(p.yy));
   float pool=.11*exp(-15.*radius);
   float wall=step(.5,info.w);
   vec3 enamel=mix(vec3(.21,.167,.099),vec3(.132,.104,.083),wall);
   vec3 r=reflect(-v,n);
   float flush=1.-smoothstep(.046-aa,.059+aa,radius);
   float broad=1.-smoothstep(.012,.146,aa);
   vec3 rim=vec3(.839,.515,.192)*pow(max(0.,1.-abs(radius-.051)/(.009+aa)),2.);
   float metal=1.-smoothstep(.002,.004+aa,abs(fract(st.x/1.13+.5)-.5)*1.13);
   vec3 panel=enamel*(.27+splash(p,n))*(1.-.46*metal);
   panel+=splash(p,r)*(.049+.14*pow(1.-abs(dot(n,v)),3.));
   panel=mix(panel,panel*.3+.17*rim,broad*flush);
   float bulbs=mix(.089-.036*wall,gain*(mask+.66*pool),broad);
   vec3 lit=panel+bulbs*colour*6.88;
   gl_FragColor=vec4(mist(p,lit),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function shopCanopies(T,scene,light,detail,signs,rows){
 const sockets=panels(T);
 for(const {x,z,nx,nz,half:h,depth:d,name,style} of rows){
   const angle=Math.atan2(nx,nz),w=2*h;
   const [paint,trim,bg,color,radiance]=palettes[style];
   const at=(u,y,v)=>[x+nz*u+nx*v,y,z-nx*u+nz*v];
   const box=(u,y,v,a,b,c,tint)=>detail.box(...at(u,y,v),a,b,c,tint,0,angle);
   // Folded cap, brass drip lip and stringers under the light boxes.
   box(0,4.096,d*.5,w,.923,d,paint);
   for(const y of [3.629,4.55]){
     box(0,y,d*.5,w+.069,.052,d+.062,trim);
     box(0,y-.054,d,w+.044,.051,.099,0x151519)
   }
   const width=Math.min(w-.91,Math.max(4.19,name.length*.597));
   signs.word(name,x+nx*(d+.03),4.159,z+nz*(d+.03),angle,width,.624,
      {bg,color,track:style===2?10:6,font:style===1?'Arial':'Georgia',scale:.639,glow:2});
   const shade=style===1?[.49,1.,.91]:[1.,.612,.251];
   sockets.run(x-nz*h+nx*(d+.041),z+nx*h+nz*(d+.041),
     x+nz*h+nx*(d+.041),z-nx*h+nz*(d+.041),3.665,3.83,[...shade,0]);
   sockets.quad([at(-h,3.588,.12),at(h,3.588,.12),at(h,3.588,d),at(-h,3.588,d)],
     [0,-1,0],[...shade,1],w,d-.12);
   const bays=Math.ceil(w/2.8);
   for(let i=0;i<=bays;i++){
     const u=(w-.12)*(i/bays-.5);
     box(u,3.548,d*.5,.062,.099,d,trim);
     if(i===0||i===bays){
       const side=i?1:-1;
       detail.rod(...at(u,3.559,d*.792),...at(u,2.79,.082),.079,trim);
       box(u,3.077,.132,.127,.936,.163,paint);
       for(const h of [2.724,2.856,3.293])box(u,h,.224,.086,.024,.036,trim);
       for(let k=0;k<3;k++)box(side*(w*.5-.122-.115*k),4.159,d+.046,.045,.621-.132*k,.088,trim)
     }
   }
   for(const t of [-.31,0,.31])light.source(...at(t*w,3.57,d*.66),w/3,d,[0,0,0],null,radiance)
 }
 sockets.draw(scene,new T.ShaderMaterial({uniforms:light.shared,vertexShader:`
   attribute vec4 tag;
   varying vec3 p,n;
   varying vec2 xy;
   varying vec4 info;
   void main(){
     p=position;n=normal;xy=uv;info=tag;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,fragmentShader:lamps}))
}
