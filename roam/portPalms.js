import {staticGroups} from './staticGroups.js';
// The upper half of the atlas is a 3.25 m run of bark. Below it are three
// cutouts of a feather palm, folded along the midrib by the geometry.
function palmAtlas(T,rand){
 const sheet=document.createElement('canvas');
 sheet.width=512;sheet.height=1024;
 const pen=sheet.getContext('2d'),bark=pen.createImageData(256,256);
 const {sin,cos,PI,floor}=Math;
 const fibres=Array.from({length:256},()=>rand()-.5);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const a=x*PI/128,h=y*PI/128;
   const pitch=y/12.8+.12*sin(2*a+h)+.09*cos(5*a-2*h)+.052*sin(16*a+h)+.22*cos(6*h);
   const mark=pitch-floor(pitch),band=sin(floor(pitch)*9.77);
   const strand=fibres[(x+floor(4*sin(a+h)+1.8*sin(3*a+4*h))+256)%256];
   const grain=rand()-.5+strand*.67;
   const flake=sin(11*a+band*4)+cos(23*a+band*5)+sin(3*a+3*h);
   const scar=mark+.09*grain+.059*flake;
   const grey=168+61*grain+14*band+15*flake+17*sin(6*h+cos(a*3));
   const value=scar<.064?grey*.56:scar<.137?grey*1.13:grey*(1.02-.2*mark);
   const base=(y*256+x)*4;
   bark.data[base]=value;bark.data[base+1]=value*.96;bark.data[base+2]=value*.93;bark.data[base+3]=255
 }
 pen.putImageData(bark,0,0);pen.drawImage(sheet,0,0,256,256,0,0,512,512);
 for(let row=0;row<3;row++){
   const y=600+168*row;
   pen.fillStyle='#e8dec2';pen.beginPath();pen.moveTo(0,y-4.2);pen.lineTo(509,y);pen.lineTo(0,y+4.2);pen.fill();
   for(const side of [-1,1]){
     for(let x=28;x<484;x+=4+rand()*4){
       const t=(x-28)/456,u=1-t;
       const reach=(.61+.38*sin(PI*t))*u**.19;
       const tip=Math.min(511,x+35+rand()*50+32*t);
       const length=side*reach*(68+rand()*22)*(rand()<.07?.53:1);
       const width=6.1+rand()*4.7;
       const pigment=141+rand()*111;
       pen.fillStyle='rgb('+pigment+','+pigment+','+pigment+')';
       pen.beginPath();pen.moveTo(x,y);
       pen.quadraticCurveTo(x+4+14*t,y+length*.66,tip,y+length);
       pen.quadraticCurveTo(x+18+16*t,y+length*.57,x+width,y);pen.fill()
     }
   }
 }
 const map=new T.CanvasTexture(sheet);
 map.flipY=false;map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
 return map
}

// Index the flared bases from the same instances that draw the trunks.
// The tyre sweep samples at 13.5 cm intervals. Avoid testing the entire
// boulevard for each point on the outline of a car.
export function trunkMap(trees){
 const rows=new Map();
 for(const [x,z,h] of trees){
   const radius=Math.max(.27,.36*h/13),trunk={x,z,r2:radius*radius};
   for(let row=Math.floor(z-radius);row<=Math.floor(z+radius);row++){
     if(!rows.has(row))rows.set(row,[]);
     rows.get(row).push(trunk)
   }
 }
 return (x,z)=>{
   const row=rows.get(Math.floor(z));
   if(row)for(const t of row)if((t.x-x)**2+(t.z-z)**2<t.r2)return true;
   return false
 }
}

