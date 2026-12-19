// Only for Keith's Elsewhere builds. No redistribution of the recordings.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=process.argv[2],dest=path.resolve(process.argv[3]||path.join(__dirname,'../roam/music/recordings'));
if(!root)throw Error('Pass the folder of supplied music.');
const saga='LEGO Star Wars The Complete Saga/';
const tracks={
 dunes:'Dune Awakening/Welcome to Arrakis',
 valley:'Minecraft/Sweden',
 circuit:'Mario Kart 8 Deluxe/Mario Kart Stadium',
 liner:saga+'087 - The Death Star and the Stormtroopers',
 cantina:saga+'080 - Cantina Band',
 orbit:'Calm Open World Mix'
};
fs.mkdirSync(dest,{recursive:true});
for(const [place,title] of Object.entries(tracks)){
 const file=path.join(root,title+'.mp3');
 function run(...args){
   const result=spawnSync(process.env.FFMPEG||'ffmpeg',['-nostdin','-hide_banner','-nostats','-i',file,'-vn','-map','0:a:0',...args],{encoding:'utf8'});
   if(result.status!==0)throw result.error||Error(result.stderr);
   return result.stderr
 }
 // One constant trim preserves the quiet passages and dynamics of the mix.
 const stats=JSON.parse(run('-af','loudnorm=print_format=json','-f','null','-').match(/\{[^{}]*"input_i"[^{}]*\}/)[0]);
 const db=Math.min(-18-Number(stats.input_i),-1.5-Number(stats.input_tp));
 if(!Number.isFinite(db))throw Error('Silent track: '+place);
 const target=path.join(dest,place+'.mp3');
 run('-map_metadata','-1','-af','volume='+db.toFixed(2)+'dB','-ar','44100','-ac','2','-c:a','libmp3lame','-b:a',place==='orbit'?'112k':'128k','-y',target+'.part.mp3');
 fs.renameSync(target+'.part.mp3',target);
 console.log(place,stats.input_i+' LUFS',db.toFixed(2)+' dB trim',fs.statSync(target).size,'bytes')
}
