import {glossGLSL} from './roomLight.js';

// Trace through the bowl once, including the part of the ice under the
// surface. Sorting three transparent meshes let the old drink hide the cube.
const crystal=glossGLSL+/* glsl */`
 varying vec3 point,roomPoint,slope;
 uniform vec3 iceCentre;
 uniform mat3 iceAxes;
 uniform vec2 surface;

 vec3 lights(vec3 ray){
   vec3 bulb=normalize(vec3(-3.91,1.46,-.92)-roomPoint);
   vec3 lamp=normalize(vec3(-2.67,2.327,-.78)-roomPoint);
   float globe=smoothstep(.971,.988,dot(bulb,ray));
   float shade=smoothstep(.936,.997,dot(lamp,ray));
   float strip=exp(-abs(ray.x-.67)*62.)*smoothstep(.76,.93,-ray.z+.42);
   return roomReflection(roomPoint,ray,.14)*1.64+
     vec3(1.,.638,.285)*(3.7*globe+1.18*shade)+vec3(1.04,.88,.71)*strip;
 }
 // Distance to the back wall or thick base, in metres.
 float span(vec3 p,vec3 d){
   float a=max(.00001,dot(d.xz,d.xz)),b=-dot(d.xz,p.xz);
   float t=(b+sqrt(max(0.,b*b+a*(.00497-dot(p.xz,p.xz)))))/a;
   return max(0.,min(t,(p.y-.018)/max(.0001,-d.y)));
 }
 // A ray against a turning ice cube, in cube coordinates. Round the
 // edges in the lighting while preserving the irregularities on the faces.
 vec2 cube(vec3 p,vec3 d,out vec3 normal,out vec3 edge){
   vec3 o=(p-iceCentre)*iceAxes,r=d*iceAxes;
   vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),r))/max(abs(r),vec3(.000001));
   vec3 u=-o*inv,v=abs(inv)*vec3(.040,.043,.04);
   vec3 front=u-v,back=u+v;
   float a=max(max(front.x,front.y),front.z),b=min(min(back.x,back.y),back.z);
   if(a>=b||b<=0.)return vec2(1.,-1.);
   vec3 s;
   // The slab test gets us to the face. Take three short steps to
   // follow the bevel where the corners have started to melt.
   for(int i=0;i<3;i++){
     edge=o+r*a;
     s=edge-clamp(edge,vec3(-.030,-.033,-.030),vec3(.030,.033,.030));
     a+=max(0.,length(s)-.010);
   }
   if(dot(s,s)>.000106)return vec2(1.,-1.);
   normal=iceAxes*normalize(s+.00068*sin(237.*edge.yzx+2.*sin(119.*edge.zxy+83.*edge.xyz)));
   return vec2(a,b);
 }
 void main(){
   vec3 p=point,V=normalize(cameraPosition-roomPoint);
   float radius=length(p.xz);
   bool openTop=p.y>.170&&radius<.0717;
   float theta=atan(p.x,p.z+.000001);
   float cut=(1.-smoothstep(.029,.092,p.y)) * smoothstep(.006,.018,p.y);
   float facet=sin(theta*18.)*cut;
   vec3 N=normalize(slope+vec3(slope.z,0.,-slope.x)*(.098*facet+.009*sin(35.*theta+31.*p.y)));
   vec3 ray=openTop?-V:refract(-V,N,.666);
   // Pass through the side and tilt the free surface with the slide.
   if(!openTop)p+=ray*(.0055/max(.44,-dot(ray,N)));
   vec3 up=normalize(vec3(0.,1.,surface.y));
   float air=max(0.,dot(up,p)-surface.x)/max(.0001,-dot(up,ray));
   float travel=span(p,ray);
   bool wet=air<travel&&surface.x>.0225;
   vec3 normal,hit;
   vec2 nearCube=cube(p,ray,normal,hit);
   bool frozen=iceCentre.y<.25&&nearCube.y>max(nearCube.x,0.)&&nearCube.x<min(air,travel);
   bool overIce=frozen;
   float gleam=0.;
   if(wet){
     p+=ray*air;
     if(air>0.){
       gleam=pow(1.-clamp(-dot(ray,up),0.,1.),4.);
       ray=refract(ray,up,.739);
     }else ray=refract(-V,N,.739);
     travel=span(p,ray);
     if(!frozen){
       nearCube=cube(p,ray,normal,hit);
       frozen=iceCentre.y<.25&&nearCube.y>max(nearCube.x,0.)&&nearCube.x<travel;
     }
   }
   vec3 back=p+travel*ray;
   float heel=1.-smoothstep(.018,.028,back.y);
   vec3 bounce=lights(vec3(ray.x,abs(ray.y),ray.z));
   float flutes=cos(18.*atan(back.x,back.z+.00001));
   float band=smoothstep(.68,1.,abs(flutes))*(1.-smoothstep(.024,.098,back.y))*smoothstep(.012,.033,length(back.xz));
   float caustic=exp(-abs(length(back.xz)-.064)*281.)*heel;
   vec3 amber=vec3(.148,.066,.014)+bounce*(.18+.34*band);
   amber+=vec3(.49,.211,.052)*(.186*heel+caustic+.29*band);
   if(frozen){
     vec3 R=reflect(-V,normal);
     float crack=abs(dot(hit,vec3(.74,.96,-.09))-.002*sin(93.*hit.z+17.*hit.x));
     float thread=exp(-crack*1510.)*smoothstep(.0,.032,hit.y+.014);
     vec3 x=iceAxes[1]*normal.y+ray;
     vec3 glint=lights(R)+.26*lights(normalize(x));
     float scatter=.5+.24*sin(51.*x.x+7.*x.y)*sin(26.*x.z);
     float rim=pow(max(0.,1.-abs(dot(normal,V))),3.);
     vec3 white=vec3(.147,.149,.144)*scatter+glint*(.138+.27*rim)+vec3(.21,.217,.222)*(rim+.49*thread);
     float through=clamp((nearCube.y-nearCube.x)*11.,.16,1.);
     amber=mix(amber,white,.52+.35*through);
     travel=overIce?0.:max(0.,nearCube.x);
   }
   // Path length controls how much of the blue light is absorbed.
   vec3 colour=amber;
   if(wet){
     colour*=exp(-travel*vec3(10.4,30.4,62.));
     colour+=vec3(.022,.005,.001);
     if(!frozen)colour+=lights(reflect(-V,up))*(.011+.38*gleam);
   }
   float rim=pow(1.-clamp(dot(N,V),0.,1.),4.);
   float opacity=wet||frozen?1.:.12+.19*heel;
   if(!openTop){
     float base=1.-smoothstep(.013,.022,point.y);
     float lip=smoothstep(.169,.175,point.y);
     float foot=exp(-abs(point.y-.017)*724.)+.52*exp(-abs(point.y-.005)*586.);
     float meniscus=exp(-abs(dot(up,point)-surface.x)*789.);
     float edge=max(lip,max(meniscus,.5*foot));
     vec3 reflection=lights(reflect(-V,N));
     vec3 glints=reflection*(.077+.8*rim+.36*edge+.083*abs(facet));
     colour=colour*(1.-.7*rim)*(1.-.33*edge)+glints;
     colour+=vec3(1.,.79,.44)*(.096*edge+.127*rim+.043*base*band);
     colour*=mix(1.,.098+.51*foot+.19*band,base);
     colour*=.47+.53*smoothstep(.001,.005,point.y);
     opacity=clamp(opacity+.71*rim+.41*edge+glints.r,0.,1.);
   }
   gl_FragColor=vec4(colour,opacity);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function tumbler(T,parent){
 const profile=[[0,.001],[.067,.001],[.072,.002],[.073,.004],[.073,.011],
   [.072,.018],[.077,.169],[.077,.173],[.076,.175],[.074,.175],[.072,.174],
   [.0715,.172],[.0705,.172],[0,.172]];
 const shape=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96);
 const surface=new T.Vector2(),iceCentre=new T.Vector3(),iceAxes=new T.Matrix3();
 const turn=new T.Euler(),matrix=new T.Matrix4();
 const vessel=new T.ShaderMaterial({
   uniforms:{surface:{value:surface},iceCentre:{value:iceCentre},iceAxes:{value:iceAxes}},
   transparent:true,depthWrite:false,
   vertexShader:`
     varying vec3 point,roomPoint,slope;
     void main(){
       point=position;slope=normal;
       roomPoint=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(roomPoint,1.);
     }`,
   fragmentShader:crystal
 });
 vessel.userData.finish='tumbler';
 const glass=new T.Mesh(shape,vessel);glass.renderOrder=2;parent.add(glass);
 return (amount,rock,melted)=>{
   surface.set(.022+.109*amount,.092*rock);
   iceCentre.set(.004,melted?1:.061+.043*amount+.006*rock,-.021*rock);
   turn.set(.197-.303*rock,.391+.224*amount,.129+.105*rock);
   iceAxes.setFromMatrix4(matrix.makeRotationFromEuler(turn))
 }
}