export function avenuePalms(T,scene,trees,ctx,cutaway,rand,motionTime={value:0}){
 const {PI,sin,cos,pow,min}=Math;
 const tint=new T.Color(),transform=new T.Object3D();
 const mat=new T.MeshBasicMaterial({map:palmAtlas(T,rand),vertexColors:true,side:T.DoubleSide,alphaTest:.36,toneMapped:false});
 mat.customProgramCacheKey=()=>'port-palms';
 mat.onBeforeCompile=shader=>{
   cutaway(shader);
   shader.uniforms.breeze=motionTime;
   shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     if(uv.y>.5 && breeze>0.){
       // A gust travels inland. Each frond follows it from the rachis to the tips.
       vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
       float gust=sin(.24*p.x-.082*p.z-breeze*1.19);
       float flutter=sin(.77*p.x+.59*p.z+p.y*.84-breeze*3.71);
       float lift=uv.x*uv.x*smoothstep(0.,1.4,breeze);
       transformed+=lift*(vec3(.068*gust,.046*flutter-.038*gust,-.025*gust)*mat3(instanceMatrix));
     }
   `).replace('#include <color_vertex>',`
     #include <color_vertex>
     vec3 sun=normalize(vec3(-.21,.205,-1.));
     vec3 n=normalize(mat3(instanceMatrix)*normal);
     float facing=dot(n,sun);
     if(uv.y<.5){
       vColor.rgb*=vec3(.44,.46,.53)+vec3(1.53,1.,.58)*max(0.,facing+.1);
     }else{
       // Thin edges transmit the setting sun. Outer leaves see more sky.
       vec3 world=(instanceMatrix*vec4(position,1.)).xyz;
       float through=pow(max(dot(normalize(world-cameraPosition),sun),0.),26.);
       float tip=uv.x;
       vColor.rgb*=vec3(.43,.54,.52)+vec3(1.14,.95,.54)*max(facing,0.)
         +vec3(1.52,1.07,.35)*tip*through*(.3+abs(facing));
     }
   `);
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     // Compensate for black outside the cutout in the small mip levels.
     diffuseColor.rgb/=max(.39,diffuseColor.a);
   `)
 };
 const compact=!!(scene.userData?.touchAuto||scene.userData?.lowPower);
 const radial=compact?10:14;
 for(let type=0;type<4;type++){
   const positions=[],colours=[],normals=[],uv=[],indices=[],shadows=[];
   const bend=.38+rand()*1.1;
   function point(x,y,z,nx,ny,nz,u,v,col,gain){
     positions.push(x,y,z);normals.push(nx,ny,nz);uv.push(u,v);
     tint.setHex(col).multiplyScalar(gain);colours.push(tint.r,tint.g,tint.b);
     return positions.length/3-1
   }
   function join(i,stride){indices.push(i-stride-1,i-stride,i-1,i-1,i-stride,i)}
   // Slightly flared roots and the old leaf bases just below the crown.
   for(let part=0;part<4;part++)for(let k=0;k<=7;k++){
     const t=(part+k/7)/4;
     const r=.141+.144*pow(1-t,5)+.12*pow(t,11)+.105*Math.exp(-t*46)+.009*sin(t*63);
     for(let j=0;j<=radial;j++){
       const a=j*2*PI/radial,b=r*(1+.055*sin(5*a+4*t)+.04*sin(3*a-t));
       const y=t*13+.039*sin(a*2+t*11)*sin(t*PI);
       const i=point(bend*t*t+b*cos(a),y,b*sin(a),cos(a),0,sin(a),j/radial,(3+k*72)/1024,
         type%2?0x977b61:0x9c8671,(.39+.61*min(1,t*8))*(1-.54*pow(t,12)));
       if(k&&j)join(i,radial+1)
     }
   }
   // New leaves point upwards. The older tiers bend under their own weight
   // and gather around the trunk before drying into a hanging skirt.
   const count=(compact?25:35)+type*2;
   for(let k=0;k<count;k++){
     const a=k*2.4+rand()*.32,cs=cos(a),sn=sin(a),age=k/(count-1);
     const dry=age>.79;
     const reach=(.61+3.52*sin(PI*age)**1.24)*(.76+rand()*.37)*[.88,.76,1.,.77][type];
     const rise=2.47-5.94*age+rand()*.84;
     const arch=1.02+sin(PI*age)*3.79+rand()*.95;
     const width=(.58+rand()*.4)*(compact?1.14:1),sway=(rand()-.5)*1.6;
     const green=dry?[0x614c2e,0x543c29,0x4a3b2c][k%3]:[0x53643f,0x617334,0x435d35,0x505d2a][k%4];
     const light=(.77+rand()*.5)*(1-age*.56);
     const row=600+(k%3)*168;
     const segments=dry?(compact?4:6):(compact?7:11);
     const rib=[];
     for(let j=0;j<=segments;j++){
       const u=j/segments,d=u*reach;
       const y=13.15-.5*age+u*rise+arch*u*(1-u);
       const x=bend+cs*d-sn*sway*u*u,z=sn*d+cs*sway*u*u;
       const breadth=width*(.24+.75*sin(PI*Math.pow(u,.82)));
       const lean=rise+arch*(1-2*u);
       for(let side=-1;side<=1;side++){
         const lateral=side*breadth;
         const fall=side===0?0:breadth*(.58+.22*sin(a+u*4)*side)+.29*age;
         const i=point(x-sn*lateral,y-fall,z+cs*lateral,-cs*lean-sn*side*2.3,reach,-sn*lean+cs*side*2.3,
            u,(row+side*82)/1024,green,light*(.21+.84*Math.sqrt(u))*(side===0?.76:1.23));
         if(j&&side!==-1)join(i,3)
       }
       rib.push([x,y,z,breadth])
     }
     shadows.push(rib)
   }
   const g=new T.BufferGeometry();
   for(const [name,values] of Object.entries({position:positions,color:colours,normal:normals,uv})){
     g.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3))
   }
   g.setIndex(indices);g.computeBoundingSphere();
   const group=trees.filter((_,j)=>j%4===type),palms=[];
   group.forEach(([x,z,h])=>{
     const a=rand()*PI*2,l=h/13,b=cos(a),c=sin(a);
     transform.position.set(x,0,z);transform.scale.setScalar(l);transform.rotation.y=a;transform.updateMatrix();
     palms.push([transform.matrix.clone()]);
     // Project each midrib onto the baked street map along the same sunlight vector.
     const bed=ctx.createRadialGradient(x,z,.18,x,z,.84);
     bed.addColorStop(0,'#141414');bed.addColorStop(1,'#14141400');
     ctx.save();ctx.fillStyle=bed;ctx.fillRect(x-.87,z-.87,1.74,1.74);
     ctx.translate(x,z);ctx.scale(l,l);ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(0,0);
     ctx.quadraticCurveTo(6.66,31.71,b*bend+13.32,-c*bend+63.43);
     ctx.lineWidth=.36;ctx.stroke();
     if(z+h*4.88>96){ctx.restore();return}
     ctx.beginPath();
     for(const rib of shadows){
       for(let n=0;n<rib.length;n++){
         const [u,v,w,r]=rib[n],X=u*b+w*c+1.025*v,Z=w*b-u*c+4.88*v;
         if(n===0)ctx.moveTo(X,Z);
         else{
           ctx.lineTo(X,Z);
           if(n<rib.length-1)for(const side of [-1,1]){
             ctx.lineTo(X+side*r*.68-.45*r,Z-r*2.88);ctx.moveTo(X,Z)
           }
         }
       }
     }
     ctx.strokeStyle='#363636';ctx.lineWidth=.24;ctx.stroke();ctx.restore()
   });
   staticGroups(T,scene,g,mat,palms,compact?90:0)
 }
}
