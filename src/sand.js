// The walk and the rendering use the same dune crests.
const {sin,cos,abs,sqrt}=Math;
export function height(x,z){
  const s=.10*z+.039*x+.84*sin(.084*x-.015*z)+.13*sin(.25*x+.024*z);
  const a=cos(s-.16)+.23*cos(2*s+.48)+.08*cos(3*s+.8);
  const crest=Math.abs(.87*sin(x*.116-.046*z-.58+.44*cos(z*.108))+.13*sin(z*.076+x*.24));
  const drift=2.6*a+1.25*sin(z*.169+x*.044+.6*sin(x*.14))-2.8*Math.sqrt(crest*crest+.014);
  return drift+1.5*sin(.041*x+.067*z)+.45*sin(.203*x+.076*z)+.09*cos(.6*x+.24*z);
}
export function noiseMap(T,rand){
  const layers=noiseLayers(T,rand);
  let step;
  do step=layers.next(); while(!step.done);
  return step.value
}

// Flight can prepare the exact same field an octave at a time.
export function* noiseLayers(T,rand){
  const n=512, data=new Uint8Array(n*n*4);
  // Every octave is periodic and every cell width is a power of two.
  // Reuse the interpolation weights across rows without consuming a
  // different sequence of random values (the next draw places scenery).
  const blend=new Float64Array(n),amplitudes=[113,63,38,21,12,6];
  for(let k=0;k<6;k++){
    if(k)yield;
    const w=8<<k,shift=6-k,step=1<<shift,values=new Float64Array(w*w);
    for(let i=0;i<values.length;i++)values[i]=rand();
    for(let i=0;i<n;i++){
      const a=(i&(step-1))/step;blend[i]=a*a*(3-2*a)
    }
    for(let y=0;y<n;y++){
      const j=y>>shift,row=j*w,next=((j+1)&(w-1))*w,b=blend[y];
      for(let x=0,o=y*n*4;x<n;x++,o+=4){
        const i=x>>shift,r=(i+1)&(w-1),a=blend[x];
        const f=(values[row+i]*(1-a)+values[row+r]*a)*(1-b)+(values[next+i]*(1-a)+values[next+r]*a)*b;
        data[o]+=f*amplitudes[k];
        if(k===2)data[o+1]=f*255;
        if(k===0){data[o+2]=rand()*255;data[o+3]=255}
      }
    }
  }
  const map=new T.DataTexture(data,n,n,T.RGBAFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipMapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}
export function desertFloor(T,scene,noise) {
 const geom=new T.PlaneGeometry(1,1,370,370);
 geom.rotateX(-Math.PI/2);
 const pos=geom.attributes.position;
 const warp=v=>v*147+Math.sign(v)*190*(2*abs(v))**5;
 for(let i=0;i<pos.count;i++){
   const x=warp(pos.getX(i)),z=warp(pos.getZ(i))-21;
   pos.setXYZ(i,x,height(x,z),z);
 }
 geom.computeVertexNormals();
 const mat=new T.ShaderMaterial({
   lights:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.lights,{map:{value:noise},hero:{value:new T.Vector3()}}]),
   vertexShader:`
    #include <common>
    #include <shadowmap_pars_vertex>
    varying vec3 vPoint,vN;
    void main(){
      vec3 transformedNormal=normalMatrix*normal;
      vec4 worldPosition=modelMatrix*vec4(position,1.);
      vPoint=worldPosition.xyz;vN=normal;
      #include <shadowmap_vertex>
      gl_Position=projectionMatrix*viewMatrix*worldPosition;
    }`,
   fragmentShader:`
    #include <common>
    #include <packing>
    #include <shadowmap_pars_fragment>
    uniform bool receiveShadow;
    #include <shadowmask_pars_fragment>
    uniform sampler2D map;
    uniform vec3 hero;
    varying vec3 vPoint,vN;
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec3 toPoint=vPoint-cameraPosition;
      float dist=length(toPoint);
      vec2 p=vPoint.xz;
      vec3 sun=normalize(vec3(-.57,.177,-1.));
      vec3 a=texture2D(map,p*.012).rgb;
      vec3 b=texture2D(map,p*.07).rgb;
      vec3 grain=texture2D(map,p*.66).rgb;
      float field=p.y*.93+p.x*.31+1.67*a.r+.14*b.r+.25*sin(p.x*1.5+p.y*.49);
      float d=field*34.+sin(field*9.5+a.r*3.);
      float ripples=(sin(d)*.56+.21*cos(2.*d)+.23*sin(d+b.g*3.))*(1.-smoothstep(.22,2.65,fwidth(d)));
      float gloss=pow(clamp(dot(normalize(toPoint),sun),0.,1.),9.);
      vec3 N=normalize(vN);
      float irradiance=dot(N,sun);
      float shade=getShadowMask();
      float lift=clamp((irradiance+.07)*1.89,0.,1.);
      float warmth=smoothstep(-.27,.22,irradiance);
      vec3 cold=mix(vec3(.185,.091,.105),vec3(.57,.225,.119),warmth*.82);
      vec3 sand=mix(cold,vec3(1.,.553,.226),shade*pow(lift,.65));
      sand+=vec3(.22,.25,.13)*gloss*shade*pow(lift,.44);
      sand+=vec3(.14,.103,.068)*ripples*(.3+.84*warmth);
      sand+=vec3(.175,.116,.079)*((a.r-.5)*1.65+(b.r-.5)*.57+(grain.g-.5)*.43+(b.b-.5)*.51);
      sand*=1.-.44*exp(-length((p-hero.xz)*vec2(2.45,1.8)));
      float dust=1.-exp(-max(0.,dist-6.)*.012);
      vec3 fog=mix(vec3(.725,.414,.275),vec3(1.,.654,.353),gloss);
      sand=mix(sand,fog,dust*.89);
      sand+=vec3(.08,.044,.022)*gloss;
      gl_FragColor=vec4(sand+(hash(gl_FragCoord.xy)-.5)*.039,1.);
    }`
 });
 const field=new T.Mesh(geom,mat);field.receiveShadow=true;scene.add(field);
 return mat.uniforms.hero.value;
}
