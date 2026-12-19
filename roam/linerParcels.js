// The twelfth piece of fruit is on the bar. The ends fold into the stem
// and the lobes are shallow enough to catch the light without looking cut.
export function mandarin(T,segments=36){
 const fruit=new T.SphereGeometry(.5,segments,Math.round(segments*2/3));
 const p=fruit.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);
   const ribs=1+.018*Math.cos(10*Math.atan2(z,x))*Math.min(1,4*r);
   p.setXYZ(i,x*ribs,y*(1-.101*Math.exp(-132*r*r)),z*ribs)
 }
 fruit.computeVertexNormals();
 return fruit
}

export function spool(T){
 const shell=new T.Shape();
 shell.absarc(0,0,.3055,0,2*Math.PI,false);
 for(let i=0;i<6;i++){
   const a=i*Math.PI/3,hole=new T.Path();
   hole.absarc(.181*Math.cos(a),.181*Math.sin(a),.068,0,2*Math.PI,true);
   shell.holes.push(hole)
 }
 const flange=new T.ExtrudeGeometry(shell,{curveSegments:12,depth:.015,bevelSegments:1,bevelSize:.002,bevelThickness:.002});
 return flange.rotateX(-Math.PI/2)
}

// A rolled paper tube pinched into two crimped seals. The printed stock
// follows the bag's actual surface, right into the folds at the shoulder.
export function packet(T,label=false){
 const bag=new T.PlaneGeometry(1,1,label?8:32,label?8:24);
 const {uv,position:p}=bag.attributes;
 for(let i=0;i<p.count;i++){
   const u=uv.getX(i)-.5,v=uv.getY(i)-.5;
   const a=u*(label?1.14:2*Math.PI),z=-v*(label?.32:.726);
   const turn=Math.sin(a),top=Math.cos(a);
   const pinch=Math.min(1,Math.max(0,(Math.abs(z)-.164)/.16));
   const seam=pinch*pinch*(3-2*pinch);
   const crease=.011*Math.sin(17*a+z*18)+.009*Math.cos(29*a-4*z);
   const side=Math.sign(turn)*Math.abs(turn)**.63;
   const x=side*(.177-.009*seam+.007*Math.cos(27*z+2*a)*pinch);
   const y=Math.sign(top)*Math.abs(top)**.62*(.156-.152*seam)+
     crease*(.18+pinch)*(1-.74*seam)-.088*seam+.006*Math.sin(13*z+3*a);
   p.setXYZ(i,x,y+(label?.004:0),z)
 }
 bag.computeVertexNormals();return bag
}

// Use the last square of the existing lid label as the die for the sleeve,
// fruit tray, coffee bags and spools. None of them need a second texture.
export function waybill(ctx,j,title,mark){
 const tone=['#993523','#516935','#194840','#255384'][j],paper='#f0dfb9',ink='#271c18';
 ctx.save();ctx.translate(0,256*j);
 ctx.fillStyle=paper;ctx.fillRect(0,0,1024,256);
 const text=(font,c,word,x,y,w)=>{
   ctx.fillStyle=c;ctx.font=font;ctx.fillText(word,x,y,w)
 };
 ctx.fillStyle=tone;ctx.fillRect(19,21,14,214);ctx.fillRect(58,144,671,4);
 text('bold 29px monospace',tone,'POSTAL HOLD     /     BAY 0'+[1,3,5,6][j],61,50,666);
 text('bold 88px Georgia',ink,title,56,126,684);
 text('bold 45px monospace',ink,mark,59,211,678);
 ctx.translate(768,0);
 ctx.fillStyle=tone;ctx.fillRect(0,0,256,256);
 ctx.strokeStyle=paper;ctx.lineWidth=4;ctx.strokeRect(12,12,232,232);
 ctx.textAlign='center';
 function disk(c,x,y,r){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
 if(j===0){
   disk(ink,128,128,99);disk(paper,128,128,41);disk(tone,128,128,13);
   text('italic bold 53px Georgia',paper,'Chiefs',128,81,154);
   text('bold 27px monospace',paper,'45 RPM',128,199,117)
 }else if(j===1){
   disk('#f48c21',128,142,63);
   ctx.fillStyle=paper;ctx.beginPath();ctx.ellipse(150,67,38,17,-.48,0,Math.PI*2);ctx.fill();
   text('bold 86px Georgia',ink,'12',128,170,100)
 }else if(j===2){
   disk('#ffb035',112,101,51);disk(tone,130,85,47);
   text('bold 29px Georgia',paper,'✦',173,105,45);
   text('bold 29px monospace',paper,'NIGHT SHIFT',128,191,199);
   text('bold 28px monospace','#ffbf63','D E C A F',128,222,171)
 }else{
   disk(paper,128,128,97);disk(ink,128,128,88);disk(paper,128,128,81);
   text('bold 112px Georgia',ink,'01',128,162,130)
 }
 ctx.restore()
}

export function seals(T,j,stand,tag){
 const coffee=j===2;
 const shape=coffee?packet(T,true):j===1?new T.PlaneGeometry(.157,.147):new T.CircleGeometry(j?.081:.103,40);
 const {uv}=shape.attributes;
 for(let i=0;i<uv.count;i++){
   uv.setXY(i,.754+.242*uv.getX(i),1-(j+.982-.964*uv.getY(i))*.25)
 }
 const copies=coffee?[-1,0,1]:j===3?[-1,1]:[0];
 const seals=new T.InstancedMesh(shape,tag,copies.length);
 const pose=new T.Object3D();
 for(const [index,s] of copies.entries()){
   if(!coffee)pose.rotation.x=-Math.PI/2;
   if(!j)pose.position.set(.207,1.14,.01);
   if(j===1)pose.position.set(.46,1.047,.258);
   if(coffee)pose.position.set(.389*s,1.219,0);
   if(j===3)pose.position.set(.315*s,1.235,0);
   pose.updateMatrix();seals.setMatrixAt(index,pose.matrix)
 }
 seals.visible=false;stand.add(seals);
 return seals
}
