import {stair,bottom,panels} from './timesStreet.js';
import {scenery} from './boardwalk.js';
import {neon} from './timesLight.js';
import {streetGloss} from './streetGloss.js';
import {surfaceWake} from './streetWater.js';

// The steps fan out towards 47th. Treads and risers share edges, but the
// riser transmits the strip light and the wet top reflects the signs.
export function stairs(T,scene,rig,signs,light,water){
 const metal=scenery(T,scene,brushed(T,light)),red=panels(T),sides=panels(T),trim=scenery(T,scene,light.bright);
 const {box,tube,rod}=metal;
 const {toe,back,count,height,right}=stair,rise=height/count,run=(toe-back)/count;
 const lin=[.84,.013,.012];
 for(let i=0;i<count;i++){
   const z=toe-i*run,w=z-run,l=bottom(z),a=bottom(w),y=(i+1)*rise;
   red.run(l,z,right,z,y-rise,y,[i,1,rise,right-l]);
   red.quad([[l,y,z],[right,y,z],[right,y,w],[a,y,w]],[0,1,0],[i,0,1,right-l],right-l,1);
   for(let col=0;col<7;col++){
     const x=l+(right-l)*col/7,u=a+(right-a)*col/7;
     box(x,y-.077,z+.004,.019,rise,.023,0x24222a);
     rod(x,y+.001,z,u,y+.001,w,.012,0x34242a)
   }
   box((l+right)/2,y-.004,z+.024,right-l+.183,.037,.084,0x4b4749);
   for(let j=0;j<3;j++)box((l+right)/2,y+.003,z-.091-.033*j,right-l,.004,.013,0x613b3c);
   if(i%3===0){
     for(const p of [l,right]){
       const k=p===right?1:-1;
       box(p+.041*k,y+.532,z,.044,1.184,.061,0x8a8181);
       // Steel stand-offs join each glass panel to its stanchion.
       for(const h of [.124,.761]){
         tube(p-.025*k,y+h,z,p+.073*k,y+h,z,.093,0x45454d);
         tube(p+.072*k,y+h,z,p+.079*k,y+h,z,.063,0xb8af9f);
         tube(p+.078*k,y+h,z,p+.081*k,y+h,z,.015,0x292535);
         tube(p-.041*k,y+h,z,p-.024*k,y+h,z,.069,0xd0c5bd);
         tube(p-.043*k,y+h,z,p-.042*k,y+h,z,.017,0x332d34)
       }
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
   // Rear wall, slats, call speaker and the recessed ticket well.
   const open=j===-1||j===0||j===3;
   box(x,2.026,back-.04,1.269,1.956,.067,open?0x5c514a:0x28242d);
   for(const k of [-1,1]){
     box(x+k*.618,2.022,back-.161,.032,1.92,.074,0x7b7067);
     box(x+k*.262,1.144,back-.226,.02,.118,.326,0x908879)
   }
   box(x,1.121,back-.326,.512,.045,.171,0x86766b);
   if(open){
     box(x+.213,1.396,back-.113,.479,.283,.066,0x222233);
     box(x+.213,1.199,back-.108,.061,.143,.049,0x201c23);
     trim.box(x+.421,1.27,back-.147,.014,.007,.004,0x6fceaa)
   }
   sides.run(x+.622,back-.181,x-.622,back-.181,1.156,2.975,[j,1,open?1:0,0]);
   box(x,1.057,back-.285,.467,.016,.269,0x1b1514);
   tube(x,1.72,back-.178,x,1.72,back-.218,.194,0xbcb3a5);
   tube(x,1.72,back-.218,x,1.72,back-.221,.143,0x211e20);
   for(let i=-2;i<=2;i++)box(x,1.72+i*.023,back-.223,.127-.013*Math.abs(i),.009,.006,0x726660);
   signs.word(String(5-j).padStart(2,'0'),x,2.539,back-.189,Math.PI,.535,.34,{color:'#ffefe0',glow:2});
   if(j%3===0)light.source(x,3.04,back-.46,2.082,.553,[0,0,-1],null,[6.194,5.156,3.304]);
   trim.box(c+j*1.31,2.968,back-.219,1.11,.054,.056,0xc5d9ed)
 }
 red.draw(scene,litSteps(T,light,water));
 sides.draw(scene,shield(T,light));
 metal.finish();trim.finish();
 light.source(-19.33,.52,toe,10.65,3.06,[0,0,1],null,lin.map(x=>x*4.38))
}

// The diffuse wash follows the live shows. The sharper reflections use
// the street's two existing panoramas, so the steps need no extra camera.
function brushed(T,light){
 return new T.ShaderMaterial({
   uniforms:light.shared,vertexShader:light.paint.vertexShader,
   fragmentShader:neon+streetGloss+`
     varying vec3 v,n,p;
     void main(){
       vec3 N=normalize(n),d=normalize(p-cameraPosition),ray=reflect(d,N);
       float edge=pow(1.-clamp(-dot(d,N),0.,1.),4.);
       vec3 steel=streetView(p,ray,2.22+1.52*max(N.y,0.))*streetReady;
       float spec=clamp(dot(v,vec3(.6,.85,.55)),.061,.942);
       vec3 c=(v+.013)*splash(p,N);
       float polish=smoothstep(.05,.51,ray.y);
       c+=vec3(1.,.918,.863)*spec*(.173+.264*edge)*steel;
       c+=spec*vec3(.771,.934,1.)*pow(max(0.,ray.y),29.)*.331;
       c+=vec3(.312,.007,.002)*spec*(1.-polish)*smoothstep(-145.,-143.8,p.z);
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

const panel=`
 attribute vec4 tag;
 varying vec2 v;
 varying vec3 p,N;
 varying vec4 pane;
 void main(){
   p=position;N=normal;v=uv;pane=tag;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;

function litSteps(T,light,water){
 return new T.ShaderMaterial({
   uniforms:{...light.shared,...water.uniforms},
   vertexShader:panel,
   fragmentShader:neon+streetGloss+surfaceWake+`
     varying vec2 v;
     varying vec3 p,N;
     varying vec4 pane;
     void main(){
       vec3 eye=normalize(cameraPosition-p);
       vec2 uv=vec2(v.x,pane.y>.5?p.y:p.z);
       float aa=max(fwidth(uv.x),fwidth(uv.y));
       float q=v.x/pane.w*7.;
       float unit=grain(vec2(floor(q),pane.x));
       float y=v.y/pane.z,x=fract(q);
       float seam=min(x,1.-x);
       float edge=smoothstep(.001,.029,seam);
       vec3 c;
       if(pane.y>.5){
         // The red appears through opal glass. The sides fall away
         // where each light box fits into its gasket.
         float seal=smoothstep(.043,.166,y)*(1.-smoothstep(.818,.977,y));
         float led=.57+.55*exp(-14.6*(y-.6)*(y-.6))+.085*cos(28.3*y);
         float bulbs=cos(92.*v.x)*(1.-smoothstep(.012,.041,aa));
         c=vec3(1.155,.003,.006)*(.327+.665*seal)*(.723+.277*edge)*(.909+.128*unit)*(led+.035*bulbs);
         c+=streetReady*streetView(p,reflect(-eye,N),3.2)*.027;
       }else{
         float local=1.-smoothstep(5.5,21.,length(p-cameraPosition));
         float beads=noise(uv*18.6);
         float film=noise(uv*vec2(1.088,2.87)+pane.x*.221);
         float wet=smoothstep(.32,.76,film*.872+.216*beads);
         float lip=smoothstep(.042,.226,y)*(1.-smoothstep(.82,1.,y));
         float dots=length(fract(uv/.021)-.5);
         float frit=(1.-smoothstep(.217,.346,dots))*(1.-smoothstep(.002,.019,aa));
         vec2 ripple=vec2(beads-.5,film-.5)*.033;
         if(local>.0)ripple+=wakeSlope(p.xz)*.138;
         vec3 n=normalize(N+vec3(ripple.x,0.,ripple.y));
         float facing=pow(1.-max(0.,dot(eye,n)),4.);
         vec3 ray=reflect(-eye,n);
         vec3 spec=streetReady*streetView(p,ray,mix(3.52,1.24,wet));
         c=vec3(.681,.002,.008)*(.47+.39*lip+.154*y)*(.831+.193*unit)*(.61+.39*edge);
         c*=1.+.127*(beads-.5)-frit*.281;
         c+=spec*(.062+.47*facing+.151*wet)*(.723+.277*lip)*(1.-.65*frit);
         c+=vec3(.124,.08,.069)*frit;
         c+=splash(p,ray)*(.039+.019*wet);
       }
       gl_FragColor=vec4(mist(p,c),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

function shield(T,light){
 return new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:light.shared,vertexShader:panel,
   fragmentShader:neon+streetGloss+`
     varying vec2 v;
     varying vec3 p,N;
     varying vec4 pane;
     void main(){
       vec3 d=normalize(p-cameraPosition);
       vec3 n=normalize(N);
       if(n.x<-.1)n=normalize(n+vec3(0.,0.,.24));
       float fog=noise(p.zy*6.+p.x*.14);
       float edge=pow(1.-abs(dot(n,d)),4.);
       vec3 ray=reflect(d,n);
       vec3 signs=streetView(p,ray,1.42+fog*1.6)*streetReady;
       vec3 c=signs*(.44+.273*edge)+splash(p,ray)*.149+vec3(.062,.101,.128);
       float opacity=.153+.354*edge;
       if(pane.y>.5){
         float slat=fract(v.y*24.);
         float shutter=smoothstep(.0,.13,slat)*(1.-smoothstep(.632,.95,slat));
         float blind=(1.-smoothstep(.002,.031,fwidth(v.y)))*shutter;
         vec3 steel=vec3(.065,.062,.083)*(.453+1.273*blind)+signs*.062;
         float lamp=pow(v.y/1.819,8.)*1.413;
         c=mix(steel,c,pane.z*.85+.136)+vec3(.968,.693,.428)*lamp;
         opacity=mix(.944,.276,pane.z);
       }else{
         float vertical=abs(n.x)>.1?min(v.x,1.-v.x):1.;
         float join=1.-smoothstep(.0,.019,vertical);
         opacity+=.164*join;
         c+=vec3(.073,.201,.159)*join;
       }
       gl_FragColor=vec4(mist(p,c),opacity);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}
