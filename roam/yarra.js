import {north,south} from './riverWalk.js';
import {sunlight} from './yarraLight.js';
const {max,min}=Math;
// The Yarra reflects the actual train, boats, pedestrians and sky. The
// last reflection keeps its own projection while the player moves. Only
// the low-res second view runs at 24 Hz. Ripples run at display rate.
export function river(T,scene,shared){
 const {time}=shared;
 const buffer=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
 const clip=new T.Plane(),q=new T.Vector4(),matrix=new T.Matrix4();
 const eye=new T.PerspectiveCamera(),forward=new T.Vector3(),last=new T.Vector3();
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
      float train=smoothstep(-5.,4.,astern)*(1.-smoothstep(6.,65.,astern));
      float wash=exp(-abs(crest)*.437)*train;
      float boat=sin(crest*5.-t*2.36+sw*1.5)*wash;
      vec2 wave=vec2((rill-sw)*.083,(sw-.5)*.11+(tide-.5)*.147+(chop-.5)*.073+boat*.094);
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
      float glitter=pow(max(.0,dot(ray,sun)),210.);
      float star=pow(max(.0,dot(ray,sun)),1666.);
      vec3 colour=mix(bed*(.41+.59*under),reflection*.83,fresnel);
      colour+=vec3(1.,.773,.429)*(glitter*.897+star*10.)*under*clears(p);
      colour=mix(colour,vec3(.759,.803,.755),.58*smoothstep(.42,.94,wash*(.73+tide*.3+chop*.37)));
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
   const at=cam.position,low=scene.userData.lowPower;
   if(at.z< -129||at.z>120||at.y<.035){surface.visible=false;reflecting.value=0;return}
   surface.visible=true;
   const period=low?1/12:1/24;
   if(reflecting.value&&time.value<due-.0001&&last.distanceToSquared(at)<.92)return;
   const old=renderer.getRenderTarget(),update=renderer.shadowMap.autoUpdate;
   try{
     surface.visible=false;renderer.shadowMap.autoUpdate=false;
     const {width,height}=renderer.domElement;
     const scale=min(low?.274:.498,(low?356:698)/max(width,height));
     buffer.setSize(max(2,Math.round(width*scale)),max(2,Math.round(height*scale)));
     eye.position.copy(at);eye.position.y*=-1;
     cam.getWorldDirection(forward);forward.y*=-1;
     eye.up.set(0,1,0).applyQuaternion(cam.quaternion);eye.up.y*=-1;
     eye.lookAt(forward.add(eye.position));eye.updateMatrixWorld();
     eye.near=cam.near;eye.far=cam.far;
     eye.projectionMatrix.copy(cam.projectionMatrix);
     const m=eye.projectionMatrix.elements;m[0]*=.896;m[5]*=.896;
     // Reject everything below the waterline, even at grazing angles.
     clip.setComponents(0,1,0,-.012).applyMatrix4(eye.matrixWorldInverse);
     const u=clip.normal;
     q.set((Math.sign(u.x)+m[8])/m[0],(Math.sign(u.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
     const dot=u.x*q.x+u.y*q.y+u.z*q.z+clip.constant*q.w;
     if(dot<.001){reflecting.value=0;return}
     const k=2/dot;
     m[2]=u.x*k;m[6]=u.y*k;m[10]=u.z*k+1;m[14]=clip.constant*k;
     eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
     matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
     renderer.setRenderTarget(buffer);renderer.render(scene,eye);
     due=(Math.abs(due-time.value)<period*.91?due:time.value)+period;last.copy(at);reflecting.value=1
   }finally{
     surface.visible=true;renderer.shadowMap.autoUpdate=update;renderer.setRenderTarget(old)
   }
 }
 return {draw,wake:wake.value,dispose:()=>buffer.dispose()}
}
