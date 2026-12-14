// The rematch prize sits on reception. Keep the print local to this save.
export function gymCoffee(T,scene,api){
 const can=document.createElement('canvas');can.width=768;can.height=320;
 const c=can.getContext('2d'),name=api.player==='Guest'?'Keith':api.player;
 c.fillStyle='#f8e9c8';c.fillRect(0,0,768,320);c.fillStyle='#134b87';
 c.fillRect(0,0,768,38);c.fillRect(0,277,768,14);c.fillRect(0,306,768,14);
 c.translate(384,171);c.rotate(-.11);c.textAlign='center';
 c.font='bold italic 56px "Bradley Hand",cursive';c.fillText(name,0,0,230);
 c.beginPath();c.moveTo(-64,17);c.quadraticCurveTo(84,4,93,17);c.lineWidth=5;c.strokeStyle=c.fillStyle;c.stroke();
 c.font='bold 22px sans-serif';c.fillText('OAT     /     PHIL',0,68);
 const print=new T.CanvasTexture(can);print.colorSpace=T.SRGBColorSpace;print.anisotropy=4;
 const root=new T.Group();root.position.set(-3.5,1.083,-2.2);scene.add(root);
 const cup=new T.Group(),lid=new T.Group();root.add(cup,lid);
 const paper=new T.MeshStandardMaterial({map:print}),rim=new T.MeshStandardMaterial({color:0xffedcb});
 const blue=new T.MeshStandardMaterial({color:0x123255,roughness:.32});
 const coffee=new T.MeshStandardMaterial({color:0xa9622f,roughness:.21});
 function part(parent,geo,m,y){
   const o=new T.Mesh(geo,m);parent.add(o);o.position.y=y;o.receiveShadow=true;
   return o
 }
 function ring(g,r,t,m,y){part(g,new T.TorusGeometry(r,t,7,40),m,y).rotation.x=Math.PI/2}
 const wall=part(cup,new T.CylinderGeometry(.052,.039,.136,40,1,true),paper,.068);
 wall.rotation.y=1.474;
 ring(cup,.039,.002,rim,0);ring(cup,.052,.0028,rim,.136);
 part(cup,new T.CylinderGeometry(.051,.039,.129,40),coffee,.0645);
 ring(cup,.046,.002,rim,.129);
 part(lid,new T.CylinderGeometry(.055,.056,.01,40),blue,.005);
 part(lid,new T.CylinderGeometry(.049,.052,.011,40),blue,.014);
 ring(lid,.045,.005,blue,.02);
 part(lid,new T.SphereGeometry(.004,8,5),coffee,.024).position.x=.046;
 const shade=part(root,new T.CircleGeometry(.054,32),new T.MeshBasicMaterial({color:0x281c14,transparent:true,opacity:.49,depthWrite:false}),0);
 shade.rotation.x=-Math.PI/2;
 const grips=[new T.Vector3(),new T.Vector3()];
 const clamp=t=>Math.min(1,Math.max(0,t));
 const ease=t=>clamp(t)**2*(3-2*clamp(t));
 const pending=()=>api.has('phil-coffee')&&!api.has('phil-lid');
 function place(age){
   // The gloves meet the cup, squeeze its rim and flick the lid onto the desk.
   const grasp=ease((age-.63)/.53)-ease((age-2.57)/.44);
   const rise=.112*(ease((age-1.14)/.39)-ease((age-2.15)/.36));
   const squeeze=ease((age-1.31)/.21)*(.29-.21*ease((age-2.43)/.35));
   cup.position.y=rise;cup.scale.set(1+squeeze*.51,1,1-squeeze);
   shade.material.opacity=.49-rise*3;shade.scale.setScalar(1+rise*2);
   const u=clamp((age-1.48)/.467),hop=clamp((age-1.947)/.16);
   const top=.132+rise;
   lid.position.set(-.174*u,top*(1-u)+u*(1-u)*1.01+.058*hop*(1-hop),.266*u+.038*hop);
   lid.rotation.set(-.48*Math.sin(u*Math.PI),u*3.21,Math.PI*2*u+.23*Math.sin(hop*Math.PI));
   for(let i=0;i<2;i++)grips[i].set((i?1:-1)*(.154-.05*squeeze),1.167+rise,-.55);
   return grasp
 }
 function reset(){root.visible=api.has('phil-coffee');if(root.visible)place(pending()?0:4)}
 reset();
 return {spot:root.position,pending,reset,grips,place}
}
