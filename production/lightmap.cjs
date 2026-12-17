// Lightmaps are made offline. Only the packed texture goes in the game.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');

function tracer(metal){
 const compiler=process.env.CXX||'c++';
 const flags=['-O3','-std=c++17'];
 if(metal)flags.push('-x','objective-c++','-fobjc-arc','-DEW_METAL','-framework','Metal','-framework','Foundation');
 const src=path.join(__dirname,'bounce.cpp');
 const key=crypto.createHash('sha256').update(JSON.stringify([compiler,process.platform,process.arch,flags])).update(fs.readFileSync(src));
 if(metal)key.update(fs.readFileSync(path.join(__dirname,'bounce-metal.h')));
 const dir=path.join(__dirname,'../node_modules/.cache/elsewhere');
 const bin=path.join(dir,'trace-'+key.digest('hex').slice(0,20));
 if(!fs.existsSync(bin)){
   fs.mkdirSync(dir,{recursive:true});
   const temp=bin+'-'+process.pid;
   try{
     execFileSync(compiler,[...flags,src,'-o',temp]);
     fs.renameSync(temp,bin)
   }finally{fs.rmSync(temp,{force:true})}
 }
 return bin
}

function trace(room,rays,input,backend=process.env.EW_BAKER||'auto'){
 if(!['auto','cpu','metal'].includes(backend))throw Error('EW_BAKER must be auto, metal or cpu');
 if(![14,15,16].includes(room)||!Number.isSafeInteger(+rays)||+rays<1||+rays>65536)throw Error('Invalid lightmap job');
 const bytes=input.readFloatLE(12)*input.readFloatLE(16)*4;
 function render(metal){
   const bin=tracer(metal);
   const map=execFileSync(bin,[String(room),String(+rays)],{
     input,maxBuffer:bytes,stdio:['pipe','pipe','inherit'],
     env:{...process.env,EW_KERNEL:path.join(__dirname,'bounce.metal')}
   });
   if(map.length!==bytes)throw Error('Incomplete lightmap');
   return map
 }
 if(backend==='metal'||backend==='auto'&&process.platform==='darwin'&&process.arch==='arm64'){
   try{return render(true)}catch(err){
     if(backend==='metal')throw err;
     console.warn('Metal unavailable, retrying the same lightmap on the CPU.',err.message)
   }
 }
 return render(false)
}
module.exports=trace;
