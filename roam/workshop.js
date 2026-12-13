// The slab and steel use one repeating field. All coordinates are measured
// in the bay, so a sliding shutter moves its weathering with it.
export function finishes(T,root){
 let seed=87;
 const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
 const data=Uint8Array.from({length:128*128},()=>Math.floor(rand()*256));
 const wear=new T.DataTexture(data,128,128,T.RedFormat);
 wear.wrapS=wear.wrapT=T.RepeatWrapping;wear.generateMipmaps=true;
 wear.minFilter=T.LinearMipmapLinearFilter;wear.magFilter=T.LinearFilter;wear.needsUpdate=true;
 const metal=new T.MeshStandardMaterial({roughness:.49,metalness:.18});
 const slab=new T.MeshStandardMaterial({roughness:.67,color:0x9c9084});
 const lift={value:0};
 root.updateMatrixWorld();
 const worldToBay=root.matrixWorld.clone().invert();
 for(const mat of [metal,slab]){
   // Keep the custom uniforms on the material for disposal on district changes.
   mat.uniforms={wear:{value:wear},worldToBay:{value:worldToBay},lift};
   const floor=mat===slab;
   mat.customProgramCacheKey=()=>floor?'serviceSlab':'serviceSteel';
   mat.onBeforeCompile=s=>{
     Object.assign(s.uniforms,mat.uniforms);
     s.vertexShader='varying vec3 room,part;uniform mat4 worldToBay;\n'+s.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       vec4 localPt=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         localPt=instanceMatrix*localPt;
       #endif
       room=(worldToBay*modelMatrix*localPt).xyz;
       part=localPt.xyz;`);
     s.fragmentShader=`
       varying vec3 room,part;
       uniform sampler2D wear;
       uniform mat4 worldToBay;
       uniform float lift;
       float noiseAt(vec2 q){return texture2D(wear,q/128.).r;}
       float strip(float d,float r){return 1.-smoothstep(.0,r,abs(d));}
     `+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       ${floor?concrete:enamel}
     `).replace('#include <opaque_fragment>',`
       // Sun enters from the shutter side. A warm pool of work light falls
       // across the tool wall and drops off under the counter.
       float sideLight=smoothstep(-2.8,2.7,room.x);
       float doorway=smoothstep(.2,3.8,-room.z)*lift;
       float spill=exp(-.83*abs(room.x+2.34)-.38*abs(room.z-.36));
       float work=spill*smoothstep(.8,1.5,room.y)*(1.-smoothstep(2.,2.58,room.y));
       float fringe=.08*sideLight+.32*doorway+.072*smoothstep(1.,3.8,room.z);
       outgoingLight+=diffuseColor.rgb*(vec3(1.,.54,.29)*(fringe+.22*spill)+vec3(1.,.81,.51)*work*1.36);
       ${floor?floorLight:steelLight}
       #include <opaque_fragment>
     `)
   }
 }
 const floor=new T.Mesh(new T.PlaneGeometry(5.23,7.36),slab);
 floor.rotation.x=-Math.PI/2;floor.position.y=.024;floor.receiveShadow=true;
 root.add(floor);
 return {metal,lift}
}

