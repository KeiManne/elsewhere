// The room light is baked. Keep a small live depth view of the person
// nearest the lens so a hand, a fringe or a prop can interrupt the key.
// The rig stays in its scene and shares the same geometry and poses.
export function portraitShadow(T){
 const side=512,half=.58;
 const light=new T.OrthographicCamera(-half,half,half,-half,.06,1.94);
 const key=new T.Vector3(-.82,.61,.344).normalize(),eye=new T.Vector3(),centre=new T.Vector3();
 const stage=new T.Scene();
 stage.matrixWorldAutoUpdate=false;
 stage.overrideMaterial=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide});
 const depth=new T.DepthTexture(side,side,T.UnsignedIntType);
 depth.minFilter=depth.magFilter=T.LinearFilter;
 depth.compareFunction=T.LessEqualCompare;
 const target=new T.WebGLRenderTarget(side,side,{format:T.RedFormat,depthTexture:depth});
 const paneProjection={value:new T.Matrix4()},paneMask={value:0},paneDepth={value:depth};
 const uniforms={paneProjection,paneMask,paneDepth};
 function shadow(renderer,camera,members){
   let best=2.67,actor;
   for(const a of members){
     a.head.updateWorldMatrix(true,false);
     eye.set(0,.085,0).applyMatrix4(a.head.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
     if(eye.z>-.05)continue;
     const d=eye.length()+.69*Math.abs(eye.x);
     if(d<best){best=d;actor=a}
   }
   paneMask.value=1-T.MathUtils.smoothstep(best,1.72,2.67);
   if(!actor)return;
   actor.root.updateWorldMatrix(true,true);
   centre.set(0,-.079,-.003).applyMatrix4(actor.head.matrixWorld);
   light.position.copy(centre).add(key);light.lookAt(centre);light.updateMatrixWorld();
   paneProjection.value.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse);
   const active=renderer.getRenderTarget();
   stage.children[0]=actor.root;
   try{
     renderer.setRenderTarget(target);renderer.render(stage,light)
   }finally{renderer.setRenderTarget(active);stage.children.length=0}
 }
 function dispose(){stage.overrideMaterial.dispose();target.dispose()}
 return {uniforms,shadow,prepare:renderer=>renderer.initRenderTarget(target),dispose}
}

export const shadowVertex=`
 uniform mat4 paneProjection;
 varying vec3 underWindow;
`;
export const shadowFragment=`
 uniform highp sampler2DShadow paneDepth;
 uniform float paneMask;
 varying vec3 underWindow;
 float contact(){
   float edge=max(max(abs(underWindow.x),abs(underWindow.y)),abs(underWindow.z));
   if(paneMask<=0.||edge>=1.)return 0.;
   vec3 p=underWindow*.5+.5;
   float light=0.;
   // A tighter contact under the fingers and a penumbra at the far edge.
   for(int i=0;i<8;i++){
     float a=float(i)*2.39996,r=sqrt(float(i)+.3);
     vec2 delta=vec2(cos(a),sin(a))*r*.00213;
     light+=texture(paneDepth,vec3(p.xy+delta,p.z-.00054-.00046*r));
   }
   return (1.-light*.125)*paneMask*(1.-smoothstep(.73,1.,edge));
 }
`;
