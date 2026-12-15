import {flagPoles} from './tramStreets.js';
import {masonry,sign} from './civic.js';
import {floor} from './riverWalk.js';

const {PI,cos,sin}=Math;
function recital(ctx,w,h){
 ctx.fillStyle='#aa2022';
 ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#e3422f';ctx.fillRect(0,0,8,h);
 ctx.fillStyle='#fbd9a4';ctx.textAlign='center';
 ctx.font='bold 22px Georgia';ctx.fillText('TOWN',w/2,53);
 ctx.fillText('HALL',w/2,78);
 ctx.font='14px Georgia';ctx.fillText('Recitals',w/2,h-35);
 ctx.strokeStyle='#fff2dd';
 ctx.lineWidth=4;
 for(let j=-6;j<=6;j++){
   const x=w/2+j*7.214;
   const y=h*.361+24*cos(j*.75);
   ctx.beginPath();ctx.moveTo(x,h*.809);ctx.lineTo(x,y);ctx.stroke();
   ctx.fillStyle='#ffa842';ctx.beginPath();ctx.arc(x,y-9,2.65,0,2*PI);ctx.fill()
 }
 for(let i=0;i<19;i++){
   const x=w*.47+sin(i*8.89)*w*.38,y=h*.567+h*.17*cos(i*7.57);
   ctx.fillStyle=i%3?'#f98525':'#fceaad';
   ctx.beginPath();ctx.arc(x,y,i%3?3.516:5.6,0,PI*2);ctx.fill()
 }
}
// Cloth hangs from a short crossbar. The top seam is sewn closed and
// stays fixed when a pulse of air reaches the other end of the row.
export function hallFlags(T,scene,mat,shared){
 const m=masonry(T,scene,mat);
 let banner;
 for(const z of flagPoles){
   const x=11.419;
   m.bar(x,floor,z,x,22.422,z,.055,0x948778,6);
   m.bar(x+.037,22.223,z,x-1.619,22.223,z-.421,.046,0xc6b38d,6);
   m.turn(x,22.373,z,[[0,.095],[.145,.112],[.27,.018]],0xd3aa6e,8);
   if(!banner){
     banner=sign(T,scene,0,0,0,1.497,5.755,0,recital,128);
     banner.geometry.dispose();
     banner.geometry=new T.PlaneGeometry(1.497,5.755,6,19);
     banner.material.side=T.DoubleSide;
     banner.material.onBeforeCompile=shader=>{
       shader.uniforms.time=shared.time;
       shader.vertexShader='uniform float time; varying float crease;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
         vec3 transformed=position;
         float phase=modelMatrix[3].z*.813;
         float pull=1.-uv.y;
         float field=uv.x*6.43+uv.y*2.43+phase*.265;
         float sweep=sin(time*2.842+field*.766);
         float fold=cos(field*1.762+.746*sweep);
         float gust=.159*pull*(1.+sin(2.73*time+.674*phase));
         transformed.z+=pull*(fold*.089+sweep*.105)+gust;
         transformed.x+=pull*gust*.317;
         transformed.y+=pull*pull*(.068+.082*fold+.231*gust);
         crease=1.-pull*(.261+.233*fold);
       `);
       shader.fragmentShader='varying float crease;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
         outgoingLight*=crease*.92;
         #include <opaque_fragment>`)
     }
   }
   const f=banner.clone();
   f.position.set(x-.795,19.314,z-.211);f.rotation.y=-.249;
   scene.add(f)
 }
 banner.removeFromParent();
 m.finish(false)
}
