// FFMPEG=/path/to/ffmpeg node production/flight-edit.cjs /path/to/recordings
// Plain cuts of the player camera. Use the recorded prompts to keep both
// aspect ratios in sync with the pilot and leave the answer face out.
const {execFileSync}=require('node:child_process');
const path=require('node:path'),fs=require('node:fs');
const dir=path.resolve(process.argv[2]);
for(const device of ['desk','touch']){
 const take=shot=>path.join(dir,shot+'-'+device);
 const cuts=[];
 function cut(shot,start,end){
   const source=take(shot);
   const {trace,sha256}=JSON.parse(fs.readFileSync(source+'.json'));
   const duration=trace.at(-1)[0]/1000;
   const at=point=>typeof point==='number'?point:point(trace);
   const from=Math.max(0,at(start)),to=Math.min(at(end),duration-.08);
   if(!(to>from))throw Error('Check '+source);
   cuts.push({shot,sha256,from:+from.toFixed(3),to:+to.toFixed(3)})
 }
 const event=(index,text,offset=0)=>rows=>rows.find(row=>row[index]===text)[0]/1000+offset;
 cut('porch',.45,event(7,'Launching',13.42));
 cut('patrol',5.21,event(4,'Back in range.',2.38));
 cut('shelf',event(3,'Land on Vesper',-1.52),rows=>rows.findLast(row=>row[3]==='Land on Vesper')[0]/1000-.2);
 cut('mail',event(3,'Land on Alba',-1.83),event(3,'Pick up the paper',.48));
 cut('mail',event(3,'Read the note in your pocket',-.88),event(6,'Sirocco',2.32));
 cut('mail',event(7,'Descending',-1.86),event(4,'Back on the sand.',.96));
 const args=[],filters=[],join=[];
 for(const [i,{shot,from,to}] of cuts.entries()){
   args.push('-threads','2','-ss',String(from),'-t',String(to-from),'-i',take(shot)+'.mp4');
   filters.push('['+i+':v]setpts=PTS-STARTPTS[v'+i+']',
     '['+i+':a]asetpts=PTS-STARTPTS,afade=t=in:d=0.012,afade=t=out:st='+(to-from-.024)+':d=0.024[a'+i+']');
   join.push('[v'+i+'][a'+i+']')
 }
 filters.push(join.join('')+'concat=n='+cuts.length+':v=1:a=1[v][a]');
 const name='Perilune'+(device==='touch'?'-touch':'');
 fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(cuts,null,2)+'\n');
 execFileSync(process.env.FFMPEG||'ffmpeg',['-v','error','-y',...args,
   '-filter_complex_threads','2','-filter_complex',filters.join(';'),'-map','[v]','-map','[a]',
   '-r','30','-c:v','libx264','-threads','4','-preset','veryfast','-crf','17','-pix_fmt','yuv420p',
   '-c:a','aac','-b:a','160k','-movflags','+faststart',path.join(__dirname,name+'.mp4')],{stdio:'inherit'});
 console.log(name,cuts.map(({shot,from,to})=>[shot,from,to]))
}
