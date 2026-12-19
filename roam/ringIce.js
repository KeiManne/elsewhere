// A camera-relative patch of the ring plane. Wrap only past the horizon
// of the ice field so flying back over the same track sees the same bergs.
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
   uniforms:{clock,planet:{value:saturn},lean:{value:tilt}},
   vertexShader:`
     attribute vec4 cell;
     uniform float clock;
     uniform vec4 planet;
     uniform vec2 lean;
     varying vec3 ice;
     varying vec3 axis;
     varying float grade;
     varying vec3 face;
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
       float size=abs(cell.w)*opacity*(1.-smoothstep(.32*span,.5*span,d))*smoothstep(8.,25.,d);
       if(cell.w<0.)size*=.156;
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
       float halo=pow(clamp(1.-dot(axis,view),0.,1.),2.);
       float spec=pow(max(0.,dot(normalize(sun+view),axis)),19.);
       ice=vec3(.032,.046,.09)*(.73+axis.y*.34)+
         day*(vec3(.68,.659,.58)*(.081+.91*max(0.,dot(sun,axis)))+spec*vec3(2.,2.35,2.6)+halo*vec3(.39,.42,.51));
       gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*p,1.);
     }`,
   fragmentShader:`
     varying vec3 ice;
     varying float grade;
     varying vec3 face;
     void main(){
       float seam=dot(face,vec3(13.,-5.,7.7))+.66*sin(face.x*19.);
       float crust=.61+.32*grade+.099*cos(seam*3.)+.11*smoothstep(.81,1.,sin(seam));
       gl_FragColor=vec4(ice*crust,1.);
       #include <colorspace_fragment>
     }`
 });
 const field=new T.Mesh(g,material);
 field.frustumCulled=false;field.visible=false;scene.add(field);
 return {tick(p,grounded){
   const x=p.x-saturn.x,y=p.y-saturn.y,z=p.z-saturn.z;
   const u=x*tilt.y-y*tilt.x;
   const range=Math.sqrt(u*u+z*z);
   field.visible=!grounded&&Math.abs(x*tilt.x+y*tilt.y)<461&&range>saturn.w*1.22-424&&range<saturn.w*2.29+424
 },dispose(){field.removeFromParent();g.dispose();material.dispose()}}
}
