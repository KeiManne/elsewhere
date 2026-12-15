import {stair,bottom,panels} from './timesStreet.js';
import {scenery} from './boardwalk.js';

// The steps fan out towards 47th. Treads and risers share edges, but the
// riser transmits the strip light and the wet top reflects the signs.
export function stairs(T,scene,rig,signs,light){
 const metal=scenery(T,scene,light.paint),red=panels(T),sides=panels(T),trim=scenery(T,scene,light.bright);
 const {box,tube,rod}=metal;
 const {toe,back,count,height,right}=stair,rise=height/count,run=(toe-back)/count;
 const lin=[.84,.013,.012];
 for(let i=0;i<count;i++){
   const z=toe-i*run,w=z-run,l=bottom(z),a=bottom(w),y=(i+1)*rise;
   red.run(l,z,right,z,y-rise,y,[i,1,0,0]);
   red.quad([[l,y,z],[right,y,z],[right,y,w],[a,y,w]],[0,1,0],[i,0,0,0],right-l,1);
   for(let col=0;col<7;col++){
     const x=l+(right-l)*col/7,u=a+(right-a)*col/7;
     box(x,y-.077,z+.004,.034,rise,.023,0x24222a);
     rod(x,y+.001,z,u,y+.001,w,.017,0x593237)
   }
   box((l+right)/2,y-.004,z+.024,right-l+.183,.052,.121,0x4b4749);
   for(let j=0;j<3;j++)box((l+right)/2,y+.019,z-.114-.032*j,right-l,.007,.012,0x7d3336);
   if(i%3===0){
     for(const p of [l,right]){
       box(p,y+.553,z,.052,1.138,.057,0x8a8181);
       trim.box(p,y+.18,z,.055,.037,.112,0xffd6a4)
     }
   }
   for(const [x,u] of [[l,a],[right,right]]){
     rod(x,y-.041,z,x,0,z,.138,0x827e7c);
     rig.face([x,0,z],[u,0,w],[u,y-.031,w],[x,y-.031,z],0x35363c);
     rig.face([x,y-.249,z],[u,y-.249,w],[u,y-.113,w],[x,y-.113,z],0x9b3338);
     if(i>2){
       const side=x===right?1:-1;
       box(x+.052*side,y*.42,z,.031,y*.816,.091,0xbebcb4);
       trim.tube(x+.092*side,y-.334,z,u+.092*side,y-.334,w,.019,0xff2313)
     }
     sides.quad([[x,y-.29,z],[u,y-.29,w],[u,y+1.181,w],[x,y+1.003,z]],[x===right?1:-1,0,0],[0,0,0,0]);
     if(i%4===0)light.source(x,y+.17,w,1.77,.987,[0,0,0],null,[4.42,.072,.058])
   }
 }
 for(const [a,b] of [[stair.left,bottom(back)],[right,right]]){
   tube(a,1.2,toe,b,height+1.056,back,.083,0x899097);
   tube(a,.922,toe,b,height+.782,back,.054,0x536270);
   box(b,height+.56,back,.093,1.13,.084,0x97959c)
 }
 const left=bottom(back),total=right-left,c=(left+right)/2;
 sides.run(left,back,right,back,height,height+1.184,[0,0,0,0]);
 for(let i=0;i<=7;i++){
   const u=left+total*i/7;
   box(u,height+.498,back,.052,1.21,.056,0x777b7c)
 }
 tube(left,height+1.15,back,right,height+1.15,back,.076,0xb9ac9f);
 box(c,height-.097,back-.008,total,.32,.377,0x52343b);
 // Keep the ticket booth entirely below the raked glass, even at
 // the corner where the west rail narrows towards the south.
 box(c,1.941,back+.151,total-.244,3.887,.308,0x252326);
 box(c,3.544,back-.043,total-.355,.589,.232,0x8b2022);
 signs.word('THEATRE   TICKETS',c,3.557,back-.169,Math.PI,4.227,.523,{bg:'#8b2022',weight:800,glow:2});
 box(c,1.031,back-.193,12.133,.131,.577,0x928680);
 box(c,3.123,back-.112,12.122,.093,.581,0x433d36);
 box(c,height-.714,back+.03,total-.33,.768,.287,0x675d69);
 for(let j=-4;j<=4;j++){
   const x=c+j*1.31;
   box(x,2.026,back-.074,1.268,1.956,.207,0x3c4851);
   box(x,1.057,back-.285,.467,.016,.269,0x1b1514);
   box(x,1.47,back-.184,.086,.086,.041,0xa9a998);
   signs.word(String(5-j).padStart(2,'0'),x,2.539,back-.189,Math.PI,.535,.34,{color:'#ffefe0',glow:2});
   if(j%3===0)light.source(x,3.04,back-.46,2.082,.553,[0,0,-1],null,[6.194,5.156,3.304]);
   trim.box(c+j*1.31,2.968,back-.219,1.11,.054,.056,0xc5d9ed)
 }
 red.draw(scene,new T.ShaderMaterial({uniforms:light.shared,vertexShader:`
   attribute vec4 tag;varying vec2 v;varying vec3 p;varying float edge;
   void main(){p=position;v=uv;edge=tag.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,fragmentShader:`
   varying vec2 v;varying vec3 p;varying float edge;
   void main(){
     vec3 eye=normalize(cameraPosition-p);
     float strip=edge>.5?sin(v.y*17.):.22;
     float b=.72+.28*abs(sin(p.x*1.733+p.z*.421));
     float cap=smoothstep(.034,.132,v.y)*(1.-smoothstep(.937,.995,v.y));
     float lamp=edge>.5?(.862+.428*strip)*(.47+.53*cap):.347+.716*v.y;
     vec3 c=vec3(1.061,.0001,.004)*lamp*b;
     float glare=.026+(1.-smoothstep(.02,.4,abs(eye.y)))*.163;
     if(edge<.5)c+=glare*vec3(.72,.224,.211);
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`}));
 sides.draw(scene,new T.MeshBasicMaterial({color:0x87acb6,transparent:true,opacity:.233,side:T.DoubleSide,depthWrite:false}));
 metal.finish();trim.finish();
 light.source(-19.33,.52,toe,10.65,3.06,[0,0,1],null,lin.map(x=>x*4.38))
}
