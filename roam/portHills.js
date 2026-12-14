import {border,height} from './terrain.js';

// The opposite shore sits beyond the playable end of Ocean Drive. Each
// ridge is real geometry, so the hills separate as you go round the pier.
export function headland(T,scene){
 let seed=139;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const blocks=[],frame=new T.Object3D(),col=new T.Color();
 function block(x,z,y,w,d,h,tone,angle=0){
   frame.position.set(x,y+h*.5,z);frame.scale.set(w,h,d);frame.rotation.y=angle;
   frame.updateMatrix();blocks.push([frame.matrix.clone(),tone])
 }
 // A stepped granite hotel, a glass office building with a chamfered
 // crown, and the old harbour clock tower give the road three landmarks.
 const granite=0x755e52,glass=0x2c3f4a,concrete=0xab9888,iron=0x2c2d39;
 function tower(x,z,w,d,y,steps,tone,angle=0){
   let size=1;
   for(const [height,taper] of steps){
     block(x,z,y,w*size,d*size,height,tone,angle);
     block(x,z,y+height-.29,w*size+.25,d*size+.25,.34,iron,angle);
     y+=height;size*=taper
   }
   block(x,z,y,w*size*.8,d*size*.72,1.6,iron,angle);
   for(let s=-1;s<=1;s+=2)block(x+s*w*size*.3,z,y,.17,.17,2.3+random()*3,iron)
 }
 tower(-16,-222,18,14,8,[[46,.83],[9,.84],[8,.75]],glass,-.25);
 for(let i=-3;i<=3;i++)block(-16+i*1.39,-221.95,70,.22,.31,2.3,concrete);
 tower(-3.5,-204,10,11,4,[[35,.78],[4,.6]],granite,.16);
 tower(10,-181,11,15,1,[[43,.72],[6,.66],[4,.47],[5,.48]],0x736a66,.24);
 block(10,-181,56,.64,.89,10,iron);
 for(const sign of [-1,1]){
   block(10+sign*4.4,-175,12,1.11,3.3,33,concrete);
   block(-16+sign*6.3,-215,9,.84,3.21,43,concrete)
 }
 tower(26,-192,12,15,0,[[36,.84],[4,.55]],0x514c4a,-.175);
 tower(-32,-173,9,10,1,[[25,.81],[6,.65]],granite,.1);
 tower(-52,-216,13,15,3,[[26,.79],[6,.88]],0x484850,-.17);
 tower(57,-252,24,19,8,[[59,.78],[13,.86]],glass,.29);
 tower(46,-196,11,11,2,[[47,.68],[7,.49]],0x453f46);
 // Warehouse roofs step down to the waterfront in front of the hills.
 for(let j=0;j<3;j++)for(let i=-9;i<=16;i++){
   const x=i*8.85+random()*4,z=-116-j*21-random()*9;
   const h=3+random()*6+j*2.4;
   block(x,z,.2,4+random()*4,6+random()*3,h,[granite,concrete,glass][(i+9)%3]);
   block(x,z,h,3,4,1.4,iron);
   if(random()>.5)block(x,z,h,.14,.14,2+random()*4,iron)
 }
 // Retaining wall along the opposite quay. The coping sits above the water.
 block(26,-142,-1.36,234,65,2.29,granite);
 block(26,-109.65,.92,234,1.24,.32,concrete);
 for(let i=-9;i<16;i++){
   const x=i*9;
   block(x,-109.21,-.18,.87,.92,1.57,iron);
   block(x,-109.21,1.38,.89,.95,.11,concrete)
 }
 // Concrete spans and tapered piers of the coast highway.
 for(let i=-23;i<=12;i++){
   const x=i*13,z=-103;
   block(x,z,4.7,13.08,5.1,.52,0x79736b);
   block(x,z,4.31,13,4.72,.42,iron);
   block(x,z,-1.2,1.32,2.79,5.56,0x6a584d);
   block(x,z,-.41,2.51,4.01,1.02,0x443735);
   block(x,z,.58,2.53,4.04,.139,concrete);
   block(x,z,3.72,3.01,3.67,.66,granite);
   block(x,z+2.39,5.23,13,.17,.52,concrete);
   block(x,z+2.22,5.7,.084,.1,2.67,iron);
   block(x,z+2.22,8.35,.99,.1,.076,iron);
 }
 // Each block's scale and orientation stay in the instance. Use derivatives
 // for the narrow mullions to keep them from flickering between frames.
 const buildings=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({
   vertexShader:`
     varying vec3 surface,paint,side;
     varying vec2 metres;
     varying float height;
     void main(){
       surface=(instanceMatrix*vec4(position,1.)).xyz;
       paint=instanceColor;
       side=normalize(mat3(instanceMatrix)*normal);
       height=length(instanceMatrix[1].xyz);
       metres=vec2(normal.x==0.?position.x*length(instanceMatrix[0].xyz):position.z*length(instanceMatrix[2].xyz),surface.y);
       gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);
     }`,
   fragmentShader:`
     varying vec3 surface,paint,side;
     varying vec2 metres;
     varying float height;
     float pick(vec2 p){
       vec3 q=fract(vec3(p.xyx)*vec3(.113,.131,.097));
       q+=dot(q,q.yzx+19.1);
       return fract((q.x+q.y)*q.z);
     }
     void main(){
       vec3 ray=normalize(surface-cameraPosition);
       const vec3 sun=vec3(-.21,.205,-1.);
       float rim=max(0.,dot(side,normalize(sun)));
       vec3 material=paint*(vec3(.38,.5,.7)+vec3(4.1,2.43,1.16)*rim);
       if(height>3. && surface.z< -110. && abs(side.y)<.1){
         vec2 grid=metres*vec2(.96,.498);
         vec2 edge=abs(fract(grid)-.5);
         vec2 aa=min(vec2(.4),fwidth(grid)*.47);
         vec2 bars=smoothstep(vec2(.439,.32)-aa,vec2(.46,.45)+aa,edge);
         float lit=pick(floor(grid)),blind=pick(vec2(44.,floor(grid.y)));
         vec3 windows=mix(vec3(.017,.033,.046),vec3(.083,.143,.18),.45*blind+.18*lit+.33*max(0.,side.x));
         windows+=vec3(1.5,.91,.42)*step(.958,lit)*step(.5,blind);
         material=mix(material,windows,(1.-max(bars.x,bars.y))*.79);
         float gleam=max(0.,dot(reflect(ray,side),normalize(sun)));
         material+=vec3(2.1,1.2,.57)*pow(gleam,71.);
       }
       float range=length(cameraPosition-surface);
       float sky=1.-exp(-range*.0049*exp(-.015*surface.y));
       float halo=exp(-length(ray-normalize(sun))*4.5);
       vec3 haze=mix(vec3(.645,.472,.382),vec3(.34,.341,.39),smoothstep(5.,70.,surface.y));
       haze+=vec3(.73,.43,.205)*halo;
       gl_FragColor=vec4(mix(material,haze,sky),1.);
       #include <colorspace_fragment>
     }`
 }),blocks.length);
 blocks.forEach(([m,c],i)=>{buildings.setMatrixAt(i,m);buildings.setColorAt(i,col.setHex(c))});scene.add(buildings);
 const verts=[],tones=[],idx=[];
 for(let k=0;k<3;k++){
   const z=-139-41*k;
   let previous;
   for(let i=-135;i<=155;i++){
     const x=i*1.4;
     const crest=11+k*6+Math.sin(x*.036+k)*5+Math.cos(x*.086+3*k)*2.1+Math.sin(x*.22)*.74+random()*.78;
     const size=verts.length/3;
     for(let r=0;r<=6;r++){
       const t=r/6,jag=random();
       verts.push(x,crest*(1-t)+t*(jag*3-3),z+t*19+4*Math.sin(.122*x)+3*jag);
       const shade=.82+.09*jag+.05*k+.09*t;
       tones.push((.27+k*.046)*shade,(.228+k*.032)*shade,(.218+k*.033)*shade);
       if(i> -135&&r){const a=size+r,b=previous+r;idx.push(b-1,a-1,a,b-1,a,b)}
     }
     previous=size;
     if(i%2===0)blockTree(x,crest,z+4*Math.sin(.122*x)+1.5)
   }
 }
 function blockTree(x,h,z){
   const a=verts.length/3,w=.26+random()*.92;
   verts.push(x-w,h-1,z,x,h+.35+1.6*w,z,x+w,h-1,z);
   for(let i=0;i<3;i++)tones.push(.187,.169,.146);
   idx.push(a,a+1,a+2)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(tones,3));g.setIndex(idx);
 scene.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}

