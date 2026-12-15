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
       if(coat.w>.5)c=coat.rgb*3.47;
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 return masonry(T,scene,mat)
}

// Shop canopies, wayfinding and fascia lettering share an atlas. Each
// repeated blade uses the same texels on both sides of the avenue.
export function lettering(T,scene,light){
 const labels=panels(T),tiles=new Map();
 const sheet=document.createElement('canvas');sheet.width=sheet.height=2048;
 const ctx=sheet.getContext('2d');
 let left=2,top=2,row=0;
 function word(text,x,y,z,angle,w,h,options={}){
   const {bg='#11100f',color='#fff8ec',weight=700,font='Arial',glow=1,track=0,scale=.68,panel}=options;
   const key=text+'|'+JSON.stringify(options)+'|'+Math.round(100*w/h);
   let rect=tiles.get(key);
   if(!rect){
     const W=max(64,min(630,Math.round(88*w/h))),H=max(28,Math.round(W*h/w));
     if(left+W+2>sheet.width){left=2;top+=row+4;row=0}
     if(top+H+2>sheet.height)throw Error('Theatre District sign sheet full at '+text);
     ctx.save();ctx.translate(left,top);ctx.fillStyle=bg;ctx.fillRect(-2,-2,W+4,H+4);
     if(panel)panel(ctx,W,H);
     else{
       ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';
       ctx.font=weight+' '+Math.round(H*scale)+'px '+font;ctx.letterSpacing=track+'px';
       ctx.fillText(text,(W+track)*.5,H*.547,W*.947)
     }
     ctx.restore();
     rect=[left/sheet.width,top/sheet.height,W/sheet.width,H/sheet.height];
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
