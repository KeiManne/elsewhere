// Product sizes in metres. The same print run supplies the coolers, the
// timber cabinets and the little price strips along the two gondolas.
const {PI,sin,cos,pow}=Math;
function press(T){
 const paper=document.createElement('canvas');paper.width=1024;paper.height=768;
 const c=paper.getContext('2d'),ivory='#fff2ce';
 c.textAlign='center';c.textBaseline='middle';
 const inks=['#af251e','#246868','#6d2d46','#da6619','#172b48','#255743','#eac462','#ece6d3'];
 const accent=[ivory,'#ccf7ed','#ffbe94',ivory,'#ffc974','#fff6da','#792410','#123f5c'];
 const tints=['#542313','#163731','#391622','#754115','#183444','#192e15','#6a471e','#516665'];
 function rect(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
 function oval(x,y,w,h,a,ink){c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,a,0,2*PI);c.fill()}
 function type(value,y,face,ink,width=112){
   c.fillStyle=ink;c.font=face;c.fillText(value,64,y,width)
 }
 for(let i=0;i<8;i++){
   const ink=inks[i],light=accent[i];
   c.save();c.translate(i*128,0);
   rect(0,0,128,192,ink);
   if(i%2){
     for(let n=-5;n<6;n++)rect(11*n+62,16,3,154,light+'34');
     oval(64,88,53,59,0,light);oval(64,88,50,56,0,ink)
   }else{
     oval(64,110,39,39,0,light);
     for(let j=0;j<6;j++)rect(12,110+j*7,106,2+j*.67,ink);
     rect(4,14,120,3,light);rect(4,177,120,2,light)
   }
   const name=['PIP','Tide','Jam','SUN','No. 8','Lido','Jetty','Salt'][i];
   type(name,i%2?87:51,i%2?'italic bold 48px Georgia':'900 57px Arial',light,102);
   type(['COLA','TONIC','CHERRY','ORANGE','COFFEE','LEMON','GINGER','SODA'][i],159,'bold 15px monospace',light);
   c.translate(0,192);
   // A glass shoulder, a neck band and a paper label with two borders.
   const foil=i%3?'#c09852':'#bb3821';
   rect(0,0,128,192,tints[i]);rect(0,0,128,11,foil);rect(0,22,128,6,foil);
   const base=i%3===0?ink:ivory,copy=i%3===0?ivory:ink;
   rect(0,73,128,88,base);rect(4,76,120,2,foil);rect(4,155,120,2,foil);
   if(i%2)oval(64,78,32,15,0,base);
   oval(64,92,10,8,0,foil);type('N',93,'bold 13px Georgia',base);
   type(['Pacific','Cape','Volga','Old Jetty','Kite','San Oro','Marl','Field'][i],116,'bold 27px Georgia',copy);
   type('Nº '+(1962+i*7%32),139,'bold 12px Georgia',copy);
   c.translate(0,192);
   rect(0,0,128,192,ink);
   for(let k=0;k<128;k+=4){
     rect(k,0,2,11,'#ffedc983');rect(k,180,2,11,'#ffedc983')
   }
   oval(64,117,51,47,.3,i%2?'#cc5424':'#f6b82a');
   for(let j=0;j<4;j++){
     const x=40+j*15,y=114+8*sin(j*2+i),a=j*1.25;
     oval(x,y+3,27,14,a,'#b75421');oval(x,y,26,13,a,'#ffce68');oval(x,y,24,10,a,'#ffdd76');
     for(let k=0;k<11;k++)oval(x+11*cos(k),y+8*sin(k*k),1.8,1,k,'#80391e91')
   }
   c.save();c.translate(64,51);c.rotate(-.083);c.translate(-64,-51);
   type(['SPICY','Rollers','Surf','Rollers','Surf','Twists','Rollers','Tides'][i],52,
     i%3===0?'900 38px Arial':'italic bold 43px Georgia',light,110);c.restore();
   type(['CHILLI','LIME','BBQ','CHEDDAR','SEA SALT','HERB','ORIGINAL','VINEGAR'][i],169,'bold 15px Arial',light);
   c.translate(0,192);
   rect(0,0,128,192,ivory);
   rect(0,0,128,47,i%2?'#cc351b':'#173933');
   type(i%2?'SPECIAL':'EACH',26,'bold 23px Arial',ivory);
   type(['$1.85','$2.50','$3.20','$1.99','$2.00','$3.75','$1.25','99¢'][i],102,'900 53px Arial','#291d17');
   for(let j=0;j<24;j++)rect(12+j*4,147,(j*i)%3+1,30,'#241e18');
   c.restore()
 }
 const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return map
}

// [height, radius, reflected light]. The bag is pinched nearly flat at
// both seams. Its creases catch the light as the player walks past it.
const can=[[0,.88,.17],[.043,1,.48],[.092,1,0],[.88,1,0],[.956,.85,.4],[.984,.92,.92],[1,0,.36]];
const glass=[[0,.83,0],[.041,1,0],[.59,1,0],[.67,.91,0],[.796,.395,0],[.945,.366,0],[.955,.456,.21],[.995,.446,.12],[1,0,.16]];
const bag=[[0,.96,0],[.056,.99,.035],[.17,.88,0],[.44,.91,0],[.68,.89,0],[.941,1,.05],[1,.98,0]];
const tag=[[0,1,0],[1,1,0]];

