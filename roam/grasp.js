import rig from './grasp.json' with {type:'json'};
import {surfaceNormals} from './surfaceNormals.js';

// Bake a contact pose once, in the prop's coordinates. The wrist and
// fingertip targets are in mm. A target gives the pad, the direction of
// the last joint and a point towards which the knuckle should bend.
function bytes(s){
 return Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))
}
export function grasp(T,origin,yaw,roll,targets,side=1,slope=.401){
 const {max,min,sqrt}=Math;
 const V=(...p)=>new T.Vector3(...p),Q=()=>new T.Quaternion();
 const rotation=Q().setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));
 const base=V(...origin);
 const rest=rig.joints.map(p=>V(...p));
 const pivot=rest.map(p=>p.clone().applyQuaternion(rotation).add(base));
 const turns=rest.map(()=>rotation.clone());
 function aim(i,end){
   const q=turns[i];
   const from=rest[i+1].clone().sub(rest[i]).applyQuaternion(q).normalize();
   const to=end.clone().sub(pivot[i]).normalize();
   q.premultiply(Q().setFromUnitVectors(from,to));
   turns[i+1].copy(q);pivot[i+1].copy(end)
 }
 for(let j=0;j<5;j++){
   const i=j?j*5+1:1;
   const [pad,last,pole]=targets[j];
   const a=rest[i].distanceTo(rest[i+1]),b=rest[i+1].distanceTo(rest[i+2]),c=rest[i+2].distanceTo(rest[i+3]);
   const dir=V(...last).normalize();
   const reach=V(...pad).addScaledVector(dir,-c).sub(pivot[i]);
   const length=max(Math.abs(a-b)+.1,min(a+b-.1,reach.length()));
   reach.normalize();
   const hint=V(...pole).sub(pivot[i]);
   hint.addScaledVector(reach,-hint.dot(reach)).normalize();
   const along=(a*a-b*b+length*length)/(2*length);
   const joint=pivot[i].clone().addScaledVector(reach,along).addScaledVector(hint,sqrt(max(0,a*a-along*along)));
   const nail=pivot[i].clone().addScaledVector(reach,length);
   aim(i,joint);aim(i+1,nail);aim(i+2,nail.clone().addScaledVector(dir,c))
 }
 const data=bytes(rig.data),packed=new DataView(data.buffer);
 const faces=new Uint16Array(bytes(rig.triangles).buffer);
 const p=[],uv=[],rgb=[],weld=[];
 const point=V(),skin=V(),part=V();
 for(let b=0;b<data.length;b+=16){
   const read=k=>packed.getUint16(b+k,true);
   point.set(packed.getInt16(b,true),packed.getInt16(b+2,true),packed.getInt16(b+4,true)).multiplyScalar(.0625);
   // Follow the centre of the descending sleeve inside the cuff.
   // The source has an open wrist, wider on the little-finger side.
   const cuff=T.MathUtils.smoothstep(point.z,-19,5);
   if(cuff){
     const scale=1-cuff*Math.max(.112,1-33/Math.hypot(point.x,point.y));
     point.x*=scale;point.y*=scale
   }
   const joints=read(10),a=data[b+12],c=data[b+13];
   skin.set(0,0,0);
   for(let i=0;i<3;i++){
     const bone=joints>>(5*i)&31,w=i===0?a:i===1?c:255-a-c;
     if(w)skin.addScaledVector(part.copy(point).sub(rest[bone]).applyQuaternion(turns[bone]).add(pivot[bone]),w/255)
   }
   skin.y-=cuff*slope*Math.max(0,point.z);
   p.push(side*skin.x*.001,skin.y*.001,skin.z*.001);
   uv.push(read(6)/8192,1-read(8)/8192,12);
   weld.push(read(14));rgb.push(1,1,1)
 }
 // Weld normals at the texture cuts without welding the UVs themselves.
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 g.setAttribute('finish',new T.Float32BufferAttribute(uv,3));
 if(side<0)for(let i=0;i<faces.length;i+=3){
   const a=faces[i];faces[i]=faces[i+1];faces[i+1]=a
 }
 g.setIndex(new T.BufferAttribute(faces.map(i=>weld[i]),1));
 surfaceNormals(T,g);
 const n=g.attributes.normal;
 for(let i=0;i<weld.length;i++)if(weld[i]!==i)n.copyAt(i,n,weld[i]);
 g.setIndex(new T.BufferAttribute(faces,1));
 return g
}

export const rest=[
 [[-45,46,-83],[-.33,-.211,-.92],[-23,71,-43]],
 [[-22,33,-158],[-.546,.1,-.831],[19,33,-122]],
 [[-26,6,-168],[-.609,-.02,-.786],[22,1,-123]],
 [[-31,-21,-156],[-.686,-.12,-.713],[17,-23,-116]],
 [[-38,-49,-131],[-.706,-.188,-.681],[9,-45,-98]]
];
