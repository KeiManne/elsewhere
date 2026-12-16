// Keep the red cancellation over bare paper. The original photo fills that area.
export function margin(scene){
 let margin,print
 scene.traverse(o=>{
  if(o.geometry?.parameters?.width===.419&&o.material?.map?.image?.width===192)margin=o
  if(o.geometry?.parameters?.width===1.302&&o.geometry?.parameters?.height===.732)print=o
 })
 if(!margin||!print)throw Error('Missing postal die')
 print.scale.x=.74;print.position.x=.176
 margin.material.opacity=.97
 const map=margin.material.map,c=map.image.getContext('2d')
 c.globalCompositeOperation='source-atop';c.fillStyle='#ab2b1b';c.fillRect(0,0,192,192)
 c.globalCompositeOperation='destination-out'
 for(let i=0;i<1300;i++){
  c.globalAlpha=.07+.51*Math.abs(Math.cos(i*.79))
  c.fillRect(95+95*Math.cos(i*172.36),95+95*Math.sin(i*475.8),1+i%3,.5+i%2)
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over';map.needsUpdate=true
 const cylinder=margin.parent.parent.children.find(o=>o.isGroup&&Math.abs(o.position.x+.436)<.001&&Math.abs(o.position.z+.065)<.001)
 if(!cylinder)throw Error("Press head not on its shaft")
 // Release the spring sooner so the ink is visible during the short macro take.
 return (cam,t)=>{
    const r=Math.min(1,Math.max(0,(52.5*t-22.6)/11.8))
    if(r)cylinder.position.y=1.557+.357*r*r*(3-2*r)
 }
}
