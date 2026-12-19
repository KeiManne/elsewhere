import {treeX,treesOn,rows} from './tramStreets.js';
import {south,north,floor,quay} from './riverWalk.js';
import {masonry} from './civic.js';
import {sunlight} from './yarraLight.js';

const {PI,cos,sin,sqrt,hypot}=Math;
function stream(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}

// A spray of serrated leaves, growing outwards from the base of a fork.
// Red stores the light on individual leaves, green their autumn colour.
function leaves(T){
 const random=stream(233),c=document.createElement('canvas');c.width=c.height=384;
 const g=c.getContext('2d');
 g.lineCap='round';
 function spray(x,y,r,angle,shade){
   const dx=cos(angle),dy=sin(angle);
   g.lineWidth=r*.039;g.strokeStyle='#413100';
   g.beginPath();g.moveTo(x,y);g.lineTo(x+r*dx,y+r*dy);g.stroke();
   for(let k=0;k<37;k++){
     const a=angle+1.65*(random()-.5),d=r*(.32+random()*.79);
     const s=4+random()*6.88;
     const light=shade*(.46+random()*.54);
     g.fillStyle='rgb('+Math.floor(light*237)+','+Math.floor(random()*211)+',0)';
     g.save();g.translate(x+d*cos(a),y+d*sin(a));g.rotate(a-.62+random()*1.24);
     g.transform(s,0,0,s*(.35+random()*.64),0,0);
     g.beginPath();g.moveTo(0,0);g.lineTo(.22,-.68);g.lineTo(.42,-.42);
     g.lineTo(.93,-.66);g.lineTo(.769,-.231);g.lineTo(1.414,0);
     g.lineTo(.774,.253);g.lineTo(1,.766);g.lineTo(.383,.39);
     g.lineTo(.204,.638);g.closePath();g.fill();g.restore()
   }
 }
 for(let j=0;j<9;j++){
   const t=(j+.5)/9*PI*2,reach=84+random()*34;
   const x=192+reach*cos(t),y=198+reach*sin(t);
   g.strokeStyle='#403106';g.lineWidth=4;
   g.beginPath();g.moveTo(191,236);g.quadraticCurveTo(184+cos(t)*90,221,x,y);g.stroke();
   for(let k=0;k<4;k++){
     const f=.42+(k+.06)*.18;
     spray(192+f*(x-192),209+f*(y-209),33+random()*21,t+random()*1.8-.9,.64+.37*f)
   }
 }
 const map=new T.CanvasTexture(c);map.anisotropy=2;
 return map
}
function foliage(T,shared){
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,map:leaves(T),alphaTest:.395});
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,shared);
   shader.vertexShader='varying vec3 P; varying vec4 lobe; attribute vec4 light; uniform float time;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed=position;
     float strength=.062+.022*cos(uv.x*9.+uv.y*14.);
     float sway=time*1.997+position.x*.69+position.z*.46+position.y*1.08;
     transformed.x+=sin(sway)*strength;
     transformed.y+=.52*strength*cos(sway-.23);
     P=position;lobe=light;
   `);
   shader.fragmentShader=sunlight+'varying vec3 P; varying vec4 lobe;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 leaf=mix(vec3(.078,.143,.034),vec3(.53,.262,.041),lobe.w*diffuseColor.g);
     float k=diffuseColor.r;
     vec3 d=normalize(P-cameraPosition);
     float backlit=pow(max(0.,dot(d,normalize(west))),3.);
     vec3 key=reflectedLight.directDiffuse/max(diffuseColor.r, .06);
     float direct=clears(P)*(.59*key.r+.37);
     vec3 sun=vec3(1.,.77,.416)*direct*(lobe.x+backlit*.79);
     vec3 ambient=vec3(.68,.81,1.)*lobe.y;
     outgoingLight=leaf*(k*k*1.93+.14)*(ambient+sun)*lobe.z;
     outgoingLight+=vec3(.38,.233,.092)*pow(k,6.)*direct;
     outgoingLight=mist(outgoingLight,P-cameraPosition);
     #include <opaque_fragment>`)
 };
 return mat
}

