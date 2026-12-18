// One street-wide instance list makes a single visible tree draw the
// entire avenue. Divide fixed placements once, leaving the renderer to
// cull each patch independently for the eye, its reflection and the sun.
function groupByCell(items,cell){
 const patches=new Map();
 for(const item of items){
   const m=item[0].elements;
   const key=Math.floor(m[12]/cell)+','+Math.floor(m[14]/cell);
   if(!patches.has(key))patches.set(key,[]);
   patches.get(key).push(item)
 }
 return patches.values()
}

export function staticGroups(T,parent,geometry,material,items,cell,cast=false,receive=cast){
 for(const group of cell?groupByCell(items,cell):[items]){
   const mesh=new T.InstancedMesh(geometry,material,group.length);
   group.forEach(([matrix,colour],i)=>{
     mesh.setMatrixAt(i,matrix);
     if(colour)mesh.setColorAt(i,colour)
   });
   mesh.castShadow=cast;mesh.receiveShadow=receive;
   parent.add(mesh)
 }
}
