// The names of the source libraries and licences live beside the recording.
// FFMPEG=/path/to/ffmpeg node production/players.cjs [sample cache]
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const cache=process.argv[2]||fs.mkdtempSync(path.join(os.tmpdir(),'elsewhere-band-'));
const ff=process.env.FFMPEG||'ffmpeg';
const bank=path.join(__dirname,'../roam/music');
const rate=32000,source=require('./players.json');
const refs={'VSCO-2-CE':'440300901dfe9275fd84e0b7763af1f8443ae62e',VCSL:'c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e'};
fs.mkdirSync(cache,{recursive:true});
const tracks=[],table={};
let seconds=0;
for(const [key,notes] of Object.entries(source)){
 table[key]=[];
 for(const [root,project,name,sha] of notes){
   const dest=path.join(cache,sha+'.wav');
   if(!fs.existsSync(dest)){
     const url='https://raw.githubusercontent.com/sgossner/'+project+'/'+refs[project]+'/'+name.split('/').map(encodeURIComponent).join('/');
     execFileSync('curl',['--fail','--location','--silent','--show-error','--retry','2',url,'-o',dest])
   }
   if(createHash('sha256').update(fs.readFileSync(dest)).digest('hex')!==sha)throw Error('Incomplete recording: '+name);
   const data=execFileSync(ff,['-loglevel','error','-i',dest,'-ac','1','-ar',String(rate),'-af','highpass=f=26','-f','f32le','-'],{maxBuffer:16*1024*1024});
   const inWave=new Float32Array(data.buffer,data.byteOffset,data.length/4);
   let peak=0,ms=0;
   for(let i=0;i<rate&&i<inWave.length;i++)peak=Math.max(peak,Math.abs(inWave[i]));
   const start=Math.max(0,inWave.findIndex(x=>Math.abs(x)>.042*peak)-145);
   for(let i=0;i<4800;i++)ms+=inWave[start+i]**2;
   const level=Math.min(.918/peak,.14/Math.sqrt(ms/4800));
   const duration=key==='tenor'?2:1,frame=new Float32Array(rate*duration);
   // Leave 50 ms of silence between notes. That keeps
   // the MP3 filter delay and short room tails out of the next attack.
   const n=Math.min(frame.length-1600,inWave.length-start);
   for(let i=0;i<n;i++)frame[i+640]=level*inWave[i+start]*Math.min(1,i/35)*Math.min(1,(n-i)/3530);
   table[key].push(duration===1?[root,seconds]:[root,seconds,duration]);
   seconds+=duration;tracks.push(Buffer.from(frame.buffer))
 }
}
const music=path.join(bank,'players.mp3');
execFileSync(ff,['-loglevel','error','-y','-f','f32le','-ar',String(rate),'-ac','1','-i','-','-map_metadata','-1','-codec:a','libmp3lame','-q:a','2','-bitexact',music],{input:Buffer.concat(tracks)});
fs.writeFileSync(path.join(bank,'players.json'),JSON.stringify(table,null,0)+'\n');
console.log(tracks.length+' notes, '+fs.statSync(music).size+' bytes')