// The trees at the gallery meet an iron grate, flush with the paving.
// Carry the root flare into the trunk and let the ridges taper at the fork.
function streetTree(m,x,y,z,a,fork,b,base,phi,pit=false){
 const R=base*2.69,soil=0x291e16,iron=0x41403b;
 if(pit)m.grate(x,y+.007,z,R);
 else m.turn(x,y,z,[[-.022,R],[.014,R],[.024,R*.967],[.024,.57*R],[.011,.55*R],[.005,0,soil]],iron,40);
 if(!pit)for(let i=0;i<44;i++){
   const t=i*PI/22;
   m.box(x+sin(t)*R*.758,y+.026,z+cos(t)*R*.758,.044*R,.01,.345*R,0x151515,t)
 }
 let prev;
 const count=pit?12:24;
 for(let j=0;j<=count;j++){
   const t=2*PI*j/count,ridge=.5+.5*cos(t*6+phi+.51*sin(3*t));
   const profile=[[-.019,1.126+.337*ridge],[.158,1.037+.226*ridge],[.54,.984+.083*ridge],[1.43,.865],[fork-y-.416,.76],[fork-y+.082,.82]];
   const ring=profile.map(([v,r])=>{
     const f=v/(fork-y),rad=base*r*(1.+.043*sin(4*t+f)+.058*cos(3*t-1.4*f));
     return [x+(a-x)*f+rad*sin(t),y+v,z+(b-z)*f+rad*cos(t)]
   });
   if(j)for(let i=1;i<ring.length;i++)m.face(prev[i-1],ring[i-1],ring[i],prev[i],0x24000000+(pit?0x877761:0x9b8669));
   prev=ring
 }
}

