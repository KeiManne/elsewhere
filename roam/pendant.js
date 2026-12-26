// Light the action with one small depth pass per venue. Fixtures, bottles
// on the shelves and furniture already cast their shadows in the room bake.
export function pendantLight(T,scene,at,target,colour,power,angle=.87,penumbra=.62){
 const lamp=new T.SpotLight(colour,power,2.8,angle,penumbra);
 lamp.position.set(...at);lamp.target.position.set(...target);
 lamp.castShadow=true;
 const s=lamp.shadow,side=scene.userData.touchAuto||scene.userData.lowPower?512:768;
 s.camera.near=.12;s.mapSize.set(side,side);
 s.bias=-.00032;s.normalBias=.0022;
 scene.userData.pendantShadow=s;
 scene.add(lamp,lamp.target)
}

// A lamp has width. Estimate the distance between the receiver and the
// casting object first, then soften the edge as the hand leaves the wood.
// Recover metres from the same 12 cm to 2.8 m cone in both rooms.
export const pendant=`
 #if NUM_SPOT_LIGHT_SHADOWS > 0
 #include <packing>
 uniform mat4 spotLightMatrix[NUM_SPOT_LIGHT_SHADOWS];
 uniform sampler2D spotShadowMap[NUM_SPOT_LIGHT_SHADOWS];
 float obstacle(vec2 uv){
   float depth=unpackRGBAToDepth(texture2D(spotShadowMap[0],uv));
   return .336/(2.8-2.68*depth);
 }
 float cover(vec3 p,vec3 n){
   vec4 clip=spotLightMatrix[0]*vec4(p+.0026*n,1.);
   vec2 uv=clip.xy/max(.001,clip.w);
   float cone=1.-smoothstep(.296,.49,length(uv-.5));
   if(cone==0.||clip.w<.12||clip.w>2.8)return 0.;
   float gap=0.,weight=0.;
   vec2 d=vec2(.0011,.0);
   for(int j=0;j<6;j++){
     float h=clip.w-obstacle(uv+d);
     gap+=max(h-.002,0.);
     weight+=step(.002,h);
     d=mat2(-.737,.675,-.675,-.737)*d*1.73;
   }
   float distance=gap/max(1.,weight);
   float blur=min(.027,.0016+.039*distance/max(.24,clip.w-distance));
   float blocked=0.;
   d=vec2(.16,.079);
   for(int j=0;j<14;j++){
     float dz=clip.w-obstacle(uv+blur*d);
     blocked+=smoothstep(.0002,.005,dz);
     d=mat2(-.737,.675,-.675,-.737)*d*1.142;
   }
   return blocked*cone/14.;
 }
 #else
 float cover(vec3 p,vec3 n){return 0.;}
 #endif
`;
