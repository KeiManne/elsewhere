import screen from './desktop.jpg';
export function terminal(T,scene,x=2.55,y=.743,z=2.04){
 const root=new T.Group();root.position.set(x,y,z);root.rotation.y=-1.59;scene.add(root);
 const shell=0xb4a68e,trim=0x2d2121;
 const cube=new T.BoxGeometry(),keys=[],matrix=new T.Object3D();
 function block(x,y,z,w,h,d,tint){
   matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.updateMatrix();
   keys.push([matrix.matrix.clone(),new T.Color(tint)])
 }
 block(0,.035,0,.54,.07,.375,trim);block(0,.316,0,.606,.514,.44,shell);
 block(0,.36,.222,.54,.37,.017,trim);block(.135,.127,.222,.22,.017,.019,trim);
 for(let j=0;j<6;j++)block(-.201+j*.023,.129,.222,.012,.036,.018,trim);
 block(0,.023,.398,.54,.046,.192,shell);
 for(let j=0;j<4;j++)for(let i=0;i<12;i++)block((i-5.5)*.043,.051,.34+.04*j,.038,.022,.032,i===11&&j===2?0xc02910:0x685c52);
 for(let i=0;i<6;i++)block(0,.574,-.17+i*.021,.39,.005,.007,trim);
 const machine=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.65}),keys.length);
 keys.forEach(([m,c],i)=>{machine.setMatrixAt(i,m);machine.setColorAt(i,c)});
 root.add(machine);
 const map=new T.TextureLoader().load(screen);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const face=new T.Mesh(new T.PlaneGeometry(.491,.319),new T.MeshBasicMaterial({map,toneMapped:false}));
 face.position.set(0,.36,.235);root.add(face);
 const lamp=new T.PointLight(0xffb368,.37,1.91);
 lamp.position.set(0,.49,.59);root.add(lamp);
 return new T.Vector3(x,y+.36,z)
}