// Branches split below the crown. Each fork carries tilted sprays with
// progressively lighter tips. Depth writes also work in the river view.
export function planeTrees(T,scene,stone,shared){
 const mat=foliage(T,shared);
 function stand(trees,seed){
   const random=stream(seed),bark=masonry(T,scene,stone);
   const xyz=[],N=[],tint=[],uv=[],idx=[];
   for(const [x,y,z,h,r,brown=.54,grate] of trees){
     const phi=2*PI*random(),a=x+cos(phi)*.031*h,b=z+sin(phi)*.031*h;
     const fork=.273*h+y;
     const barkTone=[0x5f4a38,0x86735a,0x605344,0x8d7857,0x756a56];
     const base=h*.023;
     const pit=y===floor&&z< -224&&Math.abs(x)<11;
     if(grate||pit)streetTree(bark,x,y,z,a,fork,b,base,phi,pit);
     else bark.bar(x,y-.11,z,a,fork,b,base,0x675d4f,8,base*.727);
     if(!grate&&!pit&&r>=4)for(let i=0;i<6;i++){
       const t=phi+i*1.047;
       bark.bar(x+cos(t)*base*1.52,y,z+sin(t)*base*1.52,x+.18*(a-x)+cos(t)*base*.69,y+.81,z+.18*(b-z)+sin(t)*base*.69,base*.57,barkTone[i%5],5,base*.21)
     }
     for(let j=0;j<8;j++){
       const angle=j*2.4+phi,R=j<6?.52+random()*.247:random()*.29;
       const X=x+r*R*cos(angle),Z=z+r*R*sin(angle),Y=y+h*(j<6?.471+.25*random():.811);
       const i=a+(X-a)*.453,l=b+(Z-b)*.63,m=fork+(Y-fork)*(.47+random()*.25);
       bark.bar(a,fork,b,i,m,l,base*.543,barkTone[j%5],5,base*.31);
       bark.bar(i,m,l,X,Y,Z,base*.314,barkTone[(j+2)%5],4,base*.088);
       for(let k=0;k<9;k++){
         const q=random()*PI*2,reach=r*(k?.15+.21*random():0);
         const u=X+reach*cos(q),v=Y+(.444-random())*.192*h,w=Z+reach*sin(q);
         const A=random()*PI*2,tilt=1.79*(random()-.5),roll=PI*random();
         const width=r*(.345+.217*random()),height=width*(.711+random()*.46);
         const f=sin(A),g=cos(A),c=cos(tilt),s=sin(tilt);
         const L=hypot(u-x,(v-.585*h-y)*1.3,w-z)+.03;
         const nx=(u-x)/L,ny=(v-.585*h-y)*1.3/L,nz=(w-z)/L;
         const factor=(.786+.34*random())*(.81+.26*ny);
         const fall=brown*(.62+random()*.644),glow=.447+.94*Math.max(0,-nx+.387*ny+.286*nz);
         const start=xyz.length/3;
         for(const [I,J] of corners){
           const t=I*width*cos(roll)-J*height*sin(roll),d=J*height*cos(roll)+I*width*sin(roll);
           xyz.push(u+g*t-f*s*d,v+c*d,w-f*t-g*s*d);
           N.push(nx,ny+.21,nz);
           uv.push(.5+.5*I,.5+.5*J);
           tint.push(glow,.348+ny*.083,factor,fall)
         }
         idx.push(start,start+1,start+2,start,start+2,start+3)
       }
     }
   }
   bark.finish();
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
   geo.setAttribute('light',new T.Float32BufferAttribute(tint,4));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setIndex(idx);geo.computeBoundingSphere();
   const canopy=new T.Mesh(geo,mat);
   canopy.castShadow=canopy.receiveShadow=true;scene.add(canopy)
 }
 return stand
}
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
export function* riverside(stand){
 const random=stream(688);
 const line=(count,place)=>Array.from({length:count},(_,i)=>place(i,random()));
 for(const start of [-350,-231,-110,23,179,298]){
   stand(line(10,(i,a)=>{
     // Keep the bridge clear at deck height. The lower river path is
     // eight metres below the western footpath here.
     const x=start+(start===-110?8.56:10.35)*i+2*a;
     return [x,2.64,north(x)-3.8-5.1*random(),14.81+a*6.4,5.96+random()*2.119,.08+.77*random()]
   }),start);
   yield
 }
 stand(line(13,(i,a)=>{
   const x=-283+i*12.07;
   return [x,quay,south(x)+12+a*3.75,13.088+a*7.51,5.11+random()*2.331,.639]
 }),4392);
 yield;
 stand([
   [-136.66,quay,32.63,11.146,4.68],[-115.9,quay,38.85,13.884,5.36,.877,true],
   [-106.3,quay,25,10.968,4.051],[-106.43,quay,41.65,9,3.782,.177,true],
   [-80.56,floor,40.74,9.54,4.134],[-77.71,floor,51.73,8.135,3.95,.271],
   [-28.78,floor,59.39,10.82,4.81],[-23.88,floor,64.36,13.13,4.832,.31],
   [-17.85,floor,68.96,12.226,4.226,.903]
 ],52);
 stand(line(15,(i,a)=>[25+9.717*i,quay,south(25+9.717*i)+5+4.3*a,12.9+5*a,6+random(),.27]),8);
 yield;
 for(const [z,n,d] of rows)for(const side of [-1,1]){
   stand(line(n,(i,a)=>[treeX(side,i),floor,z-i*d,12.21+a*5.21,4.149+random()*1.893,.414+.266*random()]).slice(treesOn(side,z)),Math.round(509-z)+side);
   yield
 }
 stand([-125.727,-91.195,-58.776,-43.159,-23.417,24.148,46.63,65.191,84.257].map((x,i)=>
   [x,floor,-222.923,11.72+2.06*random(),4.691+1.41*random(),.339+random()*.424]),736);
 yield;
 stand(line(9,(i,a)=>[23.317+random()*3.6,2.66,-51-i*4.88,14.056+6*a,4.62+random(),.795]),1233)
}
