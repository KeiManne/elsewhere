import {scenery} from './boardwalk.js';

// Green pressed glass with a white liner, two cast trunnions and a
// hanging chain. The shade is hollow so the brass axle ends remain visible.
export function banker(T,room,reduced,metal){
 const cx=-1.77,cz=-2.731,brass=0xe2ab53,oxide=0x6a371a;
 const fittings=scenery(T,room,metal);
 const {tube,dot}=fittings;
 const stack=[
   [.187,1.14,1.15,oxide],[.19,1.15,1.168,brass],[.173,1.168,1.179,oxide],
   [.154,1.179,1.196,brass],[.074,1.196,1.211,oxide],[.055,1.211,1.277,brass],
   [.034,1.277,1.5,brass],[.045,1.47,1.49,oxide],[.051,1.49,1.508,brass]
 ];
 for(const [r,y,h,c] of stack)tube(cx,y,cz,cx,h,cz,2*r,c);
 for(const s of [-1,1]){
   const x=cx+s*.388;
   tube(cx,1.498,cz,cx+s*.318,1.498,cz,.021,brass);
   tube(cx+s*.318,1.498,cz,x,1.562,cz,.021,brass);
   tube(x,1.562,cz,x,1.692,cz,.023,brass);
   tube(cx+s*.329,1.691,cz,cx+s*.414,1.691,cz,.066,brass);
   dot(cx+s*.418,1.691,cz,.019,oxide);
   // Cast corners and the welt around the green leather.
   for(const d of [-1,1]){
     for(let j=0;j<2;j++){
       const x=s*(.889-j*.024),z=-2.68+d*(.393-j*.024);
       fittings.box(x-s*.061,1.165,z,.128,.006,.009,brass);
       fittings.box(x,1.165,z-d*.05,.009,.006,.103,brass)
     }
   }
   fittings.box(s*2.368,1.14,-2.74,.012,.004,1.41,brass);
   fittings.box(0,1.14,-2.74+s*.703,4.746,.004,.012,brass)
 }
 fittings.finish();
 const profile=new T.Shape(),half=.168;
 profile.moveTo(-half,0);
 profile.bezierCurveTo(-.16,.149,-.097,.199,0,.199);
 profile.bezierCurveTo(.097,.199,.16,.149,half,0);
 profile.lineTo(.151,0);
 profile.bezierCurveTo(.138,.123,.084,.178,0,.178);
 profile.bezierCurveTo(-.084,.178,-.138,.123,-.151,0);
 profile.closePath();
 const shade=new T.ExtrudeGeometry(profile,{curveSegments:12,depth:.662,bevelSegments:3,bevelSize:.006,bevelThickness:.007});
 shade.translate(0,0,-.331);shade.rotateY(Math.PI/2);
 const green=new T.MeshStandardMaterial({color:0x0d6541,roughness:.169,emissive:0x05764c});
 green.userData.polish=true;
 green.onBeforeCompile=shader=>{
   shader.vertexShader='varying float shadeY;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     shadeY=position.y;
   `);
   shader.fragmentShader='varying float shadeY;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
     totalEmissiveRadiance*=.54+2.14*smoothstep(.01,.144,shadeY);
     totalEmissiveRadiance+=vec3(2.22,1.536,.678)*(1.-smoothstep(.001,.013,shadeY));
   `)
 };
 const shell=new T.Mesh(shade,green);shell.position.set(cx,1.576,cz);room.add(shell);
 const bulb=new T.Mesh(new T.CapsuleGeometry(.049,.485,7,16),new T.MeshBasicMaterial({color:0xffecc5}));
 bulb.rotation.z=Math.PI/2;bulb.position.set(cx,1.616,cz);room.add(bulb);
 const chain=new T.Group();chain.position.set(cx+.273,1.59,cz+.094);room.add(chain);
 const bob=scenery(T,chain,metal);
 bob.rod(0,0,0,0,-.249,0,.0038,oxide);
 for(let i=0;i<19;i++)bob.dot(0,-.013*i,0,.0057,brass);
 bob.oval(0,-.247,0,.015,.026,.015,brass);bob.finish();
 let time=2,placing=false;
 return (dt,place)=>{
   if(placing&&place>=.5&&!reduced)time=0;
   placing=place>0&&place<.5;
   time=Math.min(2,time+dt);
   chain.rotation.z=time<2?.171*Math.sin(7.32*time)*Math.exp(-2.46*time):0
 }
}

