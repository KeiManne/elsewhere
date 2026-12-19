// Share the albedo and relief plate between the bedrock and the stones.
// The fine features use metres in the tangent plane of the landing site.
export function regolith(T,site,key,grit,sun){
 const material=new T.MeshLambertMaterial({color:site.tint,blending:T.CustomBlending});
 material.grit=grit.plate;
 material.jets=[{value:new T.Vector4(0,0,0,0)},{value:new T.Vector4(0,0,0,0)}];
 material.onBeforeCompile=s=>{
   s.uniforms.rockLight={value:sun};
   [s.uniforms.jetL,s.uniforms.jetR]=material.jets;
   s.uniforms.soil={value:grit.plate};s.uniforms.soilReady=grit.loaded;
   s.uniforms.layer={value:{luna:0,mercury:1,mars:2,venus:3}[key]};
   s.vertexShader='attribute float curvature; varying float cup; varying vec3 ridge;\n'+s.vertexShader.replace(
     '#include <begin_vertex>','#include <begin_vertex>\nridge=position;cup=curvature;');
   s.fragmentShader=soil+s.fragmentShader.replace('#include <normal_fragment_maps>',surface)
     .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
       vec3 left=ridge-jetL.xyz,right=ridge-jetR.xyz;
       float jet=jetL.w/(1.+4.1*dot(left,left))+jetR.w/(1.+4.1*dot(right,right));
       totalEmissiveRadiance+=vec3(.16,.28,.68)*jet*max(0.,micro.y);`);
 };
 return material
}

const soil=`
 varying vec3 ridge;
 varying float cup;
 uniform sampler2D soil;
 uniform float soilReady,layer;
 uniform vec3 rockLight;
 uniform vec4 jetL,jetR;

 // A scatter of overlapping small, eroded bowls. Fade them out before
 // either side of the lip can shrink below a pixel at a grazing angle.
 vec3 bowl(vec2 p,float footprint,float scar){
   vec3 v=fract(floor(p).xyx*vec3(.1031,.1030,.0973));
   v+=dot(v,v.yzx+33.33);
   vec3 h=fract((v.xxy+v.yzz)*v.zyx);
   float r=.064+h.x*h.x*.199;
   vec2 d=(fract(p)-.5+(h.yz-.5)*.371)/r;
   float q=dot(d,d)+scar*.33;
   float lip=exp(-17.*(q-.847)*(q-.847));
   float inner=1.-smoothstep(.22,1.01,q);
   float flank=1.-smoothstep(.12,1.2,q);
   float weight=(.23+.77*h.z)*smoothstep(.23,.77,fract(15.371*h.y+9.78*h.x))*(1.-smoothstep(.18,.92,footprint/r));
   vec2 tilt=d*(-1.46*flank+.16*lip);
   return weight*vec3(tilt,.18*lip-.217*inner);
 }
`;
const surface=`
 #include <normal_fragment_maps>
 vec3 plane=inverseTransformDirection(normal,viewMatrix);
 float face=smoothstep(.09,.58,length(plane.xz));
 vec2 q=ridge.xz+.231*vec2(ridge.y,-ridge.y);
 float footprint=max(length(dFdx(q)),length(dFdy(q)));
 vec3 bed=texture2D(soil,q*.019).rgb-.5;
 vec2 tile=vec2(.743*q.x+.669*q.y,.743*q.y-.669*q.x);
 vec3 loose=texture2D(soil,tile*.133+bed.gb*.06).rgb-.5;
 vec3 pebbles=texture2D(soil,q*.61+loose.gb*.027).rgb-.5;
 vec3 dust=texture2D(soil,tile*2.11).rgb-.5;
 vec2 walls=vec2(.53*ridge.x+.79*ridge.z,.91*ridge.y-.09*ridge.x+.06*ridge.z);
 vec3 shale=texture2D(soil,walls*.053+bed.bg*.071).rgb-.5;
 float thickness=walls.y*2.86+shale.r*1.64+bed.b*2.3;
 float ledge=sin(thickness+sin(thickness*.78)*.45);
 float split=pow(.5+.5*ledge,9.)*(1.-smoothstep(.42,2.56,fwidth(thickness)));
 float vein=.096*ledge-.421*split+.82*shale.r;
 float blend=smoothstep(.0,.78,face+bed.r+cup*.31);
 float grain=.86*bed.r+.78*loose.r+.77*pebbles.r+.71*dust.r;
 vec2 small=.74*loose.gb+.97*dust.gb;
 vec2 tilt=1.17*pebbles.gb+vec2(.743*small.x-.669*small.y,.669*small.x+.743*small.y);
 vec3 strata;
 if(layer<1.5){
   vec2 scars=tile+.163*sin(q.yx*1.56)+.41*cos(q*.653);
   vec3 p=bowl(scars*.411,footprint*.415,loose.r)+.73*bowl(q*1.52,footprint*1.52,pebbles.r);
   p*=smoothstep(-.16,.18,bed.r+shale.r*.74+.075);
   tilt+=p.xy;grain+=p.z;
   strata=layer<.5?vec3(.61,.72,.87):vec3(.83,.69,.62);
   grain+=.17*(shale.r+.68*bed.r);
 }else if(layer<2.5){
   // The steep side of each wind ripple faces away from the Sun.
   float u=tile.x*31.3+sin(q.y*3.23)+sin(tile.y*1.47)*1.43+bed.r*9.+loose.r;
   float rill=sin(u+.66*sin(u+.23))*(1.-smoothstep(.51,2.94,fwidth(u)));
   float sand=(1.-face)*(.19+.81*smoothstep(-.11,.215,bed.r+.74*shale.r));
   tilt=mix(tilt,.27*tilt+.23*rill*vec2(.743,.669),sand);
   grain=mix(grain,.47*grain+.136*rill+.14,sand);
   strata=vec3(.83,.56,.46);
 }else{
   // Venusian plates have rough, raised margins and light mineral seams.
   float line=tile.y*1.74+sin(tile.x*1.19)+bed.r*12.+.59*loose.r;
   float w=1.-smoothstep(.054,.43,footprint);
   float rim=pow(abs(sin(line)),16.)*w;
   grain+=w*(.078*sin(2.*line)-.26*rim)+.28*shale.r;
   tilt+=vec2(-.669,.743)*cos(2.*line)*w*.24;
   strata=vec3(.53,.435,.39);
   blend=max(blend,smoothstep(-.16,.14,shale.r+.7*bed.r));
 }
 vec3 pattern=mix(vec3(1.),strata*clamp(.83+vein,.19,1.41),.86*blend);
 pattern*=clamp(.98+grain,.0,1.64);
 diffuseColor.rgb*=mix(vec3(1.),max(vec3(.065),pattern),soilReady);
 diffuseColor.rgb*=1.-.41*max(cup,0.)+.106*max(-cup,0.);
 vec3 detail=vec3(tilt.x,shale.b*face*1.84,tilt.y);
 vec3 micro=normalize(plane+soilReady*(detail-plane*dot(plane,detail)));
 float light=dot(plane,rockLight);
 normal=mat3(viewMatrix)*normalize(mix(plane,micro,smoothstep(-.24,.24,light)));
`;
