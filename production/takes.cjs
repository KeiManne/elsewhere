// RHUBARB=... FFMPEG=... node production/takes.cjs roam/taqueria.js > /tmp/cues.json
// Only match takes already in the game. Print to stdout for review so
// re-running this step can never overwrite a lip movement edited by ear.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync:run}=require('node:child_process');
const bank=path.resolve(__dirname,'../roam/voices');
const lines=require(bank+'/lines.json'),volume=require(bank+'/mouth.json');
const script=process.argv.slice(2).map(p=>fs.readFileSync(p,'utf8')).join('\n');
const takes=Object.entries(lines).filter(([line])=>script.includes(line));
if(!takes.length)throw Error('No recorded lines found');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-speech-'));
const output={};
try{
 for(const [line,id] of takes){
   const name=path.join(folder,id);
   fs.writeFileSync(name+'.txt',line.replaceAll('’',"'"));
   run(process.env.FFMPEG||'ffmpeg',['-loglevel','error','-i',path.join(bank,id+'.mp3'),'-ac','1','-ar','16000',name+'.wav']);
   const {mouthCues}=JSON.parse(run(process.env.RHUBARB||'rhubarb',['--threads','3','-q','-f','json','-d',name+'.txt',name+'.wav']));
   const end=volume[line].length*5-1;
   const events=mouthCues.map(c=>[Math.round(c.start*100),c.value]).filter(([n])=>n<end);
   if(!events.length)throw Error('Missing mouth cues for '+id);
   if(events.at(-1)[1]!=='X')events.push([end,'X']);
   output[line]=events.map(([n,value])=>n+value).join('')
 }
 console.log(JSON.stringify(output,null,1))
}finally{
 fs.rmSync(folder,{recursive:true,force:true})
}
