import {neon} from './timesLight.js';
import {panels} from './timesStreet.js';
import {masonry} from './civic.js';

const {sin,cos,min,max}=Math;

// Metal, porcelain and lit strips all take their colour from the same
// billboard probes. Store the illuminated trim in the fourth dye channel.
export function fixtures(T,scene,light){
 const mat=new T.ShaderMaterial({uniforms:light.shared,side:T.DoubleSide,
   vertexShader:`
     attribute vec4 dye;
     varying vec4 coat;varying vec3 p,n;
     void main(){
       coat=dye;p=position;n=normal;
       gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
     }`,
   fragmentShader:neon+`
     varying vec4 coat;varying vec3 p,n;
     void main(){
       vec3 v=normalize(cameraPosition-p),N=normalize(n);
       float f=1.-abs(dot(v,N));
       vec3 c=coat.rgb*(splash(p,N)+.031)+(.026+.125*f*f)*splash(p,reflect(-v,N));
       if(coat.w>3.5){
         float crust=grain(floor(p.xz*114.));
         float salt=grain(floor(p.xz*763.));
         c*=vec3(.92,.85,.77)*(.64+.31*crust+.33*salt);
         c+=vec3(.183,.136,.095)*pow(max(0.,dot(v,reflect(vec3(.43,-.819,-.348),N))),9.)*salt;
       }else if(coat.w>2.5){
         float fibres=sin(3617.*p.z+4.*sin(66.*p.z+21.*p.x)+2.*sin(19.*p.x));
         float fleck=grain(floor(p.xz*vec2(240.,1171.)));
         c*=.89+.082*fibres+.255*fleck;
       }else if(coat.w>1.5){
         vec3 r=reflect(-v,N);
         float brush=grain(vec2(floor(p.y*876.),floor((p.x+p.z)*9.)));
         float strip=.16+.79*pow(abs(cos(3.12*r.y+2.04)),14.);
         c=mix(c,c*(.58+.42*brush)*.72+strip*splash(p,r)*.86,.89);
       }else if(coat.w>.5)c=coat.rgb*3.47;
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const rig=masonry(T,scene,mat);
 const pads=panels(T);
 rig.pad=(x,z,w,d,a=0,strength=.692)=>{
   const u=sin(a),v=cos(a);
   function corner(s,t){
     const dx=s*(w/2+.473),dz=t*(d/2+.473);
     return [x+dx*v+dz*u,.009,z+dz*v-dx*u]
   }
   pads.quad([corner(-1,1),corner(1,1),corner(1,-1),corner(-1,-1)],[0,1,0],[w,d,strength,0])
 };
 const finish=rig.finish;
 rig.finish=()=>{
   pads.draw(scene,new T.ShaderMaterial({
     transparent:true,depthWrite:false,
     vertexShader:`
       attribute vec4 tag;
       varying vec2 edge,halfSize;varying float amount;
       void main(){
         edge=(uv-.5)*(tag.xy+.946);amount=tag.z;halfSize=.5*tag.xy;
         gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec2 edge,halfSize;varying float amount;
       void main(){
         float d=length(max(vec2(0.),abs(edge)-halfSize));
         gl_FragColor=vec4(.009,.007,.011,amount*exp(-d*11.2));
       }`
   }));
   return finish(false)
 };
 return rig
}

// Shop canopies, wayfinding and fascia lettering share an atlas. Each
// repeated blade uses the same texels on both sides of the avenue.
export function lettering(T,scene,light){
 const labels=panels(T),tiles=new Map();
 const half=scene.userData.touchAuto||scene.userData.lowPower;
 const sheet=document.createElement('canvas');sheet.width=sheet.height=half?1024:2048;
 const ctx=sheet.getContext('2d');
 if(half)ctx.scale(.5,.5);
 let left=2,top=2,row=0;
 function word(text,x,y,z,angle,w,h,options={}){
   const {bg='#11100f',color='#fff8ec',weight=700,font='Arial',glow=1,track=0,scale=.68,panel}=options;
   const key=text+'|'+JSON.stringify(options)+'|'+Math.round(100*w/h);
   let rect=tiles.get(key);
   if(!rect){
     const W=max(64,min(630,Math.round(88*w/h))),H=max(28,Math.round(W*h/w));
     if(left+W+2>2048){left=2;top+=row+4;row=0}
     if(top+H+2>2048)throw Error('Theatre District sign sheet full at '+text);
     ctx.save();ctx.translate(left,top);ctx.fillStyle=bg;ctx.fillRect(-2,-2,W+4,H+4);
     if(panel)panel(ctx,W,H);
     else{
       ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
       ctx.font=weight+' '+Math.round(H*scale)+'px '+font;ctx.letterSpacing=track+'px';
       ctx.fillText(text,(W+track)*.5,H*.547,W*.947)
     }
     ctx.restore();
     rect=[left/2048,top/2048,W/2048,H/2048];
     tiles.set(key,rect);
     left+=W+4;row=max(row,H)
   }
   const dx=cos(angle)*w*.5,dz=-sin(angle)*w*.5;
   const a=x-dx,b=z-dz,c=x+dx,d=z+dz,j=y-h*.5,k=y+h*.5;
   labels.quad([[a,j,b],[c,j,d],[c,k,d],[a,k,b]],[sin(angle),0,cos(angle)],
     [rect[0],rect[1],rect[2],rect[3]+2*glow])
 }
 function finish(){
   const tex=new T.CanvasTexture(sheet);
   tex.anisotropy=4;tex.flipY=false;
   const shader=new T.ShaderMaterial({uniforms:{...light.shared,board:{value:tex}},
     vertexShader:`
       attribute vec4 tag;
       varying vec2 v;varying vec3 p,n;varying float on;
       void main(){
         p=position;n=normal;on=floor(tag.w*.5);
         v=tag.xy+vec2(tag.z,tag.w-on*2.)*vec2(uv.x,1.-uv.y);
         gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }`,
     fragmentShader:neon+`
       uniform sampler2D board;varying vec2 v;varying vec3 p,n;varying float on;
       void main(){
         vec3 c=texture2D(board,v).rgb;
         c=pow(c,vec3(2.17))*(splash(p,n)+on);
         gl_FragColor=vec4(mist(p,c),1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`
   });
   return labels.draw(scene,shader)
 }
 return {word,finish}
}