const concrete=`
 vec2 p=room.xz;
 float fine=noiseAt(p*147.),grit=noiseAt(p*57.);
 float patches=.52*noiseAt(p*1.52)+.33*noiseAt(p*5.)+.15*noiseAt(p*13.);
 float marks=noiseAt(p*4.+.46*grit);
 vec2 r=vec2(abs(p.x),p.y);
 float lane=strip(r.x-.799+patches*.08,.277);
 float track=lane*(.61+.39*noiseAt(p*vec2(78.,3.)));
 float drip=length((p-vec2(.23,-1.4))*vec2(1.06,1.73))-.79*patches;
 float oil=(1.-smoothstep(.03,.15,drip))*.65+smoothstep(.69,.86,patches)*.47;
 vec2 joint=abs(fract(p*vec2(.385,.542))-.5);
 float seam=1.-smoothstep(.001,.006+min(.08,fwidth(p.y)*.22),min(joint.x,joint.y));
 float caution=step(1.71,r.x)*step(r.x,2.47)*step(.71,fract(.78*p.y-r.x*.45));
 float paint=max(caution,.9*(1.-smoothstep(.035,.049,abs(r.x-1.6))));
 paint*=smoothstep(.13,.51,marks*.36+grit*.35+patches*.29);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85,.52,.17),paint);
 diffuseColor.rgb*=(.48+.44*patches+.25*fine+.23*grit)*(1.-.39*seam-.25*track-.53*oil);
`;
const floorLight=`
 float edgeShade=1.-smoothstep(.01,.31,abs(r.x-2.5));
 float post=1.-smoothstep(.1,.51,length(vec2(r.x-2.5,mod(p.y+1.77,3.54)-1.77)));
 float bench=(1.-smoothstep(-2.06,-1.4,p.x))*(1.-smoothstep(1.18,1.53,abs(p.y-.44)));
 float doorShade=(1.-lift)*strip(p.y+3.48,.6);
 float occlusion=1.-max(max(.84*post,.48*edgeShade),max(.79*bench,.57*doorShade));
 vec3 eye=(worldToBay*vec4(cameraPosition,1.)).xyz;
 vec3 ray=room-eye;
 vec2 hit=p+ray.xz*3.5/max(.01,eye.y);
 hit.y+=.46*(patches-.5)+.31*(grit-.5);
 float light=strip(abs(hit.y)-2.68,.67)+strip(hit.y,.67);
 float reflection=(.013+.068*oil+.026*track)*(.38+grit);
 outgoingLight+=vec3(1.,.79,.54)*light*(1.-smoothstep(1.5,2.26,abs(hit.x)))*reflection;
 outgoingLight*=occlusion;
`;
const enamel=`
 vec2 surface=part.xy+part.z*vec2(.89,.17);
 float flakes=noiseAt(surface*99.);
 float stain=noiseAt(surface*vec2(13.,1.24));
 float speckle=noiseAt(surface*vec2(39.,4.35));
 float salt=smoothstep(.6,.86,flakes*.45+stain*.42+speckle*.13);
 diffuseColor.rgb*=.69+.23*flakes+.16*stain+.1*speckle;
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.224,.098,.045),salt*.26);
`;
const steelLight=`
 float grime=smoothstep(.04,.34,room.y);
 float ceiling=1.-smoothstep(3.16,3.74,room.y)*(1.-smoothstep(2.02,2.64,abs(room.x)))*.31;
 outgoingLight*=ceiling*(.48+.52*grime);
`;

// A single baked sign face is reused on both ends of the workshop.
export function plates(T,root){
 const plates=new Map();
 return function plate(x,y,z,w,h,title,bg,fg,yaw=0){
   let panel=plates.get(title);
   if(!panel){
     const canvas=document.createElement('canvas');
     canvas.width=1024;canvas.height=Math.round(1024*h/w);
     const ctx=canvas.getContext('2d'),b=canvas.height;
     ctx.fillStyle=bg;ctx.fillRect(0,0,1024,b);
     ctx.strokeStyle=fg;ctx.lineWidth=3;ctx.strokeRect(8,8,1008,b-16);
     ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';
     if(title==='Lucky’s Garage'){
       ctx.font='italic bold 116px Georgia';ctx.fillText('Lucky’s',288,b*.505,444);
       ctx.fillRect(556,b*.21,393,3);ctx.fillRect(556,b*.79,393,3);
       ctx.font='900 77px Arial';ctx.fillText('G A R A G E',754,b*.535,386)
     }else{
       ctx.font='bold '+Math.floor(.68*b)+'px Arial';
       ctx.fillText(title,512,b*.535,918)
     }
     for(const x of [21,997])for(const y of [20,b-26]){
       ctx.fillStyle='#120e0d';ctx.fillRect(x,y,7,7);
       ctx.fillStyle='#e3d9c4';ctx.fillRect(x,y,7,3)
     }
     // Pinholes and light runs break up the paint without blurring the type.
     for(let i=0;i<3500;i++){
       ctx.fillStyle=i%3?'#0b0a121c':'#ffd3ae1a';
       ctx.fillRect(i*223.73%1024,i*i*.061%b,2,i%43===0?13:2)
     }
     const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
     panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.48,emissive:0xffcf98,emissiveMap:map,emissiveIntensity:.29}));
     plates.set(title,panel)
   }else panel=panel.clone();
   panel.position.set(x,y,z);panel.rotation.set(0,yaw,0);panel.receiveShadow=true;root.add(panel);
   return panel
 }
}