// Through South Gate the actual road crosses onto the desert height field.
// Reuse that field for the view back out from town. The dunes scene already
// owns this terrain when it draws the town from the other side of the pass.
export function southPass(T,scene){
 const g=new T.PlaneGeometry(1,1,114,106);
 const vertices=g.attributes.position,pigment=[],gate=border.city;
 const colour=new T.Color(),crest=new T.Color(0xffca7e);
 for(let i=0;i<vertices.count;i++){
   const u=vertices.getX(i)+.5,t=.5-vertices.getY(i);
   const z=69.31+t*(94+365*t);
   const edge=-8.5-Math.min(1,t*11)*(13+7*Math.sin(t*44)+3*Math.sin(t*97));
   const x=edge-2+u*(102+205*u);
   const roll=height(x+gate.x,z-gate.depth+gate.z);
   const y=.03+Math.max(0,roll)*Math.min(1,t*10)+(.58+.46*Math.cos(.19*x+.3*z))*Math.min(1,t*14);
   const shore=T.MathUtils.smoothstep(x-edge,-2,0);
   vertices.setXYZ(i,x,y*shore-.41*(1-shore),z);
   colour.setHex(0xbe7c46).lerp(crest,T.MathUtils.smoothstep(roll,-1.5,7));
   colour.multiplyScalar(.82+.104*Math.cos(roll*1.16+z*.18));
   pigment.push(colour.r,colour.g,colour.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(pigment,3));g.computeVertexNormals();
 const finish=new T.MeshLambertMaterial({vertexColors:true});
 finish.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 ground;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ground=position.xz;');
   shader.fragmentShader='varying vec2 ground;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float metres=ground.y-69.;
     float across=ground.x-7.*(1.-cos(.066*metres));
     float r=abs(across),pixel=length(fwidth(ground));
     float fade=1.-smoothstep(.08,.45,pixel);
     float waves=ground.y*7.+ground.x*2.+1.6*sin(.71*ground.x+.6*ground.y);
     float dirt=.49*sin(.44*ground.y+sin(ground.x))+.23*cos(waves*.57);
     float wear=smoothstep(4.08,4.55,r+.43*dirt);
     float runout=smoothstep(3.,18.,metres+4.*dirt);
     float wheel=abs(abs(r-2.25)-.82);
     vec3 sand=diffuseColor.rgb*vec3(1.12,1.19,1.28)*(1.+.09*dirt+.10*fade*cos(waves));
     sand*=1.-.23*(1.-smoothstep(.08,.24+pixel,wheel))*(1.-smoothstep(13.,41.,metres));
     vec3 road=vec3(.139,.12,.115)*(.93+.22*dirt);
     road=mix(road,vec3(.74,.49,.134),1.-smoothstep(.042,.06+pixel,abs(r-.12)));
     diffuseColor.rgb=mix(road,sand,max(runout,wear));
   `);
 };
 const sand=new T.Mesh(g,finish);
 scene.add(sand);
 return sand
}
