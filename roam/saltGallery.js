// A barrel vault over the sea road. Chainage follows the banked centre line.
// The bake walks this same profile, up one wall and down the other.
import light from './galleryLight.json' with {type:'json'};

const steps=24,base=3.14,pi=Math.PI;
export function section(v,inset=0){
 if(v<0||v>steps){
   return [(v<0?-1:1)*(8.32-inset),base*(v<0?1+v*.25:1+(steps-v)*.25),v<0?1:-1,0]
 }
 const a=v*pi/steps;
 return [-(8.32-inset)*Math.cos(a),base+(5.25-inset)*Math.sin(a),Math.cos(a),-Math.sin(a)]
}
export function gallery({T,scene,road,prop,length,noise}){
 const start=length*.218,end=length*.302,span=(end-start)/14;
 const stone=new T.Color(0xe8d4a9),edge=new T.Color(0xc5c7ae),tile=new T.Color(0x138686);
 const positions=[],coords=[],colours=[],faces=[];
 const curve=[-4,-1.6,0,...Array.from({length:steps},(_,i)=>i+1),steps+1.6,steps+4];
 function corner(frame,s,v,d,c){
   const [x,y]=section(v,d),p=frame.v.clone().addScaledVector(frame.right,x).addScaledVector(frame.up,y);
   positions.push(p.x,p.y,p.z);coords.push(s-start,y,v);
   colours.push(c.r,c.g,c.b)
 }
 function strip(s0,s1,d0,d1,rib=false,skylight=false){
   // A cross section shares its bank and heading around the entire arch.
   const a=road(s0),b=road(s1);
   for(let i=1;i<curve.length;i++){
     const v=curve[i-1],w=curve[i];
     const wall=w<=-1.6||v>=steps+1.6;
     // Salt air comes through from both sides. The low parapet remains
     // behind the crash rail. Some ribs carry a glazed opening overhead.
     if(!rib&&!wall&&(v<4||w>19||skylight&&v>=5&&w<=10))continue;
     const c=rib?edge:wall?tile:stone,n=positions.length/3;
     corner(a,s0,v,d0,c);corner(a,s0,w,d0,c);
     corner(b,s1,v,d1,c);corner(b,s1,w,d1,c);
     faces.push(n,n+1,n+2,n+2,n+1,n+3)
   }
 }
 for(let i=0;i<=14;i++){
   const s=start+span*i,k=i===0||i===14?.66:.434;
   // The bearing is deeper where the arch meets the parapets.
   strip(s-k,s-k+.138,-.15,.28,true);
   strip(s-k+.138,s+k-.138,.28,.28,true);
   strip(s+k-.138,s+k,.28,-.15,true);
   if(i===14)break;
   const mid=s+span*.5,last=s+span-(i===13?.66:.434);
   const skylight=i%3!==2;
   strip(s+k,mid,0,0,false,skylight);strip(mid,last,0,0,false,skylight);
   for(const side of [-1,1]){
     prop(mid,side*8.32,1.912,.41,.17,span+1,0xe8d9b8);
     prop(mid,side*8.16,1.539,.17,.104,span+1,0xfeb035,true);
     prop(mid,side*8.43,2.24,.086,.097,span+.91,0x395156);
     prop(mid,side*8.43,2.65,.07,.07,span+.91,0x395156);
     if(i%2===0)prop(s,side*7.868,3.18,.19,1.67,.126,0xffe69e,true);
   }
   for(const v of [6.5,8.4,15.4]){
     const [x,y]=section(v,.066);
     if(skylight&&v<10){
       prop(mid,x,y,.106,.148,span+.37,0x485a64)
     }else{
       prop(mid,x,y-.11,.24,.29,span+.22,0x343c43);
       prop(mid,x,y-.273,.192,.082,5.14,0xffecc1,true)
     }
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setIndex(faces);
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 geometry.setAttribute('bay',new T.Float32BufferAttribute(coords,3));
 geometry.computeVertexNormals();
 const pixels=Uint8Array.from(atob(light.data),c=>c.charCodeAt(0));
 const volume=new T.DataTexture(pixels,light.width,light.height);
 volume.minFilter=volume.magFilter=T.LinearFilter;volume.needsUpdate=true;
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 material.bounce=volume;
 material.onBeforeCompile=s=>{
   s.uniforms.bounce={value:volume};s.uniforms.textureNoise={value:noise};
   s.uniforms.extent={value:end-start};
   s.vertexShader='attribute vec3 bay; varying vec3 local;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     local=bay;
   `);
   s.fragmentShader='uniform sampler2D bounce,textureNoise; uniform float extent; varying vec3 local;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float s=local.x,h=local.y;
     vec2 uv=vec2(s/extent,.4+.6*clamp((local.z+4.)/32.,.011,.989));
     vec4 b=texture2D(bounce,uv);
     vec2 st=vec2(s,h+local.z*.39);
     vec2 wear=texture2D(textureNoise,st*vec2(.5,.074)).rg;
     float speck=texture2D(textureNoise,st*2.03).g;
     float salt=smoothstep(.49,.66,wear.r+.16*speck);
     float joint=abs(fract(s*14./extent+.5)-.5);
     float dirt=.17*(1.-smoothstep(.06,.22,joint))+.08*salt;
     vec3 sky=reflectedLight.indirectDiffuse;
     vec3 scatter=diffuseColor.rgb*(b.rgb*b.rgb)*.86;
     outgoingLight=reflectedLight.directDiffuse+sky*.43+scatter;
     outgoingLight*=.86+.16*wear.y+.22*speck-dirt;
     if(h<1.89){
       vec2 grid=st*vec2(3.,4.);
       vec2 line=abs(fract(grid)-.5),w=min(fwidth(grid),vec2(.35));
       vec2 grout=1.-smoothstep(vec2(.016),.016+w,line);
       float variation=texture2D(textureNoise,floor(grid)*.147).r;
       outgoingLight*=.67+.73*variation;
       outgoingLight+=vec3(.081,.078,.069)*max(grout.x,grout.y)*(1.-smoothstep(.09,.29,max(w.x,w.y)));
       outgoingLight+=vec3(.079,.23,.29)*pow(1.-saturate(dot(normal,geometryViewDir)),3.);
       outgoingLight*=.47+.53*smoothstep(0.,1.48,h);
     }
     #include <opaque_fragment>
   `)
 };
 const shell=new T.Mesh(geometry,material);
 shell.castShadow=shell.receiveShadow=true;
 shell.name='Salt Gallery';scene.add(shell);
 // The floor alpha stores visibility of the sun. Sample across the
 // wheelbase to soften the transition in and out of a 40 cm rib shadow.
 function daylight(s,x){
   if(s<start||s>end)return 1;
   const row=Math.max(0,Math.min(31,Math.floor(16+x*2)));
   const i=(s-start)/span/14*light.width;
   const at=d=>pixels[4*(light.width*row+Math.max(0,Math.min(light.width-1,Math.floor(i+d))))+3];
   return (at(-2)+at(-1)+at(0)+at(1)+at(2))/(5*255)
 }
 return {tunnelStart:start,tunnelEnd:end,volume,daylightAt:daylight}
}
