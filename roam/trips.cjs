// Every optional trip costs one request. Let esbuild identify shared code,
// then fold all the pieces needed at launch into the same module. The rooms
// import those exact bindings (including Three and its caches) from it.
const es=require('esbuild'),fs=require('node:fs'),path=require('node:path');
const trips=['jazz','gym','taqueria','melbourne','nyc'];
module.exports=function buildTrips(options,media,publish){
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'elsewhere-web-'));
 try{
   const result=es.buildSync({...options,format:'esm',splitting:true,metafile:true,
     entryPoints:['main',...trips].map(id=>id+'.js'),outdir:dir,
     resolveExtensions:['.web.js','.js','.json']});
   for(const file of result.outputFiles)fs.writeFileSync(file.path,media(file.text));
   const files=result.metafile.outputs,shared=new Set();
   function visit(file){
     for(const dep of files[file].imports){
       if(dep.kind!=='import-statement'||shared.has(dep.path))continue;
       shared.add(dep.path);visit(dep.path)
     }
   }
   visit(path.relative(__dirname,path.join(dir,'main.js')));
   // Give each shared export a unique name. Keep the forward and reverse
   // aliases together so a new import needs no manual registration.
   const bindings=[...shared].map((file,i)=>({
     file:path.basename(file),pairs:files[file].exports.map(name=>[name,'s'+i+'_'+name])
   }));
   const exports=(pairs,from,to,file)=>'export {'+pairs.map(pair=>pair[from]+' as '+pair[to]).join(',')+'} from "./'+file+'";';
   const game=['import "./main.js";',...bindings.map(b=>exports(b.pairs,0,1,b.file))].join('\n');
   const pack={absWorkingDir:dir,write:false,bundle:true,format:'esm',target:options.target,minify:true,legalComments:'none'};
   const code=es.buildSync({...pack,stdin:{contents:game,resolveDir:dir}}).outputFiles[0];
   const main=publish('main',code.contents);
   const base=path.basename(main);
   for(const b of bindings)fs.writeFileSync(path.join(dir,b.file),exports(b.pairs,1,0,base));
   const rooms={};
   const side=es.buildSync({...pack,entryPoints:trips.map(id=>id+'.js'),outdir:'rooms',external:['./'+base]});
   for(const file of side.outputFiles){
     const id=path.basename(file.path,'.js');
     rooms[id]=publish(id,file.contents)
   }
   return {main,rooms}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
