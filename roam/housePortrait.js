import {droidKit} from './linerDroids.js';
const {PI}=Math;

// The shadow belongs just below the frame and the nose pads. Evaluate in
// head coordinates so it stays with the wire when he glances at the glass.
export function portrait(T,head,frames=false){
 const face=head.children.find(o=>o.geometry?.attributes.muscle);
 const m=face.material;
 m.defines.CHIEFS_PORTRAIT=1;
 if(frames)m.defines.FRAME_SHADOW=1;
 return head.express
}

export function spectacles(T,head){
 const express=portrait(T,head,true);
 const wire=0x925832,gold=0xd6a656,tortoise=0x2d1f1a;
 const {part,peg,cap,round,mount}=droidKit(T,null,new T.MeshStandardMaterial({
   vertexColors:true,metalness:.27,roughness:.296
 }));
 const pipe=(points,c,r)=>{
   const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   part(new T.TubeGeometry(curve,22,r,8),c,0,0,0,1,1,1)
 };
 const glass=new T.MeshPhongMaterial({color:0xaeb3b7,transparent:true,opacity:.026,depthWrite:false,specular:0x444b4d,shininess:167});
 glass.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 view=normalize(cameraPosition-roomPoint);
     vec3 reflected=reflect(-view,inverseTransformDirection(normal,viewMatrix));
     vec3 pendant=normalize(vec3(-3.48,2.642,-.74)-roomPoint);
     float paper=smoothstep(.966,.997,dot(reflected,pendant));
     vec3 rain=normalize(vec3(3.768,1.83,-1.82)-roomPoint);
     float windowLight=smoothstep(.921,.992,dot(reflected,rain));
     outgoingLight=vec3(.28,.23,.171)+vec3(1.1,.58,.22)*paper+vec3(.16,.315,.48)*windowLight;
     diffuseColor.a+=.133*paper+.086*windowLight;
     #include <opaque_fragment>
   `)
 };
 // A split radial grid gives the curved lens a moving, soft reflection.
 const optic=new T.RingGeometry(0,1,56,8),a=optic.attributes.position;
 for(let i=0;i<a.count;i++){
   const x=a.getX(i),y=a.getY(i);
   a.setXYZ(i,x*.0373,y*.0307,.006*(1.-x*x-y*y))
 }
 optic.computeVertexNormals();
 const rim=new T.TorusGeometry(1,.037,9,56);
 for(const s of [-1,1]){
   const pane=new T.Mesh(optic,glass);
   pane.position.set(s*.046,.133,-.126);
   pane.rotation.set(.037,PI-.264*s,0);head.add(pane);
   part(rim,wire,s*.046,.133,-.126,.0376,.0309,.048,.037,-.264*s);
   part(rim,gold,s*.046,.133,-.1272,.0377,.0309,.022,.037,-.264*s);
   round(wire,s*.0853,.134,-.116,.009,.0049,.004);
   peg(gold,s*.088,.134,-.115,.0037,.0055);
   pipe([[s*.088,.134,-.115],[s*.096,.135,-.083],[s*.102,.139,-.038],[s*.104,.14,.008]],wire,.0016);
   pipe([[s*.102,.139,-.035],[s*.104,.14,.008],[s*.1,.137,.021],[s*.1,.111,.038]],tortoise,.0023);
   pipe([[s*.012,.121,-.135],[s*.017,.123,-.127],[s*.016,.115,-.12]],gold,.00097);
   part(cap,0xa37656,s*.016,.114,-.121,.006,.015,.009,0,.22*s,.14*s);
   part(cap,gold,s*.014,.146,-.135,.0054,.0047,.0041)
 }
 pipe([[-.014,.146,-.135],[-.009,.146,-.139],[0,.15,-.14],[.009,.146,-.139],[.014,.146,-.135]],wire,.00157);
 mount(head);
 return express
}
