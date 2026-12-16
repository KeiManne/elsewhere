import * as T from 'three'
export function lightning(scene,mode){
 let key,flare
 scene.traverse(o=>{
  if(o.isPointLight&&o.color.getHex()===0x95c1ff)key=o
  if(o.isSprite&&o.material?.color?.getHex()===0xb6acff)flare=o
 })
 if(mode==='squall'){
  const lamp=new T.PointLight(0xff2206,31,5,1.53)
  lamp.position.set(-13.74,2.852,-5.861)
  scene.add(lamp)
  return (cam,t)=>{
   if(key)key.intensity=.121+.0481*t
  }
 }
 if(!flare)throw Error('Storm not found')
 const port=new T.Group(), hot=new T.MeshBasicMaterial({color:0xff7826,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 hot.color.multiplyScalar(12.8)
 const sparks=new T.InstancedMesh(new T.SphereGeometry(1,5,3),hot,720)
 sparks.frustumCulled=false
 scene.add(port);port.add(sparks)
 const v=new T.Vector3(),up=new T.Vector3(0,1,0),m=new T.Object3D()
 let seed=844
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const trail=Array.from({length:sparks.count},(_,i)=>{
  const a=random()*6.283, speed=1.42+random()**2*9.18
  return {x:speed*Math.sin(a),y:random()**2*11.85+.23,z:speed*Math.cos(a),delay:random()**3*.218,life:.311+.562*random(),w:.0077+.0171*random()**2}
 })
 const light=new T.PointLight(0xffc96f,0,4,1.7);port.add(light);light.position.y=.28
 return (cam,t)=>{
  if(flare.visible&&flare.position.y<.3)flare.getWorldPosition(port.position)
  const dt=(75.5*t-32.22)/60
  port.visible=dt>=0&&port.position.y>0&&port.position.y<.3
  if(!port.visible)return
  light.intensity=129*Math.exp(-15*dt)
  let count=0
  for(const s of trail){
   const age=dt-s.delay
   if(age<0||age>s.life)continue
   const dist=(1-Math.exp(-1.68*age))/1.68, u=1-age/s.life
   m.position.set(dist*s.x,dist*s.y-5*age*age,dist*s.z)
   if(m.position.y<0)continue
   v.set(s.x,s.y-11.7*age,s.z);const len=v.length()
   m.quaternion.setFromUnitVectors(up,v.normalize())
   m.scale.set(s.w*u,.0096*len*u,s.w*u);m.updateMatrix()
   sparks.setMatrixAt(count++,m.matrix)
  }
  sparks.count=count;sparks.instanceMatrix.needsUpdate=true
 }
}
