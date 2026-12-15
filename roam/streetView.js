// The city will be released before the player can see out of the room.
// Borrow the outgoing scene once and keep only this view of the parked cars.
export function streetView(T,renderer,city,z,near,fov=70){
 const target=renderer.getRenderTarget(),hook=city.onBeforeRender,shadows=renderer.shadowMap.autoUpdate;
 const width=city.userData.lowPower?608:960;
 const outside=new T.WebGLRenderTarget(width,width/2);
 const eye=new T.PerspectiveCamera(fov,2,near,418);
 eye.position.set(5.29,2.02,z);eye.rotation.set(-.24,Math.PI/2,0,'YXZ');
 try{
   // Keep the last road reflection and sun map. Redrawing the mirror
   // here would resize its buffers and launch a second exterior pass.
   city.onBeforeRender=()=>{};renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(outside);
   if(renderer.getContext().isContextLost()){outside.dispose();return}
   renderer.render(city,eye);
   return outside
 }catch(e){
   outside.dispose();console.warn('Street view unavailable',e)
 }finally{
   renderer.setRenderTarget(target);city.onBeforeRender=hook;renderer.shadowMap.autoUpdate=shadows
 }
}