function profile(T,shape){
 const ticket=shape===tag,foil=shape===bag;
 const n=ticket?1:foil?12:10,pos=[],uv=[],index=[],glaze=[],shading=[];
 for(let j=0;j<=n;j++){
   const phase=j/n,b=(phase-.5)*PI*2,curve=sin(b),face=cos(b);
   for(const [k,[v,r,rim]] of shape.entries()){
     const fold=sin(23*phase+v*18)*cos(44*phase-7*v);
     const spread=foil?Math.min(1,5*v,5*(1-v)):.999;
     const x=ticket?2*phase-1:r*(foil?Math.sign(curve)*pow(Math.abs(curve),.63):curve);
     const z=ticket?0:r*(foil?(.04+.93*spread)*(face+.084*fold):face);
     pos.push(x,v+(foil?.016*fold:0),z);
     const u=ticket?phase:Math.max(.04,Math.min(.96,(phase-.5)*2.35+.5));
     uv.push(u,v);
     shading.push(ticket?1:(.52+.46*face+.11*curve+(.12*fold)*(foil?1:0))*(.56+.44*Math.min(1,v*3)));
     glaze.push(rim+(foil?.035*fold:0));
     if(j<n&&k<shape.length-1){
       const a=j*shape.length+k,d=a+shape.length;
       index.push(a,d,a+1,a+1,d,d+1)
     }
   }
 }
 const geo=new T.BufferGeometry();
 for(const [name,data,size] of [['position',pos,3],['uv',uv,2],['glaze',glaze,1],['shade',shading,1]])geo.setAttribute(name,new T.Float32BufferAttribute(data,size));
 const full=index.length;
 geo.setIndex(index);geo.computeVertexNormals();
 // At street distance a bottle cap is smaller than a pixel. Reuse the
 // printed vertices and UV seams, skipping the narrow rings and folds.
 if(!ticket){
   const bands=foil?[0,3,6]:shape===can?[0,3,4,6]:[0,2,4,7,8];
   const step=foil?2:1;
   for(let j=0;j<n;j+=step)for(let k=1;k<bands.length;k++){
     const a=j*shape.length+bands[k-1],b=j*shape.length+bands[k],d=step*shape.length;
     index.push(a,a+d,b,b,a+d,b+d)
   }
   geo.setIndex(index)
 }
 geo.setDrawRange(0,full);
 return {geo,full,specimens:[]}
}

export function stock(T,room){
 const groups=[can,glass,bag,tag].map(shape=>profile(T,shape));
 const material=new T.MeshBasicMaterial({map:press(T),toneMapped:false});
 material.userData.shop=true;
 material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float shade,glaze;attribute vec2 edition;varying vec3 glint,printPoint,shopEye;varying vec2 ink;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     printPoint=(instanceMatrix*vec4(position,1.)).xyz;
     glint=normalize(mat3(instanceMatrix)*normal);
     ink=vec2(shade,glaze);
     shopEye=cameraPosition-(modelMatrix*vec4(printPoint,1.)).xyz;
     vMapUv=(edition+uv*.942+.029)*vec2(.125,.25);
   `);
   shader.fragmentShader='varying vec3 glint,printPoint,shopEye;varying vec2 ink;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 p=printPoint;
     vec3 eye=normalize(shopEye);
     vec3 v=vec3(eye.z,eye.y,-eye.x);
     vec3 ref=reflect(-v,normalize(glint));
     float strip=pow(max(.0,dot(ref,normalize(vec3(-.39,.36,.884)))),22.);
     float front=pow(max(.0,dot(ref,normalize(vec3(.12,.5,.86)))),10.);
     float rack=smoothstep(4.8,5.46,abs(p.x));
     float cold=1.-smoothstep(-3.75,-3.18,p.z);
     vec3 luminous=mix(vec3(1.02,.959,.824),vec3(.84,1.13,1.46),cold);
     float pool=(.37+.44*smoothstep(.18,1.49,p.y))*(1.-.45*rack);
     float cap=smoothstep(.23,.37,mod(p.y-.228,.372));
     pool*=1.-.69*cap*rack;
     diffuseColor.rgb*=luminous*pool*(.18+.94*max(0.,ink.x));
     diffuseColor.rgb+=luminous*(max(0.,ink.y)*(.24+.59*ink.x)+strip*.62+front*.083);
   `)
 };
 const d=new T.Object3D();
 function place(type,sku,x,y,z,a,w,h,depth){
   d.position.set(x,y,z);d.rotation.set(0,a,0);d.scale.set(w,h,depth);d.updateMatrix();
   groups[type].specimens.push({matrix:d.matrix.clone(),sku})
 }
 function finish(){
   for(const [type,{geo,full,specimens}] of groups.entries()){
     const offset=new Float32Array(specimens.length*2);
     const mesh=new T.InstancedMesh(geo,material,specimens.length);
     if(geo.index.count>full)mesh.onBeforeRender=(_renderer,_scene,camera)=>{
       if(camera.position.distanceToSquared(room.position)>18*18)geo.setDrawRange(full,geo.index.count-full);
       else geo.setDrawRange(0,full)
     };
     specimens.forEach(({matrix,sku},i)=>{
       mesh.setMatrixAt(i,matrix);offset[2*i]=sku;offset[2*i+1]=3-type
     });
     geo.setAttribute('edition',new T.InstancedBufferAttribute(offset,2));
     room.add(mesh)
   }
 }
 return {
   drink(i,x,y,z,a,tall=false){place(+tall,i,x,y,z,a,tall?.048:.054,tall?.29:.183,tall?.048:.054)},
   packet(i,x,y,z,a){place(2,i,x,y,z,a,.109,.296,.06)},
   price(i,x,y,z,a){place(3,i,x,y,z,a,.061,.053,1)},finish
 }
}
