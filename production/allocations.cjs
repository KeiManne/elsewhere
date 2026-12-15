// Approximate live WebGL storage in bytes. Counts allocations requested by
// the page, not driver copies, the backbuffer, padding or pending GPU work.
// Reading bindings can block. Keep this out of frame-time measurements.
module.exports=function allocations(){
 const gl=WebGL2RenderingContext.prototype,live=new WeakMap(),missing=new Set();
 const labels=new WeakMap(),totals=new Map(),mutable=new WeakMap();
 const bytes={buffer:0,texture:0,renderbuffer:0};
 let peak=0;
 function assign(item,kind,total,label){
   if(!item)return;
   const old=live.get(item)||0,prev=labels.get(item);
   if(prev)totals.set(prev,totals.get(prev)-old);
   if(label){totals.set(label,(totals.get(label)||0)+total);labels.set(item,label)}
   bytes[kind]+=total-old;
   live.set(item,total);
   peak=Math.max(peak,bytes.buffer+bytes.texture+bytes.renderbuffer)
 }
 function after(name,account){
   const run=gl[name];
   gl[name]=function(...args){
     const value=run.apply(this,args);account.call(this,...args);return value
   }
 }
 function size(context,format){
   const c=context;
   if([c.R8,c.ALPHA,c.LUMINANCE,c.RED].includes(format))return 1;
   if([c.RG8,c.R16F,c.DEPTH_COMPONENT16,c.RGBA4,c.RGB565,c.RGB5_A1].includes(format))return 2;
   if([c.RGB8,c.SRGB8,c.RGB].includes(format))return 3;
   if([c.RGBA,c.RGBA8,c.SRGB8_ALPHA8,c.R32F,c.RG16F,c.DEPTH_COMPONENT24,c.DEPTH24_STENCIL8,c.DEPTH_COMPONENT32F,c.R11F_G11F_B10F].includes(format))return 4;
   if([c.RGBA16F,c.RG32F].includes(format))return 8;
   if(c.RGBA32F===format)return 16;
   missing.add(format);return 0
 }
 function cube(gl,target){
   return target===gl.TEXTURE_CUBE_MAP||target>=gl.TEXTURE_CUBE_MAP_POSITIVE_X&&target<=gl.TEXTURE_CUBE_MAP_NEGATIVE_Z
 }
 function bound(gl,target){
   const binding=cube(gl,target)?gl.TEXTURE_BINDING_CUBE_MAP:target===gl.TEXTURE_3D?gl.TEXTURE_BINDING_3D:target===gl.TEXTURE_2D_ARRAY?gl.TEXTURE_BINDING_2D_ARRAY:gl.TEXTURE_BINDING_2D;
   return gl.getParameter(binding)
 }
 function texture(target,levels,format,w,h,d=1){
   levels=Math.floor(levels);
   const label=w+'x'+h+(d>1?'x'+d:'')+' '+format+'/'+levels;
   let pixels=0;
   for(let i=0;i<levels;i++){
     pixels+=w*h*d;w=Math.max(1,w>>1);h=Math.max(1,h>>1);
     if(target===this.TEXTURE_3D)d=Math.max(1,d>>1)
   }
   assign(bound(this,target),'texture',pixels*size(this,format)*(cube(this,target)?6:1),label)
 }
 // Render targets allocate their base with texImage2D. The mip chain
 // appears on the first generateMipmap, unlike immutable texture storage.
 function base(target,format,w,h,d=1){
   const image=bound(this,target);
   if(!image||!w||!h)return;
   mutable.set(image,[format,w,h,d]);
   texture.call(this,target,1,format,w,h,d)
 }
 after('generateMipmap',function(target){
   const image=bound(this,target),args=mutable.get(image);
   if(!args)return;
   const [,w,h,d]=args;
   texture.call(this,target,1+Math.floor(Math.log2(Math.max(w,h,target===this.TEXTURE_3D?d:1))),...args);
   mutable.delete(image)
 });
 after('texStorage2D',texture);after('texStorage3D',texture);
 after('texImage2D',function(target,level,format,w,h,...args){
   if(level)return;
   if(args.length===1){w=args[0]?.width;h=args[0]?.height}
   base.call(this,target,format,w,h)
 });
 after('texImage3D',function(target,level,format,w,h,d){
   if(!level)base.call(this,target,format,w,h,d)
 });
 after('bufferData',function(target,source,usage,start=0,length){
   const bindings={[this.ARRAY_BUFFER]:this.ARRAY_BUFFER_BINDING,[this.ELEMENT_ARRAY_BUFFER]:this.ELEMENT_ARRAY_BUFFER_BINDING,[this.UNIFORM_BUFFER]:this.UNIFORM_BUFFER_BINDING};
   if(!bindings[target]){missing.add(target);return}
   const unit=source?.BYTES_PER_ELEMENT||1;
   assign(this.getParameter(bindings[target]),'buffer',typeof source==='number'?source:length?unit*length:source.byteLength-start*unit)
 });
 function surface(target,format,w,h){
   const n=this.getRenderbufferParameter(target,this.RENDERBUFFER_SAMPLES);
   assign(this.getParameter(this.RENDERBUFFER_BINDING),'renderbuffer',w*h*Math.max(1,n)*size(this,format))
 }
 after('renderbufferStorage',surface);
 after('renderbufferStorageMultisample',function(target,n,format,w,h){surface.call(this,target,format,w,h)});
 for(const name of ['Texture','Buffer','Renderbuffer'])after('delete'+name,item=>assign(item,name.toLowerCase(),0));
 window.allocation=()=>{
   const live=bytes.buffer+bytes.texture+bytes.renderbuffer;
   const largest=Object.fromEntries([...totals].filter(([,v])=>v>=1048576).sort((a,b)=>b[1]-a[1]));
   const result={...bytes,live,peak,unknown:[...missing],largest};
   peak=live;
   return result
 }
}
