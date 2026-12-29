import {reflectPlane} from './reflectPlane.js';
import {north,south} from './riverWalk.js';
import {sunlight} from './yarraLight.js';
const {max,min}=Math;
// The Yarra reflects the actual train, boats, pedestrians and sky. The
// last reflection keeps its own projection while the player moves. Only
// the low-res second view runs at 24 Hz. Ripples run at display rate.
export function river(T,scene,shared){
 const {time}=shared;
 const compact=scene.userData.touchAuto||scene.userData.lowPower;
 const buffer=new T.WebGLRenderTarget(1,1,compact?{format:T.RGBFormat,type:T.HalfFloatType,internalFormat:'R11F_G11F_B10F'}:{type:T.HalfFloatType});
 const reflection=reflectPlane(T),{eye,matrix}=reflection,last=new T.Vector3();
 const reflecting={value:0},wake={value:new T.Vector3(1e4,0,0)};
 const material=new T.ShaderMaterial({
   uniforms:{...shared,current:{value:buffer.texture},mirror:{value:matrix},reflecting,wake},
   vertexShader:`
    varying vec3 p;
    void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:sunlight+`
    uniform sampler2D current;
    uniform mat4 mirror;
    uniform vec3 wake;
    uniform float reflecting,time;
    varying vec3 p;
    float hash(vec2 q){
      vec3 h=fract(q.xyx*vec3(.113,.107,.103));
      h+=dot(h,h.yzx+33.33);
      return fract((h.x+h.z)*h.y);
    }
    float wind(vec2 uv){
      vec2 a=floor(uv),g=fract(uv);g=g*g*(3.-2.*g);
      return mix(mix(hash(a),hash(a+vec2(1,0)),g.x),mix(hash(a+vec2(0,1)),hash(a+1.),g.x),g.y);
    }
    void main(){
      vec3 v=p-cameraPosition,d=normalize(v);
      float dist=length(v);
      vec2 coord=vec2(p.x+.21*p.z,p.z-.21*p.x);
      float t=time;
      float sw=wind(coord*vec2(.43,.84)+t*vec2(.53,.19));
      float rill=wind(coord*vec2(1.04,3.1)-t*vec2(.21,1.87));
      float tide=wind(coord*vec2(1.13,6.4)+t*vec2(.81,1.94));
      float micro=1.-smoothstep(.18,1.5,fwidth(coord.y)*2.4);
      float chop=mix(.5,wind(coord*vec2(3.2,18.)-t*vec2(.25,3.8)),micro);
      float astern=dot(p.xz-wake.xy,vec2(-.978,-.207))*wake.z;
      float across=abs(dot(p.xz-wake.xy,vec2(-.207,.978)));
      float crest=across-1.71-max(0.,astern)*.33;
      float innerCrest=across-.84-max(0.,astern)*.17;
      float train=smoothstep(-5.,4.,astern)*(1.-smoothstep(6.,68.,astern));
      float wash=exp(-abs(crest)*.437)*train;
      float innerWash=exp(-abs(innerCrest)*.64)*train*.58;
      float prop=exp(-across*across*.58)*smoothstep(-1.5,3.5,astern)*(1.-smoothstep(6.,36.,astern));
      float bow=exp(-((astern+13.2)*(astern+13.2)*.09+across*across*.36))*.34;
      float boat=(sin(crest*5.-t*2.36+sw*1.5)*wash+sin(innerCrest*7.4-t*3.1+rill)*innerWash*.65+sin(astern*2.4-t*4.1)*prop*.28);
      vec2 wave=vec2((rill-sw)*.083+boat*.042,(sw-.5)*.11+(tide-.5)*.147+(chop-.5)*.073+boat*.098+bow*.05);
      vec3 N=normalize(vec3(wave.x,1.,wave.y));
      vec3 ray=reflect(d,N);
      float fresnel=.057+.83*pow(1.-clamp(-dot(d,N),0.,1.),3.);
      vec3 reflection=air(ray)*.61;
      if(reflecting>.5){
        vec4 s=mirror*vec4(p,1.);
        vec2 uv=s.xy*.5/s.w+.5+wave*vec2(.108,.547);
        vec2 offset=.011*vec2(wave.x,-wave.y);
        vec3 a=texture2D(current,uv).rgb;
        vec3 b=texture2D(current,uv+offset).rgb;
        vec3 c=texture2D(current,uv-offset).rgb;
        float border=max(abs(uv.x-.5),abs(uv.y-.5));
        reflection=mix((a+b+c)/3.,reflection,smoothstep(.464,.524,border));
      }
      float deep=wind(coord*.062+vec2(t*.041,.0));
      float under=smoothstep(15.,21.,abs(p.x-6.));
      vec3 bed=mix(vec3(.029,.081,.069),vec3(.048,.112,.089),deep);
      vec3 sun=normalize(west);
      float sunDot=max(.0,dot(ray,sun));
      float glitter=pow(sunDot,210.);
      float star=pow(sunDot,1666.);
      float glintSweep=pow(sunDot,52.)*smoothstep(.54,.92,chop*.6+rill*.4+wash*.42)*(.28+.72*fresnel);
      vec3 colour=mix(bed*(.41+.59*under),reflection*.83,fresnel);
      colour+=vec3(1.,.773,.429)*(glitter*.92+star*10.4+glintSweep*.34)*under*clears(p);
      float foam=max(wash*(.73+tide*.3+chop*.37),max(innerWash*.72,prop*(.64+chop*.35)+bow));
      colour=mix(colour,vec3(.759,.803,.755),.58*smoothstep(.40,.92,foam));
      gl_FragColor=vec4(mist(colour,v),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 });
 const geo=new T.BufferGeometry(),pts=[],tri=[];
 for(const x of [-720,-174,-109,-34,0,620]){
   const i=pts.length/3;
   pts.push(x,0,north(x)-1,x,0,south(x)+1);
   if(i)tri.push(i-2,i-1,i,i,i-1,i+1)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(tri);
 const surface=new T.Mesh(geo,material);scene.add(surface);
 let due=-1;
 function draw(renderer,cam){
   const at=cam.position,low=scene.userData.lowPower,touch=scene.userData.touchAuto;
   if(at.z< -129||at.z>120||at.y<.035){surface.visible=false;reflecting.value=0;return}
   surface.visible=true;
   if(low){reflecting.value=0;return}
   const rScale=max(.25,scene.userData.perf?.reflectionScale??1);
   const period=(touch?1/15:1/24)/rScale;
   if(reflecting.value&&scene.userData.shadowUpdated&&(touch||low))return;
   if(reflecting.value&&time.value<due-.0001&&last.distanceToSquared(at)<(touch?2.25:.92))return;
   const old=renderer.getRenderTarget(),update=renderer.shadowMap.autoUpdate;
   try{
     surface.visible=false;renderer.shadowMap.autoUpdate=false;
     const {width,height}=renderer.domElement;
     const scale=min(touch?.34:.498,(touch?420:698)/max(width,height));
     buffer.setSize(max(2,Math.round(width*scale)),max(2,Math.round(height*scale)));
     if(!reflection.set(cam)){reflecting.value=0;return}
     renderer.setRenderTarget(buffer);renderer.render(scene,eye);
     due=(Math.abs(due-time.value)<period*.91?due:time.value)+period;last.copy(at);reflecting.value=1
   }finally{
     surface.visible=true;renderer.shadowMap.autoUpdate=update;renderer.setRenderTarget(old)
   }
 }
 return {draw,wake:wake.value,dispose:()=>buffer.dispose()}
}