// The low window is behind the desk. Only the clear lacquer reflects
// the rest of the room. A soft shadow and red bounce follow the cases
// across the leather, including when directional shadows are disabled.
export function deskLight(T,material,parcel,gift){
 const large={value:new T.Vector4()},small={value:new T.Vector4()};
 const shade=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.customProgramCacheKey=()=>key+'-blotter';
 material.onBeforeCompile=(s,r)=>{
   shade.call(material,s,r);
   s.uniforms.delivery=large;s.uniforms.keepsake=small;
   s.fragmentShader=`
     uniform vec4 delivery,keepsake;
     vec3 spill(vec3 p,vec4 box,float size) {
       vec2 q=p.xz-box.xz;
       float h=max(.0,box.y-p.y);
       vec2 halfSide=vec2(.234,.17)*size;
       // The box is 34 cm tall. As the lid swings back the edge
       // rises to 70 cm and the shadow reaches the front of the desk.
       vec2 spread=abs(q)-halfSide;
       float reach=length(max(vec2(0.),spread));
       float occlusion=exp(-reach*29.-16.*h);
       float reflected=exp(-length(vec2(reach,h))*9.)*(1.-occlusion);
       float sway=1.+.41*box.w;
       vec3 bounce=vec3(.156,.013,.023)*reflected*sway;
       #if NUM_DIR_LIGHT_SHADOWS == 0
         vec2 ray=vec2(1.035,3.686);
         float t=clamp(dot(q,ray)/dot(ray,ray),h,h+size*(.338+.35*box.w));
         float shade=length(max(vec2(.0),abs(q-ray*t)-halfSide));
         occlusion=max(occlusion,.53*(1.-smoothstep(.007,.088+.28*t,shade)));
       #endif
       return vec3(1.-.81*occlusion)+bounce;
     }
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
       if(abs(surfaceAt.y-1.152)<.014&&abs(surfaceAt.x)<2.431&&abs(surfaceAt.z+2.74)<.761){
         vec2 q=abs(surfaceAt.xz-vec2(-1.77,-2.731));
         vec2 beam=max(vec2(.0),q-vec2(.26,.086));
         float footprint=dot(beam,beam);
         float socket=1.-smoothstep(.151,.228,length(q));
         outgoingLight*=1.-.82*socket;
         outgoingLight+=diffuseColor.rgb*vec3(1.74,.827,.264)*exp(-footprint*6.4)*(1.-socket);
         // Small alternating bites in the leather follow its four edges.
         vec2 mat=vec2(.9,.405)-abs(surfaceAt.xz-vec2(0.,-2.68));
         float d=min(mat.x,mat.y);
         float seam=1.-smoothstep(.001,.003+fwidth(d),abs(d-.023));
         float pitch=mat.x<mat.y?mat.y:mat.x;
         outgoingLight+=vec3(.176,.129,.073)*seam*smoothstep(.2,.43,fract(pitch*61.))*(1.-smoothstep(.003,.018,fwidth(pitch)));
         outgoingLight*=spill(surfaceAt,delivery,1.)*spill(surfaceAt,keepsake,.431);
       }
       #include <opaque_fragment>
     `)
 };
 return ()=>{
   const a=parcel.position,b=gift.position;
   large.value.set(a.x,parcel.visible?a.y:16,a.z,-Math.sin(parcel.children[1].rotation.x));
   small.value.set(b.x,gift.visible?b.y:16,b.z,0)
 }
}
