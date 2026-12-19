import {forge} from './streetMetal.js';

const {sin,cos,PI,abs,max}=Math;
export const cabanas=[];
for(const [x,z] of [[-29.3,-46.08],[-24,-35],[-34,34],[-29,54]]){
 for(const [j,c] of [0xe9482d,0x2c8194,0xf1aa39].entries())
   cabanas.push(['parasol',x+j*2.35,z+(j%2)*2.61,c])
}

// U follows a rib to the hem. V crosses a single bias-cut panel.
function patch(T,n,m,at){
 const g=new T.PlaneGeometry(1,1,n,m),{position:p,uv}=g.attributes;
 for(let i=0;i<p.count;i++)p.setXYZ(i,...at(uv.getX(i),uv.getY(i)));
 g.computeVertexNormals();
 return g
}
export function canopy(T){
 const {part,rod,lathe,mesh}=forge(T);
 const ivory=0xffecca,wood=0xbd8247,gold=0xe7b369,steel=0x697375;
 rod(0,1.224,0,.021,2.448,wood,2);
 lathe(0,0,0,[[.025,0],[.026,.215],[.032,.223],[.032,.263],[.024,.267]],steel,3,12);
 for(const y of [.91,1.57,2.381]){
   lathe(0,y,0,[[.021,0],[.029,.006],[.029,.036],[.035,.041],[.034,.061],[.023,.064]],gold,3,14);
   rod(.026,y+.021,0,.008,.033,steel,3,'x',7)
 }
 function spar(a,b,r,c){
   const u=new T.Vector3(...a),v=new T.Vector3(...b),h=u.distanceTo(v);
   const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().sub(u).normalize());
   const mid=u.lerp(v,.5);
   part(new T.CylinderGeometry(r,r,h,6).applyQuaternion(q).translate(mid.x,mid.y,mid.z),c,2)
 }
 for(let i=0;i<8;i++){
   const t=i*PI/4;
   const cloth=(u,v,drop=0)=>{
     const a=t+v*PI/4,k=sin(v*PI),r=.024+1.132*u-.072*u*k;
     const h=2.43-.183*u-.264*u*u-.038*u*k-.006*sin(8*v*PI)*u**3-drop;
     return [sin(a)*r,h,cos(a)*r]
   };
   const panel=i%2?ivory:0xffffff,kind=i%2;
   part(patch(T,7,12,(u,v)=>cloth(u,v)),panel,kind);
   const rim=v=>.041+.061*sin(v*PI);
   part(patch(T,2,12,(u,v)=>cloth(1-.004*u,v,u*rim(v))),panel,kind);
   part(patch(T,1,12,(u,v)=>cloth(1.002,v,rim(v)-.011+u*.012)),ivory,1);
   for(let j=0;j<4;j++)spar(cloth(j/4,0,.011),cloth((j+1)/4,0,.011),.009,wood);
   spar([0,1.604,0],cloth(.59,0,.018),.009,wood);
   const [x,y,z]=cloth(1,0);
   rod(x,y-.029,z,.012,.071,gold,3,'y',7)
 }
 lathe(0,0,0,[[.083,2.419],[.083,2.439],[.063,2.447],[.032,2.451],[.031,2.484],[0,2.495]],gold,3);
 return mesh()
}

function towelling(T){
 const {part,mesh}=forge(T);
 const drape=(u,v)=>{
   const x=(u-.5)*.983,z=(v-.5)*1.827;
   const curl=max(0,1-(1-u)*3.3-v*6);
   const ripple=.005*sin(z*16+x*4)+.004*sin(7*x+z*8.3)+.003*cos(31*x-8*z)
      +.021*max(0,sin(8*x-4*z+1.3))**29;
   return [x+.019*sin(6*z)-.151*curl**2,.008+max(0,ripple)+.114*curl**2,z+.018*cos(x*9)+.029*curl]
 };
 part(patch(T,30,37,drape),0xffffff,4);
 for(const end of [0,1])for(let i=0;i<63;i++){
    const u=(i+.5)/63,k=(end?1:-1)*(.027+.011*sin(59*i));
    const [x,y,z]=drape(u,end);
    part(patch(T,1,1,(a,b)=>[x+(a-.5)*.013+.005*sin(i*21)*b,y*(1-b*.59),z+b*k]),0xfff1cd,1)
 }
 return mesh()
}

// Keep colour on the alternating panels only. From below, light transmitted
// through the canvas and the stitched seams read against the darker ribs.
export function beachCloth(T,cutaway){
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
 mat.onBeforeCompile=q=>{
   const common='varying vec3 weave; varying float panel;\n';
   q.vertexShader=common+'attribute float finishID;\n'+q.vertexShader.replace('#include <color_vertex>',`
     #include <color_vertex>
     weave=position;
     panel=finishID;
     if(panel>.5&&panel<3.5)vColor.xyz=color;
   `);
   q.fragmentShader=common+q.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 grain=weave.xz;
     if(panel>1.5&&panel<3.5)grain=weave.xy;
     float px=max(fwidth(grain.x),fwidth(grain.y));
     float noise=fract(52.982*fract(dot(floor(grain*337.),vec2(.06711,.00584))));
     float close=1.-smoothstep(.003,.015,px);
     if(panel<1.5||panel>3.5){
       float line=sin(grain.x*607.)*sin(grain.y*748.);
       float yarn=.82+.24*noise+.12*line;
       diffuseColor.rgb*=mix(.923,yarn,close);
       if(panel>3.5){
         float a=abs(weave.z+.003*cos(9.*weave.x));
         float trim=min(abs(a-.81)-.02,min(abs(a-.765)-.006,abs(a-.85)-.006));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.87,.63)*yarn,1.-smoothstep(-.002,.003+px,trim));
         diffuseColor.rgb*=.86+.14*smoothstep(.0,.024,weave.y);
       }else{
         float angle=atan(weave.x,weave.z);
         float seam=abs(sin(angle*4.))*length(weave.xz);
         diffuseColor.rgb*=.67+.33*smoothstep(.008,.049+px,seam);
       }
     }else if(panel<2.5){
       diffuseColor.rgb*=.855+.092*sin(weave.x*714.+sin(weave.y*12.)*4.)+.142*noise;
     }
   `).replace('#include <opaque_fragment>',`
     if(panel<1.5)outgoingLight+=diffuseColor.rgb*vec3(.63,.386,.225)*(.67-.36*normal.y);
     if(panel>2.5&&panel<3.5)outgoingLight+=vec3(.664,.471,.274)*pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
     #include <opaque_fragment>
   `);
   cutaway?.(q)
 };
 return mat
}

export function towels(T,scene,mat){
 const cloth=new T.InstancedMesh(towelling(T),mat,cabanas.length),pose=new T.Object3D();
 cabanas.forEach(([,x,z,c],i)=>{
   const a=i*.61,side=i%2?1:-1;
   pose.position.set(x+.604*side*cos(a),.001,z-.604*side*sin(a));
   pose.rotation.y=a;pose.updateMatrix();
   cloth.setMatrixAt(i,pose.matrix);cloth.setColorAt(i,new T.Color(c))
 });
 cloth.receiveShadow=true;
 scene.add(cloth)
}
