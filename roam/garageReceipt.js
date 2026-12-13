// The sheet in the case, the copy in the player's hand and the copy in
// the job inventory come from the same print. Generate it on the first ride.
export function printReceipt(){
 const paper=document.createElement('canvas');paper.width=640;paper.height=966;
 const c=paper.getContext('2d'),ink='#30282b',red='#a13222';
 c.beginPath();
 for(let i=0;i<=80;i++)c.lineTo(i*8,12-(i%2)*8);
 for(let i=80;i>=0;i--)c.lineTo(i*8,950+(i%2)*9);
 c.closePath();c.clip();
 const roll=c.createLinearGradient(0,0,640,0);
 for(const [p,col] of [[0,'#dad0b5'],[.1,'#fff4d5'],[.42,'#fff6de'],[.74,'#f8edd3'],[1,'#e3cfae']])roll.addColorStop(p,col);
 c.fillStyle=roll;c.fillRect(0,0,640,966);c.fillStyle=ink;
 const line=(x,y,str,font,align='left')=>{c.font=font;c.textAlign=align;c.fillText(str,x,y)};
 const mono='bold 31px monospace';
 const rule=y=>{for(let i=0;i<36;i++)c.fillRect(52+i*15,y,10,3)};
 line(320,126,'Lucky’s Garage','italic bold 70px Georgia','center');
 line(320,172,'SOUTH BEACH   /   PORT NAMI','bold 26px monospace','center');
 rule(201);
 line(52,262,'JOB  0818',mono);line(588,262,'B. ORLOV',mono,'right');
 line(52,319,'Nissan Altima',mono);line(588,319,'KM',mono,'right');
 rule(359);
 for(const [i,text] of ['Remove dent','Put dent back'].entries()){
   line(52,430+i*56,text,mono);line(588,430+i*56,'$180.00',mono,'right')
 }
 rule(531);line(52,605,'BALANCE DUE',mono);line(588,605,'$360.00','bold 42px monospace','right');
 // The carbon copy creased across the total, just above Eli's pencil.
 const fold=c.createLinearGradient(0,622,0,658);
 fold.addColorStop(0,'#78573d00');fold.addColorStop(.46,'#78573d48');fold.addColorStop(.49,'#ffffffae');fold.addColorStop(1,'#ffffff00');
 c.fillStyle=fold;c.fillRect(0,620,640,42);
 c.save();c.translate(69,740);c.rotate(-.042);c.fillStyle='#2e455a';
 line(0,0,'He liked it better before.','italic 39px Georgia');
 line(35,68,'Eli','italic bold 46px Georgia');
 c.strokeStyle='#384a65';c.lineWidth=3;
 c.beginPath();c.moveTo(21,78);c.quadraticCurveTo(74,67,146,72);c.stroke();c.restore();
 c.save();c.translate(479,814);c.rotate(-.132);c.fillStyle=c.strokeStyle=red;c.lineWidth=5;
 c.strokeRect(-107,-40,214,80);c.lineWidth=2;c.strokeRect(-99,-32,198,64);
 line(0,14,'UNPAID','bold 42px monospace','center');c.restore();
 for(let i=0;i<5700;i++){
   c.fillStyle=i%3?'#a46d3c17':'#fff4d647';
   c.fillRect((i*751.9)%641,(Math.imul(i,1774721)>>>0)%966,i%5+1,1)
 }
 return paper
}

export function garageReceipt(T,room){
 const map=new T.CanvasTexture(printReceipt());map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mesh=new T.Mesh(new T.PlaneGeometry(.28,.423,1,8),new T.MeshBasicMaterial({map,alphaTest:.5,side:T.DoubleSide,toneMapped:false}));
 const surface=mesh.geometry.attributes.position;
 for(let i=0;i<surface.count;i++)surface.setZ(i,.122*surface.getY(i)**2);
 room.add(mesh);
 const home=new T.Vector3(-3.118,.906,2.777),rest=new T.Quaternion().setFromEuler(new T.Euler(-.927,-.04,-.06));
 const grip=new T.Quaternion().setFromEuler(new T.Euler(-.04,.061,.041));
 let amount=0;
 function show(camera,reading,instant,dt){
   amount=instant?+reading:Math.max(0,Math.min(1,amount+dt*(reading?3.29:-4.66)));
   const k=amount*amount*(3-2*amount);
   // Centre on the lens, above the interact button, at any aspect ratio.
   const depth=.78,span=2*depth*Math.tan(camera.fov*Math.PI/360);
   const scale=span*Math.min(.585/.423,.796*camera.aspect/.28);
   mesh.position.set(0,span*.044,-depth).applyQuaternion(camera.quaternion).add(camera.position).lerp(home,1-k);
   mesh.position.y+=.344*Math.sin(Math.PI*k);
   mesh.quaternion.copy(camera.quaternion).multiply(grip).slerp(rest,1-k);
   mesh.scale.setScalar(1+(scale-1)*k)
 }
 return show
}
