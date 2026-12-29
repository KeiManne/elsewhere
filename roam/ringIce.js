// A camera-relative patch of the ring plane. Wrap only past the horizon
// of the ice field so flying back over the same track sees the same bergs.
const {abs,floor,sqrt,min,max}=Math;

// Detect razor-close ice-berg passes and clean Cassini/Encke gap crossings
// inside Saturn's tilted ring plane using the same radial bounds as the shader.
export function ringNearMiss(saturn,tilt,p,speed){
 const cx=saturn.x??saturn.centre?.x??0,cy=saturn.y??saturn.centre?.y??0,cz=saturn.z??saturn.centre?.z??0;
 const radius=saturn.w??saturn.r??1;
 const tx=tilt.x??Math.sin((saturn.tilt||0)*Math.PI/180),ty=tilt.y??Math.cos((saturn.tilt||0)*Math.PI/180);
 const x=p.x-cx,y=p.y-cy,z=p.z-cz;
 const planeDist=abs(x*tx+y*ty);
 const u=x*ty-y*tx;
 const radial=sqrt(u*u+z*z)/radius;
 const inSpan=radial>1.22&&radial<2.29;
 if(!inSpan||planeDist>62)return {near:false,inGap:false,side:0,intensity:0};
 const inGap=abs(radial-1.95)<=.017||abs(radial-2.19)<=.005;
 if(inGap)return {near:false,inGap:true,side:0,intensity:planeDist<26?1:0};
 if(speed<85)return {near:false,inGap:false,side:0,intensity:0};
 // Deterministic grid cells inside the dense ring sheet (38 km spacing).
 const cell=38,gx=floor(u/cell),gz=floor(z/cell);
 const hash=a=>{const h=Math.imul(a^0x45d9f3b,0x27d4eb2d)>>>0;return (h^(h>>>15))/4294967296};
 const key=gx*73856093^gz*19349663;
 const ox=(gx+.18+.64*hash(key))*cell;
 const oz=(gz+.18+.64*hash(key+17))*cell;
 const oy=(hash(key+31)-.5)*34;
 const dx=u-ox,dz=z-oz,dy=(x*tx+y*ty)-oy;
 const dist=sqrt(dx*dx+dy*dy+dz*dz);
 const threshold=13.5+min(10,speed*.006);
 if(dist>threshold)return {near:false,inGap:false,side:0,intensity:0};
 const intensity=max(0,min(1,1-dist/threshold));
 return {near:true,inGap:false,side:dx>=0?-1:1,intensity}
}

export function ringIce(T,scene,saturn,tilt,clock){
 const g=new T.InstancedBufferGeometry(),crystal=new T.IcosahedronGeometry(1,1);
 g.setAttribute('position',crystal.attributes.position);
 g.setAttribute('normal',crystal.attributes.normal);
 const count=2672,rows=new Float32Array(4*count);
 let seed=2441;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<count;i++){
   const span=i<1850?822:284;
   rows.set([random()*span,(random()+random()-1)*48,random()*span,(i<1850?1:-1)*(.1+random()**4*4.34)],i*4)
 }
 g.setAttribute('cell',new T.InstancedBufferAttribute(rows,4));
 const material=new T.ShaderMaterial({
   uniforms:{clock,planet:{value:saturn},lean:{value:tilt},rush:{value:0}},
   vertexShader:`
     attribute vec4 cell;
     uniform float clock,rush;
     uniform vec4 planet;
     uniform vec2 lean;
     varying vec3 ice;
     varying vec3 axis;
     varying float grade;
     varying vec3 face;
     varying float rimGlint;
     void main(){
       vec3 pole=vec3(lean,0.);
       vec3 edge=vec3(lean.y,-lean.x,0.);
       vec3 loc=cameraPosition-planet.xyz;
       float span=cell.w>0.?822.:284.;
       vec2 lens=vec2(dot(loc,edge),loc.z);
       vec2 board=mod(cell.xz-lens+.5*span,span)-.5*span;
       vec3 centre=edge*board.x+vec3(0.,0.,board.y)+pole*(cell.y-dot(loc,pole));
       float d=length(centre);
       float r=length(board+lens)/planet.w;
       float opacity=smoothstep(1.22,1.46,r)*(1.-smoothstep(2.22,2.29,r));
       opacity*=smoothstep(.017,.027,abs(r-1.95))*smoothstep(.005,.009,abs(r-2.19));
       float size=abs(cell.w)*opacity*(1.-smoothstep(.32*span,.5*span,d))*smoothstep(3.2,12.5,d);
       if(cell.w<0.)size*=.175*(1.+.45*rush);
       float a=cell.x*.056+clock*(.149+.044*cell.w);
       float c=cos(a),s=sin(a);
       mat2 turn=mat2(c,-s,s,c);
       float k=fract(cell.z*.48);
       vec3 scale=vec3(.66+k*.69,.46+k*.32,1.08-.37*k);
       float cut=dot(position,vec3(2.2,2.4,4.51));
       face=position;
       vec3 at=position*scale*(1.+sin(cut+cell.y)*.19+cos(position.z*5.13+cell.x)*.126);
       at.xy=turn*at.xy;at.xz=turn*at.xz;
       vec3 n=normal/scale;
       n.xy=turn*n.xy;n.xz=turn*n.xz;
       axis=normalize(n);
       grade=k;
       vec3 p=centre+at*size;
       vec3 sun=-normalize(planet.xyz);
       vec3 h=(loc+centre)/planet.w;
       float day=dot(h,sun)<0.?smoothstep(.91,1.06,length(cross(h,sun))):1.;
       vec3 view=-normalize(p);
       float halo=pow(clamp(1.-dot(axis,view),0.,1.),2.1);
       float spec=pow(max(0.,dot(normalize(sun+view),axis)),26.);
       float closePass=1.-smoothstep(9.,46.,d);
       rimGlint=halo*(.35+.65*closePass)*day;
       ice=vec3(.048,.062,.108)*(.73+axis.y*.34)+vec3(.052,.047,.038)*(1.-day)+
         day*(vec3(.70,.68,.61)*(.088+.91*max(0.,dot(sun,axis)))+spec*vec3(2.3,2.6,2.95)+halo*vec3(.44,.64,.82));
       gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
     }`,
   fragmentShader:`
     varying vec3 ice;
     varying float grade;
     varying vec3 face;
     varying float rimGlint;
     void main(){
       float seam=dot(face,vec3(13.,-5.,7.7))+.66*sin(face.x*19.);
       float crust=.61+.32*grade+.099*cos(seam*3.)+.11*smoothstep(.81,1.,sin(seam));
       vec3 outCol=ice*crust+vec3(.24,.46,.62)*rimGlint;
       gl_FragColor=vec4(outCol,1.);
       #include <colorspace_fragment>
     }`
 });
 const field=new T.Mesh(g,material);
 field.frustumCulled=false;field.visible=false;scene.add(field);
 return {tick(p,grounded,rush=0){
   const x=p.x-saturn.x,y=p.y-saturn.y,z=p.z-saturn.z;
   const u=x*tilt.y-y*tilt.x;
   const range=Math.sqrt(u*u+z*z);
   material.uniforms.rush.value=rush;
   field.visible=!grounded&&Math.abs(x*tilt.x+y*tilt.y)<461&&range>saturn.w*1.22-424&&range<saturn.w*2.29+424
 },dispose(){field.removeFromParent();g.dispose();crystal.dispose();material.dispose()}}
}
